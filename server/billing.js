// Plans, monthly usage and what gets charged. Prices here must match omnifill.net/pricing.
//
// Who pays: an order counts when it is sent, once, for whoever it is sent to. A warehouse
// workspace on a Partner plan pays for the orders its clients send it. Everything else
// counts on the seller's own plan. Orders that are never sent cost nothing.
// Warehouses have no free plan. Without a paid one they can set up and invite clients,
// but receive no orders.
//
// A plan's base price is a Stripe subscription. Orders above the plan's allowance are
// counted here per calendar month (UTC) and charged once on their own Stripe invoice.

export const PLANS = {
  free:       { name:'Omnifill Free',      included:50,    extraCents:0, messages:100,  addressChecksPerDay:null, aiBudget:1 },
  business:   { name:'Omnifill Business',  included:500,   extraCents:5, messages:1000, addressChecksPerDay:1000, aiBudget:3, price:{ month:2900 } },
  scale:      { name:'Omnifill Scale',     included:10000, extraCents:4, messages:null, addressChecksPerDay:5000, aiBudget:10, price:{ month:39900 } },
  // Both warehouse plans keep the ids they started with. Enterprise prices are agreed, these are the usual terms.
  warehouse:  { name:'Omnifill Partner',   included:2000,  extraCents:4, messages:null, addressChecksPerDay:1000, aiBudget:3, price:{ month:9900 } },
  enterprise: { name:'Omnifill Partner Enterprise', included:10000, extraCents:4, messages:null, addressChecksPerDay:5000, aiBudget:10 },
};
// Paid access from before these plans, given by hand or included by a warehouse: no order limit, no extra charges.
const UNLIMITED = { ...PLANS.business, name:'Free access', included:null, extraCents:0 };

// Leaves time to undo a batch from the last day of the month.
const CHARGE_FROM_DAY = 3;
// How long a warehouse's clients stay covered after its plan ends, so they can get their own.
export const GRACE_DAYS = 14;

export const monthOf = date => date.toISOString().slice(0, 7);
export const nextMonth = month => {
  const [year, number] = month.split('-').map(Number);
  return monthOf(new Date(Date.UTC(year, number, 1)));
};
export const extraFor = (orders, { included, extraCents }) => {
  const extra = included == null || !extraCents ? 0 : Math.max(0, orders - included);
  return { extra, cents:extra * extraCents };
};
const monthName = month => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month:'long', year:'numeric', timeZone:'UTC' });
const addDays = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400e3).toISOString().slice(0, 10);
const day = seconds => (seconds ? new Date(seconds * 1000).toISOString().slice(0, 10) : null);

// The parts of a Stripe subscription Omnifill keeps.
// prices: { [Stripe price id]: tier }. The price wins over the metadata, because a plan changed on Stripe's page keeps its old metadata.
export const readStripeSubscription = (data, { prices = {} } = {}) => {
  const item = data?.items?.data?.[0] || {};
  const metadata = data?.metadata || {};
  const tier = String(metadata.tier || '').toLowerCase();
  // A smaller plan that starts when the paid month ends. The webhook sends only the schedule's id: undefined means not known.
  const phases = data?.schedule?.phases || [];
  const nextPrice = phases.length > 1 ? phases.at(-1).items?.[0]?.price : null;
  const nextTier = typeof data?.schedule === 'string' ? undefined : prices[nextPrice?.id || nextPrice] || null;
  const currentTier = prices[item.price?.id] || (['business', 'scale', 'enterprise', 'warehouse'].includes(tier) ? tier : null);
  const interval = item.price?.recurring?.interval || (/^(yearly|annual)$/i.test(metadata.plan || '') ? 'year' : 'month');
  return {
    id: data.id,
    customerId: (typeof data.customer === 'string' ? data.customer : data.customer?.id) || null,
    status: { active:'active', trialing:'trialing', past_due:'past_due', unpaid:'unpaid' }[data.status] || 'cancelled',
    plan: interval === 'year' ? 'yearly' : 'monthly',
    tier: currentTier,
    nextTier: nextTier === currentTier ? null : nextTier,
    itemId: item.id || null,
    scheduleId: (typeof data.schedule === 'string' ? data.schedule : data.schedule?.id) || null,
    periodEnd: day(item.current_period_end || data.current_period_end || data.trial_end),
    ends: !!(data.cancel_at_period_end || data.cancel_at),
    priceCents: Number.isFinite(item.price?.unit_amount) ? item.price.unit_amount : null,
    userId: Number(metadata.user_id) || null,
    partnerId: Number(metadata.partner_id) || null,
  };
};

// isAdmin(userId) is asked here, not read from the request: a connected app has no admin rights, but its owner's plan is the same.
// onCoverageEnds(partnerId, date) tells the clients that from that day they pay for themselves.
export const createBilling = ({ db, now = () => new Date(), freeOrderLimit = 50, isPaid, isAdmin = () => false, onCoverageEnds = () => {} }) => {
  for (const column of ['tier TEXT', 'price_cents INTEGER', 'ends INTEGER NOT NULL DEFAULT 0', 'next_tier TEXT', 'given TEXT']) {
    try { db.exec(`ALTER TABLE subscriptions ADD COLUMN ${column}`); } catch {}
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS partner_subscriptions (
      partner_id             INTEGER PRIMARY KEY REFERENCES partners(id) ON DELETE CASCADE,
      stripe_customer_id     TEXT,
      stripe_subscription_id TEXT,
      tier                   TEXT NOT NULL DEFAULT 'warehouse',
      status                 TEXT NOT NULL,
      price_cents            INTEGER,
      current_period_end     TEXT,
      ends                   INTEGER NOT NULL DEFAULT 0,
      updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- Every order that was sent, counted once per receiver in the month it was first sent.
    -- partner_id 0: sent somewhere outside Omnifill. covered = 1: the warehouse pays for it.
    -- 0: it counts on the seller's plan.
    CREATE TABLE IF NOT EXISTS warehouse_orders (
      partner_id INTEGER NOT NULL,
      user_id    INTEGER NOT NULL,
      order_id   TEXT    NOT NULL,
      month      TEXT    NOT NULL,
      covered    INTEGER NOT NULL,
      PRIMARY KEY (partner_id, user_id, order_id)
    );
    CREATE INDEX IF NOT EXISTS idx_warehouse_orders_month ON warehouse_orders(partner_id, month);
    CREATE INDEX IF NOT EXISTS idx_warehouse_orders_user ON warehouse_orders(user_id, order_id);
    -- One row per paying account and month. account is 'seller:<user id>' or 'warehouse:<partner id>'.
    CREATE TABLE IF NOT EXISTS billing_months (
      account                TEXT NOT NULL,
      month                  TEXT NOT NULL,
      tier                   TEXT NOT NULL,
      stripe_customer_id     TEXT NOT NULL,
      stripe_subscription_id TEXT NOT NULL,
      status                 TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'charging', 'done')),
      orders                 INTEGER,
      extra_orders           INTEGER,
      amount_cents           INTEGER,
      stripe_invoice_id      TEXT,
      last_error             TEXT,
      PRIMARY KEY (account, month)
    );
    CREATE TABLE IF NOT EXISTS ops_agent_months (
      user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      month    TEXT    NOT NULL,
      messages INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, month)
    );
  `);

  for (const column of ['ended_at TEXT', 'clients_told TEXT']) {
    try { db.exec(`ALTER TABLE partner_subscriptions ADD COLUMN ${column}`); } catch {}
  }

  const thisMonth = () => monthOf(now());
  const today = () => now().toISOString().slice(0, 10);
  const ACTIVE = `('active', 'trialing', 'past_due')`;

  // ── Who pays ──
  const warehouseSubscription = partnerId => db.prepare(`SELECT * FROM partner_subscriptions WHERE partner_id = ?`).get(partnerId) || null;
  const warehouseIsPaid = partnerId => ['active', 'trialing', 'past_due'].includes(warehouseSubscription(partnerId)?.status);
  // The last day a warehouse pays for its clients. null: no end in sight. '': it does not pay.
  const coveredUntil = sub => {
    if (!sub) return '';
    if (['active', 'trialing', 'past_due'].includes(sub.status)) return sub.ends && sub.current_period_end ? addDays(sub.current_period_end, GRACE_DAYS) : null;
    const last = sub.ended_at ? addDays(sub.ended_at, GRACE_DAYS) : '';
    return last >= today() ? last : '';
  };
  const warehouseCovers = partnerId => coveredUntil(warehouseSubscription(partnerId)) !== '';
  const connectedWarehouses = userId => db.prepare(`
    SELECT p.id, p.name FROM partner_clients pc
    JOIN partners p ON p.id = pc.partner_id AND p.status = 'active'
    WHERE pc.user_id = ? AND pc.status = 'active' ORDER BY p.name
  `).all(userId).map(warehouse => {
    const until = coveredUntil(warehouseSubscription(warehouse.id));
    return { ...warehouse, pays:until !== '', until:until || null };
  });

  // ── Usage ──
  // An order sent to several places that do not pay for it counts once, in the first month.
  const sellerOrders = (userId, month = thisMonth()) => db.prepare(`
    SELECT COUNT(*) AS n FROM (
      SELECT order_id FROM warehouse_orders WHERE user_id = ? AND covered = 0 GROUP BY order_id HAVING MIN(month) = ?
    )
  `).get(userId, month).n;
  const coveredOrders = (userId, partnerId, month = thisMonth()) => db.prepare(`
    SELECT COUNT(*) AS n FROM warehouse_orders WHERE user_id = ? AND partner_id = ? AND covered = 1 AND month = ?
  `).get(userId, partnerId, month).n;
  const warehouseOrders = (partnerId, month = thisMonth()) => db.prepare(`
    SELECT COUNT(*) AS n FROM warehouse_orders WHERE partner_id = ? AND month = ?
  `).get(partnerId, month).n;

  // partnerId 0 or null: the orders went to a place outside Omnifill.
  const recordOrders = (partnerId, userId, orderIds) => {
    // A warehouse without a plan gets a file, like any place outside Omnifill.
    const receiver = partnerId && warehouseCovers(partnerId) ? partnerId : 0;
    const save = db.prepare(`INSERT OR IGNORE INTO warehouse_orders (partner_id, user_id, order_id, month, covered) VALUES (?, ?, ?, ?, ?)`);
    for (const orderId of orderIds) save.run(receiver, userId, orderId, thisMonth(), receiver ? 1 : 0);
  };

  // A batch that was undone does not count, unless its month is already on an invoice.
  const forgetOrders = (partnerId, userId, orderIds) => {
    const forget = db.prepare(`
      DELETE FROM warehouse_orders WHERE partner_id = ? AND user_id = ? AND order_id = ? AND NOT EXISTS (
        SELECT 1 FROM billing_months b WHERE b.month = warehouse_orders.month AND b.status <> 'open' AND b.account IN (?, ?)
      )
    `);
    for (const orderId of orderIds) forget.run(partnerId || 0, userId, orderId, `seller:${userId}`, `warehouse:${partnerId || 0}`);
  };

  const messagesUsed = userId => db.prepare(`SELECT messages FROM ops_agent_months WHERE user_id = ? AND month = ?`).get(userId, thisMonth())?.messages || 0;
  const countMessage = userId => db.prepare(`
    INSERT INTO ops_agent_months (user_id, month, messages) VALUES (?, ?, 1)
    ON CONFLICT(user_id, month) DO UPDATE SET messages = messages + 1
  `).run(userId, thisMonth());

  // ── A seller's plan ──
  const sellerTerms = (sub, paid) => (!paid ? { ...PLANS.free, included:freeOrderLimit } : ['business', 'scale'].includes(sub?.tier) ? PLANS[sub.tier] : UNLIMITED);

  const sellerPlan = (user, sub) => {
    const admin = isAdmin(user.user_id);
    const paid = admin || isPaid(sub);
    // An admin, or a plan that has ended: nothing of the old plan counts.
    const running = isPaid(sub) ? sub : null;
    const terms = sellerTerms(running, paid);
    const warehouses = connectedWarehouses(user.user_id);
    return {
      admin, paid, running, terms, warehouses, used:sellerOrders(user.user_id),
      addressChecksPerDay: terms.addressChecksPerDay || (warehouses.some(warehouse => warehouse.pays) ? PLANS.warehouse.addressChecksPerDay : null),
    };
  };

  // How many more orders may go to this receiver this month, null for any number.
  // counted(orderId) is true for an order that costs nothing extra to send there.
  const sendRoom = (user, sub, partnerId) => {
    const plan = sellerPlan(user, sub);
    if (plan.paid || partnerId && warehouseCovers(partnerId)) return null;
    const known = db.prepare(`SELECT 1 FROM warehouse_orders WHERE user_id = ? AND order_id = ? AND (partner_id = ? OR covered = 0)`);
    return {
      left: Math.max(0, freeOrderLimit - plan.used),
      counted: orderId => !!known.get(user.user_id, orderId, partnerId || 0),
    };
  };

  // ── Stripe subscriptions ──
  // Once per ending. A plan that goes on is allowed to end, and be told, again.
  const tellClients = partnerId => {
    const sub = warehouseSubscription(partnerId);
    const until = coveredUntil(sub);
    if (until === null) db.prepare(`UPDATE partner_subscriptions SET clients_told = NULL WHERE partner_id = ?`).run(partnerId);
    if (!until || sub.clients_told) return;
    db.prepare(`UPDATE partner_subscriptions SET clients_told = ? WHERE partner_id = ?`).run(until, partnerId);
    onCoverageEnds(partnerId, until);
  };

  const saveWarehouseSubscription = (partnerId, sub) => {
    if (!db.prepare(`SELECT 1 FROM partners WHERE id = ?`).get(partnerId)) return;
    const current = warehouseSubscription(partnerId);
    // A late event about an old subscription must not replace the one that is running.
    const wasPaid = warehouseIsPaid(partnerId);
    if (current && current.stripe_subscription_id !== sub.id && wasPaid && sub.status === 'cancelled') return;
    db.prepare(`
      INSERT INTO partner_subscriptions (partner_id, stripe_customer_id, stripe_subscription_id, tier, status, price_cents, current_period_end, ends)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(partner_id) DO UPDATE SET
        stripe_customer_id = excluded.stripe_customer_id, stripe_subscription_id = excluded.stripe_subscription_id,
        tier = excluded.tier, status = excluded.status, price_cents = excluded.price_cents,
        current_period_end = excluded.current_period_end, ends = excluded.ends, updated_at = datetime('now')
    `).run(partnerId, sub.customerId, sub.id, sub.tier === 'enterprise' ? 'enterprise' : 'warehouse', sub.status, sub.priceCents, sub.periodEnd, sub.ends ? 1 : 0);
    if (warehouseIsPaid(partnerId)) {
      db.prepare(`UPDATE partner_subscriptions SET ended_at = NULL WHERE partner_id = ?`).run(partnerId);
    } else if (wasPaid) {
      db.prepare(`UPDATE partner_subscriptions SET ended_at = ? WHERE partner_id = ?`).run(today(), partnerId);
    }
    tellClients(partnerId);
    openMonths();
  };

  // ── Charging extra orders ──
  // Remembers who is on which plan this month, so a plan cancelled midway is still charged for it.
  const openMonths = () => {
    const month = thisMonth();
    db.prepare(`
      INSERT INTO billing_months (account, month, tier, stripe_customer_id, stripe_subscription_id)
      SELECT 'seller:' || user_id, ?, tier, stripe_customer_id, stripe_subscription_id FROM subscriptions
      WHERE user_id IS NOT NULL AND tier IN ('business', 'scale') AND status IN ${ACTIVE} AND stripe_customer_id IS NOT NULL AND stripe_subscription_id IS NOT NULL
      UNION ALL
      SELECT 'warehouse:' || partner_id, ?, tier, stripe_customer_id, stripe_subscription_id FROM partner_subscriptions
      WHERE status IN ${ACTIVE} AND stripe_customer_id IS NOT NULL AND stripe_subscription_id IS NOT NULL
      -- Someone who moves to a smaller plan keeps the larger allowance until the month is over.
      ON CONFLICT(account, month) DO UPDATE SET tier = CASE WHEN billing_months.tier = 'scale' AND excluded.tier = 'business' THEN 'scale' ELSE excluded.tier END, stripe_customer_id = excluded.stripe_customer_id,
        stripe_subscription_id = excluded.stripe_subscription_id
    `).run(month, month);
  };

  const accountOrders = (account, month) => {
    const [kind, id] = account.split(':');
    return kind === 'warehouse' ? warehouseOrders(Number(id), month) : sellerOrders(Number(id), month);
  };

  // stripe(method, path, params, idempotencyKey) resolves to the Stripe object or throws.
  const chargeMonth = async (row, stripe) => {
    // The count is fixed before the first Stripe call, so a retry charges the same amount.
    if (row.status === 'open') {
      row.orders = accountOrders(row.account, row.month);
      const { extra, cents } = extraFor(row.orders, PLANS[row.tier]);
      Object.assign(row, { extra_orders:extra, amount_cents:cents, status:cents ? 'charging' : 'done' });
      db.prepare(`UPDATE billing_months SET orders = ?, extra_orders = ?, amount_cents = ?, status = ? WHERE account = ? AND month = ?`)
        .run(row.orders, extra, cents, row.status, row.account, row.month);
      if (!cents) return;
    }
    const key = `omnifill-extra-${row.account}-${row.month}`;
    if (!row.stripe_invoice_id) {
      const subscription = await stripe('GET', `/v1/subscriptions/${encodeURIComponent(row.stripe_subscription_id)}`);
      const card = typeof subscription.default_payment_method === 'string' ? subscription.default_payment_method : subscription.default_payment_method?.id;
      const invoice = await stripe('POST', '/v1/invoices', {
        customer: row.stripe_customer_id,
        currency: 'usd',
        collection_method: 'charge_automatically',
        auto_advance: 'false',
        pending_invoice_items_behavior: 'exclude',
        description: `Extra orders in ${monthName(row.month)}`,
        'metadata[account]': row.account,
        'metadata[month]': row.month,
        ...(card ? { default_payment_method:card } : {}),
      }, `${key}-invoice`);
      row.stripe_invoice_id = invoice.id;
      db.prepare(`UPDATE billing_months SET stripe_invoice_id = ? WHERE account = ? AND month = ?`).run(invoice.id, row.account, row.month);
    }
    const plan = PLANS[row.tier];
    const invoice = await stripe('GET', `/v1/invoices/${encodeURIComponent(row.stripe_invoice_id)}`);
    if (invoice.status === 'draft') {
      if (!invoice.lines?.data?.length) {
        await stripe('POST', '/v1/invoiceitems', {
          customer: row.stripe_customer_id,
          invoice: row.stripe_invoice_id,
          currency: 'usd',
          amount: String(row.amount_cents),
          description: `${row.extra_orders.toLocaleString('en-US')} orders over the ${plan.included.toLocaleString('en-US')} in ${plan.name}, ${plan.extraCents}¢ each`,
        }, `${key}-item`);
      }
      await stripe('POST', `/v1/invoices/${encodeURIComponent(row.stripe_invoice_id)}/finalize`, { auto_advance:'true' }, `${key}-finalize`);
    }
    db.prepare(`UPDATE billing_months SET status = 'done', last_error = NULL WHERE account = ? AND month = ?`).run(row.account, row.month);
  };

  let charging = false;
  const run = async stripe => {
    if (charging) return;
    charging = true;
    try {
      openMonths();
      const date = now();
      const due = db.prepare(`SELECT * FROM billing_months WHERE status != 'done' AND month < ? ORDER BY month, account`)
        .all(thisMonth())
        .filter(row => nextMonth(row.month) < thisMonth() || date.getUTCDate() >= CHARGE_FROM_DAY);
      for (const row of due) {
        try { await chargeMonth(row, stripe); }
        catch (err) {
          db.prepare(`UPDATE billing_months SET last_error = ? WHERE account = ? AND month = ?`).run(String(err.message || err).slice(0, 300), row.account, row.month);
          console.error(`Charging extra orders failed for ${row.account} ${row.month}:`, err.message || err);
        }
      }
    } finally {
      charging = false;
    }
  };

  // ── What Settings shows ──
  const overview = ({ account, terms, sub, customerId, paid, used, free }) => {
    const month = thisMonth();
    const tierThisMonth = paid && sub?.stripe_subscription_id ? db.prepare(`SELECT tier FROM billing_months WHERE account = ? AND month = ?`).get(account, month)?.tier : null;
    const allowance = tierThisMonth === 'scale' ? PLANS.scale : terms;
    const { extra, cents } = paid ? extraFor(used, allowance) : { extra:0, cents:0 };
    const viaStripe = paid && !!sub?.stripe_subscription_id;
    const interval = sub?.plan === 'yearly' ? 'year' : 'month';
    const priceCents = viaStripe ? sub.price_cents ?? terms.price?.[interval] ?? null : paid ? null : 0;
    return {
      name: terms.name,
      tier: paid ? sub?.tier || 'unlimited' : 'free',
      status: paid ? sub?.status || 'active' : 'free',
      price: priceCents == null ? null : { cents:priceCents, interval },
      renewsOn: viaStripe && !sub.ends ? sub.current_period_end : null,
      endsOn: viaStripe && sub.ends ? sub.current_period_end : null,
      canManageBilling: !!customerId,
      // Paid through Stripe, so it can be switched and cancelled there.
      viaStripe,
      next: viaStripe && sub.next_tier ? { tier:sub.next_tier, name:PLANS[sub.next_tier].name, on:sub.current_period_end } : null,
      month,
      resetsOn: `${nextMonth(month)}-01`,
      orders: { used, included:paid ? allowance.included : free, extra, extraCents:paid ? allowance.extraCents : 0, extraCostCents:cents },
      past: db.prepare(`
        SELECT month, orders, extra_orders AS extra, amount_cents AS cents FROM billing_months
        WHERE account = ? AND month < ? AND orders IS NOT NULL ORDER BY month DESC LIMIT 6
      `).all(account, month),
    };
  };

  const sellerOverview = (user, sub) => {
    const plan = sellerPlan(user, sub);
    const view = overview({ account:`seller:${user.user_id}`, terms:plan.terms, sub:plan.running, customerId:sub?.stripe_customer_id, paid:plan.paid, used:plan.used, free:freeOrderLimit });
    return {
      ...view,
      // What comes back when a paid plan is cancelled: access given by hand, or an admin's.
      freeAccess: plan.admin || !!sub?.given,
      warehouses: plan.warehouses.map(({ id, name, pays, until }) => ({ id, name, pays, until, orders:coveredOrders(user.user_id, id) })),
      messages: { used:messagesUsed(user.user_id), included:plan.terms.messages },
      upgrade: plan.paid ? null : { ...PLANS.business.price, included:PLANS.business.included, extraCents:PLANS.business.extraCents, messages:PLANS.business.messages },
    };
  };

  const warehouseOverview = partnerId => {
    const sub = warehouseSubscription(partnerId);
    const paid = warehouseIsPaid(partnerId);
    const used = warehouseOrders(partnerId);
    const view = overview({ account:`warehouse:${partnerId}`, terms:PLANS[paid ? sub.tier : 'warehouse'], sub, customerId:sub?.stripe_customer_id, paid, used, free:null });
    return {
      ...view,
      ...(paid ? {} : { tier:'none', status:'none', name:'', receivesUntil:coveredUntil(sub) || null }),
      clients: db.prepare(`
        SELECT w.user_id AS userId, COUNT(*) AS orders FROM warehouse_orders w
        WHERE w.partner_id = ? AND w.month = ? GROUP BY w.user_id ORDER BY orders DESC
      `).all(partnerId, view.month),
      upgrade: paid ? null : { ...PLANS.warehouse.price, included:PLANS.warehouse.included, extraCents:PLANS.warehouse.extraCents },
    };
  };

  return {
    sellerPlan, sendRoom, warehouseCovers, sellerOverview, warehouseOverview, warehouseSubscription, warehouseIsPaid,
    recordOrders, forgetOrders, saveWarehouseSubscription, messagesUsed, countMessage, run, openMonths,
  };
};
