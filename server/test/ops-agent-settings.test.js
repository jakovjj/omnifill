import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { OPS_AGENT_SETTINGS_DEFAULTS, normalizeOpsAgentSettings, opsAgentPreferenceNotes, opsAgentResponseSchema, opsAgentScopePolicies, opsAgentToolsFor } from '../ops-agent-settings.js';
import { AUDIT_LOG_PAGE, describeAccessEvent, readAuditLog } from '../agent-audit-log.js';

const schema = { type: 'object', required: ['reply', 'suggestions'], properties: { reply: {}, suggestions: {} } };
const tools = [{ name: 'omnifill_list_orders' }, { name: 'omnifill_save_business_memory' }, { name: 'omnifill_delete_business_memory' }];

test('default chat settings change nothing about a request', () => {
  assert.deepEqual(opsAgentPreferenceNotes(OPS_AGENT_SETTINGS_DEFAULTS), []);
  assert.equal(opsAgentResponseSchema(OPS_AGENT_SETTINGS_DEFAULTS, schema), schema);
  assert.equal(opsAgentToolsFor(OPS_AGENT_SETTINGS_DEFAULTS, tools), tools);
});

test('a partial or broken change keeps the other settings', () => {
  const saved = normalizeOpsAgentSettings({ suggestions: false });
  assert.deepEqual(saved, { suggestions: false, steps: true, learns: true, answerLength: 'normal' });
  assert.deepEqual(normalizeOpsAgentSettings({ suggestions: 'yes', answerLength: 'huge', extra: 1 }, saved), saved);
  assert.deepEqual(normalizeOpsAgentSettings(null, saved), saved);
});

test('turned off suggestions leave the schema, turned off learning removes the save tool', () => {
  const settings = normalizeOpsAgentSettings({ suggestions: false, learns: false });
  assert.deepEqual(opsAgentResponseSchema(settings, schema), { type: 'object', required: ['reply'], properties: { reply: {} } });
  assert.ok(schema.properties.suggestions);
  assert.deepEqual(opsAgentToolsFor(settings, tools).map(tool => tool.name), ['omnifill_list_orders', 'omnifill_delete_business_memory']);
});

const logDb = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE agent_action_requests (id INTEGER PRIMARY KEY, user_id INTEGER, agent_name TEXT, status TEXT, execution_status TEXT, requested_at TEXT, reviewed_at TEXT, executed_at TEXT);
    CREATE TABLE agent_activity_logs (id INTEGER PRIMARY KEY, user_id INTEGER, event_type TEXT, status TEXT, message TEXT, metadata_json TEXT, created_at TEXT)`);
  return db;
};
const read = (db, options) => readAuditLog(db, { userId: 1, columns: '*', serialize: row => ({ agentName: row.agent_name, status: row.status }), ...options });

test('the audit log mixes actions and access changes by time, for one account only', () => {
  const db = logDb();
  const action = db.prepare(`INSERT INTO agent_action_requests (user_id, agent_name, status, execution_status, requested_at) VALUES (?, ?, ?, ?, ?)`);
  action.run(1, 'Claude', 'approved', 'succeeded', '2026-12-20 10:00:00');
  action.run(1, 'Omnifill Ops Agent', 'approved', 'failed', '2026-12-20 12:00:00');
  action.run(1, 'Claude', 'rejected', 'skipped', '2026-12-20 13:00:00');
  action.run(1, 'Claude', 'pending', 'waiting', '2026-12-20 14:00:00');
  action.run(2, 'Someone else', 'approved', 'succeeded', '2026-12-20 15:00:00');
  const event = db.prepare(`INSERT INTO agent_activity_logs (user_id, event_type, status, message, metadata_json, created_at) VALUES (?, ?, ?, ?, '{}', ?)`);
  event.run(1, 'agent.token', 'created', 'Connected Claude through OAuth.', '2026-12-20 11:00:00');
  event.run(1, 'agent.read', 'ok', 'Claude read GET /api/orders.', '2026-12-20 16:00:00');
  event.run(2, 'agent.token', 'created', 'Connected Other through OAuth.', '2026-12-20 17:00:00');

  const all = read(db);
  assert.deepEqual(all.entries.map(entry => entry.id), ['action-3', 'action-2', 'access-1', 'action-1']);
  assert.equal(all.total, 4);
  assert.deepEqual(all.agents, ['Claude', 'Omnifill Ops Agent']);
  assert.deepEqual(read(db, { agent: 'Claude' }).entries.map(entry => entry.id), ['action-3', 'action-1']);
  assert.deepEqual(read(db, { result: 'done' }).entries.map(entry => entry.id), ['access-1', 'action-1']);
  assert.deepEqual(read(db, { result: 'notdone' }).entries.map(entry => entry.id), ['action-3', 'action-2']);
  assert.deepEqual(read(db, { result: 'notdone', agent: 'Claude' }).entries.map(entry => entry.id), ['action-3']);

  event.run(1, 'agent.blocked', 'blocked', 'Claude was blocked from POST /api/keys: No.', '2026-12-20 18:00:00');
  event.run(1, 'agent.blocked', 'blocked', 'Claude Code was blocked from POST /api/keys: No.', '2026-12-20 19:00:00');
  event.run(1, 'agent.memory', 'saved', 'EU orders go to Brno', '2026-12-20 20:00:00');
  assert.deepEqual(read(db, { agent: 'Claude' }).entries.map(entry => entry.id), ['access-4', 'action-3', 'action-1']);
  assert.deepEqual(read(db, { agent: '@you' }).entries.map(entry => entry.id), ['access-1']);
  assert.deepEqual(read(db, { agent: 'Omnifill Ops Agent' }).entries.map(entry => entry.id), ['access-6', 'action-2']);
});

test('the audit log pages without gaps', () => {
  const db = logDb();
  const action = db.prepare(`INSERT INTO agent_action_requests (user_id, agent_name, status, execution_status, requested_at) VALUES (1, 'Claude', 'approved', 'succeeded', '2026-12-20 10:00:00')`);
  for (let i = 0; i < AUDIT_LOG_PAGE + 5; i += 1) action.run();
  const ids = [...read(db).entries, ...read(db, { offset: AUDIT_LOG_PAGE }).entries].map(entry => entry.id);
  assert.equal(new Set(ids).size, AUDIT_LOG_PAGE + 5);
});

test('access changes read like sentences', () => {
  const row = (event_type, status, message, metadata = {}) => ({ id: 1, event_type, status, message, metadata_json: JSON.stringify(metadata), created_at: '' });
  assert.equal(describeAccessEvent(row('agent.token', 'created', 'Created agent token for My script.')).title, 'Connected My script');
  assert.deepEqual([describeAccessEvent(row('agent.token', 'revoked', 'Claude disconnected itself.'))].map(({ title, by }) => [title, by]), [['Removed Claude', 'Claude']]);
  assert.equal(describeAccessEvent(row('agent.settings', 'updated', '', { enabled: false, maxActionsPerDay: 200 })).note, 'AI apps off, up to 200 changes a day');
  const blocked = describeAccessEvent(row('agent.blocked', 'blocked', 'Claude was blocked from POST /api/keys: Only the owner can manage API keys.'));
  assert.deepEqual([blocked.by, blocked.note], ['Claude', 'Only the owner can manage API keys.']);
  assert.equal(describeAccessEvent(row('agent.limit', 'blocked', 'Daily agent action limit reached for Claude.')).by, 'Claude');
});

test('the Ops Agent asks first for what the owner does not allow', () => {
  const policies = { 'orders.read': 'auto', 'orders.write': 'auto', 'products.write': 'auto', 'emails.send': 'approve' };
  assert.deepEqual(opsAgentScopePolicies(policies, ['orders.write', 'emails.send']), { 'orders.read': 'auto', 'orders.write': 'auto', 'products.write': 'approve', 'emails.send': 'approve' });
});

test('a refused call names the permission the way Settings does', () => {
  const entry = describeAccessEvent({ id: 1, event_type: 'agent.blocked', status: 'blocked', created_at: '', metadata_json: '{}', message: 'Claude was blocked from PATCH /api/orders/1: The workspace owner has not enabled the "orders.write" permission for agents' });
  assert.equal(entry.note, '“Edit orders” is not allowed');
});
