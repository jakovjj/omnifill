import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { storedToken } from './session.js';

const PORT = 3196;
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tokenFor = id => String(id).repeat(64).slice(0, 64);

const withServer = async (dbPath, run, env = {}) => {
  const child = spawn(process.execPath, ['--no-warnings', 'index.js'], {
    cwd: serverDir,
    env: { PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath,
      OMNIFILL_DISABLE_BACKGROUND_JOBS:'1', EMAIL_ENABLED:'false', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1', ...env },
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
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    for (const [id, name] of [[1, 'Northdock'], [2, 'Other']]) {
      db.prepare(`INSERT INTO partners (id, name, slug) VALUES (?, ?, ?)`).run(id, name, name.toLowerCase());
      db.prepare(`INSERT INTO partner_users (partner_id, user_id, role) VALUES (?, ?, 'owner')`).run(id, id + 1);
    }
    db.prepare(`INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'))`).run();
    db.exec(`INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX')`);
    const order = db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, email, address_line1, city, postal_code, country, product, product_id, qty, amount, currency, status, date)
      VALUES (?, 1, 'stripe', ?, 'Clara', 'Weiss', 'c@example.com', 'Hauptstrasse 1', 'Berlin', '10719', ?, 'Box', 1, 1, '49.90', 'eur', 'paid', '2026-01-10')`);
    for (const [id, country] of [['DE1', 'DE'], ['DE2', 'DE'], ['US1', 'US']]) order.run(id, `src-${id}`, country);
    db.exec(`INSERT INTO partner_subscriptions (partner_id, status) SELECT id, 'active' FROM partners`);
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

      assert.deepEqual((await seller('GET', '/api/export-rules')).data.partners, [{ id:1, name:'Northdock', logo:null }]);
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

test('accepting a warehouse invitation leaves nothing to set up', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-invite-'));
  const dbPath = path.join(dir, 'test.db');
  const inviteToken = id => `invitation${id}`.padEnd(40, 'x');
  const invitation = (id, action = '', method = 'POST', body = {}, cookie = '') => fetch(`http://127.0.0.1:${PORT}/api/partner/client-invitations/${inviteToken(id)}${action}`, {
    method, redirect:'manual', headers:{ 'content-type':'application/json', cookie }, body:method === 'GET' ? undefined : JSON.stringify(body),
  });
  const accept = (id, as = id, body = {}) => invitation(id, '/accept', 'POST', body, `p2s_token=${tokenFor(as)}`);
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 to 4 sell, 5 runs the warehouse. 6 to 9 have no working account yet.
    for (const id of [1, 2, 3, 4, 5]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (10, 'u10', 'u10@example.com', 'x', 1)`).run();
    db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, 10, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(10)));
    db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (7, 'u7', 'u7@example.com', 'x', 0)`).run();
    db.prepare(`INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock')`).run();
    db.prepare(`INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 5, 'owner')`).run();
    for (const id of [1, 2, 3, 4, 6, 7, 8, 9]) {
      db.prepare(`INSERT INTO partner_clients (id, partner_id, email, status) VALUES (?, 1, ?, 'pending')`).run(id, `u${id}@example.com`);
      db.prepare(`INSERT INTO partner_client_invites (client_id, partner_id, email, token_hash, sent_by, expires_at) VALUES (?, 1, ?, ?, 5, datetime('now', '+1 day'))`)
        .run(id, `u${id}@example.com`, createHash('sha256').update(inviteToken(id)).digest('hex'));
    }
    db.exec(`INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX')`);
    db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, address_line1, city, postal_code, country, product, product_id, qty, status, date)
      VALUES ('DE1', 1, 'stripe', 'src-DE1', 'Clara', 'Weiss', 'Hauptstrasse 1', 'Berlin', '10719', 'DE', 'Box', 1, 1, 'paid', '2026-01-10')`).run();
    db.exec(`INSERT INTO partner_subscriptions (partner_id, status) SELECT id, 'active' FROM partners`);
    db.close();

    await withServer(dbPath, async () => {
      const rulesOf = async id => (await as(id)('GET', '/api/export-rules')).data.rules.filter(rule => !rule.criteria.allOrders);
      const addRule = (id, name, countries) => as(id)('POST', '/api/export-rules', { name, active:true, criteria:{ countries } });

      // No warehouse yet: it appears by itself, takes every order, and sends nothing on its own.
      assert.deepEqual(await (await accept(1)).json(), { warehouse:'Northdock' });
      const [made] = await rulesOf(1);
      assert.deepEqual([made.name, made.partnerId, made.criteria.countries], ['Northdock', 1, []]);
      const warehouse = as(5);
      assert.deepEqual((await warehouse('GET', '/api/partner/work')).data.orders, []);
      assert.equal((await warehouse('GET', '/api/partner/clients')).data.clients.find(client => client.userId === 1).linked, true);
      assert.equal((await as(1)('POST', `/api/export-rules/${made.id}/partner/send`, {})).data.orderCount, 1);
      assert.equal((await warehouse('GET', '/api/partner/work')).data.orders.length, 1);

      // The same warehouse, so far served by file, is connected instead of listed twice.
      await addRule(2, 'northdock', ['DE']);
      await accept(2);
      assert.deepEqual((await rulesOf(2)).map(rule => [rule.name, rule.partnerId]), [['northdock', 1]]);

      // Another name is another company. The seller's own warehouse keeps every order, and the new one waits for its rules.
      await addRule(3, 'My warehouse', []);
      await accept(3);
      const [invited, mine] = await rulesOf(3);
      assert.deepEqual([mine.name, mine.partnerId, mine.criteria.countries, invited.name, invited.partnerId], ['My warehouse', null, [], 'Northdock', 1]);
      assert.deepEqual([mine.criteria.takesRest, invited.criteria.takesRest, invited.criteria.countries], [true, undefined, ['__NONE__']]);

      // Another warehouse keeps its countries, and its orders never move over.
      await addRule(4, 'EU warehouse', ['DE', 'FR']);
      await accept(4);
      const [added, kept] = await rulesOf(4);
      assert.deepEqual([kept.name, kept.partnerId, added.name, added.partnerId], ['EU warehouse', null, 'Northdock', 1]);
      assert.deepEqual([added.criteria.takesRest, added.criteria.countries, kept.criteria.takesRest], [true, [], undefined]);

      // Accepting twice changes nothing, and neither does a seller who chose otherwise.
      await as(1)('PUT', `/api/export-rules/${made.id}/partner`, { partnerId:null });
      await accept(1);
      assert.deepEqual((await rulesOf(1)).map(rule => rule.partnerId), [null]);

      // A warehouse sees the email before it goes out. Its message is words only.
      const preview = async note => as(5)('POST', '/api/partner/clients/preview', { note });
      const letter = (await preview('Hi <b>there</b>\nSee you soon')).data;
      assert.equal(letter.subject, 'Northdock invited you to connect');
      assert.match(letter.html, /Hi &#60;b&#62;there&#60;\/b&#62;<br>See you soon/);
      assert.ok(!letter.html.includes('href='));
      const chosen = async () => (await as(5)('GET', '/api/partner/me')).data.partner;
      assert.equal((await chosen()).nameChosen, false);
      assert.equal((await as(5)('PUT', '/api/partner/setup', { name:'Harbour' })).status, 200);
      assert.deepEqual([(await chosen()).name, (await chosen()).nameChosen], ['Harbour', true]);
      assert.equal((await preview('')).data.subject, 'Harbour invited you to connect');
      await as(5)('PUT', '/api/partner/setup', { name:'Northdock' });
      assert.equal((await preview('Sign in at https://example.com')).status, 400);
      assert.equal((await preview('Go to evil-shop.com now')).status, 400);
      assert.equal((await preview('Ask jo@example.com about v1.2')).status, 200);
      assert.notEqual((await as(1)('POST', '/api/partner/clients/preview', {})).status, 200);

      // Links in older emails open the same page.
      assert.match((await invitation(6, '', 'GET')).headers.get('location'), /\/#invite=invitation6x+$/);
      const details = async id => (await invitation(id, '/details', 'GET')).json();
      assert.deepEqual(await details(6), { state:'open', warehouse:'Northdock', logo:null, email:'u6@example.com', hasAccount:false });
      assert.equal((await details(1)).state, 'connected');
      assert.deepEqual(await (await invitation(99, '/details', 'GET')).json(), { state:'gone' });

      // Signing up from the link needs no code, and connects the new account.
      assert.equal((await invitation(6, '/signup', 'POST', { password:'short' })).status, 400);
      const joined = await invitation(6, '/signup', 'POST', { password:'long enough 1' });
      assert.equal(joined.status, 200);
      const session = joined.headers.get('set-cookie').split(';')[0];
      const theirs = await fetch(`http://127.0.0.1:${PORT}/api/export-rules`, { headers:{ cookie:session } }).then(response => response.json());
      assert.deepEqual(theirs.rules.filter(rule => !rule.criteria.allOrders).map(rule => [rule.name, rule.partnerId]), [['Northdock', 1]]);
      assert.equal((await invitation(6, '/signup', 'POST', { password:'long enough 2' })).status, 410);

      // An account someone else opened with this address, without proving it, does not stand in the way.
      const signIn = password => fetch(`http://127.0.0.1:${PORT}/api/auth/login`, { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify({ identifier:'u7@example.com', password }) });
      assert.equal((await invitation(7, '/signup', 'POST', { password:'long enough 7' })).status, 200);
      assert.equal((await signIn('stranger 1234')).status, 401);
      assert.equal((await signIn('long enough 7')).status, 200);

      // Another account is connected only when its owner says so, and never twice to the same warehouse.
      assert.equal((await accept(8, 5)).status, 409);
      assert.equal((await accept(8, 4, { useThisAccount:true })).status, 409);
      assert.equal((await accept(8, 10)).status, 409);
      assert.equal((await accept(8, 10, { useThisAccount:true })).status, 200);
      assert.deepEqual((await rulesOf(10)).map(rule => rule.partnerId), [1]);
      assert.equal((await warehouse('GET', '/api/partner/clients')).data.clients.find(client => client.userId === 10).email, 'u10@example.com');
      assert.equal((await fetch(`http://127.0.0.1:${PORT}/api/partner/client-invitations/${inviteToken(9)}/accept`, { method:'POST' })).status, 401);

      // Declined stays declined.
      assert.equal((await invitation(9, '/decline')).status, 200);
      assert.equal((await details(9)).state, 'declined');
      assert.equal((await invitation(9, '/signup', 'POST', { password:'long enough 9' })).status, 410);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

test('a warehouse sees ready orders before they are sent, and they can go out by themselves', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-incoming-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    for (const id of [1, 2, 3]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    for (const [id, name] of [[1, 'Northdock'], [2, 'Other']]) {
      db.prepare(`INSERT INTO partners (id, name, slug) VALUES (?, ?, ?)`).run(id, name, name.toLowerCase());
      db.prepare(`INSERT INTO partner_users (partner_id, user_id, role) VALUES (?, ?, 'owner')`).run(id, id + 1);
    }
    db.prepare(`INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'))`).run();
    db.exec(`INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX')`);
    const order = db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, email, address_line1, city, postal_code, country, product, product_id, qty, amount, currency, status, date)
      VALUES (?, 1, 'stripe', ?, 'Clara', 'Weiss', 'c@example.com', ?, 'Berlin', '10719', ?, 'Box', 1, 2, '49.90', 'eur', ?, '2026-01-10')`);
    for (const [id, street, country, status] of [
      ['OK1', 'Hauptstrasse 1', 'DE', 'paid'], ['OK2', 'Hauptstrasse 2', 'DE', 'paid'],
      ['NOSTREET', '', 'DE', 'paid'], ['HELD', 'Hauptstrasse 3', 'DE', 'problem'], ['IGNORED', 'Hauptstrasse 4', 'DE', 'ignored'], ['US1', 'Main St 1', 'US', 'paid'],
    ]) order.run(id, `src-${id}`, street, country, status);
    db.close();

    await withServer(dbPath, async () => {
      const seller = as(1);
      const warehouse = as(2);
      const other = as(3);
      const id = Object.fromEntries((await seller('GET', '/api/orders')).data.map(item => [item.source_id.slice(4), item.id]));
      const rule = await seller('POST', '/api/export-rules', { name:'EU', destination:'EU', active:true, criteria:{ countries:['DE'] }, mapping:[{ header:'Ref', field:'order_id' }] });
      const ruleId = rule.data.rule.id;
      const work = async () => (await warehouse('GET', '/api/partner/work')).data;
      const auto = enabled => seller('POST', `/api/export-rules/${ruleId}/partner/auto-push`, { enabled });

      assert.equal((await auto(true)).status, 404);
      assert.deepEqual((await work()).incoming, []);
      await seller('PUT', `/api/export-rules/${ruleId}/partner`, { partnerId:1 });

      // Without a plan the warehouse receives nothing, so it sees nothing either.
      assert.deepEqual((await work()).incoming, []);
      assert.equal((await auto(true)).status, 409);
      const plan = new DatabaseSync(dbPath);
      plan.exec(`INSERT INTO partner_subscriptions (partner_id, status) SELECT id, 'active' FROM partners`);
      plan.close();

      // Only what is ready: nothing held, ignored or meant for somewhere else.
      const first = await work();
      assert.equal(first.incoming.length, 2);
      assert.deepEqual(first.orders, []);
      assert.deepEqual(first.incoming[0].items.map(item => [item.name, item.quantity]), [['Box', 2]]);
      assert.equal(first.incoming[0].auto, false);
      // Not a word about who bought it, where exactly it goes or what it cost.
      assert.doesNotMatch(JSON.stringify(first.incoming), /Clara|Weiss|example\.com"?,"?(address|phone)|Hauptstrasse|Berlin|10719|49\.90|src-/);
      for (const orderId of Object.values(id)) assert.ok(!JSON.stringify(first.incoming).includes(orderId));
      assert.deepEqual((await other('GET', '/api/partner/work')).data.incoming, []);

      // Switched on, ready orders go out at once and later ones join the same open batch.
      assert.equal((await auto(true)).data.orderCount, 2);
      assert.equal((await auto(true)).data.orderCount, 0);
      const sent = await work();
      assert.deepEqual([sent.incoming.length, sent.batches.length, sent.batches[0].orderCount], [0, 1, 2]);
      await seller('PATCH', `/api/orders/${id.NOSTREET}`, { address_line1:'Hauptstrasse 9' });
      assert.equal((await work()).incoming[0].auto, true);
      assert.equal((await auto(true)).data.orderCount, 1);
      const joined = await work();
      assert.deepEqual([joined.batches.length, joined.batches[0].orderCount], [1, 3]);

      // A batch the warehouse picked up is closed: the next order starts a new one.
      await warehouse('POST', `/api/partner/batches/${joined.batches[0].id}/download`, {});
      await seller('PATCH', `/api/orders/${id.HELD}`, { status:'paid' });
      assert.equal((await auto(true)).data.orderCount, 1);
      const next = await work();
      assert.deepEqual(next.batches.map(batch => batch.orderCount), [1, 3]);
      assert.equal(new Set(next.orders.map(item => item.id)).size, 4);

      // Undo takes the batch back and stops the automatic sending.
      const undone = await seller('POST', `/api/export-rules/${ruleId}/batches/${next.batches[0].id}/undo`, {});
      assert.deepEqual([undone.data.orderCount, undone.data.autoStopped], [1, true]);
      const after = await work();
      assert.deepEqual([after.incoming.length, after.incoming[0].auto, after.batches.length], [1, false, 1]);

      // A connection that ends and comes back starts with automatic sending off.
      await auto(true);
      await seller('DELETE', '/api/warehouse-links/1');
      assert.deepEqual((await work()).incoming, []);
      assert.equal((await auto(true)).status, 404);
    });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

test('a seller can use several warehouses, and each order goes to one of them', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-several-'));
  const dbPath = path.join(dir, 'test.db');
  const inviteToken = id => `several${id}`.padEnd(40, 'x');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // An older database allowed one warehouse per seller.
    db.exec(`CREATE UNIQUE INDEX idx_partner_clients_email_current ON partner_clients(email) WHERE status != 'revoked'`);
    // 1 sells, 2 to 4 run warehouses.
    for (const id of [1, 2, 3, 4]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    for (const [id, name] of [[1, 'Northdock'], [2, 'Southdock'], [3, 'Eastdock']]) {
      db.prepare(`INSERT INTO partners (id, name, slug) VALUES (?, ?, ?)`).run(id, name, name.toLowerCase());
      db.prepare(`INSERT INTO partner_users (partner_id, user_id, role) VALUES (?, ?, 'owner')`).run(id, id + 1);
    }
    db.exec(`INSERT INTO partner_subscriptions (partner_id, status) SELECT id, 'active' FROM partners;
      INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX'), (2, 1, 'Poster', 'POSTER')`);
    const order = db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, address_line1, city, postal_code, country, product, product_id, qty, status, date)
      VALUES (?, 1, ?, ?, 'Clara', 'Weiss', 'Hauptstrasse 1', 'Berlin', '10719', ?, ?, ?, 1, 'paid', '2026-01-10')`);
    for (const [id, source, country, product, productId] of [
      ['DE1', 'stripe', 'DE', 'Box', 1], ['US1', 'stripe', 'US', 'Box', 1], ['FR1', 'paypal', 'FR', 'Box', 1], ['POSTER', 'stripe', 'FR', 'Poster', 2], ['UNKNOWN', 'stripe', 'FR', 'Something', null],
    ]) order.run(id, source, `src-${id}`, country, product, productId);
    db.close();

    await withServer(dbPath, async () => {
      const seller = as(1);
      const join = async id => {
        const link = new DatabaseSync(dbPath);
        link.exec('PRAGMA busy_timeout = 3000');
        const client = link.prepare(`INSERT INTO partner_clients (partner_id, email, status) VALUES (?, 'u1@example.com', 'pending')`).run(id).lastInsertRowid;
        link.prepare(`INSERT INTO partner_client_invites (client_id, partner_id, email, token_hash, sent_by, expires_at) VALUES (?, ?, 'u1@example.com', ?, ?, datetime('now', '+1 day'))`)
          .run(client, id, createHash('sha256').update(inviteToken(id)).digest('hex'), id + 1);
        link.close();
        const answer = await seller('POST', `/api/partner/client-invitations/${inviteToken(id)}/accept`, {});
        assert.equal(answer.status, 200);
        return answer.data;
      };
      const rules = async () => Object.fromEntries((await seller('GET', '/api/export-rules')).data.rules.filter(rule => !rule.criteria.allOrders).map(rule => [rule.name, rule]));
      const change = async (name, criteria) => {
        const rule = (await rules())[name];
        const answer = await seller('PATCH', `/api/export-rules/${rule.id}`, { ...rule, criteria });
        assert.equal(answer.status, 200);
        return answer.data.rule;
      };
      const ids = Object.fromEntries((await seller('GET', '/api/orders')).data.map(item => [item.id, item.source_id.slice(4)]));
      // Which orders a warehouse would get now, and which it holds until they are fixed.
      const takes = async name => {
        const { data } = await seller('GET', `/api/export-rules/${(await rules())[name].id}/preview`);
        return { ready:data.orderIds.map(id => ids[id]).sort(), held:data.held.map(item => ids[item.orderId]).sort() };
      };

      // The first one gets everything. The second gets nothing until the seller chooses.
      assert.deepEqual(await join(1), { warehouse:'Northdock' });
      assert.deepEqual(await join(2), { warehouse:'Southdock', needsRules:true, main:'Northdock' });
      // It holds an incomplete order until the seller turns that off.
      assert.deepEqual(await takes('Northdock'), { ready:['DE1', 'FR1', 'POSTER', 'US1'], held:['UNKNOWN'] });
      for (const rule of Object.values(await rules())) assert.deepEqual([rule.criteria.requireProduct, rule.criteria.requireShippingAddress], [true, true]);
      await change('Northdock', { takesRest:true });
      assert.deepEqual(await takes('Northdock'), { ready:['DE1', 'FR1', 'POSTER', 'UNKNOWN', 'US1'], held:[] });
      assert.deepEqual(await takes('Southdock'), { ready:[], held:[] });
      assert.deepEqual((await as(3)('GET', '/api/partner/work')).data.incoming, []);
      assert.equal((await as(2)('GET', '/api/partner/work')).data.incoming.length, 5);

      // By country, and by shop.
      await change('Southdock', { countries:['US'] });
      assert.deepEqual((await takes('Southdock')).ready, ['US1']);
      assert.deepEqual((await takes('Northdock')).ready, ['DE1', 'FR1', 'POSTER', 'UNKNOWN']);
      await change('Southdock', { sources:['paypal'] });
      assert.deepEqual((await takes('Southdock')).ready, ['FR1']);
      assert.deepEqual((await takes('Northdock')).ready, ['DE1', 'POSTER', 'UNKNOWN', 'US1']);

      // Dates only say which batch: an order outside them does not move to the main warehouse.
      await change('Southdock', { sources:['paypal'], datePreset:'custom', dateFrom:'2026-02-01' });
      assert.deepEqual((await takes('Southdock')).ready, []);
      assert.deepEqual((await takes('Northdock')).ready, ['DE1', 'POSTER', 'UNKNOWN', 'US1']);

      // By product. An unknown item could be a poster, so nobody ships it before it is matched.
      await change('Southdock', { productIds:[2] });
      assert.deepEqual(await takes('Southdock'), { ready:['POSTER'], held:['UNKNOWN'] });
      assert.deepEqual(await takes('Northdock'), { ready:['DE1', 'FR1', 'US1'], held:[] });
      assert.deepEqual((await as(3)('GET', '/api/partner/work')).data.incoming.length, 1);

      // A third one starts empty too. Of two that chose the same orders, the older one gets them.
      assert.equal((await join(3)).main, 'Northdock');
      await change('Eastdock', { countries:['FR'] });
      assert.deepEqual((await takes('Northdock')).ready, ['DE1', 'US1']);
      assert.deepEqual(await takes('Eastdock'), { ready:['FR1'], held:[] });
      assert.deepEqual(await takes('Southdock'), { ready:['POSTER'], held:['UNKNOWN'] });
      const older = (await rules()).Southdock.id;
      assert.deepEqual((await rules()).Eastdock.overlaps.map(item => [item.name, item.count, item.gets]), [['Southdock', 1, older]]);
      assert.deepEqual((await rules()).Southdock.overlaps.map(item => [item.name, item.count, item.gets]), [['Eastdock', 1, older]]);
      assert.deepEqual((await rules()).Northdock.overlaps, []);

      // A sent order stays where it went.
      assert.equal((await seller('POST', `/api/export-rules/${(await rules()).Northdock.id}/partner/send`, {})).data.orderCount, 2);
      await change('Eastdock', { countries:['FR', 'DE'] });
      assert.deepEqual((await takes('Eastdock')).ready, ['FR1']);

      // Another main warehouse: the old one waits for the seller to choose.
      assert.equal((await change('Southdock', { takesRest:true })).criteria.takesRest, true);
      assert.deepEqual([(await rules()).Northdock.criteria.takesRest, (await rules()).Northdock.criteria.countries], [false, ['__NONE__']]);
      // Choosing orders ends being the main one.
      assert.equal((await change('Southdock', { takesRest:true, countries:['US'] })).criteria.takesRest, undefined);
      await change('Southdock', { takesRest:true });

      // One added by hand takes nothing away either.
      await seller('POST', '/api/export-rules', { name:'By hand', criteria:{}, newWarehouse:true });
      assert.deepEqual((await rules())['By hand'].criteria.countries, ['__NONE__']);

      // Without a main warehouse, an order no rule takes stays with the seller, also when another one joins.
      await change('Southdock', { countries:['FR'] });
      await change('Eastdock', { countries:['DE'] });
      const order = new DatabaseSync(dbPath);
      order.exec(`UPDATE orders SET status = 'paid' WHERE source_id = 'src-US1'; DELETE FROM order_sends`);
      order.close();
      for (const name of ['Northdock', 'Southdock', 'Eastdock', 'By hand']) assert.ok(!(await takes(name)).ready.includes('US1'));
      assert.deepEqual((await seller('GET', '/api/orders')).data.find(item => item.source_id === 'src-US1').fulfillment_destinations, []);
      await seller('POST', '/api/export-rules', { name:'One more', criteria:{}, newWarehouse:true });
      assert.equal((await rules())['One more'].criteria.takesRest, undefined);

      // Leaving one warehouse leaves the others connected.
      assert.equal((await seller('DELETE', '/api/warehouse-links/3')).status, 200);
      assert.deepEqual((await seller('GET', '/api/export-rules')).data.partners.map(item => item.name), ['Northdock', 'Southdock']);
      // And it can be invited again. No mail server answers here, so the invitation is made but not sent.
      assert.equal((await as(4)('POST', '/api/partner/clients', { emails:['u1@example.com'] })).data.results[0].status, 'email_failed');
    }, { SMTP_HOST:'127.0.0.1', SMTP_PORT:'9', EMAIL_ENABLED:'true' });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

test('a warehouse opens its own workspace, and unpaid orders from a file wait until they are paid', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-own-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    for (const id of [1, 2]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    await withServer(dbPath, async () => {
      const warehouse = as(2);
      assert.equal((await warehouse('GET', '/api/partner/me')).status, 403);
      for (const name of ['', 'Win at evil.com', 'https://x', 'me@x']) assert.equal((await warehouse('POST', '/api/partner/workspace', { name })).status, 400, name);
      assert.equal((await warehouse('POST', '/api/partner/workspace', { name:'  Harbor   Storage ' })).status, 201);
      const { data } = await warehouse('GET', '/api/partner/me');
      assert.equal(data.partner.name, 'Harbor Storage');
      assert.equal(data.role, 'owner');
      assert.equal(data.receives, false);
      assert.equal((await warehouse('POST', '/api/partner/workspace', { name:'Second' })).status, 409);

      const seller = as(1);
      const order = (sourceId, status) => ({ source:'manual', source_id:sourceId, status, firstName:'Ana', lastName:'Test', addressLine1:'Testna 1', city:'Zagreb', postalCode:'10000', country:'HR', product:'Box', qty:1 });
      const send = async (...orders) => assert.equal((await seller('POST', '/api/orders/import', { orders })).status, 200);
      const stateOf = id => { const row = db.prepare(`SELECT status, status_raw FROM orders WHERE source_id = ?`).get(id); return `${row.status}/${row.status_raw}`; };
      await send(order('a', 'pending'), order('b', 'processing'), order('c', 'Partially paid'), order('d', 'paid'));
      assert.deepEqual(['a', 'b', 'c', 'd'].map(stateOf), ['problem/unpaid', 'paid/processing', 'problem/unpaid', 'paid/paid']);
      await send(order('a', 'paid'), order('d', 'pending'));
      assert.deepEqual(['a', 'd'].map(stateOf), ['paid/paid', 'paid/paid']);

      // A new warehouse's file has the whole address.
      await send({ ...order('e', 'paid'), addressLine2:'Flat 4', state:'California', country:'US' });
      const { rule } = (await seller('POST', '/api/export-rules', { name:'US', criteria:{ countries:['US'], requireProduct:false } })).data;
      const { csv } = (await seller('POST', `/api/export-rules/${rule.id}/csv`, { markRouted:false })).data;
      const [columns, row] = csv.replace('\uFEFF', '').split(/\r?\n/).map(line => line.split(','));
      const cell = name => row[columns.indexOf(name)];
      assert.deepEqual([columns.length, cell('Address1'), cell('Address2'), cell('State'), cell('Country')], [13, 'Testna 1', 'Flat 4', 'CA', 'US']);

      // The company is stored, kept when a later import has none, editable, undone with the other edits, and goes in the Company column.
      const company = () => db.prepare(`SELECT id, company FROM orders WHERE source_id = 'f'`).get();
      const f = { ...order('f', 'paid'), country:'AT', postalCode:'1010', city:'Wien' };
      await send({ ...f, company:'  Harbor   Games GmbH ' });
      await send(f);
      assert.equal(company().company, 'Harbor Games GmbH');
      const { id } = company();
      assert.equal((await seller('PATCH', `/api/orders/${id}`, { company:'Pier "7" Games, Ltd' })).data.order.company, 'Pier "7" Games, Ltd');
      const at = (await seller('POST', '/api/export-rules', { name:'AT', criteria:{ countries:['AT'], requireProduct:false }, mapping:[{ header:'Company', field:'company' }, { header:'Name', field:'full_name' }] })).data.rule;
      const file = (await seller('POST', `/api/export-rules/${at.id}/csv`, { markRouted:false })).data.csv;
      assert.match(file, /"Pier ""7"" Games, Ltd",Ana Test/);
      assert.equal((await seller('POST', `/api/orders/${id}/revert`)).status, 200);
      assert.equal(company().company, 'Harbor Games GmbH');
    });
    db.close();
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
