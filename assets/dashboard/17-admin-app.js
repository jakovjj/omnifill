// ─── ADMIN APP ─────────────────────────────────────────────────
const ADMIN_NAV = [
  [
    { id:'home', label:'Home', Icon:Home },
    { id:'support', label:'Messages', Icon:MessageSquare },
    { id:'users', label:'Sellers', Icon:Users },
    { id:'partners', label:'Warehouses', Icon:Warehouse },
  ],
  [
    { id:'delivery-logs', label:'Deliveries', Icon:Truck },
    { id:'ocf', label:'Import words', Icon:BookOpen },
  ],
];
const ADMIN_NAV_FOOT = [{ id:'settings', label:'Settings', Icon:Settings }];
const ADMIN_SCREENS = [...ADMIN_NAV.flat(), ...ADMIN_NAV_FOOT];
const adminScreenFromPath = () => {
  const id = window.location.pathname.split('/')[1];
  return ADMIN_SCREENS.some(screen => screen.id === id) ? id : 'home';
};

const AdminHomeScreen = ({ waiting, onNavigate }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [openUser, setOpenUser] = useState(null);
  const [openLog, setOpenLog] = useState(null);
  const load = async () => {
    const [users, partners, logs, words] = await Promise.all(['users', 'partners', 'fulfillment-logs?limit=300', 'ocf'].map(path => api('GET', `/api/admin/${path}`)));
    if (![users, partners, logs, words].every(result => result.ok)) { setError(true); return; }
    setError(false);
    setData({ users:users.data.users, partners:partners.data, logs:logs.data.logs, words:words.data.summary.needsReview });
  };
  useEffect(() => { load().catch(() => setError(true)); }, []);
  if (!data) return <OfPage><OfHead title="Home"/><p className={error ? 'of-bad' : 'of-muted'} style={{ paddingTop:18 }}>{error ? 'Not everything could be loaded. Reload the page.' : 'Loading'}</p></OfPage>;

  const recent = (value, days) => new Date(`${String(value || '').replace(' ', 'T')}Z`).getTime() > Date.now() - days * 86400000;
  const failed = data.logs.filter(log => log.status === 'error' && recent(log.createdAt, 7));
  const overdue = data.users.filter(user => adminPlanOf(user) === 'past_due');
  const orders = data.users.reduce((sum, user) => sum + user.orderCount, 0);
  const paying = data.users.filter(user => ['pro_monthly', 'pro_yearly', 'referred', 'custom'].includes(adminPlanOf(user))).length;
  const joined = data.users.filter(user => recent(user.createdAt, 30)).length;
  const todo = [
    waiting > 0 && { id:'support', Icon:MessageSquare, title:`${ofPlural(waiting, 'message')} to answer`, label:'Answer' },
    failed.length > 0 && { id:'delivery-logs', Icon:Truck, title:`${ofPlural(failed.length, 'failed delivery', 'failed deliveries')} this week`, label:'See them' },
    overdue.length > 0 && { id:'users', Icon:CreditCard, title:`${ofPlural(overdue.length, 'account')} with an overdue payment`, label:'See them' },
    data.words > 0 && { id:'ocf', Icon:BookOpen, title:`${ofPlural(data.words, 'new word')} in imported files`, label:'Explain' },
  ].filter(Boolean);
  return (
    <OfPage>
      <OfHead title={todo.length ? `${ofPlural(todo.length, 'thing')} to look at` : 'All quiet'}/>
      <OfStats items={[
        { label:'Sellers', value:data.users.length, note:joined ? `${joined} new in 30 days` : 'none new in 30 days', onClick:() => onNavigate('users') },
        { label:'On Business', value:paying, note:'paying or given', onClick:() => onNavigate('users') },
        { label:'Warehouses', value:data.partners.summary.total, note:ofPlural(data.partners.partners.reduce((sum, partner) => sum + partner.activeClients, 0), 'connected client'), onClick:() => onNavigate('partners') },
        { label:'Orders', value:orders, note:'in all accounts' },
      ]}/>
      {todo.length > 0 && (
        <section className="of-section">
          <h2>To look at</h2>
          {todo.map(item => <OfRow key={item.id} Icon={item.Icon} title={item.title} onClick={() => onNavigate(item.id)}><span className="of-link">{item.label}</span><ChevronRight size={18} strokeWidth={1.8}/></OfRow>)}
        </section>
      )}
      <section className="of-section">
        <div className="of-section-head"><h2>Newest sellers</h2><OfLink onClick={() => onNavigate('users')}>All sellers</OfLink></div>
        <AdminUserTable users={data.users.slice(0, 5)} onOpen={setOpenUser}/>
      </section>
      {data.logs.length > 0 && (
        <section className="of-section">
          <div className="of-section-head"><h2>Latest deliveries</h2><OfLink onClick={() => onNavigate('delivery-logs')}>All deliveries</OfLink></div>
          <DeliveryTable logs={data.logs.slice(0, 5)} onOpen={setOpenLog}/>
        </section>
      )}
      {openUser && <AdminUserPopup user={openUser} onClose={() => setOpenUser(null)} onSaved={() => { setOpenUser(null); load(); }}/>}
      {openLog && <DeliveryPopup log={openLog} onClose={() => setOpenLog(null)}/>}
    </OfPage>
  );
};

const AdminSettingsScreen = ({ user, onUserChange }) => (
  <OfPage>
    <OfHead title="Settings"/>
    <section className="of-section">
      <h2>Your sign-in</h2>
      <OfRow title="Email" detail={user.email}/>
      <OfRow title="Password" detail={user.passwordConfigured ? 'You can sign in with your email and password.' : 'You sign in with Google.'}/>
      <TwoFactorSettingsPanel user={user} onUserChange={onUserChange}/>
    </section>
  </OfPage>
);

const AdminDashboard = ({ user, onLogout, onUserChange }) => {
  const [screen, setScreen] = useState(adminScreenFromPath);
  const [summary, setSummary] = useState({});
  const [mobileOpen, setMobileOpen] = useState(false);
  const contentRef = useRef(null);

  useEffect(() => {
    const load = () => { if (!document.hidden) api('GET', '/api/admin/sidebar-summary').then(({ ok, data }) => { if (ok) setSummary(data); }).catch(() => {}); };
    const onPop = () => setScreen(adminScreenFromPath());
    load();
    const timer = window.setInterval(load, 60000);
    window.addEventListener('omnifill:admin-summary-refresh', load);
    window.addEventListener('popstate', onPop);
    return () => { window.clearInterval(timer); window.removeEventListener('omnifill:admin-summary-refresh', load); window.removeEventListener('popstate', onPop); };
  }, []);

  const navigate = id => {
    if (id !== screen) window.history.pushState({}, '', id === 'home' ? '/' : `/${id}`);
    setScreen(id);
    setMobileOpen(false);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };
  const waiting = Number(summary.unansweredTickets || 0);
  const content = {
    home:() => <AdminHomeScreen waiting={waiting} onNavigate={navigate}/>,
    support:() => <SupportScreen user={user} screen={screen} adminMode/>,
    users:() => <AdminUsersScreen/>,
    partners:() => <AdminPartnersScreen/>,
    'delivery-logs':() => <AdminDeliveryLogsScreen/>,
    ocf:() => <AdminOcfScreen/>,
    settings:() => <AdminSettingsScreen user={user} onUserChange={onUserChange}/>,
  }[screen];
  return (
    <OfFrame
      side="admin" title={ADMIN_SCREENS.find(item => item.id === screen).label} contentRef={contentRef} mobileOpen={mobileOpen} onMobile={setMobileOpen}
      top={<button type="button" onClick={() => navigate('support')}>{waiting ? `${ofPlural(waiting, 'message')} to answer` : 'No messages waiting'}</button>}
      sidebar={(
        <OfSidebar brand={<OfBrand src="/assets/logo.webp" colors={['#73D04B', '#3B9BFF']} label="Admin"/>} nav={ADMIN_NAV} foot={ADMIN_NAV_FOOT} screen={screen} onNavigate={navigate}
          user={user} onLogout={onLogout} mobileOpen={mobileOpen} counts={{ support:[waiting, ofPlural(waiting, 'message to answer', 'messages to answer')] }}
          links={<a className="of-side-small" href="https://dashboard.omnifill.net">Open the seller dashboard</a>}/>
      )}
    >{content()}</OfFrame>
  );
};

const AdminLoading = () => (
  <div style={{ minHeight:'100vh', display:'grid', placeItems:'center', background:'#fff' }} role="status" aria-label="Loading">
    <img src="/assets/logo-loader.webp" alt="" style={{ width:96, height:96, objectFit:'contain' }}/>
  </div>
);

const AdminApp = () => {
  const auth = useAuth();
  const { user } = auth;
  if (auth.loading) return <AdminLoading/>;
  if (!user) return <AuthScreen portal="admin" onLogin={auth.login} onVerifyEmail={auth.verifyEmail} onVerifyMfa={auth.verifyMfa} onTransferAuth={auth.transferAuth} onResendVerification={auth.resendVerification} onForgotPassword={auth.forgotPassword} onResetPassword={auth.resetPassword}/>;
  if (!user.isAdmin) {
    return (
      <OfPage>
        <div className="of-stack is-narrow">
          <h1>This page is for Omnifill admins</h1>
          <p>{user.email} is not one of them.</p>
          <div className="of-inline is-wide"><a className="of-btn is-wide" href="https://dashboard.omnifill.net">Open the seller dashboard<ArrowRight size={18}/></a><OfLink Icon={LogOut} onClick={auth.logout}>Sign out</OfLink></div>
        </div>
      </OfPage>
    );
  }
  return <AdminDashboard user={user} onLogout={auth.logout} onUserChange={auth.refreshAuth}/>;
};

ReactDOM.createRoot(document.getElementById('root')).render(<AdminApp/>);
