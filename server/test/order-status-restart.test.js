import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { storedToken } from './session.js';

const PORT = 3197;
const TOKEN = 'a'.repeat(64);
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const withServer = async (dbPath, run) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir,
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1' },
    stdio: 'ignore',
  });
  try {
    for (let i = 0; ; i++) {
      const up = await fetch(`http://127.0.0.1:${PORT}/api/health`).then(response => response.ok, () => false);
      if (up) break;
      if (i > 80) throw new Error('server did not start');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return await run();
  } finally {
    const closed = once(child, 'exit');
    child.kill();
    await closed;
  }
};

test('a restart keeps order states, and a held order says why', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-restart-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    db.prepare(`INSERT INTO users (id, username, email, password_hash) VALUES (1, 'a', 'a@example.com', 'x')`).run();
    db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, 1, datetime('now', '+1 hour'))`).run(storedToken(TOKEN));
    const add = db.prepare(`INSERT INTO orders (id, user_id, source, source_id, email, status, status_raw) VALUES (?, 1, 'stripe', ?, 'b@example.com', ?, ?)`);
    for (const [id, status, raw] of [
      ['SENT', 'routed', 'succeeded'], ['BOUNCED', 'problem', 'email_bounced'], ['UNPAID', 'problem', 'unpaid'],
      ['HELD', 'paid', 'paid'], ['OLD', 'problem', 'problem'], ['READY', 'paid', 'succeeded'],
    ]) add.run(id, id, status, raw);
    db.prepare(`UPDATE orders SET state = 'CA', country = 'US'`).run();
    db.close();

    await withServer(dbPath, async () => {
      const call = (url, options = {}) => fetch(`http://127.0.0.1:${PORT}${url}`, {
        ...options, headers:{ cookie:`p2s_token=${TOKEN}`, 'content-type':'application/json' },
      }).then(async response => ({ status:response.status, data:await response.json() }));
      const heldId = (await call('/api/orders')).data.find(order => order.source_id === 'HELD').id;
      const held = await call(`/api/orders/${heldId}`, { method:'PATCH', body:JSON.stringify({ status:'problem' }) });
      assert.equal(held.status, 200);
      const { data } = await call('/api/orders');
      const byId = Object.fromEntries(data.map(order => [order.source_id, order]));
      assert.equal(byId.SENT.status, 'routed');
      assert.equal(byId.READY.status, 'paid');
      const why = id => byId[id].review_issues.filter(issue => issue.type === 'status').map(issue => `${issue.label}: ${issue.detail}`);
      assert.match(why('BOUNCED')[0], /^Email bounced: .*b@example\.com/);
      assert.deepEqual(why('UNPAID'), ['Not paid: Stripe says this payment has not gone through.']);
      assert.match(why('HELD')[0], /^On hold: You put it on hold on \d+ \w+\.$/);
      assert.match(why('OLD')[0], /^On hold: No reason was saved/);
      const cleared = await call(`/api/orders/${heldId}`, { method:'PATCH', body:JSON.stringify({ status:'paid' }) });
      assert.equal(cleared.data.order.held_by, null);

      // The address state is never replaced by the order's own state.
      assert.deepEqual([...new Set(data.map(order => order.state))], ['CA']);
      assert.equal(byId.SENT.order_state, 'sent');
      const stale = await call(`/api/orders/${heldId}`, { method:'PATCH', body:JSON.stringify({ city:'Oakland', state:'ready' }) });
      assert.equal(stale.data.order.city, 'Oakland');
      assert.equal(stale.data.order.state, 'CA');
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
