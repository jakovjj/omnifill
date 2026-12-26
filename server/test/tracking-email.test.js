import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { buildTrackingEmail, trackingUrl } from '../tracking-email.js';
import { storedToken } from './session.js';

const PORT = 3247;
const here = path.dirname(fileURLToPath(import.meta.url));
const tokenFor = id => String(id).repeat(64).slice(0, 64);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const mail = extra => buildTrackingEmail({
  order:{ id:'A1', email:'c@example.com', first_name:'<b>{{x}}', currency:'eur', amount:5 }, items:[{ displayName:'Mug & cup', quantity:2, amount:5 }],
  sender:{ name:'Shop {{y}}', email:'s@example.com' }, carrier:'UPS', tracking:'1Z999AA10', ...extra,
});

test('the plain email is safe and links only to known carriers', () => {
  const plain = mail();
  assert.equal(plain.templateId, undefined);
  assert.doesNotMatch(plain.subject + plain.htmlContent, /\{\{|<b>/);
  assert.match(plain.htmlContent, /ups\.com\/track\?tracknum=1Z999AA10/);
  assert.match(plain.htmlContent, /2 × Mug &#38; cup/);
  assert.equal(trackingUrl('Hermes', '12345678'), '');
  assert.equal(trackingUrl('DHL', 'ab/../c?d'), '');
  assert.match(mail({ tracking:'1Z999AA10, 1Z999AA11' }).htmlContent, /Tracking numbers, UPS/);
  // Only a part of the order is in this parcel, so the items are not listed.
  assert.doesNotMatch(mail({ part:true }).htmlContent, /Mug/);
  const own = mail({ templateId:7 });
  assert.deepEqual([own.templateId, own.htmlContent, own.subject, own.params.tracking_number], [7, undefined, undefined, '1Z999AA10']);
});

test('buyers get each number once, and only when it still counts', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omnifill-tracking-email-'));
  const dbPath = path.join(dir, 'test.db');
  const log = path.join(dir, 'mails');
  const start = async () => {
    const child = spawn(process.execPath, ['--no-warnings', '--import', pathToFileURL(path.join(here, 'helpers/fake-brevo.mjs')).href, 'index.js'], {
      cwd:path.dirname(here), stdio:'ignore',
      env:{ PATH:process.env.PATH, HOME:process.env.HOME, OMNIFILL_PORT:String(PORT), OMNIFILL_DB_PATH:dbPath, FAKE_BREVO_LOG:log, EMAIL_SEND_SCHEDULER_INTERVAL_MS:'15000', OMNIFILL_ALLOW_UNENCRYPTED_DEV:'1' },
    });
    for (let i = 0; !(await fetch(`http://127.0.0.1:${PORT}/api/health`).then(response => response.ok, () => false)); i++) {
      if (i > 80) throw new Error('server did not start');
      await wait(100);
    }
    return async () => { const closed = once(child, 'exit'); child.kill(); await closed; };
  };
  const as = id => async (method, url, body) => {
    const response = await fetch(`http://127.0.0.1:${PORT}${url}`, { method, headers:{ cookie:`p2s_token=${tokenFor(id)}`, 'content-type':'application/json' }, body:body && JSON.stringify(body) });
    return { status:response.status, data:await response.json().catch(() => ({})) };
  };
  let stop = await start();
  try {
    await stop();
    const db = new DatabaseSync(dbPath, { timeout:5000 });
    for (const id of [1, 2]) {
      db.prepare(`INSERT INTO users (id, username, email, password_hash, email_verified) VALUES (?, ?, ?, 'x', 1)`).run(id, `u${id}`, `u${id}@example.com`);
      db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))`).run(storedToken(tokenFor(id)), id);
    }
    db.exec(`
      INSERT INTO partners (id, name, slug) VALUES (1, 'Northdock', 'northdock');
      INSERT INTO partner_users (partner_id, user_id, role) VALUES (1, 2, 'owner');
      INSERT INTO partner_clients (partner_id, email, user_id, status, accepted_at) VALUES (1, 'u1@example.com', 1, 'active', datetime('now'));
      INSERT INTO partner_subscriptions (partner_id, status) VALUES (1, 'active');
    `);
    const add = db.prepare(`
      INSERT INTO orders (id, user_id, source, source_id, email, first_name, last_name, address_line1, city, postal_code, country, product, qty, amount, currency, status, date)
      VALUES (?, 1, 'stripe', ?, ?, 'Clara', 'Weiss', 'Hauptstrasse 1', 'Berlin', '10719', ?, 'Box', 1, 10, 'eur', 'paid', date('now'))`);
    for (const [id, country, email = `${id.toLowerCase()}@example.com`] of [['DE1', 'DE'], ['DE2', 'DE'], ['DE3', 'DE'], ['DE4', 'DE', ''], ['DE5', 'DE'], ['DE6', 'DE'], ['US1', 'US']]) add.run(id, `src-${id}`, email, country);

    stop = await start();
    // Omnifill gives the orders its own numbers when it starts.
    const ids = Object.fromEntries(db.prepare(`SELECT id, source_id FROM orders`).all().map(row => [row.source_id.slice(4), row.id]));
    const seller = as(1);
    const warehouse = as(2);
    const mails = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : []);
    const got = () => mails().map(item => [item.to[0].email, (item.params?.tracking_number || item.htmlContent.match(/break-all">(?:<a[^>]*>)?([^<]+)/)[1])]);
    // Lets the 15 minutes pass, then gives the email job time to run.
    const later = async () => { db.exec(`UPDATE email_sends SET next_attempt_at = datetime('now', '-1 minute') WHERE status = 'pending'`); await wait(500); };
    const track = async (id, tracking, extra = { emailBuyers:true }) => (await seller('POST', '/api/orders/tracking', { orders:[{ id:ids[id], tracking, carrier:'UPS' }], markSent:true, ...extra })).data;
    const make = async (name, countries) => (await seller('POST', '/api/export-rules', { name, destination:name, active:true, criteria:{ requireProduct:false, countries, paidOnly:true, excludeRouted:true }, mapping:[{ header:'Street', field:'address_line1' }] })).data.rule.id;
    await make('Plain', ['DE']);
    const linked = await make('Linked', ['US']);
    await seller('PUT', `/api/export-rules/${linked}/partner`, { partnerId:1 });

    // Off by default, also with Brevo connected.
    assert.equal((await seller('PUT', '/api/brevo/connection', { senderName:'Shop', senderEmail:'shop@example.com', apiKey:'key' })).status, 200);
    assert.equal((await seller('GET', '/api/brevo/status')).data.tracking.on, false);
    assert.equal((await track('DE1', 'OLD0001')).emailing, 0);
    assert.equal((await seller('PATCH', '/api/settings', { trackingEmailTemplateId:'x' })).status, 400);
    await seller('PATCH', '/api/settings', { trackingEmail:true });
    // A number from before it was turned on is old news.
    assert.equal((await track('DE1', 'OLD0001')).emailing, 0);

    // It waits, and goes out once.
    assert.equal((await track('DE2', 'NEW0002')).emailing, 1);
    await wait(400);
    assert.deepEqual(got(), []);
    await later();
    assert.deepEqual(got(), [['de2@example.com', 'NEW0002']]);
    assert.equal((await track('DE2', 'NEW0002')).emailing, 0);
    await track('DE2', '');
    assert.equal((await track('DE2', 'NEW0002')).emailing, 0);
    await later();
    assert.equal(got().length, 1);
    // A corrected number goes out, and going back to the first one does not.
    assert.equal((await track('DE2', 'NEW0003')).emailing, 1);
    await later();
    assert.deepEqual(got()[1], ['de2@example.com', 'NEW0003']);
    assert.equal((await track('DE2', 'NEW0002')).emailing, 0);

    // Undone, replaced without an email, not asked for, no address, on hold and refunded: nothing.
    await track('DE3', 'BAD0001');
    await track('DE3', '', {});
    await later();
    await track('DE3', 'BAD0002');
    await track('DE3', 'BAD0003', {});
    await later();
    assert.equal((await track('DE4', 'BAD0004')).emailing, 0);
    await track('DE5', 'BAD0005');
    db.exec(`UPDATE orders SET refund_state = 'full' WHERE source_id = 'src-DE5'`);
    await later();
    assert.equal(got().length, 2);
    // Sent long ago.
    await track('DE6', '', {});
    await seller('POST', '/api/orders/bulk-action', { action:'mark_sent', orderIds:[ids.DE6] });
    db.prepare(`UPDATE order_sends SET sent_at = datetime('now', '-40 days') WHERE order_id = ?`).run(ids.DE6);
    assert.equal((await track('DE6', 'BAD0006')).emailing, 0);

    // A connected warehouse adds a number: the seller's setting decides, and undo stops it.
    await seller('POST', `/api/export-rules/${linked}/partner/send`, {});
    const ship = body => warehouse('POST', '/api/partner/shipments', { orders:[{ clientUserId:1, id:ids.US1, carrier:'UPS', ...body }] });
    await ship({ tracking:'' });
    await later();
    assert.equal(got().length, 2);
    await ship({ tracking:'WH00001' });
    await warehouse('POST', '/api/partner/shipments', { undo:true, orders:[{ clientUserId:1, id:ids.US1 }] });
    await later();
    assert.equal(got().length, 2);
    await ship({ tracking:'WH00002' });
    await ship({ tracking:'WH00002' });
    await seller('PATCH', '/api/settings', { trackingEmailTemplateId:9 });
    await later();
    assert.deepEqual(got().slice(2), [['us1@example.com', 'WH00002']]);
    assert.equal(mails()[2].templateId, 9);

    // Turned off while one is waiting.
    await track('DE3', 'BAD0007');
    await seller('PATCH', '/api/settings', { trackingEmail:false });
    await later();
    assert.equal(got().length, 3);
    const { tracking, sent } = (await seller('GET', '/api/brevo/status')).data;
    assert.deepEqual([tracking.on, tracking.templateId, tracking.sent, tracking.waiting, tracking.failed, sent.total], [false, 9, 2, 0, 0, 0]);

    // The test email goes to the seller only.
    assert.equal((await seller('POST', '/api/brevo/tracking-email/test', {})).data.to, 'u1@example.com');
    assert.equal(mails().at(-1).to[0].email, 'u1@example.com');
    db.close();
  } finally {
    await stop();
    rmSync(dir, { recursive:true, force:true });
  }
});
