// One-off script to connect a tenant's Brevo account for order-confirmation
// emails. No settings UI exists yet for this (scoped out intentionally) —
// this is how the connection gets created and validated for now.
//
// Usage:
//   OMNIFILL_SEED_USER_EMAIL=you@example.com \
//   BREVO_API_KEY=xkeysib-... \
//   BREVO_SENDER_EMAIL=orders@yourdomain.com \
//   BREVO_SENDER_NAME="Your Store" \
//   BREVO_FALLBACK_TEMPLATE_ID=1 \
//   OMNIFILL_ENCRYPTION_KEY=... \
//   node scripts/seed-brevo-connection.mjs

import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash, createCipheriv } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new DatabaseSync(join(__dirname, '..', 'server', 'omnifill.db'));

const userEmail = process.env.OMNIFILL_SEED_USER_EMAIL || '';
const apiKey = process.env.BREVO_API_KEY || '';
const senderEmail = process.env.BREVO_SENDER_EMAIL || '';
const senderName = process.env.BREVO_SENDER_NAME || '';
const fallbackTemplateId = Number.parseInt(process.env.BREVO_FALLBACK_TEMPLATE_ID || '1', 10) || 1;
const encryptionKey = process.env.OMNIFILL_ENCRYPTION_KEY || '';

const fail = message => { console.error(`✗ ${message}`); process.exit(1); };

if (!userEmail) fail('OMNIFILL_SEED_USER_EMAIL is required');
if (!apiKey) fail('BREVO_API_KEY is required');
if (!senderEmail) fail('BREVO_SENDER_EMAIL is required');
if (!senderName) fail('BREVO_SENDER_NAME is required');
if (!encryptionKey) fail('OMNIFILL_ENCRYPTION_KEY is required to encrypt the API key at rest');

const user = db.prepare(`SELECT id FROM users WHERE email = ? COLLATE NOCASE`).get(userEmail);
if (!user) fail(`No user found with email ${userEmail}`);

// Same AES-256-GCM scheme as encryptSecret()/decryptSecret() in server/index.js.
const secretKey = createHash('sha256').update(encryptionKey).digest();
const encryptSecret = value => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secretKey, iv);
  const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return `enc:v1:${iv.toString('base64url')}:${cipher.getAuthTag().toString('base64url')}:${encrypted.toString('base64url')}`;
};

console.log(`Validating sender ${senderEmail} against Brevo...`);
const sendersResponse = await fetch('https://api.brevo.com/v3/senders', {
  headers: { 'api-key': apiKey, Accept: 'application/json' },
});
if (!sendersResponse.ok) {
  fail(`Brevo API key rejected (status ${sendersResponse.status}). Check BREVO_API_KEY.`);
}
const sendersData = await sendersResponse.json();
const sender = (sendersData.senders || []).find(s => String(s.email || '').toLowerCase() === senderEmail.toLowerCase());
if (!sender) {
  fail(`${senderEmail} is not registered as a sender in this Brevo account. Add and verify it in Brevo first.`);
}
if (sender.active === false) {
  fail(`${senderEmail} is registered in Brevo but not yet verified/active. Verify it before seeding.`);
}
console.log(`✓ Sender ${senderEmail} is verified`);

const existing = db.prepare(`
  SELECT * FROM fulfillment_connections WHERE user_id = ? AND provider = 'brevo'
`).get(user.id);
const webhookToken = existing ? (JSON.parse(existing.settings_json || '{}').webhookToken || randomBytes(24).toString('hex')) : randomBytes(24).toString('hex');

const credentials = { apiKey: encryptSecret(apiKey) };
const settings = { senderEmail, senderName, fallbackTemplateId, webhookToken };

if (existing) {
  db.prepare(`
    UPDATE fulfillment_connections
    SET name = ?, credentials_json = ?, settings_json = ?, active = 1,
        last_tested_at = datetime('now'), last_test_status = 'ok', last_error = NULL, updated_at = datetime('now')
    WHERE id = ?
  `).run(`Brevo (${senderEmail})`, JSON.stringify(credentials), JSON.stringify(settings), existing.id);
} else {
  db.prepare(`
    INSERT INTO fulfillment_connections (user_id, provider, name, credentials_json, settings_json, active, last_tested_at, last_test_status)
    VALUES (?, 'brevo', ?, ?, ?, 1, datetime('now'), 'ok')
  `).run(user.id, `Brevo (${senderEmail})`, JSON.stringify(credentials), JSON.stringify(settings));
}

console.log(`✓ Brevo connection saved for ${userEmail}`);
console.log(`\nConfigure this webhook URL in Brevo (Transactional → Settings → Webhooks) for delivered/hard_bounce/soft_bounce/spam events:`);
console.log(`  https://<your-api-host>/api/webhooks/brevo/${webhookToken}`);
