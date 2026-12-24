// What a plan includes, how much of it is used and what this month costs. Used by the
// seller's Settings and the warehouse's. Styles are in assets/plan.css.
const ofMoney = cents => `$${(cents / 100).toLocaleString('en-US', cents % 100 ? { minimumFractionDigits:2, maximumFractionDigits:2 } : {})}`;
const ofCount = value => Number(value || 0).toLocaleString('en-US');
const ofMonth = month => new Date(`${month}-15T00:00:00Z`).toLocaleDateString('en-GB', { month:'long', year:'numeric' });

const OfMeter = ({ label, used, included, note }) => {
  const over = included != null && used > included;
  // Over the allowance the bar shows how much of the total was included.
  const share = included ? (over ? included / used : used / included) * 100 : 0;
  return (
    <div className="of-meter">
      <div><span className="of-strong">{label}</span><span>{included == null ? ofCount(used) : over ? `${ofCount(used)} used, ${ofCount(included)} included` : `${ofCount(used)} of ${ofCount(included)}`}</span></div>
      {included != null && (
        <div className={`of-meter-bar${over ? ' is-over' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={included} aria-valuenow={Math.min(used, included)}>
          <i style={{ width:`${share}%` }}/>
        </div>
      )}
      {note && <p className="of-muted">{note}</p>}
    </div>
  );
};

const ofPlanDetail = view => {
  if (view.paidBy) return `${view.paidBy} pays for your orders`;
  if (view.status === 'past_due') return '';
  if (view.endsOn) return `Cancelled. It works until ${ofDate(view.endsOn)}.`;
  if (view.next) return `Paid until ${ofDate(view.next.on)}. Then you move to ${view.next.name}.`;
  if (view.renewsOn) return `Next payment ${ofDate(view.renewsOn)}`;
  return view.status === 'free' ? 'No card needed' : 'No order limit and nothing to pay';
};

// No paid plan yet: sellers are on Free, a warehouse has none.
const ofUnpaid = view => ['free', 'none'].includes(view?.tier);

// The paid plans on omnifill.net/pricing in the same colours, small to large. Numbers must match PLANS in server/billing.js.
const OF_PLANS = {
  seller: [
    { id:'free', name:'Free', note:'Up to 50 orders a month', month:0, list:['50 orders included every month', '100 Ops Agent messages', 'No card needed'] },
    { id:'business', name:'Business', note:'Best up to 8,000 orders a month', month:2900, list:['500 orders included every month', '5¢ for each extra order', '1,000 Ops Agent messages'] },
    { id:'scale', name:'Scale', note:'More than 8,000 orders a month', month:39900, list:['10,000 orders included every month', '4¢ for each extra order', 'Custom Ops Agent allowance'] },
  ],
  warehouse: [
    { id:'warehouse', name:'Partner', note:'For the orders of all your clients', month:9900, list:['2,000 orders included every month', '4¢ for each extra order', 'Your clients pay nothing for them'] },
    { id:'enterprise', name:'Partner Enterprise', note:'More than 10,000 orders a month', href:'https://omnifill.net/enterprise', link:'Talk to us', list:['Price based on your volume', 'As many clients as you want', 'Help with your import format'] },
  ],
};

const OfPlanMark = ({ side, free }) => <img className="of-plan-mark" src={`/assets/plans/mark-${side}${free ? '-free' : ''}.webp`} alt=""/>;

// What a cancelled plan goes back to for someone who was given access.
const OF_FREE_ACCESS = { id:'free', name:'Free access', note:'What you had before you paid', month:0, list:['No order limit', 'No extra charges', 'No card needed'] };

// onChoose(plan) opens the payment page. Without it nobody here may buy.
const OfPlanCards = ({ side, view, busy, onChoose, title, children }) => {
  const all = OF_PLANS[side];
  const seller = side === 'seller';
  const mine = all.findIndex(plan => plan.id === view.tier);
  // Sellers can move to every other plan. Free is a choice only for someone who pays. Partner Enterprise is agreed by email, both ways.
  const plans = seller
    ? all.filter(plan => plan.id !== view.tier && (plan.id !== 'free' || view.viaStripe)).map(plan => (plan.id === 'free' && view.freeAccess ? OF_FREE_ACCESS : plan))
    : all.slice(mine + 1).length ? all.slice(mine + 1)
      : all.slice(0, mine).map(plan => ({ ...plan, href:`mailto:contact@omnifill.net?subject=${encodeURIComponent(`Change my plan to ${plan.name}`)}`, link:'Write to us' }));
  // A change that is already planned has to be taken back first.
  const changing = seller && view.viaStripe && !!(view.endsOn || view.next);
  const rule = !seller || !onChoose ? ''
    : changing ? `To choose another plan, press Keep ${view.name.replace('Omnifill ', '')} first.`
      : view.viaStripe ? 'A larger plan starts right away and you pay the difference for the rest of the month. A smaller one starts when your paid month ends.'
        : view.tier === 'unlimited' ? 'You have free access, so you do not need a paid plan. If you choose one, payments start today. When you cancel it, your free access comes back.' : '';
  return (
    <section className="of-section">
      <div className="of-section-head">
        <h2>{title || view.paidBy && 'For orders you send elsewhere' || (view.tier === 'free' ? 'Choose a plan' : view.tier === 'unlimited' ? 'Paid plans' : seller ? 'Switch your plan' : view.tier === 'warehouse' ? 'Upgrade your plan' : 'Other plans')}</h2>
      </div>
      {children}
      {rule && <p className="of-plan-rule">{rule}</p>}
      <div className={`of-plans${plans.length === 1 ? ' is-one' : ''}`}>
        {plans.map(plan => (
            <article key={plan.id} className={`of-plan-card is-${plan.id}`}>
              <OfPlanMark side={side} free={plan.id === 'free'}/>
              <div>
                <h3>{plan.name}</h3>
                <p>{plan.note}</p>
                <div className="of-plan-cost-big">{plan.month == null ? 'Custom' : <>{ofMoney(plan.month)}<small>/month</small></>}</div>
              </div>
              <ul>{plan.list.map(line => <li key={line}><Check size={17} strokeWidth={2.8}/>{line}</li>)}</ul>
              {plan.href ? <a className={`of-plan-button${plans.length === 1 ? '' : ' is-second'}`} href={plan.href}>{plan.link}<ArrowRight size={17} strokeWidth={2.4}/></a>
                : onChoose && !changing ? <button type="button" className={`of-plan-button${plan.id === 'free' ? ' is-second' : ''}`} disabled={!!busy} onClick={() => onChoose(plan.id)}>{busy === plan.id ? 'Opening' : view.viaStripe ? `Switch to ${plan.name}` : `Choose ${plan.name}`}<ArrowRight size={17} strokeWidth={2.4}/></button> : null}
            </article>
        ))}
      </div>
      {!view.viaStripe && onChoose && <p className="of-plan-safe"><Lock size={15} strokeWidth={2}/>Secure payment by Stripe. Cancel any time. Extra orders are charged on the 3rd of the next month.</p>}
    </section>
  );
};

const OfPlan = ({ side, view, orderLabel = 'Orders sent', orderNote, busy, onManage, onChoose, onKeep, children }) => {
  const { orders, messages, price } = view;
  const monthlyCents = price?.interval === 'month' ? price.cents : 0;
  const chargesExtra = orders.extraCents > 0;
  return (
    <>
      <section className={`of-plan-now is-${view.tier === 'unlimited' ? 'business' : view.tier}`}>
        <OfPlanMark side={side} free={view.tier === 'free'}/>
        <div>
          <h2>{view.name}</h2>
          {view.status === 'past_due' && <p className="of-plan-failed">The last payment did not go through. Check your card.</p>}
          <p>{ofPlanDetail(view)}</p>
          {(price || view.status === 'free') && <div className="of-plan-cost-big">{ofMoney(price?.cents || 0)}<small>/{price?.interval || 'month'}</small></div>}
          {onKeep && (view.endsOn || view.next) && <button type="button" className="of-plan-button" disabled={!!busy} onClick={onKeep}>{busy === 'keep' ? 'Saving' : `Keep ${view.name.replace('Omnifill ', '')}`}</button>}
          {onManage && <button type="button" className="of-plan-button is-second" disabled={!!busy} onClick={onManage}>Invoices and payment</button>}
        </div>
        <div className="of-meters">
          <OfMeter label={`${orderLabel} in ${ofMonth(view.month).split(' ')[0]}`} used={orders.used} included={orders.included} note={orderNote}/>
          {messages && <OfMeter label="Ops Agent messages" used={messages.used} included={messages.included}/>}
          <p>Starts again on {ofDate(view.resetsOn)}.</p>
        </div>
      </section>
      {children}
      {(chargesExtra || view.past.length > 0) && (
        <div className="of-plan-columns">
          {chargesExtra && (
            <section className="of-section">
              <h2>{ofMonth(view.month)} so far</h2>
              <table className="of-table of-plan-cost">
                <tbody>
                  <tr><td>{view.name}{price?.interval === 'year' && <span className="of-muted"> (paid for the year)</span>}</td><td>{price ? ofMoney(monthlyCents) : 'As agreed'}</td></tr>
                  <tr><td>{ofPlural(orders.extra, 'extra order')} <span className="of-muted">at {orders.extraCents}¢</span></td><td>{ofMoney(orders.extraCostCents)}</td></tr>
                  {price && <tr className="of-strong"><td>Total</td><td>{ofMoney(monthlyCents + orders.extraCostCents)}</td></tr>}
                </tbody>
              </table>
              <p className="of-muted">Extra orders are charged on {ofDate(`${view.resetsOn.slice(0, 8)}03`)}.</p>
            </section>
          )}
          {view.past.length > 0 && (
            <section className="of-section">
              <h2>Earlier months</h2>
              <table className="of-table of-plan-cost">
                <thead><tr><th>Month</th><th>Orders</th><th>Extra orders</th><th>Charged for them</th></tr></thead>
                <tbody>{view.past.map(row => <tr key={row.month}><td>{ofMonth(row.month)}</td><td>{ofCount(row.orders)}</td><td>{ofCount(row.extra)}</td><td>{ofMoney(row.cents)}</td></tr>)}</tbody>
              </table>
            </section>
          )}
        </div>
      )}
      <OfPlanCards side={side} view={view} busy={busy} onChoose={onChoose}/>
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
