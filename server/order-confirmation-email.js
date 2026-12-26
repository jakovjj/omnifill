// Pure payload construction for Brevo order-confirmation emails: money
// formatting (order's real currency, not hardcoded EUR), address escaping,
// and assembling the final Brevo transactional-email request body.

// ISO 4217 exceptions to the default 2-decimal minor unit.
const ZERO_DECIMAL_CURRENCIES = new Set([
  'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg',
  'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf',
]);
const THREE_DECIMAL_CURRENCIES = new Set(['bhd', 'iqd', 'jod', 'kwd', 'omr', 'tnd']);

const currencyDecimalDigits = currencyCode => {
  const code = String(currencyCode || '').toLowerCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
};

export const formatOrderMoney = (amount, currencyCode) => {
  const digits = currencyDecimalDigits(currencyCode);
  const value = Number.parseFloat(amount);
  return (Number.isFinite(value) ? value : 0).toFixed(digits);
};

// Brevo template copy must never hardcode a currency symbol (e.g. "€19.99") —
// orders can be in any currency. These are passed as params instead so the
// template can render `{{ params.currency_symbol }}{{ params.order_total }}`
// (or the pre-combined `*_display` fields below) for whatever currency the
// order actually used.
const PREFIX_SYMBOLS = {
  usd: '$', eur: '€', gbp: '£', jpy: '¥', cny: '¥', inr: '₹', krw: '₩',
  cad: '$', aud: '$', nzd: '$', sgd: '$', hkd: '$', mxn: '$', brl: 'R$',
  ils: '₪', try: '₺', zar: 'R', aed: 'AED ', chf: 'CHF ',
};
const SUFFIX_SYMBOLS = {
  sek: ' kr', nok: ' kr', dkk: ' kr', pln: ' zł', czk: ' Kč', huf: ' Ft',
};

export const currencySymbol = currencyCode => {
  const code = String(currencyCode || '').toLowerCase();
  return PREFIX_SYMBOLS[code] || SUFFIX_SYMBOLS[code] || '';
};

export const formatOrderMoneyDisplay = (amount, currencyCode) => {
  const formatted = formatOrderMoney(amount, currencyCode);
  const code = String(currencyCode || '').toLowerCase();
  if (PREFIX_SYMBOLS[code]) return `${PREFIX_SYMBOLS[code]}${formatted}`;
  if (SUFFIX_SYMBOLS[code]) return `${formatted}${SUFFIX_SYMBOLS[code]}`;
  return `${formatted} ${String(currencyCode || '').toUpperCase()}`;
};

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const addressBodyLines = order => [
  order.addressLine1 || order.address_line1,
  order.addressLine2 || order.address_line2,
  [order.city, order.state, order.postalCode || order.postal_code].filter(Boolean).join(', '),
  order.country,
].filter(Boolean);

export const formatOrderAddressHtml = order => addressBodyLines(order).map(escapeHtml).join('<br>');

// Plain-text lines (no HTML escaping — the target template controls its own
// markup) for templates that render each address line individually, e.g.
// `{% for line in params.address_lines %}`. Leads with the recipient's name,
// unlike formatOrderAddressHtml which is address-body-only.
export const resolveConfirmationAddressLines = order => {
  const name = [order.firstName || order.first_name, order.lastName || order.last_name].filter(Boolean).join(' ');
  return [name, ...addressBodyLines(order)].filter(Boolean);
};

// Legacy/manual orders that never got order_items rows still get one
// confirmation email, built from the order row itself.
export const resolveConfirmationLineItems = (order, items) => {
  if (Array.isArray(items) && items.length) return items;
  if (!order.product) return [];
  return [{
    productId: order.productId ?? order.product_id ?? null,
    sku: order.sku || null,
    displayName: order.product,
    quantity: order.qty || 1,
    amount: order.amount,
    currency: order.currency,
  }];
};

// A buyer types these, and a template may show them as HTML.
const withoutTags = value => String(value ?? '').replace(/[<>]/g, '');

export const buildConfirmationPayload = ({ order, items, config, sender, bccSelf }) => {
  const currency = String(order.currency || 'usd').toUpperCase();
  const firstName = order.firstName || order.first_name || '';
  const customerName = [order.firstName || order.first_name, order.lastName || order.last_name]
    .filter(Boolean).join(' ') || firstName || order.email;

  return {
    sender: { name: sender.name, email: sender.email },
    to: [{ email: order.email, name: customerName }],
    ...(bccSelf ? { bcc: [{ email: bccSelf }] } : {}),
    templateId: config.templateId,
    params: {
      first_name: withoutTags(firstName),
      order_number: order.id ?? order.number,
      items: items.map(item => ({
        name: item.displayName || item.raw_name || item.rawName || item.sku || 'Item',
        qty: item.quantity ?? item.qty ?? 1,
        line_total: formatOrderMoney(item.amount, item.currency || order.currency),
        line_total_display: formatOrderMoneyDisplay(item.amount, item.currency || order.currency),
      })),
      order_total: formatOrderMoney(order.amount, order.currency),
      order_total_display: formatOrderMoneyDisplay(order.amount, order.currency),
      currency,
      currency_symbol: currencySymbol(order.currency),
      address: formatOrderAddressHtml(order),
      address_lines: resolveConfirmationAddressLines(order).map(withoutTags),
      ...config.extraParams,
    },
    tags: ['order-confirmation', order.source, config.matchedSku || 'fallback'].filter(Boolean),
  };
};
