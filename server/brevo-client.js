// Thin Brevo transactional-email client. EMAIL_REDIRECT_TO / EMAIL_ENABLED
// are enforced here (not by callers) so there is no code path that can
// bypass the dev-safety redirect.

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export class BrevoApiError extends Error {
  constructor(status, body) {
    super(`Brevo API request failed with status ${status}`);
    this.name = 'BrevoApiError';
    this.status = status;
    this.body = body;
  }
}

// Brevo turns on IP blocking by itself after 30 days without a new address, and
// then refuses a valid key with 401 as soon as the server's address changes.
// Nothing is wrong with the key or the email, so callers wait instead of giving up.
export const BREVO_ADDRESS_BLOCKED = 'Brevo is blocking Omnifill. In Brevo, open Settings, Security, Authorized IPs and turn off blocking for API keys.';
export const isBrevoAddressBlock = err => {
  if (!(err instanceof BrevoApiError) || (err.status !== 401 && err.status !== 403)) return false;
  return /unrecogni[sz]ed ip|authori[sz]ed_ips/i.test(String(err.body?.message || ''));
};

export const createBrevoClient = ({
  apiKey,
  fetchImpl = fetch,
  timeoutMs = 10000,
  enabled = true,
  redirectTo = '',
  debug = process.env.BREVO_DEBUG === '1',
} = {}) => {
  const sendTransactional = async payload => {
    if (!enabled) return { skipped: true, messageId: null };

    // Redirect every recipient field, not just `to` — a real bcc/cc leaking
    // through during dev/test would defeat the point of this kill switch.
    const finalPayload = redirectTo
      ? { ...payload, to: [{ email: redirectTo, name: 'Email redirect (dev safety)' }], cc: undefined, bcc: undefined }
      : payload;

    console.log(`Brevo send: templateId=${finalPayload.templateId} tags=${(finalPayload.tags || []).join(',')}`);
    if (debug) console.log('Brevo request body:', JSON.stringify(finalPayload));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetchImpl(BREVO_ENDPOINT, {
        method: 'POST',
        headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(finalPayload),
        signal: controller.signal,
      });
    } catch (err) {
      throw new BrevoApiError(err?.name === 'AbortError' ? 'timeout' : 'network_error', String(err?.message || err));
    } finally {
      clearTimeout(timeout);
    }

    let data = null;
    try { data = await response.json(); } catch {}

    if (!response.ok) throw new BrevoApiError(response.status, data);
    return { messageId: data?.messageId || null };
  };

  return { sendTransactional };
};

// Read-only key check (no email is sent) used by the connection "test" button.
export const verifyBrevoApiKey = async (apiKey, { fetchImpl = fetch, timeoutMs = 10000 } = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetchImpl('https://api.brevo.com/v3/account', {
      method: 'GET',
      headers: { 'api-key': apiKey, Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (err) {
    throw new BrevoApiError(err?.name === 'AbortError' ? 'timeout' : 'network_error', String(err?.message || err));
  } finally {
    clearTimeout(timeout);
  }

  let data = null;
  try { data = await response.json(); } catch {}

  if (!response.ok) throw new BrevoApiError(response.status, data);
  return true;
};
