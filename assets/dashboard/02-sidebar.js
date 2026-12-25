// ─── SIDEBAR ───────────────────────────────────────────────────
const CLIENT_NAV_GROUPS = [
  [
    { id:'home', label:'Home', Icon:Home },
    { id:'orders', label:'Orders', Icon:Package },
    { id:'warehouses', label:'Warehouses', Icon:Warehouse },
    { id:'analytics', label:'Analytics', Icon:BarChart2 },
    { id:'ops-agent', label:'Ops Agent', Icon:OpsAgentIcon },
    { id:'approvals', label:'Approvals', Icon:ShieldCheck },
  ],
  [
    { id:'products', label:'Products', Icon:Tag },
    { id:'sources', label:'Sources', Icon:Plug },
  ],
];
const CLIENT_NAV_FOOT = [
  { id:'help', label:'Help', Icon:LifeBuoy },
  { id:'settings', label:'Settings', Icon:Settings },
];

const useAppVersion = () => {
  const [version, setVersion] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      for (const path of ['/version.json', '/api/version']) {
        try {
          const res = await fetch(path, { cache: 'no-store' });
          if (!res.ok) continue;
          const data = await res.json();
          if (active && data?.version) {
            setVersion(data.version);
            return;
          }
        } catch {}
      }
    };
    load();
    return () => { active = false; };
  }, []);

  return version;
};

const Sidebar = ({ active, onNavigate, user, onLogout, reviewCount = 0, approvalCount = 0, mobileOpen = false }) => {
  const appVersion = useAppVersion();
  const newVersion = useNewVersion();
  const [accountOpen, setAccountOpen] = useState(false);
  const [rememberedAccounts, setRememberedAccounts] = useState(() => readRememberedAccounts());

  useEffect(() => {
    setRememberedAccounts(rememberAccount(user));
  }, [user?.email, user?.isAdmin]);

  const otherAccounts = rememberedAccounts.filter(account => account.email && account.email !== user?.email);
  const addAccount = async () => {
    clearPendingAccountSwitch();
    await onLogout();
  };
  const switchAccount = async account => {
    setPendingAccountSwitch(account);
    await onLogout();
  };

  const navButton = ({ id, label, Icon }) => (
    <button key={id} type="button" className={`of-nav${active === id ? ' is-active' : ''}`} aria-current={active === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
      <Icon size={18} strokeWidth={1.8}/>
      <span>{label}</span>
      {id === 'orders' && reviewCount > 0 && <em title={ofPlural(reviewCount, 'order needs a fix', 'orders need a fix')}>{reviewCount}</em>}
      {id === 'approvals' && approvalCount > 0 && <em title={ofPlural(approvalCount, 'pending approval')}>{approvalCount}</em>}
    </button>
  );

  return (
    <aside className={`of-side${mobileOpen ? ' is-open' : ''}`} aria-label="Main navigation">
      <div className="of-side-top">
        <button type="button" onClick={() => onNavigate('home')} aria-label="Omnifill, go to Home"><Logo size={21}/></button>
      </div>
      {CLIENT_NAV_GROUPS.map((group, index) => (
        <React.Fragment key={index}>
          {index > 0 && <hr/>}
          {group.map(navButton)}
        </React.Fragment>
      ))}
      <div className="of-side-foot">
        {newVersion && <button type="button" className="of-side-small is-new" onClick={() => window.location.reload()}>New version ready. Refresh</button>}
        {CLIENT_NAV_FOOT.map(navButton)}
        <button type="button" className="of-side-small of-account" aria-expanded={accountOpen} onClick={() => setAccountOpen(open => !open)}>
          <span title={user?.email}>{user?.email || 'Guest'}</span>
          {accountOpen ? <ChevronDown size={15} strokeWidth={1.9}/> : <ChevronUp size={15} strokeWidth={1.9}/>}
        </button>
        {accountOpen && (
          <div className="of-account-menu">
            {user?.isAdmin && <a className="of-side-small" href="https://admin.omnifill.net">Admin portal</a>}
            {otherAccounts.map(account => (
              <button key={account.email} type="button" className="of-side-small" title="You will be asked to sign in" onClick={() => switchAccount(account)}>Switch to {account.email}</button>
            ))}
            <button type="button" className="of-side-small" onClick={addAccount}>Add another account</button>
            <button type="button" className="of-side-small" onClick={onLogout}>Sign out</button>
            {appVersion && <div className="of-side-small" style={{ cursor:'default' }}>Version {appVersion}</div>}
          </div>
        )}
      </div>
    </aside>
  );
};
