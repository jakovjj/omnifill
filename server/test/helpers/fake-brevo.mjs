// Loaded with --import: Brevo answers from here and writes each email to FAKE_BREVO_LOG. Nothing leaves the computer.
import { appendFileSync } from 'node:fs';
const local = globalThis.fetch;
let count = 0;
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1')) return local(url, options);
  if (String(url) !== 'https://api.brevo.com/v3/smtp/email') throw new Error('No network in tests');
  appendFileSync(process.env.FAKE_BREVO_LOG, `${options.body}\n`);
  return new Response(JSON.stringify({ messageId:`m${++count}` }), { status:201 });
};
// The email job runs every 15 seconds at the fastest, too slow for a test.
const every = globalThis.setInterval;
globalThis.setInterval = (run, ms, ...rest) => every(run, ms === 15000 ? 100 : ms, ...rest);
