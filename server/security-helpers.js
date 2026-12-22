import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const resolveEncryptionKey = ({ key = '', allowUnencryptedDev = false } = {}) => {
  const trimmed = String(key || '').trim();
  if (trimmed) {
    const warning = trimmed.length < 32
      ? 'OMNIFILL_ENCRYPTION_KEY is shorter than 32 characters. Use a 32+ byte random secret in production.'
      : null;
    return {
      secretKey: createHash('sha256').update(trimmed).digest(),
      warning,
    };
  }
  if (allowUnencryptedDev) {
    return {
      secretKey: null,
      warning: 'OMNIFILL_ENCRYPTION_KEY is unset; running with OMNIFILL_ALLOW_UNENCRYPTED_DEV=1 (secrets will NOT be encrypted).',
    };
  }
  throw new Error(
    'OMNIFILL_ENCRYPTION_KEY is required so OAuth tokens, 2FA secrets, and integration credentials are encrypted at rest. '
    + 'Set a strong 32+ byte secret in .env, or set OMNIFILL_ALLOW_UNENCRYPTED_DEV=1 for local development only.'
  );
};

export const verifyStripeSignatureHeader = ({
  sigHeader,
  rawBody,
  secret,
  nowSeconds = Date.now() / 1000,
  toleranceSeconds = 300,
} = {}) => {
  const header = String(sigHeader || '');
  if (!header) return { ok: false, error: 'Missing signature header' };
  if (!secret) return { ok: false, error: 'Stripe webhook verification is not configured' };

  let timestamp = null;
  const v1Signatures = [];
  for (const entry of header.split(',')) {
    const eqIndex = entry.indexOf('=');
    if (eqIndex <= 0) continue;
    const field = entry.slice(0, eqIndex).trim();
    const value = entry.slice(eqIndex + 1).trim();
    if (!value) continue;
    if (field === 't' && timestamp === null) timestamp = value;
    else if (field === 'v1') v1Signatures.push(value);
  }

  if (!timestamp || !/^\d+$/.test(timestamp) || v1Signatures.length === 0) {
    return { ok: false, error: 'Invalid signature header' };
  }

  const parsedT = Number(timestamp);
  if (!Number.isFinite(parsedT) || Math.abs(nowSeconds - parsedT) > toleranceSeconds) {
    return { ok: false, error: 'Request too old' };
  }

  const payload = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  const expectedHex = createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`)
    .digest('hex');
  const expectedBuffer = Buffer.from(expectedHex, 'hex');

  for (const candidate of v1Signatures) {
    if (!/^[0-9a-f]{64}$/i.test(candidate)) continue;
    const actualBuffer = Buffer.from(candidate, 'hex');
    if (expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer)) {
      return { ok: true };
    }
  }
  return { ok: false, error: 'Signature mismatch' };
};

export const hashVerificationCodeHmac = (userId, code, secretKey) => {
  const message = `${userId}:${code}`;
  if (secretKey && (Buffer.isBuffer(secretKey) ? secretKey.length > 0 : String(secretKey).length > 0)) {
    return createHmac('sha256', secretKey).update(message).digest('hex');
  }
  return createHash('sha256').update(message).digest('hex');
};
