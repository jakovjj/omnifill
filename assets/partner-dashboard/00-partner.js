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
  const [signup] = useState(() => new URLSearchParams(window.location.search).get('onboarding') === 'warehouse');
  const SharedAuthScreen = window.OmnifillAuthScreen;
  return (
    <SharedAuthScreen
      portal="partner"
      initialSignup={signup}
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
    { id:'analytics', label:'Analytics', Icon:BarChart2 },
    { id:'ops-agent', label:'Ops Agent', Icon:OpsAgentIcon },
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
const whQuantity = item => Number(item.quantity) || 1;
const whItems = order => {
  const [first] = order.items;
  if (!first) return 'No items';
  const text = `${whQuantity(first)} × ${first.name || first.sku}`;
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

const WhBrand = () => <OfBrand src="/assets/partner-logo.webp" colors={['#3B9BFF', '#8AD0FF']} label="Warehouses"/>;

// Product pictures load once, apart from the orders. Every list on this side reads them from here.
const WhPictures = React.createContext({});
const WhItems = ({ order, size = 32 }) => {
  const pictures = React.useContext(WhPictures);
  const picture = order.items.map(item => pictures[item.productId]).find(Boolean);
  const skus = order.items.map(item => item.sku).filter(Boolean).join(', ');
  return (
    <span className="of-with-picture">
      <ProductThumb src={picture} size={size}/>
      <span className="is-cut">{whItems(order)}{skus && <span className="of-under">{skus}</span>}</span>
    </span>
  );
};
const whCountries = orders => [...new Set(orders.map(order => order.country).filter(Boolean))];

// ── Batches ──
const WhBatch = ({ batch, orders, work, onOpenOrder }) => {
  const [open, setOpen] = useState(false);
  const own = batch.orderIds.map(id => orders.find(order => order.id === id && order.clientUserId === batch.clientUserId)).filter(Boolean);
  const toShip = own.filter(order => order.batchId === batch.id && order.shipState === 'to_ship');
  const countries = whCountries(own);
  const items = [
    batch.downloadedAt && { id:'again', label:'Download again', Icon:Download, onClick:() => work.download(batch) },
    toShip.length > 0 && { id:'ship', label:batch.downloadedAt ? 'Mark all shipped' : 'Mark shipped without the file', Icon:Truck, ask:`Mark ${ofPlural(toShip.length, 'order')} as shipped?`, onClick:() => work.ship(toShip) },
    { id:'open', label:open ? 'Hide the orders' : 'Show the orders', Icon:Eye, onClick:() => setOpen(!open) },
  ].filter(Boolean);
  return (
    <div className="of-setup">
      <div className="of-row">
        <div className="of-row-text">
          <button type="button" className="of-name" aria-expanded={open} onClick={() => setOpen(!open)}>{batch.client}, {ofPlural(batch.orderCount, 'order')}</button>
          <p>
            Batch {batch.id}, sent {exportTime(batch.createdAt)}
            {batch.problemCount > 0 && <>, <span className="of-warn">{batch.problemCount} with the client</span></>}
          </p>
        </div>
        <span className="of-flags of-desk">{countries.slice(0, 6).map(country => <OfFlag key={country} country={country}/>)}{countries.length > 6 && <span className="of-muted">+{countries.length - 6}</span>}</span>
        {batch.downloadedAt && (
          <span className="of-progress">
            <span className={batch.shippedCount === batch.orderCount ? 'of-ok' : 'of-muted'}>{batch.shippedCount === batch.orderCount ? 'All shipped' : `${batch.shippedCount} of ${batch.orderCount} shipped`}</span>
            <i><b style={{ width:`${Math.round((batch.shippedCount / batch.orderCount) * 100)}%` }}/></i>
          </span>
        )}
        {!batch.downloadedAt && <OfButton primary Icon={Download} disabled={work.busy} onClick={() => work.download(batch)}>Download</OfButton>}
        <OfMenu label={`More for batch ${batch.id}`} items={items}/>
      </div>
      {open && <div className="of-setup-body"><WhOrderTable orders={own} work={work} onOpen={onOpenOrder}/></div>}
    </div>
  );
};

const WhNotice = ({ work }) => (work.error || work.notice
  ? <p className={work.error ? 'of-bad' : 'of-ok'} role="status" style={{ padding:'16px 0 4px' }}>{work.error || work.notice}{work.undo && !work.error && <> <OfLink disabled={work.busy} onClick={work.undo}>Undo</OfLink></>}</p>
  : null);

// ── Tracking file ──

const WhTrackingFile = ({ orders, work, onClose }) => {
  const [file, setFile] = useState(null);
  const [pick, setPick] = useState({ order:-1, tracking:-1, carrier:-1 });
  const [error, setError] = useState('');
  const read = async chosen => {
    if (!chosen) return;
    setError('');
    if (chosen.size > 5 * 1024 * 1024) { setError('This file is larger than 5 MB.'); return; }
    const table = ofParseCsv(await chosen.text());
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
      <p className="of-muted">A CSV with the order number and the tracking number. Your clients see the numbers on their orders.</p>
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
      <OfHead title="Batches">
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
const WhOrderPopup = ({ order, start = '', work, onClose }) => {
  const [panel, setPanel] = useState(start);
  const [note, setNote] = useState('');
  const [carrier, setCarrier] = useState(order.carrier);
  const [tracking, setTracking] = useState(order.tracking);
  const [mapsKey, setMapsKey] = useState('');
  const pictures = React.useContext(WhPictures);
  useEffect(() => { fetchMapsConfig().then(config => setMapsKey(config.browserApiKey)); }, []);
  const shipped = order.shipState === 'shipped';
  const open = ['to_ship', 'shipped'].includes(order.shipState);
  const save = async event => {
    event.preventDefault();
    if (await work.ship([{ clientUserId:order.clientUserId, id:order.id, carrier, tracking }], shipped ? 'Tracking saved.' : '')) onClose();
  };
  const report = async event => {
    event.preventDefault();
    if (await work.report(order, note)) onClose();
  };
  return (
    <OfPopup title={`Order ${order.id}`} onClose={onClose}>
      <div className="of-popup-head">
        <div className="of-row-text">
          <h2>{ofOrderName(order)}</h2>
          <p className="of-muted">{order.id}, {order.client}</p>
        </div>
        <WhStatus order={order}/>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      <div className="of-popup-body">
        <div className="of-details">
          {order.cancelledBecause && order.shipState === 'cancelled' && <div className="of-issue"><AlertTriangle size={18} strokeWidth={1.8}/><div><b>Cancelled.</b> {order.cancelledBecause}</div></div>}
          {order.problem && <div className="of-issue"><AlertTriangle size={18} strokeWidth={1.8}/><div><b>Back with {order.client}.</b> {/[.!?]$/.test(order.problem) ? order.problem : `${order.problem}.`}</div></div>}
          {order.fixed && <p className="of-ok">{order.client} fixed this order. The file you downloaded earlier may have the old details.</p>}
          <div className="of-columns">
            <div>
              <h3>Ships to</h3>
              <div className="of-strong">{ofOrderName(order)}</div>
              {orderAddressLines(order).map((line, index) => <div key={index}>{line}</div>)}
              {[order.phone, order.email].filter(Boolean).map(line => <div key={line} className="of-muted of-break">{line}</div>)}
            </div>
            <div>
              <h3>Items</h3>
              {order.items.map((item, index) => (
                <div key={index} className="of-item">
                  <ProductThumb src={pictures[item.productId]} size={40}/>
                  <span className="of-item-name">{whQuantity(item)} × {item.name || item.sku}{item.sku && item.name && <span className="of-muted of-block">{item.sku}</span>}</span>
                </div>
              ))}
            </div>
          </div>
          <OrderMap order={order} apiKey={mapsKey}/>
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
          {work.error && <p className="of-bad" role="alert">{work.error}</p>}
          {!panel && (
            <div className="of-inline is-wide">
              {open && <OfLink Icon={Truck} onClick={() => setPanel('ship')}>{shipped ? 'Change tracking' : 'Mark shipped'}</OfLink>}
              {shipped && <OfLink Icon={Undo2} disabled={work.busy} onClick={async () => { if (await work.unship([order])) onClose(); }}>Not shipped after all</OfLink>}
              {order.shipState === 'to_ship' && <OfLink Icon={Flag} onClick={() => setPanel('problem')}>Report a problem</OfLink>}
              <a className="of-link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(orderAddressLines(order).join(', '))}`} target="_blank" rel="noopener noreferrer"><MapPin size={16} strokeWidth={1.8}/>Open in Google Maps</a>
            </div>
          )}
        </div>
      </div>
    </OfPopup>
  );
};

// picks: { chosen, onChange } when orders can be ticked.
const WhOrderTable = ({ orders, work, onOpen, picks }) => {
  const keys = orders.map(whOrderKey);
  const all = picks && keys.length > 0 && keys.every(key => picks.chosen.includes(key));
  const toggle = key => picks.onChange(picks.chosen.includes(key) ? picks.chosen.filter(item => item !== key) : [...picks.chosen, key]);
  return (
    <table className={`of-table is-orders${picks ? '' : ' is-plain'}`}>
      <thead><tr>
        {picks && <th><input type="checkbox" className="of-pick" aria-label="Select all shown" checked={all} onChange={() => picks.onChange(all ? [] : keys)}/></th>}
        <th>Client</th><th>Name</th><th>Ships to</th><th>Items</th><th>Sent</th><th className="is-state">Status</th><th></th>
      </tr></thead>
      <tbody>{orders.map(order => {
        const key = whOrderKey(order);
        const shipped = order.shipState === 'shipped';
        const menu = [
          { id:'open', label:'Open', Icon:Eye, onClick:() => onOpen(order) },
          order.shipState === 'to_ship' && { id:'ship', label:'Mark shipped', Icon:Truck, onClick:() => work.ship([order]) },
          ['to_ship', 'shipped'].includes(order.shipState) && { id:'tracking', label:shipped ? 'Change tracking' : 'Ship with tracking', Icon:Tag, onClick:() => onOpen(order, 'ship') },
          order.shipState === 'to_ship' && { id:'problem', label:'Report a problem', Icon:Flag, onClick:() => onOpen(order, 'problem') },
          shipped && { id:'undo', label:'Not shipped after all', Icon:Undo2, onClick:() => work.unship([order]) },
        ].filter(Boolean);
        return (
          <tr key={key} className="is-link" onClick={() => onOpen(order)}>
            {picks && <td className="is-pick" onClick={event => event.stopPropagation()}><input type="checkbox" className="of-pick" aria-label={`Select ${order.id}`} checked={picks.chosen.includes(key)} onChange={() => toggle(key)}/></td>}
            <td className="is-cut">{order.client}</td>
            <td className="is-name is-cut"><button type="button" className="of-name" onClick={event => { event.stopPropagation(); onOpen(order); }}>{ofOrderName(order)}</button><span className="of-under">{order.id}</span></td>
            <td><span className="of-inline is-line"><OfFlag country={order.country}/>{cleanCity(order.city) || countryDisplayName(order.country)}</span></td>
            <td className="is-items"><WhItems order={order}/></td>
            <td className="of-muted is-line">{whDay(order.sentAt)}</td>
            <td className="is-state"><WhStatus order={order}/></td>
            <td className="is-menu" onClick={event => event.stopPropagation()}><OfMenu label={`More for ${order.id}`} items={menu}/></td>
            <td className="of-phone-only">{[order.client, countryDisplayName(order.country), whItems(order)].filter(Boolean).join(', ')}</td>
          </tr>
        );
      })}</tbody>
    </table>
  );
};

// Orders in the clients' stores that are ready but not sent yet. No names or addresses at this point.
const WhIncomingTable = ({ incoming }) => (
  <table className="of-table is-orders is-plain">
    <thead><tr><th>Client</th><th>Items</th><th>Ships to</th><th>Ordered</th><th>Arrives</th></tr></thead>
    <tbody>{incoming.map(order => (
      <tr key={order.id} className="is-link" style={{ cursor:'default' }}>
        <td className="is-name is-cut"><span className="of-strong">{order.client}</span></td>
        <td className="is-items"><WhItems order={order}/></td>
        <td><span className="of-inline is-line"><OfFlag country={order.country}/>{countryDisplayName(order.country)}</span></td>
        <td className="of-muted is-line">{whDay(order.date)}</td>
        <td className="is-line">{order.auto ? <span className="of-ok">Automatically, in minutes</span> : <span className="of-muted">When the client sends it</span>}</td>
        <td className="of-phone-only">{[countryDisplayName(order.country), whItems(order), order.auto ? 'arrives automatically' : 'arrives when the client sends it'].join(', ')}</td>
      </tr>
    ))}</tbody>
  </table>
);

const WhOrders = ({ orders, incoming, work, target, clearTarget, onOpen }) => {
  const [tab, setTab] = useState(target?.tab || 'to_ship');
  const [query, setQuery] = useState(target?.search || '');
  const [country, setCountry] = useState('');
  const [picked, setPicked] = useState([]);
  const [count, setCount] = useState(100);
  useEffect(() => { if (target) clearTarget(); }, []);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = orders.filter(order => {
    if (country && order.country !== country) return false;
    if (!words.length) return true;
    const text = [order.id, order.sourceId, order.first_name, order.last_name, order.email, order.address_line1, order.city, order.postal_code, order.tracking, order.client, ...order.items.flatMap(item => [item.name, item.sku])].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });
  const coming = incoming.filter(order => (!country || order.country === country)
    && words.every(word => [order.client, countryDisplayName(order.country), ...order.items.flatMap(item => [item.name, item.sku])].join(' ').toLowerCase().includes(word)));
  const inTab = id => (id === 'all' ? found : found.filter(order => order.shipState === id));
  const rows = inTab(tab);
  const chosen = rows.filter(order => order.shipState === 'to_ship' && picked.includes(whOrderKey(order)));
  const change = id => { setTab(id); setPicked([]); setCount(100); };
  const shipChosen = async () => { if (await work.ship(chosen)) setPicked([]); };
  const countries = whCountries([...orders, ...incoming]).sort((a, b) => countryDisplayName(a).localeCompare(countryDisplayName(b)));
  return (
    <OfPage>
      <OfHead title="Orders">
        <input className="of-field is-medium" type="search" value={query} placeholder="Search orders" aria-label="Search orders" onChange={event => setQuery(event.target.value)}/>
        {countries.length > 1 && (
          <select className="of-field" aria-label="Country" value={country} onChange={event => { setCountry(event.target.value); setPicked([]); }}>
            <option value="">All countries</option>
            {countries.map(code => <option key={code} value={code}>{countryDisplayName(code)}</option>)}
          </select>
        )}
      </OfHead>
      <OfTabs label="Orders" active={tab} onChange={change} tabs={[
        { id:'incoming', label:'Coming in', count:coming.length },
        { id:'to_ship', label:'To ship', count:inTab('to_ship').length },
        { id:'problem', label:'With the client', count:inTab('problem').length, warn:true },
        { id:'shipped', label:'Shipped', count:inTab('shipped').length },
        { id:'all', label:'All', count:found.length },
      ]}/>
      <WhNotice work={work}/>
      {chosen.length > 0 && <div className="of-savebar"><b>{chosen.length} selected</b><OfButton primary Icon={Truck} disabled={work.busy} onClick={shipChosen}>Mark shipped</OfButton><OfLink onClick={() => setPicked([])}>Clear</OfLink></div>}
      {tab === 'incoming' ? (coming.length === 0
        ? <p className="of-muted" style={{ padding:'28px 0' }}>{words.length || country ? 'No order matches that search.' : 'Nothing on the way right now. New orders from your clients’ stores show up here by themselves.'}</p>
        : <WhIncomingTable incoming={coming.slice(0, count)}/>)
      : rows.length === 0
        ? <p className="of-muted" style={{ padding:'28px 0' }}>{words.length || country ? 'No order matches that search.' : { to_ship:'Nothing to ship.', problem:'No problems with your clients right now.', shipped:'Nothing shipped yet.', all:'No orders yet.' }[tab]}</p>
        : <WhOrderTable orders={rows.slice(0, count)} work={work} onOpen={onOpen} picks={tab === 'to_ship' ? { chosen:picked, onChange:setPicked } : null}/>}
      {(tab === 'incoming' ? coming : rows).length > count && <OfLink onClick={() => setCount(count + 200)}>Show more</OfLink>}
    </OfPage>
  );
};

// ── Clients ──
const whClientLine = (client, batches) => {
  if (client.status === 'pending') return client.acceptedAt ? 'Said yes, but still has to create an Omnifill account' : `Invited ${whDay(client.createdAt)}, no answer yet`;
  if (!client.linked) return 'Connected, but sends you no orders right now';
  const last = batches.find(batch => batch.clientUserId === client.userId);
  return last ? `Last batch ${whDay(last.createdAt)}` : 'Connected, no batch yet';
};
const whClientStatus = client => (client.status === 'pending' ? ['is-review', 'Invited'] : client.linked ? ['is-ready', 'Connected'] : ['is-ignored', 'Not sending']);

const WhClientRows = ({ clients, batches, orders, isManager, seats, onChanged, onOpen }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const sendAgain = async client => {
    if (busy) return;
    setBusy(true);
    const { ok, data } = await api('POST', '/api/partner/clients', { emails:client.email, again:true });
    setBusy(false);
    const result = data?.results?.[0];
    const sent = ok && ['sent', 'resent'].includes(result?.status);
    setNotice(sent ? `Invite sent again to ${client.email}.` : '');
    setError(sent ? '' : result?.message || data?.error || 'The invite could not be sent.');
    if (sent) onChanged();
  };
  const change = async (client, path, body) => {
    if (busy) return;
    setNotice('');
    setBusy(true);
    const { ok, data } = await api('PATCH', `/api/partner/clients/${client.id}/${path}`, body);
    setBusy(false);
    setError(ok ? '' : data?.error || 'That did not work. Try again.');
    if (ok) onChanged();
  };
  return (
    <>
      {error && <p className="of-bad">{error}</p>}
      {notice && <p className="of-ok" role="status">{notice}</p>}
      <table className="of-table is-orders is-plain">
        <thead><tr><th>Client</th><th>Last batch</th><th>Orders</th><th>To ship</th>{seats > 0 && <th>Business plan</th>}<th className="is-state">Status</th><th></th></tr></thead>
        <tbody>{clients.map(client => {
          const own = orders.filter(order => order.clientUserId === client.userId);
          const waiting = own.filter(order => order.shipState === 'to_ship').length;
          const name = batches.find(batch => batch.clientUserId === client.userId)?.client || client.email;
          const pending = client.status === 'pending';
          const [tone, word] = whClientStatus(client);
          const menu = [
            own.length > 0 && { id:'orders', label:'Show orders', Icon:Package, onClick:() => onOpen(client) },
            pending && { id:'again', label:'Send the invite again', Icon:Send, onClick:() => sendAgain(client) },
            isManager && seats > 0 && !pending && { id:'seat', label:client.subscriptionIncluded ? 'Stop paying their plan' : 'Pay their Business plan', Icon:CreditCard, onClick:() => change(client, 'subscription', { included:!client.subscriptionIncluded }) },
            isManager && { id:'end', label:pending ? 'Cancel invite' : 'Disconnect', Icon:X, ask:pending ? 'Cancel this invite?' : `You lose sight of all orders from ${name}.`, onClick:() => change(client, 'revoke', {}) },
          ].filter(Boolean);
          return (
            <tr key={client.id} className="is-link" onClick={() => own.length > 0 && onOpen(client)} style={own.length ? undefined : { cursor:'default' }}>
              <td className="is-name"><span className="of-strong of-block">{name}</span>{name !== client.email && <span className="of-under">{client.email}</span>}</td>
              <td className="of-muted">{whClientLine(client, batches)}</td>
              <td>{own.length || <span className="of-muted">None</span>}</td>
              <td className={waiting ? 'of-strong' : 'of-muted'}>{waiting || 'None'}</td>
              {seats > 0 && <td className="of-muted">{client.subscriptionIncluded ? 'You pay' : 'No'}</td>}
              <td className="is-state"><span className={`of-status ${tone}`}>{word}</span></td>
              <td className="is-menu" onClick={event => event.stopPropagation()}>{menu.length > 0 && <OfMenu label={`More for ${name}`} items={menu}/>}</td>
              <td className="of-phone-only">{whClientLine(client, batches)}{waiting > 0 && `, ${waiting} to ship`}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </>
  );
};

// The popup shows the exact email the client gets, made by the server from the same template.
const WhInvitePopup = ({ me, onChanged, onClose }) => {
  const [emails, setEmails] = useState('');
  const [note, setNote] = useState('');
  const [letter, setLetter] = useState(null);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const canRename = ['owner', 'admin'].includes(me.role);
  const [naming, setNaming] = useState(canRename && !me.partner.nameChosen);
  const [name, setName] = useState(me.partner.name);
  const saveName = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const { ok, data } = await api('PUT', '/api/partner/setup', { name });
    if (ok) await onChanged();
    setBusy(false);
    setError(ok ? '' : data?.error || 'The name could not be saved.');
    if (ok) setNaming(false);
  };
  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      const { ok, data } = await api('POST', '/api/partner/clients/preview', { note });
      if (!current) return;
      setError(ok ? '' : data?.error || 'The preview could not load.');
      if (ok) setLetter(data);
    }, letter ? 400 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [note, me.partner.name]);
  const invite = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const { ok, data } = await api('POST', '/api/partner/clients', { emails, note });
    setBusy(false);
    setError(ok ? '' : data?.error || 'The invite could not be sent.');
    if (!ok) return;
    setResults(data.results || []);
    onChanged();
  };
  const sent = (results || []).filter(result => ['sent', 'resent'].includes(result.status));
  const failed = (results || []).filter(result => !sent.includes(result));
  return (
    <OfPopup title="Invite a client" onClose={onClose}>
      <div className="of-popup-head">
        <div className="of-row-text"><h2>{naming ? 'What is your warehouse called?' : !results ? 'Invite a client' : sent.length ? 'Invite sent' : 'Nothing was sent'}</h2></div>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      {naming ? (
        <form onSubmit={saveName} className="of-popup-body of-stack">
          <OfField label="Warehouse name"><input className="of-field" value={name} maxLength={120} autoFocus onFocus={event => event.target.select()} onChange={event => setName(event.target.value)}/></OfField>
          <p className="of-muted">Your clients see this name in the invite and in their dashboard. You can change it later in Settings.</p>
          {error && <p className="of-bad">{error}</p>}
          <div className="of-inline"><OfButton primary type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving' : 'Continue'}</OfButton></div>
        </form>
      ) : results ? (
        <div className="of-popup-body of-stack">
          {sent.length > 0 && <p>We emailed <span className="of-strong">{sent.map(result => result.email).join(', ')}</span>. They show as Connected here once they accept.</p>}
          {failed.map(result => <p key={result.email} className="of-warn">{result.email}: {result.message}</p>)}
          <div className="of-inline">
            <OfButton primary onClick={onClose}>Done</OfButton>
            <OfButton onClick={() => { setResults(null); setEmails(failed.map(result => result.email).join(', ')); }}>{sent.length ? 'Invite another' : 'Go back'}</OfButton>
          </div>
        </div>
      ) : (
        <div className="of-popup-body of-invite">
          <form onSubmit={invite} className="of-stack">
            <p>From <span className="of-strong">{me.partner.name}</span> {canRename && <OfLink onClick={() => { setName(me.partner.name); setError(''); setNaming(true); }}>Change name</OfLink>}</p>
            <OfField label="Client's email"><input className="of-field" value={emails} autoFocus placeholder="client@shop.com" onChange={event => setEmails(event.target.value)}/></OfField>
            <OfField label="Message (optional)"><textarea className="of-field" rows={4} maxLength={400} value={note} placeholder="Hi Ana, here is the invite we talked about." onChange={event => setNote(event.target.value)}/></OfField>
            {error && <p className="of-bad">{error}</p>}
            <div className="of-inline"><OfButton primary type="submit" Icon={Send} disabled={busy || !emails.trim()}>{busy ? 'Sending' : 'Send invite'}</OfButton></div>
            <p className="of-muted">For more than one client, put a comma between the emails. {me.summary.remaining < 10 && `You can add ${me.summary.remaining} more.`}</p>
          </form>
          <div className="of-letter">
            <p className="of-muted">What they get: <span className="of-strong">{letter?.subject}</span></p>
            <iframe title="Preview of the email" sandbox="" srcDoc={letter?.html || ''} tabIndex={-1}/>
          </div>
        </div>
      )}
    </OfPopup>
  );
};

const WhInviteButton = ({ me, onChanged }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <OfButton primary Icon={Send} onClick={() => setOpen(true)}>Invite a client</OfButton>
      {open && <WhInvitePopup me={me} onChanged={onChanged} onClose={() => setOpen(false)}/>}
    </>
  );
};

const WhClients = ({ me, clients, batches, orders, isManager, onChanged, onOpen }) => (
  <OfPage>
    <OfHead title="Clients" sub={clients.length ? '' : 'Invite a client by email. They accept, create an account, and are connected to you.'}><WhInviteButton me={me} onChanged={onChanged}/></OfHead>
    {clients.length > 0 && (
      <section className="of-section">
        <WhClientRows clients={clients} batches={batches} orders={orders} isManager={isManager} seats={me.summary.subscriptionSeatLimit} onChanged={onChanged} onOpen={onOpen}/>
        {me.summary.subscriptionSeatLimit > 0 && <p className="of-muted" style={{ paddingTop:10 }}>You can pay Omnifill Business for {ofPlural(me.summary.subscriptionSeatLimit, 'client')}. {me.summary.subscriptionSeatsRemaining} left.</p>}
      </section>
    )}
  </OfPage>
);

// ── Import format ──
// The page itself is shared with the sellers' File format: OfFormatPage in assets/dashboard/00b-file-format.js.
const WhFormat = ({ isManager, batches, orders, onNavigate, onOpenOrder, onChanged }) => {
  const [setup, setSetup] = useState(null);
  const [failed, setFailed] = useState(false);
  const entities = useWhEntities(orders, batches);
  const load = async () => {
    setFailed(false);
    const { ok, data } = await api('GET', '/api/partner/setup');
    if (ok) setSetup(data); else setFailed(true);
    return ok ? data : null;
  };
  const formatOf = data => ({ columns:data.format || data.defaultFormat, separator:data.separator });
  useEffect(() => { load(); }, []);
  if (!setup) return <OfPage><OfHead title="Import format"/><p className={failed ? 'of-bad' : 'of-muted'} style={{ paddingTop:18 }}>{failed ? <>Your format could not be loaded. Try again. <OfLink onClick={load}>Try again</OfLink></> : 'Loading'}</p></OfPage>;
  return (
    <OfFormatPage
      title="Import format" canEdit={isManager} fields={setup.fields} saved={formatOf(setup)}
      sub={isManager ? 'Set it once. Every client’s batch arrives like this.' : 'Every client’s batch arrives like this. Only an owner or admin can change it.'}
      savedText="Every client’s next download comes like this."
      onSave={async ({ columns, separator }) => {
        const { ok, data } = await api('PUT', '/api/partner/setup', { format:columns, separator });
        if (!ok) return { ok, error:data?.error };
        const next = await load();
        onChanged();
        return { ok, format:next && formatOf(next) };
      }}
      agent={{
        params:{ workspace:'warehouse', page:'format' }, entities, onNavigate:id => onNavigate(id), onDataChanged:onChanged,
        intro:<><b>Show me a file you import today</b>I copy its columns, their order, the separator and the date style.</>,
        onEntity:entity => (entity.type === 'order' ? onOpenOrder(entity.order) : onNavigate('orders', { tab:'all', search:entity.name })),
        onSettings:() => onNavigate('settings', { tab:'agent' }),
      }}
    />
  );
};


// ── Settings and help ──
// Any picture becomes a small square PNG: the white background turns transparent and the empty space around the symbol goes.
const whReadLogo = async file => {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const full = document.createElement('canvas');
    // An SVG can come without a size of its own.
    const [width, height] = [picture.naturalWidth || 600, picture.naturalHeight || 600];
    const large = 1200 / Math.max(width, height);
    const scale = file.type === 'image/svg+xml' ? large : Math.min(1, large);
    full.width = Math.max(1, Math.round(width * scale));
    full.height = Math.max(1, Math.round(height * scale));
    const from = full.getContext('2d', { willReadFrequently:true });
    from.drawImage(picture, 0, 0, full.width, full.height);
    const pixels = from.getImageData(0, 0, full.width, full.height);
    const { data } = pixels;
    // Only white that touches the edge is background. White inside the symbol stays.
    const seen = new Uint8Array(full.width * full.height);
    const next = [];
    const visit = (x, y) => {
      if (x < 0 || y < 0 || x >= full.width || y >= full.height || seen[y * full.width + x]) return;
      const at = (y * full.width + x) * 4;
      if (data[at + 3] >= 16 && (data[at] <= 244 || data[at + 1] <= 244 || data[at + 2] <= 244)) return;
      seen[y * full.width + x] = 1;
      data[at + 3] = 0;
      next.push(x, y);
    };
    for (let x = 0; x < full.width; x += 1) { visit(x, 0); visit(x, full.height - 1); }
    for (let y = 0; y < full.height; y += 1) { visit(0, y); visit(full.width - 1, y); }
    while (next.length) {
      const [y, x] = [next.pop(), next.pop()];
      visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1);
    }
    from.putImageData(pixels, 0, 0);
    let [left, top, right, bottom] = [full.width, full.height, -1, -1];
    for (let y = 0; y < full.height; y += 1) {
      for (let x = 0; x < full.width; x += 1) {
        if (data[(y * full.width + x) * 4 + 3] < 16) continue;
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) return { error:'This logo is white, so nobody would see it on a white page. Upload a version in colour.' };
    const [cutWidth, cutHeight] = [right - left + 1, bottom - top + 1];
    const square = (a, b) => Math.max(a, b) / Math.min(a, b) <= 1.6;
    if (!square(cutWidth, cutHeight)) return { error:'This logo is too wide or too tall. Upload only its symbol, without the name.' };
    const side = Math.max(cutWidth, cutHeight);
    const small = document.createElement('canvas');
    small.width = small.height = Math.min(192, side);
    const fit = small.width / side;
    const to = small.getContext('2d');
    to.imageSmoothingQuality = 'high';
    to.drawImage(full, left, top, cutWidth, cutHeight, ((side - cutWidth) / 2) * fit, ((side - cutHeight) / 2) * fit, cutWidth * fit, cutHeight * fit);
    return { logo:small.toDataURL('image/png') };
  } catch {
    return { error:'This file could not be read as a picture. Try a PNG, JPG, WebP or SVG file.' };
  } finally {
    URL.revokeObjectURL(url);
  }
};

const WhSettings = ({ me, startTab, isManager, user, onUserChange, onChanged }) => {
  const [tab, setTab] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('billing') || params.get('tab') === 'plan' || startTab === 'plan' ? 'plan' : startTab === 'agent' ? 'agent' : 'workspace';
  });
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
  const uploadLogo = async file => {
    if (!file) return;
    const { logo, error } = await whReadLogo(file);
    if (error) { setMessage(['of-bad', error]); return; }
    run('PUT', '/api/partner/setup', { logo }, 'Logo saved.', onChanged);
  };
  return (
    <OfPage>
      <OfHead title="Settings"/>
      <OfTabs label="Settings" active={tab} onChange={setTab} tabs={[{ id:'workspace', label:'Workspace' }, { id:'plan', label:'Plan' }, { id:'agent', label:'Ops Agent' }, { id:'account', label:'Account' }]}/>
      {tab === 'plan' && typeof WhPlan === 'function' && <WhPlan isManager={isManager}/>}
      {tab === 'agent' && <WhAgentMemory/>}
      {!['plan', 'agent'].includes(tab) && message && <p className={message[0]} role="status" style={{ paddingTop:16 }}>{message[1]}</p>}
      {tab === 'workspace' && <><section className="of-section">
        <h2>Warehouse name</h2>
        <form className="of-inline" onSubmit={event => { event.preventDefault(); run('PUT', '/api/partner/setup', { name }, 'Name saved.', onChanged); }}>
          <input className="of-field is-grow" style={{ maxWidth:420 }} aria-label="Warehouse name" maxLength={120} disabled={!isManager} value={name} onChange={event => setName(event.target.value)}/>
          {isManager && <OfButton type="submit" disabled={busy || !name.trim() || name.trim() === me.partner.name}>Save</OfButton>}
        </form>
        <p className="of-muted" style={{ paddingTop:8 }}>Your clients see it in invites and in their dashboard.</p>
      </section>
      <section className="of-section">
        <h2>Logo</h2>
        {me.partner.logo && <div className="of-logo-preview"><OfWarehouse {...me.partner}/></div>}
        {isManager && (
          <div className="of-inline is-wide">
            <label className="of-btn of-file"><Upload size={16} strokeWidth={1.8}/>{me.partner.logo ? 'Change logo' : 'Upload logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={busy} onChange={event => { uploadLogo(event.target.files?.[0]); event.target.value = ''; }}/></label>
            {me.partner.logo && <OfConfirm label="Remove" question="Remove the logo?" yes="Remove" disabled={busy} onConfirm={() => run('PUT', '/api/partner/setup', { logo:null }, 'Logo removed.', onChanged)}/>}
          </div>
        )}
        <p className="of-muted" style={{ paddingTop:8 }}>{me.partner.logo ? 'Your clients see it like this next to your name.' : 'Only the symbol, without the name, best with a transparent background. Your clients see it next to your name.'}</p>
      </section>
      <section className="of-section">
        <h2>Team</h2>
        {(team || []).map(person => (
          <OfRow key={person.id} compact title={person.email} detail={{ owner:'Owner', admin:'Admin', staff:'Can work on orders and invite clients' }[person.role]}>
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
      </section></>}
      {tab === 'account' && <section className="of-section">
        <h2>Your sign-in</h2>
        <OfRow title="Email" detail={user.email}><span className={user.emailVerified ? 'of-ok' : 'of-warn'}>{user.emailVerified ? 'Confirmed' : 'Not confirmed'}</span></OfRow>
        <OfRow title="Password" detail={user.passwordConfigured ? 'You can sign in with your email and password.' : 'You sign in with Google.'}/>
        <TwoFactorSettingsPanel user={user} onUserChange={onUserChange}/>
      </section>}
    </OfPage>
  );
};

const WhHelp = () => (
  <OfPage>
    <OfHead title="Help"/>
    <section className="of-section">
      <a className="of-row" href={WH_DOCS_URL} target="_blank" rel="noreferrer"><BookOpen size={20} strokeWidth={1.8}/><span className="of-row-text"><span className="of-strong of-block">Guide for warehouses</span><span className="of-muted">Batches, import format, tracking numbers, problems and Ops Agent</span></span><ExternalLink size={18} strokeWidth={1.8}/></a>
      <a className="of-row" href="mailto:contact@omnifill.net"><MessageSquare size={20} strokeWidth={1.8}/><span className="of-row-text"><span className="of-strong of-block">Write to us</span><span className="of-muted">contact@omnifill.net</span></span></a>
    </section>
  </OfPage>
);

// ── Home ──
const whTime = value => new Date(`${String(value || '').replace(' ', 'T')}Z`).getTime();
const whWithin = (value, days) => whTime(value) > Date.now() - days * 86400000;

const WhComingIn = ({ incoming, onNavigate }) => (incoming.length === 0 ? null : (
  <section className="of-section">
    <div className="of-section-head"><h2>Coming in from your clients’ stores</h2><OfLink onClick={() => onNavigate('orders', { tab:'incoming' })}>{incoming.length > 5 ? `All ${incoming.length}` : 'Open'}</OfLink></div>
    <WhIncomingTable incoming={incoming.slice(0, 5)}/>
  </section>
));

const WhHome = ({ me, isManager, onChanged, clients, batches, orders, incoming, work, onNavigate, onOpenOrder }) => {
  const fresh = batches.filter(batch => !batch.downloadedAt);
  const toShip = orders.filter(order => order.shipState === 'to_ship');
  const problems = orders.filter(order => order.shipState === 'problem');
  const shippedWeek = orders.filter(order => order.shipState === 'shipped' && whWithin(order.shippedAt, 7));
  const fixed = orders.filter(order => order.fixed);

  const seePlans = <OfButton onClick={() => onNavigate('settings', { tab:'plan' })}>See plans</OfButton>;
  if (!batches.length) {
    const step = (done, title, detail, action) => (
      <OfRow Icon={done ? Check : ChevronRight} title={title} detail={detail}>{done ? <span className="of-ok">Done</span> : action}</OfRow>
    );
    return (
      <OfPage>
        <OfHead title="Welcome" sub="Your clients send batches here. You download them in your own import format."/>
        <WhNotice work={work}/>
        <section className="of-section">
          {step(me.formatSet, 'Set your import format', isManager ? 'Upload a file you import today and Ops Agent copies its format.' : 'An owner or admin of your workspace sets this.', isManager && <OfButton onClick={() => onNavigate('format')}>Set format</OfButton>)}
          {step(clients.some(client => client.linked), 'Invite a client', clients.length ? 'Invited. They accept from the email and are connected.' : 'They get an email, accept, and are connected.', clients.length ? <OfButton onClick={() => onNavigate('clients')}>See clients</OfButton> : <WhInviteButton me={me} onChanged={onChanged}/>)}
          <OfRow Icon={me.receives ? Check : ChevronRight} title="Choose your plan" detail="Your clients can send you orders as soon as it starts.">{me.receives ? <span className="of-ok">Done</span> : seePlans}</OfRow>
          {step(false, 'Download the first batch', 'It appears here the moment they send it.')}
        </section>
        <WhComingIn incoming={incoming} onNavigate={onNavigate}/>
      </OfPage>
    );
  }
  const goTo = tab => () => onNavigate('orders', { tab });
  return (
    <OfPage>
      <OfHead title={fresh.length ? `${ofPlural(fresh.length, 'new batch', 'new batches')} to pick up` : toShip.length ? `${ofPlural(toShip.length, 'order')} to ship` : 'All shipped'}><WhInviteButton me={me} onChanged={onChanged}/></OfHead>
      <WhNotice work={work}/>
      {!me.receives && <OfRow Icon={AlertTriangle} title="Your plan has ended" detail="Your clients cannot send you new orders. The ones you have stay here.">{seePlans}</OfRow>}
      <OfStats items={[
        { label:'Coming in', value:incoming.length, note:'from clients’ stores', onClick:goTo('incoming') },
        { label:'To ship', value:toShip.length, note:`for ${ofPlural(new Set(toShip.map(order => order.clientUserId)).size, 'client')}`, onClick:goTo('to_ship') },
        { label:'New batches', value:fresh.length, note:fresh.length ? 'not downloaded yet' : 'all downloaded', onClick:() => onNavigate('batches') },
        { label:'Shipped', value:shippedWeek.length, note:'in the last 7 days', onClick:goTo('shipped') },
        { label:'With the client', value:problems.length, note:problems.length ? 'waiting for a fix' : 'no problems', tone:problems.length ? 'of-warn' : '', onClick:goTo('problem') },
      ]}/>
      <section className="of-section">
        <div className="of-section-head"><h2>{fresh.length ? 'New batches' : 'Last batches'}</h2>{batches.length > 3 && <OfLink onClick={() => onNavigate('batches')}>All batches</OfLink>}</div>
        {(fresh.length ? fresh : batches.slice(0, 3)).map(batch => <WhBatch key={batch.id} batch={batch} orders={orders} work={work} onOpenOrder={onOpenOrder}/>)}
      </section>
      <WhComingIn incoming={incoming} onNavigate={onNavigate}/>
      {fixed.length > 0 && (
        <section className="of-section">
          <h2>Fixed by the client</h2>
          <WhOrderTable orders={fixed} work={work} onOpen={onOpenOrder}/>
        </section>
      )}
      <section className="of-section">
        <div className="of-section-head"><h2>{toShip.length ? 'Next to ship' : 'Latest orders'}</h2><OfLink onClick={goTo(toShip.length ? 'to_ship' : 'all')}>All orders</OfLink></div>
        <WhOrderTable orders={toShip.length ? [...toShip].reverse().slice(0, 8) : orders.slice(0, 8)} work={work} onOpen={onOpenOrder}/>
      </section>
    </OfPage>
  );
};

// ── Analytics ──
const WhAnalytics = ({ orders }) => {
  const [range, setRange] = useState('30');
  const pictures = React.useContext(WhPictures);
  const inRange = value => range === 'all' || whWithin(value, Number(range));
  const received = useMemo(() => orders.filter(order => inRange(order.sentAt)), [orders, range]);
  const shipped = orders.filter(order => order.shippedAt && inRange(order.shippedAt));
  const daily = useMemo(() => {
    const byDay = new Map();
    received.forEach(order => { const day = order.sentAt.slice(0, 10); byDay.set(day, (byDay.get(day) || 0) + 1); });
    const first = range === 'all' ? [...byDay.keys()].sort()[0] : new Date(Date.now() - Number(range) * 86400000).toISOString().slice(0, 10);
    const days = [];
    for (let time = whTime(first); time <= Date.now(); time += 86400000) {
      const date = new Date(time).toISOString().slice(0, 10);
      days.push({ date, value:byDay.get(date) || 0 });
    }
    return days;
  }, [received, range]);
  const ranked = entries => {
    const rows = new Map();
    entries.forEach(({ id, amount = 1, ...row }) => rows.set(id, { id, ...row, value:(rows.get(id)?.value || 0) + amount }));
    return [...rows.values()].sort((a, b) => b.value - a.value);
  };
  const days = shipped.length ? shipped.reduce((sum, order) => sum + Math.max(0, whTime(order.shippedAt) - whTime(order.sentAt)), 0) / shipped.length / 86400000 : 0;
  const parcels = received.flatMap(order => order.items.map(item => ({ order, item })));
  return (
    <OfPage>
      <OfHead title="Analytics">
        <select className="of-field is-medium" aria-label="Period" value={range} onChange={event => setRange(event.target.value)}>
          {[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </OfHead>
      {received.length === 0 ? <p className="of-muted" style={{ padding:'28px 0' }}>No orders in this period.</p> : (
        <>
          <OfStats items={[
            { label:'Orders received', value:received.length },
            { label:'Orders shipped', value:shipped.length },
            { label:'Items to pack', value:parcels.reduce((sum, { item }) => sum + whQuantity(item), 0) },
            { label:'Time to ship', value:!shipped.length ? 'Not yet' : days < 1 ? 'Under a day' : `${days.toFixed(1)} days`, note:'on average' },
          ]}/>
          <section className="of-section"><h2>Orders per day</h2><ReportChart rows={daily} metric="orders"/></section>
          <div className="of-columns">
            <section className="of-section"><h2>By client</h2><ReportBars rows={ranked(received.map(order => ({ id:order.clientUserId, name:order.client })))}/></section>
            <section className="of-section"><h2>By country</h2><ReportBars rows={ranked(received.map(order => ({ id:order.country || 'none', name:order.country ? countryDisplayName(order.country) : 'No country', icon:<OfFlag country={order.country}/> })))}/></section>
          </div>
          <section className="of-section"><h2>Items by product</h2><ReportBars rows={ranked(parcels.map(({ order, item }) => ({ id:`${order.clientUserId}:${item.sku || item.name}`, name:item.name || item.sku, amount:whQuantity(item), icon:<ProductThumb src={pictures[item.productId]} size={24}/> })))}/></section>
        </>
      )}
    </OfPage>
  );
};

// ── First visit: no workspace yet ──
const WhCreate = ({ auth, onCreated }) => {
  const SharedAuthScreen = window.OmnifillAuthScreen;
  const create = async name => {
    const { ok, data } = await api('POST', '/api/partner/workspace', { name });
    if (!ok) return { error:data?.error || 'The workspace could not be created. Try again.' };
    await onCreated();
    return {};
  };
  return <SharedAuthScreen portal="partner" workspaceFor={auth.user.email} onCreateWorkspace={create} onSwitchAccount={auth.logout}/>;
};

// ── Frame ──
const WhShell = ({ auth }) => {
  const [screen, setScreen] = useState(whScreenFromPath);
  const [me, setMe] = useState(null);
  const [blocked, setBlocked] = useState('');
  const [clients, setClients] = useState([]);
  const [data, setData] = useState({ batches:[], orders:[], incoming:[] });
  const [client, setClient] = useState('');
  const [target, setTarget] = useState(null);
  const [opened, setOpened] = useState(null);
  const [pictures, setPictures] = useState({});
  const [mobileOpen, setMobileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState({ error:'', notice:'', undo:null });
  const contentRef = useRef(null);
  // Set by a page with unsaved changes: its save. Leaving that page asks first.
  const [leaving, setLeaving] = useState(null);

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
    const timer = window.setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 30000);
    const onPop = () => {
      const id = whScreenFromPath();
      if (ofUnsaved.save && id !== 'format') { window.history.pushState({}, '', '/format'); setLeaving({ id, next:null }); return; }
      setScreen(id);
    };
    window.addEventListener('popstate', onPop);
    return () => { window.clearInterval(timer); window.removeEventListener('popstate', onPop); };
  }, []);

  const orderCount = data.orders.length + data.incoming.length;
  useEffect(() => {
    if (orderCount) api('GET', '/api/partner/pictures').then(({ ok, data:body }) => { if (ok) setPictures(body.pictures); }).catch(() => {});
  }, [orderCount]);

  const navigate = (id, next = null) => {
    if (ofUnsaved.save && id !== screen) { setMobileOpen(false); setLeaving({ id, next }); return; }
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

  if (blocked === 'access' && !me) return <WhCreate auth={auth} onCreated={load}/>;
  if (blocked && !me) {
    return (
      <OfPage>
        <div className="of-stack is-narrow">
          <h1>The page could not load</h1>
          <p>Check your connection and try again.</p>
          <div className="of-inline is-wide">
            <OfButton Icon={RefreshCw} onClick={() => load().catch(() => {})}>Try again</OfButton>
            <OfLink Icon={LogOut} onClick={auth.logout}>Sign out</OfLink>
          </div>
        </div>
      </OfPage>
    );
  }
  if (!me) return <WhLoading/>;

  const names = [...new Map([...data.batches, ...data.incoming].map(batch => [String(batch.clientUserId), batch.client])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const mine = list => (client ? list.filter(item => String(item.clientUserId) === client) : list);
  const batches = mine(data.batches);
  const orders = mine(data.orders);
  const incoming = mine(data.incoming);
  const isManager = ['owner', 'admin'].includes(me.role);
  const openOrder = (order, panel = '') => { setNote({ error:'', notice:'', undo:null }); setOpened({ key:whOrderKey(order), panel }); };
  const shown = opened && data.orders.find(order => whOrderKey(order) === opened.key);
  const openClient = item => { setClient(String(item.userId)); navigate('orders', { tab:'all' }); };
  const content = {
    home:() => <WhHome me={me} isManager={isManager} onChanged={load} clients={clients} batches={batches} orders={orders} incoming={incoming} work={work} onNavigate={navigate} onOpenOrder={openOrder}/>,
    batches:() => <WhBatches batches={batches} orders={orders} work={work} onOpenOrder={openOrder}/>,
    orders:() => <WhOrders key={client} orders={orders} incoming={incoming} work={work} target={target} clearTarget={() => setTarget(null)} onOpen={openOrder}/>,
    clients:() => <WhClients me={me} clients={clients} batches={data.batches} orders={data.orders} isManager={isManager} onChanged={load} onOpen={openClient}/>,
    analytics:() => <WhAnalytics orders={orders}/>,
    'ops-agent':() => <WhAgent batches={data.batches} orders={data.orders} onNavigate={navigate} onOpenOrder={openOrder} onChanged={load}/>,
    format:() => <WhFormat isManager={isManager} batches={data.batches} orders={data.orders} onNavigate={navigate} onOpenOrder={openOrder} onChanged={load}/>,
    settings:() => <WhSettings key={me.partner.name} me={me} startTab={target?.tab} isManager={isManager} user={auth.user} onUserChange={auth.refreshAuth} onChanged={load}/>,
    help:() => <WhHelp/>,
  }[screen];
  const newBatches = data.batches.filter(batch => !batch.downloadedAt).length;
  const toShip = data.orders.filter(order => order.shipState === 'to_ship').length;

  return (
    <WhPictures.Provider value={pictures}>
      <OfFrame
        side="warehouse" title={WH_SCREENS.find(item => item.id === screen).label} contentRef={contentRef} mobileOpen={mobileOpen} onMobile={setMobileOpen}
        top={<><span>{me.partner.name}</span><button type="button" onClick={() => navigate('orders', { tab:'to_ship' })}>{toShip} to ship</button></>}
        sidebar={(
          <OfSidebar brand={<WhBrand/>} nav={WH_NAV} foot={WH_NAV_FOOT} screen={screen} onNavigate={id => navigate(id)} user={auth.user} onLogout={auth.logout} mobileOpen={mobileOpen}
            counts={{ batches:[newBatches, ofPlural(newBatches, 'new batch', 'new batches')] }}>
            {names.length > 1 && (
              <select className="of-side-select" aria-label="Client" value={client} onChange={event => setClient(event.target.value)}>
                <option value="">All clients</option>
                {names.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            )}
          </OfSidebar>
        )}
      >{content()}</OfFrame>
      {leaving && <OfLeavePopup onStay={() => setLeaving(null)} onLeave={() => { setLeaving(null); navigate(leaving.id, leaving.next); }}/>}
      {shown && <WhOrderPopup key={`${opened.key}${opened.panel}`} order={shown} start={opened.panel} work={work} onClose={() => setOpened(null)}/>}
    </WhPictures.Provider>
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
