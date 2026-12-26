// Turns an attached order file into orders. The Ops Agent only decides what the columns
// mean. The rows are read here, so a long file is complete and no value is retyped by a model.

import { isShippingColumn, isUnpaidWord } from './payment-status.js';

const TABLE_FILE_RE = /\.(csv|tsv|txt|xlsx)$/i;
const FULL_TABLE_ROWS = 50;
const SAMPLE_ROWS = 15;

const MAPPING_FIELDS = [
  'order_number', 'date', 'first_name', 'last_name', 'full_name', 'company', 'email', 'phone',
  'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
  'product', 'sku', 'quantity', 'order_total', 'item_price', 'currency', 'status',
];
const SOURCES = ['manual', 'shopify', 'woocommerce', 'stripe', 'paypal', 'kickstarter', 'indiegogo', 'gamefound', 'adobe_commerce', 'etsy'];
// The same prefixes the column matcher in Sources uses, so a file added both ways is not doubled.
const ID_PREFIXES = { kickstarter: 'ks', indiegogo: 'ig', gamefound: 'gf' };

const splitCells = (text, delimiter) => {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') { cell += '"'; i += 1; }
      else inQuotes = false;
    } else if (ch === '"' && !cell.trim()) {
      inQuotes = true;
      cell = '';
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
};

const pickDelimiter = input => {
  const sample = input.slice(0, 20000);
  const best = [',', '\t', ';', '|']
    .map(delimiter => {
      const widths = splitCells(sample, delimiter).slice(0, 10).map(row => row.length);
      const width = widths.length ? Math.max(...widths) : 1;
      return { delimiter, width, score: width > 1 ? widths.filter(value => value === width).length * 100 + width : 0 };
    })
    .sort((a, b) => b.score - a.score)[0];
  return best.score ? best.delimiter : null;
};

const parseTable = (text, headerRow = 1) => {
  const input = String(text || '').replace(/^\uFEFF/, '');
  const delimiter = pickDelimiter(input);
  if (!delimiter) return null;
  const cells = splitCells(input, delimiter).slice(Math.max(0, headerRow - 1));
  if (cells.length < 2) return null;
  const used = new Map();
  const headers = cells[0].map((value, index) => {
    const base = value || `Column ${index + 1}`;
    const count = (used.get(base) || 0) + 1;
    used.set(base, count);
    return count > 1 ? `${base} ${count}` : base;
  });
  const rows = cells.slice(1).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])));
  return { headers, rows };
};

const isTableFile = file => TABLE_FILE_RE.test(String(file?.name || '')) && !!parseTable(file.content);

// What the model reads. A long table is cut to its columns and first rows, which is all it
// needs to match them, and keeps most customers' details out of the request.
const describeFileForModel = file => {
  const table = TABLE_FILE_RE.test(String(file?.name || '')) ? parseTable(file.content) : null;
  if (!table) return file;
  if (table.rows.length <= FULL_TABLE_ROWS && file.content.length <= 60_000) return { ...file, rowCount: table.rows.length };
  const valuesOfShortColumns = {};
  for (const header of table.headers.slice(0, 80)) {
    const values = new Set();
    for (const row of table.rows) {
      values.add(row[header]);
      if (values.size > 12) break;
    }
    if (values.size > 1 && values.size <= 12 && [...values].every(value => value.length <= 40)) valuesOfShortColumns[header] = [...values];
  }
  return {
    name: file.name,
    rowCount: table.rows.length,
    columns: table.headers.slice(0, 80),
    firstRows: table.rows.slice(0, SAMPLE_ROWS).map(row => table.headers.slice(0, 80).map(header => row[header].slice(0, 160))),
    valuesOfShortColumns,
    note: `Only the first ${SAMPLE_ROWS} of ${table.rows.length} rows are shown. omnifill_import_order_file reads all of them, and omnifill_read_attached_rows shows you others.`,
  };
};

const parseMoney = value => {
  let raw = String(value || '').replace(/[^\d.,-]/g, '');
  if (!/\d/.test(raw)) return null;
  const comma = raw.lastIndexOf(',');
  const dot = raw.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) raw = comma > dot ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, '');
  else if (comma >= 0) raw = /^-?\d{1,3}(,\d{3})+$/.test(raw) ? raw.replace(/,/g, '') : raw.replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3}){2,}$/.test(raw)) raw = raw.replace(/\./g, '');
  const amount = Number(raw);
  return Number.isFinite(amount) ? amount : null;
};

const CURRENCY_SIGNS = [[/\u20AC|\bEUR/i, 'EUR'], [/\u00A3|\bGBP/i, 'GBP'], [/\bCHF/i, 'CHF'], [/\bCZK|K\u010D/i, 'CZK'], [/\bPLN|z\u0142/i, 'PLN'], [/\bHUF/i, 'HUF'], [/\bSEK/i, 'SEK'], [/\bNOK/i, 'NOK'], [/\bDKK/i, 'DKK'], [/\bCAD|C\$/i, 'CAD'], [/\bAUD|A\$/i, 'AUD'], [/\$|\bUSD/i, 'USD']];
const currencyIn = value => CURRENCY_SIGNS.find(([pattern]) => pattern.test(String(value || '')))?.[1] || '';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = value => String(value).padStart(2, '0');
const buildDate = (year, month, day) => {
  const y = Number(year) < 100 ? 2000 + Number(year) : Number(year);
  const date = new Date(Date.UTC(y, Number(month) - 1, Number(day)));
  return date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day) ? `${y}-${pad(month)}-${pad(day)}` : '';
};
const NUMERIC_DATE_RE = /^(\d{1,2})[./-]\s?(\d{1,2})[./-]\s?(\d{4}|\d{2})\b/;
const parseDate = (value, dayFirst) => {
  const raw = String(value || '').trim();
  const iso = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) return buildDate(iso[1], iso[2], iso[3]);
  const numeric = raw.match(NUMERIC_DATE_RE);
  if (numeric) return dayFirst ? buildDate(numeric[3], numeric[2], numeric[1]) : buildDate(numeric[3], numeric[1], numeric[2]);
  const month = MONTHS.indexOf((raw.match(/[a-z]{3,}/gi) || []).map(word => word.slice(0, 3).toLowerCase()).find(word => MONTHS.includes(word))) + 1;
  const year = raw.match(/\b(\d{4})\b/)?.[1];
  const day = raw.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b(?!:)/)?.[1];
  return month && year && day ? buildDate(year, month, day) : '';
};

// "2 x Core Box; 1 x Coin Set" in one cell. Only split when every part has a count.
const itemsInCell = value => {
  const parts = String(value || '').split(/\s*[;|\n]\s*|\s*,\s*(?=\d+\s*[x\u00D7]\s)/i).filter(Boolean);
  const items = parts.map(part => {
    const before = part.match(/^(\d{1,4})\s*[x\u00D7]\s+(.+)$/i);
    if (before) return { name: before[2], quantity: Number(before[1]) };
    const after = part.match(/^(.+?)\s+[x\u00D7]\s*(\d{1,4})$/i);
    return after ? { name: after[1], quantity: Number(after[2]) } : null;
  });
  return items.length && items.every(Boolean) ? items : null;
};

const hash = value => {
  let a = 0x811c9dc5;
  let b = 5381;
  for (let i = 0; i < value.length; i += 1) {
    a = Math.imul(a ^ value.charCodeAt(i), 0x01000193) >>> 0;
    b = (Math.imul(b, 33) ^ value.charCodeAt(i)) >>> 0;
  }
  return a.toString(36) + b.toString(36);
};

const list = values => values.map(value => `"${value}"`).join(', ');

// Etsy has two order files. Both have these columns, only Order Items says what was bought.
const isEtsyFile = headers => ['Sale Date', 'Order ID', 'Ship Name', 'Ship Zipcode'].every(header => headers.includes(header));
const ETSY_SIGNS = { quot: '"', '#39': "'", '#039': "'", apos: "'", lt: '<', gt: '>', amp: '&' };
const etsyText = value => value.replace(/&(quot|#0?39|apos|lt|gt|amp);/g, (match, sign) => ETSY_SIGNS[sign]);
const readEtsyRow = row => {
  const plain = Object.fromEntries(Object.entries(row).map(([header, value]) => [header, etsyText(value)]));
  if (plain['Item Name'] && plain.Variations) plain['Item Name'] += ` (${plain.Variations})`;
  return plain;
};

// options.normalizeStatus(value) returns { canonical, known }.
// options.isStated(quote) says whether the user or a file really wrote those words.
const ordersFromFile = (file, args = {}, { normalizeStatus, isStated, statedText = '' }) => {
  const table = parseTable(file?.content, Math.max(1, Number(args.header_row) || 1));
  if (!table) throw new Error('This file has no table that can be read. Ask the user for a CSV with one header row.');
  const { headers } = table;
  const fromEtsy = isEtsyFile(headers);
  if (fromEtsy && !headers.includes('Item Name')) {
    throw new Error('This Etsy file does not say what was bought. Ask the user to download it again in Etsy with Order Items as the CSV type, under Shop Manager, Settings, Options, Download Data.');
  }

  const columns = {};
  for (const [field, header] of Object.entries(args.columns && typeof args.columns === 'object' ? args.columns : {})) {
    if (!header) continue;
    if (!MAPPING_FIELDS.includes(field)) throw new Error(`"${field}" is not a field. Use only: ${MAPPING_FIELDS.join(', ')}.`);
    if (!headers.includes(header)) throw new Error(`There is no column "${header}". The columns are: ${list(headers)}.`);
    columns[field] = header;
  }
  const itemColumns = Array.isArray(args.item_columns) ? args.item_columns.map(String) : [];
  const missingItemColumn = itemColumns.find(header => !headers.includes(header));
  if (missingItemColumn) throw new Error(`There is no column "${missingItemColumn}". The columns are: ${list(headers)}.`);
  if (!columns.full_name && !columns.first_name && !columns.last_name && !columns.email) throw new Error('Match the column with the recipient name or email first.');
  if (!columns.product && !columns.sku && !itemColumns.length) throw new Error('Match the column with the item name or SKU first. If the file has none, ask the user what these orders contain.');

  const cell = (row, field) => (columns[field] ? row[columns[field]] : '');
  let rows = fromEtsy ? table.rows.map(readEtsyRow) : table.rows;
  if (args.only?.column) {
    if (!headers.includes(args.only.column)) throw new Error(`There is no column "${args.only.column}". The columns are: ${list(headers)}.`);
    const wanted = new Set((Array.isArray(args.only.values) ? args.only.values : []).map(value => String(value).trim().toLowerCase()));
    rows = rows.filter(row => wanted.has(row[args.only.column].toLowerCase()));
  }
  const total = rows.length;
  rows = rows.filter(row => cell(row, 'full_name') || cell(row, 'first_name') || cell(row, 'last_name') || cell(row, 'email')
    || (cell(row, 'order_number') && (cell(row, 'product') || cell(row, 'sku'))));
  if (!rows.length) throw new Error('No row in this file looks like an order with these columns.');

  // Payment status
  const statusValues = new Map(Object.entries(args.status_values && typeof args.status_values === 'object' ? args.status_values : {})
    .map(([value, status]) => [value.trim().toLowerCase(), status]));
  const badStatus = [...statusValues.values()].find(status => !['paid', 'problem', 'ignored'].includes(status));
  if (badStatus) throw new Error('status_values can only turn a value into paid, problem, or ignored.');
  // Everything only the user can answer is collected, so they get one question and not three.
  const questions = [];
  // Etsy's Order Items file says it with dates: paid on, shipped on.
  const etsyDates = !columns.status && fromEtsy && headers.includes('Date Paid') && headers.includes('Date Shipped');
  const etsyStatus = row => (row['Date Shipped'] ? 'fulfilled' : row['Date Paid'] ? 'paid' : 'unpaid');
  if (!columns.status && !etsyDates && !isStated(args.payment_quote)) questions.push('whether these orders are paid (there is no payment status column)');
  const statusOf = value => {
    const mapped = statusValues.get(value.toLowerCase());
    if (mapped) return mapped;
    if (isUnpaidWord(value)) return isShippingColumn(columns.status) ? 'paid' : 'unpaid';
    return value && normalizeStatus(value).known ? value : null;
  };

  // Dates
  const dates = rows.map(row => cell(row, 'date').match(NUMERIC_DATE_RE)).filter(Boolean);
  const dayFirst = dates.some(match => Number(match[1]) > 12) || cell(rows[0], 'date').includes('.');
  const monthFirst = fromEtsy || dates.some(match => Number(match[2]) > 12);
  if (dates.length && !dayFirst && !monthFirst && !['day', 'month'].includes(args.date_starts_with)) {
    questions.push(`whether dates like "${dates[0][0]}" start with the day or the month (set date_starts_with yourself if the file makes it clear)`);
  }
  const isDayFirst = dayFirst || (!monthFirst && args.date_starts_with === 'day');

  // Models sometimes take a row or backer number for the quantity, or forget the price column.
  const quantities = columns.quantity ? rows.map(row => cell(row, 'quantity')).filter(Boolean) : [];
  const isCountHeader = /q(uan)?ty|quantity|pcs|pieces|units|count|items|menge|anzahl|koli/i.test(columns.quantity || '');
  if (columns.quantity && !isCountHeader
    && ((quantities.length >= 5 && new Set(quantities).size === quantities.length) || /number|\bu?id\b|\bno\b|\bnr\b|#/i.test(columns.quantity))) {
    throw new Error(`"${columns.quantity}" looks like a row or customer number, not a quantity. Match another column, or leave quantity out if every row is one piece.`);
  }
  if (!columns.order_total && !columns.item_price && args.without_prices !== true) {
    const priced = headers.filter(header => !Object.values(columns).includes(header) && !itemColumns.includes(header)
      && (currencyIn(header) || /total|price|amount|sum|pledge|paid|cost|preis|betrag|cijena|iznos|ukupno/i.test(header))
      && rows.filter(row => row[header]).length > 0
      && rows.every(row => !row[header] || (parseMoney(row[header]) !== null && !NUMERIC_DATE_RE.test(row[header]) && !/^\d{4}-/.test(row[header]))));
    if (priced.length) throw new Error(`No price column is matched, but ${list(priced)} looks like one. Match it as order_total or item_price. Only set without_prices if the user wants to leave prices out.`);
  }

  // Currency
  const headerCurrency = currencyIn(columns.order_total) || currencyIn(columns.item_price);
  const givenCurrency = String(args.currency || '').trim().toUpperCase();
  const statedCurrency = /^[A-Z]{3}$/.test(givenCurrency)
    && (new RegExp(`\\b${givenCurrency}\\b`, 'i').test(statedText) || CURRENCY_SIGNS.some(([pattern, code]) => code === givenCurrency && pattern.test(statedText)) || (givenCurrency === 'EUR' && /\beuros?\b/i.test(statedText)) || (givenCurrency === 'USD' && /\bdollars?\b/i.test(statedText)))
    ? givenCurrency : '';

  const source = fromEtsy ? 'etsy' : SOURCES.includes(args.source) ? args.source : 'manual';
  const prefix = ID_PREFIXES[source] || source;
  const seenRows = new Map();
  const groups = new Map();
  const unknownStatuses = new Set();
  let withoutCurrency = false;
  let unreadDates = 0;
  let nothingToSend = 0;

  rows.forEach((row, index) => {
    // A quantity written as 0 means nothing to send. An empty one means one piece.
    if (cell(row, 'quantity') && parseMoney(cell(row, 'quantity')) === 0) { nothingToSend += 1; return; }
    const number = cell(row, 'order_number');
    let sourceId = `${prefix}-${number}`.replace(/\s+/g, '-');
    if (!number) {
      // No order number: use the row itself, so the same file never adds an order twice.
      const key = hash(JSON.stringify(row));
      const count = (seenRows.get(key) || 0) + 1;
      seenRows.set(key, count);
      sourceId = `${prefix}-file-${key}${count > 1 ? `-${count}` : ''}`;
    }
    const [firstWord = '', ...otherWords] = cell(row, 'full_name').split(/\s+/).filter(Boolean);
    const totalAmount = parseMoney(cell(row, 'order_total'));
    const itemPrice = parseMoney(cell(row, 'item_price'));
    const currency = (/^[a-z]{3}$/i.test(cell(row, 'currency')) ? cell(row, 'currency').toUpperCase() : '')
      || currencyIn(cell(row, 'order_total')) || currencyIn(cell(row, 'item_price')) || headerCurrency || statedCurrency;
    if (!currency && (totalAmount !== null || itemPrice !== null)) withoutCurrency = true;

    const rawStatus = columns.status ? cell(row, 'status') : etsyDates ? etsyStatus(row) : 'paid';
    const isFollowUpRow = groups.has(sourceId);
    const status = isFollowUpRow && !rawStatus ? 'paid' : statusOf(rawStatus);
    if (!status) unknownStatuses.add(rawStatus);

    const quantity = Math.max(1, Math.round(parseMoney(cell(row, 'quantity')) || 1));
    let items = [];
    if (itemColumns.length) {
      items = itemColumns.map(header => ({ name: header, quantity: /^(yes|x|true)$/i.test(row[header]) ? 1 : Math.round(parseMoney(row[header]) || 0) })).filter(item => item.quantity > 0);
    }
    if (cell(row, 'product') || cell(row, 'sku')) {
      const inCell = !columns.quantity && !cell(row, 'sku') ? itemsInCell(cell(row, 'product')) : null;
      items.push(...(inCell || [{ name: cell(row, 'product') || cell(row, 'sku'), sku: cell(row, 'sku') || null, quantity, amount: itemPrice }]));
    }

    const date = parseDate(cell(row, 'date'), isDayFirst);
    if (cell(row, 'date') && !date) unreadDates += 1;
    if (!isFollowUpRow) {
      groups.set(sourceId, {
        source_id: sourceId, source, date,
        firstName: cell(row, 'first_name') || firstWord,
        lastName: cell(row, 'last_name') || otherWords.join(' '),
        company: cell(row, 'company') || null,
        email: cell(row, 'email') || null,
        phone: cell(row, 'phone') || null,
        addressLine1: cell(row, 'address_line1') || null,
        addressLine2: cell(row, 'address_line2') || null,
        city: cell(row, 'city') || null,
        state: cell(row, 'state') || null,
        postalCode: cell(row, 'postal_code') || null,
        country: cell(row, 'country') || null,
        amount: totalAmount, currency: currency || null, status,
        rawJson: { orderFile: file.name, row: index + 1, values: row },
        items: [], itemTotal: 0, hasItemPrice: false,
      });
    }
    const order = groups.get(sourceId);
    const person = [cell(row, 'email'), order.email].filter(Boolean).map(value => value.toLowerCase());
    if (person.length === 2 && person[0] !== person[1]) {
      throw new Error(`"${columns.order_number}" repeats for different customers, so it is not the order number. Match another column, or leave order_number out.`);
    }
    if (order.amount === null && totalAmount !== null) order.amount = totalAmount;
    if (itemPrice !== null) { order.itemTotal += itemPrice * quantity; order.hasItemPrice = true; }
    for (const item of items) {
      order.items.push({
        sourceItemId: `${sourceId}-${order.items.length + 1}`,
        raw_name: item.name, sku: item.sku || null, quantity: item.quantity,
        amount: item.amount ?? null, currency: order.currency,
      });
    }
  });

  if (unknownStatuses.size) {
    throw new Error(`These payment status values are not clear: ${[...unknownStatuses].slice(0, 12).map(value => (value ? `"${value}"` : '"" (empty)')).join(', ')}. Set status_values for each to paid, problem, or ignored if the meaning is obvious. Otherwise ask the user.`);
  }
  if (withoutCurrency) questions.push('which currency the prices are in');
  if (questions.length) {
    // A reworded quote is refused too, and then the user should not be asked a second time.
    const misquoted = String(args.payment_quote || '').trim() && !columns.status && !isStated(args.payment_quote)
      ? ' payment_quote was not found word for word in what the user wrote. If they did say the orders are paid, call this tool again now with their own words copied exactly.' : '';
    throw new Error(`Nothing was imported.${misquoted} ${misquoted ? 'Otherwise the' : 'The'} user has to say: ${questions.join('; ')}. Ask all of it in one short reply and do not call this tool again before they answer.`);
  }

  const orders = [...groups.values()].map(({ itemTotal, hasItemPrice, ...order }) => {
    const amount = order.amount ?? (hasItemPrice ? itemTotal : null);
    return {
      ...order,
      amount: amount === null ? null : amount.toFixed(2),
      product: order.items[0]?.raw_name || null,
      qty: order.items[0]?.quantity || 1,
      items: order.items.length ? order.items : null,
    };
  });
  return {
    orders,
    summary: {
      file: file.name,
      columns: [...Object.entries(columns), ...itemColumns.map(header => ['item', header])],
      columnsNotUsed: headers.filter(header => !Object.values(columns).includes(header) && !itemColumns.includes(header)).slice(0, 40),
      rows: table.rows.length,
      rowsLeftOut: table.rows.length - rows.length,
      rowsWithoutOrder: total - rows.length,
      ordersWithoutPrice: orders.filter(order => order.amount === null).length,
      ordersWithoutAddress: orders.filter(order => !order.addressLine1 || !order.country).length,
      ordersWithoutItem: orders.filter(order => !order.items).length,
      datesNotRead: unreadDates,
      rowsLeftOutQuantityZero: nothingToSend,
    },
  };
};

// What an approval card shows for an import. Counted from the orders themselves, never
// from what the caller says about them.
const describeOrderImport = (body, file = null) => {
  const orders = Array.isArray(body?.orders) ? body.orders.filter(order => order && typeof order === 'object') : [];
  const pick = (order, ...keys) => keys.map(key => order[key]).find(value => value !== undefined && value !== null && value !== '') ?? '';
  const statuses = {};
  for (const order of orders) {
    const status = String(pick(order, 'status') || 'paid').toLowerCase().slice(0, 40);
    statuses[status] = (statuses[status] || 0) + 1;
  }
  const describe = order => ({
    name: [pick(order, 'firstName', 'first_name'), pick(order, 'lastName', 'last_name')].filter(Boolean).join(' '),
    email: pick(order, 'email'),
    phone: pick(order, 'phone'),
    address: [
      pick(order, 'addressLine1', 'address_line1'), pick(order, 'addressLine2', 'address_line2'),
      [pick(order, 'postalCode', 'postal_code'), pick(order, 'city')].filter(Boolean).join(' '),
      pick(order, 'state', 'province', 'region'), pick(order, 'country'),
    ].filter(Boolean).join(', '),
    items: (Array.isArray(order.items) && order.items.length
      ? order.items.slice(0, 12).map(item => `${item?.quantity || 1} x ${item?.raw_name || item?.sku || 'item'}`)
      : [pick(order, 'product')].filter(Boolean).map(name => `${pick(order, 'qty') || 1} x ${name}`)).join(', '),
    total: pick(order, 'amount') === '' ? '' : `${pick(order, 'amount')} ${String(pick(order, 'currency')).toUpperCase()}`.trim(),
    status: String(pick(order, 'status') || 'paid'),
    date: String(pick(order, 'date')),
  });
  return {
    orderCount: orders.length,
    statuses: Object.entries(statuses).slice(0, 12).map(([status, count]) => `${count} ${status}`).join(', '),
    firstOrders: orders.slice(0, 5).map(describe),
    ...(file ? { file } : {}),
  };
};

const ORDER_FILE_TOOL = {
  type: 'function',
  name: 'omnifill_import_order_file',
  description: 'Import the orders in a CSV, Excel, or text table the user attached. You match the columns; every row is then read by code, also the ones you cannot see. Always use this for a table instead of omnifill_import_orders. Rows with the same order number become one order. Orders already in Omnifill are not added twice.',
  strict: false,
  parameters: {
    type: 'object',
    required: ['columns'],
    properties: {
      file: { type: 'string', description: 'File name, when more than one is attached' },
      header_row: { type: 'integer', description: 'Only if the column names are not in the first row. Counts from 1, empty rows not counted.' },
      columns: {
        type: 'object',
        additionalProperties: false,
        description: 'Exact column name for each field the file has. Prefer shipping columns over billing. company is the business the parcel goes to, never the carrier. For Kickstarter, order_number is Backer UID, else Pledge ID, else Backer Number. order_total is for the whole order, item_price for one piece of one item.',
        properties: Object.fromEntries(MAPPING_FIELDS.map(field => [field, { type: 'string' }])),
      },
      item_columns: { type: 'array', items: { type: 'string' }, description: 'Only when each product has its own column holding a quantity' },
      source: { type: 'string', enum: SOURCES, description: 'Where the file was exported from. manual if unknown or anywhere else. For the Etsy Order Items file, match order_number to Order ID, full_name to Ship Name and item_price to Price, and leave status out: paid and shipped are read from its dates.' },
      only: { type: 'object', description: 'Only if the user wants some of the rows', required: ['column', 'values'], properties: { column: { type: 'string' }, values: { type: 'array', items: { type: 'string' } } } },
      status_values: { type: 'object', additionalProperties: { type: 'string', enum: ['paid', 'problem', 'ignored'] }, description: 'Meaning of payment status values Omnifill does not know. ignored is for cancelled or refunded orders, problem for unpaid ones.' },
      payment_quote: { type: 'string', description: 'Only without a status column: exact words from the user that say the orders are paid. Leave empty if they did not say.' },
      currency: { type: 'string', description: 'Three-letter code, only if the file does not say it and the user did' },
      without_prices: { type: 'boolean', description: 'Only if the user wants the orders without prices' },
      date_starts_with: { type: 'string', enum: ['day', 'month'], description: 'Only for dates like 03/04/2026, when it is clear' },
    },
  },
};

// For questions about a long file, such as which of its orders are missing in Omnifill.
const readFileRows = (file, args = {}) => {
  const table = parseTable(file?.content);
  if (!table) throw new Error('This file has no table that can be read.');
  const columns = Array.isArray(args.columns) && args.columns.length ? args.columns.map(String) : table.headers;
  const wrong = columns.find(header => !table.headers.includes(header));
  if (wrong) throw new Error(`There is no column "${wrong}". The columns are: ${list(table.headers)}.`);
  const text = String(args.contains || '').toLowerCase();
  const matches = table.rows.map((row, index) => ({ row, number: index + 1 })).filter(({ row }) => !text || Object.values(row).some(value => value.toLowerCase().includes(text)));
  const start = Math.max(0, (Number(args.start) || 1) - 1);
  const shown = [];
  let size = 0;
  for (const { row, number } of matches.slice(start, start + 400)) {
    const values = [number, ...columns.map(header => row[header].slice(0, 300))];
    size += JSON.stringify(values).length + 1;
    if (size > 20000) break;
    shown.push(values);
  }
  const next = start + shown.length;
  return { file: file.name, columns: ['row', ...columns], rows: shown, matchingRows: matches.length, ...(next < matches.length ? { nextStart: next + 1 } : {}) };
};

const READ_ROWS_TOOL = {
  type: 'function',
  name: 'omnifill_read_attached_rows',
  description: 'Read more rows of a long attached table when a question needs them. Ask only for the columns you need. Not needed for importing orders.',
  strict: false,
  parameters: {
    type: 'object',
    properties: {
      file: { type: 'string', description: 'File name, when more than one is attached' },
      columns: { type: 'array', items: { type: 'string' } },
      contains: { type: 'string', description: 'Only rows with this text in any column' },
      start: { type: 'integer', description: 'Start at this matching row, from nextStart' },
    },
  },
};

export { ORDER_FILE_TOOL, READ_ROWS_TOOL, readFileRows, describeFileForModel, describeOrderImport, isTableFile, ordersFromFile, parseTable, pickDelimiter, splitCells };
