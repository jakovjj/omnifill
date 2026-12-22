// Finds refunds and cancellations at the stores and decides what they mean for an order.
// The rules, in one place:
//   not sent yet, full refund or cancellation -> the order is ignored
//   not sent yet, part of the money returned  -> the order is held until the seller decides
//   already sent                              -> it stays sent, and the seller gets a warning
// Every refund is remembered by its id, so a decision the seller made is never undone.

export const REFUND_FIRST_LOOKBACK_DAYS = 60;
// PayPal lists a refund up to a few hours late, so the last days are always read again.
const PAYPAL_LOOKBACK_DAYS = 7;
const OVERLAP_HOURS = 2;
// When a store is checked for the first time, older refunds of sent orders are old news.
const WARN_WITHIN_DAYS = 14;

const DAY = 24 * 3600 * 1000;
const money = value => Math.abs(Number.parseFloat(String(value ?? '').replace(/[^0-9.-]/g, '')) || 0);
const cents = value => Math.round(money(value) * 100);
const lower = value => String(value ?? '').trim().toLowerCase();
const isoOrNow = value => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

const REFUND_WORDS = new Set(['refund', 'refunded', 'void', 'voided']);
const CANCEL_WORDS = new Set(['cancel', 'canceled', 'cancelled']);
// What a status in an imported file means, or null when it says nothing about a refund.
export const refundKindFromStatus = value => {
  const status = lower(value);
  return REFUND_WORDS.has(status) ? 'refund' : CANCEL_WORDS.has(status) ? 'cancel' : null;
};

export const refundCheckStart = (provider, checkedAt, now = new Date()) => {
  if (!checkedAt) return new Date(now.getTime() - REFUND_FIRST_LOOKBACK_DAYS * DAY);
  const back = provider === 'paypal' ? PAYPAL_LOOKBACK_DAYS * DAY : OVERLAP_HOURS * 3600 * 1000;
  return new Date(checkedAt.getTime() - back);
};

// Each reader below returns the same shape:
// { sourceIds, refundId, kind:'refund'|'cancel'|'chargeback', full, amount, currency, at }
// `full` may be null when the store does not say; the order's own total decides then.
// `total` replaces `amount` when the store only says how much was returned so far.

// getAll(path) reads every page of a Stripe list. known(id) skips refunds seen before.
export const readStripeRefunds = async ({ getAll, since, known = () => false }) => {
  const refunds = await getAll(`/v1/refunds?limit=100&expand[]=data.charge&created[gte]=${Math.floor(since.getTime() / 1000)}`);
  const found = [];
  for (const refund of refunds) {
    if (['failed', 'canceled'].includes(refund.status) || known(refund.id)) continue;
    const charge = refund.charge && typeof refund.charge === 'object' ? refund.charge : null;
    const intent = refund.payment_intent && typeof refund.payment_intent === 'object' ? refund.payment_intent.id : refund.payment_intent;
    // Orders are stored under their checkout session, refunds only know the payment.
    const sessions = intent ? await getAll(`/v1/checkout/sessions?limit=100&payment_intent=${encodeURIComponent(intent)}`) : [];
    const chargeId = charge?.id || refund.charge;
    found.push({
      sourceIds:[...sessions.map(session => session.id), chargeId].filter(Boolean),
      refundId:refund.id,
      kind:'refund',
      full:charge ? charge.refunded === true || (charge.amount > 0 && charge.amount_refunded >= charge.amount) : null,
      amount:(Number(refund.amount) || 0) / 100,
      currency:lower(refund.currency),
      at:isoOrNow((Number(refund.created) || 0) * 1000),
    });
  }
  return found;
};

const PAYPAL_RETURN_CODES = {
  T1106:'chargeback', T1107:'refund', T1120:'refund', T1201:'chargeback',
};
// PayPal lists a refund as its own transaction that points at the payment.
export const readPayPalRefunds = transactions => transactions.flatMap(({ transaction_info:info = {} }) => {
  const kind = PAYPAL_RETURN_CODES[String(info.transaction_event_code || '').toUpperCase()];
  if (!kind || !info.paypal_reference_id || !info.transaction_id) return [];
  if (['D', 'P'].includes(String(info.transaction_status || '').toUpperCase())) return [];
  return [{
    sourceIds:[info.paypal_reference_id],
    refundId:info.transaction_id,
    kind,
    full:null,
    amount:money(info.transaction_amount?.value),
    currency:lower(info.transaction_amount?.currency_code),
    at:isoOrNow(info.transaction_initiation_date),
  }];
});

export const readShopifyRefunds = orders => orders.flatMap(order => {
  const status = lower(order.financial_status);
  const base = { sourceIds:[String(order.id || '')].filter(Boolean), currency:lower(order.currency) };
  if (order.cancelled_at) {
    return [{ ...base, refundId:`cancel:${order.id}`, kind:'cancel', full:true, amount:null, at:isoOrNow(order.cancelled_at) }];
  }
  if (['refunded', 'voided'].includes(status)) {
    const last = (order.refunds || []).at(-1);
    return [{ ...base, refundId:`refunded:${order.id}`, kind:'refund', full:true, total:money(order.total_price), at:isoOrNow(last?.created_at || order.updated_at) }];
  }
  if (status !== 'partially_refunded') return [];
  return (order.refunds || []).flatMap(refund => {
    const amount = (refund.transactions || [])
      .filter(item => lower(item.kind) === 'refund' && ['success', 'pending'].includes(lower(item.status)))
      .reduce((sum, item) => sum + money(item.amount), 0);
    return amount ? [{ ...base, refundId:`refund:${refund.id}`, kind:'refund', full:false, amount, at:isoOrNow(refund.created_at) }] : [];
  });
});

export const readWooCommerceRefunds = orders => orders.flatMap(order => {
  const status = lower(order.status);
  const changed = order.date_modified_gmt ? `${order.date_modified_gmt}Z` : order.date_modified;
  const base = { sourceIds:[String(order.id || '')].filter(Boolean), currency:lower(order.currency), at:isoOrNow(changed) };
  if (status === 'cancelled') return [{ ...base, refundId:`cancel:${order.id}`, kind:'cancel', full:true, amount:null }];
  if (status === 'refunded') return [{ ...base, refundId:`refunded:${order.id}`, kind:'refund', full:true, total:money(order.total) }];
  return (order.refunds || []).filter(refund => money(refund.total)).map(refund => ({
    ...base, refundId:`refund:${refund.id}`, kind:'refund', full:null, amount:money(refund.total),
  }));
});

export const readAdobeCommerceRefunds = orders => orders.flatMap(({ sourceId, order }) => {
  const status = lower(order.status);
  const at = isoOrNow(order.updated_at ? `${String(order.updated_at).replace(' ', 'T')}Z` : null);
  const base = { sourceIds:[String(sourceId)], currency:lower(order.order_currency_code), at };
  const refunded = money(order.total_refunded);
  if (['canceled', 'cancelled'].includes(status)) return [{ ...base, refundId:`cancel:${sourceId}`, kind:'cancel', full:true, amount:null }];
  if (refunded && cents(refunded) >= cents(order.grand_total)) return [{ ...base, refundId:`refunded:${sourceId}`, kind:'refund', full:true, total:refunded }];
  // The store only gives the running total, so each new total is one refund.
  if (refunded) return [{ ...base, refundId:`refund:${sourceId}:${refunded}`, kind:'refund', full:false, total:refunded }];
  return [];
});

export const createRefunds = db => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_refunds (
      user_id     INTEGER NOT NULL,
      source      TEXT    NOT NULL,
      refund_id   TEXT    NOT NULL,
      order_id    TEXT,
      kind        TEXT    NOT NULL,
      amount      REAL,
      currency    TEXT,
      refunded_at TEXT    NOT NULL,
      found_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, source, refund_id)
    );
    CREATE INDEX IF NOT EXISTS idx_order_refunds_order ON order_refunds(user_id, order_id);
    CREATE TABLE IF NOT EXISTS refund_checks (
      user_id    INTEGER NOT NULL,
      source     TEXT    NOT NULL,
      checked_at TEXT,
      last_error TEXT,
      PRIMARY KEY (user_id, source)
    );
  `);
  // refund_state: 'full' or 'part' while it still matters. refund_alert: sent before the refund, not acknowledged yet.
  for (const column of ['refund_state TEXT', 'refund_alert INTEGER NOT NULL DEFAULT 0']) {
    try { db.exec(`ALTER TABLE orders ADD COLUMN ${column}`); } catch {}
  }

  const findOrder = db.prepare(`SELECT id, status, fulfilled, amount, currency, deleted, refund_state FROM orders WHERE user_id = ? AND source = ? AND source_id = ?`);
  const seen = db.prepare(`SELECT order_id FROM order_refunds WHERE user_id = ? AND source = ? AND refund_id = ?`);
  const remember = db.prepare(`
    INSERT INTO order_refunds (user_id, source, refund_id, order_id, kind, amount, currency, refunded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, source, refund_id) DO UPDATE SET order_id = excluded.order_id
  `);
  const refundedSoFar = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM order_refunds WHERE user_id = ? AND order_id = ?`);
  const wasSent = db.prepare(`SELECT 1 FROM order_sends WHERE user_id = ? AND order_id = ? AND shipping = 1 LIMIT 1`);
  const wasShipped = db.prepare(`SELECT 1 FROM order_shipments WHERE user_id = ? AND order_id = ? LIMIT 1`);
  const checkRow = db.prepare(`SELECT checked_at, last_error FROM refund_checks WHERE user_id = ? AND source = ?`);
  const saveCheck = db.prepare(`
    INSERT INTO refund_checks (user_id, source, checked_at, last_error) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, source) DO UPDATE SET checked_at = COALESCE(excluded.checked_at, checked_at), last_error = excluded.last_error
  `);

  const applyOne = (userId, source, refund, now) => {
    const order = refund.sourceIds.map(id => findOrder.get(userId, source, id)).find(Boolean);
    const before = seen.get(userId, source, refund.refundId);
    if (before && (before.order_id || !order)) return null;
    const total = order ? refundedSoFar.get(userId, order.id).total : 0;
    const amount = refund.total != null ? Math.max(0, refund.total - total) : refund.amount;
    remember.run(userId, source, refund.refundId, order?.id || null, refund.kind, amount, refund.currency || null, refund.at);
    if (!order || order.deleted) return null;

    // A refund in another currency cannot be compared with the total, so a person decides.
    const sameMoney = !refund.currency || !order.currency || lower(order.currency) === refund.currency;
    const covered = sameMoney && cents(order.amount) > 0 && cents(total + (amount || 0)) >= cents(order.amount);
    const full = refund.full === true || (refund.full !== false && covered);
    const state = full ? 'full' : 'part';
    const setState = extra => db.prepare(`
      UPDATE orders SET refund_state = ?, ${extra.sql}, updated_at = datetime('now') WHERE user_id = ? AND id = ?
    `).run(state, ...extra.values, userId, order.id);

    if (order.status === 'ignored') {
      if (order.refund_state !== 'full') setState({ sql:'refund_alert = 0', values:[] });
      return null;
    }
    if (order.status === 'routed' || order.fulfilled || wasSent.get(userId, order.id)) {
      const recent = now.getTime() - new Date(refund.at).getTime() < WARN_WITHIN_DAYS * DAY;
      const alert = recent && !wasShipped.get(userId, order.id) ? 1 : 0;
      // Closing a fully refunded order keeps its unsent part, if any, at home.
      setState({ sql:`refund_alert = MAX(refund_alert, ?), status = CASE WHEN ? = 'full' THEN 'routed' ELSE status END`, values:[alert, state] });
      return { orderId:order.id, result:alert ? 'warned' : 'noted' };
    }
    if (full) {
      setState({ sql:`status = 'ignored', status_raw = ?, held_by = NULL, held_at = NULL`, values:[refund.kind === 'cancel' ? 'cancelled' : 'refunded'] });
      return { orderId:order.id, result:'ignored' };
    }
    setState({ sql:`status = 'problem', status_raw = 'partly refunded', held_by = NULL, held_at = NULL`, values:[] });
    return { orderId:order.id, result:'held' };
  };

  return {
    known:(userId, source) => id => Boolean(seen.get(userId, source, id)?.order_id),
    lastCheck:(userId, source) => {
      const row = checkRow.get(userId, source);
      return { at:row?.checked_at ? new Date(row.checked_at) : null, error:row?.last_error || '' };
    },
    saveCheck:(userId, source, { at = null, error = null }) => saveCheck.run(userId, source, at ? at.toISOString() : null, error),
    apply:(userId, source, refunds, now = new Date()) => {
      const oldestFirst = [...refunds].sort((a, b) => a.at.localeCompare(b.at));
      db.exec('SAVEPOINT refunds');
      try {
        const changes = oldestFirst.map(refund => applyOne(userId, source, refund, now)).filter(Boolean);
        db.exec('RELEASE refunds');
        return changes;
      } catch (error) {
        db.exec('ROLLBACK TO refunds');
        db.exec('RELEASE refunds');
        throw error;
      }
    },
    forOrders:userId => {
      const byOrder = new Map();
      for (const row of db.prepare(`SELECT order_id, kind, amount, currency, refunded_at FROM order_refunds WHERE user_id = ? AND order_id IS NOT NULL ORDER BY refunded_at`).all(userId)) {
        byOrder.set(row.order_id, [...(byOrder.get(row.order_id) || []), { kind:row.kind, amount:row.amount, currency:row.currency, at:row.refunded_at }]);
      }
      return byOrder;
    },
  };
};
