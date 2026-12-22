import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiKeyCapabilities, hasCapability, collectPurchasedSkus } from '../api-key-capabilities.js';

test('normalizes supported API key capabilities and ignores invalid values', () => {
  assert.deepEqual(normalizeApiKeyCapabilities(['products', 'stock', 'email_validation', 'bogus']), ['products', 'stock', 'email_validation']);
  assert.deepEqual(normalizeApiKeyCapabilities('products'), ['products']);
  assert.deepEqual(normalizeApiKeyCapabilities(null), []);
});

test('checks capability membership for API keys', () => {
  const capabilities = ['products', 'stock'];
  assert.equal(hasCapability(capabilities, 'products'), true);
  assert.equal(hasCapability(capabilities, 'stock'), true);
  assert.equal(hasCapability(capabilities, 'email_validation'), false);
});

test('collects unique purchased SKUs from order rows', () => {
  const rows = [
    { sku: 'SKU-1' },
    { sku: 'SKU-2' },
    { sku: 'SKU-1' },
    { sku: '' },
    { sku: 'SKU-3' },
  ];
  assert.deepEqual(collectPurchasedSkus(rows), ['SKU-1', 'SKU-2', 'SKU-3']);
});
