// The second group are old names that saved chats still use.
const ASSISTANT_SCREEN_LABELS = {
  home: 'Home',
  'ops-agent': 'Ops Agent',
  orders: 'Orders',
  warehouses: 'Warehouses',
  products: 'Products',
  sources: 'Sources',
  analytics: 'Analytics',
  help: 'Help',
  settings: 'Settings',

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
  omnifill_get_order: 'Inspected order',
  omnifill_update_order: 'Order update',
  omnifill_import_orders: 'Order import',
  omnifill_import_order_file: 'Order file import',
  omnifill_read_attached_rows: 'Read the file',
  omnifill_ignore_order: 'Ignore order',
  omnifill_validate_addresses: 'Address validation',
  omnifill_map_order_item: 'Map product item',
  omnifill_bulk_order_action: 'Bulk order action',
  omnifill_list_products: 'Checked products',
  omnifill_create_product: 'Create product',
  omnifill_update_product: 'Update product',
  omnifill_delete_product: 'Delete product',
  omnifill_list_export_rules: 'Checked export rules',
  omnifill_create_export_rule: 'Create export rule',
  omnifill_update_export_rule: 'Update export rule',
  omnifill_delete_export_rule: 'Delete export rule',
  omnifill_preview_export: 'Previewed export',
  omnifill_email_export: 'Email export',
  omnifill_schedule_email_export: 'Schedule email export',
  omnifill_set_auto_send: 'Change auto-send',
  omnifill_define_bundle: 'Define bundle',
  omnifill_apply_suggested_address: 'Apply suggested address',
  omnifill_revert_order: 'Revert order edits',
  omnifill_generate_export_csv: 'Generate CSV export',
  omnifill_send_to_fulfillment: 'Send to fulfillment',
  omnifill_list_fulfillment_logs: 'Checked fulfillment logs',
  omnifill_get_sources_status: 'Checked sources',
  omnifill_sync_source: 'Sync source',
  omnifill_resend_confirmation_email: 'Resend confirmation email',
  omnifill_list_support_tickets: 'Checked support tickets',
  omnifill_create_support_ticket: 'Create support ticket',
  omnifill_reply_support_ticket: 'Reply to ticket',
  omnifill_update_settings: 'Update settings',
  omnifill_list_api_routes: 'Checked API routes',
  omnifill_api_request: 'API action',
  omnifill_save_business_memory: 'Saved business memory',
  omnifill_delete_business_memory: 'Removed business memory',
};

const formatAssistantToolLabel = name => {
  const key = String(name || '').trim();
  if (ASSISTANT_TOOL_LABELS[key]) return ASSISTANT_TOOL_LABELS[key];
  return key.replace(/^omnifill_/, '').replace(/_/g, ' ') || 'Tool call';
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

const normalizeAssistantMessage = (message, fallbackRole = 'assistant') => ({
  id: message?.id || null,
  role: message?.role === 'user' ? 'user' : fallbackRole,
  text: String(message?.text || message?.reply || '').trim(),
  hasImages: !!message?.hasImages,
  actions: Array.isArray(message?.actions) ? message.actions.map(normalizeAssistantActionClient).filter(Boolean) : [],
  suggestions: Array.isArray(message?.suggestions) ? message.suggestions.map(item => String(item || '').trim()).filter(Boolean).slice(0, 4) : [],
  toolCalls: Array.isArray(message?.toolCalls) ? message.toolCalls.slice(0, 16) : [],
  pendingRequests: Array.isArray(message?.pendingRequests) ? message.pendingRequests.slice(0, 8) : [],
  files: Array.isArray(message?.files) ? message.files : [],
  images: Array.isArray(message?.images) ? message.images.slice(0, ASSISTANT_MAX_ATTACHED_IMAGES) : [],
});

// Which screen a finished step belongs to, so the step itself is a shortcut.
const ASSISTANT_TOOL_SCREENS = [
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
  if (rule) rows.push(['Export rule', rule.name]);
  if (product) rows.push(['Product', product.name]);
  if (Array.isArray(body.orderIds)) {
    // Long lists are cut in the stored preview, so 50 means "at least 50".
    const count = body.orderIds.length >= 50 ? '50 or more' : String(body.orderIds.length);
    const shown = body.orderIds.slice(0, 8);
    rows.push(['Orders', `${count}: ${shown.join(', ')}${body.orderIds.length > shown.length ? ' and more' : ''}`]);
  }
  const { recipients:_r, orderIds:_o, ruleId:_u, markRouted, includeFulfilled, ...rest } = body;

  // Product and rule updates send the whole record, so show only what differs.
  const current = req.payload?.method === 'PATCH' ? product || (rule && path === `/api/export-rules/${rule.id}` ? rule : null) : null;
  const pushFields = (fields, before, prefix = '') => Object.entries(fields).forEach(([key, value]) => {
    const same = before && (JSON.stringify(before[key]) === JSON.stringify(value) || (before[key] == null && (value == null || value === '')));
    if (same) return;
    if (key === 'criteria' && value && typeof value === 'object') return pushFields(value, before?.criteria);
    rows.push([approvalFieldLabel(prefix + key), before && before[key] !== undefined ? `${approvalSummary(before[key])} → ${approvalSummary(value)}` : approvalSummary(value)]);
  });
  pushFields(rest, current);
  if (markRouted !== undefined) rows.push(['Afterwards', markRouted === false ? 'Orders keep their status' : 'Orders are marked routed']);
  if (includeFulfilled) rows.push(['Includes', 'Orders already fulfilled']);
  return rows.map(([label, value]) => [label, value.length > 400 ? `${value.slice(0, 397)}...` : value]);
};

const OpsApprovalCard = ({ req, review, onReview, products, rules, link }) => {
  const busy = review?.state === 'loading';
  const failed = review?.state === 'failed' || req.executionStatus === 'failed';
  const isEmail = req.toolName === 'omnifill_email_export';
  const rows = useMemo(() => describeApprovalRequest(req, { products, rules }), [req.id, req.payload, req.status === 'pending' && products, req.status === 'pending' && rules]);
  const recipients = req.payload?.body?.recipients;
  const skipped = req.sent?.skippedOrderIds?.length || 0;
  const doneText = isEmail && req.sent
    ? `Sent ${req.sent.orderCount} order${req.sent.orderCount === 1 ? '' : 's'} to ${approvalSummary(recipients)}.${skipped ? ` ${skipped} left out because they no longer matched the rule.` : ''}`
    : req.imported
      ? `Added ${ofPlural(req.imported.inserted, 'order')}.${req.imported.total > req.imported.inserted ? ` ${(req.imported.total - req.imported.inserted).toLocaleString('en-US')} were already in Omnifill.` : ''}`
      : 'Done.';

  return (
    <div className="ops-approval">
      <div className="ops-approval-title">{isEmail ? <Mail size={15} strokeWidth={2}/> : <ShieldCheck size={15} strokeWidth={2}/>}{formatAssistantToolLabel(req.toolName || req.actionLabel)}</div>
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
        <div className="ops-approval-status is-failed"><XCircle size={15}/><span>{String(review?.message || req.error || 'This action failed.').replace(/^Omnifill returned HTTP \d+: /, '')} {req.imported ? `${req.imported.inserted.toLocaleString('en-US')} of ${ofPlural(req.imported.total, 'order')} were added.` : 'Ask the agent to try again.'}</span></div>
      ) : req.status === 'approved' ? (
        <div className="ops-approval-status is-approved"><CheckCircle2 size={15}/><span>{doneText}</span></div>
      ) : req.status !== 'pending' ? (
        <div className="ops-approval-status"><XCircle size={15}/><span>{req.status === 'cancelled' ? 'Cancelled.' : 'Rejected. Nothing was changed.'}</span></div>
      ) : (
        <div className="ops-approval-actions">
          <button type="button" className="ops-btn is-primary" disabled={busy} onClick={() => onReview(req.id, 'approve')}>
            {busy ? 'Working...' : isEmail ? 'Approve and send' : 'Approve and run'}
          </button>
          <button type="button" className="ops-btn" disabled={busy} onClick={() => onReview(req.id, 'reject')}>Reject</button>
        </div>
      )}
      {req.file && (
        <a className="ops-btn ops-download" href={`/api/agent-interface/requests/${req.id}/file`} download={req.file.name}>
          <Download size={14} strokeWidth={2}/>Download CSV
        </a>
      )}
    </div>
  );
};

const OPS_STARTERS = [
  { Icon:Package, text:'What is ready to ship?' },
  { Icon:Mail, text:'Email an export to my warehouse' },
  { Icon:AlertTriangle, text:'Which orders need attention?' },
  { Icon:Paperclip, text:'Turn a customer email into an order', attach:true },
];

const OPS_UPLOAD_MESSAGE = 'Add the orders in this file to Omnifill.';
const OPS_UPLOAD_EXAMPLES = [
  'An export from Kickstarter, Gamefound or Indiegogo',
  'An order report from Etsy, Amazon or eBay',
  'Your own list from Excel or Google Sheets',
];

const OpsAgentScreen = ({ onNavigate, onDataChanged, orders = [], products = [], rules = [], onUpdateOrder, dateFormat, dashboardContext }) => {
  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [railOpen, setRailOpen] = useState(false);

  // Sources sends people here to upload an order file, with the message already written.
  const [uploadMode, setUploadMode] = useState(() => takeOpenTarget('ops-agent')?.upload === true);
  const [input, setInput] = useState(uploadMode ? OPS_UPLOAD_MESSAGE : '');
  const [attachedImages, setAttachedImages] = useState([]);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [usage, setUsage] = useState(null);
  const [reviewState, setReviewState] = useState({});
  const [openOrderId, setOpenOrderId] = useState(null);

  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);
  // Changes whenever another conversation is shown, so a late answer never lands in the wrong one.
  const viewRef = useRef(0);

  const entities = useMemo(() => buildAssistantEntities({ orders, products, rules }), [orders, products, rules]);
  const openOrder = openOrderId ? orders.find(order => order.id === openOrderId) : null;
  const openOrderRef = useRef(null);
  useEffect(() => { openOrderRef.current?.scrollIntoView({ block:'start', behavior:'smooth' }); }, [openOrderId]);
  const usagePct = usage?.budgetMicros > 0
    ? Math.min(100, Math.round((Number(usage.usedMicros || 0) / Number(usage.budgetMicros)) * 100))
    : 0;
  const hasAttachments = attachedImages.length > 0 || attachedFiles.length > 0;
  const isEmpty = messages.length === 0 && !messagesLoading && !loading;

  const loadThreads = useCallback(async () => {
    setThreadsLoading(true);
    try {
      const { ok, data } = await api('GET', '/api/assistant/threads');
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

  useEffect(() => {
    loadThreads();
    refreshAssistantUsage();
  }, [loadThreads, refreshAssistantUsage]);

  useEffect(() => {
    if (streamRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight;
  }, [messages.length, loading, activeThreadId]);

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
    setError('');
    try {
      const { ok, data } = await api('GET', `/api/assistant/threads/${threadId}`);
      if (view !== viewRef.current) return;
      if (ok && Array.isArray(data?.messages)) setMessages(data.messages.map(m => normalizeAssistantMessage(m, m.role)));
      else setError('Could not open this conversation.');
    } finally {
      if (view === viewRef.current) setMessagesLoading(false);
    }
  };

  const startNewChat = () => {
    viewRef.current += 1;
    setRailOpen(false);
    setActiveThreadId(null);
    setMessages([]);
    setMessagesLoading(false);
    setLoading(false);
    setError('');
    setInput('');
    setUploadMode(false);
    setAttachedImages([]);
    setAttachedFiles([]);
    inputRef.current?.focus();
  };

  const deleteThread = async threadId => {
    const { ok } = await api('DELETE', `/api/assistant/threads/${threadId}`);
    if (!ok) return;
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
          throw new Error(/\.(xls|xlsb|numbers|ods)$/i.test(file.name || '')
            ? `${file.name} is an older or different spreadsheet format. Save it as .xlsx or CSV, then attach that file.`
            : `${file.name || 'This file'} can't be read here. Attach an image, Excel, CSV, TXT, EML, or JSON file.`);
        }
      } catch (err) {
        problems.push(err?.message || 'Could not attach that file.');
      }
    }
    if (images.length) setAttachedImages(prev => [...prev, ...images].slice(0, ASSISTANT_MAX_ATTACHED_IMAGES));
    if (texts.length) setAttachedFiles(prev => [...prev, ...texts].slice(0, ASSISTANT_MAX_ATTACHED_FILES));
    if (problems.length) setError(problems[0]);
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
    if (entity.type === 'order') { setOpenOrderId(entity.id); return; }
    const screen = { orders:'orders', product:'products', rule:'warehouses' }[entity.type];
    if (!screen) return;
    setOpenTarget(screen, { id:entity.id, search:entity.search });
    onNavigate?.(screen);
  }, [onNavigate]);

  const handleReviewRequest = async (requestId, decision) => {
    if (reviewState[requestId]?.state === 'loading') return;
    setReviewState(prev => ({ ...prev, [requestId]: { state: 'loading' } }));
    try {
      const { ok, data } = await api('POST', `/api/agent-interface/requests/${requestId}/review`, { decision });
      if (!ok) throw new Error(data?.error || 'Could not update request.');
      if (data?.request) {
        setMessages(prev => prev.map(message => (
          message.pendingRequests?.some(item => item.id === requestId)
            ? { ...message, pendingRequests:message.pendingRequests.map(item => (item.id === requestId ? data.request : item)) }
            : message
        )));
      }
      setReviewState(prev => ({ ...prev, [requestId]: null }));
      if (decision === 'approve') onDataChanged?.();
    } catch (err) {
      // Some of the orders may have been added before it stopped.
      if (decision === 'approve') onDataChanged?.();
      setReviewState(prev => ({ ...prev, [requestId]: { state: 'failed', message: err?.message || 'Could not review action.' } }));
    }
  };

  const submitMessage = async (overrideText = '') => {
    const text = String(overrideText || input || '').trim();
    const images = overrideText ? [] : attachedImages;
    const files = overrideText ? [] : attachedFiles;
    if ((!text && !images.length && !files.length) || loading) return;
    if (uploadMode && !hasAttachments && text === OPS_UPLOAD_MESSAGE) { fileInputRef.current?.click(); return; }
    setUploadMode(false);
    const view = viewRef.current;
    setMessages(prev => [...prev, { role:'user', text, images, files, hasImages:images.length > 0 }]);
    if (!overrideText) {
      setInput('');
      setAttachedImages([]);
      setAttachedFiles([]);
    }
    setError('');
    setLoading(true);
    try {
      const { ok, data } = await api('POST', '/api/assistant/chat', {
        threadId: activeThreadId,
        message: text,
        images,
        files: files.map(({ name, text:content }) => ({ name, text:content })),
        currentScreen: 'ops-agent',
        dashboardContext,
      });
      if (!ok) throw new Error(data?.error || 'Omnifill Ops Agent could not answer right now.');
      if (data?.thread?.id) setThreads(prev => [data.thread, ...prev.filter(t => t.id !== data.thread.id)]);
      if (Array.isArray(data?.executedActions) && data.executedActions.length) onDataChanged?.();
      refreshAssistantUsage();
      if (view !== viewRef.current) return;
      if (data?.thread?.id) setActiveThreadId(data.thread.id);
      setMessages(prev => [...prev, normalizeAssistantMessage(data, 'assistant')]);
    } catch (err) {
      if (view !== viewRef.current) return;
      setMessages(prev => [...prev, normalizeAssistantMessage({
        text: err?.message || 'Omnifill Ops Agent could not answer right now.',
        actions: [{ type:'navigate', label:'Help', screen:'help' }],
      })]);
    } finally {
      if (view === viewRef.current) setLoading(false);
    }
  };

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
          <button type="button" className="ops-icon-btn" onClick={() => fileInputRef.current?.click()} title="Attach files" aria-label="Attach files">
            <Paperclip size={18} strokeWidth={2}/>
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={event => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="Message Ops Agent"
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

  const renderMessage = (message, index) => {
    const isUser = message.role === 'user';
    const actions = message.actions || [];
    const link = { entities, actions, onEntity:openEntity, onAction:runAction };
    const isLast = index === messages.length - 1;
    return (
      <div key={message.id || `new-${index}`} className={`ops-msg ${isUser ? 'is-user' : 'is-assistant'}`}>
        {!isUser && <div className="ops-msg-avatar"><PilotLogo size={32}/></div>}
        <div className="ops-msg-body">
          {message.images?.length > 0 && (
            <div className="ops-msg-images">{message.images.map((img, i) => <img key={i} src={img.dataUrl} alt={img.name || 'Attached image'}/>)}</div>
          )}
          {isUser && !message.images?.length && message.hasImages && <div className="ops-msg-file"><Paperclip size={13}/>Image attached</div>}
          {message.files?.map((file, i) => <div key={i} className="ops-msg-file"><FileText size={13}/>{file.name}</div>)}
          {!isUser && message.toolCalls.length > 0 && (
            <div className="ops-steps">
              {message.toolCalls.map((call, i) => {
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
                    <Icon size={13} strokeWidth={2.4}/>{formatAssistantToolLabel(call.name)}
                  </button>
                );
              })}
            </div>
          )}
          {message.text && <div className="ops-msg-text"><AssistantText text={message.text} {...link}/></div>}
          {!isUser && message.pendingRequests.map(req => (
            <OpsApprovalCard key={req.id} req={req} review={reviewState[req.id]} onReview={handleReviewRequest} products={products} rules={rules} link={{ ...link, actions:[] }}/>
          ))}
          {!isUser && actions.length > 0 && (
            <div className="ops-msg-actions">
              {actions.map(action => (
                <button key={assistantActionKey(action)} type="button" className="ops-btn" onClick={() => runAction(action)}>
                  {action.type === 'docs' ? <ExternalLink size={13} strokeWidth={2}/> : <ArrowRight size={13} strokeWidth={2}/>}{action.label}
                </button>
              ))}
            </div>
          )}
          {!isUser && isLast && !loading && message.suggestions.length > 0 && (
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
      className={`ops-agent-page ${dragOver ? 'is-dragover' : ''}`.trim()}
      onDragOver={event => { event.preventDefault(); setDragOver(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false); }}
      onDrop={handleDrop}
    >
      {railOpen && <button type="button" className="ops-rail-scrim" aria-label="Close conversations" onClick={() => setRailOpen(false)}/>}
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
              <button type="button" className="ops-thread-btn" onClick={() => openThread(thread.id)} title={thread.title}>{thread.title}</button>
              <button type="button" className="ops-thread-del" onClick={() => deleteThread(thread.id)} title="Delete conversation" aria-label={`Delete ${thread.title}`}><X size={13} strokeWidth={2.2}/></button>
            </div>
          ))}
        </div>
        <button type="button" className="ops-rail-settings-link" onClick={() => openSettingsPage('assistant')}><Settings size={14} strokeWidth={2}/>Memory and settings</button>
      </aside>

      <section className={`ops-agent-main ${isEmpty ? 'is-empty' : ''}`.trim()} aria-label="Omnifill Ops Agent chat">
        <div className="ops-mobile-bar">
          <button type="button" className="ops-btn" onClick={() => setRailOpen(true)}><MessageSquare size={14} strokeWidth={2}/>Chats</button>
          <button type="button" className="ops-btn" onClick={startNewChat}><Plus size={14} strokeWidth={2.2}/>New chat</button>
        </div>
        {isEmpty ? (
          <div className="ops-welcome">
            <h1><PilotLogo size={44}/><span>{uploadMode ? 'Upload your order file' : 'What needs doing?'}</span></h1>
            {uploadMode && (
              <div className="ops-upload">
                <p>Ops Agent works out the columns and shows you the orders before adding them.</p>
                <button type="button" className={`ops-btn${attachedFiles.length ? '' : ' is-primary'}`} onClick={() => fileInputRef.current?.click()}><Upload size={16} strokeWidth={2}/>{attachedFiles.length ? 'Add another file' : 'Choose file'}</button>
              </div>
            )}
            {composer}
            {uploadMode ? (
              <div className="ops-upload-examples">
                <h2>Files that work</h2>
                <ul>{OPS_UPLOAD_EXAMPLES.map(example => <li key={example}>{example}</li>)}</ul>
              </div>
            ) : <div className="ops-starters">
              {OPS_STARTERS.map(({ Icon, text, attach }) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => {
                    if (!attach) { submitMessage(text); return; }
                    setInput(`${text}: `);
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
            <div ref={streamRef} className="ops-agent-stream">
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
                  <div className="ops-msg is-assistant" role="status" aria-label="Ops Agent is working">
                    <div className="ops-msg-avatar"><PilotLogo size={32}/></div>
                    <div className="ops-typing"><span/><span/><span/></div>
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