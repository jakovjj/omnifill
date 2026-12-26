import test from 'node:test';
import assert from 'node:assert/strict';
import { AGENT_SCOPE_IDS, decideAgentAccess, resolveAgentRoute } from '../agent-permissions.js';

test('AI can never change where orders go without a yes, whatever the settings say', () => {
  const scopes = [...AGENT_SCOPE_IDS];
  const mode = (method, path) => decideAgentAccess({ resolved: resolveAgentRoute(method, path, {}), tokenScopes: scopes, workspaceScopes: scopes, scopePolicies: Object.fromEntries(scopes.map(id => [id, 'auto'])) }).mode;
  for (const [method, path] of [['PUT', '/api/export-rules/1/sftp'], ['PUT', '/api/export-rules/1/shipbob'], ['PUT', '/api/brevo/connection'], ['POST', '/api/export-rules/1/email'], ['PUT', '/api/gmail/export-schedule']]) assert.equal(mode(method, path), 'approve', path);
  assert.equal(mode('PATCH', '/api/orders/1'), 'auto');
});
