// Outbound connections to hosts that users type in (SFTP, WooCommerce,
// Adobe Commerce) must never reach this server, its LAN or other internal
// addresses. Every check runs on the address that is actually dialled, at
// connection time, so a hostname that later re-resolves (DNS rebinding) is
// checked again.
import { BlockList, isIP } from 'node:net';
import { lookup as dnsLookup } from 'node:dns';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';

const blocked = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked.addSubnet(net, prefix, 'ipv4');
for (const [net, prefix] of [
  ['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10],
  ['ff00::', 8], ['2001:db8::', 32], ['100::', 64], ['2001::', 32], ['2002::', 16],
]) blocked.addSubnet(net, prefix, 'ipv6');

const embeddedIpv4 = (ip) => {
  const lower = ip.toLowerCase();
  // IPv4-mapped (::ffff:a.b.c.d), IPv4-compatible (::a.b.c.d) and NAT64 (64:ff9b::a.b.c.d)
  const dotted = lower.match(/^(?:::ffff:|::|64:ff9b::)(\d+\.\d+\.\d+\.\d+)$/);
  if (dotted) return dotted[1];
  const hex = lower.match(/^(?:::ffff:|64:ff9b::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const hi = Number.parseInt(hex[1], 16);
    const lo = Number.parseInt(hex[2], 16);
    return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  return null;
};

export const isBlockedAddress = (address) => {
  const ip = String(address || '').replace(/^\[|\]$/g, '').split('%')[0];
  const family = isIP(ip);
  if (!family) return true;
  if (family === 4) return blocked.check(ip, 'ipv4');
  const v4 = embeddedIpv4(ip);
  if (v4) return blocked.check(v4, 'ipv4');
  return blocked.check(ip, 'ipv6');
};

const blockedHostError = (host) => {
  const err = new Error(`Connections to private or internal addresses are not allowed (${host})`);
  err.code = 'EBLOCKEDHOST';
  return err;
};

// Drop-in replacement for dns.lookup, used as the `lookup` option of
// http/https/net requests: the socket connects to the address checked here.
export const safeLookup = (hostname, options, callback) => {
  if (typeof options === 'function') { callback = options; options = {}; }
  if (typeof options === 'number') options = { family: options };
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    const list = Array.isArray(addresses) ? addresses : [addresses];
    if (!list.length || list.some(a => isBlockedAddress(a.address))) {
      return callback(blockedHostError(hostname));
    }
    if (options.all) return callback(null, list);
    return callback(null, list[0].address, list[0].family);
  });
};

// Throws for an IP literal in a blocked range (Node skips `lookup` for IP literals).
export const assertSafeHostLiteral = (hostname) => {
  const host = String(hostname || '').replace(/^\[|\]$/g, '');
  if (!host) throw blockedHostError('empty host');
  if (isIP(host) && isBlockedAddress(host)) throw blockedHostError(host);
  return host;
};

// Options to spread into http(s).request for a user-supplied host.
export const safeRequestOptions = (hostname) => {
  assertSafeHostLiteral(hostname);
  return { lookup: safeLookup };
};

// Resolves a user-supplied host to one checked address to dial directly
// (for clients without a `lookup` option, e.g. ssh2).
export const resolveSafeAddress = (hostname) => new Promise((resolve, reject) => {
  let host;
  try { host = assertSafeHostLiteral(hostname); } catch (err) { return reject(err); }
  if (isIP(host)) return resolve(host);
  safeLookup(host, {}, (err, address) => (err ? reject(err) : resolve(address)));
});

// Minimal fetch-like helper for user-supplied URLs. Does not follow redirects.
export const safeRequestText = (input, { method = 'GET', headers = {}, body, timeoutMs = 30000 } = {}) => new Promise((resolve, reject) => {
  let url;
  try {
    url = new URL(String(input));
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only http and https URLs are allowed');
    assertSafeHostLiteral(url.hostname);
  } catch (err) { return reject(err); }
  const transport = url.protocol === 'http:' ? httpRequest : httpsRequest;
  const payload = body === undefined || body === null ? null : Buffer.from(String(body));
  const req = transport({
    hostname: url.hostname.replace(/^\[|\]$/g, ''),
    port: url.port || undefined,
    path: `${url.pathname}${url.search}`,
    method,
    timeout: timeoutMs,
    lookup: safeLookup,
    headers: { ...headers, ...(payload ? { 'Content-Length': payload.length } : {}) },
  }, (res) => {
    const chunks = [];
    res.on('data', chunk => chunks.push(chunk));
    res.on('end', () => {
      const status = res.statusCode || 0;
      resolve({ status, ok: status >= 200 && status < 300, headers: res.headers || {}, text: Buffer.concat(chunks).toString('utf8') });
    });
    res.on('error', reject);
  });
  req.on('timeout', () => req.destroy(new Error('Request timed out')));
  req.on('error', reject);
  if (payload) req.write(payload);
  req.end();
});
