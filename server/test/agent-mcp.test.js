import test from 'node:test';
import { ORDER_FILE_TOOL, READ_ROWS_TOOL } from '../order-file-import.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AGENT_SCOPE_CATALOG,
  AGENT_ROUTE_POLICIES,
  resolveAgentRoute,
  normalizeAgentApiPath,
  normalizeScopePolicies,
  decideAgentAccess,
  listAgentRoutes,
} from '../agent-permissions.js';
import { AGENT_TOOLS, toolsForScopes, toolScopes, filterOrders } from '../agent-tools.js';
import { createMcpServer, McpToolError, MCP_LATEST_PROTOCOL_VERSION } from '../mcp-server.js';

const ALL_SCOPES = AGENT_SCOPE_CATALOG.map(scope => scope.id);

// ── Route policy ────────────────────────────────────────────────────────────

test('every route policy points at a known scope', () => {
  const ids = new Set(ALL_SCOPES);
  for (const policy of AGENT_ROUTE_POLICIES) assert.ok(ids.has(policy.scope), `${policy.method} ${policy.pattern} -> ${policy.scope}`);
});

test('known dashboard routes resolve to the right scope', () => {
  assert.equal(resolveAgentRoute('GET', '/api/orders').scope, 'orders.read');
  assert.equal(resolveAgentRoute('patch', '/api/orders/ABC-1234-DEFG').scope, 'orders.write');
  assert.equal(resolveAgentRoute('POST', '/api/export-rules/7/shipbob/send').scope, 'fulfillment.send');
  assert.equal(resolveAgentRoute('PUT', '/api/export-rules/7/sftp').scope, 'integrations.manage');
  assert.equal(resolveAgentRoute('POST', '/api/orders/X/resend-confirmation-email').scope, 'emails.send');
});

test('ShipBob is not offered to agents, but still works where it is connected', () => {
  const said = JSON.stringify([AGENT_SCOPE_CATALOG, AGENT_TOOLS, listAgentRoutes()]);
  assert.doesNotMatch(said, /shipbob/i);
  assert.equal(listAgentRoutes(null, { showHidden: true }).filter(route => route.path.includes('/shipbob')).length, 6);
  const send = AGENT_TOOLS.find(tool => tool.name === 'omnifill_send_to_fulfillment');
  assert.equal(send.build({ ruleId: 7, provider: 'shipbob' }).path, '/api/export-rules/7/shipbob/send');
  assert.throws(() => send.build({ ruleId: 7, provider: 'fax' }), /sftp, partner$/);
});

test('bulk resend is classified as sending email, other bulk actions as order edits', () => {
  assert.equal(resolveAgentRoute('POST', '/api/orders/bulk-action', { action: 'resend_confirmation_email' }).scope, 'emails.send');
  assert.equal(resolveAgentRoute('POST', '/api/orders/bulk-action', { action: 'RESEND_CONFIRMATION_EMAIL ' }).scope, 'emails.send');
  assert.equal(resolveAgentRoute('POST', '/api/orders/bulk-action', { action: 'mark_fulfilled' }).scope, 'orders.write');
});

test('owner-only areas are blocked with a reason', () => {
  for (const [method, path] of [
    ['POST', '/api/auth/password'],
    ['DELETE', '/api/auth/account'],
    ['POST', '/api/auth/2fa/disable'],
    ['POST', '/api/keys'],
    ['PATCH', '/api/agent-interface/settings'],
    ['GET', '/api/agent-interface/pending'],
    ['POST', '/api/agent-interface/requests/1/review'],
    ['PATCH', '/api/assistant/settings'],
    ['POST', '/api/billing/checkout'],
    ['GET', '/api/admin/users'],
    ['GET', '/api/partner/orders'],
    ['POST', '/api/mcp'],
    ['GET', '/api/stripe/connect'],
  ]) {
    const resolved = resolveAgentRoute(method, path);
    assert.equal(resolved.allowed, false, `${method} ${path} should be blocked`);
    assert.ok(resolved.reason);
  }
});

test('unlisted routes are blocked by default', () => {
  assert.equal(resolveAgentRoute('GET', '/api/something-new').allowed, false);
  assert.equal(resolveAgentRoute('POST', '/api/orders').allowed, false);
  assert.equal(resolveAgentRoute('OPTIONS', '/api/orders').allowed, false);
});

test('path normalization rejects traversal and smuggling', () => {
  for (const path of [
    '/api/orders/../auth/password',
    '/api/orders/%2e%2e/keys',
    '/api/orders%2fX',
    '/api//orders',
    '/api/orders?x=1',
    '/api/orders#x',
    'https://evil.example/api/orders',
    '/v1/orders',
    '/api/orders\\x',
  ]) {
    assert.throws(() => normalizeAgentApiPath(path), undefined, path);
    assert.equal(resolveAgentRoute('GET', path).allowed, false, path);
  }
  assert.equal(normalizeAgentApiPath('/api/orders/'), '/api/orders');
});

test('route params do not span path segments', () => {
  assert.equal(resolveAgentRoute('PATCH', '/api/orders/a/b').allowed, false);
  assert.equal(resolveAgentRoute('DELETE', '/api/products/1/aliases/2').scope, 'products.write');
});

// ── Access decisions ────────────────────────────────────────────────────────

test('reads run immediately when both token and workspace allow the scope', () => {
  const resolved = resolveAgentRoute('GET', '/api/orders');
  assert.deepEqual(decideAgentAccess({ resolved, tokenScopes: ['orders.read'], workspaceScopes: ['orders.read'], scopePolicies: {} }), { allowed: true, mode: 'auto' });
});

test('a scope missing from the token or the workspace is denied', () => {
  const resolved = resolveAgentRoute('GET', '/api/orders');
  assert.equal(decideAgentAccess({ resolved, tokenScopes: [], workspaceScopes: ['orders.read'] }).allowed, false);
  assert.equal(decideAgentAccess({ resolved, tokenScopes: ['orders.read'], workspaceScopes: [] }).allowed, false);
});

test('writes follow the per-scope policy, defaulting to approval', () => {
  const resolved = resolveAgentRoute('PATCH', '/api/orders/X');
  const base = { resolved, tokenScopes: ['orders.write'], workspaceScopes: ['orders.write'] };
  assert.equal(decideAgentAccess({ ...base, scopePolicies: {} }).mode, 'approve');
  assert.equal(decideAgentAccess({ ...base, scopePolicies: { 'orders.write': 'auto' } }).mode, 'auto');
  assert.equal(decideAgentAccess({ ...base, scopePolicies: { 'orders.write': 'nonsense' } }).mode, 'approve');
});

test('wiping all orders always needs approval even with an auto policy', () => {
  const resolved = resolveAgentRoute('DELETE', '/api/orders');
  const decision = decideAgentAccess({ resolved, tokenScopes: ['orders.delete'], workspaceScopes: ['orders.delete'], scopePolicies: { 'orders.delete': 'auto' } });
  assert.deepEqual(decision, { allowed: true, mode: 'approve' });
});

test('policy normalization forces read scopes to auto and fills defaults', () => {
  const policies = normalizeScopePolicies({ 'orders.read': 'approve', 'products.write': 'auto' }, { requireApproval: true });
  assert.equal(policies['orders.read'], 'auto');
  assert.equal(policies['products.write'], 'auto');
  assert.equal(policies['orders.write'], 'approve');
  const relaxed = normalizeScopePolicies({}, { requireApproval: false });
  assert.equal(relaxed['orders.write'], 'auto');
  assert.equal(relaxed['fulfillment.send'], 'approve', 'high-risk scopes default to approval');
});

test('listAgentRoutes filters by scope', () => {
  const routes = listAgentRoutes(['support.read']);
  assert.ok(routes.length >= 2);
  assert.ok(routes.every(item => item.scope === 'support.read'));
});

// ── Tools ───────────────────────────────────────────────────────────────────

test('every curated tool builds requests that resolve to allowed routes', () => {
  for (const tool of AGENT_TOOLS.filter(item => item.kind === 'api')) {
    assert.ok(toolScopes(tool).length > 0, `${tool.name} has no resolvable scope`);
  }
});

test('tool names are unique and MCP-safe', () => {
  const names = AGENT_TOOLS.map(tool => tool.name);
  assert.equal(new Set(names).size, names.length);
  for (const name of names) assert.match(name, /^[a-z0-9_]{1,64}$/);
});

test('a read-only token only sees read tools plus meta tools', () => {
  const tools = toolsForScopes(['orders.read']);
  const names = tools.map(tool => tool.name);
  assert.ok(names.includes('omnifill_list_orders'));
  assert.ok(names.includes('omnifill_whoami'));
  assert.ok(names.includes('omnifill_api_request'));
  assert.ok(!names.includes('omnifill_update_order'));
  assert.ok(!names.includes('omnifill_send_to_fulfillment'));
});

test('order filtering paginates and trims heavy fields', () => {
  const orders = [
    { id: 'A', status: 'paid', country: 'HR', date: '2026-01-02', raw_json: '{}', first_name: 'Ana', items: [{ id: 1, raw_name: 'Mug', quantity: 1 }] },
    { id: 'B', status: 'routed', country: 'DE', date: '2026-01-03' },
    { id: 'C', status: 'paid', country: 'DE', date: '2026-01-04' },
  ];
  const paid = filterOrders(orders, { status: 'paid', limit: 1 });
  assert.equal(paid.total, 2);
  assert.equal(paid.hasMore, true);
  assert.equal(paid.orders[0].id, 'A');
  assert.equal(paid.orders[0].raw_json, undefined);
  assert.equal(paid.orders[0].items[0].raw_name, 'Mug');
  assert.equal(filterOrders(orders, { search: 'ana' }).total, 1);
  assert.equal(filterOrders(orders, { country: 'de', dateFrom: '2026-01-04' }).total, 1);
});

// ── MCP protocol ────────────────────────────────────────────────────────────

const makeServer = () => createMcpServer({
  serverInfo: { name: 'omnifill', version: 'test' },
  instructions: 'Test instructions',
  listTools: async () => [{ name: 'echo', description: 'Echo', inputSchema: { type: 'object' } }, { name: 'fail', description: 'Fail', inputSchema: { type: 'object' } }],
  callTool: async (name, args) => {
    if (name === 'fail') throw new McpToolError('Nope');
    return { echoed: args };
  },
});

test('initialize negotiates the protocol version', async () => {
  const server = makeServer();
  const known = await server.handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } });
  assert.equal(known.result.protocolVersion, '2025-06-18');
  assert.equal(known.result.serverInfo.name, 'omnifill');
  assert.ok(known.result.capabilities.tools);
  const unknown = await server.handleMessage({ jsonrpc: '2.0', id: 2, method: 'initialize', params: { protocolVersion: '1999-01-01' } });
  assert.equal(unknown.result.protocolVersion, MCP_LATEST_PROTOCOL_VERSION);
});

test('notifications get no response and unknown methods get -32601', async () => {
  const server = makeServer();
  assert.equal(await server.handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  const res = await server.handleMessage({ jsonrpc: '2.0', id: 3, method: 'nope' });
  assert.equal(res.error.code, -32601);
});

test('tools/call returns structured results, tool errors, and unknown-tool errors', async () => {
  const server = makeServer();
  const ok = await server.handleMessage({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'echo', arguments: { a: 1 } } });
  assert.deepEqual(ok.result.structuredContent, { echoed: { a: 1 } });
  assert.match(ok.result.content[0].text, /"a": 1/);
  const failed = await server.handleMessage({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'fail' } });
  assert.equal(failed.result.isError, true);
  assert.equal(failed.result.content[0].text, 'Nope');
  const unknown = await server.handleMessage({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'missing' } });
  assert.equal(unknown.error.code, -32602);
});

test('HTTP handler answers 202 for notification-only posts and JSON otherwise', async () => {
  const server = makeServer();
  const makeRes = () => {
    const res = { statusCode: 0, headers: {}, body: undefined };
    res.status = code => { res.statusCode = code; return res; };
    res.json = body => { res.body = body; return res; };
    res.end = () => res;
    res.setHeader = (key, value) => { res.headers[key] = value; };
    return res;
  };
  const accepted = makeRes();
  await server.handleHttpPost({ body: { jsonrpc: '2.0', method: 'notifications/initialized' } }, accepted);
  assert.equal(accepted.statusCode, 202);
  const listed = makeRes();
  await server.handleHttpPost({ body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } }, listed);
  assert.equal(listed.statusCode, 200);
  assert.equal(listed.body.result.tools.length, 2);
  const bad = makeRes();
  await server.handleHttpPost({ body: 'nope' }, bad);
  assert.equal(bad.statusCode, 400);
});

// ── Emailing exports ────────────────────────────────────────────────────────

const emailTool = AGENT_TOOLS.find(tool => tool.name === 'omnifill_email_export');
const previewReader = preview => async path => {
  assert.equal(path, '/api/export-rules/4/preview');
  return preview;
};

test('emailing an export and changing its schedule always wait for approval', () => {
  const policies = Object.fromEntries(ALL_SCOPES.map(scope => [scope, 'auto']));
  for (const [method, path] of [['POST', '/api/export-rules/4/email'], ['PUT', '/api/gmail/export-schedule']]) {
    const access = decideAgentAccess({ resolved: resolveAgentRoute(method, path), workspaceScopes: ALL_SCOPES, tokenScopes: ALL_SCOPES, scopePolicies: policies });
    assert.equal(access.mode, 'approve', path);
  }
});

test('an emailed export is pinned to the orders matching when it was requested', async () => {
  const read = previewReader({ orderIds: ['A', 'B'], email: { connected: true } });
  const all = await emailTool.prepare({ ruleId: 4, recipients: ['a@example.com'] }, { read });
  assert.deepEqual(all.body.orderIds, ['A', 'B']);
  assert.equal(all.body.markRouted, true);
  const some = await emailTool.prepare({ ruleId: 4, recipients: ['a@example.com'], orderIds: ['B'] }, { read });
  assert.deepEqual(some.body.orderIds, ['B']);
  await assert.rejects(emailTool.prepare({ ruleId: 4, recipients: ['a@example.com'], orderIds: ['C'] }, { read }), /do not match/);
});

test('an emailed export is refused without Gmail, orders, or valid recipients', async () => {
  const args = { ruleId: 4, recipients: ['a@example.com'] };
  await assert.rejects(emailTool.prepare(args, { read: previewReader({ orderIds: ['A'], email: { connected: false } }) }), /Gmail is not connected/);
  await assert.rejects(emailTool.prepare(args, { read: previewReader({ orderIds: [], email: { connected: true } }) }), /No orders match/);
  assert.throws(() => emailTool.build({ ruleId: 4, recipients: [] }));
  assert.throws(() => emailTool.build({ ruleId: 4, recipients: ['not an address'] }));
});

// ── Docs ────────────────────────────────────────────────────────────────────

test('the Ops Agent docs name every tool, and only tools that exist', () => {
  const page = readFileSync(new URL('../../documentation.html', import.meta.url), 'utf8');
  const section = page.split('<section id="ops-agent">')[1]?.split('</section>')[0] || '';
  const documented = new Set(section.match(/omnifill_[a-z_]+/g));
  const tools = [...[...AGENT_TOOLS, ORDER_FILE_TOOL, READ_ROWS_TOOL].map(tool => tool.name), 'omnifill_set_file_format'];
  assert.deepEqual(tools.filter(name => !documented.has(name)), []);
  assert.deepEqual([...documented].filter(name => !tools.includes(name)), []);
});

test('agents see a matched order as ready, not as already sent, and why one is held', () => {
  const orders = [
    { id: 'A', fulfillment_status: 'routed', fulfillment_destinations: [{ destination: 'EU warehouse' }], sent_to: [], review_issues: [] },
    { id: 'B', fulfillment_status: 'needs_review', fulfillment_destinations: [], sent_to: [], review_issues: [{ label: 'Address incomplete', detail: 'No city.' }] },
    { id: 'C', fulfillment_status: 'sent', fulfillment_destinations: [], sent_to: [{ name: 'EU warehouse', sentAt: '2026-01-02' }], review_issues: [] },
  ];
  const [a, b, c] = filterOrders(orders, {}).orders;
  assert.equal(a.shipping_status, 'ready');
  assert.deepEqual(a.matching_rules, ['EU warehouse']);
  assert.equal(a.sent_to, undefined);
  assert.deepEqual(b.review_reasons, ['Address incomplete: No city.']);
  assert.deepEqual(c.sent_to, [{ warehouse: 'EU warehouse', sent_at: '2026-01-02' }]);
  assert.deepEqual(filterOrders(orders, { shippingStatus: 'ready' }).orders.map(order => order.id), ['A']);
  assert.equal(filterOrders(orders, { fields: 'full' }).orders[0].fulfillment_status, undefined);
});
