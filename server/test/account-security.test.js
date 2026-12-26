import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { storedToken } from './session.js';

const port = 3292;
const base = `http://127.0.0.1:${port}`;
const token = 'b'.repeat(64);
const cookiesOf = response => response.headers.getSetCookie().map(line => line.split(';')[0]).join('; ');

// Sign-up, sign-in links, shop connections and the daily copy.
test('accounts, connections and backups', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'omnifill-security-'));
  const file = join(folder, 'test.db');
  const server = spawn(process.execPath, ['--no-warnings', new URL('../index.js', import.meta.url).pathname], {
    env: { ...process.env, OMNIFILL_PORT: String(port), OMNIFILL_DB_PATH: file, OMNIFILL_ENCRYPTION_KEY: 'a'.repeat(43) + '=', OMNIFILL_DISABLE_BACKGROUND_JOBS: '1', STRIPE_CLIENT_ID: 'ca_test', STRIPE_SECRET_KEY: 'sk_test_x', SMTP_HOST: '' }, stdio: 'ignore',
  });
  t.after(() => { server.kill(); rmSync(folder, { recursive: true, force: true }); });
  for (let i = 0; ; i++) {
    try { await fetch(`${base}/api/health`); break; } catch (err) { if (i > 80) throw err; await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  const db = new DatabaseSync(file);
  t.after(() => db.close());
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (1, 'a', 'a@example.com', 'x', 1)`);
  db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, 1, datetime('now', '+1 hour'))`).run(storedToken(token));
  const session = `p2s_token=${token}`;
  const open = (path, cookie = '') => fetch(base + path, { headers: { cookie }, redirect: 'manual' });
  let visitor = 0;
  const post = (path, body, cookie = '') => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie, 'x-forwarded-for': `10.0.0.${++visitor % 250}` }, body: JSON.stringify(body) });

  await t.test('a session in the database does not sign anyone in', async () => {
    assert.equal((await open('/api/auth/me', session)).status, 200);
    assert.equal((await open('/api/auth/me', `p2s_token=${storedToken(token).slice(3)}`)).status, 401);
  });

  await t.test('a Stripe connection must end in the browser where it began', async () => {
    const start = await open('/api/stripe/connect', session);
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    assert.match(start.headers.getSetCookie().join(), /p2s_stripe=.*SameSite=Lax/);
    const other = await open(`/api/stripe/callback?code=x&state=${state}`);
    assert.match(other.headers.get('location'), /invalid_state/);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM stripe_oauth_states').get().n, 1);
  });

  await t.test('WooCommerce keys are used only once the seller is back', async () => {
    db.exec(`INSERT INTO woocommerce_oauth_states (state, user_id, store_url) VALUES ('woo', 1, 'https://shop.example.com')`);
    const store = () => db.prepare('SELECT woocommerce_store_url AS url FROM users WHERE id = 1').get().url;
    assert.equal((await post('/api/woocommerce/callback', { user_id: 'woo', consumer_key: 'ck_1', consumer_secret: 'cs_1' })).status, 200);
    assert.match(db.prepare('SELECT consumer_key FROM woocommerce_oauth_states').get().consumer_key, /^enc:v1:/);
    assert.match((await open('/api/woocommerce/return?success=1&user_id=woo')).headers.get('location'), /error/);
    assert.equal(store(), null);
    assert.match((await open('/api/woocommerce/return?success=1&user_id=woo', 'p2s_woocommerce=woo')).headers.get('location'), /connected/);
    assert.equal(store(), 'https://shop.example.com');
  });

  await t.test('tries against one account are counted across visitors', async () => {
    db.prepare(`UPDATE users SET password_hash = 'x' WHERE id = 1`).run();
    const wrong = () => post('/api/auth/login', { identifier: 'a@example.com', password: 'wrong' }).then(response => response.status);
    for (let i = 0; i < 100; i++) assert.equal(await wrong(), 401);
    assert.equal(await wrong(), 429);
  });

  await t.test('IPv6 visitors are counted per network', async () => {
    const login = ip => fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ identifier: 'nobody@example.com', password: 'wrong' }) }).then(response => response.status);
    for (let i = 1; i <= 12; i++) assert.equal(await login(`2001:db8:0:1::${i}`), 401);
    assert.equal(await login('2001:db8:0:1:9::1'), 429);
    assert.equal(await login('2001:db8:0:2::1'), 401);
  });

  await t.test('a daily copy has the orders but no sign-ins', () => {
    const run = spawnSync(process.execPath, ['--no-warnings', new URL('../../scripts/backup-database.mjs', import.meta.url).pathname, file, join(folder, 'daily'), '2'], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const copy = new DatabaseSync(run.stdout.match(/Saved (\S+),/)[1], { readOnly: true });
    assert.equal(copy.prepare('SELECT COUNT(*) AS n FROM users').get().n, 1);
    for (const table of ['sessions', 'stripe_oauth_states', 'woocommerce_oauth_states']) assert.equal(copy.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0);
    copy.close();
  });
});
