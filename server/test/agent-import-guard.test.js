import test from 'node:test';
import assert from 'node:assert/strict';
import { checkImportEvidence } from '../agent-import-guard.js';

const order = extra => ({ amount: 98, currency: 'EUR', status: 'paid', price_quote: '98 EUR total', payment_quote: 'paid today', items: [], ...extra });
const sourceText = 'Hi, 2 x Core Box for 98 EUR\n total, paid today by bank transfer.';

test('an order with a stated price and payment passes, without the quotes', () => {
  const [clean] = checkImportEvidence([order()], { sourceText });
  assert.deepEqual(clean, { amount: 98, currency: 'EUR', status: 'paid', items: [], source: 'manual' });
});

test('a missing, zero, or invented price is refused', () => {
  const text = 'Hi, 2 x Core Box please. It is paid today.';
  for (const extra of [{ price_quote: '' }, { price_quote: '98 EUR total' }, { amount: 0, price_quote: '2 x Core Box' }, { amount: undefined, price_quote: '2 x Core Box' }]) {
    assert.throws(() => checkImportEvidence([order(extra)], { sourceText: text }), /has not stated the price\./);
  }
});

test('payment has to be stated too', () => {
  assert.throws(() => checkImportEvidence([order({ payment_quote: 'paid' })], { sourceText: '2 x Core Box, 98 EUR total' }), /whether it is paid/);
});

test('a free replacement can be 0, and text in images only needs a quote', () => {
  assert.equal(checkImportEvidence([order({ amount: 0, price_quote: 'free replacement', payment_quote: 'free replacement' })], { sourceText: 'Send a free replacement' })[0].amount, 0);
  assert.equal(checkImportEvidence([order()], { hasImages: true }).length, 1);
  assert.throws(() => checkImportEvidence([order({ price_quote: '' })], { hasImages: true }), /the price/);
});

test('joined, shortened, or punctuated quotes still count, invented parts do not', () => {
  for (const quote of ['98 EUR total.', '"98 EUR total"; "paid today"', '2 x Core Box... 98 EUR', 'for 98 EUR\u2026']) {
    assert.equal(checkImportEvidence([order({ price_quote: quote })], { sourceText }).length, 1, quote);
  }
  assert.throws(() => checkImportEvidence([order({ price_quote: '98 EUR; 5 EUR shipping' })], { sourceText }), /the price/);
});
