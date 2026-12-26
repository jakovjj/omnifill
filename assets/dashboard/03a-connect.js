// Connecting a shop or payment account: one popup for every source, with all its steps on the left.
// A source is a list of steps. The first says what Omnifill reads, the last brings in the orders.
const CONNECT_PROGRESS_KEY = 'omnifill_connect_progress';

// Where the seller stopped, so closing the popup or leaving for the shop loses nothing. Never holds a secret.
const readConnectProgress = () => {
  try { return JSON.parse(sessionStorage.getItem(CONNECT_PROGRESS_KEY)) || {}; } catch { return {}; }
};
const saveConnectProgress = (source, progress) => {
  try {
    const { [source]:old, ...rest } = readConnectProgress();
    sessionStorage.setItem(CONNECT_PROGRESS_KEY, JSON.stringify(progress ? { ...rest, [source]:progress } : rest));
  } catch {}
};

const CONNECT_FIRST_ORDERS = { id:'orders', label:'Bring in your orders' };
const CONNECT_BEFORE = { id:'before', label:'Before you start' };

const CONNECT_SOURCES = {
  stripe: {
    reads:'Completed orders from Stripe Checkout and payment links, with the buyer’s name, address, email and phone.',
    access:'Stripe’s page asks for permission to read and write, the only kind it gives a service like Omnifill. Omnifill uses it only to read orders and refunds.',
    need:'The login of the Stripe account you sell with.',
    history:'all completed orders',
    steps:[CONNECT_BEFORE, { id:'approve', label:'Approve at Stripe' }, CONNECT_FIRST_ORDERS],
  },
  paypal: {
    reads:'Payments you received, with the buyer’s name, address and email.',
    access:'The permission is for reading only. Omnifill cannot send, refund or move money.',
    need:'The login of the PayPal account you sell with.',
    history:'the last 3 years',
    steps:[CONNECT_BEFORE, { id:'approve', label:'Approve at PayPal' }, CONNECT_FIRST_ORDERS],
  },
  shopify: {
    reads:'Your orders, with the buyer’s name, address, email and phone.',
    access:'The permission is for reading orders only. Omnifill cannot change anything in your shop.',
    need:'The login of your Shopify shop.',
    history:'the last 60 days',
    steps:[
      CONNECT_BEFORE,
      { id:'app', label:'Create an app' },
      { id:'scope', label:'Let it read orders' },
      { id:'details', label:'Share the addresses' },
      { id:'install', label:'Install it in your shop' },
      { id:'keys', label:'Paste the keys' },
      CONNECT_FIRST_ORDERS,
    ],
    oneClickSteps:[CONNECT_BEFORE, { id:'address', label:'Your shop’s address' }, { id:'approve', label:'Approve at Shopify' }, CONNECT_FIRST_ORDERS],
  },
  woocommerce: {
    reads:'Your orders, with the buyer’s name, address, email and phone.',
    access:'The permission is for reading only. Omnifill cannot change anything in your shop.',
    need:'An administrator login for your WordPress site. The shop has to use https.',
    history:'everything still waiting to ship and the last 60 days',
    steps:[CONNECT_BEFORE, { id:'address', label:'Your shop’s address' }, { id:'approve', label:'Approve in WordPress' }, CONNECT_FIRST_ORDERS],
  },
  adobe_commerce: {
    reads:'Your orders, with the buyer’s name, address, email and phone.',
    access:'You choose what Omnifill may see. It only reads and changes nothing in your shop.',
    need:'An admin login for Adobe Commerce or Magento Open Source on your own server. The Adobe cloud service edition is not supported yet.',
    history:'the last 30 days',
    steps:[
      CONNECT_BEFORE,
      { id:'address', label:'Your shop’s address' },
      { id:'integration', label:'Add Omnifill' },
      { id:'permissions', label:'Choose what it may read' },
      { id:'activate', label:'Activate it' },
      CONNECT_FIRST_ORDERS,
    ],
  },
};

const connectSteps = (source, oneClick) => (oneClick && CONNECT_SOURCES[source].oneClickSteps) || CONNECT_SOURCES[source].steps;

// Shops and our server answer with codes. These say what happened and what to do.
const connectProblem = (source, reason) => {
  const name = sourceLabel(source);
  const text = String(reason || '').trim();
  if (/access_denied|authorization_denied|not approved/i.test(text)) return `Access was not approved at ${name}, so nothing was connected. You can try again.`;
  if (/setup_expired|nonce_invalid/i.test(text)) return 'The two addresses have expired. Start over to get new ones.';
  if (/invalid_state|expired/i.test(text)) return 'This took too long or finished in another browser. Try again in this one.';
  if (/shop_mismatch/i.test(text)) return 'You approved a different shop than the one you entered. Try again with the right one.';
  if (/could not reach store|store_url_missing/i.test(text)) return 'Omnifill could not reach your shop. Check its address in step 2.';
  if (/\(40[13]\)/.test(text)) return 'Adobe Commerce refused the connection. Check what Omnifill may read in step 4, save, and activate it again.';
  if (!text || /^[a-z0-9_.]+$/i.test(text)) return `${name} could not be connected. Try again.`;
  const sentence = /^\S+\.\S/.test(text) ? text : text.charAt(0).toUpperCase() + text.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
};

// A shop sent the seller back with an error: open the step where it can be fixed.
const connectErrorStep = (source, reason) => (
  source === 'woocommerce' && !/not approved|expired|did not send its keys/i.test(String(reason)) ? 'address' : 'approve'
);

const ConnectCopy = ({ label, value }) => {
  const [copied, setCopied] = useState(false);
  const fieldRef = useRef(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      fieldRef.current?.select();
    }
  };
  return (
    <div className="of-connect-copy">
      <OfField label={label}><input ref={fieldRef} className="of-field" readOnly value={value} placeholder="Getting the address" onFocus={event => event.target.select()}/></OfField>
      <OfButton Icon={copied ? Check : Copy} disabled={!value} aria-label={`Copy ${label}`} onClick={copy}>{copied ? 'Copied' : 'Copy'}</OfButton>
    </div>
  );
};

// What to do on the other site, one line for each click.
const ConnectDo = ({ children }) => <ul className="of-connect-do">{React.Children.map(children, child => child && <li>{child}</li>)}</ul>;

const ConnectInput = ({ label, ...props }) => (
  <OfField label={label}><input className="of-field" autoComplete="off" autoCapitalize="none" spellCheck={false} {...props}/></OfField>
);

// The frame: every source and every step looks the same.
const ConnectFrame = ({ source, title, steps, at, done = at, reached = at, onStep, onClose, children }) => {
  const bodyRef = useRef(null);
  const seenRef = useRef(at);
  useEffect(() => {
    const box = bodyRef.current;
    // On a phone the finished steps are above the open one.
    const now = window.matchMedia('(max-width: 860px)').matches && at > 0 && box.querySelector('.is-now');
    box.scrollTop = now ? box.scrollTop + now.getBoundingClientRect().top - box.getBoundingClientRect().top - 8 : 0;
    if (seenRef.current === at) return;
    seenRef.current = at;
    if (!box.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') box.querySelector('.of-connect-body').focus({ preventScroll:true });
  }, [at]);
  return (
    <OfPopup title={title} onClose={onClose} stay>
      <div className="of-popup-head">
        <OfSourceLogo source={source}/>
        <div className="of-row-text"><h2>{title}</h2></div>
        <span className="of-muted is-line">Step {at + 1} of {steps.length}</span>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      <div className="of-connect" ref={bodyRef}>
        <ol className="of-connect-steps" aria-label="Steps">
          {steps.map((step, index) => {
            const state = index === at ? 'is-now' : index < done ? 'is-done' : '';
            const canOpen = index !== at && index <= reached && onStep;
            const Element = canOpen ? 'button' : 'div';
            return (
              <li key={step.id} className={state} style={{ order:index <= at ? index : index + 1 }} aria-current={index === at ? 'step' : undefined}>
                <Element {...(canOpen ? { type:'button', onClick:() => onStep(index) } : {})}>
                  <i>{index < done && index !== at ? <Check size={16}/> : index + 1}</i>
                  <span>{step.label}</span>
                </Element>
              </li>
            );
          })}
        </ol>
        <div className="of-connect-body" tabIndex={-1} style={{ order:at }}>{children}</div>
      </div>
    </OfPopup>
  );
};

const ConnectPopup = ({ source, oneClick, start = {}, account, adobe, reconnect, sync, autoSync, onConnected, onAdobe, onNavigate, onClose }) => {
  const name = sourceLabel(source);
  const about = CONNECT_SOURCES[source];
  const steps = connectSteps(source, oneClick);
  const last = steps.length - 1;
  const [saved] = useState(() => readConnectProgress()[source] || {});
  const [at, setAt] = useState(() => {
    const step = steps.findIndex(item => item.id === (start.step || (reconnect ? '' : saved.step)));
    return step < 0 ? 0 : step;
  });
  const [reached, setReached] = useState(at);
  const [address, setAddress] = useState(saved.address || adobe?.storeUrl || '');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [error, setError] = useState(start.error ? connectProblem(source, start.error) : '');
  const [busy, setBusy] = useState(false);
  const [first, setFirst] = useState(null);
  const step = steps[at].id;

  const go = index => {
    setError('');
    setAt(index);
    setReached(current => Math.max(current, index));
  };
  const goTo = id => go(steps.findIndex(item => item.id === id));
  const next = () => go(at + 1);

  useEffect(() => { saveConnectProgress(source, at === 0 || at === last ? null : { step, address }); }, [at, address]);

  // ── The last step: read the orders once, then say what came in ──
  const bringIn = async () => {
    setFirst(null);
    setFirst(await sync());
  };
  const startedRef = useRef(false);
  useEffect(() => {
    if (step !== 'orders' || startedRef.current) return;
    startedRef.current = true;
    bringIn();
  }, [step]);

  // ── Adobe Commerce tells our server when it is activated, so the open popup keeps asking ──
  const adobeId = adobe?.id;
  const watching = source === 'adobe_commerce' && !!adobeId && at > 0 && step !== 'orders';
  useEffect(() => {
    if (!watching) return undefined;
    let alive = true;
    const check = async () => {
      const { ok, data } = await api('GET', `/api/connectors/adobe-commerce/setup/${adobeId}/status`);
      if (!alive || !ok) return;
      onAdobe(data);
      if (data.state === 'ACTIVE') { onConnected(data); goTo('orders'); }
    };
    check();
    const timer = setInterval(check, 3000);
    return () => { alive = false; clearInterval(timer); };
  }, [watching, adobeId]);
  const adobeFailed = watching && adobe.state === 'FAILED';

  const leaveTo = url => { setBusy(true); window.location.href = url; };
  // Coming back with the browser's Back button shows this page as it was left.
  useEffect(() => {
    const back = event => { if (event.persisted) setBusy(false); };
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);

  const send = async (method, path, body, failed) => {
    setBusy(true);
    setError('');
    const { ok, data } = await api(method, path, body);
    setBusy(false);
    if (!ok) setError(data?.error || failed);
    return ok ? data : null;
  };

  const startAdobe = async () => {
    if (!reconnect && adobeId && adobe.state !== 'FAILED') { next(); return; }
    const data = await send('POST', adobeId ? `/api/connectors/adobe-commerce/${adobeId}/reconnect` : '/api/connectors/adobe-commerce/connect', {}, 'The setup could not start. Try again.');
    if (data) { onAdobe(data); next(); }
  };
  const startAdobeOver = async () => {
    const data = await send('POST', `/api/connectors/adobe-commerce/setup/${adobeId}/start-over`, {}, 'The setup could not start over. Try again.');
    if (data) { onAdobe(data); goTo(address ? 'integration' : 'address'); }
  };

  const submit = async event => {
    event.preventDefault();
    if (step === 'address') {
      if (!address.trim()) { setError('Enter the address of your shop.'); return; }
      if (source !== 'adobe_commerce') { next(); return; }
      const data = await send('POST', `/api/connectors/adobe-commerce/setup/${adobeId}/store-url`, { storeUrl:address.trim() }, 'That did not save. Try again.');
      if (data) { onAdobe({ ...data, callbackUrl:data.callbackUrl || adobe.callbackUrl, identityLinkUrl:data.identityLinkUrl || adobe.identityLinkUrl }); next(); }
      return;
    }
    if (step === 'keys') {
      if (![address, clientId, clientSecret].every(value => value.trim())) { setError('Fill in all three fields.'); return; }
      const data = await send('POST', '/api/shopify/connect-own-app', { shop:address, clientId, clientSecret }, 'Shopify could not be connected. Try again.');
      if (data) { setClientSecret(''); onConnected(data); next(); }
    }
  };

  const approve = () => leaveTo(
    source === 'shopify' ? `/api/shopify/connect?shop=${encodeURIComponent(address.trim())}`
      : source === 'woocommerce' ? `/api/woocommerce/connect?store=${encodeURIComponent(address.trim())}`
        : LIVE_SOURCES[source].connect,
  );

  // An error that belongs to an earlier step gets a way back to it.
  const fixStep = !error || step !== 'keys' ? ''
    : /protected customer data/i.test(error) ? 'details'
      : /read_orders/i.test(error) ? 'scope'
        : /install app/i.test(error) ? 'install' : '';

  const typed = setter => event => { setter(event.target.value); setError(''); };
  const back = at > 0 && <OfLink disabled={busy} onClick={() => go(at - 1)}>Back</OfLink>;
  const plain = <><OfButton primary onClick={next}>Continue</OfButton>{back}</>;

  const every = autoSync && autoSync.enabled !== false ? ofPlural(autoSync.intervalMinutes || autoSync.defaultIntervalMinutes || 10, 'minute') : '';

  const views = {
    before: () => ({
      body:<>
        <h3>What Omnifill gets from {name}</h3>
        <div>
          <OfRow Icon={Package} title="What it reads" detail={about.reads}/>
          <OfRow Icon={ShieldCheck} title="What you allow" detail={about.access}/>
          <OfRow Icon={Clock3} title="How far back" detail={`First ${about.history}, then every new order automatically.`}/>
          <OfRow Icon={KeyRound} title="What you need" detail={about.need}/>
        </div>
      </>,
      foot:<OfButton primary disabled={busy} onClick={source === 'adobe_commerce' ? startAdobe : next}>{busy ? 'Starting' : 'Continue'}</OfButton>,
    }),

    approve: () => ({
      body:<>
        <h3>{steps[at].label}</h3>
        {source === 'woocommerce'
          ? <ConnectDo>
              <>Your shop opens. Sign in to WordPress if it asks.</>
              <>Choose <strong>Approve</strong> to let Omnifill read your orders.</>
              <>You come right back here, and your orders start coming in.</>
            </ConnectDo>
          : <ConnectDo>
              <>{name} opens. Sign in to the account you sell with.</>
              <>Check that it asks about Omnifill, then approve.</>
              <>You come right back here, and your orders start coming in.</>
            </ConnectDo>}
        {source === 'stripe' && <p className="of-muted">{about.access}</p>}
      </>,
      foot:<><OfButton primary Icon={ExternalLink} disabled={busy} onClick={approve}>{busy ? 'Opening' : source === 'woocommerce' ? 'Open your shop' : `Continue to ${name}`}</OfButton>{back}</>,
    }),

    address: () => ({
      body:<>
        <h3>Your shop’s address</h3>
        <ConnectInput
          label={source === 'shopify' ? 'Shop address' : 'Web address of your shop'}
          autoFocus
          value={address}
          placeholder={source === 'shopify' ? 'coolbrand.myshopify.com' : 'https://example.com'}
          onChange={typed(setAddress)}
        />
        <p className="of-muted">{source === 'shopify' ? 'Your own web address, like coolbrand.com, works too.' : 'The address your customers see.'}</p>
      </>,
      foot:<><OfButton primary type="submit" Icon={ChevronRight} disabled={busy}>{busy ? 'Saving' : 'Continue'}</OfButton>{back}</>,
    }),

    // ── Shopify, with the seller's own app ──
    app: () => ({
      body:<>
        <h3>Create an app</h3>
        <p>Shopify asks for a small app that belongs to your own shop. You make it once, in about five minutes. Keep this window open beside it.</p>
        <ConnectDo>
          <>Open the <a href="https://dev.shopify.com/dashboard" target="_blank" rel="noreferrer">Shopify Dev Dashboard</a> and sign in with your shop’s login.</>
          <>Choose <strong>Create app</strong>.</>
          <>Name it <strong>Omnifill</strong>.</>
        </ConnectDo>
      </>,
      foot:plain,
    }),
    scope: () => ({
      body:<>
        <h3>Let it read orders</h3>
        <ConnectCopy label="Scope" value="read_orders"/>
        <ConnectDo>
          <>Paste this under <strong>Scopes</strong>. Leave the rest as it is.</>
          <>Choose <strong>Create app</strong>, then <strong>Release</strong>.</>
        </ConnectDo>
      </>,
      foot:plain,
    }),
    details: () => ({
      body:<>
        <h3>Share the addresses</h3>
        <p>Without this, Shopify hides who each order is for.</p>
        <ConnectDo>
          <>Open the app’s <strong>Settings</strong>.</>
          <>Next to Protected customer data, choose <strong>Manage</strong>.</>
          <>Select <strong>customer data, name, email, phone</strong> and <strong>address</strong>, each with the reason App functionality.</>
          <>Save.</>
        </ConnectDo>
      </>,
      foot:plain,
    }),
    install: () => ({
      body:<>
        <h3>Install it in your shop</h3>
        <ConnectDo>
          <>Open the app’s <strong>Overview</strong> and choose <strong>Install app</strong>.</>
          <>Pick your shop and confirm.</>
          <>The page that opens afterwards is only a placeholder. You can close it.</>
        </ConnectDo>
      </>,
      foot:plain,
    }),
    keys: () => ({
      body:<>
        <h3>Paste the keys</h3>
        <p>The Client ID and Client secret are in the app’s <strong>Settings</strong>.</p>
        <ConnectInput label="Shop address" value={address} placeholder="coolbrand.myshopify.com" onChange={typed(setAddress)}/>
        <ConnectInput label="Client ID" value={clientId} onChange={typed(setClientId)}/>
        <ConnectInput label="Client secret" type="password" autoComplete="new-password" value={clientSecret} onChange={typed(setClientSecret)}/>
        <p className="of-muted">The secret is stored encrypted and never shown again.</p>
      </>,
      foot:<><OfButton primary type="submit" disabled={busy}>{busy ? 'Connecting' : 'Connect Shopify'}</OfButton>{back}</>,
    }),

    // ── Adobe Commerce ──
    integration: () => ({
      body:<>
        <h3>Add Omnifill in Adobe Commerce</h3>
        <ConnectDo>
          <>In the admin, open <strong>System, Extensions, Integrations</strong>.</>
          <>Choose <strong>Add New Integration</strong> and name it <strong>Omnifill</strong>.</>
          <>Paste these two addresses.</>
        </ConnectDo>
        <ConnectCopy label="Callback URL" value={adobe?.callbackUrl || ''}/>
        <ConnectCopy label="Identity link URL" value={adobe?.identityLinkUrl || ''}/>
      </>,
      foot:plain,
    }),
    permissions: () => ({
      body:<>
        <h3>Choose what it may read</h3>
        <ConnectDo>
          <>Open the <strong>API</strong> tab and set Resource Access to <strong>Custom</strong>.</>
          <>Select <strong>Sales, Operations, Orders</strong>.</>
          <>Select <strong>Stores, Settings, Configuration</strong>.</>
          <>Save the integration.</>
        </ConnectDo>
      </>,
      foot:plain,
    }),
    activate: () => ({
      body:<>
        <h3>Activate it</h3>
        <ConnectDo>
          <>In the list of integrations, choose <strong>Activate</strong> next to Omnifill, then <strong>Allow</strong>.</>
          <>A small Omnifill window opens. Choose <strong>Allow</strong> there too.</>
        </ConnectDo>
        {!adobeFailed && <p className="of-connect-wait" role="status"><RefreshCw size={18} className="of-connect-turn"/>Waiting for Adobe Commerce. This moves on by itself.</p>}
      </>,
      foot:back,
    }),

    orders: () => {
      if (!first) return {
        body:<>
          <h3>{name} is connected</h3>
          {account && <p className="of-muted">{account}</p>}
          <p className="of-connect-wait" role="status"><RefreshCw size={18} className="of-connect-turn"/>Bringing in {about.history}. This can take a few minutes. You can close this window meanwhile.</p>
        </>,
        foot:<OfButton onClick={onClose}>Close</OfButton>,
      };
      if (!first.ok) return {
        body:<>
          <h3>{name} is connected, but the orders did not come in</h3>
          <p className="of-bad" role="alert">{connectProblem(source, first.error)}</p>
          {every && <p>Omnifill also tries again automatically every {every}.</p>}
        </>,
        foot:<><OfButton primary Icon={RefreshCw} onClick={bringIn}>Try again</OfButton><OfLink onClick={onClose}>Close</OfLink></>,
      };
      const { inserted = 0, total = 0 } = first.data;
      return {
        body:<>
          <h3>{name} is connected</h3>
          {account && <p className="of-muted">{account}</p>}
          <p className="of-connect-count"><strong>{Number(inserted).toLocaleString('en-US')}</strong> {inserted === 1 ? 'order came in' : 'orders came in'}</p>
          <div>
            {inserted > 0 && <OfRow Icon={CircleCheck} title="Checked" detail="Orders that need a fix are marked under Orders."/>}
            {!inserted && <OfRow Icon={Package} title={total ? 'Nothing new' : 'No orders to bring in yet'} detail={total ? `All ${ofPlural(total, 'order')} were already here.` : `Omnifill looked through ${about.history}.`}/>}
            <OfRow Icon={RefreshCw} title="New orders" detail={every ? `They come in automatically every ${every}.` : 'Automatic sync is off. Turn it on under Sources, or choose Sync now.'}/>
          </div>
        </>,
        foot:inserted > 0
          ? <><OfButton primary onClick={() => { onClose(); onNavigate?.('orders'); }}>See your orders</OfButton><OfLink onClick={onClose}>Close</OfLink></>
          : <OfButton primary Icon={Check} onClick={onClose}>Done</OfButton>,
      };
    },
  };

  const { body, foot } = views[step]();
  return (
    <ConnectFrame
      source={source}
      title={`${reconnect ? 'Reconnect' : 'Connect'} ${name}`}
      steps={steps}
      at={at}
      done={step === 'orders' ? (first?.ok ? steps.length : last) : Math.max(at, reached)}
      reached={reached}
      onStep={step === 'orders' || busy ? undefined : go}
      onClose={onClose}
    >
      <form className={`of-connect-form${step === 'before' || step === 'orders' ? '' : ' is-step'}`} onSubmit={submit} noValidate>
        {body}
        {adobeFailed && (
          <div className="of-connect-error" role="alert">
            <p className="of-bad">{adobe.lastError === 'Disconnected' ? 'This setup was stopped.' : connectProblem(source, adobe.lastError)}</p>
            <OfButton disabled={busy} onClick={startAdobeOver}>Start over</OfButton>
          </div>
        )}
        {error && (
          <div className="of-connect-error" role="alert">
            <p className="of-bad">{error}</p>
            {fixStep && <OfButton onClick={() => goTo(fixStep)}>Go to that step</OfButton>}
          </div>
        )}
        {/* A new step gets new buttons, so the click on Continue cannot press the next one. */}
        <div key={step} className="of-connect-foot">{foot}</div>
      </form>
    </ConnectFrame>
  );
};
