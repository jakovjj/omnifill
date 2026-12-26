// ─── SOURCES SCREEN ────────────────────────────────────────────
const SMART_CSV_SOURCE_OPTIONS = [
  ['manual', 'Manual'],
  ['shopify', 'Shopify'],
  ['woocommerce', 'WooCommerce'],
  ['stripe', 'Stripe'],
  ['paypal', 'PayPal'],
  ['kickstarter', 'Kickstarter'],
  ['indiegogo', 'Indiegogo'],
  ['gamefound', 'Gamefound'],
  ['etsy', 'Etsy'],
  ['adobe_commerce', 'Adobe Commerce'],
];

const SMART_CSV_FIELDS = [
  { key:'source_id', label:'Order number', aliases:['order id', 'order number', 'order #', 'order no', 'id', 'transaction id', 'payment id', 'charge id', 'checkout session id', 'contribution id', 'pledge id', 'backer number', 'invoice id', 'invoice number', 'reference', 'source id'] },
  { key:'date', label:'Order date', aliases:['date', 'order date', 'created at', 'created date', 'created date utc', 'paid at', 'pledged at', 'pledge date', 'backed on', 'time', 'timestamp'] },
  { key:'first_name', label:'First name', aliases:['first name', 'shipping first name', 'ship to first name', 'recipient first name', 'billing first name', 'customer first name', 'contributor first name'] },
  { key:'last_name', label:'Last name', aliases:['last name', 'shipping last name', 'ship to last name', 'recipient last name', 'billing last name', 'customer last name', 'contributor last name'] },
  { key:'full_name', label:'Full name', aliases:['name', 'full name', 'customer name', 'shipping name', 'ship to name', 'recipient', 'recipient name', 'buyer name', 'payer name', 'backer name', 'contributor name'] },
  // Only a whole match: "Company VAT" is not the company, and "Shipping company" can be the carrier.
  { key:'company', label:'Company', exact:true, aliases:['company', 'company name', 'shipping company', 'shipping company name', 'ship to company', 'ship to company name', 'recipient company', 'customer company', 'business name', 'organization', 'organisation', 'billing company', 'billing company name'] },
  { key:'email', label:'Email', aliases:['email', 'email address', 'customer email', 'buyer email', 'payer email', 'from email address', 'billing email', 'ship to email', 'contributor email'] },
  { key:'phone', label:'Phone', aliases:['phone', 'phone number', 'contact phone number', 'shipping phone', 'shipping phone number', 'billing phone', 'billing phone number', 'ship to phone', 'ship to phone number', 'recipient phone', 'recipient phone number'] },
  { key:'address_line1', label:'Street and number', aliases:['address', 'address 1', 'address line 1', 'address_line_1', 'shipping address', 'shipping address 1', 'shipping street', 'shipping street 1', 'street', 'street 1', 'ship to street', 'ship to street 1', 'shipping address line1'] },
  { key:'address_line2', label:'Apartment or floor', aliases:['address 2', 'address line 2', 'address_line_2', 'shipping address 2', 'shipping street 2', 'street 2', 'ship to street 2', 'apartment', 'apt suite', 'billing address 2'] },
  { key:'city', label:'City', aliases:['city', 'shipping city', 'town city', 'town/city', 'ship to city', 'billing city'] },
  { key:'state', label:'State or region', aliases:['state', 'province', 'region', 'state province', 'shipping state', 'shipping province', 'shipping state province', 'ship to state', 'ship to state province', 'province code'] },
  { key:'postal_code', label:'Postal code', aliases:['postal code', 'postcode', 'post code', 'zip', 'zip code', 'shipping zip', 'shipping postal code', 'ship to zip', 'ship to postal code'] },
  { key:'country', label:'Country', aliases:['country', 'country code', 'shipping country', 'shipping country code', 'ship to country', 'billing country', 'country code'] },
  { key:'product', label:'Item', aliases:['product', 'product name', 'item', 'item name', 'item title', 'item description', 'lineitem name', 'line item name', 'description', 'reward', 'reward title', 'reward tier', 'perk', 'perk title', 'pledge tier', 'line_items'] },
  { key:'sku', label:'SKU', aliases:['sku', 'item sku', 'lineitem sku', 'line item sku', 'product sku', 'variant sku', 'item id', 'product id'] },
  { key:'qty', label:'Quantity', aliases:['quantity', 'qty', 'lineitem quantity', 'line item quantity', 'item quantity', 'quantity purchased', 'units'] },
  { key:'amount', label:'Amount', aliases:['amount', 'total', 'order total', 'gross', 'amount funded', 'amount funded usd', 'pledged amount', 'pledge amount', 'total pledge', 'amount charged', 'subtotal', 'lineitem price', 'item price'] },
  { key:'currency', label:'Currency', aliases:['currency', 'currency code', 'presentment currency'] },
  { key:'status', label:'Payment status', aliases:['status', 'payment status', 'financial status', 'order status', 'contribution status', 'pledge status', 'fulfillment status', 'captured'] },
];

const mergeSmartCsvFields = fields => {
  if (!Array.isArray(fields) || !fields.length) return SMART_CSV_FIELDS;
  const byKey = new Map(SMART_CSV_FIELDS.map(field => [field.key, { ...field, aliases:[...field.aliases] }]));
  for (const field of fields) {
    const key = String(field?.key || '').trim();
    if (!key) continue;
    const current = byKey.get(key) || { key, label:field.label || key, aliases:[] };
    byKey.set(key, {
      ...current,
      aliases: [...new Set([...(current.aliases || []), ...(Array.isArray(field.aliases) ? field.aliases : [])])],
    });
  }
  return [
    ...SMART_CSV_FIELDS.map(field => byKey.get(field.key)).filter(Boolean),
    ...[...byKey.values()].filter(field => !SMART_CSV_FIELDS.some(base => base.key === field.key)),
  ];
};

const smartNormalizeText = value => String(value ?? '')
  .replace(/^\uFEFF/, '')
  .trim()
  .toLowerCase()
  .replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const smartCompactText = value => smartNormalizeText(value).replace(/\s+/g, '');

const smartCsvDelimiter = text => {
  const sample = String(text || '').split(/\r?\n/).slice(0, 8).join('\n');
  const candidates = [',', '\t', ';'];
  const counts = candidates.map(delimiter => {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < sample.length; i += 1) {
      const ch = sample[i];
      if (ch === '"') {
        if (inQuotes && sample[i + 1] === '"') i += 1;
        else inQuotes = !inQuotes;
      } else if (ch === delimiter && !inQuotes) {
        count += 1;
      }
    }
    return [delimiter, count];
  });
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
};

const parseSmartDelimited = (text, delimiter = ',') => {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const input = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '"') {
      if (inQuotes && input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      row.push(cell);
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && input[i + 1] === '\n') i += 1;
      row.push(cell);
      if (row.some(value => String(value).trim())) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some(value => String(value).trim())) rows.push(row);
  if (!rows.length) return { headers: [], rows: [] };
  const used = new Map();
  const headers = rows[0].map((header, index) => {
    const base = String(header || `Column ${index + 1}`).trim() || `Column ${index + 1}`;
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    return count ? `${base} ${count + 1}` : base;
  });
  const objects = rows.slice(1).map(values => {
    const obj = {};
    headers.forEach((header, index) => { obj[header] = String(values[index] ?? '').trim(); });
    return obj;
  });
  return { headers, rows: objects };
};

const CARRIER_NAMES = /^(dhl|ups|usps|fedex|gls|dpd|tnt|hermes|evri|royal mail|postnl|packeta|inpost|colissimo|la poste)\b/i;

const smartValueScore = (fieldKey, values) => {
  const nonEmpty = values.map(value => String(value || '').trim()).filter(Boolean);
  if (!nonEmpty.length) return 0;
  if (fieldKey === 'company') return nonEmpty.filter(value => CARRIER_NAMES.test(value)).length > nonEmpty.length / 2 ? -100 : 0;
  if (fieldKey === 'email') return nonEmpty.filter(value => /@/.test(value)).length >= Math.ceil(nonEmpty.length / 2) ? 18 : 0;
  if (fieldKey === 'amount') return nonEmpty.filter(value => /[$\u20AC\u00A3]|\d+[.,]?\d*/.test(value)).length >= Math.ceil(nonEmpty.length / 2) ? 10 : 0;
  if (fieldKey === 'qty') return nonEmpty.filter(value => /^\d+$/.test(value)).length >= Math.ceil(nonEmpty.length / 2) ? 14 : 0;
  if (fieldKey === 'date') return nonEmpty.filter(value => /\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(value)).length >= Math.ceil(nonEmpty.length / 2) ? 12 : 0;
  if (fieldKey === 'currency') return nonEmpty.filter(value => /^[A-Z]{3}$/i.test(value)).length >= Math.ceil(nonEmpty.length / 2) ? 14 : 0;
  if (fieldKey === 'country') return nonEmpty.filter(value => /^[A-Z]{2}$/i.test(value) || /^[A-Za-z][A-Za-z\s.'-]{3,}$/.test(value)).length >= Math.ceil(nonEmpty.length / 2) ? 8 : 0;
  if (fieldKey === 'source_id') return new Set(nonEmpty).size >= Math.ceil(nonEmpty.length * 0.75) ? 8 : 0;
  return 0;
};

const smartHeaderScore = (header, field) => {
  const normalized = smartNormalizeText(header);
  const compact = smartCompactText(header);
  if (!normalized) return 0;
  let best = 0;
  for (const alias of field.aliases) {
    const aliasNorm = smartNormalizeText(alias);
    const aliasCompact = smartCompactText(alias);
    if (!aliasNorm) continue;
    if (compact === aliasCompact) best = Math.max(best, 100);
    else if (field.exact) continue;
    else if (compact.includes(aliasCompact) && aliasCompact.length > 4) best = Math.max(best, 76);
    else if (aliasCompact.includes(compact) && compact.length > 5) best = Math.max(best, 62);
    else {
      const tokens = aliasNorm.split(' ').filter(token => token.length > 2);
      if (tokens.length && tokens.every(token => normalized.includes(token))) best = Math.max(best, 58);
    }
  }
  return best;
};

const SMART_CSV_RECIPIENT_FIELDS = new Set([
  'first_name', 'last_name', 'full_name', 'company', 'phone',
  'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
]);

const smartRecipientHeaderScore = (header, fieldKey) => {
  if (!SMART_CSV_RECIPIENT_FIELDS.has(fieldKey)) return 0;
  const normalized = smartNormalizeText(header);
  if (/\b(shipping|ship to|recipient)\b/.test(normalized)) return 18;
  if (/\b(billing|customer|contributor|payer|buyer|backer)\b/.test(normalized)) return -18;
  return 0;
};

const guessSmartCsvMapping = (headers, rows, fields = SMART_CSV_FIELDS) => {
  const candidates = [];
  for (const field of fields) {
    for (const header of headers) {
      const values = rows.slice(0, 12).map(row => row[header]);
      const rank = smartHeaderScore(header, field) + smartValueScore(field.key, values) + smartRecipientHeaderScore(header, field.key);
      if (rank >= 52) candidates.push({ field:field.key, header, rank, score:Math.min(100, rank) });
    }
  }
  candidates.sort((a, b) => b.rank - a.rank);
  const mapping = {};
  const confidence = {};
  const usedHeaders = new Set();
  const usedFields = new Set();
  for (const candidate of candidates) {
    if (usedHeaders.has(candidate.header) || usedFields.has(candidate.field)) continue;
    mapping[candidate.field] = candidate.header;
    confidence[candidate.field] = candidate.score;
    usedHeaders.add(candidate.header);
    usedFields.add(candidate.field);
  }
  // A billing company does not belong on a parcel to another address.
  if (/billing/i.test(mapping.company || '') && mapping.address_line1 && !/billing/i.test(mapping.address_line1)) delete mapping.company;
  return { mapping, confidence };
};

const guessSmartCsvSource = headers => {
  const normalized = headers.map(smartCompactText).join(' ');
  const has = value => normalized.includes(smartCompactText(value));
  if (has('sale date') && has('ship zipcode')) return 'etsy';
  if (has('lineitem quantity') || has('financial status')) return 'shopify';
  if (has('billing first name') || has('shipping postcode') || has('order total')) return 'woocommerce';
  if (has('transaction id') && (has('gross') || has('balance impact'))) return 'paypal';
  if ((has('charge id') || has('checkout session id')) || (has('created date utc') && has('amount refunded'))) return 'stripe';
  if (has('backer number') || has('reward title')) return 'kickstarter';
  if (has('contribution id') || has('perk title')) return 'indiegogo';
  if (has('total pledge') || has('pledge tier')) return 'gamefound';
  return 'manual';
};

const smartMoneyAmount = value => {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const cleaned = raw
    .replace(/[^\d,.-]/g, '')
    .replace(/,(?=\d{3}\b)/g, '')
    .replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed.toFixed(2) : null;
};

const smartCurrencyFrom = (currencyValue, amountValue) => {
  const explicit = String(currencyValue || '').trim();
  if (/^[A-Za-z]{3}$/.test(explicit)) return explicit.toLowerCase();
  const raw = String(amountValue || '');
  if (raw.includes('\u20AC')) return 'eur';
  if (raw.includes('\u00A3')) return 'gbp';
  if (raw.includes('$')) return 'usd';
  return 'usd';
};

const smartNormalizeDate = value => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const iso = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  const us = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (us) {
    const year = us[3].length === 2 ? `20${us[3]}` : us[3];
    return `${year}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
  }
  return raw.split(/[T ]/)[0];
};

const splitSmartName = fullName => {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  return { firstName:parts[0] || '', lastName:parts.slice(1).join(' ') || '' };
};

// "Pending" in a column about shipping says nothing about the money.
const smartStatusFrom = (header, value) => (
  !value || (/fulfil|shipping|shipment|delivery/i.test(header) && /^(pending|on[ _-]?hold|no|false)$/i.test(value)) ? 'paid' : value
);

// A quantity written as 0 means nothing to send. An empty one means one piece.
const isNothingToSend = quantity => /^0+([.,]0+)?$/.test(String(quantity ?? '').trim());

const smartOrdersFromRows = (rows, mapping, source) => {
  const valueFor = (row, key) => {
    const header = mapping[key];
    return header ? String(row[header] ?? '').trim() : '';
  };
  const grouped = new Map();
  rows.forEach((row, index) => {
    if (isNothingToSend(valueFor(row, 'qty'))) return;
    const rawId = valueFor(row, 'source_id') || `row-${index + 1}`;
    const sourceId = `${source || 'manual'}-${rawId}`.replace(/\s+/g, '-');
    const fullName = valueFor(row, 'full_name');
    const split = splitSmartName(fullName);
    const firstName = valueFor(row, 'first_name') || split.firstName;
    const lastName = valueFor(row, 'last_name') || split.lastName;
    const amountRaw = valueFor(row, 'amount');
    const currencyRaw = valueFor(row, 'currency');
    const productName = normalizeProductName(valueFor(row, 'product')) || normalizeProductName(valueFor(row, 'sku'));
    const quantity = Math.max(1, Number.parseInt(valueFor(row, 'qty') || '1', 10) || 1);
    const currency = smartCurrencyFrom(currencyRaw, amountRaw);
    const item = {
      sourceItemId: `${sourceId}-${index + 1}`,
      raw_name: productName,
      sku: valueFor(row, 'sku') || null,
      quantity,
      amount: smartMoneyAmount(amountRaw),
      currency,
    };
    if (!grouped.has(sourceId)) {
      grouped.set(sourceId, {
        source_id: sourceId,
        source,
        date: smartNormalizeDate(valueFor(row, 'date')),
        firstName,
        lastName,
        company: valueFor(row, 'company') || null,
        email: valueFor(row, 'email') || null,
        phone: valueFor(row, 'phone') || null,
        addressLine1: valueFor(row, 'address_line1') || null,
        addressLine2: valueFor(row, 'address_line2') || null,
        city: cleanCity(valueFor(row, 'city')) || null,
        state: valueFor(row, 'state') || null,
        postalCode: valueFor(row, 'postal_code') || null,
        country: valueFor(row, 'country') || null,
        product: productName || null,
        qty: quantity,
        amount: smartMoneyAmount(amountRaw),
        currency,
        status: smartStatusFrom(mapping.status, valueFor(row, 'status')),
        rawJson: { smartCsv: true, source, rowNumber: index + 1, row, mapping },
        items: [],
      });
    }
    const order = grouped.get(sourceId);
    if (item.raw_name || item.sku) order.items.push(item);
  });
  return [...grouped.values()].map(order => ({
    ...order,
    items: order.items.length ? order.items : null,
  }));
};

// Kickstarter, Indiegogo and Gamefound files keep their column names, so they need no matching.
const campaignColumn = (row, ...names) => {
  const keys = Object.keys(row);
  for (const name of names) {
    const found = keys.find(key => key.toLowerCase() === name.toLowerCase());
    if (found !== undefined && row[found] !== '') return row[found];
  }
  return '';
};
const campaignColumnLike = (row, ...parts) => {
  const keys = Object.keys(row);
  for (const part of parts) {
    const found = keys.find(key => key.toLowerCase().includes(part));
    if (found !== undefined && row[found] !== '') return row[found];
  }
  return '';
};

const CAMPAIGN_ORDER_FROM_ROW = {
  kickstarter: (row, idx) => {
    const name      = campaignColumn(row, 'Shipping Name', 'Backer Name', 'Name', 'Full Name');
    const parts     = name.trim().split(/\s+/);
    const firstName = parts[0] || '';
    const lastName  = parts.slice(1).join(' ') || '';
    const amountRaw = campaignColumn(row, 'Pledged Amount (USD)', 'Pledged Amount', 'Amount (USD)', 'Pledge Amount (USD)', 'Pledge Amount', 'Amount', 'Total')
      || campaignColumnLike(row, 'pledge amount', 'pledged amount', 'amount');
    const dateRaw   = campaignColumn(row, 'Pledged At', 'Pledge Date', 'Backed On', 'Created At', 'Date')
      || campaignColumnLike(row, 'pledged at', 'backed at', 'backed on', 'pledge date');
    const rawId     = campaignColumn(row, 'Backer UID', 'Pledge ID', 'Backer Number', 'ID');
    const amountStr = amountRaw.replace(/[^0-9.]/g, '');
    const parsed    = parseFloat(amountStr);
    const amountKey = Object.keys(row).find(k => /pledge.?amount|pledged.?amount/i.test(k)) || '';
    const currMatch = amountKey.match(/\(([A-Z]{3})\)/i);
    const currency  = currMatch ? currMatch[1].toLowerCase() : 'usd';
    return {
      source_id:    rawId ? `ks-${rawId}` : `ks-row-${idx + 1}`,
      source:       'kickstarter',
      firstName,
      lastName,
      company:      campaignColumn(row, 'Shipping Company', 'Company', 'Company Name'),
      email:        campaignColumn(row, 'Email', 'Email Address'),
      addressLine1: campaignColumn(row, 'Shipping Address 1', 'Shipping Address', 'Address 1', 'Address'),
      addressLine2: campaignColumn(row, 'Shipping Address 2', 'Address 2'),
      city:         cleanCity(campaignColumn(row, 'Shipping City', 'City')),
      state:        campaignColumn(row, 'Shipping State', 'Shipping State/Province', 'State', 'Province', 'Region'),
      postalCode:   campaignColumn(row, 'Shipping Postal Code', 'Shipping Zip', 'Postal Code', 'Zip'),
      country:      campaignColumn(row, 'Shipping Country Code', 'Shipping Country', 'Country Code', 'Country'),
      product:      campaignColumn(row, 'Reward Title', 'Reward', 'Product', 'Item'),
      qty:          1,
      amount:       isNaN(parsed) ? null : parsed.toFixed(2),
      currency,
      status:       campaignColumn(row, 'Pledge Status', 'Payment Status', 'Status') || campaignColumnLike(row, 'status') || 'paid',
      phone:        campaignColumn(row, 'Shipping Phone Number', 'Shipping Phone', 'Phone Number', 'Phone') || campaignColumnLike(row, 'phone') || null,
      date:         smartNormalizeDate(dateRaw),
    };
  },
  indiegogo: (row, idx) => {
    const firstName = campaignColumn(row, 'Ship To First Name', 'Contributor First Name', 'First Name');
    const lastName  = campaignColumn(row, 'Ship To Last Name',  'Contributor Last Name',  'Last Name');
    const combined  = (!firstName && !lastName)
      ? (campaignColumn(row, 'Ship To Name', 'Contributor Name', 'Backer Name', 'Name') || '').trim() : '';
    const parts     = combined.split(/\s+/);
    const first     = firstName || parts[0] || '';
    const last      = lastName  || parts.slice(1).join(' ') || '';
    const amountRaw = campaignColumn(row, 'Amount Funded (USD)', 'Amount Funded', 'Perk Amount', 'Amount', 'Total')
      || campaignColumnLike(row, 'amount funded', 'perk amount', 'amount');
    const dateRaw   = campaignColumn(row, 'Order Date', 'Created At', 'Date')
      || campaignColumnLike(row, 'order date', 'created at');
    const rawId     = campaignColumn(row, 'Contribution ID', 'Order ID', 'ID');
    const amountStr = amountRaw.replace(/[^0-9.]/g, '');
    const parsed    = parseFloat(amountStr);
    const amountKey = Object.keys(row).find(k => /amount.?funded|perk.?amount/i.test(k)) || '';
    const currMatch = amountKey.match(/\(([A-Z]{3})\)/i);
    const currency  = currMatch ? currMatch[1].toLowerCase() : 'usd';
    const qty       = parseInt(campaignColumn(row, 'Quantity', 'Qty') || '1', 10) || 1;
    return {
      source_id:    rawId ? `ig-${rawId}` : `ig-row-${idx + 1}`,
      source:       'indiegogo',
      firstName:    first,
      lastName:     last,
      company:      campaignColumn(row, 'Ship To Company', 'Shipping Company', 'Company', 'Company Name'),
      email:        campaignColumn(row, 'Email', 'Contributor Email', 'Ship To Email'),
      phone:        campaignColumn(row, 'Ship To Phone', 'Phone'),
      addressLine1: campaignColumn(row, 'Ship To Street 1', 'Ship To Street', 'Shipping Address', 'Address 1', 'Address'),
      addressLine2: campaignColumn(row, 'Ship To Street 2', 'Shipping Address 2', 'Address 2'),
      city:         campaignColumn(row, 'Ship To City', 'City'),
      state:        campaignColumn(row, 'Ship To State', 'Ship To State/Province', 'State', 'Province', 'Region'),
      postalCode:   campaignColumn(row, 'Ship To Zip', 'Ship To Postal Code', 'Postal Code', 'Zip'),
      country:      campaignColumn(row, 'Ship To Country', 'Country Code', 'Country'),
      product:      campaignColumn(row, 'Perk Title', 'Perk', 'Reward', 'Tier'),
      qty,
      amount:       isNaN(parsed) ? null : parsed.toFixed(2),
      currency,
      status:       campaignColumn(row, 'Contribution Status', 'Order Status', 'Payment Status', 'Status') || campaignColumnLike(row, 'status') || 'paid',
      date:         smartNormalizeDate(dateRaw),
    };
  },
  gamefound: (row, idx) => {
    const firstName = campaignColumn(row, 'First name', 'First Name');
    const lastName  = campaignColumn(row, 'Last name',  'Last Name');
    const combined  = (!firstName && !lastName)
      ? (campaignColumn(row, 'Backer name', 'Name', 'Full Name') || '').trim() : '';
    const parts     = combined.split(/\s+/);
    const first     = firstName || parts[0] || '';
    const last      = lastName  || parts.slice(1).join(' ') || '';
    const amountRaw = campaignColumn(row, 'Total pledge', 'Pledge amount', 'Amount charged', 'Amount', 'Total')
      || campaignColumnLike(row, 'total pledge', 'pledge amount', 'amount charged', 'amount');
    const dateRaw   = campaignColumn(row, 'Order date', 'Pledged at', 'Pledge date', 'Date')
      || campaignColumnLike(row, 'order date', 'pledged at', 'pledge date');
    const rawId     = campaignColumn(row, 'Order #', 'Order number', 'Backer number', 'ID');
    const amountStr = amountRaw.replace(/[^0-9.]/g, '');
    const parsed    = parseFloat(amountStr);
    const amountKey = Object.keys(row).find(k => /total.?pledge|pledge.?amount|amount.?charged/i.test(k)) || '';
    const currMatch = amountKey.match(/\(([A-Z]{3})\)/i);
    const currency  = currMatch ? currMatch[1].toLowerCase() : 'usd';
    return {
      source_id:    rawId ? `gf-${rawId}` : `gf-row-${idx + 1}`,
      source:       'gamefound',
      firstName:    first,
      lastName:     last,
      company:      campaignColumn(row, 'Shipping company', 'Company', 'Company name'),
      email:        campaignColumn(row, 'Email'),
      phone:        campaignColumn(row, 'Phone'),
      addressLine1: campaignColumn(row, 'Shipping address', 'Street', 'Address', 'Address 1'),
      addressLine2: campaignColumn(row, 'Shipping address 2', 'Street 2', 'Address 2', 'Address line 2'),
      city:         campaignColumn(row, 'City'),
      state:        campaignColumn(row, 'State', 'Province', 'Region'),
      postalCode:   campaignColumn(row, 'ZIP', 'Zip', 'Postal code', 'Post code'),
      country:      campaignColumn(row, 'Country'),
      product:      campaignColumn(row, 'Reward tier', 'Reward', 'Tier', 'Pledge tier'),
      qty:          1,
      amount:       isNaN(parsed) ? null : parsed.toFixed(2),
      currency,
      status:       campaignColumn(row, 'Order status', 'Payment status', 'Status') || campaignColumnLike(row, 'status') || 'paid',
      date:         smartNormalizeDate(dateRaw),
    };
  },
};

// Etsy has one row for every item. Its other file, Orders, has no item names.
const isEtsyItemsFile = headers => ['Order ID', 'Item Name', 'Ship Name'].every(header => headers.includes(header));
const plainText = value => {
  const box = document.createElement('textarea');
  box.innerHTML = value;
  return box.value.trim();
};
const etsyOrdersFromRows = rows => {
  const orders = new Map();
  for (const row of rows) {
    if (!row['Order ID'] || isNothingToSend(row.Quantity)) continue;
    const id = `etsy-${row['Order ID']}`;
    if (!orders.has(id)) {
      const { firstName, lastName } = splitSmartName(plainText(row['Ship Name']));
      orders.set(id, {
        source_id:id,
        source:'etsy',
        date:smartNormalizeDate(row['Sale Date']),
        firstName,
        lastName,
        addressLine1:plainText(row['Ship Address1']),
        addressLine2:plainText(row['Ship Address2']) || null,
        city:cleanCity(plainText(row['Ship City'])),
        state:row['Ship State'] || null,
        postalCode:row['Ship Zipcode'],
        country:row['Ship Country'],
        currency:String(row.Currency || 'usd').toLowerCase(),
        // An order with a shipping date has left already, so no warehouse gets it again.
        status:row['Date Shipped'] ? 'fulfilled' : row['Date Paid'] || !('Date Paid' in row) ? 'paid' : 'unpaid',
        items:[],
      });
    }
    const order = orders.get(id);
    const options = plainText(row.Variations || '');
    order.items.push({
      sourceItemId:row['Transaction ID'] || `${id}-${order.items.length + 1}`,
      raw_name:[plainText(row['Item Name']), options && `(${options})`].filter(Boolean).join(' '),
      sku:row.SKU || null,
      quantity:Math.max(1, Number.parseInt(row.Quantity, 10) || 1),
      amount:smartMoneyAmount(row.Price),
      currency:order.currency,
    });
  }
  return [...orders.values()].map(order => ({
    ...order,
    product:order.items[0].raw_name,
    qty:order.items[0].quantity,
    amount:order.items.reduce((sum, item) => sum + Number(item.amount || 0) * item.quantity, 0).toFixed(2),
  }));
};

// One way in for every file. Known exports are recognised, anything else is matched column by column.
const OrderFileImport = ({ onImported }) => {
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState(null);
  const [mapping, setMapping] = useState({});
  const [columnFields, setColumnFields] = useState(SMART_CSV_FIELDS);
  const [source, setSource] = useState('manual');
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let alive = true;
    api('GET', '/api/ocf/column-aliases').then(({ ok, data }) => {
      if (alive && ok) setColumnFields(mergeSmartCsvFields(data?.fields));
    });
    return () => { alive = false; };
  }, []);

  const handleFile = file => {
    if (!file) return;
    setError('');
    setRows(null);
    if (!/\.(csv|txt|tsv)$/i.test(file.name)) {
      setError('Choose a CSV, TSV or text file. In Excel or Google Sheets, use "Download as CSV".');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = event => {
      const text = decodeAssistantText(new Uint8Array(event.target.result));
      const parsed = parseSmartDelimited(text, smartCsvDelimiter(text));
      if (!parsed.headers.length || !parsed.rows.length) { setError('This file has no orders in it.'); return; }
      const guessed = guessSmartCsvMapping(parsed.headers, parsed.rows, columnFields).mapping;
      const sourceGuess = guessSmartCsvSource(parsed.headers);
      if (sourceGuess === 'shopify' && parsed.headers.includes('Name') && !guessed.source_id) guessed.source_id = 'Name';
      if (sourceGuess === 'etsy' && !isEtsyItemsFile(parsed.headers)) {
        setError('This Etsy file does not say what was bought. In Etsy, choose Order Items as the CSV type and download it again.');
        return;
      }
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(guessed);
      setSource(sourceGuess);
    };
    reader.onerror = () => setError('This file could not be read.');
    reader.readAsArrayBuffer(file);
  };

  const fromCampaign = CAMPAIGN_ORDER_FROM_ROW[source];
  const fromEtsy = source === 'etsy' && isEtsyItemsFile(headers);
  const orders = !rows ? [] : fromEtsy ? etsyOrdersFromRows(rows) : fromCampaign
    ? rows.map(fromCampaign).filter(order => order.source_id || order.email)
    : smartOrdersFromRows(rows, mapping, source);
  const leftOut = !rows || (fromCampaign && !fromEtsy) ? 0 : rows.filter(row => isNothingToSend(fromEtsy ? row.Quantity : row[mapping.qty])).length;
  const canImport = orders.length > 0 && (fromEtsy || fromCampaign || mapping.email || mapping.source_id || mapping.product);

  const runImport = async () => {
    setLoading(true);
    setError('');
    const { ok, data } = await api('POST', '/api/orders/import', { orders });
    setLoading(false);
    if (!ok) { setError(data?.error || 'The import failed. Try again.'); return; }
    setRows(null);
    onImported(data);
  };

  return (
    <div className="of-stack">
      <div
        className={`of-row${dragging ? ' is-dragging' : ''}`}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => { event.preventDefault(); setDragging(false); handleFile(event.dataTransfer.files[0]); }}
      >
        <Upload size={24} strokeWidth={1.8}/>
        <div className="of-row-text">
          <div className="of-strong">{rows ? fileName : 'Match the columns yourself'}</div>
          <p>{rows
            ? `${ofPlural(rows.length, 'row')}, ${ofPlural(headers.length, 'column')}`
            : 'Etsy, Kickstarter, Gamefound and Indiegogo exports are recognised. Other files are matched column by column.'}</p>
        </div>
        <OfButton onClick={() => fileInputRef.current?.click()}>{rows ? 'Choose another' : 'Choose file'}</OfButton>
        <input ref={fileInputRef} type="file" hidden accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" onChange={event => { handleFile(event.target.files[0]); event.target.value = ''; }}/>
      </div>
      {error && <p className="of-bad" role="alert">{error}</p>}
      {rows && (
        <>
          <OfField label="Where these orders come from">
            <select className="of-field is-medium" value={source} onChange={event => setSource(event.target.value)}>
              {SMART_CSV_SOURCE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{value === 'manual' ? 'Somewhere else' : label}</option>)}
            </select>
          </OfField>
          {!fromCampaign && !fromEtsy && (
            <div className="of-stack">
              <h3>Which column is which</h3>
              <div className="of-fields">
                {columnFields.map(field => (
                  <OfField key={field.key} label={field.label}>
                    <select className="of-field" value={mapping[field.key] || ''} onChange={event => setMapping(current => ({ ...current, [field.key]:event.target.value }))}>
                      <option value="">Not in the file</option>
                      {headers.map(header => <option key={header} value={header}>{header}</option>)}
                    </select>
                  </OfField>
                ))}
              </div>
            </div>
          )}
          <div>
            <h3>First orders</h3>
            {leftOut > 0 && <p className="of-muted">{ofPlural(leftOut, 'row')} with quantity 0 left out.</p>}
            <div className="of-scroll">
              <table className="of-table is-file">
                <thead><tr>{['Order', 'Name', 'Email', 'Street', 'City', 'Country', 'Item', 'Quantity', 'Amount'].map(header => <th key={header}>{header}</th>)}</tr></thead>
                <tbody>
                  {orders.slice(0, 5).map((order, index) => (
                    <tr key={index}>
                      <td>{order.source_id}</td>
                      <td>{[order.firstName, order.lastName].filter(Boolean).join(' ')}{order.company && <span className="of-muted of-block">{order.company}</span>}</td>
                      <td>{order.email}</td>
                      <td>{[order.addressLine1, order.addressLine2].filter(Boolean).join(', ')}</td>
                      <td>{order.city}</td>
                      <td>{order.country}</td>
                      <td>{order.product || order.items?.[0]?.sku}</td>
                      <td>{order.qty}</td>
                      <td>{order.amount ? `${order.amount} ${order.currency.toUpperCase()}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="of-inline is-wide">
            <OfButton primary disabled={loading || !canImport} onClick={runImport}>{loading ? 'Importing' : `Import ${ofPlural(orders.length, 'order')}`}</OfButton>
            <OfLink disabled={loading} onClick={() => setRows(null)}>Cancel</OfLink>
            {!canImport && <span className="of-warn">Match at least the order number, the email or the item.</span>}
          </div>
        </>
      )}
    </div>
  );
};

const relativeTime = iso => {
  if (!iso) return '';
  const time = new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(String(iso)) ? iso : `${iso}Z`).getTime();
  if (!Number.isFinite(time)) return '';
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${ofPlural(minutes, 'minute')} ago`;
  if (minutes < 60 * 24) return `${ofPlural(Math.floor(minutes / 60), 'hour')} ago`;
  return `${ofPlural(Math.floor(minutes / 60 / 24), 'day')} ago`;
};

const StoreConnectForm = ({ source, onClose }) => {
  const isShopify = source === 'shopify';
  const cfg = isShopify
    ? {
        name:'Shopify',
        label:'Store domain',
        placeholder:'e.g. coolbrand.myshopify.com',
        helper:'Your own web address, like coolbrand.com, works too.',
        path:'/api/shopify/connect',
        param:'shop',
      }
    : {
        name:'WooCommerce',
        label:'Store URL',
        placeholder:'https://example.com',
        helper:'The public address of your WordPress shop.',
        path:'/api/woocommerce/connect',
        param:'store',
      };
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const submit = e => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError(isShopify ? 'Enter a Shopify store domain.' : 'Enter a WooCommerce store URL.');
      return;
    }
    window.location.href = `${cfg.path}?${cfg.param}=${encodeURIComponent(trimmed)}`;
  };

  return (
    <form className="of-stack" onSubmit={submit}>
      <OfField label={cfg.label}>
        <input className="of-field" autoFocus value={value} placeholder={cfg.placeholder} onChange={event => { setValue(event.target.value); setError(''); }}/>
      </OfField>
      <p className="of-muted">{cfg.helper} You approve access at {cfg.name} and come right back.</p>
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <OfButton primary type="submit">Continue to {cfg.name}</OfButton>
        <OfLink onClick={onClose}>Cancel</OfLink>
      </div>
    </form>
  );
};

// Shopify only gives a shop's orders to an app that belongs to the shop, or to one from its App Store.
const ShopifyOwnAppForm = ({ onConnected, onClose }) => {
  const [values, setValues] = useState({ shop:'', clientId:'', clientSecret:'' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const field = (key, label, props) => (
    <OfField label={label}>
      <input className="of-field" value={values[key]} autoComplete="off" spellCheck={false} {...props} onChange={event => { const { value } = event.target; setValues(current => ({ ...current, [key]:value })); setError(''); }}/>
    </OfField>
  );
  const submit = async event => {
    event.preventDefault();
    if (Object.values(values).some(value => !value.trim())) { setError('Fill in all three fields.'); return; }
    setSaving(true);
    setError('');
    const { ok, data } = await api('POST', '/api/shopify/connect-own-app', values);
    setSaving(false);
    if (ok) onConnected(data);
    else setError(data?.error || 'Shopify could not be connected. Try again.');
  };
  return (
    <form className="of-stack" onSubmit={submit}>
      <p>Shopify asks you to make a small app for your own shop. It takes about five minutes, once.</p>
      <ol style={{ margin:0, paddingLeft:20, display:'grid', gap:8 }}>
        <li>Open the <a href="https://dev.shopify.com/dashboard" target="_blank" rel="noreferrer" style={{ color:'var(--blue)' }}>Shopify Dev Dashboard</a> with your shop’s login. Choose <strong>Create app</strong> and name it Omnifill.</li>
        <li>Under <strong>Scopes</strong>, enter <code>read_orders</code>. Leave the rest as it is, then choose <strong>Create app</strong> and <strong>Release</strong>.</li>
        <li>Open the app’s <strong>Settings</strong>. Next to Protected customer data, choose <strong>Manage</strong>. Select customer data, name, email, phone and address, each with the reason App functionality, and save.</li>
        <li>Open <strong>Overview</strong>, choose <strong>Install app</strong> and pick your shop. The page that opens afterwards is only a placeholder, so you can close it.</li>
        <li>In the app’s <strong>Settings</strong>, copy the Client ID and the Client secret into the fields below.</li>
      </ol>
      <div className="of-fields">
        {field('shop', 'Shop address', { placeholder:'coolbrand.myshopify.com' })}
        {field('clientId', 'Client ID')}
        {field('clientSecret', 'Client secret', { type:'password', autoComplete:'new-password' })}
      </div>
      <p className="of-muted">Omnifill can only read your orders. The secret is stored encrypted and never shown again.</p>
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={saving}>{saving ? 'Connecting' : 'Connect Shopify'}</OfButton>
        <OfLink onClick={onClose}>Cancel</OfLink>
      </div>
    </form>
  );
};

const LIVE_SOURCES = {
  stripe: {
    api:'/api/stripe', account:data => data.accountId, connect:'/api/stripe/connect',
    syncBody:{ mode:'checkout_sessions', force:true },
  },
  paypal: { api:'/api/paypal', account:data => data.email, connect:'/api/paypal/connect', syncBody:{} },
  shopify: { api:'/api/shopify', account:data => data.shop, syncBody:{} },
  woocommerce: { api:'/api/woocommerce', account:data => data.storeUrl, syncBody:{} },
  adobe_commerce: { api:'/api/connectors/adobe-commerce', account:data => data.storeUrl, syncBody:{} },
};
const FILE_ONLY_SOURCES = 'Bring in any other shop with Smart CSV upload, above.';
const sourceLabel = id => PLATFORM_CFG[id]?.label || id;

const AutoSyncForm = ({ settings, onSaved, onClose }) => {
  const shortest = Number(settings.minIntervalMinutes || 5);
  const longest = Number(settings.maxIntervalMinutes || 1440);
  const [enabled, setEnabled] = useState(settings.enabled !== false);
  const [minutes, setMinutes] = useState(String(settings.intervalMinutes || settings.defaultIntervalMinutes || 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async event => {
    event.preventDefault();
    const intervalMinutes = Number.parseInt(minutes, 10);
    if (!(intervalMinutes >= shortest && intervalMinutes <= longest)) {
      setError(`Choose between ${shortest} and ${longest} minutes.`);
      return;
    }
    setSaving(true);
    setError('');
    const { ok, data } = await api('PATCH', '/api/source-sync/settings', { enabled, intervalMinutes });
    setSaving(false);
    if (ok) onSaved(data);
    else setError(data?.error || 'That did not save. Try again.');
  };

  return (
    <form className="of-stack" onSubmit={save}>
      <div className="of-inline is-wide">
        <label className="of-check"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)}/>Bring in new orders automatically, every</label>
        <input className="of-field is-number" type="number" min={shortest} max={longest} value={minutes} disabled={!enabled} aria-label="Minutes between syncs" onChange={event => setMinutes(event.target.value)}/>
        <span>minutes</span>
        <OfButton primary type="submit" disabled={saving}>Save</OfButton>
        <OfLink onClick={onClose}>Cancel</OfLink>
      </div>
      {error && <p className="of-bad" role="alert">{error}</p>}
    </form>
  );
};

const SourcesScreen = ({ onOrdersChanged, onNavigate, orders = [], ordersLoading = false, autoSyncSettings, onAutoSyncSettingsChange }) => {
  const [connections, setConnections] = useState({});
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState([]);
  const [results, setResults] = useState({});
  const [open, setOpen] = useState('');
  const [notice, setNotice] = useState(null);
  const [editingAutoSync, setEditingAutoSync] = useState(false);
  const [matchByHand, setMatchByHand] = useState(false);
  const syncSettings = autoSyncSettings || {};

  useEffect(() => {
    let alive = true;
    Promise.all(Object.entries(LIVE_SOURCES).map(async ([id, live]) => {
      const { ok, data } = await api('GET', `${live.api}/status`);
      return [id, ok && data ? data : { unknown:true }];
    })).then(entries => {
      if (!alive) return;
      setConnections(Object.fromEntries(entries));
      setLoading(false);
    });

    // Coming back from the shop's own approval page.
    const params = new URLSearchParams(window.location.search);
    const id = Object.keys(LIVE_SOURCES).find(source => params.get(source));
    if (id) {
      setNotice(params.get(id) === 'connected'
        ? { ok:true, text:`${sourceLabel(id)} is connected.` }
        : { ok:false, text:`${sourceLabel(id)} was not connected: ${params.get('msg') || 'something went wrong'}.` });
      window.history.replaceState({}, '', window.location.pathname);
    }
    return () => { alive = false; };
  }, []);

  const isConnected = id => id === 'adobe_commerce'
    ? connections[id]?.state === 'ACTIVE'
    : !!connections[id]?.connected;
  const connected = Object.keys(LIVE_SOURCES).filter(isConnected);
  const available = Object.keys(LIVE_SOURCES).filter(id => !isConnected(id));
  const adobe = connections.adobe_commerce || {};
  const orderCount = id => orders.filter(order => !isIgnoredDashboardOrder(order) && order.source === id).length;
  const sourcePath = (id, action) => id === 'adobe_commerce'
    ? `${LIVE_SOURCES[id].api}/${adobe.id}${action}`
    : `${LIVE_SOURCES[id].api}${action}`;

  const syncOne = async (id, body = LIVE_SOURCES[id].syncBody) => {
    setSyncing(current => [...current, id]);
    const { ok, data } = await api('POST', sourcePath(id, '/sync'), body);
    setSyncing(current => current.filter(item => item !== id));
    setResults(current => ({
      ...current,
      [id]:ok
        ? { ok:true, text:data.inserted ? `${ofPlural(data.inserted, 'new order')}` : 'No new orders' }
        : { ok:false, text:data?.error || 'Sync failed. Try again.' },
    }));
    if (ok) setConnections(current => ({ ...current, [id]:{ ...current[id], lastSyncedAt:data.lastSyncedAt || new Date().toISOString() } }));
    return ok;
  };

  const sync = async (ids, body) => {
    const done = await Promise.all(ids.map(id => syncOne(id, body)));
    if (done.some(Boolean)) onOrdersChanged();
  };

  const disconnect = async id => {
    const { ok, data } = await api('DELETE', sourcePath(id, id === 'adobe_commerce' ? '' : '/disconnect'));
    if (!ok) {
      setNotice({ ok:false, text:data?.error || `${sourceLabel(id)} could not be disconnected. Try again.` });
      return;
    }
    setConnections(current => ({
      ...current,
      [id]:id === 'adobe_commerce' ? { ...current[id], state:'FAILED', lastError:'Disconnected' } : { connected:false },
    }));
    setOpen('');
    setNotice({ ok:true, text:`${sourceLabel(id)} is disconnected. Its orders are still here.` });
  };

  const shopifyConnected = data => {
    setConnections(current => ({ ...current, shopify:{ ...current.shopify, ...data } }));
    setOpen('');
    setNotice({ ok:true, text:'Shopify is connected.' });
    sync(['shopify']);
  };

  const connectAdobe = async reconnect => {
    if (!reconnect && adobe.id && adobe.state !== 'FAILED' && adobe.setupUrl) {
      window.location.href = adobe.setupUrl;
      return;
    }
    const { ok, data } = await api('POST', reconnect && adobe.id ? sourcePath('adobe_commerce', '/reconnect') : '/api/connectors/adobe-commerce/connect', {});
    if (ok && data.setupUrl) window.location.href = data.setupUrl;
    else setNotice({ ok:false, text:data?.error || 'The Adobe Commerce setup could not start. Try again.' });
  };

  const connect = id => {
    setNotice(null);
    if (LIVE_SOURCES[id].connect) window.location.href = LIVE_SOURCES[id].connect;
    else if (id === 'adobe_commerce') connectAdobe(adobe.state === 'FAILED');
    else setOpen(open === id ? '' : id);
  };

  const connectDetail = id => {
    if (connections[id]?.unknown) return 'The connection could not be checked. Reload the page.';
    if (id !== 'adobe_commerce' || !adobe.id) return '';
    if (adobe.state === 'FAILED') return adobe.lastError === 'Disconnected' ? '' : adobe.lastError || 'The setup did not finish.';
    return 'Setup started. Activate it in Adobe Commerce to finish.';
  };

  const importDone = data => {
    setNotice({
      ok:true,
      text:data.inserted
        ? `${ofPlural(data.inserted, 'order')} imported and checked.${data.total > data.inserted ? ` ${data.total - data.inserted} were already here.` : ''}`
        : 'All of these orders were already here.',
    });
    onOrdersChanged();
  };

  // What stopped the last sync, shown in full under the shop.
  const problem = id => {
    if (syncing.includes(id)) return '';
    return results[id] ? (results[id].ok ? '' : results[id].text) : connections[id]?.lastError || '';
  };

  const status = id => {
    if (syncing.includes(id)) return <span className="of-muted">Syncing</span>;
    if (problem(id)) return <span className="of-bad">Not syncing</span>;
    if (results[id]) return <span className="of-ok">{results[id].text}</span>;
    const synced = relativeTime(connections[id]?.lastSyncedAt);
    return synced ? <span className="of-ok">Synced {synced}</span> : <span className="of-muted">Not synced yet</span>;
  };

  return (
    <OfPage>
      <OfHead title="Sources" sub="Where your orders come from.">
        {connected.length > 0 && (
          <>
            {autoSyncSettings && (
              <OfLink onClick={() => setEditingAutoSync(!editingAutoSync)}>
                {syncSettings.enabled === false ? 'Automatic sync is off' : `Synced every ${ofPlural(syncSettings.intervalMinutes || syncSettings.defaultIntervalMinutes || 10, 'minute')}`}
              </OfLink>
            )}
            <OfButton Icon={RefreshCw} disabled={syncing.length > 0} onClick={() => sync(connected)}>{syncing.length ? 'Syncing' : 'Sync now'}</OfButton>
          </>
        )}
      </OfHead>
      {editingAutoSync && (
        <AutoSyncForm
          settings={syncSettings}
          onSaved={data => { onAutoSyncSettingsChange?.(data); setEditingAutoSync(false); }}
          onClose={() => setEditingAutoSync(false)}
        />
      )}
      {notice && <p className={`of-notice ${notice.ok ? 'of-ok' : 'of-bad'}`} role="status">{notice.text}</p>}

      {loading && <p className="of-muted">Checking your connections</p>}
      {connected.length > 0 && (
        <section className="of-section">
          <h2>Connected</h2>
          {connected.map(id => (
            <div key={id} className="of-setup">
              <div className="of-row">
                <OfSourceLogo source={id}/>
                <div className="of-row-text">
                  <div className="of-strong">{sourceLabel(id)}</div>
                  <p>{LIVE_SOURCES[id].account(connections[id]) || 'Account connected'}</p>
                </div>
                {!ordersLoading && <span className="of-muted of-desk">{ofPlural(orderCount(id), 'order')}</span>}
                {status(id)}
                <OfLink aria-expanded={open === id} onClick={() => setOpen(open === id ? '' : id)}>{open === id ? 'Close' : 'Manage'}</OfLink>
              </div>
              {problem(id) && <div className="of-setup-body"><p className="of-bad" role="alert">{problem(id)}</p></div>}
              {open === id && (
                <div className="of-setup-body of-inline is-wide">
                  <OfButton disabled={syncing.includes(id)} onClick={() => sync([id])}>Sync now</OfButton>
                  {id === 'paypal' && <OfButton disabled={syncing.includes(id)} onClick={() => sync([id], { backfill:true })}>Bring in the last 3 years</OfButton>}
                  {id === 'adobe_commerce' && <OfButton onClick={() => connectAdobe(true)}>Reconnect</OfButton>}
                  <OfConfirm label={`Disconnect ${sourceLabel(id)}`} question="New orders will stop coming in." yes="Disconnect" onConfirm={() => disconnect(id)}/>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <section className="of-section">
        <h2>Upload a file</h2>
        <OfRow Icon={SmartCsvIcon} title="Smart CSV upload" detail="Give Ops Agent any order file. It works out the columns and shows you the orders before adding them. For example an Etsy or Amazon order report, a Kickstarter, Gamefound or Indiegogo export, or your own Excel list.">
          <OfButton primary onClick={() => { setOpenTarget('ops-agent', { upload:true }); onNavigate?.('ops-agent'); }}>Upload a file</OfButton>
        </OfRow>
        {matchByHand
          ? <OrderFileImport onImported={importDone}/>
          : <OfLink onClick={() => setMatchByHand(true)}>Match the columns yourself instead</OfLink>}
      </section>

      {!loading && (
        <section className="of-section">
          <h2>{connected.length ? 'Connect another' : 'Connect a shop or payment account'}</h2>
          {available.map(id => (
            <div key={id} className="of-setup">
              <div className="of-row">
                <OfSourceLogo source={id}/>
                <div className="of-row-text">
                  <div className="of-strong">{sourceLabel(id)}</div>
                  {connectDetail(id) && <p>{connectDetail(id)}</p>}
                </div>
                <OfButton onClick={() => connect(id)}>{id === 'adobe_commerce' && adobe.id && adobe.state !== 'FAILED' ? 'Continue setup' : 'Connect'}</OfButton>
              </div>
              {open === id && <div className="of-setup-body">
                {id === 'shopify' && !connections.shopify?.oneClick
                  ? <ShopifyOwnAppForm onConnected={shopifyConnected} onClose={() => setOpen('')}/>
                  : <StoreConnectForm source={id} onClose={() => setOpen('')}/>}
              </div>}
            </div>
          ))}
          <OfRow Icon={MessageSquare} title="Selling somewhere else?" detail={FILE_ONLY_SOURCES}>
            <OfLink onClick={() => onNavigate?.('help')}>Tell us what you use</OfLink>
          </OfRow>
        </section>
      )}
      <p className="of-muted">Omnifill only reads orders from your accounts. See the <a href="/privacy-policy" target="_blank" rel="noreferrer">privacy policy</a>.</p>
    </OfPage>
  );
};

const AdobeCommerceUrl = ({ label, value }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div>
      <OfField label={label}><input className="of-field" readOnly value={value} onFocus={event => event.target.select()}/></OfField>
      <OfLink disabled={!value} onClick={copy}>{copied ? 'Copied' : 'Copy'}</OfLink>
    </div>
  );
};

const AdobeCommerceSetupScreen = ({ onNavigate }) => {
  const connectionId = window.location.pathname.match(/\/connectors\/adobe-commerce\/setup\/(\d+)/)?.[1] || '';
  const [status, setStatus] = useState(null);
  const [storeUrl, setStoreUrl] = useState('');
  const [storeUrlSaving, setStoreUrlSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [startingOver, setStartingOver] = useState(false);

  const loadStatus = useCallback(async () => {
    if (!connectionId) return;
    const { ok, data } = await api('GET', `/api/connectors/adobe-commerce/setup/${connectionId}/status`);
    if (ok) {
      setStatus(data);
      setStoreUrl(current => current || data.storeUrl || '');
      if (data.state === 'ACTIVE') {
        setMessage('Connected. Taking you back to Sources.');
        setTimeout(() => {
          history.pushState({}, '', '/sources');
          onNavigate?.('sources');
        }, 2000);
      }
    } else {
      setError(data?.error || 'Could not load setup status.');
    }
  }, [connectionId, onNavigate]);

  useEffect(() => {
    loadStatus();
    const id = setInterval(loadStatus, 3000);
    return () => clearInterval(id);
  }, [loadStatus]);

  const saveStoreUrl = async e => {
    e.preventDefault();
    setError('');
    setMessage('');
    setStoreUrlSaving(true);
    const { ok, data } = await api('POST', `/api/connectors/adobe-commerce/setup/${connectionId}/store-url`, { storeUrl });
    setStoreUrlSaving(false);
    if (ok) {
      setStatus(data);
      setMessage('Store URL saved. Keep this tab open while you activate the integration in Adobe Commerce.');
    } else {
      setError(data?.error || 'Could not save Store URL.');
    }
  };

  const startOver = async () => {
    setStartingOver(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/connectors/adobe-commerce/setup/${connectionId}/start-over`, {});
    setStartingOver(false);
    if (ok) {
      setStatus(data);
      setStoreUrl(data.storeUrl || '');
      setMessage('New setup links generated.');
    } else {
      setError(data?.error || 'Could not restart setup.');
    }
  };

  const state = status?.state || 'PENDING_SETUP';
  const problem = error || (state === 'FAILED' ? status?.lastError || 'The setup did not finish.' : '');

  return (
    <OfPage>
      <OfHead title="Connect Adobe Commerce" sub="Works with Adobe Commerce and Magento Open Source on your own server. The Adobe cloud service edition is not supported yet.">
        <OfButton onClick={() => onNavigate?.('sources')}>Back to Sources</OfButton>
      </OfHead>
      {message && <p className="of-notice of-ok" role="status">{message}</p>}
      {problem && state !== 'ACTIVE' && <p className="of-notice of-bad" role="alert">{problem}</p>}
      {state === 'ACTIVE' ? <p className="of-ok">Adobe Commerce is connected.</p> : (
        <>
          <section className="of-section">
            <h2>1. Your shop</h2>
            <form className="of-inline is-wide" onSubmit={saveStoreUrl}>
              <input className="of-field is-medium" aria-label="Shop address" value={storeUrl} placeholder="https://store.example.com" onChange={event => setStoreUrl(event.target.value)}/>
              <OfButton primary type="submit" disabled={storeUrlSaving}>{storeUrlSaving ? 'Saving' : 'Save'}</OfButton>
            </form>
          </section>
          <section className="of-section">
            <h2>2. Add Omnifill in Adobe Commerce</h2>
            <ol className="of-stack">
              <li>In the admin, open System, Extensions, Integrations and choose Add New Integration.</li>
              <li>Name it Omnifill and paste the two addresses below.</li>
              <li>On the API tab choose Custom. Allow Sales, Operations, Orders and Stores, Settings, Configuration.</li>
            </ol>
            <div className="of-fields">
              <AdobeCommerceUrl label="Callback URL" value={status?.callbackUrl || ''}/>
              <AdobeCommerceUrl label="Identity link URL" value={status?.identityLinkUrl || ''}/>
            </div>
          </section>
          <section className="of-section">
            <h2>3. Activate it</h2>
            <p>Save, choose Activate next to Omnifill, then Allow. Keep this page open, it notices by itself.</p>
            {state === 'AWAITING_ACTIVATION' && <p className="of-muted">Waiting for the activation</p>}
            {state === 'FAILED' && <OfButton disabled={startingOver} onClick={startOver}>{startingOver ? 'Starting over' : 'Start over'}</OfButton>}
          </section>
        </>
      )}
    </OfPage>
  );
};

const AdobeCommerceIdentityScreen = ({ onNavigate }) => {
  const params = new URLSearchParams(window.location.search);
  const nonce = params.get('nonce') || '';
  const returnUrl = params.get('success_call_back') || params.get('callback_url') || params.get('return_url') || '';
  const [state, setState] = useState({ loading:true, error:'', data:null, working:false });

  useEffect(() => {
    api('GET', `/api/connectors/adobe-commerce/identity?${new URLSearchParams({ nonce, return_url:returnUrl })}`).then(({ ok, data }) => {
      setState({ loading:false, error: ok ? '' : (data?.error || 'Setup link expired.'), data: ok ? data : null, working:false });
    });
  }, [nonce, returnUrl]);

  const allow = async () => {
    setState(prev => ({ ...prev, working:true, error:'' }));
    const { ok, data } = await api('POST', '/api/connectors/adobe-commerce/identity/allow', { nonce, returnUrl });
    if (ok) {
      if (data.redirectUrl) window.location.href = data.redirectUrl;
      else onNavigate?.('sources');
      return;
    }
    setState(prev => ({ ...prev, working:false, error:data?.error || 'Could not authorize setup.' }));
  };

  const deny = async () => {
    await api('POST', '/api/connectors/adobe-commerce/identity/deny', { nonce });
    onNavigate?.('sources');
  };

  return (
    <OfPage>
      <OfHead title="Let Omnifill read orders from Adobe Commerce?" sub={state.data?.storeUrl || ''}/>
      {state.loading && <p className="of-muted">Checking the link</p>}
      {state.error && <p className="of-bad" role="alert">{state.error}</p>}
      {!state.loading && !state.error && (
        <div className="of-inline is-wide">
          <OfButton primary disabled={state.working} onClick={allow}>{state.working ? 'Connecting' : 'Allow'}</OfButton>
          <OfButton disabled={state.working} onClick={deny}>Do not allow</OfButton>
        </div>
      )}
    </OfPage>
  );
};

