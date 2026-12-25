// What a plan includes, how much of it is used and what this month costs. Used by the
// seller's Settings and the warehouse's. Styles are in assets/plan.css.
const ofMoney = cents => `$${(cents / 100).toLocaleString('en-US', cents % 100 ? { minimumFractionDigits:2, maximumFractionDigits:2 } : {})}`;
const ofCount = value => Number(value || 0).toLocaleString('en-US');
const ofMonth = month => new Date(`${month}-15T00:00:00Z`).toLocaleDateString('en-GB', { month:'long', year:'numeric' });

// One number with what it means under it. The line shows how much is used; past the allowance the dark part is extra.
const OfPlanNumber = ({ label, value, of, bar, children }) => {
  const over = bar && bar.used > bar.included;
  return (
    <div>
      <span>{label}</span>
      <strong>{value}{of && <em> {of}</em>}</strong>
      {bar && (
        <div className={`of-plan-line${over ? ' is-over' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={bar.included} aria-valuenow={Math.min(bar.used, bar.included)}>
          <i style={{ width:`${(over ? bar.included / bar.used : bar.used / bar.included) * 100}%` }}/>
        </div>
      )}
      <small>{children}</small>
    </div>
  );
};

const ofPlanDetail = view => {
  if (view.paidBy) return `${view.paidBy} pays for your orders`;
  if (view.status === 'past_due') return '';
  if (view.endsOn) return `Cancelled. It works until ${ofDate(view.endsOn)}.`;
  if (view.next) return `Paid until ${ofDate(view.next.on)}. Then you move to ${view.next.name}.`;
  if (view.renewsOn) return `Next payment ${ofDate(view.renewsOn)}`;
  return view.status === 'free' ? 'No card needed' : view.tier === 'unlimited' ? 'No order limit and nothing to pay' : 'Price as agreed';
};

// No paid plan yet: sellers are on Free, a warehouse has none.
const ofUnpaid = view => ['free', 'none'].includes(view?.tier);
const ofPlanName = view => view.name.replace('Omnifill ', '');

// The plans on omnifill.net/pricing, small to large, one cell for each row. Numbers must match PLANS in server/billing.js.
const OF_PLANS = {
  seller: {
    rows: ['Orders included every month', 'Each extra order', 'Ops Agent messages a month'],
    plans: [
      { id:'free', name:'Free', note:'Up to 50 orders a month', month:0, cells:['50', 'Waits for next month', '100'] },
      { id:'business', name:'Business', note:'Best up to 8,000 orders a month', month:2900, cells:['500', '5¢', '1,000'] },
      { id:'scale', name:'Scale', note:'More than 8,000 orders a month', month:39900, cells:['10,000', '4¢', 'Agreed with you'] },
    ],
  },
  warehouse: {
    rows: ['Orders included every month', 'Each extra order', 'Clients', 'What your clients pay for these orders', 'Import format'],
    plans: [
      { id:'warehouse', name:'Partner', note:'For the orders of all your clients', month:9900, cells:['2,000', '4¢', 'No limit', 'Nothing', 'You set it up'] },
      { id:'enterprise', name:'Partner Enterprise', note:'More than 10,000 orders a month', cells:['Based on your volume', 'Agreed with you', 'No limit', 'Nothing', 'We help you set it up'] },
    ],
  },
};
// Takes the place of Free for someone who was given access.
const OF_FREE_ACCESS = { id:'free', name:'Free access', note:'No card needed', month:0, cells:['No limit', 'No charge', '1,000'] };

const OfPlanTitle = ({ side, name, price, children, actions }) => (
  <div className="of-plan-title">
    <img src={`/assets/plans/mark-${side}-free.webp`} alt=""/>
    <div>
      <h2>{name}{price && <span>{price}</span>}</h2>
      {children}
    </div>
    {actions && <div className="of-plan-actions">{actions}</div>}
  </div>
);

// All plans side by side, the current one marked. onChoose(plan) opens the payment page. Without it nobody here may buy.
const OfPlanCompare = ({ side, view, busy, onChoose, title }) => {
  const seller = side === 'seller';
  const { rows, plans:all } = OF_PLANS[side];
  const unlimited = view.tier === 'unlimited';
  const plans = all.map(plan => (plan.id === 'free' && (unlimited || view.freeAccess) ? OF_FREE_ACCESS : plan));
  const current = unlimited ? 'free' : view.tier;
  // A change that is already planned has to be taken back first.
  const planned = view.viaStripe && (view.next ? { id:view.next.tier, on:view.next.on } : view.endsOn ? { id:seller ? 'free' : '', on:view.endsOn } : null);
  // The one plan to point at: the first paid one, for someone who has none.
  const first = ofUnpaid(view) && !view.paidBy ? all.find(plan => plan.month)?.id : '';
  const rule = !seller || !onChoose ? ''
    : planned ? `To choose another plan, press Keep ${ofPlanName(view)} first.`
      : view.viaStripe ? 'A larger plan starts right away and you pay the difference for the rest of the month. A smaller one starts when your paid month ends.'
        : unlimited ? 'You have free access, so you do not need a paid plan. If you choose one, payments start today. When you cancel it, your free access comes back.'
          : view.paidBy ? 'A paid plan is only for orders you send elsewhere.' : '';
  const action = plan => {
    if (plan.id === current) return <span className="of-plan-yours"><Check size={16} strokeWidth={2.4}/>Your plan</span>;
    if (planned && plan.id === planned.id) return <span className="of-muted">From {ofDate(planned.on)}</span>;
    // Partner Enterprise is agreed by email, both ways.
    if (plan.id === 'enterprise') return <a className="of-btn is-small" href="https://omnifill.net/enterprise">Talk to us<ChevronRight size={18}/></a>;
    if (view.tier === 'enterprise') return <a className="of-btn is-small" href={`mailto:contact@omnifill.net?subject=${encodeURIComponent(`Change my plan to ${plan.name}`)}`}>Write to us<ChevronRight size={18}/></a>;
    if (!onChoose || planned || (plan.id === 'free' && !view.viaStripe)) return null;
    return <OfButton primary={plan.id === first} disabled={!!busy} aria-label={`${view.viaStripe ? 'Switch to' : 'Choose'} ${plan.name}`} onClick={() => onChoose(plan.id)}>{busy === plan.id ? 'Opening' : view.viaStripe ? 'Switch' : 'Choose'}</OfButton>;
  };
  const mine = plan => (plan.id === current ? 'is-mine' : undefined);
  return (
    <section className="of-section">
      <h2>{title || 'Compare plans'}</h2>
      {rule && <p className="of-muted">{rule}</p>}
      <table className="of-compare" style={{ '--plans':plans.length }}>
        <thead>
          <tr>
            <td/>
            {plans.map(plan => (
              <th key={plan.id} scope="col" className={mine(plan)}>
                <b>{plan.name}</b>
                <strong>{plan.month == null ? 'Custom' : ofMoney(plan.month)}{plan.month != null && <small> a month</small>}</strong>
                <span>{plan.note}</span>
                <div>{action(plan)}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {plans.map(plan => <td key={plan.id} className={mine(plan)}>{plan.cells[index]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {!view.viaStripe && onChoose && <p className="of-plan-safe"><Lock size={15} strokeWidth={2}/>Secure payment by Stripe. Cancel any time. Extra orders are charged on the 3rd of the next month.</p>}
    </section>
  );
};

const OfPlan = ({ side, view, orderLabel = 'Orders sent', orderNote, busy, onManage, onChoose, onKeep, children }) => {
  const { orders, messages, price } = view;
  const month = ofMonth(view.month).split(' ')[0];
  const again = `Starts again on ${ofDate(view.resetsOn)}`;
  const free = view.tier === 'free' || view.tier === 'unlimited';
  const yearly = price?.interval === 'year';
  const planCents = price && !yearly ? price.cents : 0;
  const extra = orders.extraCents > 0 && orders.extra > 0;
  const plan = yearly ? 'Plan paid for the year, ' : price ? `${ofMoney(planCents)} plan, ` : '';
  return (
    <>
      <section className="of-section is-plan">
        <OfPlanTitle side={side} name={view.name} price={price && !free ? `${ofMoney(price.cents)} a ${price.interval || 'month'}` : ''}
          actions={(onManage || (onKeep && (view.endsOn || view.next))) && (
            <>
              {onManage && <OfButton disabled={!!busy} onClick={onManage}>Invoices and payment</OfButton>}
              {onKeep && (view.endsOn || view.next) && <OfButton primary Icon={Check} disabled={!!busy} onClick={onKeep}>{busy === 'keep' ? 'Saving' : `Keep ${ofPlanName(view)}`}</OfButton>}
            </>
          )}>
          {view.status === 'past_due' && <p className="of-bad">The last payment did not go through. Check your card.</p>}
          <p className="of-muted">{ofPlanDetail(view)}</p>
        </OfPlanTitle>
        <div className="of-stats is-boxes of-plan-numbers">
          <OfPlanNumber label={`${orderLabel} in ${month}`} value={ofCount(orders.used)} of={orders.included == null ? '' : `of ${ofCount(orders.included)}`} bar={orders.included ? orders : null}>
            {orderNote || (orders.included == null ? 'No limit' : again)}
          </OfPlanNumber>
          {messages && (
            <OfPlanNumber label={`Ops Agent messages in ${month}`} value={ofCount(messages.used)} of={messages.included == null ? '' : `of ${ofCount(messages.included)}`} bar={messages.included ? messages : null}>
              {messages.included == null ? 'Allowance agreed with you' : again}
            </OfPlanNumber>
          )}
          {view.clients && <OfPlanNumber label={`Clients in ${month}`} value={ofCount(view.clients.length)}>{view.clients.length ? 'Sent you orders' : 'None sent you orders yet'}</OfPlanNumber>}
          <OfPlanNumber label={`Cost of ${month} so far`} value={price || free ? ofMoney(planCents + (extra ? orders.extraCostCents : 0)) : extra ? ofMoney(orders.extraCostCents) : 'As agreed'} of={!price && !free && extra ? 'and your plan' : ''}>
            {extra ? `${plan}${ofPlural(orders.extra, 'extra order')} at ${orders.extraCents}¢. Extra orders are charged on ${ofDate(`${view.resetsOn.slice(0, 8)}03`)}.` : free ? 'Nothing to pay' : yearly ? 'Plan paid for the year' : 'No extra orders'}
          </OfPlanNumber>
        </div>
      </section>
      {children}
      <OfPlanCompare side={side} view={view} busy={busy} onChoose={onChoose}/>
      {view.past.length > 0 && (
        <section className="of-section">
          <h2>Earlier months</h2>
          <table className="of-table of-plan-past">
            <thead><tr><th>Month</th><th>Orders</th><th>Extra orders</th><th>Charged for them</th></tr></thead>
            <tbody>{view.past.map(row => <tr key={row.month}><td>{ofMonth(row.month)}</td><td>{ofCount(row.orders)}</td><td>{ofCount(row.extra)}</td><td>{ofMoney(row.cents)}</td></tr>)}</tbody>
          </table>
        </section>
      )}
    </>
  );
};

// Loads the plan from path and opens Stripe's pages for it. After paying, Stripe can take
// a few seconds to tell Omnifill, so it looks again.
const useOfPlan = path => {
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(''); // the plan or page that is opening
  const [changed, setChanged] = useState(() => new URLSearchParams(window.location.search).get('billing') === 'changed');
  const [paid] = useState(() => new URLSearchParams(window.location.search).get('billing') === 'success');
  const load = async () => {
    const { ok, data } = await api('GET', path).catch(() => ({ ok:false }));
    if (ok) setView(data);
    setError(ok ? '' : 'Your plan could not be loaded. Try again.');
    return ok ? data : null;
  };
  useEffect(() => {
    let timer;
    let tries = 0;
    const check = async () => {
      const data = await load();
      tries += 1;
      if (paid && ofUnpaid(data) && tries < 8) timer = setTimeout(check, 2500);
    };
    check();
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const onShow = event => { if (event.persisted) setBusy(''); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  const open = async (page, body) => {
    setBusy(body?.plan || page);
    const { ok, data } = await api('POST', `${path}/${page}`, body || {}).catch(() => ({ ok:false }));
    if (ok && data?.url) { window.location.href = data.url; return; }
    if (ok) { await load(); setChanged(true); }
    setBusy('');
    if (!ok) setError(data?.error || 'The payment page could not be opened. Try again.');
  };
  const note = error ? <p className="of-bad" role="alert">{error}</p>
    : paid && view ? <p className="of-ok" role="status">{ofUnpaid(view) ? 'Payment received. Your plan is starting.' : `Thank you. You are on ${view.name}.`}</p>
      : changed && view ? <p className="of-ok" role="status">{view.next ? `Saved. You move to ${view.next.name} on ${ofDate(view.next.on)}.` : view.endsOn ? `Cancelled. ${view.name} works until ${ofDate(view.endsOn)}.` : `Saved. You are on ${view.name}.`}</p> : null;
  return { view, note, busy, open, load };
};
