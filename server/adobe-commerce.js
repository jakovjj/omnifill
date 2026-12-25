import { createHmac, randomBytes } from 'node:crypto';
import { request as httpsRequest } from 'node:https';
import { request as httpRequest } from 'node:http';
import { safeRequestOptions } from './safe-network.js';
import { deliveryCompany } from './source-addresses.js';

export const ADOBE_COMMERCE_PROVIDER = 'adobe_commerce';
export const ADOBE_COMMERCE_STATES = new Set(['PENDING_SETUP', 'AWAITING_ACTIVATION', 'ACTIVE', 'FAILED']);
export const ADOBE_COMMERCE_PAGE_SIZE = 100;
export const ADOBE_COMMERCE_DEFAULT_BACKFILL_DAYS = 30;
export const ADOBE_COMMERCE_TERMINAL_STATUSES = new Set(['canceled', 'cancelled', 'closed']);

export const oauthPercentEncode = value => encodeURIComponent(String(value ?? ''))
  .replace(/[!'()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

const normalizeBaseUrl = rawUrl => {
  const url = new URL(rawUrl);
  url.hash = '';
  url.search = '';
  url.pathname = url.pathname.replace(/\/+$/, '') || '/';
  return url.toString();
};

const normalizedOAuthParameterString = params => params
  .flatMap(([key, value]) => Array.isArray(value) ? value.map(item => [key, item]) : [[key, value]])
  .filter(([, value]) => value !== undefined && value !== null)
  .map(([key, value]) => [oauthPercentEncode(key), oauthPercentEncode(value)])
  .sort(([aKey, aValue], [bKey, bValue]) => aKey === bKey ? aValue.localeCompare(bValue) : aKey.localeCompare(bKey))
  .map(([key, value]) => `${key}=${value}`)
  .join('&');

export const buildOAuthSignatureBaseString = (method, requestUrl, params = []) => {
  const url = new URL(requestUrl);
  const queryParams = [...url.searchParams.entries()];
  const parameterString = normalizedOAuthParameterString([...queryParams, ...params]);
  return [
    String(method || 'GET').toUpperCase(),
    normalizeBaseUrl(requestUrl),
    parameterString,
  ].map(oauthPercentEncode).join('&');
};

export const buildOAuthSignature = ({
  method = 'GET',
  url,
  params = [],
  consumerSecret,
  tokenSecret,
}) => {
  const baseString = buildOAuthSignatureBaseString(method, url, params);
  const signingKey = `${oauthPercentEncode(consumerSecret)}&${oauthPercentEncode(tokenSecret || '')}`;
  return createHmac('sha256', signingKey).update(baseString).digest('base64');
};

export const buildMagentoOAuthHeader = ({
  method = 'GET',
  url,
  consumerKey,
  consumerSecret,
  token = '',
  tokenSecret = '',
  verifier = '',
  nonce = randomBytes(16).toString('hex'),
  timestamp = Math.floor(Date.now() / 1000),
}) => {
  const oauthParams = [
    ['oauth_consumer_key', consumerKey],
    ['oauth_nonce', nonce],
    ['oauth_signature_method', 'HMAC-SHA256'],
    ['oauth_timestamp', timestamp],
    ['oauth_version', '1.0'],
  ];
  if (token) oauthParams.push(['oauth_token', token]);
  if (verifier) oauthParams.push(['oauth_verifier', verifier]);

  const signature = buildOAuthSignature({
    method,
    url,
    params: oauthParams,
    consumerSecret,
    tokenSecret,
  });
  const headerParams = [...oauthParams, ['oauth_signature', signature]];
  const header = `OAuth ${headerParams
    .map(([key, value]) => `${oauthPercentEncode(key)}="${oauthPercentEncode(value)}"`)
    .join(', ')}`;
  return { header, signature, nonce, timestamp };
};

export const normalizeAdobeCommerceStoreUrl = value => {
  try {
    const raw = String(value || '').trim();
    if (!raw) return null;
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    url.pathname = '';
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
};

export const adobeCommerceHostMatches = (storeUrl, value) => {
  if (!storeUrl || !value) return true;
  try {
    const storeHost = new URL(storeUrl).hostname.toLowerCase();
    const candidateHost = new URL(value).hostname.toLowerCase();
    return candidateHost === storeHost || candidateHost.endsWith(`.${storeHost}`) || storeHost.endsWith(`.${candidateHost}`);
  } catch {
    return true;
  }
};

const parseJsonBody = body => {
  if (!body) return {};
  try { return JSON.parse(body); } catch { return { message: body }; }
};

export const adobeCommerceRequestJson = ({
  storeUrl,
  method = 'GET',
  path,
  credentials,
  body,
  timeoutMs = 30000,
}) => new Promise((resolve, reject) => {
  const baseUrl = normalizeAdobeCommerceStoreUrl(storeUrl);
  if (!baseUrl) return reject(new Error('Invalid store URL'));
  const url = new URL(path, baseUrl);
  const payload = body === undefined ? null : JSON.stringify(body);
  const { header } = buildMagentoOAuthHeader({
    method,
    url: url.toString(),
    consumerKey: credentials.consumerKey,
    consumerSecret: credentials.consumerSecret,
    token: credentials.accessToken,
    tokenSecret: credentials.accessTokenSecret,
  });
  const transport = url.protocol === 'http:' ? httpRequest : httpsRequest;
  let safeOptions;
  try { safeOptions = safeRequestOptions(url.hostname); } catch (err) { return reject(err); }
  const req = transport({
    hostname: url.hostname,
    port: url.port || undefined,
    ...safeOptions,
    path: `${url.pathname}${url.search}`,
    method,
    timeout: timeoutMs,
    headers: {
      Authorization: header,
      Accept: 'application/json',
      ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
    },
  }, (res) => {
    let responseBody = '';
    res.on('data', chunk => responseBody += chunk);
    res.on('end', () => resolve({
      status: res.statusCode || 0,
      headers: res.headers || {},
      data: parseJsonBody(responseBody),
    }));
  });
  req.on('timeout', () => req.destroy(new Error('Request timed out')));
  req.on('error', reject);
  if (payload) req.write(payload);
  req.end();
});

export const adobeCommercePostForm = ({
  storeUrl,
  path,
  credentials,
  token = '',
  tokenSecret = '',
  verifier = '',
  timeoutMs = 30000,
}) => new Promise((resolve, reject) => {
  const baseUrl = normalizeAdobeCommerceStoreUrl(storeUrl);
  if (!baseUrl) return reject(new Error('Invalid store URL'));
  const url = new URL(path, baseUrl);
  const { header } = buildMagentoOAuthHeader({
    method: 'POST',
    url: url.toString(),
    consumerKey: credentials.consumerKey,
    consumerSecret: credentials.consumerSecret,
    token,
    tokenSecret,
    verifier,
  });
  const transport = url.protocol === 'http:' ? httpRequest : httpsRequest;
  let safeOptions;
  try { safeOptions = safeRequestOptions(url.hostname); } catch (err) { return reject(err); }
  const req = transport({
    hostname: url.hostname,
    port: url.port || undefined,
    ...safeOptions,
    path: `${url.pathname}${url.search}`,
    method: 'POST',
    timeout: timeoutMs,
    headers: {
      Authorization: header,
      Accept: 'application/x-www-form-urlencoded',
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': 0,
    },
  }, (res) => {
    let responseBody = '';
    res.on('data', chunk => responseBody += chunk);
    res.on('end', () => resolve({
      status: res.statusCode || 0,
      headers: res.headers || {},
      data: Object.fromEntries(new URLSearchParams(responseBody)),
      raw: responseBody,
    }));
  });
  req.on('timeout', () => req.destroy(new Error('Request timed out')));
  req.on('error', reject);
  req.end();
});

export const exchangeAdobeCommerceActivation = async ({ storeUrl, consumerKey, consumerSecret, verifier }) => {
  const requestToken = await adobeCommercePostForm({
    storeUrl,
    path: '/oauth/token/request',
    credentials: { consumerKey, consumerSecret },
  });
  if (requestToken.status < 200 || requestToken.status >= 300 || !requestToken.data.oauth_token || !requestToken.data.oauth_token_secret) {
    throw new Error(`Request token failed (${requestToken.status || 'unknown'})`);
  }
  const accessToken = await adobeCommercePostForm({
    storeUrl,
    path: '/oauth/token/access',
    credentials: { consumerKey, consumerSecret },
    token: requestToken.data.oauth_token,
    tokenSecret: requestToken.data.oauth_token_secret,
    verifier,
  });
  if (accessToken.status < 200 || accessToken.status >= 300 || !accessToken.data.oauth_token || !accessToken.data.oauth_token_secret) {
    throw new Error(`Access token failed (${accessToken.status || 'unknown'})`);
  }
  return {
    consumerKey,
    consumerSecret,
    accessToken: accessToken.data.oauth_token,
    accessTokenSecret: accessToken.data.oauth_token_secret,
  };
};

export const testAdobeCommerceConnection = async ({ storeUrl, credentials, requestFn = adobeCommerceRequestJson }) => {
  const response = await requestFn({
    storeUrl,
    credentials,
    path: '/rest/V1/store/storeConfigs',
    method: 'GET',
  });
  if (response.status >= 200 && response.status < 300) return { ok: true, data: response.data };
  return {
    ok: false,
    status: response.status,
    error: response.data?.message || response.data?.error || `Adobe Commerce error ${response.status}`,
  };
};

// Magento compares this text with its own UTC dates, which have no T or Z.
const magentoDate = value => {
  const date = new Date(/[TZ]/.test(String(value)) ? value : `${String(value).replace(' ', 'T')}Z`);
  return date.toISOString().slice(0, 19).replace('T', ' ');
};
const isoFromMagento = value => new Date(/[TZ]/.test(String(value)) ? value : `${String(value).replace(' ', 'T')}Z`).toISOString();

export const adobeCommerceOrdersPath = ({ cursorIso, page = 1, pageSize = ADOBE_COMMERCE_PAGE_SIZE }) => {
  const params = new URLSearchParams();
  params.set('searchCriteria[filter_groups][0][filters][0][field]', 'updated_at');
  params.set('searchCriteria[filter_groups][0][filters][0][value]', magentoDate(cursorIso));
  params.set('searchCriteria[filter_groups][0][filters][0][condition_type]', 'gt');
  params.set('searchCriteria[sortOrders][0][field]', 'updated_at');
  params.set('searchCriteria[sortOrders][0][direction]', 'ASC');
  params.set('searchCriteria[pageSize]', String(pageSize));
  params.set('searchCriteria[currentPage]', String(page));
  return `/rest/V1/orders?${params}`;
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const retryAfterMs = value => {
  const seconds = Number.parseInt(String(value || ''), 10);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const dateMs = Date.parse(String(value || ''));
  return Number.isFinite(dateMs) ? Math.max(0, dateMs - Date.now()) : 0;
};

const requestWithRetry = async (request, { attempts = 5 } = {}) => {
  let lastResponse = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await request();
      lastResponse = response;
      if (![429, 500, 502, 503, 504].includes(response.status)) return response;
      if (attempt === attempts) return response;
      const waitMs = retryAfterMs(response.headers?.['retry-after']) || Math.min(30000, 500 * (2 ** (attempt - 1)));
      await sleep(waitMs);
    } catch (error) {
      if (attempt === attempts) throw error;
      await sleep(Math.min(30000, 500 * (2 ** (attempt - 1))));
    }
  }
  return lastResponse;
};

export const adobeCommerceCursorStart = ({ lastCursor, backfillDays = ADOBE_COMMERCE_DEFAULT_BACKFILL_DAYS, now = new Date() } = {}) => {
  if (lastCursor) return new Date(lastCursor).toISOString();
  const days = Math.max(1, Math.min(365, Number.parseInt(backfillDays, 10) || ADOBE_COMMERCE_DEFAULT_BACKFILL_DAYS));
  return new Date(now.getTime() - days * 24 * 3600 * 1000).toISOString();
};

export const cursorMinusSafetyWindow = value => {
  const parsed = new Date(value || '').getTime();
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed - 60 * 1000).toISOString();
};

export const isAdobeCommerceTerminalOrder = order => ADOBE_COMMERCE_TERMINAL_STATUSES.has(String(order?.status || '').toLowerCase());

export const pollAdobeCommerceOrders = async ({
  storeUrl,
  credentials,
  cursorIso,
  includeTerminalOrders = false,
  requestFn = adobeCommerceRequestJson,
  pageSize = ADOBE_COMMERCE_PAGE_SIZE,
}) => {
  const orders = [];
  let page = 1;
  let maxUpdatedAt = cursorIso;
  for (;;) {
    const path = adobeCommerceOrdersPath({ cursorIso, page, pageSize });
    const response = await requestWithRetry(() => requestFn({ storeUrl, credentials, path, method: 'GET' }));
    if (response.status < 200 || response.status >= 300) {
      throw new Error(response.data?.message || response.data?.error || `Adobe Commerce error ${response.status}`);
    }
    const items = Array.isArray(response.data?.items) ? response.data.items : [];
    for (const order of items) {
      const updatedAt = order?.updated_at ? isoFromMagento(order.updated_at) : null;
      if (updatedAt && (!maxUpdatedAt || updatedAt > maxUpdatedAt)) maxUpdatedAt = updatedAt;
      if (!includeTerminalOrders && isAdobeCommerceTerminalOrder(order)) continue;
      orders.push(order);
    }
    // Asked for a page that does not exist, Magento sends the last one again, forever.
    if (items.length < pageSize || page * pageSize >= Number(response.data?.total_count ?? Infinity)) break;
    page += 1;
  }
  return {
    orders,
    pages: page,
    nextCursorIso: cursorMinusSafetyWindow(maxUpdatedAt) || cursorIso,
  };
};

const normalizeAmount = value => {
  const parsed = Number.parseFloat(String(value ?? '').replace(/[^0-9.-]+/g, ''));
  return Number.isFinite(parsed) ? parsed.toFixed(2) : null;
};

const normalizeQty = value => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? Math.max(1, Math.round(parsed)) : 1;
};

const adobeAddressLine = address => [address?.street?.[0], address?.street?.[1]]
  .filter(Boolean)
  .join(', ');

// A status can be renamed by the shop, the state behind it cannot.
const adobeOrderStatus = order => {
  const state = String(order?.state || order?.status || '').toLowerCase();
  if (['canceled', 'cancelled', 'closed'].includes(state)) return 'ignored';
  if (state === 'complete') return 'fulfilled';
  return state === 'processing' ? 'paid' : 'unpaid';
};

export const normalizeAdobeCommerceOrder = order => {
  const shippingAddress = order?.extension_attributes?.shipping_assignments?.[0]?.shipping?.address || null;
  const billingAddress = order?.billing_address || {};
  const address = shippingAddress || billingAddress || {};
  const items = (order?.items || [])
    .filter(item => item && (item.parent_item_id === null || item.parent_item_id === undefined || item.parent_item_id === ''))
    .map((item, index) => ({
      sourceItemId: item.item_id || `${order.entity_id || order.increment_id || 'adobe'}-${index}`,
      raw_name: item.name || item.sku || '',
      sku: item.sku || null,
      quantity: normalizeQty(item.qty_ordered),
      amount: normalizeAmount(item.row_total_incl_tax ?? item.row_total ?? item.price),
      currency: order.order_currency_code || order.base_currency_code || 'usd',
    }))
    .filter(item => item.raw_name || item.sku);
  const firstItem = items[0] || {};
  return {
    sourceId: String(order?.entity_id || order?.increment_id || ''),
    stripeId: null,
    source: ADOBE_COMMERCE_PROVIDER,
    date: order?.created_at ? isoFromMagento(order.created_at).slice(0, 10) : null,
    firstName: address.firstname || order?.customer_firstname || billingAddress.firstname || '',
    lastName: address.lastname || order?.customer_lastname || billingAddress.lastname || '',
    company: deliveryCompany(shippingAddress, billingAddress, value => value.street?.[0]),
    email: order?.customer_email || billingAddress.email || '',
    phone: address.telephone || billingAddress.telephone || '',
    addressLine1: adobeAddressLine(address) || adobeAddressLine(billingAddress),
    city: address.city || billingAddress.city || '',
    state: address.region_code || address.region || billingAddress.region_code || billingAddress.region || '',
    postalCode: address.postcode || billingAddress.postcode || '',
    country: address.country_id || billingAddress.country_id || '',
    product: firstItem.raw_name || order?.increment_id || 'Adobe Commerce Order',
    qty: firstItem.quantity || 1,
    amount: normalizeAmount(order?.grand_total) || '0.00',
    currency: String(order?.order_currency_code || order?.base_currency_code || 'usd').toLowerCase(),
    status: adobeOrderStatus(order),
    items,
    rawPayload: order,
    externalOrderNumber: order?.increment_id || '',
    updatedAt: order?.updated_at || '',
  };
};

export const redactAdobeCommerceSecrets = value => {
  const text = typeof value === 'string' ? value : JSON.stringify(value || {});
  return text
    .replace(/(oauth_(?:consumer_secret|access_token_secret|access_token|consumer_key)=)[^&\s"]+/gi, '$1[redacted]')
    .replace(/("(?:consumerSecret|accessTokenSecret|accessToken|consumerKey|oauth_consumer_secret|oauth_access_token_secret|oauth_access_token|oauth_consumer_key)"\s*:\s*")[^"]+"/gi, '$1[redacted]"');
};
