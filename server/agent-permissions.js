// Permission model for external agents (MCP clients such as Claude or ChatGPT).
//
// Every dashboard API route an agent may call is listed in AGENT_ROUTE_POLICIES and
// mapped to exactly one scope. Anything not listed is blocked, so new routes stay
// closed to agents until someone deliberately classifies them here.

const AGENT_SCOPE_CATALOG = [
  { id: 'dashboard.read', access: 'read', riskLevel: 'low', label: 'See the workspace', detail: 'Reports, settings and status.' },
  { id: 'orders.read', access: 'read', riskLevel: 'low', label: 'See orders', detail: 'Orders, items and addresses.' },
  { id: 'orders.write', access: 'write', riskLevel: 'medium', label: 'Edit orders', detail: 'Change or import orders, match items to products, check addresses.' },
  { id: 'orders.delete', access: 'write', riskLevel: 'high', label: 'Ignore or delete orders', detail: 'Ignore single orders or delete all of them. Deleting all always needs your approval.' },
  { id: 'products.read', access: 'read', riskLevel: 'low', label: 'See products', detail: 'Products, SKUs, name matching and stock.' },
  { id: 'products.write', access: 'write', riskLevel: 'medium', label: 'Edit products', detail: 'Add, change and delete products, name matching and stock.' },
  { id: 'routing.read', access: 'read', riskLevel: 'low', label: 'See warehouses', detail: 'Export rules, file formats, connections and what was sent.' },
  { id: 'routing.write', access: 'write', riskLevel: 'medium', label: 'Edit warehouses', detail: 'Add, change and delete export rules, file formats and invoice details.' },
  { id: 'sources.read', access: 'read', riskLevel: 'low', label: 'See sources', detail: 'Which shops, payment accounts and mailboxes are connected.' },
  { id: 'sources.sync', access: 'write', riskLevel: 'medium', label: 'Sync sources', detail: 'Bring in new orders now and change how often that happens.' },
  { id: 'fulfillment.export', access: 'write', riskLevel: 'high', label: 'Create files', detail: 'Warehouse files and invoices. Orders in a warehouse file count as sent.' },
  { id: 'fulfillment.send', access: 'write', riskLevel: 'high', label: 'Send to warehouses', detail: 'Send batches to a warehouse’s workspace, by SFTP or by email, turn automatic sending on or off, undo a batch.' },
  { id: 'emails.send', access: 'write', riskLevel: 'high', label: 'Email buyers', detail: 'Send order confirmations again, and tracking numbers.' },
  { id: 'integrations.manage', access: 'write', riskLevel: 'high', label: 'Manage connections', detail: 'Add, test and disconnect shops and warehouses, including their passwords.' },
  { id: 'settings.write', access: 'write', riskLevel: 'medium', label: 'Edit settings', detail: 'Currency, address checks and order columns.' },
  { id: 'support.read', access: 'read', riskLevel: 'low', label: 'See help messages', detail: 'What you and Omnifill wrote to each other.' },
  { id: 'support.write', access: 'write', riskLevel: 'medium', label: 'Write to Omnifill', detail: 'Start, answer and close help messages.' },
];

const AGENT_SCOPE_BY_ID = new Map(AGENT_SCOPE_CATALOG.map(scope => [scope.id, scope]));
const AGENT_SCOPE_IDS = new Set(AGENT_SCOPE_BY_ID.keys());
const AGENT_READ_SCOPES = AGENT_SCOPE_CATALOG.filter(scope => scope.access === 'read').map(scope => scope.id);
const AGENT_POLICY_MODES = new Set(['auto', 'approve']);

const route = (method, pattern, scope, summary, extra = {}) => ({ method, pattern, scope, summary, ...extra });

const AGENT_ROUTE_POLICIES = [
  // Workspace and analytics
  route('GET', '/api/auth/me', 'dashboard.read', 'Current account, plan, and connected sources'),
  route('GET', '/api/version', 'dashboard.read', 'App version'),
  route('GET', '/api/status/current', 'dashboard.read', 'Service status'),
  route('GET', '/api/status/history', 'dashboard.read', 'Service status history'),
  route('GET', '/api/analytics', 'dashboard.read', 'Revenue and order analytics after refunds (query: from, to as YYYY-MM-DD, product_ids, source, compare=before or year, zero=0 leaves out orders at 0)'),
  route('GET', '/api/analytics/exchange-rates', 'dashboard.read', 'Exchange rates used by analytics'),
  route('GET', '/api/analytics/shipping-map', 'dashboard.read', 'Shipping destinations map data'),
  route('GET', '/api/order-table-settings', 'dashboard.read', 'Order table column settings'),
  route('GET', '/api/invoice-settings', 'dashboard.read', 'Invoice settings'),
  route('GET', '/api/ocf/column-aliases', 'dashboard.read', 'CSV column aliases used by imports'),
  route('GET', '/api/validate-email', 'dashboard.read', 'Validate an email address (query: email)'),

  // Orders
  route('GET', '/api/orders', 'orders.read', 'All orders with items and routing (query: deleted=1 for deleted orders)'),
  route('GET', '/api/orders/:id/bundle-impact', 'orders.read', 'Preview the effect of turning an order item into a bundle'),
  route('GET', '/api/order-items/:id/bundle-impact', 'orders.read', 'Preview the effect of turning an order item into a bundle'),
  route('GET', '/api/address/autocomplete', 'orders.read', 'Address autocomplete suggestions (query: input)'),
  route('GET', '/api/address/place/:placeId', 'orders.read', 'Address details for an autocomplete place'),
  route('GET', '/api/maps-config', 'orders.read', 'Maps configuration'),
  route('PATCH', '/api/orders/:id', 'orders.write', 'Edit order fields: first_name, last_name, company, email, phone, address_line1, city, state, postal_code, country, product, qty, amount, currency, status (paid|routed|problem|ignored), date'),
  route('POST', '/api/orders/:id/product', 'orders.write', 'Map an order to a product (body: productId)'),
  route('POST', '/api/order-items/:id/product', 'orders.write', 'Map an order item to a product (body: productId)'),
  route('PATCH', '/api/order-items/:id', 'orders.write', 'Edit an order item'),
  route('DELETE', '/api/order-items/:id', 'orders.write', 'Remove an order item'),
  route('POST', '/api/order-items/:id/bundle', 'orders.write', 'Define an order item as a bundle of products'),
  route('POST', '/api/orders/:id/bundle', 'orders.write', 'Define an order as a bundle of products'),
  route('POST', '/api/orders/:id/apply-suggested-address', 'orders.write', 'Apply the suggested corrected address'),
  route('POST', '/api/orders/:id/revert', 'orders.write', 'Revert manual edits on an order'),
  route('POST', '/api/orders/:id/validate-address', 'orders.write', 'Validate one order address'),
  route('POST', '/api/orders/validate-addresses', 'orders.write', 'Validate addresses for many orders'),
  route('POST', '/api/orders/import', 'orders.write', 'Import orders (body: { orders: [...] })'),
  route('POST', '/api/orders/unroute', 'fulfillment.send', 'Set every routed order back to paid'),
  route('POST', '/api/orders/bulk-action', 'orders.write', 'Change several orders (body: orderIds, action: mark_exported|mark_sent|resend_confirmation_email, note)', {
    scopeForBody: body => String(body?.action || '').trim().toLowerCase() === 'resend_confirmation_email' ? 'emails.send' : 'orders.write',
  }),
  route('POST', '/api/orders/tracking', 'orders.write', 'Add tracking numbers to orders that were sent (body: orders: [{ id, tracking, carrier }], ruleId when an order went to several warehouses, markSent: true to also mark open ones as sent). An empty tracking removes it. Orders of a warehouse connected in Omnifill are skipped, it adds its own. emailBuyers: true also emails the buyers their number, when that is on in Settings', {
    scopeForBody: body => body?.emailBuyers === true ? 'emails.send' : 'orders.write',
  }),
  route('POST', '/api/orders/:id/resend-confirmation-email', 'emails.send', 'Send the order confirmation email to the customer now'),
  route('DELETE', '/api/orders/:id', 'orders.delete', 'Mark an order as ignored'),
  route('DELETE', '/api/orders', 'orders.delete', 'Permanently delete every order in the workspace', { alwaysApprove: true }),

  // Products
  route('GET', '/api/products', 'products.read', 'Products with SKUs, aliases, bundles, and stock'),
  route('GET', '/api/products/stock', 'products.read', 'Stock levels'),
  route('POST', '/api/products', 'products.write', 'Create a product (body: name, sku, track_stock, stock_qty, low_stock_threshold, aliases, customs fields, send_confirmation_email, email_template_id)'),
  route('PATCH', '/api/products/:id', 'products.write', 'Update a product'),
  route('DELETE', '/api/products/:id/aliases/:aliasId', 'products.write', 'Remove a product alias'),
  route('DELETE', '/api/products/:id', 'products.write', 'Delete a product'),

  // Routing and exports
  route('GET', '/api/export-rules', 'routing.read', 'Export rules with criteria, mapping, and delivery settings'),
  route('GET', '/api/csv-export-formats', 'routing.read', 'Saved CSV export formats'),
  route('GET', '/api/export-rules/:id/sftp', 'routing.read', 'SFTP delivery settings for a rule'),
  route('GET', '/api/export-rules/:id/shipbob', 'routing.read', 'ShipBob delivery settings for a rule', { hidden: true }),
  route('GET', '/api/export-rules/:id/invoices/preview', 'routing.read', 'Preview invoices for a rule'),
  route('GET', '/api/export-rules/:id/preview', 'routing.read', 'Which orders a rule would export right now, without changing anything (query: includeSent=1, table=1 for the file rows)'),
  route('GET', '/api/export-rules/:id/batches', 'routing.read', 'Files this warehouse already got, and files not marked as sent yet'),
  route('GET', '/api/fulfillment-logs', 'routing.read', 'Fulfillment delivery logs'),
  route('POST', '/api/export-rules', 'routing.write', 'Create an export rule (body: name, destination, active, criteria, mapping)'),
  route('PATCH', '/api/export-rules/:id', 'routing.write', 'Update an export rule'),
  route('DELETE', '/api/export-rules/:id', 'routing.write', 'Delete an export rule'),
  route('POST', '/api/csv-export-formats', 'routing.write', 'Save a CSV export format'),
  route('DELETE', '/api/csv-export-formats/:id', 'routing.write', 'Delete a CSV export format'),
  route('PATCH', '/api/invoice-settings', 'routing.write', 'Update invoice settings'),
  route('POST', '/api/export-rules/:id/csv', 'fulfillment.export', 'Generate the warehouse CSV for a rule (body: markRouted default true, includeSent)'),
  route('GET', '/api/export-rules/:id/batches/:runId/csv', 'fulfillment.export', 'Download an earlier batch again, without changing anything'),
  route('POST', '/api/export-rules/:id/batches/:runId/mark-sent', 'fulfillment.export', 'Mark every order of an earlier file as sent'),
  route('POST', '/api/export-rules/:id/batches/:runId/undo', 'fulfillment.export', 'Undo the last downloaded batch, so its orders can be sent again'),
  route('POST', '/api/export-rules/:id/invoices', 'fulfillment.export', 'Generate invoices for a rule'),
  route('POST', '/api/commercial-invoices/pdf', 'fulfillment.export', 'Generate a commercial invoice PDF'),
  // Emailing order data hands customer addresses to whoever receives it, so the owner
  // confirms the recipient every time, whatever the workspace policy says.
  route('POST', '/api/export-rules/:id/email', 'fulfillment.send', 'Email the warehouse CSV for a rule (body: recipients, orderIds from the preview route, subject, message, markRouted default true, includeSent)', { alwaysApprove: true }),
  route('POST', '/api/export-rules/:id/sftp/send', 'fulfillment.send', 'Send matching orders over SFTP'),
  route('POST', '/api/export-rules/:id/shipbob/send', 'fulfillment.send', 'Send matching orders to ShipBob', { hidden: true }),
  route('POST', '/api/export-rules/:id/partner/send', 'fulfillment.send', 'Send the ready orders to the connected warehouse in Omnifill'),
  route('POST', '/api/export-rules/:id/sftp/auto-push', 'fulfillment.send', 'Toggle SFTP auto-send'),
  route('POST', '/api/export-rules/:id/shipbob/auto-push', 'fulfillment.send', 'Toggle ShipBob auto-send', { hidden: true }),
  route('POST', '/api/export-rules/:id/partner/auto-push', 'fulfillment.send', 'Toggle automatic sending to the connected warehouse in Omnifill. Turning it on sends the ready orders right away'),
  route('PUT', '/api/gmail/export-schedule', 'fulfillment.send', 'Configure the Gmail export schedule', { alwaysApprove: true }),
  route('POST', '/api/gmail/export-schedule/send-now', 'fulfillment.send', 'Send the Gmail export now'),

  // Integrations
  // These decide who receives customer addresses. Text hidden in an order must never change them alone.
  route('PUT', '/api/export-rules/:id/sftp', 'integrations.manage', 'Save SFTP credentials and settings for a rule', { alwaysApprove: true }),
  route('PUT', '/api/export-rules/:id/shipbob', 'integrations.manage', 'Save ShipBob credentials and settings for a rule', { hidden: true, alwaysApprove: true }),
  route('POST', '/api/export-rules/:id/sftp/test', 'integrations.manage', 'Test SFTP (writes a harmless test file)'),
  route('POST', '/api/export-rules/:id/sftp/ping', 'integrations.manage', 'Check SFTP connectivity'),
  route('POST', '/api/export-rules/:id/shipbob/test', 'integrations.manage', 'Test ShipBob credentials', { hidden: true }),
  route('POST', '/api/export-rules/:id/shipbob/ping', 'integrations.manage', 'Check ShipBob connectivity', { hidden: true }),
  route('PUT', '/api/brevo/connection', 'integrations.manage', 'Save the Brevo connection', { alwaysApprove: true }),
  route('POST', '/api/brevo/connection/test', 'integrations.manage', 'Validate the Brevo API key (sends nothing)'),
  route('DELETE', '/api/brevo/connection', 'integrations.manage', 'Disconnect Brevo'),
  route('DELETE', '/api/gmail/disconnect', 'integrations.manage', 'Disconnect Gmail'),
  route('DELETE', '/api/stripe/disconnect', 'integrations.manage', 'Disconnect Stripe'),
  route('DELETE', '/api/paypal/disconnect', 'integrations.manage', 'Disconnect PayPal'),
  route('DELETE', '/api/shopify/disconnect', 'integrations.manage', 'Disconnect Shopify'),
  route('DELETE', '/api/woocommerce/disconnect', 'integrations.manage', 'Disconnect WooCommerce'),
  route('POST', '/api/connectors/adobe-commerce/connect', 'integrations.manage', 'Start an Adobe Commerce connection'),
  route('POST', '/api/connectors/adobe-commerce/setup/:connectionId/store-url', 'integrations.manage', 'Set the Adobe Commerce store URL'),
  route('POST', '/api/connectors/adobe-commerce/setup/:connectionId/start-over', 'integrations.manage', 'Restart Adobe Commerce setup'),
  route('POST', '/api/connectors/adobe-commerce/:connectionId/reconnect', 'integrations.manage', 'Reconnect Adobe Commerce'),
  route('DELETE', '/api/connectors/adobe-commerce/:connectionId', 'integrations.manage', 'Disconnect Adobe Commerce'),
  route('POST', '/api/connectors/adobe-commerce/identity/allow', 'integrations.manage', 'Allow an Adobe Commerce identity'),
  route('POST', '/api/connectors/adobe-commerce/identity/deny', 'integrations.manage', 'Deny an Adobe Commerce identity'),

  // Sources
  route('GET', '/api/stripe/status', 'sources.read', 'Stripe connection status'),
  route('GET', '/api/paypal/status', 'sources.read', 'PayPal connection status'),
  route('GET', '/api/shopify/status', 'sources.read', 'Shopify connection status'),
  route('GET', '/api/woocommerce/status', 'sources.read', 'WooCommerce connection status'),
  route('GET', '/api/connectors/adobe-commerce/status', 'sources.read', 'Adobe Commerce connection status'),
  route('GET', '/api/connectors/adobe-commerce/setup/:connectionId/status', 'sources.read', 'Adobe Commerce setup status'),
  route('GET', '/api/connectors/adobe-commerce/identity', 'sources.read', 'Pending Adobe Commerce identity'),
  route('GET', '/api/gmail/status', 'sources.read', 'Gmail connection and export schedule'),
  route('GET', '/api/brevo/status', 'sources.read', 'Brevo connection status'),
  route('GET', '/api/source-sync/settings', 'sources.read', 'Automatic source sync settings'),
  route('POST', '/api/stripe/sync', 'sources.sync', 'Sync orders from Stripe'),
  route('POST', '/api/stripe/import', 'sources.sync', 'Import historical Stripe orders'),
  route('POST', '/api/paypal/sync', 'sources.sync', 'Sync orders from PayPal'),
  route('POST', '/api/shopify/sync', 'sources.sync', 'Sync orders from Shopify'),
  route('POST', '/api/woocommerce/sync', 'sources.sync', 'Sync orders from WooCommerce'),
  route('POST', '/api/connectors/adobe-commerce/:connectionId/sync', 'sources.sync', 'Sync orders from Adobe Commerce'),
  route('POST', '/api/source-sync/run', 'sources.sync', 'Run every connected source sync now'),
  route('PATCH', '/api/source-sync/settings', 'sources.sync', 'Change automatic source sync settings'),

  // Settings
  route('PATCH', '/api/settings', 'settings.write', 'Account preferences: preferredAnalyticsCurrency, convertedRevenueMixing, emailConfirmationSendAllSkus, emailConfirmationBccSelf, trackingEmail (true emails buyers their tracking number), trackingEmailTemplateId', {
    scopeForBody: body => body && ('trackingEmail' in body || 'trackingEmailTemplateId' in body) ? 'emails.send' : 'settings.write',
  }),
  route('PATCH', '/api/order-table-settings', 'settings.write', 'Order table column settings'),

  // Support
  route('GET', '/api/support/tickets', 'support.read', 'Support tickets'),
  route('GET', '/api/support/tickets/:id', 'support.read', 'One support ticket with messages'),
  route('POST', '/api/support/tickets', 'support.write', 'Open a support ticket (body: category, subject, message, orderId)'),
  route('POST', '/api/support/tickets/:id/messages', 'support.write', 'Reply to a support ticket (body: message)'),
  route('PATCH', '/api/support/tickets/:id', 'support.write', 'Update a support ticket'),
  route('DELETE', '/api/support/tickets/:id', 'support.write', 'Delete a support ticket'),
];

// Explicit denials give agents a useful reason instead of a generic "not available".
const AGENT_BLOCKED_PREFIXES = [
  ['/api/auth/', 'Only the owner can change sign-in, password and two-step sign-in, or delete the account.'],
  ['/api/keys', 'Only the owner can manage API keys.'],
  ['/api/agent-interface', 'Agents cannot change their own permissions.'],
  ['/api/mcp', 'Agents cannot call the MCP endpoint recursively.'],
  ['/api/oauth', 'Agents cannot manage OAuth grants.'],
  ['/api/billing', 'Only the owner can manage billing.'],
  ['/api/admin', 'Admin tools are not available to agents.'],
  ['/api/partner', 'The partner portal is not available to merchant agents.'],
  ['/api/assistant', 'The built-in assistant is not available to agents.'],
  ['/api/orders/ai-audit', 'The built-in AI audit is not available to agents.'],
  ['/api/webhooks', 'Webhooks are not available to agents.'],
];

const OAUTH_CONNECT_PATTERN = /^\/api\/(stripe|paypal|shopify|woocommerce|gmail)\/(connect|callback|return)$/;

const compilePattern = pattern => new RegExp(`^${pattern
  .split('/')
  .map(part => (part.startsWith(':') ? '[^/]+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  .join('/')}$`);

const COMPILED_POLICIES = AGENT_ROUTE_POLICIES.map(policy => ({ ...policy, regex: compilePattern(policy.pattern) }));

const AGENT_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

// Returns a clean "/api/..." path or throws. Rejects traversal, encoded slashes,
// query strings (pass them separately), and anything outside /api/.
const normalizeAgentApiPath = rawPath => {
  const value = String(rawPath || '').trim();
  if (!value.startsWith('/api/') && value !== '/api') throw new Error('Path must start with /api/');
  if (value.length > 300) throw new Error('Path is too long');
  if (/[?#\\\s]/.test(value)) throw new Error('Pass query parameters in "query", not in the path');
  if (/%2f|%5c|%2e/i.test(value)) throw new Error('Encoded path separators are not allowed');
  if (!/^\/api[A-Za-z0-9._~\-/:%@]*$/.test(value)) throw new Error('Path contains unsupported characters');
  const normalized = new URL(value, 'http://omnifill.local').pathname;
  if (normalized !== value || value.includes('//')) throw new Error('Path must be normalized');
  return value.replace(/\/+$/, '') || '/api';
};

const resolveAgentRoute = (rawMethod, rawPath, body) => {
  const method = String(rawMethod || '').trim().toUpperCase();
  if (!AGENT_METHODS.has(method)) return { allowed: false, reason: `Method ${method || '(none)'} is not supported` };
  let path;
  try {
    path = normalizeAgentApiPath(rawPath);
  } catch (err) {
    return { allowed: false, reason: err.message };
  }

  const policy = COMPILED_POLICIES.find(item => item.method === method && item.regex.test(path));
  if (!policy) {
    const blocked = AGENT_BLOCKED_PREFIXES.find(([prefix]) => path === prefix.replace(/\/$/, '') || path.startsWith(prefix));
    if (blocked) return { allowed: false, path, method, reason: blocked[1] };
    if (OAUTH_CONNECT_PATTERN.test(path)) return { allowed: false, path, method, reason: 'Connecting a new source needs the owner to sign in through the dashboard.' };
    return { allowed: false, path, method, reason: `${method} ${path} is not available to agents` };
  }

  const scopeId = policy.scopeForBody ? policy.scopeForBody(body) : policy.scope;
  const scope = AGENT_SCOPE_BY_ID.get(scopeId);
  return {
    allowed: true,
    method,
    path,
    pattern: policy.pattern,
    scope: scopeId,
    access: scope.access,
    riskLevel: scope.riskLevel,
    summary: policy.summary,
    alwaysApprove: !!policy.alwaysApprove,
  };
};

const normalizeScopeList = value => {
  const raw = Array.isArray(value) ? value : [];
  const out = [];
  for (const item of raw) {
    const id = String(item || '').trim();
    if (AGENT_SCOPE_IDS.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
};

const defaultPolicyForScope = (scopeId, requireApproval = true) => {
  const scope = AGENT_SCOPE_BY_ID.get(scopeId);
  if (!scope || scope.access === 'read') return 'auto';
  return requireApproval || scope.riskLevel === 'high' ? 'approve' : 'auto';
};

const normalizeScopePolicies = (value, { requireApproval = true } = {}) => {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const out = {};
  for (const scope of AGENT_SCOPE_CATALOG) {
    const mode = String(input[scope.id] || '').trim().toLowerCase();
    out[scope.id] = scope.access === 'read'
      ? 'auto'
      : (AGENT_POLICY_MODES.has(mode) ? mode : defaultPolicyForScope(scope.id, requireApproval));
  }
  return out;
};

// Decides whether a resolved route may run for this token right now.
// Returns { allowed:false, reason } or { allowed:true, mode:'auto'|'approve' }.
const decideAgentAccess = ({ resolved, tokenScopes, workspaceScopes, scopePolicies }) => {
  if (!resolved?.allowed) return { allowed: false, reason: resolved?.reason || 'Route is not available to agents' };
  const tokenSet = new Set(normalizeScopeList(tokenScopes));
  const workspaceSet = new Set(normalizeScopeList(workspaceScopes));
  if (!workspaceSet.has(resolved.scope)) {
    return { allowed: false, reason: `The workspace owner has not enabled the "${resolved.scope}" permission for agents` };
  }
  if (!tokenSet.has(resolved.scope)) {
    return { allowed: false, reason: `This agent connection does not have the "${resolved.scope}" permission` };
  }
  if (resolved.access === 'read') return { allowed: true, mode: 'auto' };
  if (resolved.alwaysApprove) return { allowed: true, mode: 'approve' };
  const policies = normalizeScopePolicies(scopePolicies);
  return { allowed: true, mode: policies[resolved.scope] === 'auto' ? 'auto' : 'approve' };
};

// Hidden routes work, but are only listed for accounts that see ShipBob.
const listAgentRoutes = (scopes = null, { showHidden = false } = {}) => {
  const allowed = scopes ? new Set(normalizeScopeList(scopes)) : null;
  return AGENT_ROUTE_POLICIES
    .filter(policy => (showHidden || !policy.hidden) && (!allowed || allowed.has(policy.scope)))
    .map(policy => ({
      method: policy.method,
      path: policy.pattern,
      scope: policy.scope,
      summary: policy.summary,
      ...(policy.alwaysApprove ? { alwaysRequiresApproval: true } : {}),
    }));
};

export {
  AGENT_SCOPE_CATALOG,
  AGENT_SCOPE_BY_ID,
  AGENT_SCOPE_IDS,
  AGENT_READ_SCOPES,
  AGENT_ROUTE_POLICIES,
  normalizeAgentApiPath,
  resolveAgentRoute,
  normalizeScopeList,
  normalizeScopePolicies,
  defaultPolicyForScope,
  decideAgentAccess,
  listAgentRoutes,
};
