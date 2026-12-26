import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ALL_COUNTRY_CODES, EU_COUNTRY_CODES } from '../countries.js';
import { storedToken } from './session.js';

const PORT = 3193;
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

const fakeModel = fileURLToPath(new URL('./helpers/fake-openai.mjs', import.meta.url));

test('the server and the export rules page know the same countries', () => {
  const page = readFileSync(path.join(serverDir, '../assets/dashboard/06-export.js'), 'utf8');
  const groups = page.slice(page.indexOf('const COUNTRY_GROUPS'), page.indexOf('const ALL_COUNTRIES'));
  assert.deepEqual([...groups.matchAll(/\['([A-Z]{2})',/g)].map(match => match[1]), ALL_COUNTRY_CODES);
  assert.deepEqual([...page.match(/EU_COUNTRY_CODES = \[(.*?)\]/)[1].matchAll(/[A-Z]{2}/g)].map(match => match[0]), EU_COUNTRY_CODES);
});

test('the chat on an export rules page sets the rules of that warehouse and shares its memory', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-rules-chat-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    for (const id of [1, 2]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.exec(`INSERT INTO products (id, user_id, name, sku) VALUES (1, 1, 'Box', 'BOX')`);
    db.close();
    await withServer(dbPath, async () => {
      const seller = as(1);
      const add = async name => (await seller('POST', '/api/export-rules', { name, criteria:{}, newWarehouse:true })).data.rule.id;
      const main = await add('Northdock');
      const ruleId = await add('Southdock');
      const say = async (message, extra = {}, who = seller) => {
        const answer = await who('POST', '/api/assistant/chat', { message, ...extra });
        assert.equal(answer.status, 200, JSON.stringify(answer.data));
        return answer.data;
      };
      const criteria = async () => (await seller('GET', '/api/export-rules')).data.rules.find(rule => rule.id === ruleId).criteria;
      // Approves the change, as the owner does in the chat.
      const change = async changes => {
        const { pendingRequests:[request] } = await say(`CALL omnifill_update_export_rule ${JSON.stringify({ ruleId, changes:{ criteria:changes } })}`, { ruleId });
        const review = await seller('POST', `/api/agent-interface/requests/${request.id}/review`, { decision:'approve' });
        assert.equal(review.status, 200, JSON.stringify(review.data));
        return criteria();
      };

      // The model is told which warehouse the page is about.
      const first = await say('Hello', { ruleId });
      assert.deepEqual(JSON.parse(first.reply).page, { ruleId, name:'Southdock', gets:'nothing yet, its export rules are not set' });
      assert.equal(first.thread.title, 'Southdock: Hello');

      // Nothing changes before the approval. A product chosen first counts for every country.
      assert.deepEqual((await criteria()).countries, ['__NONE__']);
      assert.deepEqual([(await change({ productIds:[1] })).countries, (await criteria()).productIds], [[], [1]]);
      assert.deepEqual((await change({ countries:['eu', 'US'] })).countries, [...EU_COUNTRY_CODES, 'US']);
      const outside = (await change({ exceptCountries:['EU'], productIds:[] })).countries;
      assert.deepEqual([outside.length, outside.includes('DE'), outside.includes('US')], [ALL_COUNTRY_CODES.length - EU_COUNTRY_CODES.length, false, true]);
      const told = JSON.parse((await say('Hello', { ruleId })).reply).rules;
      assert.deepEqual(told.find(rule => rule.id === ruleId).gets, { countries:{ allExcept:ALL_COUNTRY_CODES.filter(code => EU_COUNTRY_CODES.includes(code)) }, requireProduct:true, requireShippingAddress:true });
      assert.equal(told.find(rule => rule.id === main).gets, 'default warehouse: every order no other warehouse takes');

      // One memory for every chat of the account, and for nobody else.
      const fact = 'Southdock ships everything outside the EU.';
      await say(`CALL omnifill_save_business_memory ${JSON.stringify({ category:'routing', content:fact })}`, { ruleId });
      assert.deepEqual(JSON.parse((await say('Hello')).reply).memories, [fact]);
      assert.deepEqual(JSON.parse((await say('Hello', {}, as(2))).reply).memories, []);

      // The main chat lists every conversation, the page only its own.
      const threads = async query => (await seller('GET', `/api/assistant/threads${query}`)).data.threads;
      assert.equal((await threads(`?ruleId=${main}`)).length, 0);
      assert.ok((await threads(`?ruleId=${ruleId}`)).every(thread => thread.ruleId === ruleId));
      assert.equal((await threads('')).length, (await threads(`?ruleId=${ruleId}`)).length + 1);
      // A chat stays about its warehouse when it goes on in the main chat.
      assert.equal(JSON.parse((await say('Hello', { threadId:first.thread.id })).reply).page.ruleId, ruleId);
      // Somebody else's warehouse is never named.
      assert.equal(JSON.parse((await say('Hello', { ruleId }, as(2))).reply).page, undefined);
    }, { OPENAI_ASSISTANT_API_KEY:'test', NODE_OPTIONS:`--import=${fakeModel}` });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});

test('the chat beside a file format fills in the form, and elsewhere the format waits for a yes', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-format-chat-'));
  const dbPath = path.join(dir, 'test.db');
  try {
    await withServer(dbPath, async () => {});
    const db = new DatabaseSync(dbPath);
    for (const id of [1, 2]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.close();
    await withServer(dbPath, async () => {
      const seller = as(1);
      const { rule } = (await seller('POST', '/api/export-rules', { name:'Northdock', criteria:{ countries:['DE'] } })).data;
      const saved = async () => { const now = (await seller('GET', '/api/export-rules')).data.rules.find(item => item.id === rule.id); return [now.mapping, now.separator, now.criteria.countries]; };
      const say = async (message, extra = {}, who = seller) => {
        const answer = await who('POST', '/api/assistant/chat', { message, ...extra });
        assert.equal(answer.status, 200, JSON.stringify(answer.data));
        return answer.data;
      };
      const page = { page:'format', ruleId:rule.id };
      const files = [{ name:'wms.csv', text:'Ref;Paid;Day;Site\nA1;10,00;23.12.2026;HAM1\nA2;12,00;24.12.2026;HAM1' }];
      const columns = [['Ref', 'order_id'], ['Paid', 'amount'], ['Day', 'order_date'], ['Site', 'fixed']].map(([column, gets]) => ({ column, gets }));
      const copy = `CALL omnifill_set_file_format ${JSON.stringify({ ruleId:rule.id, file:'wms.csv', columns })}`;
      const before = await saved();

      // On the page: into the form, nothing is saved. A seller may put the amount in, a warehouse may not.
      const answer = await say(copy, { ...page, files });
      assert.deepEqual(answer.formatDraft, {
        columns:[{ header:'Ref', field:'order_id' }, { header:'Paid', field:'amount' }, { header:'Day', field:'order_date', format:'DD.MM.YYYY' }, { header:'Site', field:'fixed', value:'HAM1' }],
        separator:'semicolon', sample:{ file:'wms.csv', values:['A1', '10,00', '23.12.2026', 'HAM1'] },
      });
      assert.equal(answer.thread.title, 'Northdock file format: wms.csv');
      assert.deepEqual(await saved(), before);

      // The model sees what the form shows, not what is saved.
      const told = JSON.parse((await say('Hello', { ...page, draft:answer.formatDraft })).reply);
      assert.deepEqual([told.format.ruleId, told.format.format.separator, told.format.format.columns[3], told.page], [rule.id, 'semicolon', { column:'Site', gets:'fixed', text:'HAM1' }, undefined]);

      // The chats of the format and of the export rules stay apart, and both are in the main chat.
      await say('Hello', { ruleId:rule.id });
      const titles = async query => (await seller('GET', `/api/assistant/threads?${query}`)).data.threads.map(thread => thread.title).sort();
      assert.deepEqual(await titles(`ruleId=${rule.id}`), ['Northdock: Hello']);
      assert.deepEqual(await titles(`ruleId=${rule.id}&page=format`), ['Northdock file format: Hello', 'Northdock file format: wms.csv']);
      assert.equal((await titles('')).length, 3);
      assert.equal(JSON.parse((await say('Hello', { threadId:answer.thread.id })).reply).formatOf.ruleId, rule.id);

      // In the main chat it waits for a yes, and changes the format only.
      const { pendingRequests:[request] } = await say(copy, { files });
      assert.deepEqual(await saved(), before);
      assert.equal((await seller('POST', `/api/agent-interface/requests/${request.id}/review`, { decision:'approve' })).status, 200);
      assert.deepEqual(await saved(), [answer.formatDraft.columns, 'semicolon', ['DE']]);

      // Nobody reaches the warehouse of somebody else.
      const other = as(2);
      assert.equal(JSON.parse((await say('Hello', page, other)).reply).format, undefined);
      assert.match((await say(copy, { ...page, files }, other)).reply, /no warehouse with that ruleId/);
    }, { OPENAI_ASSISTANT_API_KEY:'test', NODE_OPTIONS:`--import=${fakeModel}` });
  } finally {
    rmSync(dir, { recursive:true, force:true });
  }
});
