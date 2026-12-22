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

// The bar across the top. On phones the menu bar takes its place.
const OfTopBar = ({ children }) => (
  <header className="of-topbar">
    <a href="https://omnifill.net"><ChevronLeft size={15} strokeWidth={1.9}/>Homepage</a>
    <div>{children}<a href="https://omnifill.net/docs" target="_blank" rel="noreferrer">Docs</a></div>
  </header>
);

const OfPage = ({ children }) => <div className="of-page">{children}</div>;

const OfHead = ({ title, sub, children }) => (
  <header className="of-head">
    <div>
      <h1>{title}</h1>
      {sub && <div className="of-head-sub">{sub}</div>}
    </div>
    {children && <div className="of-actions">{children}</div>}
  </header>
);

const OfTabs = ({ tabs, active, onChange, label }) => (
  <div className="of-tabs" role="tablist" aria-label={label}>
    {tabs.map(tab => (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={active === tab.id}
        className={`${active === tab.id ? 'is-active' : ''}${tab.warn && tab.count ? ' is-warn' : ''}`}
        onClick={() => onChange(tab.id)}
      >
        {tab.label}{tab.count != null && <small>{tab.count.toLocaleString('en-US')}</small>}
      </button>
    ))}
  </div>
);

const OfButton = ({ primary, danger, Icon, children, ...props }) => (
  <button type="button" className={`of-btn${primary ? ' is-primary' : ''}${danger ? ' is-danger' : ''}`} {...props}>
    {Icon && <Icon size={16} strokeWidth={1.8}/>}{children}
  </button>
);

const OfLink = ({ Icon, children, ...props }) => (
  <button type="button" className="of-link" {...props}>{Icon && <Icon size={16} strokeWidth={1.8}/>}{children}</button>
);

const OfRow = ({ Icon, title, detail, onClick, compact, children }) => {
  const Element = onClick ? 'button' : 'div';
  return (
    <Element className={`of-row${compact ? ' is-compact' : ''}`} {...(onClick ? { type:'button', onClick } : {})}>
      {Icon && <Icon size={20} strokeWidth={1.8}/>}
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

const ofOrderName = order => [order.first_name, order.last_name].filter(Boolean).join(' ') || order.email || 'No name';

const ofOrderItems = order => {
  const items = orderItemsForDisplay(order);
  const [first] = items;
  const text = `${Number(first.quantity) || 1} × ${first.display_name}`;
  return items.length > 1 ? `${text} and ${items.length - 1} more` : text;
};

const ofOrderWarehouse = order => {
  const sent = (order.sent_to || []).map(item => item.name);
  const next = (order.fulfillment_destinations || []).map(item => item.name || item.destination);
  return [...new Set(sent.length ? sent : next)].join(', ');
};

const OfOrderTable = ({ orders, onOpen }) => (
  <table className="of-table">
    <thead>
      <tr><th>From</th><th>Order</th><th>Name</th><th>Ships to</th><th>Items</th><th>Warehouse</th><th>Date</th><th>Status</th></tr>
    </thead>
    <tbody>
      {orders.map(order => (
        <tr key={order.id} className="is-link" onClick={() => onOpen(order)}>
          <td className="is-logo"><OfSourceLogo source={order.source}/></td>
          <td className="of-muted">{order.id}</td>
          <td className="is-name is-cut"><button type="button" className="of-name" onClick={event => { event.stopPropagation(); onOpen(order); }}>{ofOrderName(order)}</button></td>
          <td><span className="of-inline" style={{ flexWrap:'nowrap' }}><OfFlag country={order.country}/>{order.city || countryDisplayName(order.country)}</span></td>
          <td className="is-cut" title={ofOrderItems(order)}>{ofOrderItems(order)}</td>
          <td className="is-cut">{ofOrderWarehouse(order) || <span className="of-muted">None</span>}</td>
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
const OfPopup = ({ title, onClose, children }) => {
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
      onClick={event => { if (pressedRef.current && event.target === event.currentTarget) onClose(); }}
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
        <div className="of-row-text"><span className="of-strong">{title}</span>{detail && <span className="of-muted of-beside">{detail}</span>}<ChevronRight size={18} strokeWidth={2} className="of-turn"/></div>
        {aside}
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

// A tab left open keeps running the old page. Say so once a newer one is live.
const DASHBOARD_BUILD = /dashboard-compiled\/(?:11-app|00-partner)\.js\?v=([^"&]+)/;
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
