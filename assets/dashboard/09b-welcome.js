// WELCOME: what Home shows until the first order arrives.
const WELCOME_POINTS = [
  { key:'shops', Icon:Plug, title:'Every shop in one place', text:() => 'Orders come in by themselves, all day.' },
  { key:'checks', Icon:MapPin, title:'Every order checked', text:() => 'Addresses, duplicates, refunds.' },
  { key:'warehouses', Icon:Warehouse, title:'Every warehouse supplied', text:name => (name ? `${name} gets them ready to pack.` : 'Orders arrive there ready to pack.') },
  { key:'agent', Icon:OpsAgentIcon, title:'An Ops Agent on your team', text:() => 'Just ask, and it does the work.' },
  { key:'numbers', Icon:BarChart2, title:'Your numbers, live', text:() => 'See what sells and where.' },
];
const welcomePointTime = key => (key === 'agent' ? 11500 : 4200);

// One Ops Agent conversation. It has its own look on purpose, so changes to the real chat or dashboard do not touch it.
const WelcomeAgent = () => {
  const at = seconds => ({ '--at':`${seconds}s` });
  const typing = seconds => <span className="wel-typing" style={at(seconds)}><i/><i/><i/></span>;
  return (
    <div className="wel-chat">
      <div className="wel-chat-head"><img src="/assets/ops-agent/ops-agent-bot.svg" alt=""/>Ops Agent</div>
      <div className="wel-say is-user" style={at(.4)}>
        <span className="wel-file"><FileSpreadsheet size={20} strokeWidth={1.8}/>orders.xlsx</span>
        Add these orders.
      </div>
      <div className="wel-turn">
        {typing(1.1)}
        <div className="wel-say" style={at(2.1)}>
          <b>I found 1,248 orders in your file.</b>
          <span className="wel-found is-ok" style={at(2.8)}><CircleCheck size={18} strokeWidth={2}/>1,245 addresses matched</span>
          <span className="wel-found is-held" style={at(3.4)}><AlertTriangle size={18} strokeWidth={2}/>3 need a manual review</span>
          <span className="wel-ask" style={at(4.2)}>Can I add the rest?</span>
        </div>
        <div className="wel-choice" style={at(4.6)}>
          <span className="is-main">Yes, add 1,245 orders</span><span>Show me the 3</span>
          <svg className="wel-cursor" viewBox="0 0 24 24"><path d="M5 2.5v17l4.6-4.2 2.9 6.5 3-1.3-2.9-6.4 6.2-.5Z" fill="#06111F" stroke="#fff" strokeWidth="1.5"/></svg>
        </div>
      </div>
      <div className="wel-turn">
        {typing(7.2)}
        <div className="wel-say" style={at(8.2)}><b>Done. They went to your warehouse automatically.</b>The other 3 are waiting for you in Orders.</div>
      </div>
    </div>
  );
};

const WelcomePicture = ({ name }) => {
  if (name === 'shops') return <img className="wel-photo" src="/assets/stock/laptop_nature-960.webp" alt=""/>;
  if (name === 'checks') return (
    <>
      <img className="wel-photo" src="/assets/address-examples/berlin.webp" alt=""/>
      {[[38, 40], [62, 62], [78, 34]].map(([left, top], index) => (
        <svg key={left} className="wel-pin" viewBox="0 0 48 60" style={{ left:`${left}%`, top:`${top}%`, animationDelay:`${.35 + index * .45}s` }}>
          <path d="M24 58C9 40 3 32 3 23a21 21 0 0 1 42 0c0 9-6 17-21 35Z" fill="#2F7D1B" stroke="#fff" strokeWidth="2.5"/>
          <path d="m15 23 6.5 6.5L33.5 17" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ))}
      <small className="wel-credit">Map &copy; OpenStreetMap contributors</small>
    </>
  );
  if (name === 'warehouses') return <img className="wel-photo" src="/assets/stock/warehouse_2-1800.webp" alt=""/>;
  if (name === 'agent') return <WelcomeAgent/>;
  return (
    <svg className="wel-chart" viewBox="0 0 640 400" preserveAspectRatio="none">
      {[100, 200, 300].map(y => <path key={y} d={`M0 ${y}H640`} className="wel-grid"/>)}
      <path d="M0 330C60 320 90 285 140 290S220 330 270 270 350 205 400 215 480 190 520 130 600 90 640 60V400H0Z" className="wel-area"/>
      <path d="M0 330C60 320 90 285 140 290S220 330 270 270 350 205 400 215 480 190 520 130 600 90 640 60" pathLength="1" className="wel-curve"/>
    </svg>
  );
};

// The button is always the next open setup step. With only the first batch left, it waits for orders.
const WELCOME_NEXT = { source:['Connect your shop', 'sources'], products:['Add your products', 'products'], rule:['Add your warehouse', 'warehouses'] };

const WelcomeHero = ({ sources, warehouseName, setupSteps, onNavigate }) => {
  const still = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  const [nextLabel, nextScreen] = WELCOME_NEXT[setupSteps.find(step => step.status !== 'done')?.key] || (sources.length ? ['Add another shop', 'sources'] : WELCOME_NEXT.source);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(still);
  useEffect(() => {
    if (held) return undefined;
    const timer = setTimeout(() => setActive((active + 1) % WELCOME_POINTS.length), welcomePointTime(WELCOME_POINTS[active].key));
    return () => clearTimeout(timer);
  }, [active, held]);

  return (
    <section className="wel-hero">
      <div className="wel-hero-text">
        <h1>{sources.length ? <>You’re connected. <em>Now sell something.</em></> : <>Welcome. <em>Let your fulfillment run itself.</em></>}</h1>
        {sources.length > 0 && <p>No orders have come in from {sources.map(source => PLATFORM_CFG[source.id]?.label || source.id).join(' and ')} yet. They show up here by themselves.</p>}
        <ul className={`wel-points${held ? ' is-held' : ''}`}>
          {WELCOME_POINTS.map(({ key, Icon, title, text }, index) => (
            <li key={key} className={index === active ? 'is-on' : ''} style={{ '--time':`${welcomePointTime(key)}ms` }}>
              <button type="button" aria-expanded={index === active} onClick={() => { setActive(index); setHeld(true); }}>
                <Icon size={21} strokeWidth={1.9}/>
                <span><b>{title}</b>{index === active && <small>{text(warehouseName)}</small>}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="wel-cta" onClick={() => onNavigate(nextScreen)}>{nextLabel} <ArrowRight size={19} strokeWidth={2.2}/></button>
      </div>
      <div className="wel-scene" aria-hidden="true">
        {WELCOME_POINTS.map(({ key }, index) => (
          <div key={key} className={`wel-picture is-${key}${index === active ? ' is-on' : ''}`}><WelcomePicture name={key}/></div>
        ))}
      </div>
    </section>
  );
};

// The four steps side by side. The next one stands out and carries the button.
const SetupTrack = ({ steps, onNavigate }) => {
  const done = steps.filter(step => step.status === 'done').length;
  const next = steps.find(step => step.status !== 'done');
  if (!next) return null;
  return (
    <section className="of-section">
      <div className="wel-track-head"><h2>Your setup</h2><span>{done} of {steps.length} done</span></div>
      <ol className="wel-track">
        {steps.map(step => {
          const Icon = step.status === 'done' ? Check : step.Icon;
          return (
            <li key={step.key} className={step.status === 'done' ? 'is-done' : step === next ? 'is-next' : ''}>
              <button type="button" onClick={() => onNavigate(step.screen)}>
                <b><Icon size={24} strokeWidth={step.status === 'done' ? 2.6 : 1.9}/>{step.title}</b>
                <span>{step.status === 'done' ? 'Done' : step.detail}</span>
                {step === next && <i>{step.action} <ArrowRight size={17} strokeWidth={2.2}/></i>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

const WelcomeHome = ({ sources, rules, setupSteps, onNavigate, children }) => (
  <div className="wel">
    <WelcomeHero sources={sources} warehouseName={rules.find(rule => rule.partnerId)?.partnerName || ''} setupSteps={setupSteps} onNavigate={onNavigate}/>
    <OfPage>
      {children}
      <SetupTrack steps={setupSteps} onNavigate={onNavigate}/>
    </OfPage>
  </div>
);
