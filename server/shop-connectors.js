// Finds the right shop from whatever address a seller pastes, and keeps Shopify access alive.
import { safeRequestText } from './safe-network.js';

export class ShopAddressError extends Error {}

const MAX_REDIRECTS = 4;
const SHOPIFY_DOMAIN = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;

const parseAddress = value => {
  const raw = String(value || '').trim();
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
};

// Shops often move visitors, for example from example.com to www.example.com.
const readFollowingRedirects = async (address, request) => {
  let url = new URL(address);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await request(url.toString(), { timeoutMs:15000, headers:{ Accept:'text/html,application/json', 'User-Agent':'Omnifill' } });
    const location = [301, 302, 303, 307, 308].includes(response.status) && response.headers.location;
    if (!location) return { ...response, url };
    url = new URL(location, url);
  }
  throw new ShopAddressError('this address keeps redirecting. Paste the address your shop opens on');
};

const parseJson = text => {
  try { return JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch { return null; }
};

// Returns the address the shop's order API really answers on. WooCommerce only accepts
// keys in the address over https, so an http address can never work.
export const findWooCommerceStore = async (value, { request = safeRequestText } = {}) => {
  const typed = parseAddress(value);
  if (!typed) throw new ShopAddressError('enter the web address of your shop, like https://example.com');
  typed.protocol = 'https:';
  if (typed.port === '80') typed.port = '';
  const folder = typed.pathname.replace(/\/(wp-admin|wp-login\.php|wp-json)(\/.*)?$/, '').replace(/\/+$/, '');
  let blocked = 0;
  let hasWordPress = false;
  let answered = false;
  for (const path of [...new Set([folder, ''])]) {
    let response;
    try {
      response = await readFollowingRedirects(`${typed.origin}${path}/wp-json/`, request);
    } catch (error) {
      if (error instanceof ShopAddressError) throw error;
      continue;
    }
    answered = true;
    const index = parseJson(response.text);
    if (!Array.isArray(index?.namespaces)) {
      if ([401, 403, 429, 503].includes(response.status)) blocked = response.status;
      continue;
    }
    hasWordPress = true;
    if (response.url.protocol !== 'https:') throw new ShopAddressError('this shop does not use https, which WooCommerce needs for connecting');
    if (index.namespaces.includes('wc/v3')) return `${response.url.origin}${response.url.pathname.replace(/\/wp-json\/?$/, '')}`;
  }
  if (!answered) throw new ShopAddressError(`${typed.hostname} did not answer over https. Check the address`);
  if (hasWordPress) throw new ShopAddressError(`${typed.hostname} is a WordPress site, but WooCommerce is not active on it`);
  if (blocked) throw new ShopAddressError(`${typed.hostname} blocked Omnifill (error ${blocked}). Allow the WordPress REST API in your security plugin or firewall`);
  throw new ShopAddressError(`no WooCommerce shop was found at ${typed.hostname}. If it is there, set WordPress Settings, Permalinks to anything but Plain`);
};

// A shop's own domain says nothing about its myshopify.com name, so the shop is asked.
export const findShopifyShop = async (value, { request = safeRequestText } = {}) => {
  const raw = String(value || '').trim().toLowerCase();
  const adminName = raw.match(/admin\.shopify\.com\/store\/([a-z0-9-]+)/)?.[1];
  const name = adminName || (/^[a-z0-9][a-z0-9-]*$/.test(raw) ? raw : '');
  if (name) return `${name}.myshopify.com`;
  const url = parseAddress(raw);
  if (!url) throw new ShopAddressError('enter your shop name or address, like coolbrand.myshopify.com');
  if (SHOPIFY_DOMAIN.test(url.hostname)) return url.hostname;
  let page = '';
  try { page = (await readFollowingRedirects(`https://${url.hostname}/`, request)).text; } catch {}
  const shop = page.match(/Shopify\.shop\s*=\s*["']([a-z0-9-]+\.myshopify\.com)["']/i)?.[1]?.toLowerCase();
  if (shop) return shop;
  throw new ShopAddressError(`the Shopify name of ${url.hostname} was not found. Use the address ending in .myshopify.com, it is in Shopify under Settings, Domains`);
};

// Shopify answers with codes. These say what the seller has to do about it.
const SHOPIFY_KEY_PROBLEMS = {
  shop_not_permitted:'This Shopify app belongs to another account than your shop. Create it with the login you use for this shop',
  application_cannot_be_found:'Shopify does not know this Client ID. Copy it again from the app\u2019s Settings',
  app_not_installed:'The app is not installed on this shop yet. In the Dev Dashboard, open it and choose Install app',
  invalid_client:'Shopify did not accept the Client secret. Copy it again from the app\u2019s Settings',
};
export const SHOPIFY_DETAILS_HIDDEN = 'Shopify is hiding your customers\u2019 names and addresses from Omnifill. In the Shopify Dev Dashboard, open your app, then Settings. Next to Protected customer data, choose Manage. Select customer data, name, email, phone and address, and save. Then try again.';
const SHOPIFY_ORDERS_DENIED = 'The Shopify app may not read orders. In the Dev Dashboard, release a version with the scope read_orders and install it again.';

export const shopifyProblem = reason => {
  const text = String(reason || '');
  if (/protected customer data|not approved to (access|use)/i.test(text)) return SHOPIFY_DETAILS_HIDDEN;
  if (/read_orders|merchant approval/i.test(text)) return SHOPIFY_ORDERS_DENIED;
  return '';
};

// Without approval for the single fields, Shopify still sends the orders, just without them.
export const looksLikeHiddenShopifyDetails = orders => {
  const shipped = orders.filter(order => (order.line_items || []).some(line => line.requires_shipping !== false));
  return shipped.length > 0 && !shipped.some(order => order.shipping_address?.address1 || order.billing_address?.address1);
};

export const SHOPIFY_DETAILS_QUERY = '{ orders(first: 1) { nodes { email phone shippingAddress { name address1 phone } } } }';
export const shopifyDetailsProblem = ({ status, data }) => {
  const errors = Array.isArray(data?.errors) ? data.errors : data?.errors ? [data.errors] : [];
  const found = errors.map(error => shopifyProblem(typeof error === 'string' ? error : error?.message)).find(Boolean);
  if (found) return found;
  return errors.some(error => error?.extensions?.code === 'ACCESS_DENIED') ? SHOPIFY_DETAILS_HIDDEN
    : status === 200 ? '' : `Shopify did not answer the check (error ${status}). Try again`;
};

// Shopify access lasts an hour, or a day with a seller's own app. Two refreshes at once would cancel each other, so every
// caller of the same shop waits for the same one.
export const createShopifyAccess = ({ load, save, post, clientId, clientSecret, now = () => Date.now() }) => {
  const running = new Map();
  const EARLY_MS = 5 * 60 * 1000;

  const tokensFrom = data => ({
    accessToken:data.access_token,
    refreshToken:data.refresh_token || null,
    expiresAt:data.expires_in ? new Date(now() + Number(data.expires_in) * 1000).toISOString() : null,
  });
  const lost = () => Object.assign(new Error('Shopify no longer accepts this connection. Disconnect Shopify and connect it again.'), { needsReconnect:true });

  // A seller's own app gets new access with its keys alone.
  const keysToken = async (shop, id, secret) => {
    const { status, data } = await post(shop, { client_id:id, client_secret:secret, grant_type:'client_credentials' });
    if (status === 200 && data.access_token) return { ...tokensFrom(data), scope:String(data.scope || '') };
    const problem = SHOPIFY_KEY_PROBLEMS[data?.error]
      || (/client secret/i.test(`${data?.error} ${data?.error_description}`) ? SHOPIFY_KEY_PROBLEMS.invalid_client : '')
      || (status === 404 ? 'Shopify has no shop at this address. Copy it from Settings, Domains in Shopify: it ends in .myshopify.com' : '');
    if (problem || (status >= 400 && status < 500)) throw new ShopAddressError(problem || data?.error_description || data?.error || `Shopify did not accept these keys (error ${status})`);
    throw new Error(`Shopify did not answer (error ${status}). Try again in a minute.`);
  };

  const refresh = async (userId, { shop, refreshToken, ownId, ownSecret }) => {
    if (ownId) {
      const tokens = await keysToken(shop, ownId, ownSecret);
      save(userId, tokens);
      return tokens.accessToken;
    }
    const { status, data } = await post(shop, { client_id:clientId, client_secret:clientSecret, grant_type:'refresh_token', refresh_token:refreshToken });
    if (status === 200 && data.access_token) {
      const tokens = tokensFrom(data);
      save(userId, { ...tokens, refreshToken:tokens.refreshToken || refreshToken });
      return tokens.accessToken;
    }
    if (status === 400 || status === 401) throw lost();
    throw new Error(`Shopify did not renew the connection (error ${status}). Omnifill tries again at the next sync.`);
  };

  const token = (userId, { force = false } = {}) => {
    if (running.has(userId)) return running.get(userId);
    const stored = load(userId);
    if (!stored?.accessToken || !stored.shop) return Promise.resolve('');
    const expired = stored.expiresAt && new Date(stored.expiresAt).getTime() - EARLY_MS <= now();
    if (!force && !expired) return Promise.resolve(stored.accessToken);
    if (!stored.refreshToken && !stored.ownId) return Promise.reject(lost());
    const run = refresh(userId, stored).finally(() => running.delete(userId));
    running.set(userId, run);
    return run;
  };

  return {
    // The access for a seller's own app, once it may really read orders.
    exchangeKeys:async (shop, id, secret) => {
      const tokens = await keysToken(shop, id, secret);
      if (!/\b(read|write)_orders\b/.test(tokens.scope)) throw new ShopAddressError(SHOPIFY_ORDERS_DENIED);
      return tokens;
    },
    exchangeCode:async (shop, code) => {
      const { status, data } = await post(shop, { client_id:clientId, client_secret:clientSecret, code, expiring:'1' });
      if (status !== 200 || !data.access_token) throw new Error(data?.error_description || data?.error || `shopify_${status}`);
      return tokensFrom(data);
    },
    token,
    // send(accessToken) is repeated once with fresh access when Shopify says the old one is over.
    call:async (userId, send) => {
      const used = await token(userId);
      const response = await send(used);
      if (response.status !== 401) return response;
      // Someone else may have renewed it in the meantime.
      const current = load(userId)?.accessToken;
      const again = await send(current && current !== used ? current : await token(userId, { force:true }));
      if (again.status === 401) throw lost();
      return again;
    },
  };
};
