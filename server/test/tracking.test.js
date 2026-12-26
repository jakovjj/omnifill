import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { storedToken } from './session.js';

const PORT = 3192;
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tokenFor = id => String(id).repeat(64).slice(0, 64);

const withServer = async (dbPath, run) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir, stdio: 'ignore',
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1' },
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

test('a seller adds tracking numbers to the orders of a warehouse outside Omnifill', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-tracking-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 and 3 sell, 2 runs a warehouse that is connected to 1.
    for (const id of [1, 2, 3]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.exec(`
      INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock');
      INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 2, 'owner');
      INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'));
      INSERT INTO partner_subscriptions (partner_id, status) VALUES (1, 'active');
    `);
    const order = db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, address_line1, city, postal_code, country, product, qty, status, date)
      VALUES (?, ?, 'stripe', ?, 'Clara', 'Weiss', 'Hauptstrasse 1', 'Berlin', '10719', ?, 'Box', 1, 'paid', '2026-01-10')`);
    for (const [id, user, country] of [['DE1', 1, 'DE'], ['DE2', 1, 'DE'], ['DE3', 1, 'DE'], ['US1', 1, 'US'], ['US2', 1, 'US'], ['X1', 3, 'DE']]) order.run(id, user, `src-${id}`, country);
    db.close();

    await withServer(dbPath, async () => {
      const seller = as(1);
      const warehouse = as(2);
      const all = async who => new Map((await who('GET', '/api/orders')).data.map(item => [item.source_id.slice(4), item]));
      const id = Object.fromEntries([...await all(seller), ...await all(as(3))].map(([name, item]) => [name, item.id]));
      const make = async (name, countries) => (await seller('POST', '/api/export-rules', {
        name, destination:name, active:true, criteria:{ requireProduct:false, countries, paidOnly:true, excludeRouted:true }, mapping:[{ header:'Street', field:'address_line1' }, { header:'Ref', field:'order_id' }],
      })).data.rule.id;
      const file = await make('Plain', ['DE']);
      const linked = await make('Linked', ['US']);
      assert.equal((await seller('PUT', `/api/export-rules/${linked}/partner`, { partnerId:1 })).status, 200);
      const add = (orders, extra = {}, who = seller) => who('POST', '/api/orders/tracking', { orders, ...extra }).then(answer => answer.data);

      // An order that was not sent gets no number, unless it is marked as sent with it.
      let answer = await add([{ id:id.DE1, tracking:'T1' }]);
      assert.deepEqual([answer.updated, answer.markedSent, answer.skipped.notSent], [0, 0, 1]);
      answer = await add([{ id:id.DE1, tracking:' T1 ', carrier:'DHL' }], { markSent:true });
      assert.deepEqual([answer.updated, answer.markedSent], [1, 1]);
      let orders = await all(seller);
      assert.equal(orders.get('DE1').order_state, 'sent');
      assert.equal(orders.get('DE2').order_state, 'ready');
      const [shipment] = orders.get('DE1').shipments;
      assert.deepEqual([shipment.name, shipment.carrier, shipment.tracking, shipment.ruleId, shipment.byWarehouse], ['Plain', 'DHL', 'T1', file, false]);
      // It is in the sent batches, and not in the next file.
      const batches = async () => (await seller('GET', `/api/export-rules/${file}/batches`)).data.batches;
      assert.equal((await batches())[0].trackedCount, 1);
      assert.deepEqual((await seller('GET', `/api/export-rules/${file}/preview`)).data.orderIds.includes(id.DE1), false);

      // A new number replaces the old one, an empty one takes it off.
      await add([{ id:id.DE1, tracking:'T2' }]);
      assert.equal((await all(seller)).get('DE1').shipments[0].tracking, 'T2');
      await add([{ id:id.DE1, tracking:'' }]);
      orders = await all(seller);
      assert.deepEqual(orders.get('DE1').shipments, []);
      assert.equal(orders.get('DE1').order_state, 'sent');

      // Orders of a connected warehouse: never marked as sent from here, and it adds its own numbers.
      answer = await add([{ id:id.US1, tracking:'T3' }], { markSent:true });
      assert.deepEqual([answer.updated, answer.markedSent, answer.skipped.notSent], [0, 0, 1]);
      assert.equal((await warehouse('GET', '/api/partner/work')).data.orders.length, 0);
      const sent = await seller('POST', `/api/export-rules/${linked}/partner/send`, {});
      assert.equal(sent.status, 200, JSON.stringify(sent.data));
      answer = await add([{ id:id.US1, tracking:'T3' }], { markSent:true });
      assert.deepEqual([answer.updated, answer.skipped.inOmnifill], [0, 1]);
      await warehouse('POST', '/api/partner/shipments', { orders:[{ clientUserId:1, id:id.US1, carrier:'UPS', tracking:'W1' }] });
      await add([{ id:id.US1, tracking:'' }]);
      const [own] = (await all(seller)).get('US1').shipments;
      assert.deepEqual([own.name, own.tracking, own.byWarehouse], ['Northdock', 'W1', true]);

      // Ignored orders and orders of somebody else stay as they are.
      await seller('PATCH', `/api/orders/${id.DE3}`, { status:'ignored' });
      answer = await add([{ id:id.DE3, tracking:'T4' }, { id:id.X1, tracking:'T5' }], { markSent:true });
      assert.deepEqual([answer.updated, answer.markedSent, answer.skipped.ignored, answer.skipped.notFound], [0, 0, 1, 1]);
      assert.equal((await all(as(3))).get('X1').order_state === 'sent', false);

      // Sent again: the number of the first parcel is gone.
      await add([{ id:id.DE1, tracking:'T6' }]);
      await seller('POST', '/api/orders/bulk-action', { action:'reroute', orderIds:[id.DE1] });
      await seller('POST', '/api/orders/bulk-action', { action:'mark_sent', orderIds:[id.DE1] });
      assert.deepEqual((await all(seller)).get('DE1').shipments, []);
      assert.equal((await seller('POST', '/api/orders/tracking', { orders:[] })).status, 400);

      // The same orders made into a file again point at the first batch that had them.
      for (let i = 0; i < 2; i += 1) assert.equal((await seller('POST', `/api/export-rules/${file}/csv`, { includeSent:true })).status, 200);
      const [again, first] = await batches();
      assert.deepEqual([first.repeatOf, again.repeatOf], [null, first.id]);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

test('an order for two warehouses is not marked as sent by one tracking number', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-tracking-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    db.exec(`
      INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (1, 'u1', 'u1@example.com', 'x', 1);
      INSERT INTO sessions (token, user_id, expires_at) VALUES ('${storedToken(tokenFor(1))}', 1, datetime('now', '+1 hour'));
      INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX'), (2, 1, 'Poster', 'POSTER');
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, address_line1, city, postal_code, country, product, qty, status, date)
        VALUES ('S1', 1, 'stripe', 'src-S1', 'Clara', 'Weiss', 'Hauptstrasse 1', 'Berlin', '10719', 'DE', 'Box', 1, 'paid', '2026-01-10');
    `);
    db.close();
    await withServer(dbPath, async () => {
      const seller = as(1);
      const [{ id }] = (await seller('GET', '/api/orders')).data;
      const items = new DatabaseSync(dbPath);
      items.exec('PRAGMA busy_timeout = 3000');
      items.prepare(`DELETE FROM order_items WHERE order_id = ?`).run(id);
      for (const [product, name] of [[1, 'Box'], [2, 'Poster']]) items.prepare(`INSERT INTO order_items (order_id, user_id, product_id, raw_name, quantity) VALUES (?, 1, ?, ?, 1)`).run(id, product, name);
      items.close();
      const make = async (name, productIds) => (await seller('POST', '/api/export-rules', {
        name, destination:name, active:true, criteria:{ requireProduct:false, countries:[], productIds, paidOnly:true, excludeRouted:true }, mapping:[{ header:'Street', field:'address_line1' }, { header:'Ref', field:'order_id' }],
      })).data.rule.id;
      await make('Boxes', [1]);
      const posters = await make('Posters', [2]);
      const [order] = (await seller('GET', '/api/orders')).data;
      assert.equal(order.fulfillment_destinations.length, 2);
      const { data } = await seller('POST', '/api/orders/tracking', { orders:[{ id, tracking:'T1' }], markSent:true });
      assert.deepEqual([data.updated, data.markedSent, data.skipped.notSent], [0, 0, 1]);
      assert.equal((await seller('GET', '/api/orders')).data[0].order_state, 'ready');
      // Once both have it, the number needs a warehouse.
      await seller('POST', '/api/orders/bulk-action', { action:'mark_sent', orderIds:[id] });
      const db2 = new DatabaseSync(dbPath);
      db2.exec('PRAGMA busy_timeout = 3000');
      db2.prepare(`INSERT OR IGNORE INTO order_sends (user_id, order_id, rule_id, shipping, item_keys_json) VALUES (1, ?, ?, 1, '[]')`).run(id, posters);
      db2.close();
      const add = extra => seller('POST', '/api/orders/tracking', { orders:[{ id, tracking:'T1' }], ...extra }).then(answer => answer.data);
      assert.equal((await add()).skipped.severalWarehouses, 1);
      assert.equal((await add({ ruleId:posters })).updated, 1);
      assert.equal((await seller('GET', '/api/orders')).data[0].shipments[0].name, 'Posters');
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

// The reading half runs in the browser. It has no JSX, so it can run here as it is.
const reader = () => {
  const read = name => readFileSync(path.join(serverDir, '../assets/dashboard', name), 'utf8');
  const format = read('00b-file-format.js');
  const parse = format.slice(format.indexOf('const ofParseCsv'), format.indexOf('// Which field a column name means'));
  const logic = read('00c-tracking.js').split('// ── Screen ──')[0];
  return new Function(`${parse}${logic}; return { trackingTable, trackingColumns, trackingMatches };`)();
};
const ORDERS = [
  { key:'a', id:'AAAA-1', numbers:['AAAA-1', '1001'], name:'Clara Weiß', postal:'10719' },
  { key:'b', id:'BBBB-2', numbers:['BBBB-2', '1002'], name:'Jiří Novák', postal:'998 47' },
  { key:'c', id:'CCCC-3', numbers:['CCCC-3', '1003'], name:'Ana Horvat', postal:'10000', tracking:'T9' },
  { key:'d', id:'DDDD-4', numbers:['DDDD-4', '1004'], name:'Ana Horvat', postal:'10000' },
  { key:'e', id:'EEEE-5', numbers:['EEEE-5', '1005'], name:'Eve Old', postal:'2000', closed:true },
];
const match = (text, needsNumber = true) => {
  const { trackingTable, trackingColumns, trackingMatches } = reader();
  const table = trackingTable(text);
  const { pick, byPerson } = trackingColumns(table, ORDERS);
  const result = trackingMatches(table, pick, byPerson, ORDERS, { needsNumber });
  return { ...result, pick, columns:table.columns, list:[...result.found.values()].map(({ order, tracking, carrier }) => [order.key, tracking, carrier]) };
};

test('reads a warehouse file by order number', () => {
  const result = match('Shipped in December\nDate;Ref;Tracking URL;Parcel number;Carrier\n2026-12-01;aaaa-1;http://x;111;DHL\n2026-12-01;AAAA-1;http://x;111;DHL\n2026-12-01;AAAA-1;http://x;222;DHL\n2026-12-01;1002;http://x;333;GLS\n2026-12-01;1003;http://x;;GLS\n2026-12-01;1004;http://x;1.23E+13;GLS\n2026-12-01;1005;http://x;555;GLS\n2026-12-01;9999;http://x;666;GLS'.replace('Shipped in December\n', ''));
  assert.deepEqual(result.list, [['a', '111, 222', 'DHL'], ['b', '333', 'GLS']]);
  assert.deepEqual([result.empty, result.cut, result.closed.size, result.unknown], [1, 1, 1, 1]);
  // A warehouse can mark an order shipped without a number.
  assert.deepEqual(match('Ref,Tracking\n1003,', false).list, [['c', '', '']]);
});

test('skips title rows and finds a tracking column without a telling name', () => {
  const result = match('Report,,\nid,code,phone\nAAAA-1,CZ0012345678,00420123456789\nBBBB-2,CZ0012345679,00420123456780');
  assert.deepEqual(result.columns, ['id', 'code', 'phone']);
  assert.deepEqual(result.list, [['a', 'CZ0012345678', ''], ['b', 'CZ0012345679', '']]);
});

test('without an order number it uses the name and postal code, and never guesses', () => {
  const result = match('RecipientName,PostalCode,Tracking number\nWEISS CLARA,10719,T1\nJiri Novak,99847,T2\nAna Horvat,10000,T3\nAna Horvat,10000,T9\nNobody,1,T4');
  assert.equal(result.pick.order, 'person');
  // Ana ordered twice, so T3 could be for either. T9 is on one of them already.
  assert.deepEqual(result.list, [['a', 'T1', ''], ['b', 'T2', ''], ['c', 'T9', '']]);
  assert.deepEqual([...result.several], ['Ana Horvat']);
  assert.equal(result.unknown, 1);
});
