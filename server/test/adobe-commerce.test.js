import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adobeCommerceOrdersPath,
  buildMagentoOAuthHeader,
  buildOAuthSignatureBaseString,
  normalizeAdobeCommerceOrder,
  pollAdobeCommerceOrders,
  redactAdobeCommerceSecrets,
} from '../adobe-commerce.js';

test('OAuth 1.0a HMAC-SHA256 signature matches Magento-style REST fixture', () => {
  const fixture = {
    method: 'GET',
    url: 'https://magento.example.com/rest/V1/products/1234?searchCriteria[currentPage]=1',
    consumerKey: 'consumer_key_from_magento_docs',
    consumerSecret: 'consumer_secret_from_magento_docs',
    token: 'access_token_from_magento_docs',
    tokenSecret: 'access_token_secret_from_magento_docs',
    nonce: '7f3d21b6a9c4',
    timestamp: 1700000000,
  };
  const baseString = buildOAuthSignatureBaseString(fixture.method, fixture.url, [
    ['oauth_consumer_key', fixture.consumerKey],
    ['oauth_nonce', fixture.nonce],
    ['oauth_signature_method', 'HMAC-SHA256'],
    ['oauth_timestamp', fixture.timestamp],
    ['oauth_version', '1.0'],
    ['oauth_token', fixture.token],
  ]);
  assert.equal(baseString, 'GET&https%3A%2F%2Fmagento.example.com%2Frest%2FV1%2Fproducts%2F1234&oauth_consumer_key%3Dconsumer_key_from_magento_docs%26oauth_nonce%3D7f3d21b6a9c4%26oauth_signature_method%3DHMAC-SHA256%26oauth_timestamp%3D1700000000%26oauth_token%3Daccess_token_from_magento_docs%26oauth_version%3D1.0%26searchCriteria%255BcurrentPage%255D%3D1');
  assert.equal(buildMagentoOAuthHeader(fixture).signature, 'Fug7K+l3iBluEcsWoldwHXWoD5ePuaWlZAb1LOilj04=');
});

test('orders path uses Adobe Commerce incremental search criteria', () => {
  const path = adobeCommerceOrdersPath({ cursorIso: '2026-05-01T12:00:00.000Z', page: 2 });
  assert.match(path, /^\/rest\/V1\/orders\?/);
  assert.match(path, /searchCriteria%5Bfilter_groups%5D%5B0%5D%5Bfilters%5D%5B0%5D%5Bfield%5D=updated_at/);
  assert.match(path, /searchCriteria%5BcurrentPage%5D=2/);
});

test('polling walks 100 item page then 30 item page and advances cursor with safety window', async () => {
  const pageOne = Array.from({ length: 100 }, (_, index) => ({
    entity_id: index + 1,
    increment_id: `10000${index}`,
    status: 'processing',
    updated_at: '2026-05-01T12:00:00Z',
  }));
  const pageTwo = Array.from({ length: 30 }, (_, index) => ({
    entity_id: 200 + index,
    increment_id: `20000${index}`,
    status: 'processing',
    updated_at: index === 29 ? '2026-05-01T12:30:00Z' : '2026-05-01T12:05:00Z',
  }));
  const calls = [];
  const result = await pollAdobeCommerceOrders({
    storeUrl: 'https://magento.example.com',
    credentials: {},
    cursorIso: '2026-05-01T00:00:00.000Z',
    requestFn: async ({ path }) => {
      calls.push(path);
      return { status: 200, headers: {}, data: { items: calls.length === 1 ? pageOne : pageTwo } };
    },
  });
  assert.equal(calls.length, 2);
  assert.equal(result.orders.length, 130);
  assert.equal(result.nextCursorIso, '2026-05-01T12:29:00.000Z');
});

test('normalization uses shipping assignment address and top-level order totals', () => {
  const normalized = normalizeAdobeCommerceOrder({
    entity_id: 42,
    increment_id: '000000042',
    created_at: '2026-05-01 10:00:00',
    updated_at: '2026-05-01 11:00:00',
    status: 'processing',
    order_currency_code: 'USD',
    grand_total: 59.99,
    customer_email: 'ada@example.com',
    customer_firstname: 'Ada',
    customer_lastname: 'Lovelace',
    billing_address: { firstname: 'Billing', lastname: 'Name', company: 'Billing Ltd', street: ['1 Billing Rd'], city: 'London', country_id: 'GB' },
    extension_attributes: {
      shipping_assignments: [{
        shipping: { address: { firstname: 'Ada', lastname: 'Lovelace', company: 'Engine Works', street: ['1 Algorithm Ave', 'Unit 2'], city: 'Oxford', region_code: 'OX', postcode: 'OX1', country_id: 'GB', telephone: '123' } },
      }],
    },
    items: [
      { item_id: 1, sku: 'ABC', name: 'Widget', qty_ordered: 2, price: 10, row_total_incl_tax: 24 },
      { item_id: 2, parent_item_id: 1, sku: 'CHILD', name: 'Child', qty_ordered: 1 },
    ],
  });
  assert.equal(normalized.sourceId, '42');
  assert.equal(normalized.source, 'adobe_commerce');
  assert.equal(normalized.addressLine1, '1 Algorithm Ave, Unit 2');
  assert.equal(normalized.company, 'Engine Works');
  assert.equal(normalized.items.length, 1);
  assert.equal(normalized.items[0].sku, 'ABC');
  assert.equal(normalized.amount, '59.99');
  assert.equal(normalized.rawPayload.entity_id, 42);
});

test('normalization falls back to billing address when shipping assignments are absent', () => {
  const normalized = normalizeAdobeCommerceOrder({
    entity_id: 43,
    increment_id: '000000043',
    billing_address: { firstname: 'Grace', lastname: 'Hopper', company: 'Compiler Inc', email: 'grace@example.com', street: ['2 Compiler St'], city: 'Arlington', region: 'VA', postcode: '22201', country_id: 'US' },
    items: [{ item_id: 1, sku: 'SKU', name: 'Product', qty_ordered: 1, row_total_incl_tax: 10 }],
  });
  assert.equal(normalized.firstName, 'Grace');
  assert.equal(normalized.addressLine1, '2 Compiler St');
  assert.equal(normalized.company, 'Compiler Inc');
  assert.equal(normalized.country, 'US');
});

test('redaction removes OAuth secrets from log strings', () => {
  const redacted = redactAdobeCommerceSecrets({
    oauth_consumer_key: 'ck_test',
    oauth_consumer_secret: 'cs_test',
    oauth_access_token: 'at_test',
    oauth_access_token_secret: 'ats_test',
  });
  assert.doesNotMatch(redacted, /ck_test|cs_test|at_test|ats_test/);
  assert.match(redacted, /\[redacted\]/);
});
