import test from 'node:test';
import assert from 'node:assert/strict';
import { selectHighestValueEmailConfig, selectAllQualifyingEmailConfigs } from '../order-email-registry.js';

const product = (id, overrides = {}) => ({
  id, sku: `SKU-${id}`, send_confirmation_email: 1, email_template_id: 1, email_extra_params: '{}', ...overrides,
});

test('no line item is from an opted-in product -> no email at all', () => {
  const productsById = new Map([[1, product(1, { send_confirmation_email: 0 })]]);
  const config = selectHighestValueEmailConfig({ items: [{ productId: 1, amount: '10' }], productsById, fallbackTemplateId: 1 });
  assert.equal(config.shouldSend, false);
});

test('an order with zero matching products at all -> no email', () => {
  const config = selectHighestValueEmailConfig({ items: [{ productId: 999, amount: '10' }], productsById: new Map(), fallbackTemplateId: 1 });
  assert.equal(config.shouldSend, false);
});

test('highest-value opted-in product wins, not just the first or highest-rank one', () => {
  const productsById = new Map([
    [1, product(1, { email_template_id: 5, sku: 'CBC-BASE' })],
    [2, product(2, { email_template_id: 9, sku: 'CBC-FOUNDER' })],
  ]);
  const config = selectHighestValueEmailConfig({
    items: [{ productId: 1, amount: '19.99' }, { productId: 2, amount: '89.00' }],
    productsById,
    fallbackTemplateId: 1,
  });
  assert.equal(config.shouldSend, true);
  assert.equal(config.templateId, 9);
  assert.equal(config.matchedSku, 'CBC-FOUNDER');
  assert.equal(config.matched, true);
});

test('a non-opted-in product never wins even if it has the highest value', () => {
  const productsById = new Map([
    [1, product(1, { email_template_id: 5, sku: 'CHEAP-OPTED-IN' })],
    [2, product(2, { email_template_id: 9, sku: 'EXPENSIVE-NOT-OPTED-IN', send_confirmation_email: 0 })],
  ]);
  const config = selectHighestValueEmailConfig({
    items: [{ productId: 1, amount: '5.00' }, { productId: 2, amount: '500.00' }],
    productsById,
    fallbackTemplateId: 1,
  });
  assert.equal(config.matchedSku, 'CHEAP-OPTED-IN');
});

test('opted-in product with no template_id falls back and is reported unmatched (real misconfiguration, not silence)', () => {
  const productsById = new Map([[1, product(1, { email_template_id: null })]]);
  const config = selectHighestValueEmailConfig({ items: [{ productId: 1, amount: '10' }], productsById, fallbackTemplateId: 42 });
  assert.equal(config.shouldSend, true);
  assert.equal(config.templateId, 42);
  assert.equal(config.matched, false);
});

test('extra_params come only from the winning product', () => {
  const productsById = new Map([
    [1, product(1, { email_extra_params: '{"cheap":true}' })],
    [2, product(2, { email_extra_params: '{"is_founder":true}' })],
  ]);
  const config = selectHighestValueEmailConfig({
    items: [{ productId: 1, amount: '5' }, { productId: 2, amount: '50' }],
    productsById,
    fallbackTemplateId: 1,
  });
  assert.deepEqual(config.extraParams, { is_founder: true });
});

test('per-SKU mode returns one config per distinct opted-in product, ignoring non-opted-in ones', () => {
  const productsById = new Map([
    [1, product(1, { sku: 'CBC-BASE' })],
    [2, product(2, { sku: 'CBC-FOUNDER' })],
    [3, product(3, { sku: 'NOT-OPTED-IN', send_confirmation_email: 0 })],
  ]);
  const configs = selectAllQualifyingEmailConfigs({
    items: [{ productId: 1, amount: '10' }, { productId: 2, amount: '90' }, { productId: 3, amount: '15' }],
    productsById,
    fallbackTemplateId: 1,
  });
  assert.equal(configs.length, 2);
  assert.deepEqual(configs.map(c => c.matchedSku).sort(), ['CBC-BASE', 'CBC-FOUNDER']);
});

test('per-SKU mode dedupes repeated line items of the same product into one config', () => {
  const productsById = new Map([[1, product(1)]]);
  const configs = selectAllQualifyingEmailConfigs({
    items: [{ productId: 1, amount: '10' }, { productId: 1, amount: '10' }],
    productsById,
    fallbackTemplateId: 1,
  });
  assert.equal(configs.length, 1);
});

test('per-SKU mode falls back independently per product', () => {
  const productsById = new Map([
    [1, product(1, { sku: 'HAS-TEMPLATE', email_template_id: 3 })],
    [2, product(2, { sku: 'NO-TEMPLATE', email_template_id: null })],
  ]);
  const configs = selectAllQualifyingEmailConfigs({
    items: [{ productId: 1, amount: '10' }, { productId: 2, amount: '10' }],
    productsById,
    fallbackTemplateId: 77,
  });
  const withTemplate = configs.find(c => c.matchedSku === 'HAS-TEMPLATE');
  const withoutTemplate = configs.find(c => c.matchedSku === 'NO-TEMPLATE');
  assert.equal(withTemplate.templateId, 3);
  assert.equal(withTemplate.matched, true);
  assert.equal(withoutTemplate.templateId, 77);
  assert.equal(withoutTemplate.matched, false);
});
