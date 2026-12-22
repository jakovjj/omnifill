import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PORT = 3196;
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tokenFor = id => String(id).repeat(64);

const withServer = async (dbPath, run) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir,
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1' },
    stdio: 'ignore',
  });
  try {
    for (let i = 0; ; i++) {
      if (await fetch(`http://127.0.0.1:${PORT}/api/health`).then(response => response.ok, () => false)) break;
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

const as = userId => async (method, url, body) => {
  const response = await fetch(`http://127.0.0.1:${PORT}${url}`, {
    method, headers:{ cookie:`p2s_token=${tokenFor(userId)}`, 'content-type':'application/json' },
    body:body === undefined ? undefined : JSON.stringify(body),
  });
  return { status:response.status, data:await response.json().catch(() => ({})) };
};

test('a warehouse workspace sees and handles only the orders sent to it', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-warehouse-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 sells, 2 runs the warehouse, 3 runs another warehouse, 4 is staff to be added.
    for (const id of [1, 2, 3, 4]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(tokenFor(id), id);
    }
    for (const [id, name] of [[1, 'Northdock'], [2, 'Other']]) {
      db.prepare(`INSERT INTO partners (id, name, slug) VALUES (?, ?, ?)`).run(id, name, name.toLowerCase());
      db.prepare(`INSERT INTO partner_users (partner_id, user_id, role) VALUES (?, ?, 'owner')`).run(id, id + 1);
    }
    db.prepare(`INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'))`).run();
    const order = db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, email, address_line1, city, postal_code, country, product, qty, amount, currency, status, date)
      VALUES (?, 1, 'stripe', ?, 'Clara', 'Weiss', 'c@example.com', 'Hauptstrasse 1', 'Berlin', '10719', ?, 'Box', 1, '49.90', 'eur', 'paid', '2026-01-10')`);
    for (const [id, country] of [['DE1', 'DE'], ['DE2', 'DE'], ['US1', 'US']]) order.run(id, `src-${id}`, country);
    db.close();

    await withServer(dbPath, async () => {
      const seller = as(1);
      const warehouse = as(2);
      const other = as(3);
      // Orders get their Omnifill number when the server starts.
      const id = Object.fromEntries((await seller('GET', '/api/orders')).data.map(item => [item.source_id.slice(4), item.id]));
      const made = await seller('POST', '/api/export-rules', {
        name:'EU', destination:'EU', active:true, criteria:{ countries:['DE'], paidOnly:true, excludeRouted:true }, mapping:[{ header:'Ref', field:'order_id' }, { header:'Paid', field:'amount' }],
      });
      const ruleId = made.data.rule.id;
      const work = async () => (await warehouse('GET', '/api/partner/work')).data;

      assert.deepEqual((await seller('GET', '/api/export-rules')).data.partners, [{ id:1, name:'Northdock' }]);
      assert.deepEqual((await work()).orders, []);
      assert.equal((await seller('PUT', `/api/export-rules/${ruleId}/partner`, { partnerId:2 })).status, 404);
      assert.equal((await seller('PUT', `/api/export-rules/${ruleId}/partner`, { partnerId:1 })).status, 200);

      // The warehouse's own columns are used, and it can never ask for prices.
      const format = [{ header:'ID', field:'order_id' }, { header:'Amount', field:'amount' }, { header:'Town', field:'city' }];
      assert.equal((await warehouse('PUT', '/api/partner/setup', { format })).status, 200);
      assert.deepEqual((await warehouse('GET', '/api/partner/setup')).data.format.map(column => column.field), ['order_id', 'city']);

      assert.equal((await seller('POST', `/api/export-rules/${ruleId}/partner/send`, {})).data.orderCount, 2);
      assert.equal((await seller('POST', `/api/export-rules/${ruleId}/partner/send`, {})).status, 400);

      const first = await work();
      assert.deepEqual(first.orders.map(item => item.id).sort(), [id.DE1, id.DE2].sort());
      assert.doesNotMatch(JSON.stringify(first), /49\.90|src-US1/);
      assert.deepEqual((await other('GET', '/api/partner/work')).data.orders, []);
      assert.equal((await other('POST', `/api/partner/batches/${first.batches[0].id}/download`, {})).status, 404);
      assert.equal((await other('POST', '/api/partner/shipments', { orders:[{ clientUserId:1, id:id.DE1 }] })).data.updated, 0);
      assert.equal((await seller('GET', '/api/partner/work')).status, 403);

      const file = await warehouse('POST', `/api/partner/batches/${first.batches[0].id}/download`, {});
      assert.match(file.data.csv, /ID,Town\r?\n/);
      assert.doesNotMatch(file.data.csv, /49\.90/);

      // One ships, the other goes back to the client and returns once it is fixed.
      await warehouse('POST', '/api/partner/shipments', { orders:[{ clientUserId:1, id:id.DE1, carrier:'GLS', tracking:'T1' }, { clientUserId:1, id:id.US1 }] });
      assert.equal((await warehouse('POST', '/api/partner/problems', { clientUserId:1, id:id.DE2, note:'House number is missing' })).status, 200);
      const seen = Object.fromEntries((await seller('GET', '/api/orders')).data.map(item => [item.source_id.slice(4), item]));
      assert.deepEqual(seen.DE1.shipments.map(item => [item.name, item.carrier, item.tracking]), [['Northdock', 'GLS', 'T1']]);
      assert.deepEqual(seen.US1.shipments || [], []);
      assert.match(JSON.stringify(seen.DE2.review_issues), /Northdock.*House number is missing/);
      assert.deepEqual((await work()).orders.map(item => [item.sourceId, item.shipState]).sort(), [['src-DE1', 'shipped'], ['src-DE2', 'problem']]);

      await seller('PATCH', `/api/orders/${id.DE2}`, { address_line1:'Hauptstrasse 12', status:'paid' });
      const back = (await work()).orders.find(item => item.id === id.DE2);
      assert.deepEqual([back.shipState, back.fixed, back.address_line1], ['to_ship', true, 'Hauptstrasse 12']);
      assert.equal((await seller('GET', '/api/orders')).data.find(item => item.id === id.DE2).status, 'routed');

      // Staff can work but not change the workspace.
      await warehouse('POST', '/api/partner/team', { email:'u4@example.com' });
      assert.equal((await as(4)('GET', '/api/partner/work')).data.orders.length, 2);
      assert.equal((await as(4)('PUT', '/api/partner/setup', { name:'Mine' })).status, 403);

      // Ending the connection takes everything away again.
      assert.equal((await seller('DELETE', '/api/warehouse-links/1')).status, 200);
      assert.deepEqual((await work()).orders, []);
      assert.equal((await seller('POST', `/api/export-rules/${ruleId}/partner/send`, {})).status, 404);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
