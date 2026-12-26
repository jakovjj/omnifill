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

const PORT = 3198;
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
const analytics = async (query, userId = 1) => {
  const response = await fetch(`http://127.0.0.1:${PORT}/api/analytics?${query}`, { headers:{ cookie:`p2s_token=${tokenFor(userId)}` } });
  assert.equal(response.status, 200);
  return response.json();
};
const daysAgo = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

test('analytics takes refunds off, compares periods and filters', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-analytics-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {
      const db = new DatabaseSync(dbPath);
      for (const id of [1, 2]) {
        db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified, converted_revenue_mixing) VALUES (?, ?, ?, 'x', 1, 0)`).run(id, `u${id}`, `u${id}@example.com`);
        db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
      }
      db.exec(`INSERT INTO products (id, user_id, name) VALUES (1, 1, 'Box'), (2, 1, 'Poster')`);
      const add = (id, date, amount, { source = 'stripe', country = 'DE', status = 'paid', refund = null, product = 1, quantity = 1, userId = 1 } = {}) => {
        db.prepare(`INSERT INTO orders (id, user_id, source, source_id, date, amount, currency, country, status, refund_state) VALUES (?, ?, ?, ?, ?, ?, 'eur', ?, ?, ?)`)
          .run(id, userId, source, id, date, amount, country, status, refund);
        if (userId === 1) db.prepare(`INSERT INTO order_items (user_id, order_id, product_id, quantity) VALUES (1, ?, ?, ?)`).run(id, product, quantity);
      };
      add('A1', '2026-03-10', '50', { quantity:3 });
      add('A2', '2026-03-31', '30', { source:'paypal', country:'FR', product:2 });
      add('A3', '2026-03-15', '40', { status:'problem', refund:'part' });
      add('A4', '2026-03-15', '20', { status:'routed', refund:'full' });
      add('A5', '2026-03-16', '0', { country:'fr' });
      add('A6', '2026-03-16', '99', { status:'ignored' });
      add('B1', '2026-02-28', '10');
      add('C1', '2025-03-05', '25');
      add('R7', daysAgo(6), '1');
      add('R8', daysAgo(7), '1');
      add('X1', '2026-03-10', '500', { userId:2 });
      db.prepare(`INSERT INTO order_refunds (user_id, source, refund_id, order_id, kind, amount, currency, refunded_at) VALUES (1, 'stripe', 'r1', 'A3', 'refund', 15, 'eur', '2026-03-17')`).run();
      db.close();

      const march = 'from=2026-03-01&to=2026-03-31';
      const all = await analytics(`${march}&compare=before`);
      assert.equal(all.kpis.totalOrders, 5);
      assert.equal(all.kpis.totalRevenue, 105);
      assert.equal(all.kpis.refunds, 35);
      assert.equal(all.kpis.avgOrderValue, 26.25);
      assert.deepEqual(all.previous, { from:'2026-01-29', to:'2026-02-28', totalOrders:1, totalRevenue:10, avgOrderValue:10 });
      assert.deepEqual(all.byProduct.map(row => [row.name, row.quantity, row.orderCount]), [['Box', 6, 4], ['Poster', 1, 1]]);
      assert.deepEqual(all.byCountry, [{ country:'DE', count:3, revenue:75 }, { country:'FR', count:2, revenue:30 }]);
      assert.equal(all.ordersOverTime.reduce((sum, row) => sum + row.revenue, 0), 105);

      assert.deepEqual((await analytics(`${march}&compare=year`)).previous, { from:'2025-03-01', to:'2025-03-31', totalOrders:1, totalRevenue:25, avgOrderValue:25 });
      assert.equal((await analytics('from=2024-02-29&to=2024-02-29&compare=year')).previous.from, '2023-02-28');
      assert.equal((await analytics(`${march}&zero=0`)).kpis.totalOrders, 4);
      assert.equal((await analytics(`${march}&source=paypal`)).kpis.totalRevenue, 30);
      assert.equal((await analytics(`${march}&product_ids=2&source=paypal&zero=0`)).kpis.totalOrders, 1);
      assert.equal((await analytics(`${march}&source=${encodeURIComponent("x' OR 1=1 --")}`)).kpis.totalOrders, 0);

      const week = await analytics('range=7&compare=before');
      assert.deepEqual([week.period.from, week.kpis.totalOrders, week.previous.to, week.previous.totalOrders], [daysAgo(6), 1, daysAgo(7), 1]);
      const ever = await analytics('range=all&compare=before');
      assert.deepEqual([ever.kpis.totalOrders, ever.previous, ever.period.from], [9, null, '2025-03-05']);

      const empty = await analytics('from=2020-01-01&to=2020-01-31');
      assert.deepEqual([empty.hasOrders, empty.kpis.totalOrders, empty.kpis.avgOrderValue], [true, 0, 0]);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
