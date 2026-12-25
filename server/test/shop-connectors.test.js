import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOPIFY_DETAILS_HIDDEN, createShopifyAccess, findShopifyShop, findWooCommerceStore, looksLikeHiddenShopifyDetails, shopifyDetailsProblem, shopifyProblem } from '../shop-connectors.js';
import { normalizeAdobeCommerceOrder, pollAdobeCommerceOrders } from '../adobe-commerce.js';
import { ordersFromFile } from '../order-file-import.js';

const woo = JSON.stringify({ namespaces: ['wp/v2', 'wc/v3'] });
const site = pages => async options => {
  const url = new URL(options?.url || options);
  return pages[url.href] || { status: 404, text: '', headers: {} };
};

test('a WooCommerce shop is found from any of its addresses', async () => {
  const request = site({ 'https://shop.example/wp-json/': { status: 200, text: woo, headers: {} } });
  for (const typed of ['shop.example', 'http://shop.example', 'https://shop.example/wp-admin/']) {
    assert.equal(await findWooCommerceStore(typed, { request }), 'https://shop.example');
  }
  await assert.rejects(findWooCommerceStore('https://other.example', { request }), /no WooCommerce shop was found/);
});

test('a WordPress site without WooCommerce is named as such', async () => {
  const request = site({ 'https://blog.example/wp-json/': { status: 200, text: '{"namespaces":["wp/v2"]}', headers: {} } });
  await assert.rejects(findWooCommerceStore('blog.example', { request }), /WooCommerce is not active/);
});

test('a Shopify shop is found by name, admin address or its own domain', async () => {
  const request = site({ 'https://cool.example/': { status: 200, text: '<script>Shopify.shop = "cool-123.myshopify.com";</script>', headers: {} } });
  assert.equal(await findShopifyShop('coolbrand', { request }), 'coolbrand.myshopify.com');
  assert.equal(await findShopifyShop('https://admin.shopify.com/store/coolbrand/orders', { request }), 'coolbrand.myshopify.com');
  assert.equal(await findShopifyShop('https://cool.example', { request }), 'cool-123.myshopify.com');
  await assert.rejects(findShopifyShop('https://none.example', { request }), /was not found/);
});

test('Shopify access is renewed once, also when several syncs need it together', async () => {
  let stored = { shop: 'a.myshopify.com', accessToken: 'old', refreshToken: 'r1', expiresAt: new Date(0).toISOString() };
  const posts = [];
  const access = createShopifyAccess({
    load: () => stored,
    save: (id, tokens) => { stored = { ...stored, ...tokens }; },
    post: async (shop, body) => { posts.push(body); return { status: 200, data: { access_token: 'new', refresh_token: 'r2', expires_in: 3600 } }; },
    clientId: 'id', clientSecret: 'secret',
  });
  const used = [];
  await Promise.all([1, 2, 3].map(() => access.call(1, async token => { used.push(token); return { status: 200 }; })));
  assert.deepEqual(used, ['new', 'new', 'new']);
  assert.deepEqual(posts.map(body => [body.grant_type, body.refresh_token]), [['refresh_token', 'r1']]);
  assert.equal(stored.refreshToken, 'r2');
});

test('Adobe Commerce paging ends when Magento repeats its last page', async () => {
  const items = [1, 2].map(entity_id => ({ entity_id, state: 'processing', updated_at: '2026-01-02 03:04:05' }));
  let calls = 0;
  const { orders } = await pollAdobeCommerceOrders({
    storeUrl: 'https://m.example', credentials: {}, cursorIso: '2026-01-01T00:00:00.000Z', pageSize: 2,
    requestFn: async () => { calls += 1; assert.ok(calls < 5); return { status: 200, data: { items, total_count: 2 } }; },
  });
  assert.deepEqual([orders.length, calls], [2, 1]);
});

test('only a paid Adobe Commerce order is ready, a completed one was sent', () => {
  const status = state => normalizeAdobeCommerceOrder({ entity_id: 1, state, items: [] }).status;
  assert.deepEqual(['processing', 'complete', 'new', 'payment_review', 'holded', 'canceled'].map(status),
    ['paid', 'fulfilled', 'unpaid', 'unpaid', 'unpaid', 'ignored']);
});

test('the dates in an Etsy file say what is paid and what was shipped', () => {
  const content = [
    'Sale Date,Item Name,Quantity,Price,Currency,Date Paid,Date Shipped,Ship Name,Ship Address1,Ship City,Ship Zipcode,Ship Country,Order ID',
    '12/20/26,Test Mug,2,10.00,EUR,12/20/2026,,Ana Test,Example Street,Zagreb,10000,Croatia,1',
    '12/20/26,Test Card,1,5.00,EUR,12/20/2026,,Ana Test,Example Street,Zagreb,10000,Croatia,1',
    '12/19/26,Test Mug,1,10.00,EUR,12/19/2026,12/20/2026,Ben Test,Example Square,Split,21000,Croatia,2',
    '12/19/26,Test Mug,1,10.00,EUR,,,Cid Test,Example Road,Split,21000,Croatia,3',
  ].join('\n');
  const { orders } = ordersFromFile({ name: 'etsy.csv', content }, {
    source: 'etsy',
    columns: { order_number: 'Order ID', full_name: 'Ship Name', address_line1: 'Ship Address1', city: 'Ship City', postal_code: 'Ship Zipcode', country: 'Ship Country', product: 'Item Name', quantity: 'Quantity', item_price: 'Price', currency: 'Currency', date: 'Sale Date' },
  }, { normalizeStatus: value => ({ canonical: value, known: true }), isStated: () => false, statedText: '' });
  assert.deepEqual(orders.map(order => [order.status, order.items.length]), [['paid', 2], ['fulfilled', 1], ['unpaid', 1]]);
});

test('a seller\u2019s own Shopify app gets new access with its keys, and wrong keys are explained', async () => {
  let stored = { shop: 'a.myshopify.com', accessToken: 'old', ownId: 'id', ownSecret: 'secret', expiresAt: new Date(0).toISOString() };
  let answer = { status: 200, data: { access_token: 'new', scope: 'read_orders', expires_in: 86399 } };
  const posts = [];
  const access = createShopifyAccess({
    load: () => stored,
    save: (id, tokens) => { stored = { ...stored, ...tokens }; },
    post: async (shop, body) => { posts.push(body); return answer; },
  });
  assert.equal(await access.call(1, async token => ({ status: 200, token })).then(result => result.token), 'new');
  assert.deepEqual(posts, [{ client_id: 'id', client_secret: 'secret', grant_type: 'client_credentials' }]);
  answer = { status: 200, data: { access_token: 'new', scope: 'read_products', expires_in: 86399 } };
  await assert.rejects(access.exchangeKeys('a.myshopify.com', 'id', 'secret'), /read_orders/);
  answer = { status: 400, data: { error: 'app_not_installed' } };
  await assert.rejects(access.exchangeKeys('a.myshopify.com', 'id', 'secret'), /Install app/);
  answer = { status: 400, data: { error: 'invalid_request', error_description: 'Missing or invalid client secret' } };
  await assert.rejects(access.exchangeKeys('a.myshopify.com', 'id', 'secret'), /Copy it again/);
  answer = { status: 404, data: {} };
  await assert.rejects(access.exchangeKeys('a.myshopify.com', 'id', 'secret'), /no shop at this address/);
  answer = { status: 400, data: { error: 'shop_not_permitted' } };
  await assert.rejects(access.exchangeKeys('a.myshopify.com', 'id', 'secret'), /another account/);
});

test('hidden names and addresses are noticed, digital orders are not mistaken for them', () => {
  const box = { line_items: [{ requires_shipping: true }] };
  assert.equal(looksLikeHiddenShopifyDetails([{ ...box, shipping_address: { country: 'Croatia' } }]), true);
  assert.equal(looksLikeHiddenShopifyDetails([{ ...box, shipping_address: { address1: 'Example 1' } }, box]), false);
  assert.equal(looksLikeHiddenShopifyDetails([{ line_items: [{ requires_shipping: false }] }]), false);
  assert.equal(shopifyDetailsProblem({ status: 200, data: { errors: [{ message: 'This app is not approved to use the address1 field.' }] } }), SHOPIFY_DETAILS_HIDDEN);
  assert.equal(shopifyDetailsProblem({ status: 200, data: { data: { orders: { nodes: [] } } } }), '');
  assert.equal(shopifyProblem('[API] This app is not approved to access REST endpoints with protected customer data.'), SHOPIFY_DETAILS_HIDDEN);
});
