// Decides which orders go into a warehouse file. Every sending path (CSV, SFTP,
// ShipBob, email) uses this, so "ready" means the same everywhere. An order is either
// ready or needs a fix, and each export remembers what it already took.

import { hasFilters } from './rule-filters.js';

const ADDRESS_FIELDS = ['address_line1', 'street_name'];

const hasConnection = rule => Boolean(
  rule.partnerId || rule.sftpConnectionId || rule.sftpAutoPush || rule.shipbobConnectionId || rule.shipbobAutoPush
);

const hasStreetColumn = rule => {
  const mapping = Array.isArray(rule.mapping) ? rule.mapping : [];
  return !mapping.length || mapping.some(column => ADDRESS_FIELDS.includes(column?.field));
};

// A file without a street column (an ad audience, a mailing list) cannot ship
// anything, so it must never hold orders back or mark them as sent.
// "All Orders" is an overview, unless it is connected to a warehouse or is the
// only file the account has.
export const shippingRulesFrom = rules => {
  const active = rules.filter(rule => rule.active);
  const shipping = active.filter(rule => (
    hasConnection(rule) || (rule.criteria?.allOrders !== true && hasStreetColumn(rule))
  ));
  if (shipping.length) return shipping;
  return active.filter(rule => rule.criteria?.allOrders === true && hasStreetColumn(rule));
};

export const isShippingRule = (rule, rules) => {
  const others = rules.filter(other => other.id !== rule.id);
  return shippingRulesFrom([...others, { ...rule, active:true }]).some(other => other.id === rule.id);
};

// Items are rewritten when a shop syncs again, so their row ids cannot be used
// to remember what was sent.
export const exportItemKey = row => [
  String(row.item_raw_name || '').trim().toLowerCase(),
  row.item_product_id || '',
  Number(row.item_quantity) || 1,
].join('|');

export const groupRowsByOrder = rows => {
  const grouped = new Map();
  for (const row of rows) {
    if (!grouped.has(row.id)) grouped.set(row.id, []);
    grouped.get(row.id).push(row);
  }
  return grouped;
};

const blank = value => !String(value ?? '').trim();
const needsProduct = rule => rule.criteria?.requireProduct === true
  || ['productIds', 'notProductIds'].some(key => rule.criteria?.[key]?.length > 0);

// Only a one-line order can fall back to the product stored on the order itself.
const lineHasProduct = (row, orderRows) => Boolean(row.item_product_id || (orderRows.length === 1 && row.product_id));

// "Skip incomplete" options would drop an order without a word. Match without
// them, so it shows up as held with the reason instead.
const withCriteria = (rule, criteria) => ({ ...rule, criteria:{ ...(rule.criteria || {}), ...criteria } });
const lenient = rule => withCriteria(rule, { requireProduct:false, requireShippingAddress:false });
export const lineFits = (row, orderRows, rule, matches) => matches(row, lenient(rule))
  || (needsProduct(rule) && !lineHasProduct(row, orderRows) && matches(row, withCriteria(lenient(rule), { productIds:[] })));

// The rules an order goes to before this one, so an order never belongs to two warehouses.
// A Symbol, so they never end up in saved or sent JSON.
export const OTHERS = Symbol('others');

// A warehouse that chose some orders. Dates only say which batch, not whose order it is.
export const choosesOrders = rule => hasFilters(rule.criteria);

// Which of two export rules an order goes to when both fit. A rule that chose its orders
// comes before one that takes everything. Two that chose the same: the older one.
// Two files the seller hands over by hand stay as they were: the first one made gets it.
export const comesBefore = (other, rule) => {
  const [otherChose, chose] = [other, rule].map(choosesOrders);
  const main = value => value.criteria?.takesRest === true;
  if (!main(rule) && !rule.partnerId && !other.partnerId) return false;
  if (otherChose !== chose) return otherChose;
  if (!chose && main(other) !== main(rule)) return main(other);
  return other.id < rule.id;
};

// Whether a line goes to this warehouse. An item whose product is not known yet stays
// with the warehouse that chose by product, held, until somebody matches it.
export const lineBelongs = (row, orderRows, rule, matches) => lineFits(row, orderRows, rule, matches)
  && !(rule[OTHERS] || []).some(other => lineFits(row, orderRows, noDates(other), matches));

const holdReasons = (order, matchedRows, orderRows, rule) => {
  const reasons = [];
  if (order.duplicate_review_status === 'suspected') reasons.push('possible duplicate');
  else if (order.status === 'problem') reasons.push('marked for review');
  const required = [order.address_line1, order.city, order.country];
  if (rule.criteria?.requireShippingAddress === true) {
    required.push(order.postal_code, `${order.first_name || ''}${order.last_name || ''}`);
  }
  if (required.some(blank)) reasons.push('address incomplete');
  else if (order.address_check_status === 'invalid') reasons.push('address needs a fix');
  if (needsProduct(rule) && matchedRows.some(row => !lineHasProduct(row, orderRows))) reasons.push('product not matched');
  return reasons;
};

// Ignored orders never get here. "routed" means every warehouse got its part;
// "fulfilled" is the old hand-set mark for orders shipped some other way.
const handledElsewhere = order => order.status === 'routed' || Boolean(order.fulfilled);

// rows:    every line of every order, one row per product line
// sends:   Map orderId -> [{ ruleId, shipping, itemKeys }], what each export already took
// matches: (row, rule) => does this line belong to this export, whatever its status
export const selectShippingRows = ({ rows, rule, sends, matches, includeSent = false }) => {
  const result = { rows:[], held:[], alreadySentIds:[] };
  for (const [orderId, orderRows] of groupRowsByOrder(rows)) {
    const matched = orderRows.filter(row => lineBelongs(row, orderRows, rule, matches));
    if (!matched.length) continue;
    const order = orderRows[0];
    const orderSends = (sends.get(orderId) || []).filter(send => send.shipping);
    const sentKeys = new Set(orderSends.flatMap(send => send.itemKeys));
    const elsewhereKeys = new Set(orderSends.filter(send => send.ruleId !== rule.id).flatMap(send => send.itemKeys));
    const open = handledElsewhere(order) ? [] : matched.filter(row => !sentKeys.has(exportItemKey(row)));
    if (!open.length) {
      result.alreadySentIds.push(orderId);
      if (includeSent) result.rows.push(...matched.filter(row => !elsewhereKeys.has(exportItemKey(row))));
      continue;
    }
    const reasons = holdReasons(order, matched, orderRows, rule);
    if (reasons.length) {
      result.held.push({ orderId, reasons });
      continue;
    }
    result.rows.push(...open);
  }
  return result;
};

// A list (ad audience, mailing list) only remembers its own exports. It has nowhere to show a
// held order, so the "Hold incomplete orders" options do not count here.
export const selectListRows = ({ rows, rule, sends, matches, includeSent = false }) => {
  const result = { rows:[], held:[], alreadySentIds:[] };
  for (const [orderId, orderRows] of groupRowsByOrder(rows)) {
    const matched = orderRows.filter(row => matches(row, lenient(rule)));
    if (!matched.length) continue;
    const sent = (sends.get(orderId) || []).some(send => send.ruleId === rule.id);
    if (sent) result.alreadySentIds.push(orderId);
    if (!sent || includeSent) result.rows.push(...matched);
  }
  return result;
};

// True when some line of the order still has to go to another destination.
export const hasUnsentItems = ({ orderRows, sentKeys, shippingRules, matches }) => orderRows.some(row => (
  !sentKeys.has(exportItemKey(row))
  && shippingRules.some(rule => lineBelongs(row, orderRows, withCriteria(rule, { datePreset:'', dateFrom:'', dateTo:'' }), matches))
));

const noDates = rule => withCriteria(rule, { datePreset:'', dateFrom:'', dateTo:'' });

// The warehouses a line belongs to. Dates only choose what goes into a batch, so a line
// outside them still has its warehouse. They only decide between warehouses that both take it.
export const warehousesForLine = (row, shippingRules, matches, orderRows = [row]) => {
  const takes = shippingRules.filter(rule => lineBelongs(row, orderRows, noDates(rule), matches));
  const inDates = takes.filter(rule => lineFits(row, orderRows, rule, matches));
  return inDates.length ? inDates : takes;
};

// Everything that keeps an order out of the warehouse files, so the order list and
// the exports always agree. An order no warehouse takes only gets the basic checks.
export const orderHoldReasons = (orderRows, shippingRules, matches) => {
  const reasons = new Set();
  let taken = false;
  for (const rule of shippingRules.map(noDates)) {
    const matched = orderRows.filter(row => lineBelongs(row, orderRows, rule, matches));
    if (!matched.length) continue;
    taken = true;
    holdReasons(orderRows[0], matched, orderRows, rule).forEach(reason => reasons.add(reason));
  }
  if (!taken) holdReasons(orderRows[0], orderRows, orderRows, { criteria:{} }).forEach(reason => reasons.add(reason));
  return [...reasons];
};

// The part of an order an export takes, for filling its memory from older files.
export const ruleLines = (orderRows, rule, matches) => {
  const taken = orderRows.filter(row => lineBelongs(row, orderRows, noDates(rule), matches));
  return taken.length ? taken : orderRows;
};
