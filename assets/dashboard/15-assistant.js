// The second group are old names that saved chats still use.
const ASSISTANT_SCREEN_LABELS = {
  home: 'Home',
  'ops-agent': 'Ops Agent',
  orders: 'Orders',
  warehouses: 'Warehouses',
  approvals: 'Approvals',
  products: 'Products',
  sources: 'Sources',
  analytics: 'Analytics',
  help: 'Help',
  settings: 'Settings',
  // Only on the warehouse side.
  batches: 'Batches',
  clients: 'Clients',
  format: 'Import format',

  setup: 'Home',
  reports: 'Analytics',
  export: 'Warehouses',
  support: 'Help',
};

const ASSISTANT_ALLOWED_SCREENS_CLIENT = new Set(Object.keys(ASSISTANT_SCREEN_LABELS));
const ASSISTANT_ALLOWED_FOCUS_CLIENT = new Set([
  'connect-source',
  'manual-order',
  'new-product',
  'map-products',
  'new-rule',
  'send-batch',
  'view-activity',
  'connect-gmail',
]);
const ASSISTANT_ALLOWED_DOC_HOST = 'omnifill.net';
const ASSISTANT_ONBOARDING_FOCUS_KEY = 'omnifill_onboarding_focus';
const ASSISTANT_MAX_ATTACHED_IMAGES = 3;
const ASSISTANT_MAX_ATTACHED_FILES = 3;
const ASSISTANT_MAX_FILE_CHARS = 60000;
const ASSISTANT_MAX_TABLE_CHARS = 3000000;
const ASSISTANT_TABLE_FILE_RE = /\.(csv|tsv)$/i;
const ASSISTANT_TEXT_FILE_RE = /\.(csv|tsv|txt|eml|json|xlsx)$/i;
const ASSISTANT_ATTACH_ACCEPT = 'image/*,.xlsx,.csv,.tsv,.txt,.eml,.json';

const ASSISTANT_TOOL_LABELS = {
  omnifill_whoami: 'Checked permissions',
  omnifill_get_account: 'Checked account',
  omnifill_get_analytics: 'Checked analytics',
  omnifill_list_orders: 'Checked orders',
  omnifill_get_order: 'Checked order',
  omnifill_update_order: 'Edit order',
  omnifill_import_orders: 'Add orders',
  omnifill_import_order_file: 'Add orders from a file',
  omnifill_set_file_format: 'Set the file format',
  omnifill_read_attached_rows: 'Read the file',
  omnifill_ignore_order: 'Ignore order',
  omnifill_validate_addresses: 'Check addresses',
  omnifill_map_order_item: 'Match item to a product',
  omnifill_bulk_order_action: 'Change several orders',
  omnifill_list_products: 'Checked products',
  omnifill_create_product: 'Add product',
  omnifill_update_product: 'Edit product',
  omnifill_delete_product: 'Delete product',
  omnifill_list_export_rules: 'Checked warehouses',
  omnifill_create_export_rule: 'Add warehouse',
  omnifill_update_export_rule: 'Edit warehouse',
  omnifill_delete_export_rule: 'Delete warehouse',
  omnifill_preview_export: 'Previewed export',
  omnifill_email_export: 'Email export',
  omnifill_schedule_email_export: 'Schedule email export',
  omnifill_set_auto_send: 'Change automatic sending',
  omnifill_define_bundle: 'Set up a bundle',
  omnifill_apply_suggested_address: 'Apply suggested address',
  omnifill_revert_order: 'Revert order edits',
  omnifill_generate_export_csv: 'Create a warehouse file',
  omnifill_send_to_fulfillment: 'Send to warehouse',
  omnifill_list_fulfillment_logs: 'Checked deliveries',
  omnifill_get_sources_status: 'Checked sources',
  omnifill_sync_source: 'Sync source',
  omnifill_resend_confirmation_email: 'Resend confirmation email',
  omnifill_list_support_tickets: 'Checked help messages',
  omnifill_create_support_ticket: 'Write to Omnifill',
  omnifill_reply_support_ticket: 'Reply to Omnifill',
  omnifill_update_settings: 'Edit settings',
  omnifill_list_api_routes: 'Checked what it can do',
  omnifill_api_request: 'Other change',
  omnifill_save_business_memory: 'Added to memory',
  omnifill_delete_business_memory: 'Removed from memory',
  warehouse_list_orders: 'Checked orders',
  warehouse_list_batches: 'Checked batches',
  warehouse_mark_shipped: 'Mark as shipped',
  warehouse_undo_shipped: 'Put back under To ship',
  warehouse_report_problem: 'Report a problem',
  warehouse_set_format: 'Change the import format',
};

const formatAssistantToolLabel = name => {
  const key = String(name || '').trim();
  if (ASSISTANT_TOOL_LABELS[key]) return ASSISTANT_TOOL_LABELS[key];
  return key.replace(/^omnifill_/, '').replace(/_/g, ' ') || 'Tool call';
};

// What a request is called in the chat and in the audit log.
const BULK_ORDER_ACTION_LABELS = { mark_sent:'Mark orders as sent', mark_exported:'Mark orders as sent', resend_confirmation_email:'Send order confirmations again' };
const agentRequestTitle = request => {
  const bulk = request.payload?.path === '/api/orders/bulk-action' && BULK_ORDER_ACTION_LABELS[request.payload.body?.action];
  if (bulk) return bulk;
  if (request.toolName && request.toolName !== 'omnifill_api_request' && ASSISTANT_TOOL_LABELS[request.toolName]) return ASSISTANT_TOOL_LABELS[request.toolName];
  return request.summary || request.actionLabel || ASSISTANT_TOOL_LABELS.omnifill_api_request;
};

const assistantEscapeRegExp = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const assistantActionKey = action => [
  action?.type || '',
  action?.screen || '',
  action?.focus || '',
  action?.url || '',
  action?.label || '',
].join(':');

const isAllowedAssistantDocUrlClient = url => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === ASSISTANT_ALLOWED_DOC_HOST && (
      parsed.pathname === '/docs'
      || parsed.pathname === '/resources/'
      || parsed.pathname.startsWith('/resources/')
    );
  } catch {
    return false;
  }
};

const normalizeAssistantActionClient = action => {
  const type = ['navigate', 'highlight', 'docs'].includes(action?.type) ? action.type : 'navigate';
  const screen = ASSISTANT_ALLOWED_SCREENS_CLIENT.has(action?.screen) ? action.screen : null;
  const focus = ASSISTANT_ALLOWED_FOCUS_CLIENT.has(action?.focus) ? action.focus : null;
  const url = action?.url && isAllowedAssistantDocUrlClient(action.url) ? action.url : null;
  const label = String(action?.label || ASSISTANT_SCREEN_LABELS[screen] || (url ? 'Open docs' : 'Open')).trim().slice(0, 48);
  if ((type === 'navigate' || type === 'highlight') && !screen) return null;
  if (type === 'docs' && !url) return null;
  return { type, screen, focus, url, label };
};

// A saved message keeps the names of its files in a last line, "Attached: a.csv, b.csv".
const splitAttachedLine = text => {
  const [, before, names] = String(text || '').match(/^([\s\S]*?)\n?Attached: ([^\n]+\.\w{2,5})$/) || [];
  return names ? { text:before, files:names.split(/(?<=\.\w{2,5}), /).map(name => ({ name })) } : null;
};

const normalizeAssistantMessage = (message, fallbackRole = 'assistant') => ({
  id: message?.id || null,
  role: message?.role === 'user' ? 'user' : fallbackRole,
  text: String(message?.text || message?.reply || '').trim(),
  retry: !!message?.retry,
  drafted: !!message?.formatDraft,
  hasImages: !!message?.hasImages,
  actions: Array.isArray(message?.actions) ? message.actions.map(normalizeAssistantActionClient).filter(Boolean) : [],
  suggestions: Array.isArray(message?.suggestions) ? message.suggestions.map(item => String(item || '').trim()).filter(Boolean).slice(0, 4) : [],
  toolCalls: Array.isArray(message?.toolCalls) ? message.toolCalls.slice(0, 16) : [],
  pendingRequests: Array.isArray(message?.pendingRequests) ? message.pendingRequests.slice(0, 8) : [],
  files: Array.isArray(message?.files) ? message.files : [],
  images: Array.isArray(message?.images) ? message.images.slice(0, ASSISTANT_MAX_ATTACHED_IMAGES) : [],
  ...(message?.role === 'user' ? splitAttachedLine(message.text) : null),
});

// Which screen a finished step belongs to, so the step itself is a shortcut.
const ASSISTANT_TOOL_SCREENS = [
  [/^warehouse_list_batches/, 'batches'],
  [/^warehouse_set_format/, 'format'],
  [/^warehouse_/, 'orders'],
  [/order|address|bundle/, 'orders'],
  [/product/, 'products'],
  [/export|fulfillment|auto_send/, 'warehouses'],
  [/source/, 'sources'],
  [/analytics/, 'analytics'],
  [/support/, 'help'],
];
const assistantToolScreen = name => {
  const key = String(name || '');
  if (/memory|account|settings|whoami/.test(key)) return 'settings';
  return (ASSISTANT_TOOL_SCREENS.find(([pattern]) => pattern.test(key)) || [])[1] || null;
};

// Everything in the workspace the agent may mention, keyed by the exact text that
// identifies it. Links come from real data, never from the model, so a made-up order
// ID stays plain text.
const buildAssistantEntities = ({ orders = [], products = [], rules = [] }) => {
  const entities = new Map();
  const add = (text, entity, minLength = 3) => {
    const key = String(text || '').trim();
    if (key.length >= minLength && !entities.has(key)) entities.set(key, entity);
  };
  for (const order of orders) add(order.id, { type:'order', id:order.id });
  for (const rule of rules) {
    add(rule.name, { type:'rule', id:rule.id });
    add(rule.destination, { type:'rule', id:rule.id });
  }
  for (const product of products) {
    add(product.sku, { type:'product', id:product.id });
    add(product.name, { type:'product', id:product.id }, 4);
  }
  // A customer with one order opens it; with several, the order list filtered to them.
  const people = new Map();
  for (const order of orders) {
    const name = [order.first_name, order.last_name].map(part => String(part || '').trim()).filter(Boolean).join(' ');
    for (const key of [name.includes(' ') ? name : '', order.email, order.source_id]) {
      if (key) people.set(key, [...(people.get(key) || []), order.id]);
    }
  }
  people.forEach((ids, key) => add(key, ids.length === 1 ? { type:'order', id:ids[0] } : { type:'orders', search:key }, 5));
  return entities;
};

const assistantEntityTitle = entity => ({
  order:`Open order ${entity.id}`,
  orders:'Show these orders',
  product:'Open product',
  rule:'Open export rule',
  client:'Show the orders of this client',
}[entity.type] || 'Open');

const AssistantLinkedText = ({ text, entities, actions = [], onEntity, onAction }) => {
  const parts = useMemo(() => {
    const value = String(text || '');
    const targets = new Map();
    entities.forEach((entity, key) => { if (value.includes(key)) targets.set(key, { entity }); });
    actions.forEach(action => {
      for (const label of [action.label, ASSISTANT_SCREEN_LABELS[action.screen]]) {
        if (label && label.length >= 3 && value.includes(label) && !targets.has(label)) targets.set(label, { action });
      }
    });
    if (!targets.size) return [{ text:value }];
    const keys = [...targets.keys()].sort((a, b) => b.length - a.length).map(assistantEscapeRegExp);
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}_-])(${keys.join('|')})(?![\\p{L}\\p{N}_]|-[\\p{L}\\p{N}])`, 'gu');
    return value.split(pattern).map((part, index) => (index % 2 ? { text:part, ...targets.get(part) } : { text:part }));
  }, [text, entities, actions]);

  return parts.map((part, index) => {
    if (!part.entity && !part.action) return part.text;
    return (
      <button
        key={index}
        type="button"
        className="ops-link"
        title={part.entity ? assistantEntityTitle(part.entity) : undefined}
        onClick={() => (part.entity ? onEntity(part.entity) : onAction(part.action))}
      >
        {part.text}
      </button>
    );
  });
};

const ASSISTANT_INLINE_RE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|https:\/\/omnifill\.net\/[^\s)]*[^\s).,;:])/g;

const AssistantInline = ({ text, ...link }) => String(text || '').split(ASSISTANT_INLINE_RE).map((part, index) => {
  if (index % 2 === 0) return part ? <AssistantLinkedText key={index} text={part} {...link}/> : null;
  if (part.startsWith('**')) return <strong key={index}><AssistantLinkedText text={part.slice(2, -2)} {...link}/></strong>;
  if (part.startsWith('`')) return <AssistantLinkedText key={index} text={part.slice(1, -1)} {...link}/>;
  return isAllowedAssistantDocUrlClient(part)
    ? <a key={index} className="ops-link" href={part} target="_blank" rel="noopener noreferrer">{part.replace('https://', '')}</a>
    : part;
});

// Paragraphs and simple lists; anything else the model writes is shown as plain text.
const AssistantText = ({ text, ...link }) => {
  const blocks = [];
  for (const rawLine of String(text || '').split('\n')) {
    const line = rawLine.trim();
    const last = blocks[blocks.length - 1];
    if (!line) { if (last) last.closed = true; continue; }
    const item = line.match(/^(?:([-*•])|(\d+)[.)])\s+(.*)$/);
    const type = item ? (item[1] ? 'ul' : 'ol') : 'p';
    const content = item ? item[3] : line;
    if (last && last.type === type && (type !== 'p' || !last.closed)) last.lines.push(content);
    else blocks.push({ type, start:item?.[2] ? Number(item[2]) : undefined, lines:[content] });
  }
  return blocks.map((block, index) => {
    if (block.type === 'p') {
      return (
        <p key={index}>
          {block.lines.map((line, i) => <React.Fragment key={i}>{i > 0 && <br/>}<AssistantInline text={line} {...link}/></React.Fragment>)}
        </p>
      );
    }
    const List = block.type;
    return (
      <List key={index} start={block.start}>
        {block.lines.map((line, i) => <li key={i}><AssistantInline text={line} {...link}/></li>)}
      </List>
    );
  });
};

const compressAssistantImageFile = file => new Promise((resolve, reject) => {
  if (!file || !String(file.type || '').startsWith('image/')) {
    reject(new Error('Only image files are supported.'));
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('Could not read image file.'));
  reader.onload = () => {
    const rawUrl = String(reader.result || '');
    const img = new window.Image();
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.onload = () => {
      const maxDim = 1400;
      let width = img.naturalWidth || img.width || 800;
      let height = img.naturalHeight || img.height || 600;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      resolve({ dataUrl, name: file.name || 'screenshot.jpg' });
    };
    img.src = rawUrl;
  };
  reader.readAsDataURL(file);
});

// Excel often saves CSV files in an older encoding, which would garble names like Müller.
const decodeAssistantText = bytes => {
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal:true }).decode(bytes);
  } catch {
    // The letters Š and Ž have the same bytes in both encodings and mostly appear in Central European names.
    const central = bytes.some(byte => byte === 0x8A || byte === 0x8E || byte === 0x9A || byte === 0x9E);
    return new TextDecoder(central ? 'windows-1250' : 'windows-1252').decode(bytes);
  }
};

// Each sheet of an Excel file becomes its own table.
const readAssistantExcelFile = async file => {
  if (file.size > 6 * 1024 * 1024) throw new Error(`${file.name} is too large. Split it into smaller files.`);
  let sheets;
  try {
    sheets = await readXlsxSheets(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw new Error(`${file.name} could not be opened. If it has a password, remove it, or save the file as CSV.`);
  }
  if (!sheets.length) throw new Error(`${file.name} is empty.`);
  if (sheets.some(sheet => sheet.text.length > ASSISTANT_MAX_TABLE_CHARS)) throw new Error(`${file.name} is too large. Split it into smaller files.`);
  return sheets.map(sheet => ({
    name: sheets.length > 1 ? file.name.replace(/(\.xlsx)$/i, ` (${sheet.name})$1`) : file.name,
    text: sheet.text,
    truncated: false,
  }));
};

const readAssistantTextFile = async file => {
  const isTable = ASSISTANT_TABLE_FILE_RE.test(file.name);
  if (file.size > 6 * 1024 * 1024) throw new Error(`${file.name} is too large. Split it into smaller files.`);
  const text = decodeAssistantText(new Uint8Array(await file.arrayBuffer())).trim();
  if (!text) throw new Error(`${file.name} is empty.`);
  // A cut table would silently lose orders, so refuse it instead.
  if (isTable && text.length > ASSISTANT_MAX_TABLE_CHARS) throw new Error(`${file.name} is too large. Split it into smaller files.`);
  const limit = isTable ? ASSISTANT_MAX_TABLE_CHARS : ASSISTANT_MAX_FILE_CHARS;
  return { name:file.name, text:text.slice(0, limit), truncated:text.length > limit };
};

// Why a file cannot be read, before it is read as text and turns into nonsense.
const assistantFileProblem = file => (ASSISTANT_TEXT_FILE_RE.test(file.name || '') ? '' : /\.(xls|xlsb|numbers|ods)$/i.test(file.name || '')
  ? `${file.name} is an older or different spreadsheet format. Save it as .xlsx or CSV, then use that file.`
  : `${file.name || 'This file'} cannot be read here. Use an image, Excel, CSV, TXT, EML, or JSON file.`);

const approvalSummary = value => {
  if (value === null || value === undefined || value === '') return 'empty';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (Array.isArray(value)) return value.length ? value.map(item => (item && typeof item === 'object' ? JSON.stringify(item) : String(item))).join(', ') : 'none';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};
const approvalFieldLabel = key => {
  const words = String(key).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const describeImportRequest = ({ orderCount, statuses, firstOrders = [], file }) => {
  const line = order => [order.name || order.email, order.address, order.items, order.total].filter(Boolean).join(' · ');
  if (orderCount === 1 && firstOrders[0]) {
    const order = firstOrders[0];
    return [['Name', order.name], ['Email', order.email], ['Phone', order.phone], ['Ship to', order.address], ['Items', order.items], ['Total', order.total || 'Not given'], ['Status', order.status], ['Date', order.date]].filter(([, value]) => value);
  }
  return [
    file?.name && ['File', file.name],
    ['Orders', Number(orderCount).toLocaleString('en-US')],
    statuses && ['Status', statuses],
    file?.columns?.length && ['Columns', file.columns.join(', ')],
    ...firstOrders.map((order, index) => [index ? '' : 'First orders', line(order)]),
  ].filter(Boolean).map(([label, value]) => [label, String(value).slice(0, 900)]);
};

// Export rules use codes, IDs and empty lists. People get names.
const describeRuleValue = (key, value, products) => {
  const list = Array.isArray(value) ? value : null;
  if (list && ['countries', 'productIds', 'notProductIds', 'sources', 'notSources', 'states'].includes(key)) {
    if (!list.length) return key.startsWith('not') ? 'none' : 'all';
    if (list.includes('__NONE__')) return 'none';
    const left = key === 'countries' && list.length > ALL_COUNTRY_CODES.length / 2 ? ALL_COUNTRY_CODES.filter(code => !list.includes(code)) : null;
    const name = item => (key === 'countries' ? ALL_COUNTRIES.find(country => country.code === item)?.name
      : ['productIds', 'notProductIds'].includes(key) ? products.find(product => Number(product.id) === Number(item))?.name
      : ['sources', 'notSources'].includes(key) ? PLATFORM_CFG[item]?.label : '') || String(item);
    return `${left ? 'all except ' : ''}${(left || list).map(name).join(', ')}`;
  }
  return approvalSummary(value);
};
const RULE_FIELD_LABELS = { countries:'Countries', states:'US states', productIds:'Products', sources:'Shops', takesRest:'Default warehouse', notProductIds:'Products left out', notSources:'Shops left out', postalCodes:'Postal codes', notPostalCodes:'Postal codes left out', minQuantity:'At least this many items', maxQuantity:'At most this many items', minValue:'Order value from', maxValue:'Order value up to', valueCurrency:'Currency of the order value', minWeight:'Weight from, kg', maxWeight:'Weight up to, kg' };

// Turns a queued request into the few lines the owner needs to decide on it.
const describeApprovalRequest = (req, { products, rules }) => {
  const path = String(req.payload?.path || '');
  const body = req.payload?.body && typeof req.payload.body === 'object' ? { ...req.payload.body } : {};
  const pathId = pattern => { try { return decodeURIComponent(path.match(pattern)?.[1] || ''); } catch { return ''; } };
  const rows = [];
  if (path === '/api/orders/import' && body.orderCount !== undefined) return describeImportRequest(body);
  const orderId = pathId(/^\/api\/orders\/([A-Za-z0-9%-]+)/);
  const rule = rules.find(item => String(item.id) === String(pathId(/^\/api\/export-rules\/(\d+)/) || body.ruleId || ''));
  const product = products.find(item => String(item.id) === pathId(/^\/api\/products\/(\d+)$/));
  const isOrderPath = orderId && !['import', 'bulk-action', 'unroute', 'validate-addresses'].includes(orderId);

  const recipients = Array.isArray(body.recipients) ? body.recipients : body.recipients ? [String(body.recipients)] : [];
  if (recipients.length) rows.push(['To', recipients.join(', ')]);
  if (isOrderPath) rows.push(['Order', orderId]);
  if (rule) rows.push(['Warehouse', rule.name]);
  if (product) rows.push(['Product', product.name]);
  if (Array.isArray(body.orderIds)) {
    // Long lists are cut in the stored preview, so 50 means "at least 50".
    const count = body.orderIds.length >= 50 ? '50 or more' : String(body.orderIds.length);
    const shown = body.orderIds.slice(0, 8);
    rows.push(['Orders', `${count}: ${shown.join(', ')}${body.orderIds.length > shown.length ? ' and more' : ''}`]);
  }
  // Once it ran, the warehouse already has these rules, so there is no difference left to show.
  if (rule && body.criteria && req.status !== 'pending') {
    Object.keys(RULE_FIELD_LABELS).forEach(key => {
      const value = body.criteria[key];
      if (Array.isArray(value) ? value.length : value) rows.push([RULE_FIELD_LABELS[key], describeRuleValue(key, value, products)]);
    });
    return rows;
  }
  // The title already says which action it is.
  if (path === '/api/orders/bulk-action') delete body.action;
  const { recipients:_r, orderIds:_o, ruleId:_u, markRouted, includeFulfilled, ...rest } = body;

  // Product and rule updates send the whole record, so show only what differs.
  const current = req.payload?.method === 'PATCH' ? product || (rule && path === `/api/export-rules/${rule.id}` ? rule : null) : null;
  const fieldLabel = column => (column.field === 'fixed' ? `“${column.value || ''}”` : column.field === 'blank' ? 'empty' : EXPORT_FIELD_DEFS.find(item => item.key === column.field)?.label || column.field);
  const pushFields = (fields, before, prefix = '') => Object.entries(fields).forEach(([key, value]) => {
    const same = before && (JSON.stringify(before[key]) === JSON.stringify(value) || (before[key] == null && (value == null || value === '')));
    if (same) return;
    if (key === 'mapping' && Array.isArray(value)) { rows.push(['Columns', value.map(column => `${column.header} (${fieldLabel(column)}${column.format ? ` ${column.format}` : ''})`).join(', ')]); return; }
    if (key === 'criteria' && value && typeof value === 'object') return pushFields(value, before?.criteria);
    if (RULE_FIELD_LABELS[key]) {
      if (!value && !before?.[key]) return;
      const now = describeRuleValue(key, value || false, products);
      rows.push([RULE_FIELD_LABELS[key], before ? `${describeRuleValue(key, before[key] || false, products)} → ${now}` : now]);
      return;
    }
    rows.push([approvalFieldLabel(prefix + key), before && before[key] !== undefined ? `${approvalSummary(before[key])} → ${approvalSummary(value)}` : approvalSummary(value)]);
  });
  pushFields(rest, current);
  if (markRouted !== undefined) rows.push(['Afterwards', markRouted === false ? 'Orders keep their status' : 'Orders are marked as sent']);
  if (includeFulfilled) rows.push(['Includes', 'Orders already sent']);
  return rows.map(([label, value]) => [label, value.length > 400 ? `${value.slice(0, 397)}...` : value]);
};

const OpsApprovalCard = ({ req, review, onReview, products, rules, link }) => {
  const busy = review?.state === 'loading';
  const failed = review?.state === 'failed' || req.executionStatus === 'failed';
  const isEmail = req.toolName === 'omnifill_email_export';
  const rows = useMemo(() => req.rows || describeApprovalRequest(req, { products, rules }), [req.id, req.payload, req.status === 'pending' && products, req.status === 'pending' && rules]);
  const recipients = req.payload?.body?.recipients;
  const skipped = req.sent?.skippedOrderIds?.length || 0;
  const doneText = isEmail && req.sent
    ? `Sent ${req.sent.orderCount} order${req.sent.orderCount === 1 ? '' : 's'} to ${approvalSummary(recipients)}.${skipped ? ` ${skipped} left out because they no longer matched the rule.` : ''}`
    : req.imported
      ? `Added ${ofPlural(req.imported.inserted, 'order')}.${req.imported.total > req.imported.inserted ? ` ${(req.imported.total - req.imported.inserted).toLocaleString('en-US')} were already in Omnifill.` : ''}`
      : req.doneText || 'Done.';

  return (
    <div className="ops-approval">
      <div className="ops-approval-title">{isEmail ? <Mail size={15} strokeWidth={2}/> : <ShieldCheck size={15} strokeWidth={2}/>}{agentRequestTitle(req)}</div>
      {rows.length > 0 && (
        <dl className="ops-approval-rows">
          {rows.slice(0, 14).map(([label, value], index) => (
            <React.Fragment key={index}><dt>{label}</dt><dd><AssistantLinkedText text={value} {...link}/></dd></React.Fragment>
          ))}
        </dl>
      )}
      {(rows.length > 14 || rows.length === 0) && (
        <details className="ops-approval-details"><summary>Full request</summary><pre>{JSON.stringify(req.payload, null, 2)}</pre></details>
      )}
      {failed ? (
        <div className="ops-approval-status is-failed"><XCircle size={15}/><span>{String(review?.message || req.error || 'This action failed.').replace(/^Omnifill returned HTTP \d+: /, '')} {req.imported ? `${req.imported.inserted.toLocaleString('en-US')} of ${ofPlural(req.imported.total, 'order')} were added.` : req.rows ? '' : 'Ask Ops Agent to try again.'}</span></div>
      ) : req.status === 'approved' ? (
        <div className="ops-approval-status is-approved"><CheckCircle2 size={15}/><span>{doneText}</span></div>
      ) : req.status !== 'pending' ? (
        <div className="ops-approval-status"><XCircle size={15}/><span>{req.status === 'cancelled' ? 'Cancelled.' : 'Declined. Nothing was changed.'}</span></div>
      ) : (
        <div className="ops-approval-actions">
          <OfButton primary Icon={Check} disabled={busy} onClick={() => onReview(req.id, 'approve')}>{busy ? 'Working' : isEmail ? 'Approve and send' : 'Approve'}</OfButton>
          <OfButton Icon={X} disabled={busy} onClick={() => onReview(req.id, 'reject')}>Decline</OfButton>
        </div>
      )}
      {req.file && (
        <a className="of-btn ops-download" href={`/api/agent-interface/requests/${req.id}/file`} download={req.file.name}>
          Download CSV<Download size={18}/>
        </a>
      )}
    </div>
  );
};

// The Ops Agent logo, drawn in the page so it can move. Each mood is a class in styles.css: idle, listening,
// thinking, reading, speaking, happy, sorry. Every moving part is its own layer on top of the head, because
// browsers move whole elements smoothly but redraw shapes inside one SVG frame by frame.
const OpsBot = ({ mood = 'idle', size = 40 }) => {
  const id = `ops-botbot${React.useId().replace(/[^a-z0-9]/gi, '')}`;
  const fill = name => `url(#${id}${name})`;
  const view = '2 0.5 124 124';
  const gradient = (name, stops) => (
    <linearGradient id={id + name} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color}/>)}
    </linearGradient>
  );
  return (
    <span className={`ops-bot is-${mood}`} style={{ width:size, height:size }} aria-hidden="true">
      <span className="ops-bot-all">
        <svg viewBox={view}>
          <defs>
            {gradient('head', [[0, '#2F93FF'], [0.55, '#0A72E3'], [1, '#0057BD']])}
            {gradient('visor', [[0, '#16345C'], [1, '#050F20']])}
            {gradient('green', [[0, '#8BE35C'], [1, '#46A822']])}
            {gradient('eye', [[0, '#C4FF9E'], [1, '#6FDC3E']])}
            <linearGradient id={id + 'smile'} gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="76"><stop offset="0" stopColor="#C4FF9E"/><stop offset="1" stopColor="#6FDC3E"/></linearGradient>
          </defs>
          {[5, 106].map(x => <rect key={x} x={x} y="44" width="17" height="40" rx="7.5" fill={fill('green')}/>)}
          {[10, 114].map(x => <rect key={x} x={x} y="53" width="4" height="22" rx="2" fill="#2F7F12" opacity=".55"/>)}
          <path d="M48 12H80C101 12 113 26 113 47V76C113 99 99 113 79 113H49C29 113 15 99 15 76V47C15 26 27 12 48 12Z" fill={fill('head')}/>
          <path d="M86 18.5C94 20 99.5 23.5 103 28.5" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3.5" strokeLinecap="round"/>
          <path d="M50 12V31M78 12V31" stroke="#004FAE" strokeWidth="3"/>
          <path d="M35 40H93C107 40 113 49 112 60L111 74C110 86 102 93 91 93H83C74 93 72 84 64 84C56 84 54 93 45 93H37C26 93 18 86 17 74L16 60C15 49 21 40 35 40Z" fill={fill('visor')} stroke={fill('green')} strokeWidth="6" strokeLinejoin="round"/>
          <path d="M31 49H58" stroke="#fff" strokeOpacity=".28" strokeWidth="4.5" strokeLinecap="round"/>
        </svg>
        <span className="ops-bot-look">
          <svg className="ops-bot-eyes" viewBox={view}>
            {[35, 76].map(x => (
              <g key={x}>
                <rect x={x} y="54" width="17" height="25" rx="8.5" fill={fill('eye')}/>
                <circle cx={x + 11} cy="61.5" r="3.6" fill="#fff"/>
              </g>
            ))}
          </svg>
        </span>
        <svg className="ops-bot-ears" viewBox={view}>
          {[10, 114].map(x => <rect key={x} x={x} y="53" width="4" height="22" rx="2" fill="#F1FFE8"/>)}
        </svg>
        <svg className="ops-bot-smile" viewBox={view}>
          <path d="M34 73C36 58 51 58 53 73M75 73C77 58 92 58 94 73" fill="none" stroke={fill('smile')} strokeWidth="7" strokeLinecap="round"/>
        </svg>
      </span>
    </span>
  );
};

const opsPrefersStill = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// The start of an answer, cut after a whole word, with bold and code marks closed.
const cutAssistantText = (text, length) => {
  if (length >= text.length) return text;
  const space = text.slice(length).search(/\s/);
  let cut = space < 0 ? text : text.slice(0, length + space);
  const line = cut.slice(cut.lastIndexOf('\n') + 1);
  if ((line.match(/\*\*/g) || []).length % 2) cut = cut.endsWith('**') ? cut.slice(0, -2) : `${cut}**`;
  if ((line.match(/`/g) || []).length % 2) cut = cut.endsWith('`') ? cut.slice(0, -1) : `${cut}\``;
  return cut;
};

// Writes a new answer out word by word. Long answers go faster, so none takes over 1.8 seconds.
const OPS_SPEAK_MS_PER_CHAR = 7;
const OPS_SPEAK_MAX_MS = 1800;
const AssistantSpokenText = ({ text, onProgress, onDone, ...link }) => {
  const [length, setLength] = useState(0);
  const callbacks = useRef({});
  callbacks.current = { onProgress, onDone };
  useEffect(() => {
    const startedAt = performance.now();
    const duration = Math.min(OPS_SPEAK_MAX_MS, Math.max(350, text.length * OPS_SPEAK_MS_PER_CHAR));
    const timer = setInterval(() => {
      const progress = (performance.now() - startedAt) / duration;
      if (progress < 1) { setLength(Math.ceil(text.length * progress)); return; }
      clearInterval(timer);
      callbacks.current.onDone?.();
    }, 40);
    return () => clearInterval(timer);
  }, [text]);
  const shown = cutAssistantText(text, length);
  useEffect(() => { callbacks.current.onProgress?.(); }, [shown]);
  return <AssistantText text={shown} {...link}/>;
};

const OPS_STARTERS = [
  { Icon:Package, text:'What is ready to ship?' },
  { Icon:Mail, text:'Email an export to my warehouse' },
  { Icon:AlertTriangle, text:'Which orders need a fix?' },
  { Icon:Paperclip, text:'Turn a customer email into an order', attach:true },
];

const OPS_UPLOAD_MESSAGE = 'Add the orders in this file to Omnifill.';
const OPS_UPLOAD_EXAMPLES = [
  'An export from Kickstarter, Gamefound or Indiegogo',
  'An order report from Etsy, Amazon or eBay',
  'Your own list from Excel or Google Sheets',
];

const opsRuleStarters = (rule, products) => [
  { Icon:MapPin, text:'Send all US orders here' },
  { Icon:MapPin, text:'Everything outside the EU' },
  products[0]?.name && { Icon:Package, text:`Only ${products[0].name}` },
  !rule.main && { Icon:Warehouse, text:'Make this the default warehouse' },
].filter(Boolean);

// With a rule, this is the small chat on that warehouse's export rules page. The memory is the same everywhere.
// With a desk, it is the chat of the warehouse side (assets/partner-dashboard/02-agent.js) or the small one beside
// a file format, on either side (OfFormatChat in 00b-file-format.js).
// The last open chat of a warehouse, so it is still there after looking at another page.
const opsLastThread = { key:'omnifill_wh_chat', get() { try { return Number(sessionStorage.getItem(this.key)) || null; } catch { return null; } }, set(id) { try { if (id) sessionStorage.setItem(this.key, id); else sessionStorage.removeItem(this.key); } catch {} } };

const OpsAgentScreen = ({ rule = null, desk = null, onClose, onNavigate, onDataChanged, orders = [], products = [], rules = [], onUpdateOrder, dateFormat, dashboardContext }) => {
  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const small = !!(rule || desk?.small);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [railOpen, setRailOpen] = useState(false);

  // Sources sends people here to upload an order file, with the message already written.
  const [uploadMode, setUploadMode] = useState(() => !small && takeOpenTarget('ops-agent')?.upload === true);
  const [input, setInput] = useState(uploadMode ? OPS_UPLOAD_MESSAGE : '');
  const [attachedImages, setAttachedImages] = useState([]);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [usage, setUsage] = useState(null);
  const [chatSettings, setChatSettings] = useState(null);
  const [reviewState, setReviewState] = useState({});
  const [openOrderId, setOpenOrderId] = useState(null);
  // What the bot next to the newest answer is doing once it stops thinking: speaking, happy, sorry or idle.
  const [mood, setMood] = useState('idle');
  const [slow, setSlow] = useState(false);
  // The chat whose cross was pressed once. The second press deletes it.
  const [deleting, setDeleting] = useState(null);

  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);
  // Changes whenever another conversation is shown, so a late answer never lands in the wrong one.
  const viewRef = useRef(0);
  // The words of a suggestion that needs a file. They are filled in once the file is there.
  const fileMessageRef = useRef('');
  const atBottomRef = useRef(true);

  const entities = useMemo(() => desk?.entities || buildAssistantEntities({ orders, products, rules }), [desk?.entities, orders, products, rules]);
  const openOrder = openOrderId ? orders.find(order => order.id === openOrderId) : null;
  const openOrderRef = useRef(null);
  useEffect(() => { openOrderRef.current?.scrollIntoView({ block:'start', behavior:'smooth' }); }, [openOrderId]);
  const usagePct = usage?.budgetMicros > 0
    ? Math.min(100, Math.round((Number(usage.usedMicros || 0) / Number(usage.budgetMicros)) * 100))
    : 0;
  const hasAttachments = attachedImages.length > 0 || attachedFiles.length > 0;
  const isEmpty = messages.length === 0 && !messagesLoading && !loading;

  const loadThreads = useCallback(async () => {
    try {
      const { ok, data } = await api('GET', `/api/assistant/threads${desk ? `?${new URLSearchParams(desk.params)}` : small ? `?ruleId=${rule.id}` : ''}`);
      if (ok && Array.isArray(data?.threads)) setThreads(data.threads);
    } finally {
      setThreadsLoading(false);
    }
  }, []);

  const refreshAssistantUsage = useCallback(() => (
    api('GET', '/api/assistant/usage')
      .then(({ ok, data }) => {
        if (ok && data?.usage) setUsage(data.usage);
      })
      .catch(() => {})
  ), []);

  // The small chat goes on where it stopped for this warehouse. Beside the import format it starts new,
  // because the form does not keep what an old chat talks about.
  useEffect(() => { if (rule && threads[0] && !viewRef.current && !messages.length) openThread(threads[0].id); }, [threads.length]);

  useEffect(() => {
    loadThreads();
    refreshAssistantUsage();
    // If this fails, the chat looks the way it does by default.
    api('GET', '/api/assistant/settings')
      .then(({ ok, data }) => setChatSettings(ok && data?.settings ? data.settings : { suggestions:true, steps:true }))
      .catch(() => setChatSettings({ suggestions:true, steps:true }));
  }, [loadThreads, refreshAssistantUsage]);

  const remembers = !!desk && !small;
  useEffect(() => { if (remembers && opsLastThread.get()) openThread(opsLastThread.get()); }, []);
  useEffect(() => { if (remembers && activeThreadId) opsLastThread.set(activeThreadId); }, [activeThreadId]);
  useEffect(() => { desk?.onBusy?.(loading); }, [loading]);

  // The field moves to the bottom with the first message. Keep the cursor in it.
  useEffect(() => { if (!isEmpty && loading && window.matchMedia('(hover: hover)').matches) inputRef.current?.focus(); }, [isEmpty]);

  // Escape closes what covers the page on a phone.
  useEffect(() => {
    if (!railOpen && !(small && onClose)) return undefined;
    const key = event => { if (event.key === 'Escape' && !document.querySelector('.of-popup')) { setRailOpen(false); if (small) onClose(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [railOpen, onClose]);

  useEffect(() => {
    if (streamRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight;
  }, [messages.length, loading, activeThreadId]);

  // Follows the answer down while it is written, unless the reader has scrolled up.
  const followAnswer = useCallback(() => {
    if (streamRef.current && atBottomRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight;
  }, []);
  useEffect(() => { if (mood !== 'speaking') followAnswer(); }, [mood, followAnswer]);

  useEffect(() => {
    if (mood !== 'happy' && mood !== 'sorry') return undefined;
    const timer = setTimeout(() => setMood('idle'), mood === 'happy' ? 2200 : 4000);
    return () => clearTimeout(timer);
  }, [mood]);

  useEffect(() => {
    setSlow(false);
    if (!loading) return undefined;
    const timer = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${Math.min(field.scrollHeight, 200)}px`;
  }, [input, isEmpty]);

  const openThread = async threadId => {
    if (!threadId) return;
    const view = ++viewRef.current;
    setRailOpen(false);
    setActiveThreadId(threadId);
    setMessages([]);
    setMessagesLoading(true);
    setLoading(false);
    setMood('idle');
    setError('');
    try {
      const { ok, data } = await api('GET', `/api/assistant/threads/${threadId}`);
      if (view !== viewRef.current) return;
      if (ok && Array.isArray(data?.messages)) setMessages(data.messages.map(m => normalizeAssistantMessage(m, m.role)));
      else {
        setActiveThreadId(null);
        if (remembers) opsLastThread.set(null);
        setError('This chat could not be opened. Try again.');
      }
    } finally {
      if (view === viewRef.current) setMessagesLoading(false);
    }
  };

  const startNewChat = () => {
    viewRef.current += 1;
    if (remembers) opsLastThread.set(null);
    setRailOpen(false);
    setActiveThreadId(null);
    setMessages([]);
    setMessagesLoading(false);
    setLoading(false);
    setMood('idle');
    setError('');
    setInput('');
    setUploadMode(false);
    setAttachedImages([]);
    setAttachedFiles([]);
    inputRef.current?.focus();
  };

  const deleteThread = async threadId => {
    if (deleting !== threadId) { setDeleting(threadId); return; }
    setDeleting(null);
    const { ok } = await api('DELETE', `/api/assistant/threads/${threadId}`);
    if (!ok) { setError('This chat could not be deleted. Try again.'); return; }
    setThreads(prev => prev.filter(t => t.id !== threadId));
    if (activeThreadId === threadId) startNewChat();
  };

  const addFiles = async fileList => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    setError('');
    const images = [];
    const texts = [];
    const problems = [];
    for (const file of incoming) {
      try {
        if (String(file.type || '').startsWith('image/')) {
          if (attachedImages.length + images.length >= ASSISTANT_MAX_ATTACHED_IMAGES) throw new Error(`You can attach up to ${ASSISTANT_MAX_ATTACHED_IMAGES} images per message.`);
          images.push(await compressAssistantImageFile(file));
        } else if (ASSISTANT_TEXT_FILE_RE.test(file.name || '')) {
          if (attachedFiles.length + texts.length >= ASSISTANT_MAX_ATTACHED_FILES) throw new Error(`You can attach up to ${ASSISTANT_MAX_ATTACHED_FILES} files per message.`);
          if (/\.xlsx$/i.test(file.name)) {
            const sheets = await readAssistantExcelFile(file);
            const room = ASSISTANT_MAX_ATTACHED_FILES - attachedFiles.length - texts.length;
            texts.push(...sheets.slice(0, room));
            if (sheets.length > room) problems.push(`${file.name} has ${sheets.length} sheets. Only ${sheets.slice(0, room).map(sheet => sheet.name).join(', ')} attached.`);
            continue;
          }
          const next = await readAssistantTextFile(file);
          texts.push(next);
          if (next.truncated) problems.push(`${file.name} is long, so only the first part is read.`);
        } else {
          throw new Error(assistantFileProblem(file));
        }
      } catch (err) {
        problems.push(err?.message || 'Could not attach that file.');
      }
    }
    if (images.length) setAttachedImages(prev => [...prev, ...images].slice(0, ASSISTANT_MAX_ATTACHED_IMAGES));
    if (texts.length) setAttachedFiles(prev => [...prev, ...texts].slice(0, ASSISTANT_MAX_ATTACHED_FILES));
    if (problems.length) setError(problems[0]);
    if ((images.length || texts.length) && fileMessageRef.current) setInput(fileMessageRef.current);
    fileMessageRef.current = '';
    inputRef.current?.focus();
  };

  const handlePaste = event => {
    const files = Array.from(event.clipboardData?.items || [])
      .filter(item => item.kind === 'file' && String(item.type || '').startsWith('image/'))
      .map(item => item.getAsFile())
      .filter(Boolean);
    if (!files.length) return;
    event.preventDefault();
    addFiles(files);
  };

  const handleDrop = event => {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer?.files?.length) addFiles(event.dataTransfer.files);
  };

  const openSettingsPage = page => {
    if (desk?.onSettings) { desk.onSettings(); return; }
    try { sessionStorage.setItem('omnifill_settings_page', page); } catch {}
    onNavigate?.('settings');
  };

  const runAction = useCallback(action => {
    const normalized = normalizeAssistantActionClient(action);
    if (!normalized) return;
    if (normalized.type === 'docs' && normalized.url) {
      window.open(normalized.url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!ASSISTANT_ALLOWED_SCREENS_CLIENT.has(normalized.screen)) return;
    try {
      if (normalized.focus) {
        sessionStorage.setItem(ASSISTANT_ONBOARDING_FOCUS_KEY, JSON.stringify({
          screen: normalized.screen,
          focus: normalized.focus,
          createdAt: Date.now(),
        }));
      }
      if (normalized.focus === 'connect-gmail') sessionStorage.setItem('omnifill_settings_page', 'integrations');
    } catch {}
    onNavigate?.(normalized.screen);
  }, [onNavigate]);

  // Orders open in the chat; products and rules open on their own screen.
  const openEntity = useCallback(entity => {
    if (desk?.onEntity) { desk.onEntity(entity); return; }
    if (entity.type === 'order') { setOpenOrderId(entity.id); return; }
    if (entity.type === 'rule') { onNavigate?.('warehouses', `warehouse=${entity.id}`); return; }
    const screen = { orders:'orders', product:'products' }[entity.type];
    if (!screen) return;
    setOpenTarget(screen, { id:entity.id, search:entity.search });
    onNavigate?.(screen);
  }, [onNavigate, desk]);

  const handleReviewRequest = async (requestId, decision) => {
    if (reviewState[requestId]?.state === 'loading') return;
    setReviewState(prev => ({ ...prev, [requestId]: { state: 'loading' } }));
    try {
      const { ok, data } = await api('POST', `${desk?.params.workspace === 'warehouse' ? '/api/partner/agent' : '/api/agent-interface'}/requests/${requestId}/review`, { decision });
      if (!ok) throw new Error(data?.error || 'Could not update request.');
      if (data?.request) {
        setMessages(prev => prev.map(message => (
          message.pendingRequests?.some(item => item.id === requestId)
            ? { ...message, pendingRequests:message.pendingRequests.map(item => (item.id === requestId ? data.request : item)) }
            : message
        )));
      }
      setReviewState(prev => ({ ...prev, [requestId]: null }));
      window.dispatchEvent(new Event('omnifill:approvals'));
      if (remembers) loadThreads();
      if (decision === 'approve') {
        setMood(data?.request?.executionStatus === 'failed' ? 'sorry' : 'happy');
        onDataChanged?.();
      }
    } catch (err) {
      // Some of the orders may have been added before it stopped.
      if (decision === 'approve') onDataChanged?.();
      setMood('sorry');
      setReviewState(prev => ({ ...prev, [requestId]: { state: 'failed', message: err?.message || 'Could not review action.' } }));
    }
  };

  // again: the message that got no answer, sent once more in its own place.
  const submitMessage = async (overrideText = '', overrideFiles = [], again = null) => {
    const text = String(again ? again.text : overrideText || input || '').trim();
    const images = again ? again.images : overrideText ? [] : attachedImages;
    const files = again ? again.files : overrideText ? overrideFiles : attachedFiles;
    if ((!text && !images.length && !files.length) || loading) return;
    if (uploadMode && !hasAttachments && text === OPS_UPLOAD_MESSAGE) { fileInputRef.current?.click(); return; }
    setUploadMode(false);
    const view = viewRef.current;
    setMessages(prev => [...(again ? prev.slice(0, -2) : prev), { role:'user', text, images, files, hasImages:images.length > 0 }]);
    if (!overrideText && !again) {
      setInput('');
      setAttachedImages([]);
      setAttachedFiles([]);
    }
    setError('');
    setMood('idle');
    atBottomRef.current = true;
    setLoading(true);
    try {
      const { ok, data } = await api('POST', '/api/assistant/chat', {
        threadId: activeThreadId,
        message: text,
        images,
        files: files.map(({ name, text:content }) => ({ name, text:content })),
        currentScreen: small ? 'warehouses' : 'ops-agent',
        ruleId: rule?.id,
        ...(again ? { retry:true } : {}),
        dashboardContext,
        ...desk?.params,
        ...desk?.body?.(),
      });
      if (!ok) throw Object.assign(new Error(data?.error || 'Ops Agent could not answer right now.'), { retry:!data?.error || data.retry, thread:data?.thread });
      if (data?.thread?.id) setThreads(prev => [data.thread, ...prev.filter(t => t.id !== data.thread.id)]);
      if (Array.isArray(data?.executedActions) && data.executedActions.length) onDataChanged?.();
      refreshAssistantUsage();
      if (view !== viewRef.current) return;
      desk?.onAnswer?.(data);
      if (data?.thread?.id) setActiveThreadId(data.thread.id);
      const answer = normalizeAssistantMessage(data, 'assistant');
      const changed = Array.isArray(data?.executedActions) && data.executedActions.length > 0;
      setMessages(prev => [...prev, { ...answer, moodAfter:changed ? 'happy' : 'idle' }]);
      setMood(answer.text && !opsPrefersStill() ? 'speaking' : changed ? 'happy' : 'idle');
    } catch (err) {
      if (err.thread) setThreads(prev => [err.thread, ...prev.filter(t => t.id !== err.thread.id)]);
      if (view !== viewRef.current) return;
      if (err.thread) setActiveThreadId(err.thread.id);
      const instead = desk?.onFailed?.(files);
      setMood('sorry');
      setMessages(prev => [...prev, normalizeAssistantMessage({
        text: instead || (err instanceof TypeError ? 'No connection. Try again.' : err?.message) || 'Ops Agent could not answer right now.',
        retry: err instanceof TypeError || err.retry,
        formatDraft: !!instead,
      })]);
    } finally {
      if (view === viewRef.current) setLoading(false);
    }
  };

  // A file that is sent as soon as it is chosen, with the message already written.
  const sendFile = async (file, message) => {
    if (loading) return;
    setError('');
    try {
      const problem = assistantFileProblem(file);
      if (problem) throw new Error(problem);
      const [first] = /\.xlsx$/i.test(file.name) ? await readAssistantExcelFile(file) : [await readAssistantTextFile(file)];
      await submitMessage(message, [first]);
    } catch (err) {
      setError(err?.message || 'This file could not be read. Try again.');
      desk?.onFileProblem?.(err?.message || 'This file could not be read. Try again.');
    }
  };
  const sendFileRef = useRef(null);
  sendFileRef.current = sendFile;
  useEffect(() => { if (desk?.sent) sendFileRef.current(desk.sent.file, desk.sent.message); }, [desk?.sent]);

  const handleKeyDown = event => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent?.isComposing) return;
    event.preventDefault();
    submitMessage();
  };

  const composer = (
    <div className="ops-composer">
      {error && <div className="ops-composer-error" role="alert">{error}</div>}
      <div className="ops-composer-box">
        {hasAttachments && (
          <div className="ops-attachments">
            {attachedImages.map((img, i) => (
              <div key={`image-${i}`} className="ops-attachment is-image">
                <img src={img.dataUrl} alt={img.name || 'Attached image'}/>
                <button type="button" aria-label={`Remove ${img.name || 'image'}`} onClick={() => setAttachedImages(prev => prev.filter((_, idx) => idx !== i))}><X size={12} strokeWidth={2.5}/></button>
              </div>
            ))}
            {attachedFiles.map((file, i) => (
              <div key={`file-${i}`} className="ops-attachment">
                <FileText size={15} strokeWidth={2}/><span>{file.name}</span>
                <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachedFiles(prev => prev.filter((_, idx) => idx !== i))}><X size={12} strokeWidth={2.5}/></button>
              </div>
            ))}
          </div>
        )}
        <div className="ops-composer-row">
          <input
            ref={fileInputRef}
            type="file"
            accept={ASSISTANT_ATTACH_ACCEPT}
            multiple
            hidden
            onChange={event => {
              const picked = Array.from(event.target.files || []);
              event.target.value = '';
              addFiles(picked);
            }}
          />
          <button type="button" className="ops-icon-btn" onClick={() => { fileMessageRef.current = ''; fileInputRef.current?.click(); }} title="Attach files" aria-label="Attach files">
            <Paperclip size={18} strokeWidth={2}/>
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={event => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={desk?.placeholder || (small ? 'Which orders go here?' : 'Message Ops Agent')}
            aria-label="Message Ops Agent"
            rows={1}
            maxLength={1600}
          />
          <button type="button" className="ops-icon-btn ops-send-btn" onClick={() => submitMessage()} disabled={(!input.trim() && !hasAttachments) || loading} title="Send" aria-label="Send">
            <Send size={16} strokeWidth={2.2}/>
          </button>
        </div>
      </div>
      {usagePct >= 70 && <div className="ops-composer-note" role="status">{usagePct}% of this week's Ops Agent budget is used.</div>}
    </div>
  );

  const sent = loading ? messages[messages.length - 1] : null;
  const readingFile = sent?.files?.length === 1 ? sent.files[0].name : sent?.files?.length ? 'your files' : sent?.images?.length ? 'your image' : '';

  const renderMessage = (message, index) => {
    const isUser = message.role === 'user';
    const actions = message.actions || [];
    const link = { entities, actions, onEntity:openEntity, onAction:runAction };
    const isLast = index === messages.length - 1;
    // The card below already says what waits and how it ended.
    const steps = message.pendingRequests?.length ? message.toolCalls.filter(call => call.status !== 'pending_approval') : message.toolCalls || [];
    // The rest of a new answer (cards, buttons, suggestions) appears once its text is written out.
    const speaking = isLast && !isUser && mood === 'speaking';
    const isNew = !isUser && message.moodAfter !== undefined;
    return (
      <div key={message.id || `new-${index}`} className={`ops-msg ${isUser ? 'is-user' : 'is-assistant'}${isNew ? ' is-new' : ''}`}>
        {!isUser && <div className="ops-msg-avatar">{isLast ? <OpsBot size={small ? 24 : 40} mood={mood === 'idle' && input.trim() ? 'listening' : mood}/> : <PilotLogo size={small ? 24 : 40}/>}</div>}
        <div className="ops-msg-body">
          {message.images?.length > 0 && (
            <div className="ops-msg-images">{message.images.map((img, i) => <img key={i} src={img.dataUrl} alt={img.name || 'Attached image'}/>)}</div>
          )}
          {isUser && !message.images?.length && message.hasImages && <div className="ops-msg-file"><Paperclip size={13}/>Image attached</div>}
          {message.files?.map((file, i) => <div key={i} className="ops-msg-file"><FileText size={13}/><span title={file.name}>{file.name}</span></div>)}
          {!isUser && chatSettings?.steps && steps.length > 0 && (
            <div className="ops-steps">
              {steps.map((call, i) => {
                const screen = assistantToolScreen(call.name);
                const Icon = call.status === 'error' ? XCircle : call.status === 'pending_approval' ? Clock3 : Check;
                return (
                  <button
                    key={i}
                    type="button"
                    className={`ops-step ${call.status === 'error' ? 'is-error' : call.status === 'pending_approval' ? 'is-pending' : ''}`.trim()}
                    disabled={!screen}
                    onClick={() => (screen === 'settings' ? openSettingsPage('assistant') : onNavigate?.(screen))}
                  >
                    <Icon size={13} strokeWidth={2.4}/>{(call.status !== 'error' && desk?.stepLabels?.[call.name]) || formatAssistantToolLabel(call.name)}
                  </button>
                );
              })}
            </div>
          )}
          {message.text && (
            <div className="ops-msg-text">
              {speaking
                ? <AssistantSpokenText text={message.text} onProgress={followAnswer} onDone={() => setMood(message.moodAfter || 'idle')} {...link}/>
                : <AssistantText text={message.text} {...link}/>}
            </div>
          )}
          {!isUser && !speaking && message.pendingRequests.map(req => (
            <OpsApprovalCard key={req.id} req={req} review={reviewState[req.id]} onReview={handleReviewRequest} products={products} rules={rules} link={{ ...link, actions:[] }}/>
          ))}
          {!isUser && !speaking && actions.length > 0 && (
            <div className="ops-msg-actions">
              {actions.map(action => (
                <OfButton key={assistantActionKey(action)} Icon={action.type === 'docs' ? ExternalLink : ArrowRight} onClick={() => runAction(action)}>{action.label}</OfButton>
              ))}
            </div>
          )}
          {!isUser && !speaking && message.drafted && onClose && <span className="ops-to-form"><OfButton primary onClick={onClose}>Check the columns</OfButton></span>}
          {!isUser && isLast && !loading && message.retry && messages[index - 1]?.role === 'user' && (
            <OfButton Icon={RefreshCw} onClick={() => submitMessage('', [], messages[index - 1])}>Try again</OfButton>
          )}
          {!isUser && isLast && !loading && !speaking && chatSettings?.suggestions && message.suggestions.length > 0 && (
            <div className="ops-suggestions" role="group" aria-label="Suggested questions">
              <span aria-hidden="true">You can ask</span>
              {message.suggestions.map(suggestion => <button key={suggestion} type="button" onClick={() => submitMessage(suggestion)}>{suggestion}</button>)}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`ops-agent-page ${small ? 'is-small' : ''} ${dragOver ? 'is-dragover' : ''}`.trim()}
      onDragOver={event => { event.preventDefault(); setDragOver(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false); }}
      onDrop={handleDrop}
    >
      {!small && <>{railOpen && <button type="button" className="ops-rail-scrim" aria-label="Close conversations" onClick={() => setRailOpen(false)}/>}
      <aside className={`ops-agent-rail ${railOpen ? 'is-mobile-open' : ''}`.trim()} aria-label="Ops Agent conversations">
        <button type="button" className="ops-new-chat-btn" onClick={startNewChat}><Plus size={16} strokeWidth={2.2}/>New chat</button>
        <div className="ops-rail-body">
          {threadsLoading ? (
            <div style={{ padding:'8px', display:'grid', gap:8 }}>
              <SkeletonPill width="100%" height={28} style={{ borderRadius:6 }}/>
              <SkeletonPill width="86%" height={28} style={{ borderRadius:6 }}/>
            </div>
          ) : threads.length === 0 ? (
            <div className="ops-rail-empty">Past conversations will appear here.</div>
          ) : threads.map(thread => (
            <div key={thread.id} className={`ops-thread-item ${activeThreadId === thread.id ? 'is-active' : ''}`.trim()}>
              <button type="button" className="ops-thread-btn" onClick={() => openThread(thread.id)} title={thread.title}><span>{thread.title}</span>{thread.waiting && <small>Waiting for you</small>}</button>
              <button type="button" className={`ops-thread-del${deleting === thread.id ? ' is-sure' : ''}`} onClick={() => deleteThread(thread.id)} onBlur={() => setDeleting(null)} title="Delete chat" aria-label={`${deleting === thread.id ? 'Yes, delete' : 'Delete'} ${thread.title}`}>{deleting === thread.id ? 'Delete' : <X size={13} strokeWidth={2.2}/>}</button>
            </div>
          ))}
        </div>
        <button type="button" className="ops-rail-settings-link" onClick={() => openSettingsPage('assistant')}><Settings size={14} strokeWidth={2}/>Memory and settings</button>
      </aside></>}

      <section className={`ops-agent-main ${isEmpty ? 'is-empty' : ''}`.trim()} aria-label="Ops Agent chat">
        {small && (
          <div className="ops-small-bar">
            {!isEmpty && <PilotLogo size={26}/>}<b>Ops Agent</b>
            {!isEmpty ? <OfLink onClick={startNewChat}>New chat</OfLink> : desk && threads[0] && <OfLink onClick={() => openThread(threads[0].id)}>Last chat</OfLink>}
            {onClose && <button type="button" className="of-icon ops-small-close" aria-label="Close chat" onClick={onClose}><X size={18} strokeWidth={1.8}/></button>}
          </div>
        )}
        {!small && <div className="ops-mobile-bar">
          <OfButton Icon={MessageSquare} onClick={() => setRailOpen(true)}>Chats</OfButton>
          <OfButton Icon={Plus} onClick={startNewChat}>New chat</OfButton>
        </div>}
        {isEmpty ? (
          <div className="ops-welcome">
            {small
              ? <div className="ops-small-intro"><OpsBot size={52} mood={input.trim() ? 'listening' : 'idle'}/>{desk ? desk.intro : <><b>Just tell me the rules</b>I set them for {rule.name}. I also remember what you told me in the main chat.</>}</div>
              : <h1><OpsBot size={56} mood={input.trim() ? 'listening' : 'idle'}/><span>{uploadMode ? 'Upload your order file' : 'What needs doing?'}</span></h1>}
            {uploadMode && (
              <div className="ops-upload">
                <p>Ops Agent works out the columns and shows you the orders before adding them.</p>
                <OfButton primary={!attachedFiles.length} Icon={Upload} onClick={() => fileInputRef.current?.click()}>{attachedFiles.length ? 'Add another file' : 'Choose file'}</OfButton>
              </div>
            )}
            {composer}
            {uploadMode ? (
              <div className="ops-upload-examples">
                <h2>Files that work</h2>
                <ul>{OPS_UPLOAD_EXAMPLES.map(example => <li key={example}>{example}</li>)}</ul>
              </div>
            ) : <div className="ops-starters">
              {(desk?.starters || (small ? opsRuleStarters(rule, products) : OPS_STARTERS)).map(({ Icon, text, attach, onClick }) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => {
                    if (onClick) { onClick(); return; }
                    if (!attach) { submitMessage(text); return; }
                    if (desk) fileMessageRef.current = text; else setInput(`${text}: `);
                    fileInputRef.current?.click();
                  }}
                >
                  <Icon size={16} strokeWidth={2}/><span>{text}</span>
                </button>
              ))}
            </div>}
          </div>
        ) : (
          <>
            <div
              ref={streamRef}
              className="ops-agent-stream"
              onScroll={event => {
                const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
                atBottomRef.current = scrollHeight - scrollTop - clientHeight < 60;
              }}
            >
              <div className="ops-agent-stream-inner">
                {messagesLoading ? (
                  <>
                    <SkeletonPill width="60%" height={40} style={{ borderRadius:8 }}/>
                    <SkeletonPill width="80%" height={70} style={{ borderRadius:8 }}/>
                  </>
                ) : messages.map(renderMessage)}
                {openOrder && (
                  <section className="of-page ops-open-order" ref={openOrderRef}>
                    <div className="of-section-head">
                      <h2>{ofOrderName(openOrder)} <span className="of-muted">{openOrder.id}</span></h2>
                      <OfLink onClick={() => setOpenOrderId(null)}>Close</OfLink>
                    </div>
                    <OrderDetails key={openOrder.id} order={openOrder} products={products} dateFormat={dateFormat} onUpdate={onUpdateOrder} onChanged={onDataChanged} onNavigate={onNavigate}/>
                  </section>
                )}
                {loading && (
                  <div className="ops-msg is-assistant is-waiting" role="status">
                    <div className="ops-msg-avatar"><OpsBot size={small ? 24 : 40} mood={readingFile ? 'reading' : 'thinking'}/></div>
                    <div className="ops-thinking">{slow ? 'Still working on it' : readingFile ? `Reading ${readingFile}` : 'Thinking'}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="ops-composer-dock">{composer}</div>
          </>
        )}
      </section>

    </div>
  );
};

// Kept as a no-op alias for backwards compatibility