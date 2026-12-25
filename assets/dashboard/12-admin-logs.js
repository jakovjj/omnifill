// ─── ADMIN: DELIVERIES ─────────────────────────────────────────
const DELIVERY_WAYS = {
  partner:['In Omnifill', Warehouse], sftp:['SFTP', Upload], shipbob:['ShipBob', Truck], gmail:['Email', Mail], csv:['CSV file', FileSpreadsheet],
};
const DELIVERY_STATES = { success:['is-ready', 'Sent'], error:['is-failed', 'Failed'], skipped:['is-ignored', 'Skipped'] };

const DeliveryStatus = ({ status }) => {
  const [tone, word] = DELIVERY_STATES[status] || DELIVERY_STATES.skipped;
  return <span className={`of-status ${tone}`}>{word}</span>;
};
const DeliveryWay = ({ provider }) => {
  const [label, Icon] = DELIVERY_WAYS[provider] || [provider, Truck];
  return <span className="of-inline is-line"><Icon size={18} strokeWidth={1.8}/>{label}</span>;
};

const DeliveryTable = ({ logs, onOpen }) => (
  <table className="of-table is-orders is-plain">
    <thead><tr><th>Account</th><th>Warehouse</th><th>Sent by</th><th>Orders</th><th>What happened</th><th>Time</th><th className="is-state">Status</th></tr></thead>
    <tbody>{logs.map(log => (
      <tr key={log.id} className="is-link" onClick={() => onOpen(log)}>
        <td className="is-name"><button type="button" className="of-name is-cut is-wide" onClick={event => { event.stopPropagation(); onOpen(log); }}>{log.user?.email || 'Deleted account'}</button></td>
        <td className="is-cut">{log.ruleName}</td>
        <td><DeliveryWay provider={log.provider}/></td>
        <td>{log.rowCount || <span className="of-muted">None</span>}</td>
        <td className={`is-cut is-message${log.status === 'error' ? ' of-bad' : ' of-muted'}`} title={log.message}>{log.message}</td>
        <td className="of-muted is-line">{exportTime(log.createdAt)}</td>
        <td className="is-state"><DeliveryStatus status={log.status}/></td>
        <td className="of-phone-only">{[log.ruleName, DELIVERY_WAYS[log.provider]?.[0], exportTime(log.createdAt)].filter(Boolean).join(', ')}</td>
      </tr>
    ))}</tbody>
  </table>
);

const DeliveryPopup = ({ log, onClose }) => (
  <OfPopup title="Delivery" onClose={onClose}>
    <div className="of-popup-head">
      <div className="of-row-text"><h2>{log.ruleName}</h2><p className="of-muted">{log.user?.email || 'Deleted account'}</p></div>
      <DeliveryStatus status={log.status}/>
      <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
    </div>
    <div className="of-popup-body">
      <div className="of-details">
        {log.message && <p className={log.status === 'error' ? 'of-bad of-break' : 'of-break'}>{log.message}</p>}
        <div className="of-history">
          <div><span className="of-muted">Time</span>{exportTime(log.createdAt)}</div>
          <div><span className="of-muted">Sent by</span>{DELIVERY_WAYS[log.provider]?.[0] || log.provider}</div>
          <div><span className="of-muted">Lines</span>{log.rowCount}</div>
          {log.externalRef && <div><span className="of-muted">Reference</span><span className="of-break">{log.externalRef}</span></div>}
          {log.orderIds.length > 0 && <div><span className="of-muted">Orders</span><span className="of-break">{log.orderIds.join(', ')}</span></div>}
        </div>
      </div>
    </div>
  </OfPopup>
);

const AdminDeliveryLogsScreen = () => {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState(() => new URLSearchParams(window.location.search).get('status') || '');
  const [provider, setProvider] = useState('');
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ limit:300, ...(status ? { status } : {}), ...(provider ? { provider } : {}) });
    api('GET', `/api/admin/fulfillment-logs?${query}`).then(({ ok, data:body }) => {
      if (!active) return;
      if (ok) setData(body);
      setError(ok ? '' : body?.error || 'The deliveries could not be loaded.');
    });
    return () => { active = false; };
  }, [status, provider]);

  const month = (data?.summary || []).filter(row => !provider || row.provider === provider);
  const count = id => month.filter(row => !id || row.status === id).reduce((sum, row) => sum + row.count, 0);
  return (
    <OfPage>
      <OfHead title="Deliveries">
        <select className="of-field is-medium" aria-label="Sent by" value={provider} onChange={event => setProvider(event.target.value)}>
          <option value="">Every way of sending</option>
          {Object.entries(DELIVERY_WAYS).filter(([id]) => shipBobVisible || id !== 'shipbob').map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </OfHead>
      <OfTabs label="Deliveries" active={status} onChange={setStatus} tabs={[
        { id:'', label:'All' }, { id:'error', label:'Failed' }, { id:'success', label:'Sent' }, { id:'skipped', label:'Skipped' },
      ]}/>
      {error && <p className="of-bad" role="alert" style={{ paddingTop:16 }}>{error}</p>}
      {data && <p className="of-muted" style={{ paddingTop:16 }}>{ofPlural(count(''), 'delivery', 'deliveries')} in the last 30 days, {count('error') ? <span className="of-bad">{count('error')} failed</span> : 'none failed'}.</p>}
      {data && (data.logs.length ? <DeliveryTable logs={data.logs} onOpen={setOpen}/> : <p className="of-muted" style={{ padding:'28px 0' }}>Nothing here.</p>)}
      {open && <DeliveryPopup log={open} onClose={() => setOpen(null)}/>}
    </OfPage>
  );
};
