import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DATE_FORMATS, HIDDEN_FIELDS, SEPARATORS, buildFormat, dateFormatsOf, formatDate, normalizeFileFormat } from '../file-format.js';
import { storedToken } from './session.js';

// ── The format of a file ──
const fields = ['blank', 'order_id', 'order_date', 'full_name', 'address_line1', 'postal_code', 'city', 'country', 'country_iso3', 'country_name', 'sku', 'quantity'];
const gets = pairs => ({ columns:pairs.map(([column, field]) => ({ column, gets:field })) });
const sheet = {
  name:'wms.csv',
  content:'Auftrag;Datum;Name;Land;Lager;Gewicht\r\nA1;23.12.2026;Test One;DEU;HAM1;0,4\r\nA2;01.12.2026;Test Two;HRV;HAM1;0,2',
};

test('a format is copied from the file: names, order, separator, dates and fixed texts', () => {
  // The agent names the columns in any order and leaves one out.
  const format = buildFormat({ file:sheet, fields, args:gets([['Lager', 'fixed'], ['Land', 'country'], ['Auftrag', 'order_id'], ['Datum', 'order_date'], ['Name', 'full_name']]) });
  assert.equal(format.separator, 'semicolon');
  assert.deepEqual(format.columns, [
    { header:'Auftrag', field:'order_id' }, { header:'Datum', field:'order_date', format:'DD.MM.YYYY' }, { header:'Name', field:'full_name' },
    { header:'Land', field:'country_iso3' }, { header:'Lager', field:'fixed', value:'HAM1' }, { header:'Gewicht', field:'blank' },
  ]);
  assert.deepEqual(format.sample.values, ['A1', '23.12.2026', 'Test One', 'DEU', 'HAM1', '0,4']);
  assert.ok(format.missing.includes('postal code'));
});

test('what cannot be copied is refused, not guessed', () => {
  assert.throws(() => buildFormat({ file:sheet, fields, args:gets([['Name', 'fixed']]) }), /not the same in every row/);
  assert.throws(() => buildFormat({ file:sheet, fields, args:gets([['Nope', 'city']]) }), /no column "Nope"/);
  assert.throws(() => buildFormat({ file:sheet, fields, hidden:HIDDEN_FIELDS, args:gets([['Gewicht', 'amount']]) }), /cannot get amount/);
  assert.throws(() => buildFormat({ file:{ name:'a.txt', content:'just a line' }, fields, args:gets([]) }), /No column names/);
});

test('a file with only column names works, and so does a change without a file', () => {
  const empty = buildFormat({ file:{ name:'a.csv', content:'Ref,Town' }, fields, args:gets([['Ref', 'order_id'], ['Town', 'city']]) });
  assert.deepEqual([empty.separator, empty.columns.length], ['comma', 2]);
  assert.equal(buildFormat({ fields, currentSeparator:'tab', args:gets([['Ref', 'order_id']]) }).separator, 'tab');
});

test('dates are written in the style of the file', () => {
  assert.deepEqual(dateFormatsOf(['15/04/2026']), ['DD/MM/YYYY']);
  assert.deepEqual(dateFormatsOf(['03/04/2026']), ['DD/MM/YYYY', 'MM/DD/YYYY']);
  assert.equal(formatDate('2026-01-05T10:00:00Z', 'D.M.YYYY'), '5.1.2026');
  assert.equal(formatDate('', 'D.M.YYYY'), '');
  assert.deepEqual(normalizeFileFormat([{ header:'Paid', field:'amount' }, { header:'Ref', field:'order_id' }], fields, HIDDEN_FIELDS), [{ header:'Ref', field:'order_id' }]);
});

test('the shared editor offers what the server can write', () => {
  const editor = readFileSync(new URL('../../assets/dashboard/00b-file-format.js', import.meta.url), 'utf8');
  const list = name => editor.match(new RegExp(`const ${name} = (\\[.*\\]);`))[1].replace(/'/g, '"');
  assert.deepEqual(JSON.parse(list('OF_DATE_FORMATS')), DATE_FORMATS);
  assert.deepEqual(JSON.parse(list('OF_SEPARATORS')).map(([id]) => id), Object.keys(SEPARATORS));
});

// ── The chat of a warehouse ──
const PORT = 3194;
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tokenFor = id => String(id).repeat(64).slice(0, 64);
const fakeModel = fileURLToPath(new URL('./helpers/fake-openai.mjs', import.meta.url));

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

test('the chat of a warehouse works on its own orders, and changes wait for a yes', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-warehouse-agent-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    // 1 sells, 2 runs the warehouse, 3 runs another one, 4 is staff of the first.
    for (const id of [1, 2, 3, 4]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.exec(`
      INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock'), (2, 'Other', 'other');
      INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 2, 'owner'), (2, 3, 'owner'), (1, 4, 'staff');
      INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'));
      INSERT INTO partner_subscriptions (partner_id, status) VALUES (1, 'active'), (2, 'active');
    `);
    db.exec(`INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX')`);
    for (const number of ['1', '2']) {
      db.prepare(`INSERT INTO orders (id, user_id, source, source_id, first_name, last_name, address_line1, city, postal_code, country, product, product_id, qty, amount, currency, status, date)
        VALUES (?, 1, 'stripe', ?, 'Clara', 'Weiss', 'Example street 1', 'Berlin', '10115', 'DE', 'Box', 1, 1, '49.90', 'eur', 'paid', '2026-01-10')`).run(`O${number}`, `src-${number}`);
    }
    db.close();

    await withServer(dbPath, async () => {
      const [seller, warehouse, other, staff] = [1, 2, 3, 4].map(as);
      const ruleId = (await seller('POST', '/api/export-rules', { name:'Northdock', criteria:{ countries:['DE'], paidOnly:true, excludeRouted:true } })).data.rule.id;
      await seller('PUT', `/api/export-rules/${ruleId}/partner`, { partnerId:1 });
      assert.equal((await seller('POST', `/api/export-rules/${ruleId}/partner/send`, {})).data.orderCount, 2);
      // A seller's own file can have a separator, a date style and fixed texts too. What a change leaves out stays.
      const own = (await seller('POST', '/api/export-rules', { name:'File', separator:'semicolon', mapping:[{ header:'Ref', field:'order_id' }, { header:'Day', field:'order_date', format:'DD.MM.YYYY' }, { header:'Code', field:'fixed', value:'HAM1' }], criteria:{ countries:['DE'] } })).data.rule;
      assert.deepEqual([own.separator, own.mapping[1].format, own.mapping[2].value], ['semicolon', 'DD.MM.YYYY', 'HAM1']);
      const kept = (await seller('PATCH', `/api/export-rules/${own.id}`, { name:'File', mapping:own.mapping, criteria:own.criteria })).data.rule;
      assert.equal(kept.separator, 'semicolon');
      assert.equal((await seller('PATCH', `/api/export-rules/${own.id}`, { name:'File', separator:'x' })).status, 400);
      const library = (await seller('POST', '/api/csv-export-formats', { name:'Mine', mapping:own.mapping, separator:'tab' })).data.format;
      assert.deepEqual([library.separator, library.mapping[2].value], ['tab', 'HAM1']);
      const { csv:file } = (await seller('POST', `/api/export-rules/${own.id}/csv`, { markRouted:false })).data;
      assert.match(file, /Ref;Day;Code\r?\n[^;]+;10\.01\.2026;HAM1/);
      await seller('DELETE', `/api/export-rules/${own.id}`);

      const orders = async () => (await warehouse('GET', '/api/partner/work')).data.orders;
      const [first] = await orders();

      const chat = (who, message, extra = {}) => who('POST', '/api/assistant/chat', { workspace:'warehouse', message, ...extra });
      const say = async (...args) => {
        const answer = await chat(...args);
        assert.equal(answer.status, 200, JSON.stringify(answer.data));
        return answer.data;
      };
      const call = (who, name, args, extra) => say(who, `CALL ${name} ${JSON.stringify(args)}`, extra);
      const review = (who, id, decision = 'approve') => who('POST', `/api/partner/agent/requests/${id}/review`, { decision });

      // It gets the warehouse's tools and none of the seller's. A seller has no warehouse chat.
      const hello = JSON.parse((await say(warehouse, 'Hello')).reply);
      assert.equal(hello.warehouse.name, 'Northdock');
      assert.deepEqual(hello.tools.filter(name => name.startsWith('omnifill_') && !/memor|read/.test(name)), []);
      assert.equal((await chat(seller, 'Hello')).status, 403);
      assert.equal((await seller('GET', '/api/assistant/threads?workspace=warehouse')).status, 403);

      // Only its own orders, and never a price.
      const mine = await call(warehouse, 'warehouse_list_orders', {});
      assert.equal(JSON.parse(mine.reply).total, 2);
      assert.doesNotMatch(mine.reply, /49\.90/);
      assert.equal(JSON.parse((await call(other, 'warehouse_list_orders', {})).reply).total, 0);

      // Shipping waits for a yes, from the same person, and runs once.
      assert.match((await call(warehouse, 'warehouse_mark_shipped', { orders:[{ order:first.id, tracking:'T999' }] })).pendingRequests[0].rows.join(), /T999/);
      const { pendingRequests:[ship] } = await call(warehouse, 'warehouse_mark_shipped', { orders:[{ order:first.id }] });
      assert.ok((await orders()).every(order => order.shipState === 'to_ship'));
      assert.equal((await review(other, ship.id)).status, 404);
      assert.equal((await review(staff, ship.id)).status, 404);
      assert.equal((await review(warehouse, ship.id)).data.request.doneText, '1 order marked as shipped.');
      const again = await review(warehouse, ship.id);
      assert.equal(again.status, 409);
      assert.deepEqual((await orders()).filter(order => order.shipState === 'shipped').map(order => order.id), [first.id]);

      // A no changes nothing. A file with tracking numbers is read by code.
      const files = [{ name:'gls.csv', type:'text/csv', text:`Order,Parcel\n${(await orders()).find(order => order.id !== first.id).id},T2\nnope,T3` }];
      const track = () => call(warehouse, 'warehouse_mark_shipped', { file:'gls.csv', order_column:'Order', tracking_column:'Parcel' }, { files });
      assert.equal((await review(warehouse, (await track()).pendingRequests[0].id, 'reject')).data.request.status, 'rejected');
      assert.ok((await orders()).some(order => order.shipState === 'to_ship'));
      await review(warehouse, (await track()).pendingRequests[0].id);
      const second = (await orders()).find(order => order.id !== first.id);
      assert.equal(second.tracking, 'T2');

      // A new tracking number on a shipped order is shown as a change, not as another shipment.
      const { pendingRequests:[change] } = await call(warehouse, 'warehouse_mark_shipped', { orders:[{ order:second.id, tracking:'T4' }] });
      assert.match(JSON.stringify(change.rows), /Already shipped, new tracking.*from T2 to T4/);
      const listed = (await warehouse('GET', '/api/assistant/threads?workspace=warehouse')).data.threads;
      assert.equal(listed.filter(thread => thread.waiting).length, 2);
      assert.match((await review(warehouse, change.id)).data.request.doneText, /Tracking changed on 1 order/);

      // An answer that fails stays in the chat, and trying again does not ask twice.
      const failed = await chat(warehouse, 'FAIL');
      assert.equal(failed.status, 502);
      const { id:threadId } = failed.data.thread;
      assert.equal((await chat(warehouse, 'FAIL', { threadId, retry:true })).status, 502);
      assert.deepEqual((await warehouse('GET', `/api/assistant/threads/${threadId}`)).data.messages.map(message => message.role), ['user', 'assistant']);

      // On the Import format page the file's format goes into the form and is not saved.
      const sample = [{ name:'wms.csv', type:'text/csv', text:'Ref;Datum;Ort;Lager\nA1;23.12.2026;Berlin;HAM1\nA2;24.12.2026;Lyon;HAM1' }];
      const copy = { file:'wms.csv', columns:[{ column:'Ref', gets:'order_id' }, { column:'Datum', gets:'order_date' }, { column:'Ort', gets:'city' }, { column:'Lager', gets:'fixed' }] };
      const { formatDraft } = await call(warehouse, 'warehouse_set_format', copy, { page:'format', files:sample });
      assert.deepEqual([formatDraft.separator, formatDraft.columns[1].format, formatDraft.columns[3].value], ['semicolon', 'DD.MM.YYYY', 'HAM1']);
      assert.equal((await warehouse('GET', '/api/partner/setup')).data.format, null);
      assert.match((await call(staff, 'warehouse_set_format', copy, { page:'format', files:sample })).reply, /owner or admin/);

      // A column needs a name.
      assert.match((await warehouse('PUT', '/api/partner/setup', { format:[{ header:'', field:'order_id' }], separator:'comma' })).data.error, /Column 1 needs a name/);

      // Saved, every download comes like the file.
      assert.equal((await staff('PUT', '/api/partner/setup', formatDraft)).status, 403);
      assert.equal((await warehouse('PUT', '/api/partner/setup', { format:formatDraft.columns, separator:formatDraft.separator })).status, 200);
      const batch = (await warehouse('GET', '/api/partner/work')).data.batches[0];
      const { csv } = (await warehouse('POST', `/api/partner/batches/${batch.id}/download`, {})).data;
      assert.match(csv, /Ref;Datum;Ort;Lager\r?\n/);
      assert.match(csv, new RegExp(`${first.id};10\\.01\\.2026;Berlin;HAM1`));

      // The big chat and the small one list their own conversations, and the seller's chat neither.
      const threads = async query => (await warehouse('GET', `/api/assistant/threads${query}`)).data.threads.length;
      assert.equal(await threads('?workspace=warehouse&page=format'), 1);
      assert.ok(await threads('?workspace=warehouse') > 1);
      assert.equal(await threads(''), 0);
      assert.equal((await warehouse('GET', '/api/assistant/threads?workspace=warehouse&page=format')).data.threads[0].title, 'Import format: wms.csv');

      // One memory for every chat of a person.
      await warehouse('POST', '/api/assistant/memories', { category:'warehouses', content:'Pickup is at 15:00' });
      assert.deepEqual(JSON.parse((await say(warehouse, 'Hello', { page:'format' })).reply).memories, ['Pickup is at 15:00']);
      assert.deepEqual(JSON.parse((await say(other, 'Hello')).reply).memories, []);
    }, { OPENAI_ASSISTANT_API_KEY:'test', NODE_OPTIONS:`--import=${fakeModel}` });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
