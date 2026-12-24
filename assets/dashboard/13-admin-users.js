// ─── ADMIN: SELLERS ────────────────────────────────────────────
const ADMIN_PLANS = {
  free:['Free', 'is-ignored'], trial:['Free trial', 'is-sent'], pro_monthly:['Business, monthly', 'is-ready'], pro_yearly:['Business, yearly', 'is-ready'],
  referred:['Free access', 'is-ready'], custom:['Business, custom', 'is-ready'], past_due:['Payment overdue', 'is-review'], cancelled:['Cancelled', 'is-ignored'],
};
const adminPlanOf = user => {
  const sub = user.subscription;
  if (!sub) return 'free';
  if (sub.status === 'trialing' || sub.plan === 'trial') return 'trial';
  if (sub.plan === 'custom') return 'custom';
  if (sub.plan === 'referred') return 'referred';
  if (sub.status === 'past_due') return 'past_due';
  if (['cancelled', 'expired'].includes(sub.status)) return 'cancelled';
  return sub.plan === 'yearly' ? 'pro_yearly' : 'pro_monthly';
};
const AdminPlan = ({ user }) => {
  const [word, tone] = ADMIN_PLANS[adminPlanOf(user)];
  return <span className={`of-status ${tone}`}>{word}</span>;
};
// Far-off dates stand for "no end".
const adminUntil = user => {
  const end = user.subscription?.currentPeriodEnd;
  return !end || adminPlanOf(user) === 'free' ? '' : end > '2090' ? 'No end' : ofDate(end);
};
const adminShops = user => Object.entries(user.integrations || {}).filter(([, on]) => on).map(([id]) => id);

const AdminUserTable = ({ users, onOpen }) => (
  <table className="of-table is-orders is-plain">
    <thead><tr><th>Account</th><th>Connected</th><th>Orders</th><th>Last order</th><th>Last sign-in</th><th>Joined</th><th>Plan until</th><th className="is-state">Plan</th></tr></thead>
    <tbody>{users.map(user => (
      <tr key={user.id} className="is-link" onClick={() => onOpen(user)}>
        <td className="is-name"><button type="button" className="of-name is-cut is-wide" onClick={event => { event.stopPropagation(); onOpen(user); }}>{user.email}{user.isAdmin && <span className="of-muted of-beside">Admin</span>}</button></td>
        <td><span className="of-inline is-line">{adminShops(user).map(id => <OfSourceLogo key={id} source={id}/>)}{!adminShops(user).length && <span className="of-muted">Nothing</span>}</span></td>
        <td>{user.orderCount ? user.orderCount.toLocaleString('en-US') : <span className="of-muted">None</span>}</td>
        <td className="of-muted is-line">{ofDate(user.lastOrderAt) || 'Never'}</td>
        <td className="of-muted is-line">{ofDate(user.lastSessionAt) || 'Not lately'}</td>
        <td className="of-muted is-line">{ofDate(user.createdAt)}</td>
        <td className="of-muted is-line">{adminUntil(user)}</td>
        <td className="is-state"><AdminPlan user={user}/></td>
        <td className="of-phone-only">{ofPlural(user.orderCount || 0, 'order')}, joined {ofDate(user.createdAt)}</td>
      </tr>
    ))}</tbody>
  </table>
);

const AdminUserPopup = ({ user, onClose, onSaved }) => {
  const [type, setType] = useState(adminPlanOf(user));
  const [until, setUntil] = useState(user.subscription?.currentPeriodEnd || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sub = user.subscription;
  const changed = type !== adminPlanOf(user) || (type !== 'free' && until !== (sub?.currentPeriodEnd || ''));
  const save = async event => {
    event.preventDefault();
    setBusy(true);
    const { ok, data } = await api('PATCH', `/api/admin/users/${user.id}/subscription`, { type, currentPeriodEnd:until });
    setBusy(false);
    if (!ok) { setError(data?.error || 'The plan could not be saved.'); return; }
    onSaved(`Plan of ${user.email} saved.`);
  };
  return (
    <OfPopup title={user.email} onClose={onClose}>
      <div className="of-popup-head">
        <div className="of-row-text"><h2 className="of-break">{user.email}</h2><p className="of-muted">Joined {ofDate(user.createdAt)}{user.isAdmin && ', admin'}</p></div>
        <AdminPlan user={user}/>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      <div className="of-popup-body">
        <div className="of-details">
          <div className="of-columns">
            <div>
              <h3>Use</h3>
              <div>{ofPlural(user.orderCount || 0, 'order')}{user.lastOrderAt && `, the last on ${ofDate(user.lastOrderAt)}`}</div>
              <div>{user.activeSessions ? `Signed in on ${ofPlural(user.activeSessions, 'device')}` : 'Not signed in anywhere'}</div>
              <div className="of-inline" style={{ paddingTop:8 }}>{adminShops(user).map(id => <OfSourceLogo key={id} source={id}/>)}{!adminShops(user).length && <span className="of-muted">No shop connected</span>}</div>
            </div>
            <div>
              <h3>Payment</h3>
              <div>{{ stripe:'Pays by card through Stripe', referral:`Paid by ${sub?.partnerName || 'a warehouse'}`, manual:'Set by hand' }[sub?.billingSource] || 'Pays nothing'}</div>
              {sub?.subscribedAt && <div>Since {ofDate(sub.subscribedAt)}</div>}
              {sub?.stripeSubscriptionId && <div className="of-muted of-break">{sub.stripeSubscriptionId}</div>}
            </div>
          </div>
          <form className="of-stack of-history" onSubmit={save} style={{ display:'grid', gap:14 }}>
            <h3>Change the plan</h3>
            <span className="of-inline">
              <select className="of-field is-grow" aria-label="Plan" value={type} onChange={event => setType(event.target.value)}>{Object.entries(ADMIN_PLANS).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}</select>
              {type !== 'free' && <input className="of-field is-medium" type="date" aria-label="Until" title="Until" value={until} onChange={event => setUntil(event.target.value)}/>}
              <OfButton primary type="submit" disabled={busy || !changed}>{busy ? 'Saving' : 'Save'}</OfButton>
            </span>
            {sub?.billingSource === 'stripe' && changed && <span className="of-warn">This account pays through Stripe. Changing it here does not change what Stripe charges.</span>}
            {error && <span className="of-bad" role="alert">{error}</span>}
          </form>
          <a className="of-link" style={{ justifySelf:'start' }} href={`mailto:${user.email}`}><Mail size={16} strokeWidth={1.8}/>Write an email</a>
        </div>
      </div>
    </OfPopup>
  );
};

const AdminUsersScreen = () => {
  const [users, setUsers] = useState(null);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const load = async () => {
    const { ok, data } = await api('GET', '/api/admin/users');
    if (ok) setUsers(data.users);
    setError(ok ? '' : data?.error || 'The accounts could not be loaded.');
  };
  useEffect(() => { load(); }, []);

  const word = query.trim().toLowerCase();
  const found = (users || []).filter(user => user.email.toLowerCase().includes(word));
  const groups = {
    all:() => true,
    paying:user => ['pro_monthly', 'pro_yearly', 'referred', 'custom'].includes(adminPlanOf(user)),
    trial:user => adminPlanOf(user) === 'trial',
    free:user => ['free', 'cancelled'].includes(adminPlanOf(user)),
    past_due:user => adminPlanOf(user) === 'past_due',
  };
  const rows = found.filter(groups[tab]);
  return (
    <OfPage>
      <OfHead title="Sellers">
        <input className="of-field is-medium" type="search" placeholder="Search by email" aria-label="Search by email" value={query} onChange={event => setQuery(event.target.value)}/>
      </OfHead>
      <OfTabs label="Sellers" active={tab} onChange={setTab} tabs={[
        ['all', 'All'], ['paying', 'Business'], ['trial', 'Free trial'], ['free', 'Free'], ['past_due', 'Payment overdue'],
      ].map(([id, label]) => ({ id, label, count:found.filter(groups[id]).length, warn:id === 'past_due' }))}/>
      {notice && <p className="of-notice of-ok" role="status">{notice}</p>}
      {error && <p className="of-notice of-bad" role="alert">{error}</p>}
      {users && (rows.length ? <AdminUserTable users={rows} onOpen={setOpen}/> : <p className="of-muted" style={{ padding:'28px 0' }}>Nobody here.</p>)}
      {open && <AdminUserPopup user={open} onClose={() => setOpen(null)} onSaved={text => { setOpen(null); setNotice(text); load(); }}/>}
    </OfPage>
  );
};

// ─── ADMIN: WAREHOUSES ─────────────────────────────────────────
const ADMIN_ROLES = [['owner', 'Owner'], ['admin', 'Admin'], ['staff', 'Staff']];
const adminNumber = (value, least) => Math.max(least, Math.min(500, Number.parseInt(value, 10) || least));

const AdminWarehousePopup = ({ partner, onClose, onChanged }) => {
  const [form, setForm] = useState({ name:partner.name, status:partner.status, clientLimit:partner.clientLimit, subscriptionSeatLimit:partner.subscriptionSeatLimit });
  const [person, setPerson] = useState({ email:'', role:'staff' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const run = async (method, path, body, done) => {
    setBusy(true);
    const { ok, data } = await api(method, `/api/admin/partners/${partner.id}${path}`, body);
    setBusy(false);
    setMessage(ok ? ['of-ok', done] : ['of-bad', data?.error || 'That did not work. Try again.']);
    if (ok) await onChanged();
    return ok;
  };
  const dirty = Object.keys(form).some(key => String(form[key]) !== String(partner[key]));
  const set = key => event => setForm(current => ({ ...current, [key]:event.target.value }));
  const save = event => {
    event.preventDefault();
    run('PATCH', '', { ...form, clientLimit:adminNumber(form.clientLimit, 1), subscriptionSeatLimit:adminNumber(form.subscriptionSeatLimit, 0) }, 'Saved.');
  };
  const add = async event => {
    event.preventDefault();
    if (await run('POST', '/users', person, `${person.email} can sign in to this warehouse now.`)) setPerson({ email:'', role:'staff' });
  };
  return (
    <OfPopup title={partner.name} onClose={onClose}>
      <div className="of-popup-head">
        <div className="of-row-text"><h2><OfWarehouse {...partner}/></h2><p className="of-muted">Since {ofDate(partner.createdAt)}, {ofPlural(partner.activeClients, 'client')}{partner.pendingClients > 0 && ` and ${partner.pendingClients} invited`}</p></div>
        <AdminWarehouseStatus partner={partner}/>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      <div className="of-popup-body">
        <div className="of-details">
          <form className="of-stack" onSubmit={save}>
            <div className="of-fields">
              <OfField label="Name"><input className="of-field" value={form.name} onChange={set('name')}/></OfField>
              <OfField label="Workspace"><select className="of-field" value={form.status} onChange={set('status')}><option value="active">Open</option><option value="inactive">Closed</option></select></OfField>
              <OfField label="Clients it can invite"><input className="of-field" type="number" min="1" max="500" value={form.clientLimit} onChange={set('clientLimit')}/></OfField>
              <OfField label="Business plans it can give"><input className="of-field" type="number" min="0" max="500" value={form.subscriptionSeatLimit} onChange={set('subscriptionSeatLimit')}/></OfField>
            </div>
            <div><OfButton primary type="submit" disabled={busy || !dirty || !form.name.trim()}>Save</OfButton></div>
          </form>
          <div>
            <h3 style={{ paddingBottom:6 }}>People</h3>
            {partner.users.map(user => (
              <div key={user.userId} className="of-row is-compact">
                <span className="of-row-text of-break">{user.email}</span>
                <select className="of-field" aria-label={`Role of ${user.email}`} disabled={busy} value={user.role} onChange={event => run('POST', '/users', { email:user.email, role:event.target.value }, 'Role saved.')}>{ADMIN_ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
                <OfMenu label={`More for ${user.email}`} items={[{ id:'remove', label:'Remove', Icon:Trash2, ask:`Remove ${user.email} from this warehouse?`, onClick:() => run('DELETE', `/users/${user.userId}`, undefined, 'Removed.') }]}/>
              </div>
            ))}
            <form className="of-inline" style={{ paddingTop:12, borderTop:'1px solid var(--line)' }} onSubmit={add}>
              <input className="of-field is-grow" type="email" aria-label="Email" placeholder="Email of an Omnifill account" value={person.email} onChange={event => setPerson({ ...person, email:event.target.value })}/>
              <select className="of-field" aria-label="Role" value={person.role} onChange={event => setPerson({ ...person, role:event.target.value })}>{ADMIN_ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
              <OfButton type="submit" Icon={Plus} disabled={busy || !person.email.trim()}>Add</OfButton>
            </form>
          </div>
          {message && <p className={message[0]} role="status">{message[1]}</p>}
        </div>
      </div>
    </OfPopup>
  );
};
const AdminWarehouseStatus = ({ partner }) => <span className={`of-status ${partner.status === 'active' ? 'is-ready' : 'is-ignored'}`}>{partner.status === 'active' ? 'Open' : 'Closed'}</span>;

const AdminNewWarehouse = ({ onClose, onMade }) => {
  const [form, setForm] = useState({ name:'', ownerEmail:'', clientLimit:20, subscriptionSeatLimit:0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = key => event => setForm(current => ({ ...current, [key]:event.target.value }));
  const save = async event => {
    event.preventDefault();
    setBusy(true);
    const { ok, data } = await api('POST', '/api/admin/partners', { ...form, clientLimit:adminNumber(form.clientLimit, 1), subscriptionSeatLimit:adminNumber(form.subscriptionSeatLimit, 0) });
    setBusy(false);
    if (!ok) { setError(data?.error || 'The warehouse could not be added.'); return; }
    onMade(`${form.name} is ready. ${form.ownerEmail} can sign in at partner.omnifill.net.`);
  };
  return (
    <OfPopup title="Add a warehouse" onClose={onClose}>
      <div className="of-popup-head"><h2 className="of-row-text">Add a warehouse</h2><button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button></div>
      <form className="of-popup-body of-stack" onSubmit={save}>
        <div className="of-fields">
          <OfField label="Name"><input className="of-field" autoFocus value={form.name} onChange={set('name')}/></OfField>
          <OfField label="Owner’s email"><input className="of-field" type="email" value={form.ownerEmail} onChange={set('ownerEmail')}/></OfField>
          <OfField label="Clients it can invite"><input className="of-field" type="number" min="1" max="500" value={form.clientLimit} onChange={set('clientLimit')}/></OfField>
          <OfField label="Business plans it can give"><input className="of-field" type="number" min="0" max="500" value={form.subscriptionSeatLimit} onChange={set('subscriptionSeatLimit')}/></OfField>
        </div>
        <p className="of-muted">The owner needs an Omnifill account with that email first.</p>
        {error && <p className="of-bad" role="alert">{error}</p>}
        <div><OfButton primary type="submit" disabled={busy || !form.name.trim() || !form.ownerEmail.trim()}>{busy ? 'Adding' : 'Add'}</OfButton></div>
      </form>
    </OfPopup>
  );
};

const AdminPartnersScreen = () => {
  const [partners, setPartners] = useState(null);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const load = async () => {
    const { ok, data } = await api('GET', '/api/admin/partners');
    if (ok) setPartners(data.partners);
    setError(ok ? '' : data?.error || 'The warehouses could not be loaded.');
  };
  useEffect(() => { load(); }, []);

  const word = query.trim().toLowerCase();
  const rows = (partners || []).filter(partner => [partner.name, ...partner.users.map(user => user.email)].join(' ').toLowerCase().includes(word));
  const open = (partners || []).find(partner => partner.id === openId);
  return (
    <OfPage>
      <OfHead title="Warehouses">
        <input className="of-field is-medium" type="search" placeholder="Search" aria-label="Search warehouses" value={query} onChange={event => setQuery(event.target.value)}/>
        <OfButton primary Icon={Plus} onClick={() => setAdding(true)}>Add a warehouse</OfButton>
      </OfHead>
      {notice && <p className="of-notice of-ok" role="status">{notice}</p>}
      {error && <p className="of-notice of-bad" role="alert">{error}</p>}
      {partners && (rows.length === 0 ? <p className="of-muted" style={{ padding:'28px 0' }}>{word ? 'No warehouse matches that search.' : 'No warehouses yet.'}</p> : (
        <table className="of-table is-orders is-plain">
          <thead><tr><th>Warehouse</th><th>Clients</th><th>Business plans given</th><th>People</th><th>Since</th><th className="is-state">Workspace</th></tr></thead>
          <tbody>{rows.map(partner => (
            <tr key={partner.id} className="is-link" onClick={() => setOpenId(partner.id)}>
              <td className="is-name"><button type="button" className="of-name" onClick={event => { event.stopPropagation(); setOpenId(partner.id); }}><OfWarehouse {...partner}/></button><span className="of-under">{partner.users.find(user => user.role === 'owner')?.email || 'No owner'}</span></td>
              <td>{partner.activeClients} connected{partner.pendingClients > 0 && <span className="of-muted">, {partner.pendingClients} invited</span>}<span className="of-under">{partner.usedClients} of {partner.clientLimit} places</span></td>
              <td>{partner.subscriptionSeatLimit ? `${partner.subscriptionClients} of ${partner.subscriptionSeatLimit}` : <span className="of-muted">None</span>}</td>
              <td>{partner.users.length || <span className="of-muted">None</span>}</td>
              <td className="of-muted is-line">{ofDate(partner.createdAt)}</td>
              <td className="is-state"><AdminWarehouseStatus partner={partner}/></td>
              <td className="of-phone-only">{ofPlural(partner.activeClients, 'client')}, {ofPlural(partner.users.length, 'person', 'people')}</td>
            </tr>
          ))}</tbody>
        </table>
      ))}
      {open && <AdminWarehousePopup key={open.id} partner={open} onClose={() => setOpenId(null)} onChanged={load}/>}
      {adding && <AdminNewWarehouse onClose={() => setAdding(false)} onMade={text => { setAdding(false); setNotice(text); load(); }}/>}
    </OfPage>
  );
};
