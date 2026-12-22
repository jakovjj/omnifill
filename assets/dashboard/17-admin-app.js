// ─── ADMIN APP ─────────────────────────────────────────────────
const ADMIN_VALID_SCREENS = ['home', 'users', 'partners', 'support', 'delivery-logs', 'ocf', 'settings'];

const adminPathToScreen = pathname => {
  const segment = pathname.replace(/^\//, '').split('/')[0];
  if (!segment || segment === 'admin.html') return 'home';
  return ADMIN_VALID_SCREENS.includes(segment) ? segment : 'home';
};

const ADMIN_NAV = [
  { id:'home', label:'Overview', Icon: Home },
  { id:'users', label:'Users', Icon: Users, summaryKey:'users' },
  { id:'partners', label:'Partner Users', Icon: Truck, summaryKey:'partners' },
  { id:'support', label:'Support Inbox', Icon: ShieldCheck, summaryKey:'unansweredTickets' },
  { id:'delivery-logs', label:'Delivery Logs', Icon: Truck },
  { id:'ocf', label:'OCF Review', Icon: SlidersHorizontal },
  { id:'settings', label:'Settings', Icon: Settings },
];

const ADMIN_SCREEN_META = {
  home: { title:'Overview', eyebrow:'Command center' },
  users: { title:'Users', eyebrow:'Accounts' },
  partners: { title:'Partner Users', eyebrow:'Fulfillment network' },
  support: { title:'Support Inbox', eyebrow:'Customer operations' },
  'delivery-logs': { title:'Delivery Logs', eyebrow:'Fulfillment audit' },
  ocf: { title:'OCF Review', eyebrow:'Normalization' },
  settings: { title:'Admin Settings', eyebrow:'Security' },
};

const useAdminVersion = () => {
  const [version, setVersion] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      for (const path of ['/version.json', '/api/version']) {
        try {
          const res = await fetch(path, { cache:'no-store' });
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

const useAdminSummary = isAdmin => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!isAdmin) {
      setSummary(null);
      setLoading(false);
      return;
    }
    if (!quiet) setLoading(true);
    const { ok, data } = await api('GET', '/api/admin/sidebar-summary');
    if (ok) setSummary(data || {});
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    let timer = null;
    load();
    if (isAdmin) {
      timer = setInterval(() => load({ quiet:true }), 30000);
      const refresh = () => load({ quiet:true });
      window.addEventListener('focus', refresh);
      window.addEventListener('omnifill:admin-summary-refresh', refresh);
      return () => {
        if (timer) clearInterval(timer);
        window.removeEventListener('focus', refresh);
        window.removeEventListener('omnifill:admin-summary-refresh', refresh);
      };
    }
    return () => {};
  }, [isAdmin, load]);

  return { summary, loading, refresh: load };
};

const AdminAuthScreen = props => <AuthScreen {...props} portal="admin"/>;

const AdminNoAccessScreen = ({ user, onLogout }) => (
  <div style={{ minHeight:'100vh', background:'#F8F9FA', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
    <div style={{ width:'100%', maxWidth:460, background:'#fff', border:'1px solid #E5E7EB', borderRadius:12, padding:28, textAlign:'center', boxShadow:'0 4px 24px rgba(15,23,42,0.06)' }}>
      <div style={{ width:44, height:44, borderRadius:10, background:'#FEF2F2', color:'#DC2626', display:'inline-flex', alignItems:'center', justifyContent:'center', marginBottom:14 }}><Lock size={21} strokeWidth={2}/></div>
      <h1 style={{ margin:'0 0 8px', color:'#111827', fontSize:20, fontWeight:900 }}>Admin access required</h1>
      <p style={{ margin:'0 0 20px', color:'#6B7280', fontSize:13, lineHeight:1.55 }}>
        {user?.email || 'This account'} is signed in, but it is not listed as an Omnifill admin.
      </p>
      <div style={{ display:'flex', justifyContent:'center', gap:10, flexWrap:'wrap' }}>
        <a href="https://dashboard.omnifill.net" style={{ background:'#F3F4F6', color:'#374151', borderRadius:8, padding:'10px 12px', fontSize:13, fontWeight:900, textDecoration:'none' }}>Open dashboard</a>
        <button onClick={onLogout} style={{ background:'#006FDD', color:'#fff', border:'none', borderRadius:8, padding:'10px 12px', fontSize:13, fontWeight:900, cursor:'pointer' }}>Sign out</button>
      </div>
    </div>
  </div>
);

const AdminHomeScreen = ({ summary, loading, onNavigate, onRefresh }) => {
  const metrics = [
    { label:'Users', value:summary?.users, screen:'users', Icon:Users, detail:'Billing and account access' },
    { label:'Partner users', value:summary?.partners, screen:'partners', Icon:Truck, detail:'Warehouse portal workspaces' },
    { label:'Support waiting', value:summary?.unansweredTickets, screen:'support', Icon:ShieldCheck, detail:'Customer questions to review' },
  ];
  const workflows = [
    { title:'Audit fulfillment delivery', description:'Review API, SFTP, and CSV events without exposing secrets.', screen:'delivery-logs', Icon:Truck },
    { title:'Review normalization rules', description:'Approve OCF aliases and keep raw commerce data moving cleanly into exports.', screen:'ocf', Icon:SlidersHorizontal },
    { title:'Manage admin security', description:'Use account-level 2FA settings for the admin identity signed into this portal.', screen:'settings', Icon:Lock },
  ];
  const supportWaiting = Number(summary?.unansweredTickets || 0);

  return (
    <div className="dash-page-scroll workspace-page admin-page">
      <section className="admin-home-hero">
        <div className="admin-home-hero-copy">
          <div className="admin-eyebrow">Omnifill operations</div>
          <h1>Admin command center</h1>
          <p>
            Monitor accounts, partner access, customer support, fulfillment delivery logs, and the normalization queue from one operational workspace.
          </p>
          <div className="admin-home-actions">
            <button onClick={() => onNavigate('support')} className="admin-primary-action">
              <ShieldCheck size={15} strokeWidth={2}/>{supportWaiting > 0 ? `Open ${supportWaiting} waiting` : 'Open support'}
            </button>
            <button onClick={() => onRefresh()} disabled={loading} className="admin-secondary-action">
              <RefreshCw size={15} strokeWidth={2} className={loading ? 'admin-spin-icon' : ''}/>{loading ? 'Refreshing' : 'Refresh data'}
            </button>
          </div>
        </div>
        <figure className="admin-home-hero-image" aria-hidden="true">
          <picture>
            <source type="image/webp" srcSet="/assets/stock/warehouse_2-1800.webp"/>
            <img src="/assets/stock/warehouse_2.jpg" alt="" width="1800" height="1204" decoding="async"/>
          </picture>
        </figure>
      </section>

      <div className="admin-metric-grid">
        {metrics.map(card => {
          const Icon = card.Icon;
          return (
            <button key={card.label} onClick={() => onNavigate(card.screen)} className="admin-metric-card">
              <span className="admin-metric-icon"><Icon size={19} strokeWidth={2}/></span>
              <span className="admin-metric-body">
                <span className="admin-metric-label">{card.label}</span>
                <span className="admin-metric-value">{loading ? <SkeletonPill width={46} height={25}/> : (card.value ?? 0)}</span>
                <span className="admin-metric-detail">{card.detail}</span>
              </span>
              <ArrowRight className="admin-metric-arrow" size={16} strokeWidth={2}/>
            </button>
          );
        })}
      </div>

      <div className="admin-overview-grid">
        <section className="dash-panel workspace-panel-flat admin-workflow-panel">
          <div className="dash-panel-header admin-panel-header">
            <div>
              <h2>Primary workflows</h2>
              <p>Fast paths for the admin tasks that affect fulfillment handoff.</p>
            </div>
          </div>
          <div className="admin-workflow-list">
            {workflows.map(item => {
              const Icon = item.Icon;
              return (
                <button key={item.title} onClick={() => onNavigate(item.screen)} className="admin-workflow-row">
                  <span className="admin-workflow-icon"><Icon size={18} strokeWidth={2}/></span>
                  <span className="admin-workflow-copy">
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </span>
                  <ArrowRight size={16} strokeWidth={2}/>
                </button>
              );
            })}
          </div>
        </section>

        <section className="dash-panel workspace-panel-flat admin-focus-panel">
          <div className="admin-focus-image" aria-hidden="true">
            <img src="/assets/stock/truck_2-1800.webp" alt="" width="1800" height="1013" decoding="async"/>
          </div>
          <div className="admin-focus-copy">
            <div className="admin-eyebrow">Operational focus</div>
            <h2>Keep warehouse handoffs clean</h2>
            <p>
              Use delivery logs and OCF review together: one shows what reached partners, the other improves the records that get sent next time.
            </p>
            <button onClick={() => onNavigate('delivery-logs')} className="admin-text-action">
              View delivery logs <ArrowRight size={14} strokeWidth={2}/>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

const AdminSidebar = ({ active, onNavigate, user, onLogout, summary, summaryLoading }) => {
  const version = useAdminVersion();

  const summaryCount = item => {
    if (!item.summaryKey || !summary) return null;
    const count = Number(summary[item.summaryKey]);
    return Number.isFinite(count) ? count : null;
  };

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <button onClick={() => onNavigate('home')} className="admin-brand-button">
          <Logo size={18}/>
        </button>
        <div className="admin-sidebar-label">Admin portal</div>
      </div>
      <nav className="admin-sidebar-nav" aria-label="Admin navigation">
        <div className="admin-sidebar-section">
          <ShieldCheck size={11} strokeWidth={2}/>
          <span>Operations</span>
        </div>
        {ADMIN_NAV.map(item => {
          const activeItem = active === item.id;
          const count = summaryCount(item);
          return (
            <button key={item.id} onClick={() => onNavigate(item.id)} className={`admin-nav-button${activeItem ? ' is-active' : ''}`}>
              <span className="admin-nav-icon"><item.Icon size={16} strokeWidth={1.8}/></span>
              <span className="admin-nav-label">{item.label}</span>
              {item.summaryKey && summaryLoading && count === null && <SkeletonPill width={22} height={16} style={{ flexShrink:0, opacity:0.34 }}/>}
              {count !== null && <span className="admin-nav-count">{count}</span>}
            </button>
          );
        })}
      </nav>
      <div className="admin-sidebar-footer">
        <a href="https://dashboard.omnifill.net" className="admin-sidebar-link">
          <ExternalLink size={13} strokeWidth={1.8}/> Merchant dashboard
        </a>
        <div className="admin-sidebar-user">
          <span className="admin-sidebar-user-icon">
            <UserCircle size={16} strokeWidth={1.8}/>
          </span>
          <span className="admin-sidebar-user-copy">
            <span>Signed in as</span>
            <strong title={user?.email || undefined}>{user?.email || 'Admin'}</strong>
          </span>
        </div>
        <button onClick={onLogout} className="admin-sidebar-link admin-sidebar-button">
          <LogOut size={13} strokeWidth={1.8}/> Sign out
        </button>
        <div className="admin-sidebar-version">
          {version ? `Omnifill v${version}` : 'Omnifill'}
        </div>
      </div>
    </aside>
  );
};

const AdminSettingsScreen = ({ user, onUserChange }) => (
  <div className="dash-page-scroll workspace-page">
    <div className="dash-panel workspace-panel-flat" style={{ marginBottom:14 }}>
      <div className="dash-panel-header">
        <h1 className="dash-page-title">Admin Settings</h1>
        <p className="dash-page-subtitle" style={{ maxWidth:760 }}>Security settings are account-level and apply to every Omnifill portal this account can access.</p>
      </div>
    </div>
    <TwoFactorSettingsPanel user={user} onUserChange={onUserChange}/>
  </div>
);

const AdminDashboard = ({ user, onLogout, onUserChange }) => {
  const [screen, setScreen] = useState(() => adminPathToScreen(window.location.pathname));
  const { summary, loading:summaryLoading, refresh } = useAdminSummary(!!user?.isAdmin);

  useEffect(() => {
    const onPopState = () => setScreen(adminPathToScreen(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const current = adminPathToScreen(window.location.pathname);
    if (current !== screen) {
      history.pushState({}, '', screen === 'home' ? '/' : `/${screen}`);
    }
  }, [screen]);

  const meta = ADMIN_SCREEN_META[screen] || ADMIN_SCREEN_META.home;
  const screenMap = {
    home: <AdminHomeScreen summary={summary} loading={summaryLoading} onNavigate={setScreen} onRefresh={refresh}/>,
    users: <AdminUsersScreen/>,
    partners: <AdminPartnersScreen/>,
    support: <SupportScreen user={user} screen={screen} orders={[]} products={[]} adminMode={true}/>,
    'delivery-logs': <AdminDeliveryLogsScreen/>,
    ocf: <AdminOcfScreen/>,
    settings: <AdminSettingsScreen user={user} onUserChange={onUserChange}/>,
  };

  return (
    <div className="admin-shell">
      <AdminSidebar active={screen} onNavigate={setScreen} user={user} onLogout={onLogout} summary={summary} summaryLoading={summaryLoading}/>
      <div className="admin-main">
        <header className="admin-topbar">
          <a href="https://omnifill.net" className="admin-topbar-home">
            <ChevronLeft size={13} strokeWidth={2}/> Homepage
          </a>
          <div className="admin-topbar-context">
            <span>{meta.eyebrow}</span>
            <strong>{meta.title}</strong>
          </div>
          <div className="admin-topbar-user">
            <span>Admin Portal</span>
            <strong title={user.email}>{user.email}</strong>
          </div>
        </header>
        <div data-dashboard-content="true" style={{ flex:1, overflow:screen === 'support' ? 'hidden' : 'auto' }}>
          {screenMap[screen] || screenMap.home}
        </div>
      </div>
    </div>
  );
};

const AdminFullScreenLoader = () => (
  <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #F8F9FA 52%, #EEF6FF 100%)', color:'#1A1A2E' }}>
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:18 }}>
      <img src="/assets/logo-loader.webp" alt="" decoding="async" style={{ width:122, height:122, objectFit:'contain' }}/>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:10 }}>
        <div style={{ fontSize:24, fontWeight:800, lineHeight:1, userSelect:'none' }}>
          <span style={{ color:'#73D04B' }}>Omni</span><span style={{ color:'#006FDD' }}>fill</span>
        </div>
        <div style={{ color:'#6B7280', fontSize:13, fontWeight:800 }}>Loading admin portal</div>
      </div>
    </div>
  </div>
);

const AdminApp = () => {
  const { user, loading, login, verifyEmail, verifyMfa, transferAuth, resendVerification, forgotPassword, resetPassword, logout, refreshAuth } = useAuth();

  if (loading) return <AdminFullScreenLoader/>;
  if (!user) return <AdminAuthScreen onLogin={login} onVerifyEmail={verifyEmail} onVerifyMfa={verifyMfa} onTransferAuth={transferAuth} onResendVerification={resendVerification} onForgotPassword={forgotPassword} onResetPassword={resetPassword}/>;
  if (!user.isAdmin) return <AdminNoAccessScreen user={user} onLogout={logout}/>;

  return <AdminDashboard user={user} onLogout={logout} onUserChange={refreshAuth}/>;
};

ReactDOM.createRoot(document.getElementById('root')).render(<AdminApp/>);
