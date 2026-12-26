import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatOrderMoney,
  formatOrderMoneyDisplay,
  currencySymbol,
  formatOrderAddressHtml,
  resolveConfirmationAddressLines,
  resolveConfirmationLineItems,
  buildConfirmationPayload,
} from '../order-confirmation-email.js';

test('formats money using the order\'s real currency, not a hardcoded EUR default', () => {
  assert.equal(formatOrderMoney('19.9', 'usd'), '19.90');
  assert.equal(formatOrderMoney('19.999', 'eur'), '20.00');
});

test('zero-decimal and three-decimal currencies format with the correct precision', () => {
  assert.equal(formatOrderMoney('1900', 'jpy'), '1900');
  assert.equal(formatOrderMoney('19.5', 'kwd'), '19.500');
});

test('address is HTML-escaped before line breaks are inserted, and breaks survive', () => {
  const html = formatOrderAddressHtml({
    address_line1: '<script>alert(1)</script> & Co',
    city: 'Springfield',
    state: 'IL',
    postal_code: '62704',
    country: 'USA',
  });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('&amp; Co'));
  assert.ok(html.includes('<br>'));
  assert.equal(html.split('<br>').length, 3); // line1, city/state/zip, country
});

test('resolveConfirmationAddressLines leads with the recipient name, then unescaped address lines', () => {
  const lines = resolveConfirmationAddressLines({
    firstName: 'Jan',
    lastName: 'Novák',
    address_line1: 'Veveří 12',
    city: 'Brno',
    postal_code: '602 00',
    country: 'Czechia',
  });
  assert.deepEqual(lines, ['Jan Novák', 'Veveří 12', 'Brno, 602 00', 'Czechia']);
});

test('resolveConfirmationAddressLines drops blank lines (no name, no address line 2)', () => {
  const lines = resolveConfirmationAddressLines({
    address_line1: '123 Main St',
    city: 'Springfield',
    country: 'USA',
  });
  assert.deepEqual(lines, ['123 Main St', 'Springfield', 'USA']);
});

test('payload carries both the HTML address and the plain address_lines array', () => {
  const order = {
    id: 'OF-6', email: 'buyer@example.com', firstName: 'Jan', lastName: 'Novák',
    address_line1: 'Veveří 12', city: 'Brno', postal_code: '602 00', country: 'Czechia',
    amount: '34.90', currency: 'eur',
  };
  const config = { templateId: 1, matchedSku: null, extraParams: {}, matched: false };
  const payload = buildConfirmationPayload({ order, items: [], config, sender: { email: 's@x.com', name: 'Shop' } });
  assert.deepEqual(payload.params.address_lines, ['Jan Novák', 'Veveří 12', 'Brno, 602 00', 'Czechia']);
  assert.ok(payload.params.address.includes('<br>'));
});

test('multi-item order carries every line item in params.items', () => {
  const order = { id: 'OF-1', email: 'buyer@example.com', firstName: 'Ann', amount: '59.97', currency: 'usd', source: 'stripe' };
  const items = [
    { displayName: 'Base Edition', quantity: 1, amount: '19.99', currency: 'usd' },
    { displayName: 'Deluxe Upgrade Pack', quantity: 2, amount: '39.98', currency: 'usd' },
  ];
  const config = { templateId: 1, matchedSku: 'CBC-DELUXE', extraParams: {}, matched: true };
  const payload = buildConfirmationPayload({ order, items, config, sender: { email: 's@x.com', name: 'Shop' } });
  assert.equal(payload.params.items.length, 2);
  assert.equal(payload.params.items[1].name, 'Deluxe Upgrade Pack');
  assert.equal(payload.params.items[1].qty, 2);
  assert.equal(payload.params.items[1].line_total, '39.98');
});

test('bccSelf adds the account email as a bcc recipient with the same params, unset by default', () => {
  const order = { id: 'OF-5', email: 'buyer@example.com', firstName: 'Cam', amount: '10', currency: 'usd' };
  const config = { templateId: 1, matchedSku: null, extraParams: {}, matched: false };
  const withoutBcc = buildConfirmationPayload({ order, items: [], config, sender: { email: 's@x.com', name: 'Shop' } });
  assert.equal(withoutBcc.bcc, undefined);

  const withBcc = buildConfirmationPayload({ order, items: [], config, sender: { email: 's@x.com', name: 'Shop' }, bccSelf: 'owner@shop.com' });
  assert.deepEqual(withBcc.bcc, [{ email: 'owner@shop.com' }]);
  assert.deepEqual(withBcc.params, withoutBcc.params); // exact same parameters as the customer's copy
});

test('first_name falls back to empty string, never null', () => {
  const order = { id: 'OF-2', email: 'buyer@example.com', firstName: null, amount: '10', currency: 'usd' };
  const config = { templateId: 1, matchedSku: null, extraParams: {}, matched: false };
  const payload = buildConfirmationPayload({ order, items: [], config, sender: { email: 's@x.com', name: 'Shop' } });
  assert.equal(payload.params.first_name, '');
  assert.notEqual(payload.params.first_name, null);
});

test('legacy orders with no order_items rows still produce exactly one synthesized line item', () => {
  const order = { product: 'Widget', qty: 3, amount: '15.00', currency: 'usd' };
  const items = resolveConfirmationLineItems(order, []);
  assert.equal(items.length, 1);
  assert.equal(items[0].displayName, 'Widget');
  assert.equal(items[0].quantity, 3);
});

test('currency symbol and display amount follow the order\'s currency, never hardcoded EUR', () => {
  assert.equal(currencySymbol('gbp'), '£');
  assert.equal(currencySymbol('usd'), '$');
  assert.equal(formatOrderMoneyDisplay('19.99', 'gbp'), '£19.99');
  assert.equal(formatOrderMoneyDisplay('19.99', 'sek'), '19.99 kr'); // suffix currency
  assert.equal(formatOrderMoneyDisplay('19.99', 'xyz'), '19.99 XYZ'); // unknown currency: code, not a guessed symbol
});

test('payload exposes currency_symbol and *_display params so the Brevo template never has to hardcode a symbol', () => {
  const order = { id: 'OF-4', email: 'buyer@example.com', firstName: 'Ben', amount: '25.00', currency: 'gbp', source: 'stripe' };
  const items = [{ displayName: 'Widget', quantity: 1, amount: '25.00', currency: 'gbp' }];
  const config = { templateId: 1, matchedSku: null, extraParams: {}, matched: false };
  const payload = buildConfirmationPayload({ order, items, config, sender: { email: 's@x.com', name: 'Shop' } });
  assert.equal(payload.params.currency_symbol, '£');
  assert.equal(payload.params.order_total_display, '£25.00');
  assert.equal(payload.params.items[0].line_total_display, '£25.00');
  assert.notEqual(payload.params.currency_symbol, '€');
});

test('extra_params from the winning config are merged into params without overwriting core fields', () => {
  const order = { id: 'OF-3', email: 'buyer@example.com', amount: '10', currency: 'usd' };
  const config = { templateId: 2, matchedSku: 'CBC-FOUNDER', extraParams: { is_founder: true }, matched: true };
  const payload = buildConfirmationPayload({ order, items: [], config, sender: { email: 's@x.com', name: 'Shop' } });
  assert.equal(payload.params.is_founder, true);
  assert.equal(payload.templateId, 2);
});

test('HTML typed into a name or an address does not reach the email', () => {
  const order = { id: 'OF-9', email: 'buyer@example.com', firstName: '<a href=x>Ann', lastName: 'B', address_line1: '<b>1 Main St', city: 'Springfield', country: 'USA', amount: '1', currency: 'usd' };
  const { params } = buildConfirmationPayload({ order, items: [], config: { templateId: 1, extraParams: {} }, sender: { email: 's@x.com', name: 'Shop' } });
  assert.doesNotMatch([params.first_name, ...params.address_lines].join(), /[<>]/);
});
