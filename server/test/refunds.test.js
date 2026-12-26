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
import {
  createRefunds, readAdobeCommerceRefunds, readPayPalRefunds, readShopifyRefunds, readStripeRefunds, readWooCommerceRefunds,
  refundCheckStart, refundKindFromStatus,
} from '../refunds.js';

const NOW = new Date('2026-12-20T12:00:00Z');
const brief = refunds => refunds.map(({ sourceIds, refundId, kind, full, amount, total }) => [sourceIds.join('+'), refundId, kind, full, total ?? amount]);

test('Stripe refunds are matched to the checkout they belong to', async () => {
  const asked = [];
  const refunds = [
    { id:'re_full', status:'succeeded', amount:4990, currency:'eur', created:1766000000, payment_intent:'pi_1', charge:{ id:'ch_1', amount:4990, amount_refunded:4990, refunded:true } },
    { id:'re_part', status:'pending', amount:1000, currency:'eur', created:1766000000, payment_intent:'pi_2', charge:{ id:'ch_2', amount:4990, amount_refunded:1000, refunded:false } },
    { id:'re_failed', status:'failed', amount:4990, currency:'eur', created:1766000000, payment_intent:'pi_3', charge:{ id:'ch_3' } },
    { id:'re_old', status:'succeeded', amount:4990, currency:'eur', created:1766000000, payment_intent:'pi_4', charge:{ id:'ch_4' } },
  ];
  const getAll = async url => {
    asked.push(url);
    return url.startsWith('/v1/refunds') ? refunds : [{ id:`cs_${/payment_intent=pi_(\d)/.exec(url)[1]}` }];
  };
  const found = await readStripeRefunds({ getAll, since:NOW, known:id => id === 're_old' });
  assert.deepEqual(brief(found), [['cs_1+ch_1', 're_full', 'refund', true, 49.9], ['cs_2+ch_2', 're_part', 'refund', false, 10]]);
  assert.match(asked[0], /created\[gte\]=1797768000/);
  assert.equal(asked.length, 3);
});

test('PayPal refunds and chargebacks point at the payment', () => {
  const tx = (id, code, value, status = 'S', ref = 'PAY1') => ({ transaction_info:{
    transaction_id:id, paypal_reference_id:ref, transaction_event_code:code, transaction_status:status,
    transaction_amount:{ value, currency_code:'EUR' }, transaction_initiation_date:'2026-12-18T10:00:00Z',
  } });
  const found = readPayPalRefunds([
    tx('PAY1', 'T0006', '49.90', 'S', undefined), tx('R1', 'T1107', '-49.90'), tx('R2', 'T1201', '-20.00'),
    tx('R3', 'T1107', '-5.00', 'D'), tx('F1', 'T1108', '1.20'), {},
  ]);
  assert.deepEqual(brief(found), [['PAY1', 'R1', 'refund', null, 49.9], ['PAY1', 'R2', 'chargeback', null, 20]]);
});

test('shops report cancellations, full refunds and partial refunds', () => {
  assert.deepEqual(brief(readShopifyRefunds([
    { id:1, financial_status:'paid', cancelled_at:'2026-12-18T10:00:00Z' },
    { id:2, financial_status:'refunded', total_price:'30.00', refunds:[{ id:9, created_at:'2026-12-18T10:00:00Z' }] },
    { id:3, financial_status:'partially_refunded', refunds:[{ id:7, transactions:[{ kind:'refund', status:'success', amount:'4.00' }, { kind:'refund', status:'failure', amount:'9.00' }] }, { id:8, transactions:[] }] },
    { id:4, financial_status:'paid', refunds:[] },
  ])), [['1', 'cancel:1', 'cancel', true, null], ['2', 'refunded:2', 'refund', true, 30], ['3', 'refund:7', 'refund', false, 4]]);
  assert.deepEqual(brief(readWooCommerceRefunds([
    { id:1, status:'cancelled' }, { id:2, status:'refunded', total:'30.00' }, { id:3, status:'processing', refunds:[{ id:7, total:'-4.00' }] }, { id:4, status:'processing', refunds:[] },
  ])), [['1', 'cancel:1', 'cancel', true, null], ['2', 'refunded:2', 'refund', true, 30], ['3', 'refund:7', 'refund', null, 4]]);
  assert.deepEqual(brief(readAdobeCommerceRefunds([
    { sourceId:'1', order:{ status:'canceled' } }, { sourceId:'2', order:{ status:'closed', grand_total:30, total_refunded:30 } },
    { sourceId:'3', order:{ status:'processing', grand_total:30, total_refunded:4 } }, { sourceId:'4', order:{ status:'complete', grand_total:30 } },
  ])), [['1', 'cancel:1', 'cancel', true, null], ['2', 'refunded:2', 'refund', true, 30], ['3', 'refund:3:4', 'refund', false, 4]]);
});

test('statuses in files and the first check', () => {
  assert.deepEqual(['Refunded', 'canceled', 'paid', 'skip', ''].map(refundKindFromStatus), ['refund', 'cancel', null, null, null]);
  assert.equal(refundCheckStart('stripe', null, NOW).toISOString(), '2026-10-21T12:00:00.000Z');
  assert.equal(refundCheckStart('stripe', NOW, NOW).toISOString(), '2026-12-20T10:00:00.000Z');
  assert.equal(refundCheckStart('paypal', NOW, NOW).toISOString(), '2026-12-13T12:00:00.000Z');
});

const setup = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE orders (id TEXT, user_id INTEGER, source TEXT, source_id TEXT, status TEXT, status_raw TEXT, fulfilled INTEGER DEFAULT 0, deleted INTEGER DEFAULT 0,
      amount TEXT, currency TEXT, held_by TEXT, held_at TEXT, updated_at TEXT);
    CREATE TABLE order_sends (user_id INTEGER, order_id TEXT, shipping INTEGER);
    CREATE TABLE order_shipments (user_id INTEGER, order_id TEXT);
  `);
  const refunds = createRefunds(db);
  const add = (id, status = 'paid') => db.prepare(`INSERT INTO orders (id, user_id, source, source_id, status, amount, currency) VALUES (?, 1, 'paypal', ?, ?, '49.90', 'eur')`).run(id, id, status);
  const refund = (order, id, amount, extra = {}) => ({ sourceIds:[order], refundId:id, kind:'refund', full:null, amount, currency:'eur', at:'2026-12-19T10:00:00.000Z', ...extra });
  const look = id => { const o = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id); return [o.status, o.refund_state, o.refund_alert]; };
  return { db, refunds, add, refund, look, apply:(...list) => refunds.apply(1, 'paypal', list, NOW).map(change => change.result) };
};

test('a refund before sending keeps the order at home', () => {
  const { add, apply, refund, look, db } = setup();
  add('A'); add('B'); add('C');
  assert.deepEqual(apply(refund('A', 'R1', 49.9), refund('B', 'R2', 10), refund('X', 'R3', 5)), ['ignored', 'held']);
  assert.deepEqual([look('A'), look('B'), look('C')], [['ignored', 'full', 0], ['problem', 'part', 0], ['paid', null, 0]]);
  // The seller decides, and the same refund never overrules that.
  db.exec(`UPDATE orders SET status = 'paid', refund_state = NULL`);
  assert.deepEqual(apply(refund('A', 'R1', 49.9), refund('B', 'R2', 10)), []);
  // The rest of the money goes back later.
  assert.deepEqual(apply(refund('B', 'R4', 39.9)), ['ignored']);
  assert.deepEqual(look('B'), ['ignored', 'full', 0]);
  // Another currency cannot be compared, so a person decides.
  assert.deepEqual(apply(refund('C', 'R5', 60, { currency:'usd' })), ['held']);
});

test('a refund after sending warns once and keeps the order sent', () => {
  const { add, apply, refund, look, db } = setup();
  for (const id of ['NEW', 'OLD', 'SHIPPED', 'PART']) add(id, 'routed');
  add('HALF');
  db.exec(`INSERT INTO order_sends VALUES (1, 'HALF', 1); INSERT INTO order_shipments VALUES (1, 'SHIPPED')`);
  assert.deepEqual(apply(
    refund('NEW', 'R1', 49.9), refund('OLD', 'R2', 49.9, { at:'2026-10-01T10:00:00.000Z' }), refund('SHIPPED', 'R3', 49.9), refund('PART', 'R4', 5), refund('HALF', 'R5', 49.9),
  ), ['noted', 'warned', 'noted', 'warned', 'warned']);
  assert.deepEqual([look('NEW'), look('OLD'), look('SHIPPED'), look('PART')], [['routed', 'full', 1], ['routed', 'full', 0], ['routed', 'full', 0], ['routed', 'part', 1]]);
  // Only one of two warehouses had its part. The other part stays home.
  assert.deepEqual(look('HALF'), ['routed', 'full', 1]);
});

test('a refund for an order that arrives later still counts', () => {
  const { add, apply, refund, look } = setup();
  assert.deepEqual(apply(refund('LATE', 'R1', 49.9)), []);
  add('LATE');
  assert.deepEqual(apply(refund('LATE', 'R1', 49.9)), ['ignored']);
  assert.deepEqual(look('LATE'), ['ignored', 'full', 0]);
});

const PORT = 3195;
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
    method, headers:{ cookie:`p2s_token=${tokenFor(userId)}`, 'content-type':'application/json' }, body:body === undefined ? undefined : JSON.stringify(body),
  });
  return { status:response.status, data:await response.json().catch(() => ({})) };
};

test('a file that says refunded stops the order, or warns when a warehouse already has it', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-refunds-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    for (const id of [1, 2]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.exec(`INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock'); INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 2, 'owner'); INSERT INTO partner_subscriptions (partner_id, status) VALUES (1, 'active');
      INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'))`);
    db.close();
    await withServer(dbPath, async () => {
      const seller = as(1);
      const warehouse = as(2);
      const file = (ids, status) => seller('POST', '/api/orders/import', { orders:ids.map((id, index) => ({
        source:'kickstarter', source_id:id, first_name:'Clara', last_name:`Weiss ${id}`, email:`${id}@example.com`, address_line1:`Hauptstrasse ${index + 1}`,
        city:'Berlin', postal_code:'10719', country:'DE', product:'Box', qty:1, amount:'49.90', currency:'eur', status, date:'2026-01-10',
      })) });
      const orders = async () => Object.fromEntries((await seller('GET', '/api/orders')).data.map(order => [order.source_id, order]));
      const rule = async destination => (await seller('POST', '/api/export-rules', { name:destination, destination, active:true, criteria:{ countries:['DE'], requireProduct:false }, mapping:[{ header:'Ref', field:'order_id' }, { header:'Street', field:'address_line1' }] })).data.rule.id;

      await file(['S1', 'S2'], 'paid');
      const ruleId = await rule('EU');
      await seller('PUT', `/api/export-rules/${ruleId}/partner`, { partnerId:1 });
      assert.deepEqual((await seller('POST', `/api/export-rules/${ruleId}/partner/send`, {})).data, { ok:true, orderCount:2, refundsUnchecked:[] });
      await file(['N1', 'N2'], 'paid');
      await file(['S1', 'N1'], 'refunded');

      let now = await orders();
      assert.deepEqual([now.S1.order_state, now.S1.status, now.S1.review_issues[0].type, now.S1.review_issues[0].label], ['review', 'routed', 'refund_sent', 'Refunded after sending']);
      assert.match(now.S1.review_issues[0].detail, /EU already has the order/);
      assert.deepEqual([now.N1.order_state, now.N1.refund.word], ['ignored', 'Refunded']);
      assert.deepEqual([now.S2.order_state, now.N2.order_state], ['sent', 'ready']);

      // The warehouse sees it as cancelled and its file leaves it out.
      const work = (await warehouse('GET', '/api/partner/work')).data;
      const states = Object.fromEntries(work.orders.map(order => [order.sourceId, order.shipState]));
      assert.deepEqual(states, { S1:'cancelled', S2:'to_ship' });
      const batch = (await warehouse('POST', `/api/partner/batches/${work.batches[0].id}/download`, {})).data;
      assert.equal(batch.csv.includes(now.S1.id), false);
      assert.equal(batch.csv.includes(now.S2.id), true);
      assert.equal(batch.orderCount, 1);

      // Seen once, the warning is gone and the same file does not bring it back.
      assert.equal((await seller('POST', `/api/orders/${now.S1.id}/refund-seen`, {})).data.order.order_state, 'sent');
      await file(['S1', 'N1'], 'refunded');
      now = await orders();
      assert.deepEqual([now.S1.order_state, now.N1.order_state], ['sent', 'ignored']);

      // The seller can still ship a refunded order, and the next file takes it.
      assert.equal((await seller('PATCH', `/api/orders/${now.N1.id}`, { status:'paid' })).data.order.order_state, 'ready');
      await file(['N1'], 'refunded');
      const csv = (await seller('POST', `/api/export-rules/${ruleId}/csv`, {})).data;
      assert.equal(csv.orderCount, 2);
      assert.deepEqual(csv.refundsUnchecked, []);
    });

    // An order can be marked as sent although the export's dates, or every warehouse, leave it out.
    await withServer(dbPath, async () => {
      const seller = as(1);
      const order = (id, country) => ({ source:'kickstarter', source_id:id, first_name:'Clara', last_name:`Weiss ${id}`, email:`${id}@example.com`, address_line1:'Hauptstrasse 7', city:'Berlin', postal_code:'10719', country, product:'Box', qty:1, amount:'49.90', currency:'eur', status:'paid', date:'2026-03-10' });
      const { rules } = (await seller('GET', '/api/export-rules')).data;
      await seller('PATCH', `/api/export-rules/${rules[0].id}`, { ...rules[0], criteria:{ countries:['DE'], datePreset:'custom', dateFrom:'2026-01-01', dateTo:'2026-01-31' } });
      await seller('POST', '/api/orders/import', { orders:[order('BYHAND', 'DE'), order('NOWHERE', 'AT')] });
      const find = async id => (await seller('GET', '/api/orders')).data.find(item => item.source_id === id);
      const orderIds = [(await find('BYHAND')).id, (await find('NOWHERE')).id];
      // Outside the dates an order is ready and has its warehouse, but nothing sends it.
      const routed = await find('BYHAND');
      assert.deepEqual([routed.order_state, routed.fulfillment_destinations.map(item => item.name), routed.sent_to], ['ready', ['EU'], []]);
      assert.deepEqual((await find('NOWHERE')).fulfillment_destinations, []);
      assert.equal((await seller('GET', '/api/export-rules')).data.rules.find(item => item.id === rules[0].id).matchCount, 0);
      assert.equal((await seller('POST', '/api/orders/bulk-action', { action:'mark_sent', orderIds })).status, 200);
      assert.deepEqual([(await find('BYHAND')).order_state, (await find('BYHAND')).sent_to.map(sent => sent.name)], ['sent', ['EU']]);
      assert.equal((await find('NOWHERE')).order_state, 'sent');
      await seller('PATCH', `/api/export-rules/${rules[0].id}`, { ...rules[0], criteria:{ countries:['DE', 'AT'] } });
      const { csv } = (await seller('POST', `/api/export-rules/${rules[0].id}/csv`, {})).data;
      assert.equal(orderIds.some(id => String(csv || '').includes(id)), false);
    });

    // Older versions left an order on hold although its file was sent. The next start settles it,
    // but not a hold that somebody placed, and not an order that was never sent.
    const old = new DatabaseSync(dbPath);
    old.exec(`UPDATE orders SET status = 'problem', status_raw = 'problem' WHERE source_id IN ('S1', 'S2')`);
    old.exec(`UPDATE orders SET refund_state = NULL, held_by = 'user', held_at = datetime('now') WHERE source_id = 'S1'`);
    old.close();
    await withServer(dbPath, async () => {
      await as(1)('POST', '/api/orders/import', { orders:[{ source:'kickstarter', source_id:'LATE', first_name:'Clara', last_name:'Weiss', email:'late@example.com', address_line1:'Hauptstrasse 9', city:'Berlin', postal_code:'10719', country:'DE', product:'Box', qty:1, amount:'49.90', currency:'eur', status:'paid', date:'2026-01-10' }] });
      const late = (await as(1)('GET', '/api/orders')).data.find(order => order.source_id === 'LATE');
      await as(1)('PATCH', `/api/orders/${late.id}`, { status:'problem' });
    });
    await withServer(dbPath, async () => {
      const byId = Object.fromEntries((await as(1)('GET', '/api/orders')).data.map(order => [order.source_id, order.status]));
      assert.deepEqual([byId.S1, byId.S2, byId.LATE], ['problem', 'routed', 'problem']);
    });
  } finally { rmSync(dir, { recursive:true, force:true }); }
});
