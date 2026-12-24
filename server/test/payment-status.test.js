import assert from 'node:assert/strict';
import test from 'node:test';
import { isShippingColumn, isUnpaidWord } from '../payment-status.js';

test('knows the words for an order nobody paid for yet', () => {
  for (const word of ['pending', 'Pending payment', 'partially_paid', 'on-hold', 'AUTHORIZED', 'unpaid', 'Not paid']) assert.equal(isUnpaidWord(word), true, word);
  for (const word of ['paid', 'processing', 'completed', 'succeeded', 'refunded', 'fulfilled', '', null]) assert.equal(isUnpaidWord(word), false, String(word));
});

test('a shipping column says nothing about the payment', () => {
  assert.equal(isShippingColumn('Fulfillment Status'), true);
  assert.equal(isShippingColumn('Financial Status'), false);
});
