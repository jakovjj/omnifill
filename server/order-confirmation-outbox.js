// DB-touching but dependency-injected: tests pass an in-memory DatabaseSync
// so idempotency and retry/backoff logic get real coverage, not just SQL
// that "looks right". server/index.js passes the real app db.

export const MAX_ATTEMPTS = 5;
const BASE_BACKOFF_SECONDS = 30;
const MAX_BACKOFF_SECONDS = 30 * 60;
const BLOCKED_RETRY_SECONDS = 15 * 60;
// A confirmation that arrives later than this confuses the buyer more than it helps.
export const MAX_BLOCKED_DAYS = 3;

export const computeBackoffSeconds = attempts =>
  Math.min(MAX_BACKOFF_SECONDS, BASE_BACKOFF_SECONDS * 2 ** Math.max(0, attempts - 1));

export const createOrderConfirmationOutbox = db => {
  const queueConfirmationEmail = ({ userId, orderId, emailType = 'order_confirmation', recipient, templateId, payload }) => {
    const result = db.prepare(`
      INSERT OR IGNORE INTO email_sends (user_id, order_id, email_type, recipient, template_id, payload_json, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `).run(userId, orderId, emailType, recipient, templateId, JSON.stringify(payload));
    return { queued: result.changes > 0 };
  };

  // Unlike queueConfirmationEmail (INSERT OR IGNORE, used for the automatic
  // once-per-order queue), this always resets the row back to 'pending' even
  // if it was already sent/failed/bounced — used by the manual "resend"
  // routes, where the merchant is explicitly asking to send again.
  const requeueConfirmationEmail = ({ userId, orderId, emailType = 'order_confirmation', recipient, templateId, payload }) => {
    db.prepare(`
      INSERT INTO email_sends (user_id, order_id, email_type, recipient, template_id, payload_json, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
      ON CONFLICT(user_id, order_id, email_type) DO UPDATE SET
        recipient = excluded.recipient,
        template_id = excluded.template_id,
        payload_json = excluded.payload_json,
        status = 'pending',
        attempts = 0,
        last_error = NULL,
        next_attempt_at = NULL,
        message_id = NULL,
        sent_at = NULL,
        created_at = datetime('now')
    `).run(userId, orderId, emailType, recipient, templateId, JSON.stringify(payload));
    return db.prepare(`SELECT * FROM email_sends WHERE user_id = ? AND order_id = ? AND email_type = ?`).get(userId, orderId, emailType);
  };

  const claimDueBatch = (limit = 25) => db.prepare(`
    SELECT * FROM email_sends
    WHERE status = 'pending'
      AND attempts < ${MAX_ATTEMPTS}
      AND (next_attempt_at IS NULL OR next_attempt_at <= datetime('now'))
    ORDER BY created_at ASC
    LIMIT ?
  `).all(limit);

  const markSent = (id, messageId) => {
    db.prepare(`
      UPDATE email_sends SET status = 'sent', message_id = ?, sent_at = datetime('now'), last_error = NULL
      WHERE id = ?
    `).run(messageId || null, id);
  };

  const markFailed = (id, { error, terminal = false } = {}) => {
    const row = db.prepare(`SELECT attempts FROM email_sends WHERE id = ?`).get(id);
    if (!row) return null;
    const attempts = (row.attempts || 0) + 1;
    const message = String(error || '').slice(0, 2000);
    if (terminal || attempts >= MAX_ATTEMPTS) {
      db.prepare(`UPDATE email_sends SET status = 'failed', attempts = ?, last_error = ? WHERE id = ?`)
        .run(attempts, message, id);
      return { status: 'failed', attempts };
    }
    const backoffSeconds = computeBackoffSeconds(attempts);
    db.prepare(`
      UPDATE email_sends SET status = 'pending', attempts = ?, last_error = ?, next_attempt_at = datetime('now', ?)
      WHERE id = ?
    `).run(attempts, message, `+${backoffSeconds} seconds`, id);
    return { status: 'pending', attempts, backoffSeconds };
  };

  // The seller's Brevo account refuses our address. That is no fault of the
  // email, so it uses up no attempts and goes out once the seller fixes it.
  const markBlocked = (id, { error } = {}) => {
    const message = String(error || '').slice(0, 2000);
    const waiting = db.prepare(`
      UPDATE email_sends SET last_error = ?, next_attempt_at = datetime('now', ?)
      WHERE id = ? AND created_at > datetime('now', ?)
    `).run(message, `+${BLOCKED_RETRY_SECONDS} seconds`, id, `-${MAX_BLOCKED_DAYS} days`);
    if (waiting.changes > 0) return { status: 'pending' };
    db.prepare(`UPDATE email_sends SET status = 'failed', last_error = ? WHERE id = ?`).run(message, id);
    return { status: 'failed' };
  };

  const countBlocked = (userId, error) => db.prepare(`
    SELECT COUNT(*) AS count FROM email_sends WHERE user_id = ? AND status = 'pending' AND last_error = ?
  `).get(userId, error).count;

  // Tries waiting emails again now, instead of at their next turn.
  const releaseBlocked = (userId, error) => db.prepare(`
    UPDATE email_sends SET next_attempt_at = NULL WHERE user_id = ? AND status = 'pending' AND last_error = ?
  `).run(userId, error).changes;

  const findSendRow = (messageId, userId) => (
    Number.isInteger(userId)
      ? db.prepare(`SELECT * FROM email_sends WHERE message_id = ? AND user_id = ?`).get(messageId, userId)
      : db.prepare(`SELECT * FROM email_sends WHERE message_id = ?`).get(messageId)
  );

  const recordBounce = (messageId, { userId } = {}) => {
    const row = findSendRow(messageId, userId);
    if (!row) return false;
    db.prepare(`UPDATE email_sends SET status = 'bounced' WHERE id = ?`).run(row.id);
    db.prepare(`
      UPDATE orders
      SET status = 'problem', status_raw = 'email_bounced', email_bounced_at = datetime('now')
      WHERE user_id = ? AND id = ? AND status = 'paid'
    `).run(row.user_id, row.order_id);
    return true;
  };

  const recordSpamComplaint = (messageId, { userId } = {}) => {
    const row = findSendRow(messageId, userId);
    if (!row) return false;
    db.prepare(`
      INSERT OR IGNORE INTO email_suppressions (user_id, email, reason)
      VALUES (?, ?, 'spam_complaint')
    `).run(row.user_id, row.recipient);
    return true;
  };

  return { queueConfirmationEmail, requeueConfirmationEmail, claimDueBatch, markSent, markFailed, markBlocked, countBlocked, releaseBlocked, recordBounce, recordSpamComplaint };
};
