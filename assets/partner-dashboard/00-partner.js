// ─── WAREHOUSE DASHBOARD ───────────────────────────────────────
// The side a warehouse signs in to. It shows only what its clients sent to it: no other
// orders, no prices, no payment accounts. Shared parts come from assets/dashboard.
const { Building2 = () => null, Undo2 = () => null } = LucideIcons;

const usePartnerAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const { ok, data } = await api('GET', '/api/auth/me');
    if (ok) {
      setUser(data);
      return data;
    }
    setUser(null);
    return null;
  }, []);

  useEffect(() => {
    refreshAuth().finally(() => setLoading(false));
  }, [refreshAuth]);

  const login = async (identifier, password) => {
    const { ok, data } = await api('POST', '/api/auth/login', { identifier, password });
    if (ok && data?.mfaRequired) return { mfaRequired:true, mfaToken:data.mfaToken, email:data.email };
    if (ok) {
      await refreshAuth();
      return { success:true };
    }
    return { error:data?.error || 'Login failed', code:data?.code, email:data?.email };
  };

  const signup = async (email, password) => {
    const { ok, data } = await api('POST', '/api/auth/signup', { email, password });
    if (ok && data?.pendingVerification) return { pendingVerification:true, email:data.email };
    if (ok) {
      await refreshAuth();
      return { success:true };
    }
    return { error:data?.error || 'Signup failed' };
  };

  const verifyEmail = async (email, code) => {
    const { ok, data } = await api('POST', '/api/auth/verify-email', { email, code });
    if (ok) {
      await refreshAuth();
      return { success:true };
    }
    return { error:data?.error || 'Verification failed' };
  };

  const resendVerification = async email => {
    const { ok, data } = await api('POST', '/api/auth/resend-verification', { email });
    return ok ? { success:true } : { error:data?.error || 'Could not resend code' };
  };

  const forgotPassword = async email => {
    const { ok, data } = await api('POST', '/api/auth/forgot-password', { email });
    return ok ? { success:true } : { error:data?.error || 'Could not send reset code' };
  };

  const resetPassword = async (email, code, password) => {
    const { ok, data } = await api('POST', '/api/auth/reset-password', { email, code, password });
    if (ok && data?.mfaRequired) return { mfaRequired:true, mfaToken:data.mfaToken, email:data.email };
    if (ok) {
      await refreshAuth();
      return { success:true };
    }
    return { error:data?.error || 'Could not reset password' };
  };

  const logout = async () => {
    await api('POST', '/api/auth/logout');
    setUser(null);
  };

  const verifyMfa = async ({ mfaToken, code, recoveryCode }) => {
    const { ok, data } = await api('POST', '/api/auth/2fa/verify', { mfaToken, code, recoveryCode });
    if (ok) {
      await refreshAuth();
      return { success:true };
    }
    return { error:data?.error || 'Could not verify 2FA code' };
  };

  const transferAuth = async token => {
    const { ok, data } = await api('POST', '/api/auth/transfer', { token });
    if (ok) {
      await refreshAuth();
      return { success:true };
    }
    return { error:data?.error || 'Google sign-in failed. Please try again.' };
  };

  return { user, loading, login, signup, verifyEmail, resendVerification, forgotPassword, resetPassword, verifyMfa, transferAuth, logout, refreshAuth };
};

// The screen itself is shared by all three portals: see assets/dashboard/00a-auth-screen.js.
const PartnerAuthScreen = ({ auth }) => {
  const [switchAccount] = useState(() => consumePendingAccountSwitch());
  const SharedAuthScreen = window.OmnifillAuthScreen;
  return (
    <SharedAuthScreen
      portal="partner"
      initialEmail={switchAccount?.email || ''}
      onSignup={auth.signup}
      onLogin={auth.login}
      onVerifyEmail={auth.verifyEmail}
      onVerifyMfa={auth.verifyMfa}
      onTransferAuth={auth.transferAuth}
      onResendVerification={auth.resendVerification}
      onForgotPassword={auth.forgotPassword}
      onResetPassword={auth.resetPassword}
    />
  );
};

const WH_NAV = [
  [
    { id:'home', label:'Home', Icon:Home },
    { id:'batches', label:'Batches', Icon:Inbox },
    { id:'orders', label:'Orders', Icon:Package },
    { id:'clients', label:'Clients', Icon:Users },
  ],
  [{ id:'format', label:'Import format', Icon:FileSpreadsheet }],
];
const WH_NAV_FOOT = [
  { id:'help', label:'Help', Icon:LifeBuoy },
  { id:'settings', label:'Settings', Icon:Settings },
];
const WH_SCREENS = [...WH_NAV.flat(), ...WH_NAV_FOOT];
const WH_DOCS_URL = 'https://omnifill.net/docs#partner-portal';

const whScreenFromPath = () => {
  const id = window.location.pathname.split('/')[1] || 'home';
  return WH_SCREENS.some(screen => screen.id === id) ? id : 'home';
};

const whOrderKey = order => `${order.clientUserId}:${order.id}`;
const whDay = value => ofDate(String(value || '').slice(0, 10));
const whItems = order => {
  const [first] = order.items;
  if (!first) return 'No items';
  const text = `${Number(first.quantity) || 1} × ${first.sku || first.name}`;
  return order.items.length > 1 ? `${text} and ${order.items.length - 1} more` : text;
};
const WH_STATES = {
  to_ship:['is-sent', 'To ship'], shipped:['is-ready', 'Shipped'],
  problem:['is-review', 'With the client'], cancelled:['is-ignored', 'Cancelled'],
};
const WhStatus = ({ order }) => {
  const [tone, word] = order.fixed ? ['is-sent', 'Fixed, to ship'] : WH_STATES[order.shipState];
  return <span className={`of-status ${tone}`}>{word}</span>;
};

const WhLogo = ({ size = 21 }) => (
  <span style={{ display:'flex', alignItems:'center', gap:8 }}>
    <img src="/assets/partner-logo.webp" alt="" style={{ width:size + 8, height:size + 8, objectFit:'contain' }}/>
    <span style={{ fontSize:size, fontWeight:800, letterSpacing:'-0.5px', lineHeight:1 }}><span style={{ color:'#3B9BFF' }}>Omni</span><span style={{ color:'#8AD0FF' }}>fill</span></span>
  </span>
);

// ── Menu ──
const WhSidebar = ({ screen, onNavigate, user, onLogout, clients, client, onClient, newBatches, mobileOpen }) => {
  const newVersion = useNewVersion();
  const [accountOpen, setAccountOpen] = useState(false);
  const [remembered, setRemembered] = useState(() => readRememberedAccounts());
  useEffect(() => { setRemembered(rememberAccount(user)); }, [user?.email]);

  const navButton = ({ id, label, Icon }) => (
    <button key={id} type="button" className={`of-nav${screen === id ? ' is-active' : ''}`} aria-current={screen === id ? 'page' : undefined} onClick={() => onNavigate(id)}>
      <Icon size={18} strokeWidth={1.8}/>
      <span>{label}</span>
      {id === 'batches' && newBatches > 0 && <em title={ofPlural(newBatches, 'new batch', 'new batches')}>{newBatches}</em>}
    </button>
  );
  const switchAccount = async account => {
    if (account) setPendingAccountSwitch(account); else clearPendingAccountSwitch();
    await onLogout();
  };

  return (
    <aside className={`of-side${mobileOpen ? ' is-open' : ''}`} aria-label="Main navigation">
      <div className="of-side-top"><button type="button" onClick={() => onNavigate('home')} aria-label="Omnifill, go to Home"><WhLogo/></button></div>
      {clients.length > 1 && (
        <select className="of-side-select" aria-label="Client" value={client} onChange={event => onClient(event.target.value)}>
          <option value="">All clients</option>
          {clients.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      )}
      {WH_NAV.map((group, index) => <React.Fragment key={index}>{index > 0 && <hr/>}{group.map(navButton)}</React.Fragment>)}
      <div className="of-side-foot">
        {newVersion && <button type="button" className="of-side-small is-new" onClick={() => window.location.reload()}>New version ready. Refresh</button>}
        {WH_NAV_FOOT.map(navButton)}
        <button type="button" className="of-side-small of-account" aria-expanded={accountOpen} onClick={() => setAccountOpen(open => !open)}>
          <span title={user.email}>{user.email}</span>
          {accountOpen ? <ChevronDown size={15} strokeWidth={1.9}/> : <ChevronUp size={15} strokeWidth={1.9}/>}
        </button>
        {accountOpen && (
          <div className="of-account-menu">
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

// ── Batches ──
const WhBatch = ({ batch, orders, work, onOpenOrder }) => {
  const [open, setOpen] = useState(false);
  const toShip = orders.filter(order => order.batchId === batch.id && order.shipState === 'to_ship');
  const own = batch.orderIds.map(id => orders.find(order => order.id === id && order.clientUserId === batch.clientUserId)).filter(Boolean);
  return (
    <div className="of-setup">
      <div className="of-row">
        <Inbox size={20} strokeWidth={1.8}/>
        <div className="of-row-text">
          <button type="button" className="of-name" aria-expanded={open} onClick={() => setOpen(!open)}>{batch.client}, {ofPlural(batch.orderCount, 'order')}</button>
          <p>
            Batch {batch.id}, sent {exportTime(batch.createdAt)}
            {batch.shippedCount > 0 && <>, <span className="of-ok">{batch.shippedCount === batch.orderCount ? 'all shipped' : `${batch.shippedCount} shipped`}</span></>}
            {batch.problemCount > 0 && <>, <span className="of-warn">{batch.problemCount} with the client</span></>}
          </p>
        </div>
        {batch.downloadedAt ? (
          <>
            {toShip.length > 0 && <OfConfirm label="Mark all shipped" question={`Mark ${ofPlural(toShip.length, 'order')} as shipped?`} yes="Mark shipped" disabled={work.busy} onConfirm={() => work.ship(toShip)}/>}
            <OfLink Icon={Download} disabled={work.busy} onClick={() => work.download(batch)}>Download again</OfLink>
          </>
        ) : <OfButton primary Icon={Download} disabled={work.busy} onClick={() => work.download(batch)}>Download</OfButton>}
        <button type="button" className="of-icon" aria-label={open ? 'Hide orders' : 'Show orders'} aria-expanded={open} onClick={() => setOpen(!open)}><ChevronRight size={18} strokeWidth={1.8} className="of-turn"/></button>
      </div>
      {open && (
        <div className="of-setup-body">
          <div className="of-scroll">
            <table className="of-table is-file">
              <thead><tr><th>Order</th><th>Name</th><th>Address</th><th>Items</th><th>Status</th></tr></thead>
              <tbody>{own.map(order => (
                <tr key={order.id}>
                  <td><button type="button" className="of-name" onClick={() => onOpenOrder(order)}>{order.id}</button></td>
                  <td>{ofOrderName(order)}</td>
                  <td>{[order.address_line1, order.address_line2, [order.postal_code, order.city].filter(Boolean).join(' '), order.country].filter(Boolean).join(', ')}</td>
                  <td>{whItems(order)}</td>
                  <td><WhStatus order={order}/></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

const WhNotice = ({ work }) => (work.error || work.notice
  ? <p className={work.error ? 'of-bad' : 'of-ok'} role="status" style={{ padding:'16px 0 4px' }}>{work.error || work.notice}{work.undo && !work.error && <> <OfLink disabled={work.busy} onClick={work.undo}>Undo</OfLink></>}</p>
  : null);

// ── Tracking file ──
const whParseCsv = text => {
  const head = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] || '';
  const mark = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = [[]];
  let cell = '';
  let quoted = false;
  const body = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (quoted) {
      if (char === '"' && body[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = false; else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === mark || char === '\n') {
      rows[rows.length - 1].push(cell.trim());
      cell = '';
      if (char === '\n') rows.push([]);
    } else if (char !== '\r') cell += char;
  }
  rows[rows.length - 1].push(cell.trim());
  const [columns, ...lines] = rows.filter(row => row.some(Boolean));
  return { columns:columns || [], lines };
};

const WhTrackingFile = ({ orders, work, onClose }) => {
  const [file, setFile] = useState(null);
  const [pick, setPick] = useState({ order:-1, tracking:-1, carrier:-1 });
  const [error, setError] = useState('');
  const read = async chosen => {
    if (!chosen) return;
    setError('');
    if (chosen.size > 5 * 1024 * 1024) { setError('This file is larger than 5 MB.'); return; }
    const table = whParseCsv(await chosen.text());
    if (table.columns.length < 2 || !table.lines.length) { setError('No rows found. Use a CSV file with a header line.'); return; }
    const known = new Set(orders.flatMap(order => [order.id, order.sourceId]).filter(Boolean).map(value => String(value).toLowerCase()));
    const hits = table.columns.map((_, column) => table.lines.filter(line => known.has(String(line[column] || '').toLowerCase())).length);
    const best = hits.indexOf(Math.max(...hits));
    const named = pattern => table.columns.findIndex(column => pattern.test(column));
    setFile({ name:chosen.name, ...table });
    setPick({ order:hits[best] ? best : named(/order|reference|^id$/i), tracking:named(/track|waybill|awb|consignment|parcel.?(id|no|number)/i), carrier:named(/carrier|courier/i) });
  };

  const byNumber = useMemo(() => {
    const map = new Map();
    orders.forEach(order => new Set([order.id, order.sourceId].filter(Boolean).map(value => String(value).toLowerCase())).forEach(value => map.set(value, [...(map.get(value) || []), order])));
    return map;
  }, [orders]);
  const found = new Map();
  let unknown = 0;
  let blocked = 0;
  if (file && pick.order >= 0) {
    file.lines.forEach(line => {
      const matches = byNumber.get(String(line[pick.order] || '').toLowerCase()) || [];
      if (matches.length !== 1) { unknown += 1; return; }
      const [order] = matches;
      if (!['to_ship', 'shipped'].includes(order.shipState)) { blocked += 1; return; }
      found.set(whOrderKey(order), {
        clientUserId:order.clientUserId, id:order.id,
        tracking:pick.tracking >= 0 ? line[pick.tracking] || '' : '', carrier:pick.carrier >= 0 ? line[pick.carrier] || '' : '',
      });
    });
  }
  const column = (key, label, none) => (
    <OfField label={label}>
      <select className="of-field" value={pick[key]} onChange={event => setPick(current => ({ ...current, [key]:Number(event.target.value) }))}>
        <option value={-1}>{none}</option>
        {file.columns.map((name, index) => <option key={index} value={index}>{name || `Column ${index + 1}`}</option>)}
      </select>
    </OfField>
  );

  return (
    <OfPanel title="Upload tracking file" onClose={onClose}>
      <p className="of-muted">A CSV from your warehouse system with the order number and the tracking number. Your clients see the numbers on their orders.</p>
      <div><label className="of-btn of-file"><Upload size={16} strokeWidth={1.8}/>{file ? 'Choose another file' : 'Choose file'}<input type="file" accept=".csv,.txt,text/csv" onChange={event => { read(event.target.files?.[0]); event.target.value = ''; }}/></label>{file && <span className="of-muted of-beside">{file.name}</span>}</div>
      {error && <p className="of-bad">{error}</p>}
      {file && (
        <>
          <div className="of-fields">
            {column('order', 'Order number', 'Choose a column')}
            {column('tracking', 'Tracking number', 'Not in this file')}
            {column('carrier', 'Carrier', 'Not in this file')}
          </div>
          {pick.order >= 0 && (
            <p>
              <span className={found.size ? 'of-ok' : 'of-warn'}>{ofPlural(found.size, 'order')} found.</span>
              {unknown > 0 && <> {ofPlural(unknown, 'line')} match{unknown === 1 ? 'es' : ''} no order of yours.</>}
              {blocked > 0 && <> {ofPlural(blocked, 'order')} {blocked === 1 ? 'is' : 'are'} cancelled or with the client, so {blocked === 1 ? 'it stays' : 'they stay'} as {blocked === 1 ? 'it is' : 'they are'}.</>}
            </p>
          )}
          <div><OfButton primary Icon={Truck} disabled={!found.size || work.busy} onClick={async () => { if (await work.ship([...found.values()])) onClose(); }}>Mark {ofPlural(found.size, 'order')} shipped</OfButton></div>
        </>
      )}
    </OfPanel>
  );
};

const WhBatches = ({ batches, orders, work, onOpenOrder }) => {
  const [tracking, setTracking] = useState(false);
  const [count, setCount] = useState(30);
  return (
    <OfPage>
      <OfHead title="Batches" sub="Every file comes in your own import format.">
        {orders.length > 0 && <OfButton Icon={Upload} onClick={() => setTracking(true)}>Upload tracking file</OfButton>}
      </OfHead>
      <WhNotice work={work}/>
      {tracking && <WhTrackingFile orders={orders} work={work} onClose={() => setTracking(false)}/>}
      <section className="of-section">
        {tracking && <h2>All batches</h2>}
        {batches.length === 0 && <p className="of-muted" style={{ padding:'28px 0' }}>No batches yet. They appear here the moment a client sends one.</p>}
        {batches.slice(0, count).map(batch => <WhBatch key={batch.id} batch={batch} orders={orders} work={work} onOpenOrder={onOpenOrder}/>)}
        {batches.length > count && <OfLink onClick={() => setCount(count + 30)}>Show older batches</OfLink>}
      </section>
    </OfPage>
  );
};

// ── Orders ──
const WhOrderDetails = ({ order, work }) => {
  const [panel, setPanel] = useState('');
  const [note, setNote] = useState('');
  const [carrier, setCarrier] = useState(order.carrier);
  const [tracking, setTracking] = useState(order.tracking);
  const shipped = order.shipState === 'shipped';
  const address = [order.address_line1, order.address_line2, [order.postal_code, order.city].filter(Boolean).join(' '), [order.state, countryDisplayName(order.country)].filter(Boolean).join(', ')].filter(Boolean);
  const save = async event => {
    event.preventDefault();
    if (await work.ship([{ clientUserId:order.clientUserId, id:order.id, carrier, tracking }], shipped ? 'Tracking saved.' : '')) setPanel('');
  };
  const report = async event => {
    event.preventDefault();
    if (await work.report(order, note)) setPanel('');
  };
  return (
    <div className="of-details">
      {order.cancelledBecause && order.shipState === 'cancelled' && <div className="of-issue"><AlertTriangle size={18} strokeWidth={1.8}/><div><b>Cancelled.</b> {order.cancelledBecause}</div></div>}
      {order.problem && <div className="of-issue"><AlertTriangle size={18} strokeWidth={1.8}/><div><b>Back with {order.client}.</b> {/[.!?]$/.test(order.problem) ? order.problem : `${order.problem}.`} You will see it under To ship when it is fixed.</div></div>}
      {order.fixed && <p className="of-ok">{order.client} fixed this order. Use the details below, the file you downloaded earlier may have the old ones.</p>}
      <div className="of-columns is-details">
        <div>
          <h3>Items</h3>
          {order.items.map((item, index) => <div key={index} className="of-item"><span className="of-item-name">{item.name}{item.sku && <span className="of-muted of-beside">{item.sku}</span>}</span><b>{item.quantity}</b></div>)}
        </div>
        <div>
          <h3>Ships to</h3>
          <div className="of-strong">{ofOrderName(order)}</div>
          {address.map((line, index) => <div key={index}>{line}</div>)}
          {[order.phone, order.email].filter(Boolean).map(line => <div key={line} className="of-muted of-break">{line}</div>)}
        </div>
      </div>
      <div className="of-history">
        <div><span className="of-muted">{whDay(order.sentAt)}</span>Sent by {order.client} in batch {order.batchId}</div>
        {shipped && <div><span className="of-muted">{whDay(order.shippedAt)}</span><span>Shipped{order.carrier ? ` with ${order.carrier}` : ''}{order.tracking ? <>, tracking <span className="of-break">{order.tracking}</span></> : ''}</span></div>}
        {order.sourceId && <div><span className="of-muted">Client’s number</span><span className="of-break">{order.sourceId}</span></div>}
      </div>
      {panel === 'ship' && (
        <form className="of-stack is-narrow" onSubmit={save}>
          <div className="of-fields">
            <OfField label="Carrier"><input className="of-field" value={carrier} maxLength={60} placeholder="Optional" autoFocus onChange={event => setCarrier(event.target.value)}/></OfField>
            <OfField label="Tracking number"><input className="of-field" value={tracking} maxLength={120} placeholder="Optional" onChange={event => setTracking(event.target.value)}/></OfField>
          </div>
          <div className="of-inline"><OfButton primary type="submit" disabled={work.busy}>{shipped ? 'Save' : 'Mark shipped'}</OfButton><OfLink onClick={() => setPanel('')}>Cancel</OfLink></div>
        </form>
      )}
      {panel === 'problem' && (
        <form className="of-stack is-narrow" onSubmit={report}>
          <OfField label={`What should ${order.client} fix?`}><textarea className="of-field" rows={2} value={note} maxLength={240} autoFocus placeholder="For example: the house number is missing" onChange={event => setNote(event.target.value)}/></OfField>
          <div className="of-inline"><OfButton primary type="submit" disabled={work.busy || !note.trim()}>Send to client</OfButton><OfLink onClick={() => setPanel('')}>Cancel</OfLink></div>
        </form>
      )}
      {!panel && ['to_ship', 'shipped'].includes(order.shipState) && (
        <div className="of-inline is-wide">
          <OfLink Icon={Truck} onClick={() => setPanel('ship')}>{shipped ? 'Change tracking' : 'Mark shipped'}</OfLink>
          {shipped
            ? <OfLink Icon={Undo2} disabled={work.busy} onClick={() => work.unship([order])}>Not shipped after all</OfLink>
            : <OfLink Icon={Flag} onClick={() => setPanel('problem')}>Report a problem</OfLink>}
        </div>
      )}
    </div>
  );
};

const WhOrders = ({ orders, work, target, clearTarget }) => {
  const [tab, setTab] = useState(target?.tab || 'to_ship');
  const [query, setQuery] = useState(target?.query || '');
  const [open, setOpen] = useState(target?.open || '');
  const [picked, setPicked] = useState([]);
  const [count, setCount] = useState(100);
  useEffect(() => { if (target) clearTarget(); }, []);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = orders.filter(order => {
    if (!words.length) return true;
    const text = [order.id, order.sourceId, order.first_name, order.last_name, order.email, order.address_line1, order.city, order.postal_code, order.tracking, order.client, ...order.items.flatMap(item => [item.name, item.sku])].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });
  const inTab = id => (id === 'all' ? found : found.filter(order => order.shipState === id));
  // An open order stays in view when what you did moved it to another tab.
  const rows = orders.filter(order => (inTab(tab).includes(order) || whOrderKey(order) === open));
  const shown = rows.slice(0, count);
  const pickable = tab === 'to_ship';
  const chosen = rows.filter(order => order.shipState === 'to_ship' && picked.includes(whOrderKey(order)));
  const change = id => { setTab(id); setOpen(''); setPicked([]); setCount(100); };
  const allPicked = shown.length > 0 && shown.every(order => picked.includes(whOrderKey(order)));
  const shipChosen = async () => { if (await work.ship(chosen)) setPicked([]); };
  return (
    <OfPage>
      <OfHead title="Orders" sub="Only orders sent to you. Prices and payments stay with the client.">
        <input className="of-field is-medium" type="search" value={query} placeholder="Search orders" aria-label="Search orders" onChange={event => { setQuery(event.target.value); setOpen(''); }}/>
      </OfHead>
      <OfTabs label="Orders" active={tab} onChange={change} tabs={[
        { id:'to_ship', label:'To ship', count:inTab('to_ship').length },
        { id:'problem', label:'With the client', count:inTab('problem').length, warn:true },
        { id:'shipped', label:'Shipped', count:inTab('shipped').length },
        { id:'all', label:'All', count:found.length },
      ]}/>
      <WhNotice work={work}/>
      {chosen.length > 0 && <div className="of-savebar"><b>{chosen.length} selected</b><OfButton primary Icon={Truck} disabled={work.busy} onClick={shipChosen}>Mark shipped</OfButton><OfLink onClick={() => setPicked([])}>Clear</OfLink></div>}
      {rows.length === 0 ? (
        <p className="of-muted" style={{ padding:'28px 0' }}>{words.length ? 'No order matches that search.' : { to_ship:'Nothing to ship.', problem:'No problems with your clients right now.', shipped:'Nothing shipped yet.', all:'No orders yet.' }[tab]}</p>
      ) : (
        <table className={`of-table${pickable ? ' is-orders' : ''}`}>
          <thead><tr>
            {pickable && <th><input type="checkbox" className="of-pick" aria-label="Select all shown" checked={allPicked} onChange={() => setPicked(allPicked ? [] : shown.map(whOrderKey))}/></th>}
            <th>Order</th><th>Client</th><th>Name</th><th>Ships to</th><th>Items</th><th>Sent</th><th className="is-state">Status</th>
          </tr></thead>
          <tbody>{shown.map(order => {
            const key = whOrderKey(order);
            const isOpen = open === key;
            const toggle = () => setOpen(isOpen ? '' : key);
            return (
              <React.Fragment key={key}>
                <tr className={`is-link${isOpen ? ' is-open' : ''}`} onClick={toggle}>
                  {pickable && <td className="is-pick" onClick={event => event.stopPropagation()}>{order.shipState === 'to_ship' && <input type="checkbox" className="of-pick" aria-label={`Select ${order.id}`} checked={picked.includes(key)} onChange={() => setPicked(list => (list.includes(key) ? list.filter(item => item !== key) : [...list, key]))}/>}</td>}
                  <td className="of-muted">{order.id}</td>
                  <td className="is-cut">{order.client}</td>
                  <td className="is-name is-cut"><button type="button" className="of-name" aria-expanded={isOpen} onClick={event => { event.stopPropagation(); toggle(); }}>{ofOrderName(order)}</button></td>
                  <td><span className="of-inline is-line"><OfFlag country={order.country}/>{order.city || countryDisplayName(order.country)}</span></td>
                  <td className="is-cut">{whItems(order)}</td>
                  <td className="of-muted is-line">{whDay(order.sentAt)}</td>
                  <td className="is-state"><WhStatus order={order}/></td>
                  <td className="of-phone-only">{[order.client, countryDisplayName(order.country), whItems(order)].filter(Boolean).join(', ')}</td>
                </tr>
                {isOpen && <tr className="is-details"><td colSpan={9}><WhOrderDetails order={order} work={work}/></td></tr>}
              </React.Fragment>
            );
          })}</tbody>
        </table>
      )}
      {rows.length > count && <OfLink onClick={() => setCount(count + 200)}>Show more</OfLink>}
    </OfPage>
  );
};

// ── Clients ──
const whClientLine = (client, batches) => {
  if (client.status === 'pending') return client.acceptedAt ? 'Said yes, but still has to create an Omnifill account' : `Invited ${whDay(client.createdAt)}, no answer yet`;
  if (!client.linked) return 'Connected. Has not picked you as a warehouse yet.';
  const last = batches.find(batch => batch.clientUserId === client.userId);
  return last ? `Last batch ${whDay(last.createdAt)}, ${ofPlural(last.orderCount, 'order')}` : 'Picked you as a warehouse. No batch yet.';
};

const WhClientRows = ({ clients, batches, orders, isManager, seats, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = async (client, path, body) => {
    setBusy(true);
    const { ok, data } = await api('PATCH', `/api/partner/clients/${client.id}/${path}`, body);
    setBusy(false);
    setError(ok ? '' : data?.error || 'That did not work. Try again.');
    if (ok) onChanged();
  };
  return (
    <>
      {error && <p className="of-bad">{error}</p>}
      {clients.map(client => {
        const waiting = orders.filter(order => order.clientUserId === client.userId && order.shipState === 'to_ship').length;
        const name = batches.find(batch => batch.clientUserId === client.userId)?.client || client.email;
        return (
          <OfRow key={client.id} Icon={client.status === 'pending' ? Mail : Building2} title={name} detail={<>{name !== client.email && <>{client.email}. </>}{whClientLine(client, batches)}</>}>
            {waiting > 0 && <span className="of-strong">{waiting} to ship</span>}
            {seats > 0 && client.status !== 'pending' && <label className="of-check"><input type="checkbox" checked={client.subscriptionIncluded} disabled={busy || !isManager} onChange={event => change(client, 'subscription', { included:event.target.checked })}/>You pay for Pro</label>}
            {isManager && <OfConfirm label={client.status === 'pending' ? 'Cancel invite' : 'Disconnect'} question={client.status === 'pending' ? 'Cancel this invite?' : 'You lose sight of all their orders.'} yes={client.status === 'pending' ? 'Cancel invite' : 'Disconnect'} no="Keep" disabled={busy} onConfirm={() => change(client, 'revoke', {})}/>}
          </OfRow>
        );
      })}
    </>
  );
};

const WhInvite = ({ onChanged }) => {
  const [emails, setEmails] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const invite = async event => {
    event.preventDefault();
    setBusy(true);
    setResults([]);
    const { ok, data } = await api('POST', '/api/partner/clients', { emails });
    setBusy(false);
    setError(ok ? '' : data?.error || 'The invite could not be sent.');
    if (!ok) return;
    setEmails('');
    setResults(data.results || []);
    onChanged();
  };
  return (
    <form onSubmit={invite} className="of-stack">
      <div className="of-inline">
        <input className="of-field is-grow" style={{ maxWidth:420 }} value={emails} placeholder="client@shop.com" aria-label="Client emails, separated by commas" onChange={event => setEmails(event.target.value)}/>
        <OfButton primary type="submit" Icon={Send} disabled={busy || !emails.trim()}>{busy ? 'Sending' : 'Invite'}</OfButton>
      </div>
      {error && <p className="of-bad">{error}</p>}
      {results.map(result => <p key={result.email} className={['sent', 'resent', 'active', 'pending', 'existing'].includes(result.status) ? 'of-ok' : 'of-warn'}>{result.email}: {result.message}</p>)}
    </form>
  );
};

const WhClients = ({ me, clients, batches, orders, isManager, onChanged }) => (
  <OfPage>
    <OfHead title="Clients" sub="They connect their own shops. You never see their payment accounts."/>
    <section className="of-section">
      <h2>Invite a client</h2>
      <WhInvite onChanged={onChanged}/>
      <p className="of-muted" style={{ paddingTop:10 }}>They get an email and decide themselves. {me.summary.remaining < 10 && `You can add ${me.summary.remaining} more.`}</p>
    </section>
    {clients.length > 0 && (
      <section className="of-section">
        <h2>Your clients</h2>
        <WhClientRows clients={clients} batches={batches} orders={orders} isManager={isManager} seats={me.summary.subscriptionSeatLimit} onChanged={onChanged}/>
        {me.summary.subscriptionSeatLimit > 0 && <p className="of-muted" style={{ paddingTop:10 }}>You can pay Omnifill Pro for {ofPlural(me.summary.subscriptionSeatLimit, 'client')}. {me.summary.subscriptionSeatsRemaining} left.</p>}
      </section>
    )}
  </OfPage>
);

// ── Import format ──
const WH_EXAMPLE = {
  id:'1048', source:'shopify', source_id:'5821', date:'2026-01-15', first_name:'Clara', last_name:'Weiss', email:'clara@example.com', phone:'+49 30 5550123',
  address_line1:'Kurfürstendamm 21', address_line2:'3rd floor', city:'Berlin', state:'BE', postal_code:'10719', country:'DE', product_sku:'CORE-BOX', product_name:'Core Box', item_quantity:1,
};
const WH_EXTRA_EXAMPLES = { street_name:'Kurfürstendamm', house_number:'21', postal_code_5:'10719', country_iso3:'DEU', country_name:'Germany' };
const whExample = field => WH_EXTRA_EXAMPLES[field] || EXPORT_FIELD_DEFS.find(item => item.key === field)?.value(WH_EXAMPLE) || '';

// Which field a column name means, learned from the ready-made warehouse formats.
const whFieldForColumn = (column, fields) => {
  const plain = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  const wanted = plain(column);
  const allowed = new Set(fields.map(field => field.key));
  const known = [
    ...fields.flatMap(field => [[field.label, field.key], [field.key, field.key]]),
    ...EXPORT_PROFILES.flatMap(profile => profile.mapping),
    ['id', 'order_id'], ['orderref', 'order_id'], ['orderno', 'order_id'], ['reference', 'order_id'], ['name', 'full_name'], ['qty', 'quantity'], ['zip', 'postal_code'], ['postcode', 'postal_code'], ['street', 'address_line1'], ['address', 'address_line1'],
    ['address1', 'address_line1'], ['address2', 'address_line2'], ['phonenumber', 'phone'], ['telephone', 'phone'], ['mail', 'email'], ['countrycode', 'country'], ['province', 'state'], ['region', 'state'], ['item', 'product_name'],
  ].filter(([, field]) => allowed.has(field) && field !== 'blank');
  return (known.find(([name]) => plain(name) === wanted) || [])[1] || 'blank';
};

const WhFormat = ({ isManager }) => {
  const [setup, setSetup] = useState(null);
  const [rows, setRows] = useState([]);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = async () => {
    const { ok, data } = await api('GET', '/api/partner/setup');
    if (!ok) { setError(data?.error || 'Your format could not load. Reload the page.'); return; }
    const columns = data.format || data.defaultFormat;
    setSetup(data);
    setRows(columns);
    setSaved(JSON.stringify(columns));
  };
  useEffect(() => { load(); }, []);
  if (!setup) return <OfPage><OfHead title="Import format"/><p className={error ? 'of-bad' : 'of-muted'} style={{ paddingTop:18 }}>{error || 'Loading'}</p></OfPage>;

  const edit = next => { setRows(next); setNotice(''); };
  const setRow = (index, change) => edit(rows.map((row, at) => (at === index ? { ...row, ...change } : row)));
  const move = (index, by) => { const next = [...rows]; [next[index], next[index + by]] = [next[index + by], next[index]]; edit(next); };
  const readSample = async file => {
    if (!file) return;
    const { columns } = whParseCsv(await file.slice(0, 200000).text());
    if (columns.length < 2) { setError('No column names found. Use a CSV file with a header line.'); return; }
    setError('');
    const next = columns.map(header => ({ header, field:whFieldForColumn(header, setup.fields) }));
    edit(next);
    const open = next.filter(row => row.field === 'blank').length;
    setNotice(`${ofPlural(next.length, 'column')} read from ${file.name}. ${open ? `${open} left empty, choose what goes in them.` : 'All matched. Check them, then save.'}`);
  };
  const save = async () => {
    setBusy(true);
    const { ok, data } = await api('PUT', '/api/partner/setup', { format:rows });
    setBusy(false);
    setError(ok ? '' : data?.error || 'The format could not be saved.');
    if (!ok) return;
    await load();
    setNotice('Saved. Every client’s next download comes like this.');
  };
  const dirty = JSON.stringify(rows) !== saved;
  const allowed = new Set(setup.fields.map(field => field.key));

  return (
    <OfPage>
      <OfHead title="Import format" sub="Set it once. Every client’s batch arrives like this.">
        {isManager && <label className="of-btn of-file"><Upload size={16} strokeWidth={1.8}/>Upload a sample file<input type="file" accept=".csv,.txt,text/csv" onChange={event => { readSample(event.target.files?.[0]); event.target.value = ''; }}/></label>}
      </OfHead>
      {(error || notice) && <p className={error ? 'of-bad' : 'of-ok'} role="status" style={{ paddingTop:16 }}>{error || notice}</p>}
      {dirty && <div className="of-savebar"><span className="of-row-text of-strong">Changes not saved</span><OfLink onClick={() => edit(JSON.parse(saved))}>Undo changes</OfLink><OfButton primary disabled={busy || !rows.length} onClick={save}>{busy ? 'Saving' : 'Save'}</OfButton></div>}
      <section className="of-section">
        <h2>Your columns</h2>
        <div className="of-scroll">
          <table className="of-table is-form">
            <thead><tr><th>Column in your file</th><th>What goes in it</th><th>Example</th>{isManager && <th></th>}</tr></thead>
            <tbody>{rows.map((row, index) => (
              <tr key={index}>
                <td><input className="of-field" disabled={!isManager} value={row.header} aria-label={`Column ${index + 1} name`} onChange={event => setRow(index, { header:event.target.value })}/></td>
                <td><select className="of-field" disabled={!isManager} value={row.field} aria-label={`Column ${index + 1} content`} onChange={event => setRow(index, { field:event.target.value })}>{setup.fields.map(field => <option key={field.key} value={field.key}>{field.label}</option>)}</select></td>
                <td className="of-muted is-line">{whExample(row.field) || 'Empty'}</td>
                {isManager && <td><span className="of-inline is-line" style={{ gap:4 }}>
                  <button type="button" className="of-icon" title="Move up" disabled={index === 0} onClick={() => move(index, -1)}><ChevronUp size={18} strokeWidth={1.8}/></button>
                  <button type="button" className="of-icon" title="Move down" disabled={index === rows.length - 1} onClick={() => move(index, 1)}><ChevronDown size={18} strokeWidth={1.8}/></button>
                  <button type="button" className="of-icon" title="Remove column" disabled={rows.length === 1} onClick={() => edit(rows.filter((_, at) => at !== index))}><Trash2 size={17} strokeWidth={1.8}/></button>
                </span></td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
        {isManager ? <OfLink Icon={Plus} onClick={() => edit([...rows, { header:'New column', field:'blank' }])}>Add a column</OfLink> : <p className="of-muted">Only an owner or admin of this workspace can change it.</p>}
      </section>
      {isManager && (
        <section className="of-section">
          <h2>Ready-made formats</h2>
          {EXPORT_PROFILES.map(profile => (
            <OfRow key={profile.id} compact Icon={FileSpreadsheet} title={profile.name} detail={profile.region}>
              <OfLink onClick={() => { edit(profile.mapping.map(([header, field]) => ({ header, field:allowed.has(field) ? field : 'blank' }))); setNotice(`${profile.name} is filled in above. Save to use it.`); }}>Use</OfLink>
            </OfRow>
          ))}
        </section>
      )}
    </OfPage>
  );
};

// ── Settings and help ──
const WhSettings = ({ me, isManager, user, onUserChange, onChanged }) => {
  const [name, setName] = useState(me.partner.name);
  const [team, setTeam] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const load = () => api('GET', '/api/partner/setup').then(({ ok, data }) => setTeam(ok ? data.team : []));
  useEffect(() => { load(); }, []);
  const run = async (method, path, body, done, after) => {
    setBusy(true);
    const { ok, data } = await api(method, path, body);
    setBusy(false);
    setMessage(ok ? ['of-ok', done] : ['of-bad', data?.error || 'That did not work. Try again.']);
    if (ok) after();
  };
  return (
    <OfPage>
      <OfHead title="Settings"/>
      {message && <p className={message[0]} role="status" style={{ paddingTop:16 }}>{message[1]}</p>}
      <section className="of-section">
        <h2>Workspace</h2>
        <form className="of-inline" onSubmit={event => { event.preventDefault(); run('PUT', '/api/partner/setup', { name }, 'Name saved.', onChanged); }}>
          <input className="of-field is-grow" style={{ maxWidth:420 }} aria-label="Workspace name" maxLength={120} disabled={!isManager} value={name} onChange={event => setName(event.target.value)}/>
          {isManager && <OfButton type="submit" disabled={busy || !name.trim() || name.trim() === me.partner.name}>Save</OfButton>}
        </form>
        <p className="of-muted" style={{ paddingTop:8 }}>The name your clients see.</p>
      </section>
      <section className="of-section">
        <h2>Team</h2>
        {(team || []).map(person => (
          <OfRow key={person.id} compact Icon={UserCircle} title={person.email} detail={{ owner:'Owner', admin:'Admin', staff:'Can work on orders and invite clients' }[person.role]}>
            {isManager && person.role !== 'owner' && person.email !== user.email && <OfConfirm label="Remove" question="Remove this person?" yes="Remove" disabled={busy} onConfirm={() => run('DELETE', `/api/partner/team/${person.id}`, undefined, 'Removed.', load)}/>}
          </OfRow>
        ))}
        {isManager && (
          <form className="of-inline" style={{ paddingTop:12 }} onSubmit={event => { event.preventDefault(); run('POST', '/api/partner/team', { email }, `${email} can sign in to this workspace now.`, () => { setEmail(''); load(); }); }}>
            <input className="of-field is-grow" style={{ maxWidth:420 }} type="email" aria-label="Colleague’s email" placeholder="colleague@warehouse.com" value={email} onChange={event => setEmail(event.target.value)}/>
            <OfButton type="submit" Icon={Plus} disabled={busy || !email.trim()}>Add</OfButton>
          </form>
        )}
        {isManager && <p className="of-muted" style={{ paddingTop:8 }}>They need an Omnifill account with that email first.</p>}
      </section>
      <section className="of-section">
        <h2>Your sign-in</h2>
        <OfRow title="Email" detail={user.email}><span className={user.emailVerified ? 'of-ok' : 'of-warn'}>{user.emailVerified ? 'Confirmed' : 'Not confirmed'}</span></OfRow>
        <OfRow title="Password" detail={user.passwordConfigured ? 'You can sign in with your email and password.' : 'You sign in with Google.'}/>
        <TwoFactorSettingsPanel user={user} onUserChange={onUserChange}/>
      </section>
    </OfPage>
  );
};

const WhHelp = () => (
  <OfPage>
    <OfHead title="Help"/>
    <section className="of-section">
      <a className="of-row" href={WH_DOCS_URL} target="_blank" rel="noreferrer"><BookOpen size={20} strokeWidth={1.8}/><span className="of-row-text"><span className="of-strong of-block">Guide for warehouses</span><span className="of-muted">Batches, your import format, tracking numbers and problems</span></span><ExternalLink size={18} strokeWidth={1.8}/></a>
      <a className="of-row" href="mailto:contact@omnifill.net"><MessageSquare size={20} strokeWidth={1.8}/><span className="of-row-text"><span className="of-strong of-block">Write to us</span><span className="of-muted">contact@omnifill.net</span></span></a>
    </section>
  </OfPage>
);

// ── Home ──
const WhHome = ({ clients, batches, orders, work, onNavigate, onOpenOrder, onChanged }) => {
  const fresh = batches.filter(batch => !batch.downloadedAt);
  const toShip = orders.filter(order => order.shipState === 'to_ship' && batches.some(batch => batch.id === order.batchId && batch.downloadedAt));
  const fixed = orders.filter(order => order.fixed);
  const byClient = [...new Set(toShip.map(order => order.clientUserId))].map(id => toShip.filter(order => order.clientUserId === id));
  const linked = clients.some(client => client.linked);

  if (!batches.length) {
    const active = clients.some(client => client.status === 'active');
    const step = (done, title, detail, screen, label) => (
      <OfRow Icon={done ? Check : ChevronRight} title={title} detail={detail}>{done ? <span className="of-ok">Done</span> : screen && <OfButton onClick={() => onNavigate(screen)}>{label}</OfButton>}</OfRow>
    );
    return (
      <OfPage>
        <OfHead title="Welcome" sub="Your clients send batches here. You download them in your own import format."/>
        <WhNotice work={work}/>
        <section className="of-section">
          {step(false, 'Set your import format', 'Upload a sample file from your warehouse system, or pick the columns.', 'format', 'Set format')}
          {step(clients.length > 0, 'Invite a client', 'They get an email and accept it.', 'clients', 'Invite')}
          {step(linked, 'Your client picks you', active && !linked ? 'Ask them to open Warehouses in Omnifill, then Setup, Sending, and choose your name.' : 'In their Omnifill, under Warehouses, they choose you for the orders you pack.')}
          {step(false, 'Download the first batch', 'It appears here the moment they send it.')}
        </section>
      </OfPage>
    );
  }
  return (
    <OfPage>
      <OfHead title={fresh.length ? `${ofPlural(fresh.length, 'new batch', 'new batches')} to pick up` : 'No new batches'}/>
      <WhNotice work={work}/>
      <section className="of-section">
        <div className="of-section-head"><h2>{fresh.length ? 'New' : 'Last batches'}</h2>{batches.length > 2 && <OfLink onClick={() => onNavigate('batches')}>All batches</OfLink>}</div>
        {(fresh.length ? fresh : batches.slice(0, 2)).map(batch => <WhBatch key={batch.id} batch={batch} orders={orders} work={work} onOpenOrder={onOpenOrder}/>)}
      </section>
      {fixed.length > 0 && (
        <section className="of-section">
          <h2>Fixed by the client</h2>
          {fixed.map(order => <OfRow key={whOrderKey(order)} Icon={CircleCheck} title={`${ofOrderName(order)}, ${order.id}`} detail={`${order.client}. Ship it with the new details.`} onClick={() => onOpenOrder(order)}><ChevronRight size={18} strokeWidth={1.8}/></OfRow>)}
        </section>
      )}
      <section className="of-section">
        <h2>Still to ship</h2>
        {byClient.length === 0 && <p className="of-muted">{fresh.length ? 'Download the new batches to start.' : 'Everything you downloaded is shipped.'}</p>}
        {byClient.map(list => (
          <OfRow key={list[0].clientUserId} Icon={Truck} title={list[0].client} detail="Mark them shipped, or upload your tracking file under Batches" onClick={() => onNavigate('orders')}>
            <span className="of-strong">{ofPlural(list.length, 'order')}</span><ChevronRight size={18} strokeWidth={1.8}/>
          </OfRow>
        ))}
      </section>
    </OfPage>
  );
};

// ── Frame ──
const WhShell = ({ auth }) => {
  const [screen, setScreen] = useState(whScreenFromPath);
  const [me, setMe] = useState(null);
  const [blocked, setBlocked] = useState('');
  const [clients, setClients] = useState([]);
  const [data, setData] = useState({ batches:[], orders:[] });
  const [client, setClient] = useState('');
  const [target, setTarget] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState({ error:'', notice:'', undo:null });
  const contentRef = useRef(null);

  const load = useCallback(async () => {
    const [mine, list, work] = await Promise.all([api('GET', '/api/partner/me'), api('GET', '/api/partner/clients'), api('GET', '/api/partner/work')]);
    if (mine.status === 401) { auth.refreshAuth(); return; }
    if (!mine.ok || !list.ok || !work.ok) {
      setBlocked(mine.status === 403 ? 'access' : 'error');
      return;
    }
    setBlocked('');
    setMe(mine.data);
    setClients(list.data.clients.filter(item => item.status !== 'revoked'));
    setData(work.data);
  }, []);
  useEffect(() => {
    load().catch(() => setBlocked('error'));
    const timer = window.setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 60000);
    const onPop = () => setScreen(whScreenFromPath());
    window.addEventListener('popstate', onPop);
    return () => { window.clearInterval(timer); window.removeEventListener('popstate', onPop); };
  }, []);

  const navigate = (id, next = null) => {
    if (id !== screen) window.history.pushState({}, '', id === 'home' ? '/' : `/${id}`);
    setTarget(next);
    setScreen(id);
    setMobileOpen(false);
    setNote({ error:'', notice:'', undo:null });
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };

  const call = async (method, path, body) => {
    setBusy(true);
    try {
      const result = await api(method, path, body);
      if (!result.ok) { setNote({ error:result.data?.error || 'That did not work. Try again.', notice:'', undo:null }); return null; }
      await load();
      return result.data;
    } catch {
      setNote({ error:'No connection. Try again.', notice:'', undo:null });
      return null;
    } finally {
      setBusy(false);
    }
  };
  const slim = list => list.map(({ clientUserId, id, carrier, tracking }) => ({ clientUserId, id, carrier, tracking }));
  const work = {
    ...note, busy,
    download:async batch => {
      const result = await call('POST', `/api/partner/batches/${batch.id}/download`, {});
      if (!result) return;
      saveTextFile(result.csv, result.filename);
      setNote({ error:'', notice:`${ofPlural(result.orderCount, 'order')} downloaded.${result.leftOut ? ` ${result.leftOut} left out, with the client for a fix.` : ''}`, undo:null });
    },
    ship:async (list, notice) => {
      const result = await call('POST', '/api/partner/shipments', { orders:slim(list) });
      if (!result) return false;
      setNote({ error:'', notice:notice || `${ofPlural(result.updated, 'order')} marked shipped.${result.skipped ? ` ${result.skipped} skipped.` : ''}`, undo:notice ? null : () => work.unship(list) });
      return true;
    },
    unship:async list => {
      const result = await call('POST', '/api/partner/shipments', { orders:slim(list), undo:true });
      if (result) setNote({ error:'', notice:`${ofPlural(result.updated, 'order')} back under To ship.`, undo:null });
      return !!result;
    },
    report:async (order, text) => {
      const result = await call('POST', '/api/partner/problems', { clientUserId:order.clientUserId, id:order.id, note:text });
      if (result) setNote({ error:'', notice:`Sent to ${order.client}. The order waits under With the client.`, undo:null });
      return !!result;
    },
  };

  if (blocked && !me) {
    return (
      <OfPage>
        <div className="of-stack is-narrow">
          <h1>{blocked === 'access' ? 'This page is for warehouses' : 'The page could not load'}</h1>
          {blocked === 'access'
            ? <p>{auth.user.email} does not belong to a warehouse workspace yet. Write to <a href="mailto:contact@omnifill.net?subject=Warehouse%20workspace">contact@omnifill.net</a> and we set one up. If your warehouse already has one, ask its owner to add you under Settings.</p>
            : <p>Check your connection and try again.</p>}
          <div className="of-inline is-wide">
            {blocked === 'access' ? <a className="of-btn" href="https://dashboard.omnifill.net">Open the seller dashboard</a> : <OfButton Icon={RefreshCw} onClick={() => load().catch(() => {})}>Try again</OfButton>}
            <OfLink Icon={LogOut} onClick={auth.logout}>Sign out</OfLink>
          </div>
        </div>
      </OfPage>
    );
  }
  if (!me) return <WhLoading/>;

  const names = [...new Map(data.batches.map(batch => [String(batch.clientUserId), batch.client])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const mine = list => (client ? list.filter(item => String(item.clientUserId) === client) : list);
  const batches = mine(data.batches);
  const orders = mine(data.orders);
  const isManager = ['owner', 'admin'].includes(me.role);
  const openOrder = order => navigate('orders', { tab:order.shipState === 'cancelled' ? 'all' : order.shipState, open:whOrderKey(order) });
  const content = {
    home:() => <WhHome clients={clients} batches={batches} orders={orders} work={work} onNavigate={navigate} onOpenOrder={openOrder}/>,
    batches:() => <WhBatches batches={batches} orders={orders} work={work} onOpenOrder={openOrder}/>,
    orders:() => <WhOrders key={client} orders={orders} work={work} target={target} clearTarget={() => setTarget(null)}/>,
    clients:() => <WhClients me={me} clients={clients} batches={data.batches} orders={data.orders} isManager={isManager} onChanged={load}/>,
    format:() => <WhFormat isManager={isManager}/>,
    settings:() => <WhSettings key={me.partner.name} me={me} isManager={isManager} user={auth.user} onUserChange={auth.refreshAuth} onChanged={load}/>,
    help:() => <WhHelp/>,
  }[screen];

  return (
    <div className="dashboard-shell" data-side="warehouse">
      <div className="of-mobile-bar">
        <button type="button" onClick={() => setMobileOpen(open => !open)} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen}>{mobileOpen ? <X size={22} strokeWidth={1.9}/> : <MenuIcon size={22} strokeWidth={1.9}/>}</button>
        {WH_SCREENS.find(item => item.id === screen).label}
      </div>
      <WhSidebar screen={screen} onNavigate={id => navigate(id)} user={auth.user} onLogout={auth.logout} clients={names} client={client} onClient={setClient} newBatches={data.batches.filter(batch => !batch.downloadedAt).length} mobileOpen={mobileOpen}/>
      <div className="dashboard-main"><OfTopBar><span>{me.partner.name}</span></OfTopBar><div ref={contentRef} style={{ flex:1, overflow:'auto', background:'#fff' }}>{content()}</div></div>
    </div>
  );
};

const WhLoading = () => (
  <div style={{ minHeight:'100vh', display:'grid', placeItems:'center', background:'#fff' }} role="status" aria-label="Loading">
    <img src="/assets/partner-logo.webp" alt="" style={{ width:96, height:96, objectFit:'contain' }}/>
  </div>
);

const PartnerApp = () => {
  const auth = usePartnerAuth();
  if (auth.loading) return <WhLoading/>;
  if (!auth.user) return <PartnerAuthScreen auth={auth}/>;
  return <WhShell auth={auth}/>;
};

ReactDOM.createRoot(document.getElementById('root')).render(<PartnerApp/>);
