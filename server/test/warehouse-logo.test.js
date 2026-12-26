import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { storedToken } from './session.js';

const PORT = 31997;
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tokenFor = id => String(id).repeat(64).slice(0, 64);
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const withServer = async (dbPath, run) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir,
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1' },
    stdio: 'ignore',
  });
  try {
    for (let i = 0; ; i++) {
      try { await fetch(`http://127.0.0.1:${PORT}/api/health`); break; } catch { if (i > 100) throw new Error('The server did not start'); }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    await run();
  } finally {
    child.kill();
    await new Promise(resolve => child.once('exit', resolve));
  }
};
const get = (url, headers) => fetch(`http://127.0.0.1:${PORT}${url}`, { headers });
const as = userId => async (method, url, body) => {
  const response = await fetch(`http://127.0.0.1:${PORT}${url}`, {
    method, headers:{ cookie:`p2s_token=${tokenFor(userId)}`, 'content-type':'application/json' },
    body:body === undefined ? undefined : JSON.stringify(body),
  });
  return { status:response.status, data:await response.json().catch(() => ({})) };
};

test('a warehouse logo shows wherever its clients see the warehouse', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-logo-'));
  const dbPath = path.join(dir, 'test.db');
  const invite = 'invite'.padEnd(40, 'x');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 sells, 2 owns the warehouse, 3 is its staff.
    for (const id of [1, 2, 3]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.exec(`
      INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock');
      INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 2, 'owner'), (1, 3, 'staff');
      INSERT INTO partner_subscriptions (partner_id, status) VALUES (1, 'active');
      INSERT INTO partner_clients (id, partner_id, email, user_id, status, accepted_at) VALUES (1, 1, 'u1@example.com', 1, 'active', datetime('now'));
      INSERT INTO partner_clients (id, partner_id, email, status) VALUES (2, 1, 'new@example.com', 'pending');
      INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX');
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, email, address_line1, city, postal_code, country, product, product_id, qty, amount, currency, status, date)
      VALUES ('DE1', 1, 'stripe', 'src-1', 'Clara', 'Weiss', 'c@example.com', 'Hauptstrasse 1', 'Berlin', '10719', 'DE', 'Box', 1, 1, '49.90', 'eur', 'paid', '2026-01-10');
    `);
    db.prepare(`INSERT INTO partner_client_invites (client_id, partner_id, email, token_hash, status, expires_at) VALUES (2, 1, 'new@example.com', ?, 'pending', datetime('now', '+1 day'))`)
      .run(createHash('sha256').update(invite).digest('hex'));
    db.close();

    await withServer(dbPath, async () => {
      const [seller, owner, staff] = [as(1), as(2), as(3)];
      const save = logo => owner('PUT', '/api/partner/setup', { logo });
      const logo = `data:image/png;base64,${PIXEL}`;
      const myLogo = async () => (await owner('GET', '/api/partner/me')).data.partner.logo;

      assert.equal(await myLogo(), null);
      assert.equal((await staff('PUT', '/api/partner/setup', { logo })).status, 403);
      const wide = Buffer.from(PIXEL, 'base64');
      wide.writeUInt32BE(2, 16);
      for (const bad of ['', 'data:image/svg+xml;base64,PHN2Zz4=', `data:image/png;base64,${Buffer.from('<svg onload="x">'.repeat(9)).toString('base64')}`, `data:image/png;base64,${wide.toString('base64')}`]) {
        assert.equal((await save(bad)).status, 400);
      }
      assert.equal(await myLogo(), null);

      assert.equal((await save(logo)).status, 200);
      const url = await myLogo();
      const picture = await get(url);
      assert.deepEqual([picture.status, picture.headers.get('content-type'), picture.headers.get('x-content-type-options')], [200, 'image/png', 'nosniff']);
      assert.equal(Buffer.from(await picture.arrayBuffer()).toString('base64'), PIXEL);

      // The seller: connected warehouse, export rule, order before and after sending, plan.
      const made = (await seller('POST', '/api/export-rules', { name:'EU', destination:'EU', active:true, criteria:{ countries:['DE'], paidOnly:true, excludeRouted:true }, mapping:[{ header:'Ref', field:'order_id' }] })).data.rule;
      const order = async () => (await seller('GET', '/api/orders')).data[0];
      await seller('PUT', `/api/export-rules/${made.id}/partner`, { partnerId:1 });
      const { rules, partners } = (await seller('GET', '/api/export-rules')).data;
      assert.deepEqual([partners[0].logo, rules.find(rule => rule.id === made.id).partnerLogo], [url, url]);
      assert.equal((await order()).fulfillment_destinations[0].logo, url);
      assert.equal((await seller('POST', `/api/export-rules/${made.id}/partner/send`, {})).status, 200);
      const sent = await order();
      assert.equal(sent.sent_to[0].logo, url);
      await owner('POST', '/api/partner/shipments', { orders:[{ clientUserId:1, id:sent.id }] });
      assert.equal((await order()).shipments[0].logo, url);
      assert.equal((await seller('GET', '/api/billing')).data.warehouses[0].logo, url);

      // Someone invited sees it before signing in.
      assert.equal((await (await get(`/api/partner/client-invitations/${invite}/details`)).json()).logo, url);

      assert.equal((await save(null)).status, 200);
      assert.equal(await myLogo(), null);
      assert.equal((await get(url)).status, 404);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
