import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportItemKey, hasUnsentItems, isShippingRule, orderHoldReasons, selectListRows, selectShippingRows, shippingRulesFrom,
} from '../export-selection.js';

const rule = (id, criteria = {}, extra = {}) => ({ id, active:true, criteria, mapping:[{ field:'address_line1' }], ...extra });
const line = (id, product, extra = {}) => ({
  id, status:'paid', first_name:'Ana', last_name:'Kos', address_line1:'Ilica 1', city:'Zagreb', postal_code:'10000', country:'HR',
  item_raw_name:`product ${product}`, item_product_id:product, item_quantity:1, ...extra,
});
const matches = (row, r) => {
  const c = r.criteria || {};
  return (!c.productIds?.length || c.productIds.includes(row.item_product_id))
    && (!c.requireShippingAddress || Boolean(row.address_line1))
    && (!c.dateFrom || row.date >= c.dateFrom);
};
const ids = rows => rows.map(row => `${row.id}:${row.item_product_id}`);
const send = (ruleId, rows, shipping = true) => ({ ruleId, shipping, itemKeys:rows.map(exportItemKey) });

test('a file without a street column is a list, not a warehouse', () => {
  const ads = rule(2, {}, { mapping:[{ field:'email' }] });
  const all = rule(3, { allOrders:true });
  const warehouse = rule(1);
  assert.deepEqual(shippingRulesFrom([warehouse, ads, all]).map(r => r.id), [1]);
  assert.deepEqual(shippingRulesFrom([ads, all]).map(r => r.id), [3]);
  assert.equal(isShippingRule(ads, [warehouse, ads]), false);
  assert.equal(isShippingRule({ ...warehouse, active:false }, [ads, all]), true);
});

test('an order split between two warehouses stays open until both have their part', () => {
  const first = rule(1, { productIds:[1] });
  const second = rule(2, { productIds:[2], dateFrom:'2099-01-01' });
  const rows = [line('A', 1, { date:'2026-12-01' }), line('A', 2, { date:'2026-12-01' })];
  const picked = selectShippingRows({ rows, rule:first, sends:new Map(), matches }).rows;
  assert.deepEqual(ids(picked), ['A:1']);
  const sentKeys = new Set(picked.map(exportItemKey));
  assert.equal(hasUnsentItems({ orderRows:rows, sentKeys, shippingRules:[first, second], matches }), true);
  const sends = new Map([['A', [send(1, picked)]]]);
  assert.deepEqual(selectShippingRows({ rows, rule:first, sends, matches }).alreadySentIds, ['A']);
  const rest = selectShippingRows({ rows, rule:rule(2, { productIds:[2] }), sends, matches }).rows;
  assert.deepEqual(ids(rest), ['A:2']);
  assert.equal(hasUnsentItems({ orderRows:rows, sentKeys:new Set(rows.map(exportItemKey)), shippingRules:[first, second], matches }), false);
});

test('two warehouses never both get the same item, even when sent ones are included', () => {
  const rows = [line('A', 1)];
  const sends = new Map([['A', [send(1, rows)]]]);
  assert.deepEqual(selectShippingRows({ rows, rule:rule(2), sends, matches }).rows, []);
  assert.deepEqual(selectShippingRows({ rows, rule:rule(2), sends, matches, includeSent:true }).rows, []);
  assert.deepEqual(ids(selectShippingRows({ rows, rule:rule(1), sends, matches, includeSent:true }).rows), ['A:1']);
});

test('orders that need a fix are held with the reason instead of exported or dropped', () => {
  const rows = [
    line('ok', 1),
    line('address', 1, { address_check_status:'invalid' }),
    line('blank', 1, { address_line1:'' }),
    line('review', 1, { status:'problem' }),
    line('twice', 1, { status:'problem', duplicate_review_status:'suspected' }),
    line('unknown', null),
    line('half', 1), line('half', null),
  ];
  const result = selectShippingRows({ rows, rule:rule(1, { productIds:[1], requireShippingAddress:true }), sends:new Map(), matches });
  assert.deepEqual(ids(result.rows), ['ok:1']);
  assert.deepEqual(Object.fromEntries(result.held.map(item => [item.orderId, item.reasons.join()])), {
    address:'address needs a fix', blank:'address incomplete', review:'marked for review',
    twice:'possible duplicate', unknown:'product not matched', half:'product not matched',
  });
});

test('sent orders stay out unless asked for', () => {
  const rows = [line('new', 1), line('sent', 1, { status:'routed' }), line('shipped myself', 1, { fulfilled:1 })];
  assert.deepEqual(ids(selectShippingRows({ rows, rule:rule(1), sends:new Map(), matches }).rows), ['new:1']);
  assert.equal(selectShippingRows({ rows, rule:rule(1), sends:new Map(), matches, includeSent:true }).rows.length, 3);
});

test('a list remembers only its own exports and never affects a warehouse', () => {
  const rows = [line('A', 1), line('B', 1, { status:'routed' })];
  const sends = new Map([['A', [send(9, [rows[0]], false)]]]);
  const list = rule(9, {}, { mapping:[{ field:'email' }] });
  assert.deepEqual(ids(selectListRows({ rows, rule:list, sends, matches }).rows), ['B:1']);
  assert.deepEqual(ids(selectShippingRows({ rows, rule:rule(1), sends, matches }).rows), ['A:1']);
});

test('the order list holds an order for the same reasons as the exports', () => {
  const warehouse = rule(1, { productIds:[1], dateFrom:'2099-01-01' });
  assert.deepEqual(orderHoldReasons([line('A', 1)], [warehouse], matches), []);
  assert.deepEqual(orderHoldReasons([line('A', null)], [warehouse], matches), ['product not matched']);
  assert.deepEqual(orderHoldReasons([line('A', 1, { address_check_status:'invalid', phone:'' })], [warehouse], matches), ['address needs a fix']);
  assert.deepEqual(orderHoldReasons([line('A', 2, { city:'' })], [warehouse], matches), ['address incomplete']);
  assert.deepEqual(orderHoldReasons([line('A', null)], [], matches), []);
});
