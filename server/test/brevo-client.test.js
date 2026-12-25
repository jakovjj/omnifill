import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrevoClient, verifyBrevoApiKey, BrevoApiError, isBrevoAddressBlock } from '../brevo-client.js';

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test('2xx response resolves with the Brevo messageId', async () => {
  const client = createBrevoClient({
    apiKey: 'test-key',
    fetchImpl: async () => jsonResponse(201, { messageId: 'abc-123' }),
  });
  const result = await client.sendTransactional({ templateId: 1, to: [{ email: 'x@y.com' }] });
  assert.equal(result.messageId, 'abc-123');
});

test('4xx response throws a non-retryable BrevoApiError carrying the status', async () => {
  const client = createBrevoClient({
    apiKey: 'test-key',
    fetchImpl: async () => jsonResponse(400, { code: 'invalid_parameter', message: 'bad template' }),
  });
  await assert.rejects(
    () => client.sendTransactional({ templateId: 1, to: [{ email: 'x@y.com' }] }),
    err => {
      assert.ok(err instanceof BrevoApiError);
      assert.equal(err.status, 400);
      return true;
    },
  );
});

test('5xx response throws a BrevoApiError with a retryable status', async () => {
  const client = createBrevoClient({
    apiKey: 'test-key',
    fetchImpl: async () => jsonResponse(500, { message: 'server error' }),
  });
  await assert.rejects(
    () => client.sendTransactional({ templateId: 1, to: [{ email: 'x@y.com' }] }),
    err => {
      assert.equal(err.status, 500);
      return true;
    },
  );
});

test('a network timeout surfaces as a BrevoApiError', async () => {
  const client = createBrevoClient({
    apiKey: 'test-key',
    fetchImpl: async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; },
  });
  await assert.rejects(
    () => client.sendTransactional({ templateId: 1, to: [{ email: 'x@y.com' }] }),
    err => {
      assert.equal(err.status, 'timeout');
      return true;
    },
  );
});

test('EMAIL_REDIRECT_TO overrides the recipient before the request is sent', async () => {
  let capturedBody;
  const client = createBrevoClient({
    apiKey: 'test-key',
    redirectTo: 'dev-safety@example.com',
    fetchImpl: async (url, init) => {
      capturedBody = JSON.parse(init.body);
      return jsonResponse(200, { messageId: 'redirected' });
    },
  });
  await client.sendTransactional({ templateId: 1, to: [{ email: 'real-customer@example.com' }] });
  assert.deepEqual(capturedBody.to, [{ email: 'dev-safety@example.com', name: 'Email redirect (dev safety)' }]);
});

test('EMAIL_REDIRECT_TO also strips a real bcc recipient, not just `to`', async () => {
  let capturedBody;
  const client = createBrevoClient({
    apiKey: 'test-key',
    redirectTo: 'dev-safety@example.com',
    fetchImpl: async (url, init) => {
      capturedBody = JSON.parse(init.body);
      return jsonResponse(200, { messageId: 'redirected' });
    },
  });
  await client.sendTransactional({
    templateId: 1,
    to: [{ email: 'real-customer@example.com' }],
    bcc: [{ email: 'real-shop-owner@example.com' }],
  });
  assert.deepEqual(capturedBody.to, [{ email: 'dev-safety@example.com', name: 'Email redirect (dev safety)' }]);
  assert.equal(capturedBody.bcc, undefined);
});

test('enabled:false short-circuits without making a network request', async () => {
  let called = false;
  const client = createBrevoClient({
    apiKey: 'test-key',
    enabled: false,
    fetchImpl: async () => { called = true; return jsonResponse(200, { messageId: 'x' }); },
  });
  const result = await client.sendTransactional({ templateId: 1, to: [{ email: 'x@y.com' }] });
  assert.equal(result.skipped, true);
  assert.equal(called, false);
});

test('verifyBrevoApiKey resolves true on a 2xx account response', async () => {
  const result = await verifyBrevoApiKey('test-key', { fetchImpl: async () => jsonResponse(200, { email: 'me@example.com' }) });
  assert.equal(result, true);
});

test('verifyBrevoApiKey rejects with the status on a 4xx (bad key)', async () => {
  await assert.rejects(
    () => verifyBrevoApiKey('bad-key', { fetchImpl: async () => jsonResponse(401, { message: 'invalid key' }) }),
    err => {
      assert.ok(err instanceof BrevoApiError);
      assert.equal(err.status, 401);
      return true;
    },
  );
});

test('verifyBrevoApiKey surfaces a timeout as a BrevoApiError', async () => {
  await assert.rejects(
    () => verifyBrevoApiKey('test-key', { fetchImpl: async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; } }),
    err => {
      assert.equal(err.status, 'timeout');
      return true;
    },
  );
});

test('request logging omits the recipient email at the default (non-debug) log level', async () => {
  const originalLog = console.log;
  const logged = [];
  console.log = (...args) => logged.push(args.join(' '));
  try {
    const client = createBrevoClient({
      apiKey: 'test-key',
      fetchImpl: async () => jsonResponse(200, { messageId: 'x' }),
    });
    await client.sendTransactional({ templateId: 1, to: [{ email: 'secret-recipient@example.com' }] });
  } finally {
    console.log = originalLog;
  }
  assert.ok(!logged.some(line => line.includes('secret-recipient@example.com')));
});

test('only a refused address counts as an address block, not a wrong key', () => {
  const refused = 'We have detected you are using an unrecognised IP address 192.0.2.1. Add it here: https://app.brevo.com/security/authorised_ips';
  assert.equal(isBrevoAddressBlock(new BrevoApiError(401, { code: 'unauthorized', message: refused })), true);
  assert.equal(isBrevoAddressBlock(new BrevoApiError(401, { code: 'unauthorized', message: 'Key not found' })), false);
  assert.equal(isBrevoAddressBlock(new BrevoApiError(400, { message: refused })), false);
  assert.equal(isBrevoAddressBlock(new BrevoApiError(401, null)), false);
});
