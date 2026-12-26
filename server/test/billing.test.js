import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createBilling, extraFor, PLANS } from '../billing.js';
import { storedToken } from './session.js';

const PORT = 3297;
const STRIPE_PORT = 3298;
const SECRET = 'whsec_test';
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tokenFor = id => String(id).repeat(64);

test('extra orders cost what the pricing page says', () => {
  assert.deepEqual(extraFor(500, PLANS.business), { extra:0, cents:0 });
  assert.deepEqual(extraFor(5000, PLANS.business), { extra:4500, cents:22500 }); // $29 + $225 = $254
  assert.deepEqual(extraFor(20000, PLANS.scale), { extra:10000, cents:40000 }); // $399 + $400 = $799
  assert.deepEqual(extraFor(5000, PLANS.warehouse), { extra:3000, cents:12000 }); // $99 + $120 = $219
});

// A small stand-in for Stripe that remembers every call.
const fakeStripe = () => {
  const calls = [];
  const subscriptions = new Map();
  const invoices = new Map();
  const failing = { path:'' };
  const answer = (method, pathname, params) => {
    if (failing.path && pathname.endsWith(failing.path)) return [500, { error:{ message:'down' } }];
    const [, , kind, id, action] = pathname.split('/');
    if (kind === 'subscription_schedules' && action === 'release') {
      for (const sub of subscriptions.values()) if (sub.schedule?.id === id) sub.schedule = null;
      return [200, { id }];
    }
    if (kind === 'subscriptions' && method === 'POST') Object.assign(subscriptions.get(id), { cancel_at_period_end:params.cancel_at_period_end === 'true' });
    if (kind === 'subscriptions') return subscriptions.has(id) ? [200, subscriptions.get(id)] : [404, { error:{ message:'no such subscription' } }];
    if (kind === 'checkout') return [200, { url:'https://stripe.test/pay' }];
    if (kind === 'billing_portal') return [200, { url:'https://stripe.test/portal' }];
    if (kind === 'invoiceitems') { invoices.get(params.invoice).lines.data.push(params); return [200, { id:'ii_1' }]; }
    if (kind === 'invoices' && method === 'POST' && !id) {
      const invoice = { id:`in_${invoices.size + 1}`, status:'draft', lines:{ data:[] }, ...params };
      invoices.set(invoice.id, invoice);
      return [200, invoice];
    }
    if (kind === 'invoices') { if (action === 'finalize') invoices.get(id).status = 'open'; return [200, invoices.get(id)]; }
    return [404, { error:{ message:pathname } }];
  };
  const call = (method, url, params = {}, key = '') => {
    const { pathname } = new URL(url, 'http://x');
    calls.push({ method, pathname, params, key });
    return answer(method, pathname, params);
  };
  return { calls, subscriptions, invoices, failing, call };
};

const subscription = (id, { status = 'active', cents = 2900, interval = 'month', metadata = {}, ...rest } = {}) => ({
  id, customer:`cus_${id}`, status, metadata, default_payment_method:'pm_1',
  items:{ data:[{ current_period_end:Math.floor(Date.now() / 1000) + 20 * 86400, price:{ id:'price_x', unit_amount:cents, recurring:{ interval } } }] },
  ...rest,
});

test('a month of extra orders is charged once, also when Stripe fails halfway', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY); CREATE TABLE partners (id INTEGER PRIMARY KEY, name TEXT, status TEXT DEFAULT 'active');
    CREATE TABLE partner_clients (partner_id, user_id, status);
    CREATE TABLE subscriptions (email TEXT PRIMARY KEY, user_id, plan, status, stripe_customer_id, stripe_subscription_id, current_period_end, updated_at);
    INSERT INTO users VALUES (1), (2);
    INSERT INTO partners (id, name) VALUES (1, 'Northdock');
  `);
  let date = new Date('2026-05-10T10:00:00Z');
  const stripe = fakeStripe();
  const billing = createBilling({ db, now:() => date, isPaid:sub => sub?.status === 'active' });
  const api = async (method, url, params, key) => {
    const [status, data] = stripe.call(method, url, params, key);
    if (status !== 200) throw new Error(data.error.message);
    return data;
  };
  db.exec(`INSERT INTO subscriptions (email, user_id, plan, tier, status, stripe_customer_id, stripe_subscription_id) VALUES
    ('a@example.com', 1, 'yearly', 'business', 'active', 'cus_a', 'sub_a'), ('old@example.com', 2, 'monthly', NULL, 'active', 'cus_b', 'sub_b')`);
  stripe.subscriptions.set('sub_a', subscription('sub_a'));
  const ids = (prefix, count) => Array.from({ length:count }, (_, i) => `${prefix}${i}`);
  billing.recordOrders(0, 1, ids('n', 520));
  billing.recordOrders(0, 1, ids('n', 520)); // sent again, counts once
  billing.recordOrders(0, 2, ids('o', 520));
  await billing.run(api);
  assert.equal(stripe.calls.length, 0);

  // Cancelled before the month ends: May is still charged.
  db.exec(`UPDATE subscriptions SET status = 'cancelled' WHERE user_id = 1`);
  date = new Date('2026-06-02T10:00:00Z');
  billing.recordOrders(0, 1, [...ids('n', 100), ...ids('j', 7)]); // only the 7 new ones belong to June
  await billing.run(api);
  assert.equal(stripe.calls.length, 0, 'nothing before the 3rd');

  date = new Date('2026-06-03T10:00:00Z');
  stripe.failing.path = '/finalize';
  await billing.run(api);
  stripe.failing.path = '';
  billing.forgetOrders(0, 1, ids('n', 30)); // an undo after the invoice is made changes nothing
  await billing.run(api);
  await billing.run(api);
  assert.equal(stripe.invoices.size, 1);
  const [invoice] = stripe.invoices.values();
  assert.equal(invoice.status, 'open');
  assert.equal(invoice.customer, 'cus_a');
  assert.equal(invoice.default_payment_method, 'pm_1');
  assert.deepEqual(invoice.lines.data.map(line => [line.amount, line.description]), [['100', '20 orders over the 500 in Omnifill Business, 5¢ each']]);
  assert.ok(stripe.calls.filter(call => call.method === 'POST').every(call => call.key));
});

test('a warehouse that stops paying', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY); CREATE TABLE partners (id INTEGER PRIMARY KEY, name TEXT, status TEXT DEFAULT 'active');
    CREATE TABLE partner_clients (partner_id, user_id, status);
    CREATE TABLE subscriptions (email TEXT PRIMARY KEY, user_id, plan, status, stripe_customer_id, stripe_subscription_id, current_period_end, updated_at);
    INSERT INTO users VALUES (1); INSERT INTO partners (id, name) VALUES (1, 'Northdock'), (2, 'Southdock'); INSERT INTO partner_clients VALUES (1, 1, 'active'), (2, 1, 'active');
  `);
  let date = new Date('2026-05-10T10:00:00Z');
  const told = [];
  const billing = createBilling({ db, now:() => date, isPaid:sub => sub?.status === 'active', onCoverageEnds:(...args) => told.push(args) });
  const user = { user_id:1 };
  const plan = { id:'sub_w', customerId:'cus', status:'active', tier:'warehouse', priceCents:9900, periodEnd:'2026-06-01', ends:false };
  const ids = (prefix, count) => Array.from({ length:count }, (_, i) => `${prefix}${i}`);

  // A payment that never went through covers nobody.
  billing.saveWarehouseSubscription(2, { ...plan, id:'sub_x', status:'cancelled' });
  assert.equal(billing.sendRoom(user, null, 2).left, 50);
  assert.equal(billing.warehouseCovers(2), false);
  assert.deepEqual(told, []);

  billing.saveWarehouseSubscription(1, plan);
  assert.equal(billing.sendRoom(user, null, 1), null);
  billing.saveWarehouseSubscription(1, { ...plan, ends:true });
  billing.saveWarehouseSubscription(1, { ...plan, ends:true });
  assert.deepEqual(told, [[1, '2026-06-15']], 'told once, before anything changes');
  billing.saveWarehouseSubscription(1, plan); // changed their mind
  billing.saveWarehouseSubscription(1, { ...plan, ends:true });
  assert.equal(told.length, 2);

  date = new Date('2026-06-01T10:00:00Z');
  billing.saveWarehouseSubscription(1, { ...plan, status:'cancelled' });
  date = new Date('2026-06-15T10:00:00Z');
  assert.equal(billing.sendRoom(user, null, 1), null);
  billing.recordOrders(1, 1, ids('g', 80));
  assert.equal(billing.sellerPlan(user, null).used, 0);
  date = new Date('2026-06-16T10:00:00Z');
  billing.recordOrders(1, 1, ids('h', 10));
  assert.equal(billing.sellerPlan(user, null).used, 10);
  assert.equal(billing.sendRoom(user, null, 1).left, 40);
  assert.equal(told.length, 2);
  date = new Date('2026-07-01T10:00:00Z');
  assert.equal(billing.sendRoom(user, null, 1).left, 50);

  // Two receivers that do not pay: still one order for the seller.
  billing.recordOrders(2, 1, ['both']);
  billing.recordOrders(0, 1, ['both']);
  assert.equal(billing.sellerPlan(user, null).used, 1);
});

const startStripeServer = async stripe => {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const [status, data] = stripe.call(req.method, req.url, Object.fromEntries(new URLSearchParams(body)), req.headers['idempotency-key']);
      res.writeHead(status, { 'content-type':'application/json' }).end(JSON.stringify(data));
    });
  });
  server.listen(STRIPE_PORT, '127.0.0.1');
  await once(server, 'listening');
  return server;
};

const withServer = async (dbPath, run) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir,
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1',
      STRIPE_API_URL:`http://127.0.0.1:${STRIPE_PORT}`, STRIPE_SECRET_KEY:'sk_test_x', STRIPE_WEBHOOK_SECRET:SECRET,
      STRIPE_PRO_MONTHLY_PRICE_ID:'price_month', STRIPE_SCALE_PRICE_ID:'price_scale', STRIPE_WAREHOUSE_PRICE_ID:'price_wh',
      STRIPE_PORTAL_CONFIGURATION_ID:'bpc_general', STRIPE_SWITCH_CONFIGURATION_ID:'bpc_switch' },
    stdio: ['ignore', 'ignore', process.env.TEST_LOG ? 'inherit' : 'ignore'],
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

const webhook = async (type, object, extra = {}) => {
  const body = JSON.stringify({ type, data:{ object }, ...extra });
  const time = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', SECRET).update(`${time}.${body}`).digest('hex');
  return (await fetch(`http://127.0.0.1:${PORT}/api/webhooks/stripe`, { method:'POST', headers:{ 'stripe-signature':`t=${time},v1=${signature}` }, body })).status;
};

const importOrders = (user, prefix, count, country = 'DE') => user('POST', '/api/orders/import', {
  orders: Array.from({ length:count }, (_, i) => ({
    id:`${prefix}${i}`, source:'csv', date:new Date().toISOString().slice(0, 10), first_name:'Clara', last_name:`Weiss ${prefix}${i}`, email:`${prefix}${i}@example.com`,
    address_line1:`Hauptstrasse ${prefix.charCodeAt(0) * 1000 + i}`, ...(country === 'US' ? { city:'Austin', state:'TX', postal_code:'78701' } : { city:'Berlin', postal_code:'10719' }), country, product:'Box', qty:1, amount:'10', currency:'eur', status:'paid',
  })),
});

test('plans, limits and who pays, from checkout to Settings', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-billing-'));
  const dbPath = path.join(dir, 'test.db');
  const stripe = fakeStripe();
  const stripeServer = await startStripeServer(stripe);
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 sells and is a client of the warehouse, 2 runs the warehouse, 3 sells alone, 4 got access for good.
    for (const id of [1, 2, 3, 4]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.prepare(`INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock')`).run();
    db.prepare(`INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 2, 'owner')`).run();
    db.prepare(`INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'))`).run();
    db.prepare(`INSERT INTO subscriptions (email, user_id, plan, status, billing_source, current_period_end) VALUES ('u4@example.com', 4, 'referred', 'active', 'referral', '2099-12-31')`).run();
    db.close();

    await withServer(dbPath, async () => {
      const [client, warehouse, seller, gifted] = [1, 2, 3, 4].map(as);
      const plan = async user => (await user('GET', '/api/billing')).data;

      const newRule = async (user, name, country) => (await user('POST', '/api/export-rules', {
        name, destination:name, active:true, criteria:{ countries:[country], paidOnly:true, excludeRouted:true, requireProduct:false }, mapping:[{ header:'Street', field:'address_line1' }, { header:'Ref', field:'order_id' }],
      })).data.rule.id;

      // Free plan: every order comes in, 50 a month go out. A file without marking shows no more than that.
      assert.equal((await importOrders(seller, 'a', 60)).data.inserted, 60);
      let view = await plan(seller);
      assert.deepEqual([view.name, view.orders.used, view.orders.included, view.messages.included], ['Omnifill Free', 0, 50, 100]);
      const ownRule = await newRule(seller, 'DE', 'DE');
      const csv = async (markRouted, extra = {}) => (await seller('POST', `/api/export-rules/${ownRule}/csv`, { markRouted, ...extra })).data;
      let file = await csv(false);
      assert.deepEqual([file.orderCount, file.overLimitCount], [50, 10]);
      assert.equal((await plan(seller)).orders.used, 0);
      await csv(true);
      file = await csv(true);
      assert.deepEqual([file.orderCount, file.overLimitCount], [0, 10]);
      assert.equal((await csv(false, { includeSent:true })).orderCount, 50, 'sent ones can be downloaded again');
      assert.equal((await plan(seller)).orders.used, 50);
      const listed = (await seller('GET', '/api/export-rules')).data;
      assert.deepEqual([listed.plan.ordersUsed, listed.rules.find(rule => rule.id === ownRule).overLimitCount], [50, 10]);

      // Checkout, no trial.
      assert.equal((await seller('POST', '/api/billing/checkout', { plan:'yearly' })).data.url, 'https://stripe.test/pay');
      const checkout = stripe.calls.at(-1).params;
      assert.equal(checkout['line_items[0][price]'], 'price_month', 'old yearly links pay monthly');
      assert.equal(checkout['subscription_data[metadata][tier]'], 'business');
      assert.ok(!Object.keys(checkout).some(key => key.includes('trial')));
      assert.match(checkout['custom_text[submit][message]'], /^Includes 500 orders a month\. Extra orders are 5¢ each, charged on the 3rd/);

      const mine = subscription('sub_3', { cents:29000, interval:'year', metadata:{ tier:'business', plan:'yearly', user_id:'3' } });
      // The same event from a seller's own Stripe account changes nothing.
      await webhook('customer.subscription.created', { ...mine, metadata:{ ...mine.metadata, user_id:'1' } }, { account:'acct_1' });
      assert.equal((await plan(client)).tier, 'free');
      stripe.subscriptions.set('sub_3', mine);
      // Paid with another email than the account's.
      assert.equal(await webhook('checkout.session.completed', { mode:'subscription', subscription:'sub_3', customer:'cus_sub_3', customer_details:{ email:'other@example.com' } }), 200);
      view = await plan(seller);
      assert.deepEqual([view.name, view.price.cents, view.price.interval, view.orders.included], ['Omnifill Business', 29000, 'year', 500]);
      assert.ok(view.renewsOn);
      assert.equal((await importOrders(seller, 'b', 460)).status, 200);
      await csv(true);
      view = await plan(seller);
      assert.deepEqual([view.orders.used, view.orders.extra, view.orders.extraCostCents], [520, 20, 100]);
      assert.equal((await seller('POST', '/api/billing/checkout', { plan:'monthly' })).status, 409);
      assert.equal((await seller('DELETE', '/api/auth/account', { password:'x' })).status, 401);

      // Scale, made by hand in Stripe.
      stripe.subscriptions.set('sub_3', subscription('sub_3', { cents:39900, metadata:{ tier:'scale', user_id:'3' } }));
      view = await plan(seller);
      assert.deepEqual([view.name, view.tier, view.price.cents, view.orders.included, view.orders.extra], ['Omnifill Scale', 'scale', 39900, 10000, 0]);

      // A failed card keeps the plan while Stripe retries. After that it is over.
      stripe.subscriptions.set('sub_3', { ...mine, status:'past_due' });
      assert.deepEqual([(await plan(seller)).tier, (await plan(seller)).status], ['business', 'past_due']);
      stripe.subscriptions.set('sub_3', { ...mine, status:'canceled' });
      assert.equal((await plan(seller)).tier, 'free');

      // Access given by a warehouse before these plans has no limit and no charges.
      await importOrders(gifted, 'g', 60);
      await gifted('POST', `/api/export-rules/${await newRule(gifted, 'DE', 'DE')}/csv`, { markRouted:true });
      view = await plan(gifted);
      assert.deepEqual([view.orders.used, view.orders.included, view.orders.extraCostCents, view.price], [60, null, 0, null]);

      // A warehouse without a plan receives nothing. The file counts on the seller's plan.
      const made = await client('POST', '/api/export-rules', {
        name:'EU', destination:'EU', active:true, criteria:{ countries:['DE'], paidOnly:true, excludeRouted:true, requireProduct:false }, mapping:[{ header:'Ref', field:'order_id' }],
      });
      const ruleId = made.data.rule.id;
      assert.equal((await client('PUT', `/api/export-rules/${ruleId}/partner`, { partnerId:1 })).status, 200);
      const send = async (status = 200) => assert.equal((await client('POST', `/api/export-rules/${ruleId}/partner/send`, {})).status, status);
      const batches = async () => (await warehouse('GET', '/api/partner/work')).data.batches.length;
      const linkedRule = async () => (await client('GET', '/api/export-rules')).data.rules.find(rule => rule.id === ruleId);
      await importOrders(client, 'c', 40);
      await send(409);
      assert.equal((await linkedRule()).partnerReceives, false);
      assert.equal((await client('POST', `/api/export-rules/${ruleId}/csv`, { markRouted:true })).data.orderCount, 40);
      assert.deepEqual([(await plan(client)).orders.used, (await plan(client)).warehouses], [40, [{ name:'Northdock', pays:false, until:null, orders:0, logo:null }]]);
      let wh = (await warehouse('GET', '/api/partner/billing')).data;
      assert.deepEqual([wh.tier, wh.orders.used, wh.upgrade.month, wh.receivesUntil], ['none', 0, 9900, null]);
      assert.deepEqual([await batches(), (await warehouse('GET', '/api/partner/me')).data.receives], [0, false]);
      const [file40] = (await client('GET', `/api/export-rules/${ruleId}/batches`)).data.batches;
      assert.equal((await client('POST', `/api/export-rules/${ruleId}/batches/${file40.id}/undo`)).status, 200);
      assert.equal((await plan(client)).orders.used, 0);

      // With a plan it covers all of them, and its clients are not stopped at 50.
      assert.equal((await warehouse('POST', '/api/partner/billing/checkout')).status, 200);
      assert.equal(stripe.calls.at(-1).params['line_items[0][price]'], 'price_wh');
      const theirs = subscription('sub_w', { cents:9900, metadata:{ tier:'warehouse', plan:'monthly', partner_id:'1' } });
      stripe.subscriptions.set('sub_w', theirs);
      assert.equal(await webhook('customer.subscription.created', theirs), 200);
      assert.equal((await importOrders(client, 'e', 240)).status, 200);
      view = await plan(client);
      assert.deepEqual([view.orders.used, view.warehouses[0].pays], [0, true]);
      assert.equal(await batches(), 0, 'the file from before stays out');
      await send();
      assert.deepEqual([await batches(), (await linkedRule()).partnerReceives], [1, true]);
      // Undone and sent again counts once.
      const [last] = (await client('GET', `/api/export-rules/${ruleId}/batches`)).data.batches;
      assert.equal((await client('POST', `/api/export-rules/${ruleId}/batches/${last.id}/undo`)).status, 200);
      assert.equal((await warehouse('GET', '/api/partner/billing')).data.orders.used, 0);
      await send();
      await send(400);
      wh = (await warehouse('GET', '/api/partner/billing')).data;
      assert.deepEqual([wh.name, wh.price.cents, wh.orders.used, wh.orders.included], ['Omnifill Partner', 9900, 280, 2000]);
      assert.deepEqual(wh.clients, [{ name:'u1@example.com', orders:280 }]);
      assert.equal((await plan(client)).orders.used, 0);

      // Orders the client sends somewhere else use up the client's own plan.
      const own = await client('POST', '/api/export-rules', {
        name:'US', destination:'US', active:true, criteria:{ countries:['US'], paidOnly:true, excludeRouted:true, requireProduct:false }, mapping:[{ header:'Street', field:'address_line1' }, { header:'Ref', field:'order_id' }],
      });
      await importOrders(client, 'f', 5, 'US');
      await client('POST', `/api/export-rules/${own.data.rule.id}/csv`, { markRouted:true });
      assert.equal((await plan(client)).orders.used, 5);
      // The client's own 50 are used up, the warehouse still gets everything.
      await importOrders(client, 'h', 60, 'US');
      assert.equal((await client('POST', `/api/export-rules/${own.data.rule.id}/csv`, { markRouted:true })).data.orderCount, 45);
      await importOrders(client, 'i', 30);
      await send();
      assert.deepEqual([(await plan(client)).orders.used, (await plan(client)).warehouses[0].orders], [50, 310]);
      // Undoing the file gives them back.
      const [usBatch] = (await client('GET', `/api/export-rules/${own.data.rule.id}/batches`)).data.batches;
      assert.equal((await client('POST', `/api/export-rules/${own.data.rule.id}/batches/${usBatch.id}/undo`)).status, 200);
      assert.equal((await plan(client)).orders.used, 5);

      // Only the people who run the warehouse see and pay its bill.
      assert.equal((await client('GET', '/api/partner/billing')).status, 403);
      assert.equal((await warehouse('POST', '/api/partner/billing/portal')).data.url, 'https://stripe.test/portal');
      assert.equal(await webhook('customer.subscription.deleted', { ...theirs, status:'canceled' }), 200);
      stripe.subscriptions.set('sub_w', { ...theirs, status:'canceled' });
      // 14 more days, and what it received stays.
      wh = (await warehouse('GET', '/api/partner/billing')).data;
      assert.deepEqual([wh.tier, wh.receivesUntil], ['none', new Date(Date.now() + 14 * 86400e3).toISOString().slice(0, 10)]);
      await importOrders(client, 'k', 3);
      await send();
      assert.equal(await batches(), 3);
    });
  } finally {
    stripeServer.close();
    rmSync(dir, { recursive:true, force:true });
  }
});

test('a connected app sees its owner\'s real plan, without admin rights', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-app-plan-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    const month = new Date().toISOString().slice(0, 7);
    // 1 is on Free, 2 is an admin. Both sent 60 orders this month.
    for (const id of [1, 2]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
      for (let i = 0; i < 60; i += 1) db.prepare(`INSERT INTO warehouse_orders (partner_id, user_id, order_id, month, covered) VALUES (0, ?, ?, ?, 0)`).run(id, `u${id}-${i}`, month);
    }
    db.prepare(`INSERT OR IGNORE INTO admin_users (email) VALUES ('U2@example.com')`).run();
    db.close();

    await withServer(dbPath, async () => {
      const connect = async id => {
        const user = as(id);
        await user('PATCH', '/api/agent-interface/settings', { enabled:true, allowedScopes:['dashboard.read', 'routing.read'] });
        const { data } = await user('POST', '/api/agent-interface/tokens', { name:'App', scopes:['dashboard.read', 'routing.read'] });
        assert.ok(data.createdToken);
        return async (name, args = {}) => {
          const response = await fetch(`http://127.0.0.1:${PORT}/api/mcp`, {
            method:'POST',
            headers:{ authorization:`Bearer ${data.createdToken.token}`, 'content-type':'application/json', accept:'application/json, text/event-stream' },
            body:JSON.stringify({ jsonrpc:'2.0', id:1, method:'tools/call', params:{ name, arguments:args } }),
          });
          const { result } = await response.json();
          return result.isError ? result : JSON.parse(result.content[0].text);
        };
      };
      const [seller, admin] = [await connect(1), await connect(2)];
      const unlimited = { paid:true, orderLimit:null, ordersRemaining:null, ordersUsed:60 };
      const free = { paid:false, orderLimit:50, ordersRemaining:0, ordersUsed:60 };
      for (const [app, id, expected] of [[admin, 2, unlimited], [seller, 1, free]]) {
        const account = await app('omnifill_get_account');
        assert.equal(account.isAdmin, false);
        const own = (await as(id)('GET', '/api/auth/me')).data;
        assert.deepEqual(account.plan, own.plan);
        for (const { plan } of [account, await app('omnifill_list_export_rules')]) {
          for (const [key, value] of Object.entries(expected)) assert.equal(plan[key], value, key);
        }
      }
      const refused = await admin('omnifill_api_request', { method:'GET', path:'/api/admin/users' });
      assert.equal(refused.isError, true, 'no admin pages through an app');
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

test('everyone can switch plans, and given access comes back', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-switch-'));
  const dbPath = path.join(dir, 'test.db');
  const stripe = fakeStripe();
  const stripeServer = await startStripeServer(stripe);
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 is on Free, 2 has access for good, 3 is an admin.
    for (const id of [1, 2, 3]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.prepare(`INSERT OR IGNORE INTO admin_users (email) VALUES ('u3@example.com')`).run();
    db.prepare(`INSERT INTO subscriptions (email, user_id, plan, status, billing_source, current_period_end) VALUES ('u2@example.com', 2, 'lifetime', 'active', 'manual', '2099-12-31')`).run();
    db.close();

    await withServer(dbPath, async () => {
      const [seller, gifted, admin] = [1, 2, 3].map(as);
      const plan = async user => (await user('GET', '/api/billing')).data;
      const switchTo = (user, to) => user('POST', '/api/billing/switch', { plan:to });
      const lastParams = () => stripe.calls.at(-1).params;
      // What Stripe has after someone paid for or confirmed a plan. The metadata stays from the first purchase.
      const price = { business:['price_month', 2900], scale:['price_scale', 39900] };
      const on = (id, userId, tier, rest = {}) => {
        const sub = subscription(id, { cents:price[tier][1], metadata:{ tier:'business', user_id:String(userId) }, schedule:null, ...rest });
        Object.assign(sub.items.data[0], { id:`si_${id}` }).price.id = price[tier][0];
        stripe.subscriptions.set(id, sub);
        return sub;
      };

      assert.equal((await switchTo(seller, 'scale')).status, 409, 'nothing to switch on Free');
      assert.equal((await seller('POST', '/api/billing/checkout', { plan:'scale' })).status, 200);
      assert.deepEqual([lastParams()['line_items[0][price]'], lastParams()['metadata[tier]']], ['price_scale', 'scale']);

      // Business to Scale, confirmed on Stripe's page.
      await webhook('customer.subscription.created', on('sub_1', 1, 'business'));
      assert.equal((await plan(seller)).tier, 'business');
      assert.equal((await seller('POST', '/api/billing/checkout', { plan:'scale' })).status, 409, 'never two subscriptions');
      assert.equal((await switchTo(seller, 'business')).status, 409);
      assert.equal((await switchTo(seller, 'enterprise')).status, 400);
      assert.equal((await switchTo(seller, 'scale')).data.url, 'https://stripe.test/portal');
      const flow = key => lastParams()[`flow_data[subscription_update_confirm]${key}`];
      assert.deepEqual([lastParams().configuration, flow('[subscription]'), flow('[items][0][id]'), flow('[items][0][price]')], ['bpc_switch', 'sub_1', 'si_sub_1', 'price_scale']);
      await webhook('customer.subscription.updated', on('sub_1', 1, 'scale'));
      let view = await plan(seller);
      assert.deepEqual([view.tier, view.price.cents, view.orders.included, view.next], ['scale', 39900, 10000, null]);

      // Back to Business: planned for the end of the month, and taken back.
      const schedule = { id:'sched_1', phases:[{ items:[{ price:'price_scale' }] }, { items:[{ price:'price_month' }] }] };
      on('sub_1', 1, 'scale', { schedule });
      view = await plan(seller);
      assert.deepEqual([view.tier, view.next.name], ['scale', 'Omnifill Business']);
      await webhook('customer.subscription.updated', { ...stripe.subscriptions.get('sub_1'), schedule:'sched_1' });
      assert.equal((await switchTo(seller, 'free')).status, 409, 'keep the plan first');
      assert.equal((await seller('POST', '/api/billing/keep')).status, 200);
      assert.equal((await plan(seller)).next, null);
      // It starts in the middle of a calendar month: Scale's allowance still counts for this one.
      on('sub_1', 1, 'business');
      view = await plan(seller);
      assert.deepEqual([view.tier, view.price.cents, view.orders.included], ['business', 2900, 10000]);

      // To Free, taken back, then a failed card.
      assert.equal((await switchTo(seller, 'free')).status, 200);
      assert.deepEqual([lastParams().configuration, lastParams()['flow_data[type]']], ['bpc_general', 'subscription_cancel']);
      on('sub_1', 1, 'business', { cancel_at_period_end:true });
      assert.ok((await plan(seller)).endsOn);
      assert.equal((await seller('POST', '/api/billing/keep')).status, 200);
      assert.equal((await plan(seller)).endsOn, null);
      on('sub_1', 1, 'business', { status:'past_due' });
      assert.equal((await switchTo(seller, 'scale')).status, 409);
      assert.equal((await switchTo(seller, 'free')).status, 200);
      on('sub_1', 1, 'business', { status:'canceled' });
      view = await plan(seller);
      assert.deepEqual([view.tier, view.viaStripe], ['free', false]);

      // Given access: a paid plan can be bought, and cancelling brings the access back.
      view = await plan(gifted);
      assert.deepEqual([view.name, view.tier, view.freeAccess, view.viaStripe], ['Free access', 'unlimited', false, false]);
      assert.equal((await gifted('POST', '/api/billing/checkout', { plan:'business' })).status, 200);
      await webhook('customer.subscription.created', on('sub_2', 2, 'business'));
      view = await plan(gifted);
      assert.deepEqual([view.tier, view.orders.included, view.freeAccess], ['business', 500, true]);
      await webhook('customer.subscription.updated', on('sub_2', 2, 'scale'));
      await webhook('customer.subscription.deleted', on('sub_2', 2, 'scale', { status:'canceled' }));
      view = await plan(gifted);
      assert.deepEqual([view.name, view.tier, view.orders.included, view.viaStripe], ['Free access', 'unlimited', null, false]);
      assert.equal((await gifted('POST', '/api/billing/checkout', { plan:'scale' })).status, 200);

      // An admin is not held to a plan that has ended.
      assert.equal((await admin('POST', '/api/billing/checkout', { plan:'scale' })).status, 200);
      await webhook('customer.subscription.created', on('sub_3', 3, 'scale'));
      assert.equal((await plan(admin)).tier, 'scale');
      on('sub_3', 3, 'scale', { status:'canceled' });
      view = await plan(admin);
      assert.deepEqual([view.name, view.tier, view.orders.included], ['Free access', 'unlimited', null]);
    });
  } finally {
    stripeServer.close();
    rmSync(dir, { recursive:true, force:true });
  }
});
