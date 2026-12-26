// Shared building blocks for both dashboards. Styles are in assets/ui.css. The Of
// prefix keeps the names apart from the ones each dashboard defines itself.
const {
  Tag = () => null, Plug = () => null, Warehouse = () => null, MapPin = () => null,
  ChevronRight = () => null, Flag = () => null, Menu: MenuIcon = () => null,
} = LucideIcons;

const ofPlural = (count, word, plural = `${word}s`) => `${Number(count || 0).toLocaleString('en-US')} ${count === 1 ? word : plural}`;

const ofDate = value => {
  const [year, month, day] = String(value || '').slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return '';
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-GB', {
    day:'numeric', month:'short', ...(year === new Date().getFullYear() ? {} : { year:'numeric' }),
  });
};

const ofPeriod = ({ from, to }) => (from === to ? `from ${ofDate(from)}` : `from ${ofDate(from)} to ${ofDate(to)}`);

// The bar across the top. On phones the menu bar takes its place.
const OfTopBar = ({ children }) => (
  <header className="of-topbar">
    <a href="https://omnifill.net"><ChevronLeft size={15} strokeWidth={1.9}/>Homepage</a>
    <div>{children}<a href="https://omnifill.net/docs" target="_blank" rel="noreferrer">Docs</a></div>
  </header>
);

// With reduced motion nothing on these pages moves.
const ofStill = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Orders that arrived while the page was open. The first list only says what is already there.
const ofArrivals = { known:null, at:new Map() };
const noteArrivals = keys => {
  if (!ofArrivals.known) { if (keys.length) ofArrivals.known = new Set(keys); return; }
  for (const key of keys) if (!ofArrivals.known.has(key)) { ofArrivals.known.add(key); ofArrivals.at.set(key, Date.now()); }
};
const ofJustArrived = key => Date.now() - (ofArrivals.at.get(key) || 0) < 5000;

// Only what is worth copying can be selected: order numbers, addresses, emails, tracking numbers.
// Everything else stays put when the mouse is dragged over it. The rule itself is in ui.css.
const OfCopy = ({ children, className = '' }) => <span className={`of-copy ${className}`.trim()}>{children}</span>;

// A selection stays inside the value it started in, and making one in a row does not open the row.
const ofPressed = { value:null, x:0, y:0 };
document.addEventListener('mousedown', event => {
  Object.assign(ofPressed, { value:event.target.closest?.('.of-copy'), x:event.clientX, y:event.clientY });
  // Pressing anywhere else clears it. Browsers leave it lit when the text there cannot be selected.
  if (!ofPressed.value && !event.target.closest?.('input, textarea, select, code, pre')) window.getSelection().removeAllRanges();
}, true);
document.addEventListener('mouseup', () => {
  const { value } = ofPressed;
  const chosen = window.getSelection();
  if (!value || chosen.isCollapsed || !value.contains(chosen.anchorNode) || value.contains(chosen.focusNode)) return;
  const after = chosen.anchorNode.compareDocumentPosition(chosen.focusNode) & Node.DOCUMENT_POSITION_FOLLOWING;
  chosen.extend(value, after ? value.childNodes.length : 0);
}, true);
document.addEventListener('click', event => {
  const moved = Math.abs(event.clientX - ofPressed.x) + Math.abs(event.clientY - ofPressed.y) > 3;
  if (moved && ofPressed.value && !window.getSelection().isCollapsed) event.stopPropagation();
}, true);

const OfPage = ({ children }) => <div className="of-page">{children}</div>;

// Icon: the page's symbol from the menu, left of its name.
// scene: the drawing at the right of a Home page. The heading then stands on a tinted band.
const OfHead = ({ title, Icon, sub, scene, children }) => (
  <header className={`of-head${scene ? ' has-scene' : ''}`}>
    <div>
      <h1>{Icon && <Icon size={24}/>}{title}</h1>
      {sub && <div className="of-head-sub">{sub}</div>}
    </div>
    {children && <div className="of-actions">{children}</div>}
    {scene}
  </header>
);

const OfTabs = ({ tabs, active, onChange, label }) => {
  const ref = useRef(null);
  // On a phone the open tab can start outside the row. Only the row moves, never the page.
  useEffect(() => {
    const row = ref.current;
    const tab = row?.querySelector('[aria-selected="true"]');
    if (!tab) return;
    const box = row.getBoundingClientRect();
    const at = tab.getBoundingClientRect();
    if (at.left < box.left || at.right > box.right) row.scrollLeft += at.left - box.left - (box.width - at.width) / 2;
  }, [active]);
  return (
    <div ref={ref} className="of-tabs" role="tablist" aria-label={label}>
      {tabs.map(tab => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`${active === tab.id ? 'is-active' : ''}${tab.warn && tab.count ? ' is-warn' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.Icon && <tab.Icon size={18} strokeWidth={1.8}/>}{tab.label}{tab.count != null && <small>{tab.count.toLocaleString('en-US')}</small>}
        </button>
      ))}
    </div>
  );
};

// Every button is one of three widths. It never gets narrower, so "Add a warehouse" does not shrink to "Adding".
const OfButton = ({ primary, danger, Icon, children, ...props }) => {
  const letters = useRef(0);
  letters.current = Math.max(letters.current, React.Children.toArray(children).filter(part => typeof part !== 'object').join('').length);
  const size = letters.current > 15 ? ' is-wide' : letters.current > 9 ? '' : ' is-small';
  const End = Icon || (props.type === 'submit' ? Check : ChevronRight);
  return (
    <button type="button" className={`of-btn${size}${primary ? ' is-primary' : ''}${danger ? ' is-danger' : ''}`} {...props}>
      {children}<End size={18}/>
    </button>
  );
};

const OfLink = ({ Icon, children, ...props }) => (
  <button type="button" className="of-link" {...props}>{Icon && <Icon size={16} strokeWidth={1.8}/>}{children}</button>
);

// A warehouse's name with its logo in front. Without a logo it is just the name.
const OfWarehouse = ({ name, logo }) => (logo ? <span className="of-warehouse"><img src={logo} alt=""/><span>{name}</span></span> : name);

const OfRow = ({ Icon, logo, title, detail, onClick, compact, tone, children }) => {
  const Element = onClick ? 'button' : 'div';
  return (
    <Element className={`of-row${compact ? ' is-compact' : ''}${tone ? ` ${tone}` : ''}`} {...(onClick ? { type:'button', onClick } : {})}>
      {logo ? <img className="of-row-logo" src={logo} alt=""/> : Icon && <Icon size={20} strokeWidth={1.8}/>}
      <div className="of-row-text">
        <div className="of-strong">{title}</div>
        {detail && <p>{detail}</p>}
      </div>
      {children}
    </Element>
  );
};

const OfSourceLogo = ({ source }) => {
  const config = PLATFORM_CFG[source] || {};
  if (config.logo) return <img className="of-logo" src={config.logo} alt={config.label} title={config.label}/>;
  const Icon = config.Icon || FileSpreadsheet;
  return <span title={config.label || source}><Icon size={22} strokeWidth={1.8}/></span>;
};

const OfFlag = ({ country }) => {
  const src = country ? countryFlagSrc(country) : '';
  return src ? <img className="of-flag" src={src} alt={countryDisplayName(country)} title={countryDisplayName(country)}/> : null;
};

// What is wrong, in two words, for the status column.
const OF_ISSUE_WORDS = {
  duplicate:'Duplicate?', address_invalid:'Check address', missing_address:'Check address',
  product_mapping:'No product', refund_sent:'Refunded',
};
const OF_STATE_WORDS = { ready:'Ready', sent:'Sent', ignored:'Ignored' };

const OfOrderStatus = ({ order }) => {
  const state = orderStateOf(order);
  const [issue] = orderReviewIssues(order);
  const word = state === 'review' ? OF_ISSUE_WORDS[issue.type] || issue.label
    : state === 'ignored' && order.refund?.state === 'full' ? order.refund.word
    : OF_STATE_WORDS[state];
  return <span className={`of-status is-${state}`}>{word}</span>;
};

const ofOrderName = order => [order.first_name, order.last_name].filter(Boolean).join(' ') || order.company || order.email || 'No name';

const ofOrderItems = order => {
  const items = orderItemsForDisplay(order);
  const [first] = items;
  const text = `${Number(first.quantity) || 1} × ${first.display_name}`;
  return items.length > 1 ? `${text} and ${items.length - 1} more` : text;
};

const OfOrderWarehouse = ({ order }) => {
  const places = order.sent_to?.length ? order.sent_to : order.fulfillment_destinations || [];
  const byName = [...new Map(places.map(({ name, destination, logo }) => [name || destination, logo]))];
  if (!byName.length) return <span className="of-muted">None</span>;
  return byName.map(([name, logo], index) => <React.Fragment key={name}>{index > 0 && ', '}<OfWarehouse name={name} logo={logo}/></React.Fragment>);
};

// Ready orders that belong to a warehouse but fall outside the dates of its next batch.
const ofOutsideDates = (orders, rule) => {
  if (!rule?.criteria?.datePreset) return 0;
  const waiting = orders.filter(order => orderStateOf(order) === 'ready'
    && (order.fulfillment_destinations || []).some(item => item.ruleId === rule.id)
    && !(order.sent_to || []).some(item => item.name === (rule.destination || rule.name)));
  return Math.max(0, waiting.length - (rule.matchCount || 0) - (rule.overLimitCount || 0));
};

const OfOrderTable = ({ orders, onOpen }) => (
  <table className="of-table">
    <thead>
      <tr><th>From</th><th>Order</th><th>Name</th><th>Ships to</th><th>Items</th><th>Warehouse</th><th>Date</th><th>Status</th></tr>
    </thead>
    <tbody>
      {orders.map(order => (
        <tr key={order.id} className={`is-link${ofJustArrived(order.id) ? ' is-new' : ''}`} onClick={() => onOpen(order)}>
          <td className="is-logo"><OfSourceLogo source={order.source}/></td>
          <td className="of-muted"><OfCopy>{order.id}</OfCopy></td>
          <td className="is-name is-cut"><button type="button" className="of-name" onClick={event => { event.stopPropagation(); onOpen(order); }}>{ofOrderName(order)}</button></td>
          <td><span className="of-inline" style={{ flexWrap:'nowrap' }}><OfFlag country={order.country}/>{order.city || countryDisplayName(order.country)}</span></td>
          <td className="is-cut" title={ofOrderItems(order)}>{ofOrderItems(order)}</td>
          <td className="is-cut"><OfOrderWarehouse order={order}/></td>
          <td className="of-muted" style={{ whiteSpace:'nowrap' }}>{ofDate(order.date)}</td>
          <td className="is-state"><OfOrderStatus order={order}/></td>
          <td className="of-phone-only">{[countryDisplayName(order.country), ofOrderItems(order)].filter(Boolean).join(', ')}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

// Asks once more, in the same spot, before something that is hard to take back.
const OfConfirm = ({ label, question, yes, no = 'Cancel', Icon, disabled, onConfirm }) => {
  const [asking, setAsking] = useState(false);
  if (!asking) return <OfLink Icon={Icon} disabled={disabled} onClick={() => setAsking(true)}>{label}</OfLink>;
  return (
    <span className="of-inline">
      <span>{question}</span>
      <OfButton disabled={disabled} onClick={() => { setAsking(false); onConfirm(); }}>{yes}</OfButton>
      <OfLink onClick={() => setAsking(false)}>{no}</OfLink>
    </span>
  );
};

// The three dots at the end of a row. The list floats above the table, so nothing cuts it off.
const OfMenu = ({ label, items }) => {
  const [place, setPlace] = useState(null);
  const [asking, setAsking] = useState(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const close = () => { setPlace(null); setAsking(null); };
  const open = () => {
    const box = buttonRef.current.getBoundingClientRect();
    const height = items.length * 40 + 12;
    const below = box.bottom + height < window.innerHeight || box.top < height;
    setPlace({ right:Math.max(8, window.innerWidth - box.right), ...(below ? { top:box.bottom + 4 } : { bottom:window.innerHeight - box.top + 4 }) });
  };
  useEffect(() => {
    if (!place) return undefined;
    listRef.current?.querySelector('button')?.focus();
    const outside = event => { if (!listRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target)) close(); };
    const key = event => {
      if (event.key === 'Escape') { event.stopPropagation(); close(); buttonRef.current?.focus(); return; }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      const buttons = [...listRef.current.querySelectorAll('button')];
      const next = buttons.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
      buttons[(next + buttons.length) % buttons.length].focus();
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', key, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [place]);
  return (
    <>
      <button ref={buttonRef} type="button" className="of-icon" title="More" aria-label={label} aria-haspopup="menu" aria-expanded={!!place} onClick={() => (place ? close() : open())}>
        <EllipsisVertical size={18} strokeWidth={2}/>
      </button>
      {place && ReactDOM.createPortal(
        <div ref={listRef} className="of-menu" role="menu" style={place}>
          {asking ? (
            <>
              <p>{asking.ask}</p>
              <button type="button" role="menuitem" autoFocus onClick={() => { close(); asking.onClick(); }}><asking.Icon size={17} strokeWidth={1.8}/>{asking.label}</button>
              <button type="button" role="menuitem" onClick={close}><X size={17} strokeWidth={1.8}/>Cancel</button>
            </>
          ) : items.map(item => (
            <button key={item.id} type="button" role="menuitem" onClick={() => { if (item.ask) { setAsking(item); return; } close(); item.onClick(); }}><item.Icon size={17} strokeWidth={1.8}/>{item.label}</button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
};

// One thing, open above the page. Escape, the X and a click outside close it.
// With `stay` a click outside does nothing, for popups where something is typed in.
const OfPopup = ({ title, onClose, stay, children }) => {
  const boxRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const pressedRef = useRef(false);
  useEffect(() => {
    const before = document.activeElement;
    boxRef.current?.focus();
    const key = event => {
      if (event.key === 'Escape') { closeRef.current(); return; }
      if (event.key !== 'Tab') return;
      const stops = [...boxRef.current.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')];
      const [first, last] = [stops[0], stops.at(-1)];
      if (event.shiftKey && [first, boxRef.current].includes(document.activeElement)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return ReactDOM.createPortal(
    <div
      className="of-popup-back"
      onMouseDown={event => { pressedRef.current = event.target === event.currentTarget; }}
      onClick={event => { if (!stay && pressedRef.current && event.target === event.currentTarget) onClose(); }}
    >
      <div ref={boxRef} className="of-page of-popup" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>{children}</div>
    </div>,
    document.body,
  );
};

const OfField = ({ label, children }) => <label className="of-label">{label}{children}</label>;

// A row that opens underneath itself.
const OfOpen = ({ title, detail, Icon, aside, startOpen = false, children }) => {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="of-setup">
      <button type="button" className="of-row is-compact" aria-expanded={open} onClick={() => setOpen(!open)}>
        {Icon && <Icon size={20} strokeWidth={1.8}/>}
        <div className="of-row-text"><span className="of-strong">{title}</span>{detail && <span className="of-muted">{detail}</span>}</div>
        {aside}
        <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
      </button>
      {open && <div className="of-setup-body">{children}</div>}
    </div>
  );
};

// Used in place of a pop-up: the content opens right on the page.
const OfPanel = ({ title, onClose, children }) => {
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ block:'nearest', behavior:'smooth' }); }, []);
  return (
    <section className="of-section of-stack" ref={ref}>
      <div className="of-section-head"><h2>{title}</h2><OfLink onClick={onClose}>Close</OfLink></div>
      {children}
    </section>
  );
};

// ── Menu and frame of the warehouse and admin side ──
// The label says which side of Omnifill this is.
const OfBrand = ({ src, colors, label }) => (
  <span className="of-brand">
    <img src={src} alt=""/>
    <span><b><span style={{ color:colors[0] }}>Omni</span><span style={{ color:colors[1] }}>fill</span></b><small>{label}</small></span>
  </span>
);

const OfSidebar = ({ brand, nav, foot, counts = {}, screen, onNavigate, user, onLogout, mobileOpen, children, links }) => {
  const newVersion = useNewVersion();
  const [accountOpen, setAccountOpen] = useState(false);
  const [remembered, setRemembered] = useState(() => readRememberedAccounts());
  useEffect(() => { setRemembered(rememberAccount(user)); }, [user?.email]);

  const navButton = ({ id, label, Icon }) => (
    <button key={id} type="button" className={`of-nav${screen === id ? ' is-active' : ''}`} aria-current={screen === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
      <Icon size={18} strokeWidth={1.8}/>
      <span>{label}</span>
      {counts[id]?.[0] > 0 && <em title={counts[id][1]}>{counts[id][0]}</em>}
    </button>
  );
  const switchAccount = async account => {
    if (account) setPendingAccountSwitch(account); else clearPendingAccountSwitch();
    await onLogout();
  };

  return (
    <aside className={`of-side${mobileOpen ? ' is-open' : ''}`} aria-label="Main navigation">
      <div className="of-side-top"><button type="button" onClick={() => onNavigate('home')} aria-label="Omnifill, go to Home">{brand}</button></div>
      {children}
      {nav.map((group, index) => <React.Fragment key={index}>{index > 0 && <hr/>}{group.map(navButton)}</React.Fragment>)}
      <div className="of-side-foot">
        {newVersion && <button type="button" className="of-side-small is-new" onClick={() => window.location.reload()}>New version ready. Refresh</button>}
        {foot.map(navButton)}
        <button type="button" className="of-side-small of-account" aria-expanded={accountOpen} onClick={() => setAccountOpen(open => !open)}>
          <span title={user.email}>{user.email}</span>
          {accountOpen ? <ChevronDown size={15} strokeWidth={1.9}/> : <ChevronUp size={15} strokeWidth={1.9}/>}
        </button>
        {accountOpen && (
          <div className="of-account-menu">
            {links}
            {remembered.filter(account => account.email && account.email !== user.email).map(account => (
              <button key={account.email} type="button" className="of-side-small" title="You will be asked to sign in" onClick={() => switchAccount(account)}>Switch to {account.email}</button>
            ))}
            <button type="button" className="of-side-small" onClick={() => switchAccount(null)}>Add another account</button>
            <button type="button" className="of-side-small" onClick={onLogout}>Sign out</button>
          </div>
        )}
      </div>
    </aside>
  );
};

const OfFrame = ({ side, sidebar, title, mobileOpen, onMobile, top, contentRef, children }) => (
  <div className="dashboard-shell" data-side={side}>
    <div className="of-mobile-bar">
      <button type="button" onClick={() => onMobile(!mobileOpen)} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen}>{mobileOpen ? <X size={22} strokeWidth={1.9}/> : <MenuIcon size={22} strokeWidth={1.9}/>}</button>
      {title}
    </div>
    {sidebar}
    <div className="dashboard-main"><OfTopBar>{top}</OfTopBar><div ref={contentRef} data-dashboard-content="true" style={{ flex:1, overflow:'auto', background:'#fff' }}>{children}</div></div>
  </div>
);

// Numbers at the top of a page. One that has a list behind it opens it.
// Counts up the first time a number is shown, later only from the old number to the new one.
const ofCounted = new Map();
const OfCount = ({ value, id }) => {
  const key = `${window.location.pathname}:${id}`;
  const [, whole] = String(value).match(/(\d[\d,]*)/) || [];
  const target = typeof value === 'number' ? value : whole ? Number(whole.replace(/,/g, '')) : 0;
  const [shown, setShown] = useState(() => (ofStill() ? target : ofCounted.get(key) || 0));
  const shownRef = useRef(shown);
  useEffect(() => {
    const from = shownRef.current;
    ofCounted.set(key, target);
    if (from === target) return undefined;
    if (ofStill() || document.hidden) { shownRef.current = target; setShown(target); return undefined; }
    const began = performance.now();
    let frame;
    const step = now => {
      const part = Math.min(1, Math.max(0, now - began) / 480);
      shownRef.current = Math.round(from + (target - from) * (1 - (1 - part) ** 3));
      setShown(shownRef.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  const text = shown.toLocaleString('en-US');
  if (typeof value === 'number') return text;
  return whole ? String(value).replace(whole, () => text) : value;
};

const OfStats = ({ items }) => (
  <div className="of-stats is-boxes">
    {items.filter(Boolean).map(({ label, value, note, tone, Icon, onClick }) => {
      const Element = onClick ? 'button' : 'div';
      return (
        <Element key={label} {...(onClick ? { type:'button', onClick } : {})}>
          <span>{label}</span>
          <strong className={[Icon && 'has-icon', tone].filter(Boolean).join(' ') || undefined}>{Icon && <Icon size={24}/>}{typeof value === 'number' || /^\D{0,4}\d[\d,]*(\.\d+)?\b/.test(value) ? <OfCount id={label} value={value}/> : value}</strong>
          {note && <small>{note}</small>}
        </Element>
      );
    })}
  </div>
);

// ── Pictures, maps and charts ──
const ProductThumb = ({ src, size = 38 }) => (
  <div style={{ width:size, height:size, borderRadius:8, background: src ? 'transparent' : '#F3F4F6', border: src ? 'none' : '1px solid #E5E7EB', overflow:'hidden', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
    {src
      ? <img src={src} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
      : <Package size={Math.max(15, Math.round(size * 0.45))} strokeWidth={1.7} color="#9CA3AF"/>
    }
  </div>
);

const GOOGLE_MAPS_AUTH_FAILURE_EVENT = 'omnifill-google-maps-auth-failure';
let googleMapsLoadPromise = null;
const loadGoogleMaps = apiKey => {
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (!apiKey) return Promise.reject(new Error('Google Maps is not configured.'));
  if (!googleMapsLoadPromise) {
    googleMapsLoadPromise = new Promise((resolve, reject) => {
      const callbackName = '__omnifillGoogleMapsReady';
      const script = document.createElement('script');
      const query = new URLSearchParams({
        key:apiKey,
        v:'weekly',
        loading:'async',
        callback:callbackName,
      });
      window.gm_authFailure = () => {
        window.dispatchEvent(new CustomEvent(GOOGLE_MAPS_AUTH_FAILURE_EVENT));
      };
      window[callbackName] = () => {
        delete window[callbackName];
        resolve(window.google.maps);
      };
      script.id = 'google-maps-loader';
      script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
      script.async = true;
      script.onerror = () => {
        delete window[callbackName];
        googleMapsLoadPromise = null;
        reject(new Error('Google Maps could not be loaded.'));
      };
      document.head.appendChild(script);
    });
  }
  return googleMapsLoadPromise;
};

let mapsConfigPromise = null;
const fetchMapsConfig = () => {
  if (!mapsConfigPromise) {
    mapsConfigPromise = api('GET', '/api/maps-config')
      .then(({ ok, data }) => (ok && data ? data : { browserApiKey:'', addressCheckConfigured:false }))
      .catch(() => ({ browserApiKey:'', addressCheckConfigured:false }));
  }
  return mapsConfigPromise;
};

const orderAddressLines = address => [
  address.address_line1,
  address.address_line2,
  [address.postal_code, cleanCity(address.city)].filter(Boolean).join(' '),
  [address.state, countryDisplayName(address.country)].filter(Boolean).join(', '),
].map(line => String(line || '').trim()).filter(Boolean);

const orderMapPoint = order => {
  const { address_check_lat:lat, address_check_lng:lng } = order;
  if (lat == null || lat === '' || lng == null || lng === '') return null;
  const point = { lat:Number(lat), lng:Number(lng) };
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return null;
  return Math.abs(point.lat) < 0.0001 && Math.abs(point.lng) < 0.0001 ? null : point;
};

const OrderMap = ({ order, apiKey }) => {
  const mapRef = useRef(null);
  const [refused, setRefused] = useState(false);
  const point = orderMapPoint(order);
  const zoom = order.address_check_status === 'valid' ? 16 : 13;
  useEffect(() => {
    if (!point || !apiKey) return undefined;
    let active = true;
    loadGoogleMaps(apiKey).then(maps => {
      if (!active || !mapRef.current) return;
      const map = new maps.Map(mapRef.current, {
        center:point, zoom, mapTypeControl:false, streetViewControl:false, fullscreenControl:false,
      });
      new maps.Marker({ map, position:point, title:order.address_check_formatted || order.address_line1 || 'Shipping address' });
    }).catch(() => {});
    return () => { active = false; };
  }, [point?.lat, point?.lng, zoom, apiKey]);
  useEffect(() => {
    const refuse = () => setRefused(true);
    window.addEventListener(GOOGLE_MAPS_AUTH_FAILURE_EVENT, refuse);
    return () => window.removeEventListener(GOOGLE_MAPS_AUTH_FAILURE_EVENT, refuse);
  }, []);
  return point && apiKey && !refused ? <div ref={mapRef} className="of-map"/> : null;
};

const reportMoney = (n, cur) => {
  const sym = { usd: '$', eur: '€', gbp: '£', cad: 'C$', aud: 'A$' };
  const s = sym[(cur || 'usd').toLowerCase()] || (cur || 'USD').toUpperCase() + ' ';
  return s + (n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const ReportBars = ({ rows, money }) => {
  const [all, setAll] = useState(false);
  const most = Math.max(...rows.map(row => row.value), 1);
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return (
    <>
      {(all ? rows : rows.slice(0, 6)).map(row => {
        const Element = row.onClick ? 'button' : 'div';
        return (
          <Element key={row.id} className="of-bar" {...(row.onClick ? { type:'button', title:'Show these orders', onClick:row.onClick } : {})}>
            {row.icon}
            <span className="of-bar-name">{row.name}</span>
            <span className="of-bar-line"><i style={{ width:`${Math.max(1, (row.value / most) * 100)}%` }}/></span>
            <span className="of-strong">{money ? reportMoney(row.value, money) : row.value.toLocaleString('en-US')}</span>
            <span className="of-muted">{Math.round((row.value / total) * 100)}%</span>
          </Element>
        );
      })}
      {rows.length > 6 && <OfLink onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</OfLink>}
    </>
  );
};

// A line per day, or bars when a row has its own label, such as a week.
// A line, or two bars when there is not enough for a line. before holds the same stretch of the earlier period, drawn in gray behind it.
const ReportChart = ({ rows, before, metric, currency, label = metric === 'revenue' ? 'Revenue per day' : 'Orders per day' }) => {
  const canvas = useRef(null);
  const drawn = useRef('');
  const [problem, setProblem] = useState('');
  const bars = rows.length < 3;
  useEffect(() => {
    let chart = null;
    let active = true;
    const format = value => metric === 'revenue' ? reportMoney(value, currency) : ofPlural(value, 'order');
    loadChartJs().then(() => {
      if (!active || !canvas.current) return;
      const line = getComputedStyle(canvas.current).getPropertyValue('--chart').trim();
      // It grows in when its numbers are new, not on every refresh.
      const numbers = JSON.stringify([metric, rows.map(row => row.value)]);
      const grow = numbers !== drawn.current && !ofStill();
      drawn.current = numbers;
      const tick = { font:{ family:'Inter, sans-serif', size:12 }, color:'#5B6675' };
      chart = new window.Chart(canvas.current, {
        type:bars ? 'bar' : 'line',
        data:{
          labels:rows.map(row => row.label || ofDate(row.date)),
          datasets:bars ? [{ data:rows.map(row => row.value), backgroundColor:line, hoverBackgroundColor:line, borderRadius:4, maxBarThickness:96 }] : [
            {
              data:rows.map(row => row.value),
              borderColor:line, borderWidth:2.5, borderJoinStyle:'round', fill:false,
              // The day, week or month that is still going on.
              segment:{ borderDash:({ p1DataIndex }) => (rows[p1DataIndex].open ? [4, 4] : undefined) },
              pointRadius:0, pointHoverRadius:5, pointHitRadius:18, pointBackgroundColor:'#fff', pointBorderColor:line, pointBorderWidth:2.5,
            },
            ...(before ? [{
              data:before.map(row => row?.value ?? null),
              borderColor:'#B4C1CE', borderWidth:1.5, fill:false,
              pointRadius:0, pointHoverRadius:4, pointBackgroundColor:'#fff', pointBorderColor:'#8C9BAB', pointBorderWidth:2,
            }] : []),
          ],
        },
        options:{
          responsive:true, maintainAspectRatio:false, animation:grow ? { duration:480, easing:'easeOutCubic' } : false,
          interaction:{ mode:'index', intersect:false },
          plugins:{ legend:{ display:false }, tooltip:{ displayColors:false, callbacks:{ title:([item]) => rows[item.dataIndex].title || item.label, label:item => (item.datasetIndex ? `${format(item.raw)} on ${before[item.dataIndex].title}`.replace(/ on (?=.* to )/, ' from ') : format(item.raw)) } } },
          scales:{
            x:{ grid:{ display:false }, border:{ color:'#E5EAF0' }, ticks:{ ...tick, maxTicksLimit:8, maxRotation:0 } },
            y:{
              beginAtZero:true, grid:{ color:'#EDF1F5' }, border:{ display:false },
              ticks:{ ...tick, maxTicksLimit:5, precision:0, callback:value => metric === 'revenue' ? reportMoney(value, currency).replace(/\.00$/, '') : value },
            },
          },
        },
      });
    }).catch(() => { if (active) setProblem('The chart could not be loaded.'); });
    return () => { active = false; chart?.destroy(); };
  }, [rows, before, metric, currency, bars]);
  return problem ? <p className="of-bad">{problem}</p> : <div className="of-chart"><canvas ref={canvas} role="img" aria-label={label}/></div>;
};

// A tab left open keeps running the old page. Say so once a newer one is live.
const DASHBOARD_BUILD = /dashboard-compiled\/(?:11-app|00-partner|17-admin-app)\.js\?v=([^"&]+)/;
const useNewVersion = () => {
  const [newVersion, setNewVersion] = useState(false);
  useEffect(() => {
    const own = [...document.scripts].map(script => script.src.match(DASHBOARD_BUILD)?.[1]).find(Boolean);
    if (!own) return undefined;
    const check = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch('/', { cache:'no-store' });
        const live = response.ok && (await response.text()).match(DASHBOARD_BUILD)?.[1];
        if (live) setNewVersion(live !== own);
      } catch {}
    };
    document.addEventListener('visibilitychange', check);
    const timer = window.setInterval(check, 5 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', check); window.clearInterval(timer); };
  }, []);
  return newVersion;
};
