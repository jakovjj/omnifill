import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import {
  hashVerificationCodeHmac,
  resolveEncryptionKey,
  verifyStripeSignatureHeader,
} from '../security-helpers.js';

test('resolveEncryptionKey throws when key is empty and dev bypass is disabled', () => {
  assert.throws(() => resolveEncryptionKey({ key: '', allowUnencryptedDev: false }), /OMNIFILL_ENCRYPTION_KEY is required/);
  assert.throws(() => resolveEncryptionKey({ key: '   ', allowUnencryptedDev: false }), /OMNIFILL_ENCRYPTION_KEY is required/);
});

test('resolveEncryptionKey allows empty key with warning when dev bypass is enabled', () => {
  const result = resolveEncryptionKey({ key: '', allowUnencryptedDev: true });
  assert.equal(result.secretKey, null);
  assert.match(result.warning, /OMNIFILL_ALLOW_UNENCRYPTED_DEV=1/);
});

test('resolveEncryptionKey returns 32-byte Buffer and warns for short keys', () => {
  const short = resolveEncryptionKey({ key: 'short-key' });
  assert.ok(Buffer.isBuffer(short.secretKey));
  assert.equal(short.secretKey.length, 32);
  assert.match(short.warning, /shorter than 32 characters/);

  const strong = resolveEncryptionKey({ key: 'a'.repeat(40) });
  assert.ok(Buffer.isBuffer(strong.secretKey));
  assert.equal(strong.secretKey.length, 32);
  assert.equal(strong.warning, null);
});

test('verifyStripeSignatureHeader supports single and rotated v1 signatures', () => {
  const secret = 'whsec_test_secret';
  const rawBody = Buffer.from('{"id":"evt_123"}');
  const t = 1700000000;
  const goodSig = createHmac('sha256', secret).update(`${t}.${rawBody.toString('utf8')}`).digest('hex');
  const oldSig = 'a'.repeat(64);

  assert.deepEqual(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=${goodSig}`, rawBody, secret, nowSeconds: t + 10 }),
    { ok: true }
  );
  assert.deepEqual(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=${oldSig},v1=${goodSig}`, rawBody, secret, nowSeconds: t + 10 }),
    { ok: true }
  );
  assert.equal(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=not-hex,v1=${goodSig}`, rawBody, secret, nowSeconds: t + 10 }).ok,
    true
  );
  assert.deepEqual(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=${oldSig}`, rawBody, secret, nowSeconds: t + 10 }),
    { ok: false, error: 'Signature mismatch' }
  );
  assert.deepEqual(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=${goodSig}`, rawBody: Buffer.from('{"id":"tampered"}'), secret, nowSeconds: t + 10 }),
    { ok: false, error: 'Signature mismatch' }
  );
  assert.deepEqual(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=${goodSig}`, rawBody, secret, nowSeconds: t + 600 }),
    { ok: false, error: 'Request too old' }
  );
  assert.deepEqual(
    verifyStripeSignatureHeader({ sigHeader: `t=${t},v1=xyz`, rawBody, secret, nowSeconds: t + 10 }),
    { ok: false, error: 'Signature mismatch' }
  );
});

test('hashVerificationCodeHmac uses keyed HMAC when secretKey is present', () => {
  const plain = createHash('sha256').update('42:123456').digest('hex');
  const keyA = Buffer.alloc(32, 1);
  const keyB = Buffer.alloc(32, 2);

  const hashA = hashVerificationCodeHmac(42, '123456', keyA);
  const hashB = hashVerificationCodeHmac(42, '123456', keyB);
  const fallback = hashVerificationCodeHmac(42, '123456', null);

  assert.notEqual(hashA, plain);
  assert.notEqual(hashA, hashB);
  assert.equal(fallback, plain);
});
