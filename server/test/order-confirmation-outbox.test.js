import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createOrderConfirmationOutbox, computeBackoffSeconds } from '../order-confirmation-outbox.js';

const makeDb = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE orders (
      id TEXT NOT NULL, user_id INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'paid',
      status_raw TEXT, email_bounced_at TEXT, PRIMARY KEY (id, user_id)
    );
    CREATE TABLE email_sends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL, order_id TEXT NOT NULL, email_type TEXT NOT NULL,
      recipient TEXT NOT NULL, template_id INTEGER NOT NULL, payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', message_id TEXT, attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT, next_attempt_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), sent_at TEXT,
      UNIQUE (user_id, order_id, email_type)
    );
    CREATE TABLE email_suppressions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE, reason TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE (user_id, email)
    );
  `);
  db.prepare(`INSERT INTO orders (id, user_id, status) VALUES ('ORD-1', 1, 'paid')`).run();
  return db;
};

test('queueing the same order twice produces exactly one email_sends row (idempotency)', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  const args = { userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: { x: 1 } };
  const first = outbox.queueConfirmationEmail(args);
  const second = outbox.queueConfirmationEmail(args);
  assert.equal(first.queued, true);
  assert.equal(second.queued, false);
  const rows = db.prepare(`SELECT * FROM email_sends WHERE user_id = 1 AND order_id = 'ORD-1'`).all();
  assert.equal(rows.length, 1);
});

test('claimDueBatch only returns pending rows whose backoff window has elapsed', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  outbox.queueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} });
  const [row] = outbox.claimDueBatch(10);
  assert.ok(row);

  db.prepare(`UPDATE email_sends SET next_attempt_at = datetime('now', '+1 hour') WHERE id = ?`).run(row.id);
  assert.equal(outbox.claimDueBatch(10).length, 0);

  db.prepare(`UPDATE email_sends SET next_attempt_at = NULL WHERE id = ?`).run(row.id);
  assert.equal(outbox.claimDueBatch(10).length, 1);
});

test('markFailed(terminal) never resurfaces in claimDueBatch again', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  outbox.queueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} });
  const [row] = outbox.claimDueBatch(10);
  const result = outbox.markFailed(row.id, { error: '400: malformed payload', terminal: true });
  assert.equal(result.status, 'failed');
  assert.equal(outbox.claimDueBatch(10).length, 0);
  const stored = db.prepare(`SELECT status, last_error FROM email_sends WHERE id = ?`).get(row.id);
  assert.equal(stored.status, 'failed');
  assert.match(stored.last_error, /malformed payload/);
});

test('markFailed retries with exponential backoff until MAX_ATTEMPTS, then goes terminal', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  outbox.queueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} });
  let [row] = outbox.claimDueBatch(10);

  for (let i = 1; i <= 4; i++) {
    const result = outbox.markFailed(row.id, { error: 'server error', terminal: false });
    assert.equal(result.status, 'pending');
    assert.equal(result.attempts, i);
    assert.equal(result.backoffSeconds, computeBackoffSeconds(i));
    db.prepare(`UPDATE email_sends SET next_attempt_at = NULL WHERE id = ?`).run(row.id);
  }
  const finalResult = outbox.markFailed(row.id, { error: 'server error', terminal: false });
  assert.equal(finalResult.status, 'failed');
  assert.equal(finalResult.attempts, 5);
});

test('recordBounce flips the order to problem/email_bounced exactly once', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  outbox.queueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} });
  const [row] = outbox.claimDueBatch(10);
  outbox.markSent(row.id, 'brevo-msg-1');

  assert.equal(outbox.recordBounce('brevo-msg-1'), true);
  let order = db.prepare(`SELECT * FROM orders WHERE id = 'ORD-1'`).get();
  assert.equal(order.status, 'problem');
  assert.equal(order.status_raw, 'email_bounced');
  assert.ok(order.email_bounced_at);

  // Idempotent: calling again after status is no longer 'paid' does not error or re-flag.
  assert.equal(outbox.recordBounce('brevo-msg-1'), true);
  order = db.prepare(`SELECT * FROM orders WHERE id = 'ORD-1'`).get();
  assert.equal(order.status, 'problem');

  assert.equal(db.prepare(`SELECT status FROM email_sends WHERE order_id = 'ORD-1'`).get().status, 'bounced');
});

test('recordSpamComplaint suppresses the recipient exactly once', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  outbox.queueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} });
  const [row] = outbox.claimDueBatch(10);
  outbox.markSent(row.id, 'brevo-msg-2');

  outbox.recordSpamComplaint('brevo-msg-2');
  outbox.recordSpamComplaint('brevo-msg-2');
  const rows = db.prepare(`SELECT * FROM email_suppressions WHERE user_id = 1 AND email = 'a@b.com'`).all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].reason, 'spam_complaint');
});

test('requeueConfirmationEmail resets a sent row back to pending for resend', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  const args = { userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: { x: 1 } };
  outbox.queueConfirmationEmail(args);
  const [row] = outbox.claimDueBatch(10);
  outbox.markSent(row.id, 'brevo-msg-3');
  assert.equal(db.prepare(`SELECT status FROM email_sends WHERE id = ?`).get(row.id).status, 'sent');

  const requeued = outbox.requeueConfirmationEmail({ ...args, payload: { x: 2 } });
  assert.equal(requeued.id, row.id, 'reuses the same row (UNIQUE user_id/order_id/email_type)');
  assert.equal(requeued.status, 'pending');
  assert.equal(requeued.message_id, null);
  assert.equal(requeued.sent_at, null);
  assert.equal(JSON.parse(requeued.payload_json).x, 2);
  assert.equal(outbox.claimDueBatch(10).length, 1);
});

test('requeueConfirmationEmail resets attempts and backoff on a previously-failed row', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  const args = { userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} };
  outbox.queueConfirmationEmail(args);
  const [row] = outbox.claimDueBatch(10);
  outbox.markFailed(row.id, { error: '500: server error', terminal: true });
  assert.equal(outbox.claimDueBatch(10).length, 0, 'terminal failure does not resurface on its own');

  const requeued = outbox.requeueConfirmationEmail(args);
  assert.equal(requeued.status, 'pending');
  assert.equal(requeued.attempts, 0);
  assert.equal(requeued.last_error, null);
  assert.equal(requeued.next_attempt_at, null);
  assert.equal(outbox.claimDueBatch(10).length, 1);
});

test('requeueConfirmationEmail creates a fresh row when none was queued before', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  const requeued = outbox.requeueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: {} });
  assert.equal(requeued.status, 'pending');
  const rows = db.prepare(`SELECT * FROM email_sends WHERE user_id = 1 AND order_id = 'ORD-1'`).all();
  assert.equal(rows.length, 1);
});

test('unknown message_id lookups are safely ignored', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  assert.equal(outbox.recordBounce('does-not-exist'), false);
  assert.equal(outbox.recordSpamComplaint('does-not-exist'), false);
});

test('recordBounce and recordSpamComplaint enforce userId tenant scoping when provided', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  outbox.queueConfirmationEmail({ userId: 1, orderId: 'ORD-1', recipient: 'buyer@example.com', templateId: 1, payload: {} });
  const [row] = outbox.claimDueBatch(10);
  outbox.markSent(row.id, 'brevo-msg-scoped');

  assert.equal(outbox.recordBounce('brevo-msg-scoped', { userId: 2 }), false);
  assert.equal(outbox.recordSpamComplaint('brevo-msg-scoped', { userId: 2 }), false);
  assert.equal(db.prepare(`SELECT status FROM orders WHERE id = 'ORD-1'`).get().status, 'paid');
  assert.equal(db.prepare(`SELECT COUNT(*) AS count FROM email_suppressions`).get().count, 0);

  assert.equal(outbox.recordBounce('brevo-msg-scoped', { userId: 1 }), true);
  assert.equal(outbox.recordSpamComplaint('brevo-msg-scoped', { userId: 1 }), true);
  assert.equal(db.prepare(`SELECT status FROM orders WHERE id = 'ORD-1'`).get().status, 'problem');
  assert.equal(db.prepare(`SELECT COUNT(*) AS count FROM email_suppressions WHERE user_id = 1`).get().count, 1);
});

test('a blocked email waits without using attempts, is released, and is given up after 3 days', () => {
  const db = makeDb();
  const outbox = createOrderConfirmationOutbox(db);
  const args = { userId: 1, orderId: 'ORD-1', recipient: 'a@b.com', templateId: 1, payload: { x: 1 } };
  outbox.queueConfirmationEmail(args);
  const [row] = outbox.claimDueBatch();
  for (let i = 0; i < 10; i++) assert.equal(outbox.markBlocked(row.id, { error: 'blocked' }).status, 'pending');
  assert.equal(db.prepare(`SELECT attempts FROM email_sends`).get().attempts, 0);
  assert.equal(outbox.claimDueBatch().length, 0);
  assert.equal(outbox.countBlocked(1, 'blocked'), 1);
  assert.equal(outbox.countBlocked(2, 'blocked'), 0);
  assert.equal(outbox.releaseBlocked(2, 'blocked'), 0);
  assert.equal(outbox.releaseBlocked(1, 'blocked'), 1);
  assert.equal(outbox.claimDueBatch().length, 1);

  db.exec(`UPDATE email_sends SET created_at = datetime('now', '-4 days')`);
  assert.equal(outbox.markBlocked(row.id, { error: 'blocked' }).status, 'failed');
  assert.equal(outbox.claimDueBatch().length, 0);

  // Sending again starts a new waiting period.
  const again = outbox.requeueConfirmationEmail(args);
  assert.equal(outbox.markBlocked(again.id, { error: 'blocked' }).status, 'pending');
});
