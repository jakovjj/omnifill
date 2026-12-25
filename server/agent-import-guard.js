// A new order must carry a price and payment status somebody actually stated. Models
// tend to fill gaps with 0 or "paid", so the chat makes them quote where each came from
// and checks the quote here.

const FREE_WORDS = /\b(free|gift|gifted|sample|replacement|no charge|complimentary|gratis|besplatno|zero|0)\b/i;

const normalize = value => String(value || '').toLowerCase().replace(/[\u2018\u2019\u201C\u201D"'`]/g, '').replace(/[ \t\r]*\n[ \t\r]*/g, ' ').replace(/\s+/g, ' ').trim();

const IMPORT_GUARD_ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: true,
  required: ['amount', 'currency', 'status', 'price_quote', 'payment_quote', 'items'],
  properties: {
    amount: { type: 'number', description: 'Order total. 0 only if the user or file says it is free.' },
    currency: { type: 'string', description: 'Three-letter currency code' },
    status: { type: 'string', enum: ['paid', 'problem'] },
    price_quote: { type: 'string', description: 'Exact words from the user, file, or image that state the price. Leave empty if none do.' },
    payment_quote: { type: 'string', description: 'Exact words from the user, file, or image that say the order is paid or not. Leave empty if none do.' },
    first_name: { type: 'string' },
    last_name: { type: 'string' },
    company: { type: 'string', description: 'Company at the delivery address, only if one is stated' },
    email: { type: 'string' },
    phone: { type: 'string' },
    address_line1: { type: 'string' },
    address_line2: { type: 'string' },
    city: { type: 'string' },
    state: { type: 'string' },
    postal_code: { type: 'string' },
    country: { type: 'string', description: 'Two-letter code' },
    date: { type: 'string', description: 'YYYY-MM-DD, today if not stated' },
    source_id: { type: 'string', description: 'Order number, only if one is stated. Never ask for it.' },
    items: { type: 'array', items: { type: 'object', additionalProperties: true, properties: { raw_name: { type: 'string' }, sku: { type: 'string' }, quantity: { type: 'integer' }, amount: { type: 'number' } } } },
  },
};

// Models join two quotes, shorten with dots, or add a full stop. Every part must still be there.
const isStatedIn = (quote, sourceText, hasImages = false) => {
  const source = normalize(sourceText);
  const parts = normalize(quote).split(/\.{2,}|\u2026|[;|\n]/).map(part => part.replace(/^[\s.,:()[\]-]+|[\s.,:()[\]-]+$/g, '')).filter(Boolean);
  return parts.length > 0 && (hasImages || parts.every(part => source.includes(part)));
};

// sourceText is everything the user wrote or attached. Text in images cannot be checked,
// so with hasImages the quotes only have to be there.
const checkImportEvidence = (orders, { sourceText = '', hasImages = false } = {}) => {
  const list = Array.isArray(orders) ? orders : [];
  if (!list.length) throw new Error('"orders" needs at least one order');
  const stated = quote => isStatedIn(quote, sourceText, hasImages);
  const missing = new Set();
  const clean = list.map(order => {
    const { price_quote: priceQuote, payment_quote: paymentQuote, ...rest } = order || {};
    const amount = rest.amount === '' || rest.amount == null ? NaN : Number(rest.amount);
    const priceOk = Number.isFinite(amount) && amount >= 0 && stated(priceQuote)
      && (amount > 0 ? /\d/.test(priceQuote) : FREE_WORDS.test(priceQuote));
    if (!priceOk) missing.add('the price');
    if (!/^[a-z]{3}$/i.test(String(rest.currency || '').trim())) missing.add('the currency');
    if (!stated(paymentQuote)) missing.add('whether it is paid');
    return { ...rest, source: rest.source || 'manual' };
  });
  if (missing.size) {
    throw new Error(`Nothing was imported. The user has not stated ${[...missing].join(', ')}. Ask them for exactly that in your reply. Do not guess and do not call this tool again before they answer.`);
  }
  return clean;
};

export { IMPORT_GUARD_ITEM_SCHEMA, checkImportEvidence, isStatedIn };
