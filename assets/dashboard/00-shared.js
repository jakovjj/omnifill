const { useState, useEffect, useRef, useCallback, useMemo } = React;
// Omnifill's own icons, from assets/omnifill-icons.js. The name is from the library used before.
const LucideIcons = typeof window !== 'undefined' && window.LucideReact ? window.LucideReact : {};
const {
  Package = () => null, Download = () => null,
  Settings = () => null, LogOut = () => null, Upload = () => null,
  Inbox = () => null, ChevronLeft = () => null,
  Check = () => null, RefreshCw = () => null, Search = () => null,
  LayoutDashboard = () => null, ArrowRight = () => null, Home = () => null,
  GripVertical = () => null, ChevronUp = () => null, ChevronDown = () => null, BarChart2 = () => null,
  DollarSign = () => null, CreditCard = () => null, TrendingUp = () => null,
  AlertTriangle = () => null, Plus = () => null, Trash2 = () => null, Edit3 = () => null,
  BookOpen = () => null, Truck = () => null, FileSpreadsheet = () => null,
  SlidersHorizontal = () => null, Eye = () => null, EyeOff = () => null, Save = () => null,
  Map: MapIcon = () => null,
  CheckCircle2 = () => null, XCircle = () => null, X = () => null, Copy = () => null,
  KeyRound = () => null, Lock = () => null, Zap = () => null,
  LifeBuoy = () => null, MessageSquare = () => null, Paperclip = () => null,
  Image: ImageIcon = () => null, Clock3 = () => null, UserCircle = () => null,
  ShieldCheck = () => null, CircleCheck = () => null, Users = () => null,
  Send = () => null, Mail = () => null, ExternalLink = () => null, Sparkles = () => null,
  Store = () => null, Code = () => null, EllipsisVertical = () => null, FileText = () => null,
} = LucideIcons;

// One-shot "open this item" note for the next screen, e.g. a product the Ops Agent linked to.
const OPEN_TARGET_KEY = 'omnifill_open_target';
const setOpenTarget = (screen, target) => {
  try { sessionStorage.setItem(OPEN_TARGET_KEY, JSON.stringify({ ...target, screen, createdAt:Date.now() })); } catch {}
};
const takeOpenTarget = screen => {
  try {
    const target = JSON.parse(sessionStorage.getItem(OPEN_TARGET_KEY) || 'null');
    if (target?.screen !== screen) return null;
    sessionStorage.removeItem(OPEN_TARGET_KEY);
    return Date.now() - Number(target.createdAt || 0) < 60 * 1000 ? target : null;
  } catch { return null; }
};

// Small sizes use a simpler drawing with thicker lines, so it stays readable in menus.
const OpsAgentLogo = ({ size = 18, className = '', style = {} }) => (
  <img
    src={size > 28 ? '/assets/ops-agent/ops-agent-bot.svg' : '/assets/ops-agent/ops-agent-bot-small.svg'}
    alt=""
    width={size}
    height={size}
    aria-hidden="true"
    className={`ops-agent-logo-mark ${className}`.trim()}
    style={{ width: size, height: size, objectFit: 'contain', display: 'block', flexShrink: 0, ...style }}
  />
);
// One-color version for menus and rows. Drawn in assets/omnifill-icons.js with the other icons.
const OpsAgentIcon = LucideIcons.OpsAgent || (() => null);
const PilotLogo = OpsAgentLogo;

// ─── TWEAKS PANEL ──────────────────────────────────────────────

const useTweaks = (defaults) => {
  const [values, setValues] = useState(() => {
    try {
      const saved = localStorage.getItem('p2s_tweaks');
      return saved ? { ...defaults, ...JSON.parse(saved) } : { ...defaults };
    } catch { return { ...defaults }; }
  });
  const [open, setOpen] = useState(false);

  const setTweak = useCallback((key, val) => {
    setValues(prev => {
      const next = { ...prev, [key]: val };
      try { localStorage.setItem('p2s_tweaks', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const dismiss = () => {
    setOpen(false);
  };

  const TweaksPanel = ({ children }) => {
    if (!open) return null;
    return (
      <div style={{ position:'fixed', bottom:20, right:20, zIndex:9999, background:'#fff', border:'1px solid #E5E7EB', borderRadius:12, boxShadow:'0 8px 32px rgba(0,0,0,0.14)', width:260, fontFamily:'Inter,sans-serif', overflow:'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', borderBottom:'1px solid #F3F4F6', background:'#F9FAFB' }}>
          <span style={{ fontSize:12, fontWeight:700, color:'#374151', letterSpacing:'0.04em' }}>TWEAKS</span>
          <button onClick={dismiss} style={{ background:'none', border:'none', cursor:'pointer', fontSize:18, color:'#9CA3AF', lineHeight:1 }}>×</button>
        </div>
        <div style={{ padding:'12px 0', maxHeight:420, overflowY:'auto' }}>
          {React.Children.map(children, child => React.cloneElement(child, { values, setTweak }))}
        </div>
      </div>
    );
  };

  return { tweaks: values, setTweak, TweaksPanel };
};

const TweakSection = ({ title, children, values, setTweak }) => (
  <div style={{ marginBottom:4 }}>
    <div style={{ fontSize:10, fontWeight:700, color:'#9CA3AF', letterSpacing:'0.1em', padding:'4px 16px 6px' }}>{title}</div>
    {React.Children.map(children, child => child ? React.cloneElement(child, { values, setTweak }) : null)}
  </div>
);

const TweakColor = ({ id, label, values, setTweak }) => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'6px 16px' }}>
    <span style={{ fontSize:13, color:'#374151' }}>{label}</span>
    <input type="color" value={values[id]||'#000'} onChange={e => setTweak(id, e.target.value)} style={{ width:32, height:24, border:'1px solid #E5E7EB', borderRadius:4, cursor:'pointer', padding:1 }}/>
  </div>
);

// ─── TWEAK DEFAULTS ────────────────────────────────────────────
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accentBlue": "#006FDD",
  "accentGreen": "#73D04B",
  "sidebarBg": "#1E2433",
  "dateFormat": "DD-MM-YYYY"
}/*EDITMODE-END*/;

// ─── REMEMBERED ACCOUNTS ───────────────────────────────────────
const ACCOUNT_SWITCHER_STORAGE_KEY = 'p2s_remembered_accounts';
const ACCOUNT_SWITCHER_PENDING_KEY = 'p2s_pending_account_switch';

const normalizeRememberedAccount = account => ({
  email: String(account?.email || '').trim(),
  isAdmin: !!account?.isAdmin,
  lastUsedAt: account?.lastUsedAt || new Date().toISOString(),
});

const readRememberedAccounts = () => {
  try {
    const accounts = JSON.parse(localStorage.getItem(ACCOUNT_SWITCHER_STORAGE_KEY) || '[]');
    return Array.isArray(accounts) ? accounts.map(normalizeRememberedAccount).filter(account => account.email) : [];
  } catch { return []; }
};

const writeRememberedAccounts = accounts => {
  try { localStorage.setItem(ACCOUNT_SWITCHER_STORAGE_KEY, JSON.stringify(accounts)); } catch {}
};

const rememberAccount = user => {
  if (!user) return readRememberedAccounts();
  const current = normalizeRememberedAccount({
    email: user.email,
    isAdmin: user.isAdmin,
    lastUsedAt: new Date().toISOString(),
  });
  const key = current.email;
  if (!key) return readRememberedAccounts();
  const next = [
    current,
    ...readRememberedAccounts().filter(account => account.email !== key),
  ].slice(0, 6);
  writeRememberedAccounts(next);
  return next;
};

const setPendingAccountSwitch = account => {
  try { localStorage.setItem(ACCOUNT_SWITCHER_PENDING_KEY, JSON.stringify(normalizeRememberedAccount(account))); } catch {}
};

const clearPendingAccountSwitch = () => {
  try { localStorage.removeItem(ACCOUNT_SWITCHER_PENDING_KEY); } catch {}
};

const consumePendingAccountSwitch = () => {
  try {
    const raw = localStorage.getItem(ACCOUNT_SWITCHER_PENDING_KEY);
    localStorage.removeItem(ACCOUNT_SWITCHER_PENDING_KEY);
    return raw ? normalizeRememberedAccount(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

const SmartCsvIcon = LucideIcons.SmartSheet || (() => null);

// ─── PLATFORM CONFIG ───────────────────────────────────────────
const PLATFORM_CFG = {
  stripe:      { label: 'Stripe',      color: '#533AFD', bg: '#F0EFFE', char: 'S', logo: '/assets/payment_processors/logo/stripe-mark.webp' },
  paypal:      { label: 'PayPal',      color: '#0070BA', bg: '#EEF6FF', char: 'P', logo: '/assets/payment_processors/logo/paypal.webp' },
  shopify:     { label: 'Shopify',     color: '#008060', bg: '#E8F5EF', char: 'S', logo: '/assets/payment_processors/logo/shopify.webp' },
  woocommerce: { label: 'WooCommerce', color: '#7F54B3', bg: '#F3EEF9', char: 'W', logo: '/assets/payment_processors/logo/woocommerce.webp' },
  kickstarter: { label: 'Kickstarter', color: '#05CE78', bg: '#E6FAF2', char: 'K',  logo: '/assets/payment_processors/logo/kickstarter.webp' },
  indiegogo:   { label: 'Indiegogo',   color: '#EB1478', bg: '#FCE3F1', char: 'IG', logo: '/assets/payment_processors/logo/indiegogo.webp' },
  gamefound:   { label: 'Gamefound',   color: '#2BA84A', bg: '#E3F5EA', char: 'GF', logo: '/assets/payment_processors/logo/gamefound.webp' },
  kickstarter_csv: { label: 'Kickstarter', color: '#05CE78', bg: '#E6FAF2', char: 'K',  logo: '/assets/payment_processors/logo/kickstarter.webp' },
  indiegogo_csv:   { label: 'Indiegogo',   color: '#EB1478', bg: '#FCE3F1', char: 'IG', logo: '/assets/payment_processors/logo/indiegogo.webp' },
  gamefound_csv:   { label: 'Gamefound',   color: '#2BA84A', bg: '#E3F5EA', char: 'GF', logo: '/assets/payment_processors/logo/gamefound.webp' },
  manual_csv:  { label: 'Smart CSV',    color: '#111827', bg: '#F3F4F6', char: 'CSV', Icon: SmartCsvIcon },
  amazon:      { label: 'Amazon',      color: '#FF9900', bg: '#FFF8EE', char: 'A',  logo: '/assets/payment_processors/logo/amazon.webp' },
  etsy:        { label: 'Etsy',        color: '#F1641E', bg: '#FFF4ED', char: 'E',  logo: '/assets/payment_processors/logo/etsy.webp' },
  square:      { label: 'Square',      color: '#111827', bg: '#F3F4F6', char: 'S',  logo: '/assets/payment_processors/logo/square.webp' },
  bigcommerce: { label: 'BigCommerce', color: '#121118', bg: '#F3F4F6', char: 'BC', logo: '/assets/payment_processors/logo/bigcommerce_logo.webp' },
  adobe_commerce: { label: 'Adobe Commerce', color: '#EB1000', bg: '#FEF2F2', char: 'AC', logo: '/assets/payment_processors/logo/adobe_commerce.webp' },
  manual:      { label: 'Manual',      color: '#111827', bg: '#F3F4F6', char: 'M', Icon: Edit3 },
};

const AVAILABLE_ORDER_SOURCES = [
  { id:'stripe',      name:'Stripe',         type:'stripe', category:'Payments', method:'OAuth', description:'Syncs checkout orders, customers, line items, payment status and refunds.' },
  { id:'paypal',      name:'PayPal',          type:'paypal', category:'Payments', method:'OAuth', description:'Syncs paid transactions, payer details, item names, totals, and payment status.' },
  { id:'square',      name:'Square',          type:'assisted', category:'Payments', method:'Assisted', description:'Imports payment orders, customer details, line items, and totals with support-assisted setup.' },
  { id:'shopify',     name:'Shopify',         type:'shopify', category:'E-commerce', method:'OAuth', description:'Syncs store orders, customers, shipping addresses, line items, SKUs, and order status.' },
  { id:'woocommerce', name:'WooCommerce',     type:'woocommerce', category:'E-commerce', method:'App auth', description:'Syncs store orders, billing and shipping details, products, SKUs, totals, and status.' },
  { id:'bigcommerce', name:'BigCommerce',     type:'assisted', category:'E-commerce', method:'Assisted', description:'Imports store orders, customers, addresses, products, SKUs, and order status with support-assisted setup.' },
  { id:'adobe_commerce', name:'Adobe Commerce', type:'adobe_commerce', category:'E-commerce', method:'Integration', description:'Syncs Adobe Commerce orders, customers, addresses, line items, SKUs, and status.' },
  { id:'kickstarter', name:'Kickstarter CSV', type:'csv', category:'Crowdfunding', method:'CSV', description:'Imports backer pledges, reward tiers, survey responses, shipping details, and payment status.' },
  { id:'indiegogo',   name:'Indiegogo CSV',   type:'csv', category:'Crowdfunding', method:'CSV', description:'Imports contributions, perks, contributor details, shipping data, and payment status.' },
  { id:'gamefound',   name:'Gamefound CSV',   type:'csv', category:'Crowdfunding', method:'CSV', description:'Imports pledges, pledge tiers, backer details, shipping data, and payment status.' },
  { id:'amazon',      name:'Amazon',          type:'assisted', category:'Marketplaces', method:'Assisted', description:'Imports marketplace orders, buyer details, shipping addresses, item names, and totals with support-assisted setup.' },
  { id:'etsy',        name:'Etsy',            type:'assisted', category:'Marketplaces', method:'Assisted', description:'Imports shop orders, buyers, shipping addresses, item names, quantities, and totals with support-assisted setup.' },
  { id:'manual_csv', name:'Smart CSV upload', type:'csv', category:'Universal imports', method:'CSV', description:'Imports order exports from any source and maps columns into warehouse-ready records.' },
].map(source => ({ ...source, ...(PLATFORM_CFG[source.id] || {}) }));

const SOURCE_TAB_SOURCE_IDS = AVAILABLE_ORDER_SOURCES.map(source => source.id);

const normalizeProductName = value => {
  const name = String(value ?? '').trim();
  if (!name) return '';
  const canonical = name.replace(/\s+/g, ' ').toLowerCase();
  return ['n/a', 'na', 'not applicable', 'none', 'null', 'undefined'].includes(canonical) ? '' : name;
};
const orderItemsForDisplay = order => {
  const items = Array.isArray(order?.items) && order.items.length
    ? order.items
    : [{
        raw_name: order?.product,
        product_id: order?.product_id,
        product_name: order?.product_name,
        product_sku: order?.product_sku,
        product_image_data: order?.product_image_data,
        quantity: order?.qty || 1,
      }];
  return items.map((item, index) => ({
    ...item,
    position: item.position ?? index,
    quantity: Number(item.quantity || item.qty || 1) || 1,
    display_name: item.product_name || normalizeProductName(item.raw_name || item.product || item.name) || 'N/A',
    display_sku: item.product_sku || item.sku || '',
  }));
};

const COMMERCIAL_INVOICE_REASON_OPTIONS = [
  'Commercial sale',
  'Replacement',
  'Commercial sample',
  'Return',
  'Gift',
];
const COMMERCIAL_INVOICE_INCOTERM_OPTIONS = ['DAP', 'DDP', 'FCA', 'EXW'];

const customsInvoiceItemsForOrder = order => {
  const items = orderItemsForDisplay(order);
  const orderTotal = Number(order.amount);
  return items.map((item, index) => {
    const quantity = Number(item.quantity || 1) || 1;
    const lineAmount = Number(item.amount);
    const fallbackLineAmount = items.length === 1 && Number.isFinite(orderTotal) && orderTotal > 0 ? orderTotal : null;
    const effectiveLineAmount = Number.isFinite(lineAmount) && lineAmount > 0 ? lineAmount : fallbackLineAmount;
    return {
      key:item.id || `${item.position ?? index}-${item.display_name}`,
      name:item.display_name,
      sku:item.display_sku || '',
      description:item.product_customs_description || '',
      hsCode:item.product_hs_code || '',
      origin:item.product_country_of_origin || '',
      quantity,
      unitValue:effectiveLineAmount === null ? '' : (effectiveLineAmount / quantity).toFixed(2),
      netWeightKg:item.product_net_weight_kg ?? '',
      grossWeightKg:item.product_gross_weight_kg ?? '',
    };
  });
};

const invoiceImageForPdf = source => new Promise(resolve => {
  if (!source || /^data:image\/(?:png|jpe?g);base64,/i.test(source)) {
    resolve(source || '');
    return;
  }
  const image = new Image();
  image.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth || image.width;
      canvas.height = image.naturalHeight || image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    } catch {
      resolve('');
    }
  };
  image.onerror = () => resolve('');
  image.src = source;
});

const commercialInvoiceIncoterm = (incoterm, city, country) => {
  const code = String(incoterm || '').trim().toUpperCase();
  if (code !== 'DDP') return code;
  const namedPlace = [cleanCity(city), country].filter(Boolean).join(', ');
  return namedPlace ? `DDP ${namedPlace} (Incoterms 2020)` : 'DDP (Incoterms 2020)';
};

const commercialInvoiceDraftForOrder = (order, profile = {}) => ({
  invoiceNumber:`${profile.invoicePrefix || 'INV'}-${order.id}`,
  invoiceDate:/^\d{4}-\d{2}-\d{2}$/.test(String(order.date || '').slice(0, 10))
    ? String(order.date).slice(0, 10)
    : new Date().toISOString().slice(0, 10),
  shipment:{
    waybill:'',
    packageCount:1,
    reasonExport:profile.defaultReasonExport || COMMERCIAL_INVOICE_REASON_OPTIONS[0],
    incoterm:profile.defaultIncoterm || '',
    freightStatement:profile.defaultFreightStatement || '',
    items:customsInvoiceItemsForOrder(order),
  },
});

const validateCommercialInvoiceDraft = ({ profile, order, invoiceNumber, invoiceDate, shipment }) => {
  if (!profile?.businessName?.trim() || !profile?.address?.trim()) {
    return { error:'Complete the seller name and address in Invoice settings first.' };
  }
  if (!String(invoiceNumber || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(invoiceDate || ''))) {
    return { error:'Add a valid invoice number and date.' };
  }
  if (!shipment.reasonExport || !shipment.incoterm || !(Number(shipment.packageCount) > 0)) {
    return { error:'Add the export reason, Incoterm, and package count.' };
  }
  if (shipment.incoterm === 'DDP' && (!cleanCity(order.city) || !String(order.country || '').trim())) {
    return { error:'DDP requires the destination city and country on the order.' };
  }
  const incompleteItem = shipment.items.find(item =>
    !String(item.description || '').trim()
    || String(item.hsCode || '').trim().length < 6
    || !/^[A-Z]{2}$/.test(String(item.origin || '').trim().toUpperCase())
    || !(Number(item.unitValue) > 0)
    || !(Number(item.netWeightKg) > 0)
    || !(Number(item.grossWeightKg) > 0)
  );
  if (incompleteItem) {
    return { error:`Complete the customs description, HS code, origin, unit value, net weight, and gross weight in Products for ${incompleteItem.name}.` };
  }
  const totalNetWeight = shipment.items.reduce((sum, item) => sum + (Number(item.netWeightKg) * Number(item.quantity || 1)), 0);
  const grossWeightKg = shipment.items.reduce((sum, item) => sum + (Number(item.grossWeightKg) * Number(item.quantity || 1)), 0);
  if (grossWeightKg < totalNetWeight) {
    return { error:`Gross weight must be at least the ${totalNetWeight.toFixed(3)} kg total net weight.` };
  }
  return {
    error:'',
    totalNetWeight,
    grossWeightKg,
  };
};

const CommercialInvoiceShipmentFields = ({ order, shipment, onShipmentChange }) => {
  const fieldStyle = { width:'100%', border:'1px solid #E5E7EB', borderRadius:8, padding:'8px 10px', fontSize:13, outline:'none', background:'#fff', color:'#1A1A2E' };
  return (
    <>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(150px, 1fr))', gap:12 }}>
        <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Tracking / waybill (optional)<input value={shipment.waybill} onChange={event => onShipmentChange('waybill', event.target.value)} placeholder="Carrier tracking or air waybill number" style={{ ...fieldStyle, marginTop:5 }}/></label>
        <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Packages per order<input type="number" min="1" step="1" value={shipment.packageCount} onChange={event => onShipmentChange('packageCount', event.target.value)} style={{ ...fieldStyle, marginTop:5 }}/></label>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:12 }}>
        <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Reason for export
          <select value={shipment.reasonExport} onChange={event => onShipmentChange('reasonExport', event.target.value)} style={{ ...fieldStyle, marginTop:5, cursor:'pointer' }}>
            {COMMERCIAL_INVOICE_REASON_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Incoterm
          <select value={shipment.incoterm} onChange={event => onShipmentChange('incoterm', event.target.value)} style={{ ...fieldStyle, marginTop:5, cursor:'pointer' }}>
            <option value="">Choose</option>
            {COMMERCIAL_INVOICE_INCOTERM_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
          {shipment.incoterm === 'DDP' && order && (
            <span style={{ display:'block', marginTop:5, color:'#6B7280', fontSize:11, fontWeight:500 }}>
              Invoice: {commercialInvoiceIncoterm('DDP', order.city, order.country)}
            </span>
          )}
        </label>
      </div>
      <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Freight statement (optional)
        <input value={shipment.freightStatement} onChange={event => onShipmentChange('freightStatement', event.target.value)} placeholder="e.g. Freight included in DDP price" maxLength={300} style={{ ...fieldStyle, marginTop:5 }}/>
      </label>
    </>
  );
};

const CommercialInvoiceFields = ({
  order,
  invoiceNumber,
  invoiceDate,
  shipment,
  onInvoiceNumberChange,
  onInvoiceDateChange,
  onShipmentChange,
  onShipmentItemChange,
}) => {
  const fieldStyle = { width:'100%', border:'1px solid #E5E7EB', borderRadius:8, padding:'8px 10px', fontSize:13, outline:'none', background:'#fff', color:'#1A1A2E' };
  return (
    <>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:12 }}>
        <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Invoice number<input value={invoiceNumber} onChange={event => onInvoiceNumberChange(event.target.value)} style={{ ...fieldStyle, marginTop:5 }}/></label>
        <label style={{ fontSize:11, fontWeight:800, color:'#6B7280' }}>Invoice date<input type="date" value={invoiceDate} onChange={event => onInvoiceDateChange(event.target.value)} style={{ ...fieldStyle, marginTop:5 }}/></label>
      </div>
      <CommercialInvoiceShipmentFields order={order} shipment={shipment} onShipmentChange={onShipmentChange}/>
      <div style={{ border:'1px solid #E5E7EB', borderRadius:9, overflow:'hidden' }}>
        <div style={{ padding:'10px 12px', background:'#F8FAFC', borderBottom:'1px solid #E5E7EB' }}>
          <div style={{ fontSize:12, fontWeight:900, color:'#1A1A2E' }}>Customs items</div>
          <div style={{ fontSize:11, color:'#6B7280', marginTop:2 }}>Defaults come from Products. Changes here apply only to this invoice.</div>
        </div>
        <div style={{ display:'grid' }}>
          {shipment.items.map((item, index) => (
            <div key={item.key || `${item.name}-${index}`} style={{ padding:'11px 12px', borderTop:index ? '1px solid #F3F4F6' : 'none', display:'grid', gap:9 }}>
              <div style={{ display:'flex', justifyContent:'space-between', gap:12, alignItems:'baseline' }}>
                <div style={{ fontSize:12, fontWeight:900, color:'#374151' }}>{item.name}</div>
                <div style={{ fontSize:11, color:'#9CA3AF' }}>{item.sku ? `SKU ${item.sku} · ` : ''}Quantity {item.quantity}</div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(120px, 1fr))', gap:8 }}>
                <input aria-label={`Customs description for ${item.name}`} value={item.description} onChange={event => onShipmentItemChange(index, 'description', event.target.value)} placeholder="Specific English description" style={fieldStyle}/>
                <input aria-label={`HS code for ${item.name}`} value={item.hsCode} onChange={event => onShipmentItemChange(index, 'hsCode', event.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" placeholder="HS code" style={fieldStyle}/>
                <input aria-label={`Country of origin for ${item.name}`} value={item.origin} onChange={event => onShipmentItemChange(index, 'origin', event.target.value.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase())} maxLength={2} placeholder="Origin" style={{ ...fieldStyle, textTransform:'uppercase' }}/>
                <input aria-label={`Unit value for ${item.name}`} type="number" min="0" step="0.01" value={item.unitValue} onChange={event => onShipmentItemChange(index, 'unitValue', event.target.value)} placeholder={`Unit ${String(order.currency || 'usd').toUpperCase()}`} style={fieldStyle}/>
                <input aria-label={`Unit net weight for ${item.name}`} type="number" min="0.001" step="0.001" value={item.netWeightKg} onChange={event => onShipmentItemChange(index, 'netWeightKg', event.target.value)} placeholder="Net kg/unit" style={fieldStyle}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

const DIAL_CODE_BY_COUNTRY = {
  US:'1', CA:'1', GB:'44', IE:'353', FR:'33', DE:'49', ES:'34', IT:'39', PT:'351', NL:'31',
  BE:'32', LU:'352', CH:'41', AT:'43', SE:'46', NO:'47', DK:'45', FI:'358', IS:'354', PL:'48',
  CZ:'420', SK:'421', HU:'36', RO:'40', BG:'359', GR:'30', TR:'90', RU:'7', UA:'380', BY:'375',
  LT:'370', LV:'371', EE:'372', HR:'385', SI:'386', RS:'381', BA:'387', MK:'389', ME:'382', AL:'355',
  MT:'356', CY:'357', LI:'423', MC:'377', AD:'376', SM:'378', VA:'379',
  AU:'61', NZ:'64', JP:'81', CN:'86', HK:'852', MO:'853', TW:'886', KR:'82', KP:'850', IN:'91',
  PK:'92', BD:'880', LK:'94', NP:'977', BT:'975', MV:'960', MM:'95', TH:'66', VN:'84', LA:'856',
  KH:'855', MY:'60', SG:'65', ID:'62', PH:'63', BN:'673', TL:'670',
  IL:'972', PS:'970', JO:'962', LB:'961', SY:'963', IQ:'964', IR:'98', SA:'966', YE:'967', OM:'968',
  AE:'971', QA:'974', BH:'973', KW:'965', EG:'20', LY:'218', TN:'216', DZ:'213', MA:'212', SD:'249',
  SS:'211', ET:'251', ER:'291', DJ:'253', SO:'252', KE:'254', TZ:'255', UG:'256', RW:'250', BI:'257',
  CD:'243', CG:'242', CF:'236', CM:'237', TD:'235', NE:'227', NG:'234', BJ:'229', TG:'228', GH:'233',
  CI:'225', LR:'231', SL:'232', GN:'224', GW:'245', SN:'221', GM:'220', ML:'223', BF:'226', MR:'222',
  CV:'238', GA:'241', GQ:'240', ST:'239', AO:'244', ZM:'260', ZW:'263', MW:'265', MZ:'258', MG:'261',
  KM:'269', SC:'248', MU:'230', ZA:'27', NA:'264', BW:'267', LS:'266', SZ:'268',
  MX:'52', GT:'502', BZ:'501', SV:'503', HN:'504', NI:'505', CR:'506', PA:'507', CU:'53', JM:'1876',
  HT:'509', DO:'1809', PR:'1787', BS:'1242', BB:'1246', TT:'1868',
  CO:'57', VE:'58', GY:'592', SR:'597', EC:'593', PE:'51', BR:'55', BO:'591', PY:'595', UY:'598',
  AR:'54', CL:'56', FK:'500',
  KZ:'7', UZ:'998', TM:'993', TJ:'992', KG:'996', AF:'93', MN:'976', GE:'995', AM:'374', AZ:'994',
  FJ:'679', PG:'675', SB:'677', VU:'678', NC:'687', PF:'689', WS:'685', TO:'676', KI:'686', TV:'688',
  NR:'674', PW:'680', FM:'691', MH:'692',
};
const KNOWN_DIAL_CODES = [...new Set(Object.values(DIAL_CODE_BY_COUNTRY))].sort((a, b) => b.length - a.length);
const groupPhoneDigits = digits => {
  const groups = [];
  for (let i = 0; i < digits.length; i += 3) groups.push(digits.slice(i, i + 3));
  if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2] += groups.pop();
  return groups.join(' ');
};
// Normalizes any stored phone value ("+385915550123", "095550123", "06 55501234",
// "+1 301-555-0142") into { code:'+385', rest:'91 555 0123' } using the order's
// country to infer a missing dial code. Falls back to the bare digits when the
// dial code cannot be determined.
const splitPhoneByCountry = (phone, country) => {
  const raw = String(phone || '').trim();
  if (!raw) return { code:'', rest:'' };
  const countryDial = DIAL_CODE_BY_COUNTRY[String(country || '').trim().toUpperCase()] || '';
  let digits = raw.replace(/[^\d+]/g, '');
  const hasPlus = digits.startsWith('+');
  digits = digits.replace(/\D/g, '');
  if (!digits) return { code:'', rest:raw };
  let dial = '';
  let international = hasPlus;
  if (!hasPlus && digits.startsWith('00')) { digits = digits.slice(2); international = true; }
  if (international) {
    // International form: peel the dial code off the front.
    dial = countryDial && digits.startsWith(countryDial)
      ? countryDial
      : KNOWN_DIAL_CODES.find(code => digits.startsWith(code)) || '';
    if (dial) digits = digits.slice(dial.length);
  } else if (countryDial) {
    dial = countryDial;
    if (digits.startsWith(countryDial) && digits.length - countryDial.length >= 7) {
      digits = digits.slice(countryDial.length);
    } else {
      digits = digits.replace(/^0/, '');
    }
  }
  return { code: dial ? `+${dial}` : '', rest: groupPhoneDigits(digits) };
};
const formatPhoneDisplay = (phone, country) => {
  const { code, rest } = splitPhoneByCountry(phone, country);
  return [code, rest].filter(Boolean).join(' ');
};

const EXPORT_FIELD_DEFS = [
  { key:'order_id',      label:'Order ID',       hint:'Stable Omnifill reference', value:o => o.id },
  { key:'source_id',     label:'Source ID',      hint:'Original payment/platform ID', value:o => o.source_id || o.stripe_id || '' },
  { key:'source',        label:'Source',         hint:'Stripe, PayPal, CSV, etc.', value:o => PLATFORM_CFG[o.source]?.label || o.source || '' },
  { key:'order_date',    label:'Order Date',     hint:'ISO date from source', value:o => o.date || '' },
  { key:'first_name',    label:'First Name',     hint:'Recipient first name', value:o => o.first_name || '' },
  { key:'last_name',     label:'Last Name',      hint:'Recipient last name', value:o => o.last_name || '' },
  { key:'full_name',     label:'Full Name',      hint:'Recipient full name', value:o => [o.first_name, o.last_name].filter(Boolean).join(' ') },
  { key:'email',         label:'Email',          hint:'Customer email', value:o => o.email || '' },
  { key:'phone',         label:'Phone',          hint:'Customer phone', value:o => formatPhoneDisplay(o.phone, o.country) },
  { key:'company',       label:'Company',        hint:'Recipient company, if captured', value:o => o.company || '' },
  { key:'address_line1', label:'Address Line 1', hint:'Street address', value:o => o.address_line1 || '' },
  { key:'address_line2', label:'Address Line 2', hint:'Apartment, suite, or second address line', value:o => o.address_line2 || '' },
  { key:'city',          label:'City',           hint:'City/locality', value:o => cleanCity(o.city) || '' },
  { key:'state',         label:'State / Province', hint:'Region, state, county, or province', value:o => o.state || '' },
  { key:'postal_code',   label:'Postal Code',    hint:'ZIP/postcode', value:o => o.postal_code || '' },
  { key:'country',       label:'Country',        hint:'Prefer ISO alpha-2 where possible', value:o => (o.country || '').toUpperCase() },
  { key:'sku',           label:'SKU',            hint:'Product SKU from catalog', value:o => o.product_sku || o.item_sku || '' },
  { key:'product_name',  label:'Product Name',   hint:'Defined product or source product', value:o => o.product_name || normalizeProductName(o.item_raw_name || o.product) || '' },
  { key:'quantity',      label:'Quantity',       hint:'Units to fulfill', value:o => o.item_quantity || o.qty || 1 },
  { key:'shipping_method', label:'Shipping Method', hint:'Requested carrier/service when available', value:o => o.shipping_method || '' },
  { key:'amount',        label:'Order Amount',   hint:'Payment amount', value:o => o.amount || '' },
  { key:'currency',      label:'Currency',       hint:'Payment currency', value:o => (o.currency || '').toUpperCase() },
  { key:'status',        label:'Omnifill Status', hint:'Internal order status', value:o => o.status || '' },
  { key:'blank',         label:'Blank Column',   hint:'Empty placeholder column for partner templates', value:() => '' },
];

// ShipBob is hidden until the server says to show it (SHIPBOB_VISIBLE in server/index.js).
let shipBobVisible = false;
const setShipBobVisible = visible => { shipBobVisible = !!visible; };
// ShipHero is never offered, only kept in the code.
const shownExportProfiles = () => EXPORT_PROFILES.filter(profile => profile.id !== 'shiphero_wms_prep' && (shipBobVisible || profile.id !== 'shipbob_api_shape'));

// The first one is what a new warehouse starts with, the same as DEFAULT_FORMAT in server/file-format.js.
const EXPORT_PROFILES = [
  {
    id:'generic_3pl',
    name:'Generic 3PL CSV',
    partner:'Any warehouse',
    mode:'CSV upload',
    region:'All regions',
    cadence:'Manual download',
    required:['order_id','full_name','address_line1','city','country','product_name','quantity'],
    mapping:[
      ['OrderNumber','order_id'], ['RecipientName','full_name'], ['Email','email'], ['Phone','phone'],
      ['Address1','address_line1'], ['Address2','address_line2'], ['City','city'], ['State','state'],
      ['PostalCode','postal_code'], ['Country','country'], ['SKU','sku'], ['ItemName','product_name'], ['Quantity','quantity']
    ],
  },
  {
    id:'shipstation_csv',
    name:'ShipStation CSV',
    partner:'Shipping aggregator',
    mode:'CSV upload',
    region:'Label workflow',
    cadence:'Per shipping batch',
    required:['order_id','full_name','address_line1','city','country'],
    mapping:[
      ['Order #','order_id'], ['Order Date','order_date'], ['Recipient','full_name'], ['Recipient Email','email'],
      ['Recipient Phone','phone'], ['Recipient Company','company'], ['Address 1','address_line1'], ['Address 2','address_line2'],
      ['City','city'], ['State','state'], ['Postal Code','postal_code'], ['Country','country'],
      ['SKU','sku'], ['Item Name','product_name'], ['Quantity','quantity']
    ],
  },
  {
    id:'shiphero_wms_prep',
    name:'ShipHero WMS Prep',
    partner:'ShipHero',
    mode:'CSV/WMS prep',
    region:'3PL/WMS portals',
    cadence:'Per fulfillment wave',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['order_number','order_id'], ['email','email'], ['name','full_name'], ['company','company'],
      ['address1','address_line1'], ['address2','address_line2'], ['city','city'], ['state','state'],
      ['zip','postal_code'], ['country','country'], ['phone','phone'], ['sku','sku'],
      ['product_name','product_name'], ['quantity','quantity'], ['shipping_method','shipping_method']
    ],
  },
  {
    id:'shipmonk_intake_csv',
    name:'ShipMonk Intake CSV',
    partner:'ShipMonk',
    mode:'CSV/API-style upload',
    region:'Multi-warehouse',
    cadence:'Per fulfillment wave',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['order_key','order_id'], ['recipient.name','full_name'], ['recipient.email','email'], ['recipient.phone','phone'],
      ['recipient.address.address1','address_line1'], ['recipient.address.address2','address_line2'], ['recipient.address.city','city'],
      ['recipient.address.state','state'], ['recipient.address.zip','postal_code'], ['recipient.address.country','country'],
      ['items.sku','sku'], ['items.name','product_name'], ['items.quantity','quantity']
    ],
  },
  {
    id:'red_stag_prep',
    name:'Red Stag Prep',
    partner:'Red Stag Fulfillment',
    mode:'CSV intake prep',
    region:'US fulfillment',
    cadence:'Per fulfillment batch',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order Number','order_id'], ['Recipient Name','full_name'], ['Email','email'], ['Phone','phone'],
      ['Company','company'], ['Address 1','address_line1'], ['Address 2','address_line2'], ['City','city'],
      ['State','state'], ['Postal Code','postal_code'], ['Country','country'], ['SKU','sku'],
      ['Item Name','product_name'], ['Qty','quantity'], ['Shipping Method','shipping_method']
    ],
  },
  {
    id:'shipnetwork_prep',
    name:'ShipNetwork Prep',
    partner:'ShipNetwork',
    mode:'CSV intake prep',
    region:'US fulfillment',
    cadence:'Per fulfillment batch',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order ID','order_id'], ['Customer Name','full_name'], ['Customer Email','email'], ['Phone','phone'],
      ['Address 1','address_line1'], ['Address 2','address_line2'], ['City','city'], ['State','state'],
      ['Zip','postal_code'], ['Country','country'], ['SKU','sku'], ['Description','product_name'],
      ['Quantity','quantity'], ['Carrier Service','shipping_method']
    ],
  },
  {
    id:'qml_board_game_csv',
    name:'QML Board Game CSV',
    partner:'Quartermaster Logistics',
    mode:'CSV upload',
    region:'US/Canada tabletop',
    cadence:'Campaign fulfillment wave',
    required:['order_id','email','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order ID','order_id'], ['Email','email'], ['First Name','first_name'], ['Last Name','last_name'],
      ['Name','full_name'], ['Phone','phone'], ['Address 1','address_line1'], ['Address 2','address_line2'],
      ['City','city'], ['State/Province','state'], ['Postal Code','postal_code'], ['Country','country'],
      ['SKU','sku'], ['Product Name','product_name'], ['Quantity','quantity']
    ],
  },
  {
    id:'fulfillrite_csv',
    name:'Fulfillrite CSV',
    partner:'Fulfillrite',
    mode:'CSV upload',
    region:'US fulfillment',
    cadence:'Per fulfillment batch',
    required:['order_id','first_name','last_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order Number','order_id'], ['First Name','first_name'], ['Last Name','last_name'], ['Email','email'],
      ['Phone','phone'], ['Address 1','address_line1'], ['Address 2','address_line2'], ['City','city'],
      ['State','state'], ['Zip','postal_code'], ['Country','country'], ['SKU','sku'],
      ['Product','product_name'], ['Quantity','quantity']
    ],
  },
  {
    id:'efulfillment_service_csv',
    name:'eFulfillment Service CSV',
    partner:'eFulfillment Service',
    mode:'CSV upload',
    region:'US fulfillment',
    cadence:'Daily or batch upload',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order Number','order_id'], ['Customer Name','full_name'], ['Email','email'], ['Phone','phone'],
      ['Address 1','address_line1'], ['Address 2','address_line2'], ['City','city'], ['State','state'],
      ['Zip','postal_code'], ['Country','country'], ['SKU','sku'], ['Item Description','product_name'],
      ['Quantity','quantity'], ['Shipping Method','shipping_method']
    ],
  },
  {
    id:'gamesquest_shipquest_csv',
    name:'GamesQuest / ShipQuest CSV',
    partner:'GamesQuest',
    mode:'CSV/XLS hub export',
    region:'UK/EU tabletop',
    cadence:'Campaign fulfillment wave',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order Number','order_id'], ['Name','full_name'], ['Email','email'], ['Phone','phone'],
      ['Address Line 1','address_line1'], ['Address Line 2','address_line2'], ['City','city'], ['County/State','state'],
      ['Postcode','postal_code'], ['Country Code','country'], ['SKU','sku'], ['Item Name','product_name'], ['Quantity','quantity']
    ],
  },
  {
    id:'spiral_galaxy_csv',
    name:'Spiral Galaxy CSV',
    partner:'Spiral Galaxy Games',
    mode:'CSV/XLS hub export',
    region:'UK/EU tabletop',
    cadence:'Campaign fulfillment wave',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['Order ID','order_id'], ['Recipient Name','full_name'], ['Email','email'], ['Phone','phone'],
      ['Address 1','address_line1'], ['Address 2','address_line2'], ['Town/City','city'], ['County','state'],
      ['Postcode','postal_code'], ['Country','country'], ['Product SKU','sku'], ['Product Name','product_name'], ['Qty','quantity']
    ],
  },
  {
    id:'shippo_csv',
    name:'Shippo Upload',
    partner:'Shipping aggregator',
    mode:'CSV upload',
    region:'Label workflow',
    cadence:'Per label batch',
    required:['full_name','address_line1','city','postal_code','country'],
    mapping:[
      ['Name','full_name'], ['Company','company'], ['Street1','address_line1'], ['Street2','address_line2'], ['City','city'],
      ['State','state'], ['Zip','postal_code'], ['Country','country'], ['Phone','phone'], ['Email','email'],
      ['OrderId','order_id'], ['SKU','sku'], ['Quantity','quantity']
    ],
  },
  {
    id:'easyship_csv',
    name:'Easyship Upload',
    partner:'Shipping aggregator',
    mode:'CSV upload',
    region:'International labels',
    cadence:'Per fulfillment wave',
    required:['order_id','full_name','address_line1','city','country','product_name','quantity'],
    mapping:[
      ['Order Number','order_id'], ['Receiver Name','full_name'], ['Receiver Email','email'], ['Receiver Phone','phone'],
      ['Address Line 1','address_line1'], ['Address Line 2','address_line2'], ['City','city'], ['State','state'],
      ['Postal Code','postal_code'], ['Country','country'], ['Item SKU','sku'], ['Item Description','product_name'], ['Item Quantity','quantity'], ['Currency','currency']
    ],
  },
  {
    id:'amazon_mcf_prep',
    name:'Amazon MCF Prep',
    partner:'Amazon Multi-Channel Fulfillment',
    mode:'CSV/API prep',
    region:'Marketplace fulfillment',
    cadence:'Per fulfillment batch',
    required:['order_id','full_name','address_line1','city','postal_code','country','sku','quantity'],
    mapping:[
      ['MerchantFulfillmentOrderId','order_id'], ['DisplayableOrderId','source_id'], ['DisplayableOrderDate','order_date'],
      ['DisplayableOrderComment','product_name'], ['FulfillmentAction','blank'], ['ShipToName','full_name'],
      ['ShipToAddressLine1','address_line1'], ['ShipToAddressLine2','address_line2'], ['ShipToCity','city'],
      ['ShipToStateOrRegion','state'], ['ShipToPostalCode','postal_code'], ['ShipToCountryCode','country'],
      ['ShipToPhone','phone'], ['SellerSku','sku'], ['Quantity','quantity']
    ],
  },
  {
    id:'shipbob_api_shape',
    name:'ShipBob API Prep',
    partner:'3PL/WMS',
    mode:'API shape preview',
    region:'Warehouse routing',
    cadence:'Backend integration needed',
    required:['order_id','full_name','address_line1','city','country','sku','quantity'],
    mapping:[
      ['reference_id','order_id'], ['recipient.name','full_name'], ['recipient.email','email'], ['recipient.phone_number','phone'],
      ['recipient.address.address1','address_line1'], ['recipient.address.address2','address_line2'],
      ['recipient.address.city','city'], ['recipient.address.state','state'],
      ['recipient.address.zip_code','postal_code'], ['recipient.address.country','country'],
      ['products.reference_id','sku'], ['products.name','product_name'], ['products.quantity','quantity']
    ],
  },
];

const DATE_FORMATS = [
  { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY' },
  { value: 'MM-DD-YYYY', label: 'MM-DD-YYYY' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
];

const formatDate = (iso, fmt = 'DD-MM-YYYY') => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  switch (fmt) {
    case 'DD-MM-YYYY': return `${d}-${m}-${y}`;
    case 'MM-DD-YYYY': return `${m}-${d}-${y}`;
    default:           return iso;
  }
};
const isPlaceholderValue = value => ['n/a', 'na', 'not applicable', 'none', 'null', 'undefined'].includes(String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase());
const cleanCity = c => c && !isPlaceholderValue(c) ? c.replace(/\s+\d+$/, '').trim() : '';
const EDITED_ORDER_COMPARE_FIELDS = [
  'date', 'first_name', 'last_name', 'email', 'phone', 'address_line1',
  'city', 'state', 'postal_code', 'country', 'product', 'product_id', 'qty',
  'amount', 'currency',
];
const comparableOrderValue = value => value === null || value === undefined ? '' : String(value).trim();
const isEditedOrder = order => {
  if (!order?.original_order_json) return false;
  try {
    const original = JSON.parse(order.original_order_json);
    return EDITED_ORDER_COMPARE_FIELDS.some(field => comparableOrderValue(order[field]) !== comparableOrderValue(original[field]));
  } catch {
    return true;
  }
};

// ─── API HELPER ────────────────────────────────────────────────
const api = async (method, path, body, options = {}) => {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'same-origin',
  };
  if (options.signal) opts.signal = options.signal;
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

let authenticatorQrLoadPromise = null;
const ensureAuthenticatorQrGenerator = () => {
  if (typeof window.qrcode === 'function' || window.QRCode?.toDataURL) return Promise.resolve();
  if (!authenticatorQrLoadPromise) {
    authenticatorQrLoadPromise = loadExternalScript('qrcode-generator-loader', '/assets/vendor/qrcode-generator/qrcode-1.4.4.min.js?v=20260519-local-icons')
      .catch(error => {
        authenticatorQrLoadPromise = null;
        throw error;
      });
  }
  return authenticatorQrLoadPromise;
};

const buildAuthenticatorQrDataUrl = async otpauthUrl => {
  await ensureAuthenticatorQrGenerator();

  const qrFactory = window.qrcode;
  if (typeof qrFactory === 'function') {
    const qr = qrFactory(0, 'M');
    qr.addData(otpauthUrl);
    qr.make();
    return qr.createDataURL(6, 2);
  }

  const legacyGenerator = window.QRCode;
  if (legacyGenerator?.toDataURL) {
    try {
      const maybePromise = legacyGenerator.toDataURL(otpauthUrl, { errorCorrectionLevel:'M', margin:2, width:260 });
      if (typeof maybePromise === 'string') return maybePromise;
      if (maybePromise?.then) return maybePromise;
    } catch {}
    return new Promise((resolve, reject) => {
      legacyGenerator.toDataURL(otpauthUrl, { errorCorrectionLevel:'M', margin:2, width:260 }, (err, url) => {
        if (err || !url) reject(err || new Error('QR code render failed'));
        else resolve(url);
      });
    });
  }

  return Promise.reject(new Error('QR code generator unavailable'));
};

// Two-step sign-in, set up and changed in place. Used in Settings and in the admin portal.
const TwoFactorSettingsPanel = ({ user, onUserChange, apiClient = api }) => {
  const [status, setStatus] = useState({
    enabled:!!user?.twoFactorEnabled,
    recoveryCodesRemaining:user?.recoveryCodesRemaining || 0,
  });
  const [open, setOpen] = useState(false);
  const [setup, setSetup] = useState(null);
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    apiClient('GET', '/api/auth/2fa/status').then(({ ok, data }) => { if (ok) setStatus(data); });
  }, [apiClient]);

  useEffect(() => {
    setQr('');
    if (!setup?.otpauthUrl) return undefined;
    let active = true;
    buildAuthenticatorQrDataUrl(setup.otpauthUrl).then(url => { if (active) setQr(url); }).catch(() => {});
    return () => { active = false; };
  }, [setup?.otpauthUrl]);

  const request = async (path, body) => {
    setBusy(true);
    setMessage(null);
    const { ok, data } = await apiClient('POST', `/api/auth/2fa/${path}`, body);
    setBusy(false);
    if (!ok) setMessage({ ok:false, text:data?.error || 'That did not work. Try again.' });
    return ok ? data || {} : null;
  };
  const close = () => {
    setOpen(false);
    setSetup(null);
    setCode('');
    setUseRecovery(false);
    setRecoveryCodes([]);
  };
  const changed = async (next, text) => {
    setStatus(next);
    setCode('');
    setMessage({ ok:true, text });
    await onUserChange?.();
  };

  const begin = async () => {
    const data = await request('setup', {});
    if (!data) return;
    setSetup(data);
    setOpen(true);
  };
  const confirmSetup = async event => {
    event.preventDefault();
    const data = await request('confirm', { code });
    if (!data) return;
    const codes = data.recoveryCodes || [];
    setSetup(null);
    setRecoveryCodes(codes);
    await changed({ enabled:true, recoveryCodesRemaining:data.recoveryCodesRemaining || codes.length }, 'Two-step sign-in is on, for every Omnifill sign-in.');
  };
  const proof = () => useRecovery ? { recoveryCode:code.trim() } : { code };
  const newCodes = async () => {
    const data = await request('recovery-codes', proof());
    if (!data) return;
    const codes = data.recoveryCodes || [];
    setRecoveryCodes(codes);
    await changed({ ...status, recoveryCodesRemaining:data.recoveryCodesRemaining || codes.length }, 'The older codes no longer work.');
  };
  const turnOff = async () => {
    if (!await request('disable', proof())) return;
    close();
    await changed({ enabled:false, recoveryCodesRemaining:0 }, 'Two-step sign-in is off.');
  };

  const codeField = (label, recovery) => (
    <label className="of-label">{label}
      <input
        className="of-field is-medium"
        value={code}
        inputMode={recovery ? undefined : 'numeric'}
        autoComplete="one-time-code"
        onChange={event => setCode(recovery ? event.target.value.toUpperCase() : event.target.value.replace(/\D/g, '').slice(0, 6))}
      />
    </label>
  );
  const codeReady = useRecovery ? !!code.trim() : code.length === 6;

  return (
    <div className="of-setup">
      <div className="of-row">
        <ShieldCheck size={20} strokeWidth={1.8}/>
        <div className="of-row-text">
          <div className="of-strong">Two-step sign-in</div>
          <p>{status.enabled ? `On. ${status.recoveryCodesRemaining ?? 0} recovery codes left.` : 'Asks for a code from your phone after the password.'}</p>
        </div>
        {status.enabled && <span className="of-ok">On</span>}
        {open || status.enabled
          ? <OfLink disabled={busy} onClick={open ? close : () => { setMessage(null); setOpen(true); }}>{open ? 'Close' : 'Change'}</OfLink>
          : <OfButton disabled={busy} onClick={begin}>Turn on</OfButton>}
      </div>
      {message && <p className={message.ok ? 'of-ok' : 'of-bad'} role={message.ok ? 'status' : 'alert'}>{message.text}</p>}
      {open && recoveryCodes.length > 0 && (
        <div className="of-setup-body">
          <p>Save these recovery codes somewhere safe. Each one signs you in once if you lose your phone. They are shown only now.</p>
          <pre className="of-code">{recoveryCodes.join('\n')}</pre>
          <div><OfButton primary onClick={close}>I saved them</OfButton></div>
        </div>
      )}
      {open && setup && (
        <form className="of-setup-body" onSubmit={confirmSetup}>
          <p>Scan this with Google Authenticator or a similar app.</p>
          {qr && <img src={qr} width="180" height="180" alt="Code to scan with your authenticator app"/>}
          <p className="of-muted">Cannot scan? Type this key into the app: <code className="of-code">{setup.secret}</code></p>
          {codeField('Code from the app', false)}
          <div><OfButton primary type="submit" disabled={busy || code.length !== 6}>Turn on</OfButton></div>
        </form>
      )}
      {open && status.enabled && !recoveryCodes.length && !setup && (
        <div className="of-setup-body">
          {codeField(useRecovery ? 'Recovery code' : 'Code from your app', useRecovery)}
          <div className="of-inline is-wide">
            <OfButton disabled={busy || !codeReady} onClick={newCodes}>Get new recovery codes</OfButton>
            <OfButton danger disabled={busy || !codeReady} onClick={turnOff}>Turn off</OfButton>
            <button type="button" className="of-link" onClick={() => { setUseRecovery(!useRecovery); setCode(''); }}>{useRecovery ? 'Use the app instead' : 'Use a recovery code'}</button>
          </div>
        </div>
      )}
    </div>
  );
};

const loadExternalScript = (id, src) => new Promise((resolve, reject) => {
  if (document.getElementById(id)) {
    const existing = document.getElementById(id);
    if (existing.dataset.loaded === 'true') resolve();
    else {
      existing.addEventListener('load', () => resolve(), { once:true });
      existing.addEventListener('error', () => reject(new Error(`Could not load ${src}`)), { once:true });
    }
    return;
  }
  const script = document.createElement('script');
  script.id = id;
  script.src = src;
  script.async = true;
  script.onload = () => {
    script.dataset.loaded = 'true';
    resolve();
  };
  script.onerror = () => reject(new Error(`Could not load ${src}`));
  document.head.appendChild(script);
});

let chartJsLoadPromise = null;
const loadChartJs = () => {
  if (window.Chart) return Promise.resolve();
  if (!chartJsLoadPromise) {
    chartJsLoadPromise = loadExternalScript('chartjs-loader', '/assets/vendor/chartjs/chart-4.5.1.umd.min.js?v=20260519-local-runtime');
  }
  return chartJsLoadPromise;
};

// ─── SHARED COMPONENTS ─────────────────────────────────────────
const Logo = ({ size = 20, suffix = "" }) => (
  <div style={{ display:"flex", alignItems:"center", gap:8, userSelect:"none" }}>
    <img src="/assets/logo.webp" alt="" style={{ width: size + 8, height: size + 8, objectFit:"contain" }}/>
    <span style={{ fontSize: size, fontWeight: 800, letterSpacing: "-0.5px", lineHeight:1 }}>
      <span style={{ color:"#73D04B" }}>Omni</span>
      <span style={{ color:"#006FDD" }}>fill</span>
    </span>
    {suffix ? <span style={{ color:"#D1D5DB", fontSize:Math.max(11, size - 5), fontWeight:800, letterSpacing:0, lineHeight:1, textTransform:"lowercase" }}>{suffix}</span> : null}
  </div>
);

const DashboardLoader = () => (
  <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #F8F9FA 52%, #EEF6FF 100%)', color:'#1A1A2E' }}>
    <div className="dashboard-loader-logo" style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:18, animation:'logoDropIn 560ms cubic-bezier(0.16, 1, 0.3, 1) both' }}>
      <div className="dashboard-loader-mark" style={{ width:132, height:132, display:'flex', alignItems:'center', justifyContent:'center', animation:'logoPulse 1800ms ease-in-out infinite' }}>
        <img src="/assets/logo-loader.webp" alt="" decoding="async" style={{ width:122, height:122, objectFit:'contain' }}/>
      </div>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
        <div style={{ fontSize:24, fontWeight:800, lineHeight:1, userSelect:'none' }}>
          <span style={{ color:'#73D04B' }}>Omni</span>
          <span style={{ color:'#006FDD' }}>fill</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:5 }} aria-label="Loading dashboard" role="status">
          {[0, 1, 2].map(i => (
            <span
              key={i}
              className="dashboard-loader-dot"
              style={{ width:6, height:6, borderRadius:'50%', background:i === 1 ? '#73D04B' : '#006FDD', animation:`loadingDot 920ms ease-in-out ${i * 120}ms infinite` }}
            />
          ))}
        </div>
      </div>
    </div>
  </div>
);

const SkeletonPill = ({ width = 54, height = 18, style = {} }) => (
  <span
    className="skeleton-pill"
    aria-hidden="true"
    style={{
      display:'inline-block',
      width,
      height,
      borderRadius:999,
      verticalAlign:'middle',
      ...style,
    }}
  />
);

const normalizeDashboardOrderStatus = status => {
  const normalized = String(status || 'paid').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (normalized === 'pending') return 'paid';
  if (normalized === 'fulfilled') return 'routed';
  if (['ignored', 'passed', 'pass', 'skip', 'skipped', 'refund', 'refunded', 'void', 'voided', 'canceled', 'cancelled'].includes(normalized)) return 'ignored';
  return normalized;
};

const isIgnoredDashboardOrder = order => normalizeDashboardOrderStatus(order?.status) === 'ignored';

// "fulfilled" is an old hand-set mark. It still means the order is done.
const isSentOrder = order => normalizeDashboardOrderStatus(order?.status) === 'routed' || Boolean(order?.fulfilled);

// The server decides what holds an order back. Only a status just changed on this
// screen can be newer than its answer.
const orderReviewIssues = order => {
  if (isIgnoredDashboardOrder(order)) return [];
  const issues = Array.isArray(order?.review_issues) ? order.review_issues : [];
  // A sent order only comes back when its money went back to the customer.
  if (isSentOrder(order)) return order.refund_alert ? issues.filter(issue => issue.type === 'refund_sent') : [];
  if (normalizeDashboardOrderStatus(order?.status) !== 'problem') return issues.filter(issue => issue.type !== 'status');
  if (issues.some(issue => issue.type === 'status' || issue.type === 'duplicate')) return issues;
  return [...issues, { type:'status', label:'On hold', detail:'You put it on hold.' }];
};

const orderStateOf = order => {
  if (isIgnoredDashboardOrder(order)) return 'ignored';
  if (orderReviewIssues(order).length) return 'review';
  return isSentOrder(order) ? 'sent' : 'ready';
};


const COUNTRY_CODE_BY_NAME = {
  'united states': 'US', 'usa': 'US', 'us': 'US', 'u.s.': 'US', 'u.s.a.': 'US',
  'united kingdom': 'GB', 'uk': 'GB', 'great britain': 'GB', 'england': 'GB',
  'canada': 'CA', 'australia': 'AU', 'new zealand': 'NZ',
  'germany': 'DE', 'france': 'FR', 'spain': 'ES', 'italy': 'IT', 'netherlands': 'NL',
  'belgium': 'BE', 'sweden': 'SE', 'norway': 'NO', 'denmark': 'DK', 'finland': 'FI',
  'ireland': 'IE', 'switzerland': 'CH', 'austria': 'AT', 'poland': 'PL',
  'portugal': 'PT', 'japan': 'JP', 'china': 'CN', 'hong kong': 'HK', 'singapore': 'SG',
  'south korea': 'KR', 'korea': 'KR', 'india': 'IN', 'mexico': 'MX', 'brazil': 'BR',
};
const countryCodeFromValue = value => {
  const raw = String(value || '').trim();
  if (/^[A-Za-z]{2}$/.test(raw)) return raw.toUpperCase();
  if (/^[A-Za-z]{3}$/.test(raw) && raw.toUpperCase() === 'USA') return 'US';
  return COUNTRY_CODE_BY_NAME[raw.toLowerCase()] || '';
};
const countryFlagSrc = value => {
  const code = countryCodeFromValue(value);
  return code ? `/assets/circle-flags/flags/${code.toLowerCase()}.svg` : '';
};
const countryName = value => {
  const raw = String(value || '').trim();
  if (!raw) return 'Unknown';
  const code = countryCodeFromValue(raw);
  if (raw.length <= 3 && code) return code;
  return raw;
};
const countryDisplayName = value => {
  const code = countryCodeFromValue(value);
  if (!code) return countryName(value);
  try {
    return new Intl.DisplayNames(['en'], { type:'region' }).of(code) || code;
  } catch {
    return code;
  }
};

const saveTextFile = (text, filename) => {
  const url = URL.createObjectURL(new Blob([text], { type:'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const exportTime = value => {
  const date = new Date(`${String(value || '').replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
};

const formatMoneyCompact = (value, currency = 'usd') => {
  const sym = { usd: '$', eur: '€', gbp: '£', cad: 'C$', aud: 'A$' };
  const cur = (currency || 'usd').toLowerCase();
  const prefix = sym[cur] || `${cur.toUpperCase()} `;
  const n = Number.isFinite(value) ? value : 0;
  return prefix + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const parseOrderDate = (order) => {
  if (!order) return null;
  const date = String(order.date || '').trim();
  const created = String(order.created_at || '').trim();
  const today = new Date().toISOString().slice(0, 10);
  const raw = date === today && created ? created : (date || created);
  if (!raw) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? `${raw}T00:00:00`
    : /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
      ? `${raw.replace(' ', 'T')}Z`
      : raw.replace(' ', 'T');
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseOrderSeenDate = (order) => {
  if (!order) return null;
  const created = String(order.created_at || '').trim();
  const raw = created || String(order.date || '').trim();
  if (!raw) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? `${raw}T00:00:00`
    : /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
      ? `${raw.replace(' ', 'T')}Z`
      : raw.replace(' ', 'T');
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const timeAgo = (date, now = new Date()) => {
  if (!date) return 'date unknown';
  const seconds = Math.max(0, Math.floor((now - date) / 1000));
  if (seconds < 45) return 'just now';
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  const [name, size] = units.find(([, size]) => seconds >= size) || ['minute', 60];
  const count = Math.floor(seconds / size);
  return `${count} ${name}${count === 1 ? '' : 's'} ago`;
};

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
