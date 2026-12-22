import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeHostLiteral, isBlockedAddress } from '../safe-network.js';

test('blocks IPv4 loopback, private, link-local, CGNAT, and metadata ranges', () => {
  for (const ip of [
    '127.0.0.1',
    '127.255.255.254',
    '10.0.0.1',
    '100.64.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '0.0.0.0',
  ]) {
    assert.equal(isBlockedAddress(ip), true, `expected ${ip} to be blocked`);
  }
});

test('blocks IPv6 loopback, ULA, link-local, and IPv4-mapped private addresses', () => {
  for (const ip of [
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:169.254.169.254',
    '::ffff:7f00:1',
    '64:ff9b::10.0.0.1',
  ]) {
    assert.equal(isBlockedAddress(ip), true, `expected ${ip} to be blocked`);
  }
});

test('allows public IPv4 and IPv6 addresses', () => {
  for (const ip of ['1.1.1.1', '8.8.8.8', '93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946']) {
    assert.equal(isBlockedAddress(ip), false, `expected ${ip} to be allowed`);
  }
});

test('assertSafeHostLiteral rejects blocked literals and empty hosts', () => {
  assert.throws(() => assertSafeHostLiteral(''), { code: 'EBLOCKEDHOST' });
  assert.throws(() => assertSafeHostLiteral('127.0.0.1'), { code: 'EBLOCKEDHOST' });
  assert.throws(() => assertSafeHostLiteral('[::1]'), { code: 'EBLOCKEDHOST' });
  assert.equal(assertSafeHostLiteral('93.184.216.34'), '93.184.216.34');
  assert.equal(assertSafeHostLiteral('example.com'), 'example.com');
});
