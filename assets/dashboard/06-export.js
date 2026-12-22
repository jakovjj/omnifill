// ─── EXPORT SCREEN ─────────────────────────────────────────────
const EXPORT_RULE_INITIAL = {
  name: '',
  destination: '',
  active: true,
  criteria: { productIds: [], sources: [], countries: [], states: [], paidOnly: true, excludeRouted: true, datePreset: '', dateFrom: '', dateTo: '', minQuantity: '', maxQuantity: '', requireProduct: false, requireShippingAddress: false },
  mapping: EXPORT_PROFILES[0].mapping.map(([header, field]) => ({ header, field })),
};

const COUNTRY_GROUPS = [
  { name:'North America', countries:[
    ['US','United States'], ['CA','Canada'], ['MX','Mexico'],
    ['BZ','Belize'], ['CR','Costa Rica'], ['SV','El Salvador'], ['GT','Guatemala'], ['HN','Honduras'], ['NI','Nicaragua'], ['PA','Panama'],
    ['AG','Antigua and Barbuda'], ['BS','Bahamas'], ['BB','Barbados'], ['CU','Cuba'], ['DM','Dominica'], ['DO','Dominican Republic'], ['GD','Grenada'], ['HT','Haiti'], ['JM','Jamaica'],
    ['KN','Saint Kitts and Nevis'], ['LC','Saint Lucia'], ['VC','Saint Vincent and the Grenadines'], ['TT','Trinidad and Tobago'],
  ] },
  { name:'South America', countries:[
    ['AR','Argentina'], ['BO','Bolivia'], ['BR','Brazil'], ['CL','Chile'], ['CO','Colombia'], ['EC','Ecuador'], ['GY','Guyana'], ['PY','Paraguay'], ['PE','Peru'],
    ['SR','Suriname'], ['UY','Uruguay'], ['VE','Venezuela'],
  ] },
  { name:'Europe', countries:[
    ['AL','Albania'], ['AD','Andorra'], ['AT','Austria'], ['BY','Belarus'], ['BE','Belgium'], ['BA','Bosnia and Herzegovina'], ['BG','Bulgaria'], ['HR','Croatia'], ['CY','Cyprus'],
    ['CZ','Czechia'], ['DK','Denmark'], ['EE','Estonia'], ['FI','Finland'], ['FR','France'], ['DE','Germany'], ['GR','Greece'],
    ['HU','Hungary'], ['IS','Iceland'], ['IE','Ireland'], ['IT','Italy'], ['LV','Latvia'], ['LI','Liechtenstein'], ['LT','Lithuania'],
    ['LU','Luxembourg'], ['MT','Malta'], ['MD','Moldova'], ['MC','Monaco'], ['ME','Montenegro'], ['NL','Netherlands'], ['MK','North Macedonia'], ['NO','Norway'], ['PL','Poland'], ['PT','Portugal'],
    ['RO','Romania'], ['RU','Russia'], ['SM','San Marino'], ['RS','Serbia'], ['SK','Slovakia'], ['SI','Slovenia'], ['ES','Spain'], ['SE','Sweden'],
    ['CH','Switzerland'], ['UA','Ukraine'], ['GB','United Kingdom'],
  ] },
  { name:'Africa', countries:[
    ['DZ','Algeria'], ['AO','Angola'], ['BJ','Benin'], ['BW','Botswana'], ['BF','Burkina Faso'], ['BI','Burundi'], ['CV','Cabo Verde'], ['CM','Cameroon'], ['CF','Central African Republic'], ['TD','Chad'],
    ['KM','Comoros'], ['CG','Congo'], ['CD','Congo DR'], ['CI',"Cote d'Ivoire"], ['DJ','Djibouti'], ['EG','Egypt'], ['GQ','Equatorial Guinea'], ['ER','Eritrea'], ['SZ','Eswatini'], ['ET','Ethiopia'],
    ['GA','Gabon'], ['GM','Gambia'], ['GH','Ghana'], ['GN','Guinea'], ['GW','Guinea-Bissau'], ['KE','Kenya'], ['LS','Lesotho'], ['LR','Liberia'], ['LY','Libya'], ['MG','Madagascar'],
    ['MW','Malawi'], ['ML','Mali'], ['MR','Mauritania'], ['MU','Mauritius'], ['MA','Morocco'], ['MZ','Mozambique'], ['NA','Namibia'], ['NE','Niger'], ['NG','Nigeria'],
    ['RW','Rwanda'], ['ST','Sao Tome and Principe'], ['SN','Senegal'], ['SC','Seychelles'], ['SL','Sierra Leone'], ['SO','Somalia'], ['ZA','South Africa'],
    ['SS','South Sudan'], ['SD','Sudan'], ['TZ','Tanzania'], ['TG','Togo'], ['TN','Tunisia'], ['UG','Uganda'], ['ZM','Zambia'], ['ZW','Zimbabwe'],
  ] },
  { name:'Asia', countries:[
    ['AF','Afghanistan'], ['AM','Armenia'], ['AZ','Azerbaijan'], ['BH','Bahrain'], ['BD','Bangladesh'], ['BT','Bhutan'], ['BN','Brunei'], ['KH','Cambodia'], ['CN','China'],
    ['GE','Georgia'], ['IN','India'], ['ID','Indonesia'], ['IR','Iran'], ['IQ','Iraq'], ['IL','Israel'], ['JP','Japan'], ['JO','Jordan'],
    ['KZ','Kazakhstan'], ['KW','Kuwait'], ['KG','Kyrgyzstan'], ['LA','Laos'], ['LB','Lebanon'], ['MY','Malaysia'], ['MV','Maldives'], ['MN','Mongolia'], ['MM','Myanmar'],
    ['NP','Nepal'], ['KP','North Korea'], ['OM','Oman'], ['PK','Pakistan'], ['PH','Philippines'], ['QA','Qatar'], ['SA','Saudi Arabia'], ['SG','Singapore'], ['KR','South Korea'],
    ['LK','Sri Lanka'], ['SY','Syria'], ['TJ','Tajikistan'], ['TH','Thailand'], ['TL','Timor-Leste'], ['TR','Turkey'], ['TM','Turkmenistan'], ['AE','United Arab Emirates'],
    ['UZ','Uzbekistan'], ['VN','Vietnam'], ['YE','Yemen'],
  ] },
  { name:'Oceania', countries:[
    ['AU','Australia'], ['FJ','Fiji'], ['KI','Kiribati'], ['MH','Marshall Islands'], ['FM','Micronesia'], ['NR','Nauru'], ['NZ','New Zealand'], ['PW','Palau'], ['PG','Papua New Guinea'],
    ['WS','Samoa'], ['SB','Solomon Islands'], ['TO','Tonga'], ['TV','Tuvalu'], ['VU','Vanuatu'],
  ] },
];
const ALL_COUNTRIES = COUNTRY_GROUPS.flatMap(group => group.countries.map(([code, name]) => ({ code, name, continent:group.name })));
const ALL_COUNTRY_CODES = ALL_COUNTRIES.map(country => country.code);
const EU_COUNTRY_CODES = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];
const EXPORT_REGION_SHORTCUTS = [
  { name:'European Union', flag:'eu', codes:EU_COUNTRY_CODES },
  { name:'United States', flag:'us', codes:['US'] },
  { name:'Canada', flag:'ca', codes:['CA'] },
  { name:'Australia', flag:'au', codes:['AU'] },
  { name:'United Kingdom', flag:'gb', codes:['GB'] },
];
const NO_PRODUCTS_SELECTED = '__NONE__';
const NO_COUNTRIES_SELECTED = '__NONE__';
const NO_US_STATES_SELECTED = '__NONE__';
const US_STATE_OPTIONS = [
  ['AL','Alabama'], ['AK','Alaska'], ['AZ','Arizona'], ['AR','Arkansas'], ['CA','California'], ['CO','Colorado'], ['CT','Connecticut'], ['DE','Delaware'], ['FL','Florida'], ['GA','Georgia'], ['HI','Hawaii'], ['ID','Idaho'], ['IL','Illinois'], ['IN','Indiana'], ['IA','Iowa'], ['KS','Kansas'], ['KY','Kentucky'], ['LA','Louisiana'], ['ME','Maine'], ['MD','Maryland'], ['MA','Massachusetts'], ['MI','Michigan'], ['MN','Minnesota'], ['MS','Mississippi'], ['MO','Missouri'], ['MT','Montana'], ['NE','Nebraska'], ['NV','Nevada'], ['NH','New Hampshire'], ['NJ','New Jersey'], ['NM','New Mexico'], ['NY','New York'], ['NC','North Carolina'], ['ND','North Dakota'], ['OH','Ohio'], ['OK','Oklahoma'], ['OR','Oregon'], ['PA','Pennsylvania'], ['RI','Rhode Island'], ['SC','South Carolina'], ['SD','South Dakota'], ['TN','Tennessee'], ['TX','Texas'], ['UT','Utah'], ['VT','Vermont'], ['VA','Virginia'], ['WA','Washington'], ['WV','West Virginia'], ['WI','Wisconsin'], ['WY','Wyoming'],
];
const ALL_US_STATE_CODES = US_STATE_OPTIONS.map(([code]) => code);
const US_STATE_NAME_TO_CODE = Object.fromEntries(US_STATE_OPTIONS.flatMap(([code, name]) => [[code.toLowerCase(), code], [name.toLowerCase(), code]]));
const normalizeUsStateCode = value => {
  const key = String(value || '').trim().replace(/\./g, '').replace(/\s+/g, ' ').toLowerCase();
  return US_STATE_NAME_TO_CODE[key] || key.toUpperCase();
};
const NO_SOURCES_SELECTED = '__NONE__';

const dashboardDateKey = value => {
  const text = String(value || '').trim();
  const direct = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (direct) return direct[1];
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return '';
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const dashboardDateOffset = days => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return dashboardDateKey(date);
};

const exportDateBounds = criteria => {
  if (criteria?.datePreset === 'today') {
    const today = dashboardDateOffset(0);
    return { from:today, to:today };
  }
  if (criteria?.datePreset === 'last7') return { from:dashboardDateOffset(-6), to:dashboardDateOffset(0) };
  if (criteria?.datePreset === 'last30') return { from:dashboardDateOffset(-29), to:dashboardDateOffset(0) };
  if (criteria?.datePreset === 'custom') return { from:criteria.dateFrom || '', to:criteria.dateTo || '' };
  return { from:'', to:'' };
};

const orderMatchesExportDate = (order, criteria) => {
  const bounds = exportDateBounds(criteria);
  if (!bounds.from && !bounds.to) return true;
  const orderDate = dashboardDateKey(order.date || order.created_at || order.createdAt);
  if (!orderDate) return false;
  if (bounds.from && orderDate < bounds.from) return false;
  if (bounds.to && orderDate > bounds.to) return false;
  return true;
};

const EXPORT_METHOD_LABELS = { csv:'Downloaded', manual:'Marked by hand', sftp:'SFTP', shipbob:'ShipBob', gmail:'Email', partner:'Sent in Omnifill' };

// The rows the next file will hold, in the warehouse's own columns.
const ExportFilePreview = ({ ruleId, includeSent, refreshKey, total }) => {
  const [table, setTable] = useState(null);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    let current = true;
    api('GET', `/api/export-rules/${ruleId}/preview?table=1${includeSent ? '&includeSent=1' : ''}`)
      .then(({ ok, data }) => { if (current) setTable(ok ? data.table : null); });
    return () => { current = false; };
  }, [ruleId, includeSent, refreshKey]);
  if (!table?.rows.length || !total) return null;
  const rows = showAll ? table.rows : table.rows.slice(0, 8);
  return (
    <>
      <div className="of-scroll">
        <table className="of-table is-file">
          <thead><tr>{table.columns.map((column, index) => <th key={index}>{column}</th>)}</tr></thead>
          <tbody>{rows.map((row, index) => <tr key={index}>{row.map((value, cell) => <td key={cell} className="is-cut" title={String(value)}>{String(value)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="of-muted" style={{ paddingTop:8 }}>
        This is exactly what goes into the file.{' '}
        {table.rows.length > 8 && <OfLink onClick={() => setShowAll(open => !open)}>{showAll ? 'Show fewer' : `Show ${table.rows.length === 100 ? 'the first 100' : `all ${table.rows.length}`} lines`}</OfLink>}
      </p>
    </>
  );
};

const ExportBatchList = ({ ruleId, shipping, refreshKey, onChanged, onError }) => {
  const [batches, setBatches] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    api('GET', `/api/export-rules/${ruleId}/batches`).then(({ ok, data }) => { if (current) setBatches(ok ? data.batches || [] : []); });
    return () => { current = false; };
  }, [ruleId, refreshKey]);
  if (!batches.length) return null;
  const run = async (batch, action, done) => {
    setBusy(true);
    const { ok, data } = await api(action === 'csv' ? 'GET' : 'POST', `/api/export-rules/${ruleId}/batches/${batch.id}/${action}`);
    setBusy(false);
    if (!ok) return onError(data?.error || 'That did not work. Try again.');
    done(data);
  };
  const visible = showAll ? batches : batches.slice(0, 5);
  return (
    <section className="of-section">
      <h2>{shipping ? 'Sent batches' : 'Earlier files'}</h2>
      {visible.map(batch => (
        <OfRow
          key={batch.id}
          Icon={FileText}
          title={exportTime(batch.createdAt)}
          detail={<>{ofPlural(batch.orderCount, 'order')}. {batch.sent
            ? <>{EXPORT_METHOD_LABELS[batch.method] || 'Sent'}{batch.method === 'partner' && (batch.shippedCount ? `, ${batch.shippedCount} shipped` : batch.downloadedAt ? ', picked up by the warehouse' : ', not picked up yet')}</>
            : <span className="of-warn">Downloaded, {ofPlural(batch.openCount, 'order')} not marked as sent</span>}</>}
        >
          {!batch.sent && <OfButton disabled={busy} onClick={() => run(batch, 'mark-sent', data => onChanged(`${ofPlural(data.orderCount, 'order')} marked as sent.`))}>Mark as sent</OfButton>}
          {batch.canUndo && <OfLink disabled={busy} title={batch.method === 'partner' ? 'Possible until the warehouse picks it up' : 'For a file that never reached the warehouse'} onClick={() => run(batch, 'undo', data => onChanged(`Undone. ${ofPlural(data.orderCount, 'order')} can be sent again.`))}>Undo</OfLink>}
          <OfLink Icon={Download} disabled={busy} onClick={() => run(batch, 'csv', data => saveTextFile(data.csv, data.filename))}>Download again</OfLink>
        </OfRow>
      ))}
      {batches.length > 5 && <OfLink onClick={() => setShowAll(open => !open)}>{showAll ? 'Show fewer' : `Show ${batches.length - 5} more`}</OfLink>}
    </section>
  );
};

const EXPORT_LOG_WORDS = { success:['Worked', 'of-ok'], error:['Failed', 'of-bad'], skipped:['Nothing to send', 'of-muted'] };

const ExportRuleLog = ({ ruleId, refreshKey }) => {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    api('GET', `/api/fulfillment-logs?ruleId=${ruleId}&limit=50`).then(({ ok, data }) => {
      if (!current) return;
      setError(ok ? '' : data?.error || 'The log could not load.');
      setLogs(ok ? data.logs || [] : []);
    });
    return () => { current = false; };
  }, [ruleId, refreshKey]);
  if (error) return <p className="of-bad">{error}</p>;
  if (!logs) return <SkeletonPill width="60%" height={16}/>;
  if (!logs.length) return <p className="of-muted">Nothing yet.</p>;
  return (
    <div className="of-scroll">
      <table className="of-table is-file">
        <thead><tr><th>When</th><th>Result</th><th>How</th><th>Orders</th><th>Details</th></tr></thead>
        <tbody>
          {logs.map(log => {
            const [word, tone] = EXPORT_LOG_WORDS[log.status] || EXPORT_LOG_WORDS.skipped;
            return (
              <tr key={log.id}>
                <td>{exportTime(log.createdAt)}</td>
                <td className={tone}>{word}</td>
                <td>{EXPORT_METHOD_LABELS[log.provider] || log.provider}</td>
                <td>{log.orderIds?.length || log.rowCount || 0}</td>
                <td className="is-cut" title={log.message}>{log.message}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const ExportInvoiceBatch = ({ rule, onClose, onNavigate, onComplete }) => {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [skipped, setSkipped] = useState([]);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [shipment, setShipment] = useState({
    waybill:'',
    packageCount:1,
    reasonExport:COMMERCIAL_INVOICE_REASON_OPTIONS[0],
    incoterm:'',
    freightStatement:'',
  });
  const [error, setError] = useState('');
  const firstSkippedNeedsOrderValue = skipped[0]?.issues?.some(issue => String(issue).includes('positive order value'));

  useEffect(() => {
    let active = true;
    Promise.all([
      api('GET', '/api/invoice-settings'),
      api('GET', `/api/export-rules/${rule.id}/invoices/preview`),
    ]).then(([settingsResult, previewResult]) => {
      if (!active) return;
      if (!settingsResult.ok) throw new Error(settingsResult.data?.error || 'Could not load invoice settings.');
      if (!previewResult.ok) throw new Error(previewResult.data?.error || 'Could not load assigned orders.');
      const nextProfile = settingsResult.data?.settings || {};
      const nextOrders = previewResult.data?.orders || [];
      setProfile(nextProfile);
      setOrders(nextOrders);
      setShipment(current => ({
        ...current,
        reasonExport:nextProfile.defaultReasonExport || COMMERCIAL_INVOICE_REASON_OPTIONS[0],
        incoterm:nextProfile.defaultIncoterm || '',
        freightStatement:nextProfile.defaultFreightStatement || '',
      }));
      setSkipped(previewResult.data?.skipped || []);
      setLoading(false);
    }).catch(err => {
      if (!active) return;
      setError(err?.message || 'Could not prepare invoice exports.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [rule.id]);

  const updateShipment = (key, value) => {
    setShipment(current => ({ ...current, [key]:value }));
    setError('');
  };
  const openSettings = () => {
    try { sessionStorage.setItem('omnifill_settings_page', 'invoices'); } catch {}
    onClose();
    onNavigate?.('settings');
  };
  const generate = async () => {
    if (!profile?.businessName?.trim() || !profile?.address?.trim() || !profile?.eori?.trim()) {
      setError('Complete the seller name, address, and EORI in Invoice settings first.');
      return;
    }
    if (!orders.length) {
      setError('No assigned orders have complete invoice data.');
      return;
    }
    const preparedOrders = [];
    for (const invoice of orders) {
      const invoiceShipment = {
        ...invoice.shipment,
        ...shipment,
        items:invoice.shipment.items,
      };
      const validation = validateCommercialInvoiceDraft({
        profile,
        order:invoice.order,
        invoiceNumber:invoice.invoiceNumber,
        invoiceDate,
        shipment:invoiceShipment,
      });
      if (validation.error) {
        setError(`${invoice.orderId}: ${validation.error}`);
        return;
      }
      preparedOrders.push({
        ...invoice,
        invoiceDate,
        shipment:{ ...invoiceShipment, grossWeightKg:validation.grossWeightKg },
      });
    }
    setGenerating(true);
    setError('');
    try {
      const [logoData, signatureData] = await Promise.all([
        invoiceImageForPdf(profile.logoData),
        invoiceImageForPdf(profile.signatureData),
      ]);
      const response = await fetch(`/api/export-rules/${rule.id}/invoices`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        credentials:'same-origin',
        body:JSON.stringify({
          profileImages:{ logoData, signatureData },
          orders:preparedOrders,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error || 'Could not generate invoice ZIP.');
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const filename = disposition.match(/filename="([^"]+)"/i)?.[1] || `omnifill-invoices-${rule.id}.zip`;
      const invoiceCount = Number(response.headers.get('x-omnifill-invoice-count') || orders.length);
      const skippedCount = Number(response.headers.get('x-omnifill-skipped-count') || skipped.length);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onComplete?.(invoiceCount, skippedCount);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not generate invoice ZIP.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div style={{ display:'grid', gap:14 }}>
          {loading ? (
            <>
              <SkeletonPill width="100%" height={74} style={{ borderRadius:8 }}/>
              <SkeletonPill width="100%" height={180} style={{ borderRadius:8 }}/>
            </>
          ) : (
            <>
              {profile?.businessName && profile?.address ? (
                <div style={{ display:'flex', alignItems:'center', gap:12, background:'#F8FAFC', border:'1px solid #E5E7EB', borderRadius:8, padding:'10px 12px' }}>
                  {profile.logoData && <img src={profile.logoData} alt="" style={{ width:82, height:52, objectFit:'contain', flexShrink:0 }}/>}
                  <div style={{ minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:900, color:'#1A1A2E' }}>{profile.businessName}</div>
                    <div style={{ fontSize:11, color:'#6B7280', whiteSpace:'pre-line', marginTop:2 }}>{profile.address}</div>
                  </div>
                  <button type="button" onClick={openSettings} style={{ marginLeft:'auto', background:'#fff', border:'1px solid #D1D5DB', color:'#374151', borderRadius:8, padding:'7px 9px', fontSize:12, fontWeight:800, cursor:'pointer', flexShrink:0 }}>Edit invoice settings</button>
                </div>
              ) : (
                <div style={{ background:'#FFFBEB', border:'1px solid #FDE68A', borderRadius:8, padding:'10px 12px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
                  <div style={{ fontSize:12, color:'#92400E' }}>Add the seller name, address, EORI, and optional logo before generating invoices.</div>
                  <button type="button" onClick={openSettings} style={{ background:'#fff', border:'1px solid #F59E0B', color:'#92400E', borderRadius:8, padding:'7px 9px', fontSize:12, fontWeight:800, cursor:'pointer', whiteSpace:'nowrap' }}>Open settings</button>
                </div>
              )}

              <div style={{ border:'1px solid #E5E7EB', borderRadius:9, overflow:'hidden' }}>
                <div style={{ padding:'10px 12px', background:'#F8FAFC', borderBottom:'1px solid #E5E7EB' }}>
                  <div style={{ fontSize:12, fontWeight:900, color:'#1A1A2E' }}>Invoices for {orders.length} assigned order{orders.length === 1 ? '' : 's'}</div>
                  <div style={{ fontSize:11, color:'#6B7280', marginTop:2 }}>These values apply to every invoice. Invoice numbers remain unique and use each Omnifill order ID.</div>
                </div>
                <div style={{ padding:12, display:'grid', gap:12 }}>
                  <label style={{ fontSize:11, fontWeight:800, color:'#6B7280', maxWidth:260 }}>Invoice date
                    <input type="date" value={invoiceDate} onChange={event => { setInvoiceDate(event.target.value); setError(''); }} style={{ width:'100%', border:'1px solid #E5E7EB', borderRadius:8, padding:'8px 10px', fontSize:13, outline:'none', background:'#fff', color:'#1A1A2E', marginTop:5 }}/>
                  </label>
                  <CommercialInvoiceShipmentFields order={null} shipment={shipment} onShipmentChange={updateShipment}/>
                  <div style={{ fontSize:11, color:'#6B7280', lineHeight:1.45 }}>
                    Net and gross weights are calculated from each order's product quantities. Update product weights in Products, not in this invoice step.
                  </div>
                </div>
              </div>

              {!!skipped.length && (
                <div style={{ border:'1px solid #FDE68A', background:'#FFFBEB', color:'#92400E', borderRadius:8, padding:'9px 11px', fontSize:11, lineHeight:1.45, display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap' }}>
                  <span>{skipped.length} incomplete order{skipped.length === 1 ? '' : 's'} will be skipped. {skipped[0].orderId} needs {skipped[0].issues.join(', ')}.</span>
                  <button type="button" onClick={() => { onClose(); onNavigate?.(firstSkippedNeedsOrderValue ? 'orders' : 'products'); }} style={{ background:'#fff', border:'1px solid #F59E0B', color:'#92400E', borderRadius:8, padding:'6px 9px', fontSize:11, fontWeight:900, cursor:'pointer', whiteSpace:'nowrap' }}>
                    {firstSkippedNeedsOrderValue ? 'Open Orders' : 'Open Products'}
                  </button>
                </div>
              )}
              {error && <div style={{ fontSize:12, color:'#B91C1C', fontWeight:700 }}>{error}</div>}
              <div style={{ display:'flex', justifyContent:'flex-end', gap:10 }}>
                <button onClick={onClose} disabled={generating} style={{ background:'#F3F4F6', border:'1px solid #E5E7EB', color:'#374151', borderRadius:8, padding:'8px 13px', fontSize:13, fontWeight:700, cursor:generating ? 'not-allowed' : 'pointer' }}>Cancel</button>
                <button onClick={generate} disabled={generating || !orders.length || !profile?.businessName || !profile?.address} style={{ background:generating || !orders.length || !profile?.businessName || !profile?.address ? '#D1D5DB' : '#006FDD', color:'#fff', border:'none', borderRadius:8, padding:'8px 13px', fontSize:13, fontWeight:900, cursor:generating || !orders.length || !profile?.businessName || !profile?.address ? 'not-allowed' : 'pointer', display:'inline-flex', alignItems:'center', gap:6 }}>
                  <Download size={14}/>{generating ? 'Creating ZIP...' : `Download ${orders.length} invoice PDF${orders.length === 1 ? '' : 's'}`}
                </button>
              </div>
            </>
          )}
    </div>
  );
};

const ExportScreen = ({ orders = [], products = [], ordersLoading = false, onOrdersChanged, onNavigate }) => {
  const [rules, setRules] = useState([]);
  const [fields, setFields] = useState(EXPORT_FIELD_DEFS.map(f => ({ key:f.key, label:f.label })));
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(() => ({ ...EXPORT_RULE_INITIAL, criteria:{ ...EXPORT_RULE_INITIAL.criteria }, mapping:[...EXPORT_RULE_INITIAL.mapping] }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [createError, setCreateError] = useState('');
  const [csvFormats, setCsvFormats] = useState([]);
  const [csvFormatsLoading, setCsvFormatsLoading] = useState(true);
  const [csvFormatSaving, setCsvFormatSaving] = useState(false);
  const [csvFormatName, setCsvFormatName] = useState('');
  const [csvFormatError, setCsvFormatError] = useState('');
  const [sftpSaving, setSftpSaving] = useState(false);
  const [sftpConfig, setSftpConfig] = useState(null);
  const [sftpForm, setSftpForm] = useState({ host:'', port:22, username:'', password:'', privateKey:'', passphrase:'', remotePath:'/inbound/orders', filePrefix:'omnifill_orders', autoPush:false });
  const [shipbobSaving, setShipbobSaving] = useState(false);
  const [shipbobConfig, setShipbobConfig] = useState(null);
  const [shipbobForm, setShipbobForm] = useState({ token:'', channelId:'', shippingMethod:'Standard', orderType:'DTC', locationId:'', autoPush:false });
  const [logsRefreshKey, setLogsRefreshKey] = useState(0);
  const [profileSearch, setProfileSearch] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [usStatesOpen, setUsStatesOpen] = useState(false);
  const [openCountryGroups, setOpenCountryGroups] = useState({});
  const [csvIncludeSent, setCsvIncludeSent] = useState(false);
  const [heldOpen, setHeldOpen] = useState(false);
  const [csvBusy, setCsvBusy] = useState(false);
  const [panel, setPanel] = useState('');
  const [part, setPart] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [partners, setPartners] = useState([]);
  const [partnerBusy, setPartnerBusy] = useState(false);

  const sourceOptions = Array.from(new Set([...SOURCE_TAB_SOURCE_IDS, ...orders.map(o => o.source).filter(Boolean)]));
  const fulfillableProducts = products;
  const fulfillableProductIds = fulfillableProducts.map(p => p.id);
  const selectedRule = rules.find(r => r.id === selectedId) || null;
  const timelineBounds = exportDateBounds(form.criteria);
  const timelineSummary = form.criteria.datePreset === 'today'
    ? 'Today'
    : form.criteria.datePreset === 'last7'
    ? 'Last 7 days'
    : form.criteria.datePreset === 'last30'
    ? 'Last 30 days'
    : form.criteria.datePreset === 'custom'
    ? `${timelineBounds.from || 'Any date'} to ${timelineBounds.to || 'Today'}`
    : 'All time';
  const csvReadyCount = selectedRule?.matchCount || 0;
  const csvSentCount = selectedRule?.alreadySentCount || 0;
  const csvHeld = selectedRule?.held || [];
  const csvHeldCount = selectedRule?.heldCount || 0;
  const csvExportCount = csvIncludeSent ? selectedRule?.matchCountIncludingSent || 0 : csvReadyCount;
  const exportInvoiceMatchedCount = selectedRule?.invoiceMatchedCount || 0;
  const exportInvoiceReadyCount = selectedRule?.invoiceReadyCount || 0;
  const exportInvoiceSkippedCount = selectedRule?.invoiceSkippedCount || 0;
  const editing = !!selectedRule;
  const initialRulesLoading = loading && rules.length === 0;
  const createDisabled = creating || loading || (!!loadError && rules.length === 0);
  const sftpConfigured = !!sftpConfig?.connection;
  const shipbobConfigured = !!shipbobConfig?.connection;
  const methodIdForRule = rule => {
    if (!rule) return 'none';
    if (rule.partnerId) return 'partner';
    if (rule.shipbobAutoPush || rule.shipbobConnectionId) return 'shipbob';
    if (rule.sftpAutoPush || rule.sftpConnectionId) return 'sftp';
    return 'none';
  };
  const refreshRuleLogs = () => setLogsRefreshKey(key => key + 1);
  const loadRules = useCallback(async (preferredId = null, opts = {}) => {
    const silent = !!opts.silent;
    if (!silent) {
      setLoading(true);
      setLoadError('');
    }
    try {
      const { ok, data } = await api('GET', '/api/export-rules');
      if (ok) {
        const nextRules = data.rules || [];
        setRules(nextRules);
        setPartners(data.partners || []);
        if (data.fields?.length) setFields(data.fields);
        const nextSelected = preferredId ? nextRules.find(rule => rule.id === preferredId) : null;
        if (nextSelected) {
          setSelectedId(nextSelected.id);
          if (!opts.preserveForm) setForm(ruleToForm(nextSelected));
        } else if (!preferredId) {
          const firstRule = nextRules.find(rule => rule.criteria?.allOrders !== true) || nextRules[0] || null;
          setSelectedId(firstRule?.id || null);
          if (firstRule && !opts.preserveForm) {
            setForm(ruleToForm(firstRule));
          }
        }
      } else if (!silent) {
        setLoadError(data?.error || 'Your warehouses could not load. Nothing was changed.');
      }
    } catch {
      if (!silent) setLoadError('Your warehouses could not load. Nothing was changed.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadCsvFormats = useCallback(async () => {
    setCsvFormatsLoading(true);
    const { ok, data } = await api('GET', '/api/csv-export-formats');
    if (ok) setCsvFormats(data.formats || []);
    else setCsvFormatError(data?.error || 'Could not load saved CSV formats.');
    setCsvFormatsLoading(false);
  }, []);

  useEffect(() => { loadRules(takeOpenTarget('warehouses')?.id || null); }, []);
  useEffect(() => { loadCsvFormats(); }, []);

  useEffect(() => {
    setCsvIncludeSent(false);
    setHeldOpen(false);
    setConfirmDelete(false);
  }, [selectedId]);

  const ruleToForm = rule => ({
    name: rule.destination || rule.name || '',
    destination: rule.name || rule.destination || '',
    active: true,
    criteria: {
      allOrders: rule.criteria?.allOrders === true,
      productIds: rule.criteria?.productIds || [],
      sources: rule.criteria?.sources || [],
      countries: rule.criteria?.countries || [],
      states: rule.criteria?.states || [],
      paidOnly: rule.criteria?.paidOnly !== false,
      excludeRouted: rule.criteria?.excludeRouted !== false,
      datePreset: ['today', 'last7', 'last30', 'custom'].includes(rule.criteria?.datePreset) ? rule.criteria.datePreset : '',
      dateFrom: rule.criteria?.dateFrom || '',
      dateTo: rule.criteria?.dateTo || '',
      minQuantity: rule.criteria?.minQuantity ?? '',
      maxQuantity: rule.criteria?.maxQuantity ?? '',
      requireProduct: rule.criteria?.requireProduct === true,
      requireShippingAddress: rule.criteria?.requireShippingAddress === true,
    },
    mapping: rule.mapping?.length ? rule.mapping : EXPORT_RULE_INITIAL.mapping,
  });

  const nextUnnamedRuleName = () => {
    const used = new Set(rules.map(rule => String(rule.name || rule.destination || '').trim()));
    let n = 1;
    while (used.has(`Warehouse ${n}`)) n += 1;
    return `Warehouse ${n}`;
  };

  const startNew = async () => {
    setCreating(true);
    setCreateError('');
    setMessage('');
    const name = nextUnnamedRuleName();
    const payload = {
      name,
      destination: name,
      active: true,
      criteria: EXPORT_RULE_INITIAL.criteria,
      mapping: EXPORT_RULE_INITIAL.mapping,
    };
    const { ok, data } = await api('POST', '/api/export-rules', payload);
    setCreating(false);
    if (!ok) {
      setCreateError(data?.error || 'Could not add the warehouse.');
      return;
    }
    const created = data.rule;
    setRules(prev => [created, ...prev.filter(rule => rule.id !== created.id)]);
    setSelectedId(created.id);
    setForm(ruleToForm(created));
    await loadRules(created.id, { silent:true });
  };

  const selectRule = rule => {
    setSelectedId(rule.id);
    setForm(ruleToForm(rule));
    setError('');
    setMessage('');
  };

  const setCriteria = patch => setForm(f => ({ ...f, criteria:{ ...f.criteria, ...patch } }));
  const setMappingRow = (idx, patch) => setForm(f => ({ ...f, mapping:f.mapping.map((row, i) => i === idx ? { ...row, ...patch } : row) }));
  const addMappingRow = () => {
    setForm(f => ({ ...f, mapping:[...f.mapping, { header:'', field:'order_id' }] }));
  };
  const removeMappingRow = idx => setForm(f => ({ ...f, mapping:f.mapping.filter((_, i) => i !== idx) }));
  const moveMappingRow = (idx, direction) => {
    setForm(f => {
      const next = [...f.mapping];
      const target = idx + direction;
      if (target < 0 || target >= next.length) return f;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...f, mapping: next };
    });
  };
  const profileToMapping = profile => profile.mapping.map(([header, field]) => ({ header, field }));
  const profileSearchQuery = profileSearch.trim().toLowerCase();
  const visibleProfiles = EXPORT_PROFILES.filter(profile => {
    if (!profileSearchQuery) return true;
    return [profile.name, profile.partner, profile.mode, profile.region, profile.cadence]
      .some(value => String(value || '').toLowerCase().includes(profileSearchQuery));
  });
  const visibleCsvFormats = csvFormats.filter(format => !profileSearchQuery || format.name.toLowerCase().includes(profileSearchQuery));
  const applyExportProfile = id => {
    const profile = EXPORT_PROFILES.find(p => p.id === id);
    if (!profile) return;
    setForm(f => ({
      ...f,
      destination: (!f.destination || /^(Destination #|Warehouse )\d+$/.test(f.destination) || /^Unnamed Rule #\d+$/.test(f.destination)) ? profile.partner : f.destination,
      name: (!f.destination || /^(Destination #|Warehouse )\d+$/.test(f.destination) || /^Unnamed Rule #\d+$/.test(f.destination)) ? profile.partner : f.name,
      mapping: profileToMapping(profile),
    }));
  };
  const chooseExportProfile = id => {
    applyExportProfile(id);
    setProfileSearch('');
  };
  const chooseCsvFormat = format => {
    setForm(current => ({ ...current, mapping:format.mapping.map(row => ({ ...row })) }));
    setCsvFormatName(format.name);
    setProfileSearch('');
    setCsvFormatError('');
  };
  const saveCsvFormat = async () => {
    const name = csvFormatName.trim();
    if (!name) {
      setCsvFormatError('Enter a name for this CSV format.');
      return;
    }
    setCsvFormatSaving(true);
    setCsvFormatError('');
    const { ok, data } = await api('POST', '/api/csv-export-formats', { name, mapping:form.mapping });
    setCsvFormatSaving(false);
    if (!ok) {
      setCsvFormatError(data?.error || 'Could not save CSV format.');
      return;
    }
    const saved = data.format;
    setCsvFormats(current => [saved, ...current.filter(format => format.id !== saved.id)]);
    setCsvFormatName(saved.name);
    setMessage(data.updated ? `CSV format "${saved.name}" updated.` : `CSV format "${saved.name}" saved.`);
  };
  const deleteCsvFormat = async format => {
    if (!confirm(`Delete CSV format "${format.name}"? Warehouses that already use it do not change.`)) return;
    const { ok, data } = await api('DELETE', `/api/csv-export-formats/${format.id}`);
    if (!ok) {
      setCsvFormatError(data?.error || 'Could not delete CSV format.');
      return;
    }
    setCsvFormats(current => current.filter(item => item.id !== format.id));
    if (csvFormatName.toLowerCase() === format.name.toLowerCase()) setCsvFormatName('');
  };
  const mappingsEqual = profile => {
    if (!profile || profile.mapping.length !== form.mapping.length) return false;
    return profile.mapping.every(([header, field], idx) => form.mapping[idx]?.header === header && form.mapping[idx]?.field === field);
  };
  const selectedProfile = EXPORT_PROFILES.find(profile => mappingsEqual(profile)) || null;
  const selectedCsvFormat = csvFormats.find(format =>
    format.mapping.length === form.mapping.length
    && format.mapping.every((row, idx) => form.mapping[idx]?.header === row.header && form.mapping[idx]?.field === row.field)
  ) || null;

  const matchingOrders = orders.filter(order => {
    const status = normalizeDashboardOrderStatus(order.status);
    const c = form.criteria;
    const items = orderItemsForDisplay(order);
    const qty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || Number(order.qty || 0);
    const minQuantity = Number(c.minQuantity);
    const maxQuantity = Number(c.maxQuantity);
    if (status === 'ignored') return false;
    if (!orderMatchesExportDate(order, c)) return false;
    if (c.allOrders === true) return items.length > 0;
    if (c.productIds.includes(NO_PRODUCTS_SELECTED)) return false;
    if (c.productIds.length && !items.some(item => c.productIds.map(Number).includes(Number(item.product_id)))) return false;
    if (c.sources.includes(NO_SOURCES_SELECTED)) return false;
    if (c.sources.length && !c.sources.includes(order.source)) return false;
    if (c.countries.includes(NO_COUNTRIES_SELECTED)) return false;
    if (c.countries.length && !c.countries.includes(String(order.country || '').toUpperCase())) return false;
    if (Array.isArray(c.states) && c.states.includes(NO_US_STATES_SELECTED) && String(order.country || '').toUpperCase() === 'US') return false;
    if (Array.isArray(c.states) && c.states.length && !c.states.includes(NO_US_STATES_SELECTED) && String(order.country || '').toUpperCase() === 'US' && !c.states.includes(normalizeUsStateCode(order.state))) return false;
    if (Number.isFinite(minQuantity) && minQuantity > 0 && qty < minQuantity) return false;
    if (Number.isFinite(maxQuantity) && maxQuantity > 0 && qty > maxQuantity) return false;
    if (c.requireProduct && !items.every(item => item.product_id)) return false;
    if (c.requireShippingAddress && ![order.first_name || order.last_name, order.address_line1, order.city, order.postal_code, order.country].every(value => String(value || '').trim())) return false;
    return items.length > 0;
  });

  const buildRulePayload = (overrides = {}) => {
    const nextForm = {
      ...form,
      ...overrides,
      criteria:{ ...form.criteria, ...(overrides.criteria || {}) },
      mapping:overrides.mapping || form.mapping,
    };
    return {
      name: nextForm.destination,
      destination: nextForm.destination,
      active: true,
      criteria: nextForm.criteria,
      mapping: nextForm.mapping,
    };
  };

  const saveRule = async (overrides = {}, successMessage = 'Saved.') => {
    setSaving(true);
    setError('');
    setMessage('');
    const payload = buildRulePayload(overrides);
    const path = editing ? `/api/export-rules/${selectedId}` : '/api/export-rules';
    const { ok, data } = await api(editing ? 'PATCH' : 'POST', path, payload);
    setSaving(false);
    if (!ok) {
      setError(data?.error || 'Could not save.');
      return false;
    }
    setMessage(successMessage);
    setSelectedId(data.rule.id);
    await loadRules(data.rule.id);
    return true;
  };

  const deleteRule = async () => {
    if (!selectedId) return;
    const { ok } = await api('DELETE', `/api/export-rules/${selectedId}`);
    if (ok) {
      setSelectedId(null);
      setForm({ ...EXPORT_RULE_INITIAL, criteria:{ ...EXPORT_RULE_INITIAL.criteria }, mapping:[...EXPORT_RULE_INITIAL.mapping] });
      setError('');
      setMessage('');
      await loadRules(null);
    }
  };

  const refundsNote = data => (data?.refundsUnchecked?.length ? ` ${data.refundsUnchecked.join(' and ')} did not answer, so look there for new refunds yourself.` : '');
  const downloadRuleCsv = async markSent => {
    if (!selectedId) return;
    setError('');
    setMessage('');
    setCsvBusy(true);
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/csv`, { markRouted:markSent, includeSent:csvIncludeSent });
    setCsvBusy(false);
    if (!ok) {
      setError(data?.error || 'Could not make the file.');
      return;
    }
    saveTextFile(data.csv || '', data.filename || `omnifill-export-${selectedId}.csv`);
    setCsvIncludeSent(false);
    setMessage(`${ofPlural(data.orderCount || 0, 'order')} downloaded${markSent ? selectedRule?.shipping ? ' and marked as sent' : '' : '. Nothing was marked as sent'}.${refundsNote(data)}`);
    refreshRuleLogs();
    onOrdersChanged?.();
    await loadRules(selectedId, { silent:true });
  };

  const loadSftpConfig = useCallback(async (ruleId = selectedId) => {
    if (!ruleId) return;
    const { ok, data } = await api('GET', `/api/export-rules/${ruleId}/sftp`);
    if (!ok) return;
    setSftpConfig(data);
    setSftpForm(f => ({
      ...f,
      host:data.connection?.host || '',
      port:data.connection?.port || 22,
      username:data.connection?.username || '',
      password:'',
      privateKey:'',
      passphrase:'',
      remotePath:data.connection?.remotePath || '/inbound/orders',
      filePrefix:data.connection?.filePrefix || 'omnifill_orders',
      autoPush:!!data.autoPush,
    }));
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) loadSftpConfig(selectedId);
    else setSftpConfig(null);
  }, [selectedId, loadSftpConfig]);

  const saveSftpConfig = async () => {
    if (!selectedId) return;
    setSftpSaving(true);
    setError('');
    setMessage('');
    const payload = {
      host:sftpForm.host,
      port:sftpForm.port,
      username:sftpForm.username,
      password:sftpForm.password,
      privateKey:sftpForm.privateKey,
      passphrase:sftpForm.passphrase,
      remotePath:sftpForm.remotePath,
      filePrefix:sftpForm.filePrefix,
      autoPush:sftpForm.autoPush,
    };
    const { ok, data } = await api('PUT', `/api/export-rules/${selectedId}/sftp`, payload);
    setSftpSaving(false);
    if (!ok) {
      setError(data?.error || 'Could not save SFTP settings.');
      return;
    }
    setMessage('SFTP settings saved.');
    await loadSftpConfig(selectedId);
    await loadRules(selectedId, { silent:true });
  };

  const testSftpConfig = async () => {
    if (!selectedId) return;
    setSftpSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/sftp/test`, {});
    setSftpSaving(false);
    if (!ok) {
      setError(data?.error || 'SFTP test failed.');
      await loadSftpConfig(selectedId);
      return;
    }
    setMessage(data?.message || 'SFTP connection succeeded.');
    await loadSftpConfig(selectedId);
  };

  const pingSftpConfig = async () => {
    if (!selectedId) return;
    setSftpSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/sftp/ping`, {});
    setSftpSaving(false);
    if (!ok) {
      setError(data?.error || 'SFTP test ping failed.');
      await loadSftpConfig(selectedId);
      return;
    }
    setMessage(data?.message || 'SFTP test ping delivered.');
    refreshRuleLogs();
    await loadSftpConfig(selectedId);
  };

  const pushSftpNow = async () => {
    if (!selectedId) return;
    setSftpSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/sftp/send`, { markRouted:true });
    setSftpSaving(false);
    if (!ok) {
      setError(data?.error || 'Could not push orders to SFTP.');
      return;
    }
    setMessage(data.skipped ? 'No matching paid orders to push.' : `${data.rowCount || 0} order${data.rowCount === 1 ? '' : 's'} pushed to SFTP.`);
    refreshRuleLogs();
    onOrdersChanged?.();
    await loadSftpConfig(selectedId);
    await loadRules(selectedId, { silent:true });
  };

  const toggleSftpAutoPush = async checked => {
    if (!selectedId) return;
    setSftpForm(f => ({ ...f, autoPush:checked }));
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/sftp/auto-push`, { enabled:checked });
    if (!ok) {
      setError(data?.error || 'Configure SFTP before enabling auto-push.');
      setSftpForm(f => ({ ...f, autoPush:!checked }));
      return;
    }
    await loadSftpConfig(selectedId);
    await loadRules(selectedId, { silent:true });
  };

  const loadShipbobConfig = useCallback(async (ruleId = selectedId) => {
    if (!ruleId) return;
    const { ok, data } = await api('GET', `/api/export-rules/${ruleId}/shipbob`);
    if (!ok) return;
    setShipbobConfig(data);
    setShipbobForm(f => ({
      ...f,
      token:'',
      channelId:data.connection?.channelId || '',
      shippingMethod:data.connection?.shippingMethod || 'Standard',
      orderType:data.connection?.orderType || 'DTC',
      locationId:data.connection?.locationId || '',
      autoPush:!!data.autoPush,
    }));
  }, [selectedId]);

  useEffect(() => {
    if (selectedId) loadShipbobConfig(selectedId);
    else setShipbobConfig(null);
  }, [selectedId, loadShipbobConfig]);

  const saveShipbobConfig = async () => {
    if (!selectedId) return;
    setShipbobSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('PUT', `/api/export-rules/${selectedId}/shipbob`, shipbobForm);
    setShipbobSaving(false);
    if (!ok) {
      setError(data?.error || 'Could not save ShipBob settings.');
      return;
    }
    setMessage('ShipBob settings saved.');
    await loadShipbobConfig(selectedId);
    await loadRules(selectedId, { silent:true });
  };

  const testShipbobConfig = async () => {
    if (!selectedId) return;
    setShipbobSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/shipbob/test`, {});
    setShipbobSaving(false);
    if (!ok) {
      setError(data?.error || 'ShipBob test failed.');
      await loadShipbobConfig(selectedId);
      return;
    }
    setMessage(data?.message || 'ShipBob connection succeeded.');
    await loadShipbobConfig(selectedId);
  };

  const pingShipbobConfig = async () => {
    if (!selectedId) return;
    setShipbobSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/shipbob/ping`, {});
    setShipbobSaving(false);
    if (!ok) {
      setError(data?.error || 'ShipBob test ping failed.');
      await loadShipbobConfig(selectedId);
      return;
    }
    const refText = data?.externalRef ? ` Reference: ${data.externalRef}.` : '';
    setMessage(`${data?.message || 'ShipBob test ping succeeded.'}${refText}`);
    refreshRuleLogs();
    await loadShipbobConfig(selectedId);
  };

  const pushShipbobNow = async () => {
    if (!selectedId) return;
    setShipbobSaving(true);
    setError('');
    setMessage('');
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/shipbob/send`, { markRouted:true });
    setShipbobSaving(false);
    if (!ok) {
      setError(data?.error || 'Could not send orders to ShipBob.');
      return;
    }
    setMessage(data.skipped ? 'No matching paid orders to send.' : `${data.rowCount || 0} order${data.rowCount === 1 ? '' : 's'} sent to ShipBob.`);
    refreshRuleLogs();
    onOrdersChanged?.();
    await loadShipbobConfig(selectedId);
    await loadRules(selectedId, { silent:true });
  };

  const toggleShipbobAutoPush = async checked => {
    if (!selectedId) return;
    setShipbobForm(f => ({ ...f, autoPush:checked }));
    const { ok, data } = await api('POST', `/api/export-rules/${selectedId}/shipbob/auto-push`, { enabled:checked });
    if (!ok) {
      setError(data?.error || 'Configure ShipBob before enabling auto-send.');
      setShipbobForm(f => ({ ...f, autoPush:!checked }));
      return;
    }
    await loadShipbobConfig(selectedId);
    await loadRules(selectedId, { silent:true });
  };

  // Sending through the warehouse's own Omnifill workspace.
  const partnerCall = async (method, path, body, done, sent) => {
    setPartnerBusy(true);
    setError('');
    setMessage('');
    const { ok, data } = await api(method, path, body);
    setPartnerBusy(false);
    if (!ok) { setError(data?.error || 'That did not work. Try again.'); return; }
    if (sent) { refreshRuleLogs(); onOrdersChanged?.(); }
    await loadRules(selectedId, { silent:true });
    setMessage(done(data));
  };
  const linkPartner = partner => partnerCall('PUT', `/api/export-rules/${selectedId}/partner`, { partnerId:partner?.id || null },
    () => (partner ? `Connected. ${partner.name} sees the batches you send from here, and nothing else.` : 'You send this warehouse its orders another way now.'));
  const endPartner = partner => partnerCall('DELETE', `/api/warehouse-links/${partner.id}`, undefined, () => `${partner.name} is disconnected and sees nothing of yours any more.`);
  const sendToPartner = () => partnerCall('POST', `/api/export-rules/${selectedId}/partner/send`, {}, data => `${ofPlural(data.orderCount, 'order')} sent to ${selectedRule.partnerName}.${refundsNote(data)}`, true);

  const productLabel = id => {
    const product = products.find(p => Number(p.id) === Number(id));
    return product ? `${product.name}${product.sku ? ` (${product.sku})` : ''}` : `Product ${id}`;
  };
  const sourceLabel = source => source === 'manual' ? 'Manual import' : (PLATFORM_CFG[source]?.label || source);
  const countryLabel = code => ALL_COUNTRIES.find(country => country.code === code)?.name || code;
  const selectedSummary = (items, emptyLabel, labelFn = v => v) => {
    if (!items?.length) return emptyLabel;
    if (items.length <= 2) return items.map(labelFn).join(', ');
    return `${items.slice(0, 2).map(labelFn).join(', ')} +${items.length - 2}`;
  };
  const explicitProducts = () => form.criteria.productIds.includes(NO_PRODUCTS_SELECTED)
    ? []
    : form.criteria.productIds.length
    ? form.criteria.productIds.filter(id => fulfillableProductIds.map(Number).includes(Number(id)))
    : fulfillableProductIds;
  const setProducts = ids => {
    const fulfillable = new Set(fulfillableProductIds.map(Number));
    const clean = Array.from(new Set(ids)).filter(id => fulfillable.has(Number(id)));
    setCriteria({ productIds: clean.length === fulfillableProductIds.length ? [] : clean.length === 0 ? [NO_PRODUCTS_SELECTED] : clean });
  };
  const productSelected = id => explicitProducts().map(Number).includes(Number(id));
  const toggleProduct = id => {
    const current = explicitProducts();
    setProducts(productSelected(id) ? current.filter(value => Number(value) !== Number(id)) : [...current, id]);
  };
  const selectedProductSummary = () => {
    if (form.criteria.productIds.includes(NO_PRODUCTS_SELECTED)) return 'No products';
    if (form.criteria.productIds.length && explicitProducts().length === 0) return 'No products';
    if (!form.criteria.productIds.length) return 'All products';
    return selectedSummary(explicitProducts(), 'All products', productLabel);
  };
  const explicitCountries = () => form.criteria.countries.includes(NO_COUNTRIES_SELECTED) ? [] : form.criteria.countries.length ? form.criteria.countries : ALL_COUNTRY_CODES;
  const setCountries = codes => {
    const clean = Array.from(new Set(codes)).filter(code => ALL_COUNTRY_CODES.includes(code));
    setCriteria({ countries: clean.length === ALL_COUNTRY_CODES.length ? [] : clean.length === 0 ? [NO_COUNTRIES_SELECTED] : clean });
  };
  const countrySelected = code => explicitCountries().includes(code);
  const toggleCountry = code => {
    const current = explicitCountries();
    setCountries(current.includes(code) ? current.filter(c => c !== code) : [...current, code]);
  };
  const countryShortcutState = shortcut => {
    const selected = new Set(explicitCountries());
    const hits = shortcut.codes.filter(code => selected.has(code)).length;
    return hits === shortcut.codes.length ? 'all' : hits > 0 ? 'some' : 'none';
  };
  const countryCodesState = codes => {
    const selected = new Set(explicitCountries());
    const hits = codes.filter(code => selected.has(code)).length;
    return hits === codes.length ? 'all' : hits > 0 ? 'some' : 'none';
  };
  const toggleCountryShortcut = shortcut => {
    if (!form.criteria.countries.length) {
      setCountries(shortcut.codes);
      return;
    }
    toggleCountryCodes(shortcut.codes);
  };
  const toggleCountryCodes = codes => {
    const state = countryCodesState(codes);
    const current = explicitCountries();
    setCountries(state === 'all' ? current.filter(code => !codes.includes(code)) : [...current, ...codes]);
  };
  const explicitUsStates = () => Array.isArray(form.criteria.states) && form.criteria.states.includes(NO_US_STATES_SELECTED) ? [] : Array.isArray(form.criteria.states) && form.criteria.states.length ? form.criteria.states : ALL_US_STATE_CODES;
  const setUsStates = codes => {
    const clean = Array.from(new Set(codes.map(normalizeUsStateCode))).filter(code => ALL_US_STATE_CODES.includes(code));
    setCriteria({ states: clean.length === ALL_US_STATE_CODES.length ? [] : clean.length === 0 ? [NO_US_STATES_SELECTED] : clean });
  };
  const usStateSelected = code => explicitUsStates().includes(code);
  const usStateCodesState = codes => {
    const selected = new Set(explicitUsStates());
    const hits = codes.filter(code => selected.has(code)).length;
    return hits === codes.length ? 'all' : hits > 0 ? 'some' : 'none';
  };
  const toggleUsStateCodes = codes => {
    const state = usStateCodesState(codes);
    const current = explicitUsStates();
    setUsStates(state === 'all' ? current.filter(code => !codes.includes(code)) : [...current, ...codes]);
  };
  const selectedUsStateSummary = () => {
    if (Array.isArray(form.criteria.states) && form.criteria.states.includes(NO_US_STATES_SELECTED)) return 'No US states';
    if (!Array.isArray(form.criteria.states) || !form.criteria.states.length) return 'All US states';
    return selectedSummary(form.criteria.states, 'All US states', code => code);
  };
  const selectedDestinationSummary = () => {
    const countrySummary = form.criteria.countries.includes(NO_COUNTRIES_SELECTED)
      ? 'No countries'
      : form.criteria.countries.length
      ? selectedSummary(form.criteria.countries, 'All countries', code => `${countryLabel(code)} (${code})`)
      : 'All countries';
    return countrySelected('US') && Array.isArray(form.criteria.states) && form.criteria.states.length
      ? `${countrySummary}; ${selectedUsStateSummary()}`
      : countrySummary;
  };
  const explicitSources = () => form.criteria.sources.includes(NO_SOURCES_SELECTED) ? [] : form.criteria.sources.length ? form.criteria.sources : sourceOptions;
  const setSources = values => {
    const clean = Array.from(new Set(values)).filter(value => sourceOptions.includes(value));
    setCriteria({ sources: clean.length === sourceOptions.length ? [] : clean.length === 0 ? [NO_SOURCES_SELECTED] : clean });
  };
  const sourceSelected = source => explicitSources().includes(source);
  const toggleSource = source => {
    const current = explicitSources();
    setSources(current.includes(source) ? current.filter(value => value !== source) : [...current, source]);
  };
  const advancedActiveCount = [
    form.criteria.sources?.includes(NO_SOURCES_SELECTED) || form.criteria.sources?.length,
    form.criteria.minQuantity,
    form.criteria.maxQuantity,
    form.criteria.requireProduct,
    form.criteria.requireShippingAddress,
  ].filter(Boolean).length;
  // Shipping and sending words used around the page.
  const method = methodIdForRule(selectedRule);
  const autoSend = method === 'sftp' ? !!selectedRule?.sftpAutoPush : method === 'shipbob' ? !!selectedRule?.shipbobAutoPush : false;
  const methodName = { none:'File you download', sftp:'SFTP upload', shipbob:'ShipBob', partner:`In Omnifill, to ${selectedRule?.partnerName}` }[method];
  const sendBusy = csvBusy || sftpSaving || shipbobSaving || partnerBusy;
  const dirty = !!selectedRule && JSON.stringify(form) !== JSON.stringify(ruleToForm(selectedRule));
  const orderedRules = [...rules].sort((a, b) => Number(a.criteria?.allOrders === true) - Number(b.criteria?.allOrders === true));
  const togglePanel = id => { setPanel(current => current === id ? '' : id); setPart(''); };
  const togglePart = id => setPart(current => current === id ? '' : id);
  const missingSkuCount = matchingOrders.filter(order => orderItemsForDisplay(order).some(item => !String(item.display_sku || item.product_sku || item.sku || '').trim())).length;
  const requestSendMethodSupport = () => {
    const draft = {
      category:'Export / 3PL',
      subject:'Another way to send orders',
      message:['Warehouse or platform:', 'How they accept orders:', 'Sample file or API docs:', 'Orders per month:'].join('\n'),
    };
    try { sessionStorage.setItem('omnifill_support_draft', JSON.stringify(draft)); } catch {}
    onNavigate?.('help');
  };
  const sendBatch = () => (method === 'partner' ? sendToPartner() : method === 'sftp' ? pushSftpNow() : method === 'shipbob' ? pushShipbobNow() : downloadRuleCsv(true));

  const setupRow = (id, Icon, title, summary, content) => (
    <div className="of-setup" key={id}>
      <button type="button" className="of-row is-compact" aria-expanded={panel === id} onClick={() => togglePanel(id)}>
        <Icon size={18} strokeWidth={1.8}/>
        <span className="of-row-text"><span className="of-strong">{title}</span> <span className="of-muted">{summary}</span></span>
        <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
      </button>
      {panel === id && <div className="of-setup-body">{content()}</div>}
    </div>
  );
  const partRow = (id, title, summary, content) => (
    <div className="of-setup" key={id}>
      <button type="button" className="of-row is-compact" aria-expanded={part === id} onClick={() => togglePart(id)}>
        <span className="of-row-text"><span className="of-strong">{title}</span> <span className="of-muted">{summary}</span></span>
        <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
      </button>
      {part === id && <div className="of-setup-body">{content()}</div>}
    </div>
  );
  const check = (key, checked, onChange, content, title) => (
    <label key={key} className="of-check" title={title}><input type="checkbox" checked={!!checked} onChange={onChange}/>{content}</label>
  );
  const allOrNone = (onAll, onNone) => (
    <div className="of-inline" style={{ gap:18 }}><OfLink onClick={onAll}>Select all</OfLink><OfLink onClick={onNone}>Clear</OfLink></div>
  );

  const countriesPanel = () => {
    const query = countrySearch.trim().toLowerCase();
    const groups = COUNTRY_GROUPS.map(group => ({
      ...group,
      countries:group.countries
        .filter(([code, name]) => !query || code.toLowerCase().includes(query) || name.toLowerCase().includes(query))
        .sort((a, b) => a[1].localeCompare(b[1])),
    })).filter(group => group.countries.length);
    return (
      <>
        <div className="of-inline" style={{ gap:18 }}>
          <input className="of-field" type="search" value={countrySearch} onChange={event => setCountrySearch(event.target.value)} placeholder="Search countries" aria-label="Search countries"/>
          {allOrNone(() => setCountries(ALL_COUNTRY_CODES), () => setCountries([]))}
        </div>
        <div className="of-inline" style={{ gap:'4px 20px' }}>
          {EXPORT_REGION_SHORTCUTS.map(shortcut => check(
            shortcut.name, countryShortcutState(shortcut) === 'all', () => toggleCountryShortcut(shortcut),
            <><img className="of-flag" src={`/assets/circle-flags/flags/${shortcut.flag}.svg`} alt=""/>{shortcut.name}</>
          ))}
        </div>
        {countrySelected('US') && (
          <div>
            <OfLink aria-expanded={usStatesOpen} onClick={() => setUsStatesOpen(open => !open)}>US states: {selectedUsStateSummary()}</OfLink>
            {usStatesOpen && (
              <>
                {allOrNone(() => setUsStates(ALL_US_STATE_CODES), () => setUsStates([]))}
                <div className="of-checks">{US_STATE_OPTIONS.map(([code, name]) => check(code, usStateSelected(code), () => toggleUsStateCodes([code]), name))}</div>
              </>
            )}
          </div>
        )}
        {groups.length === 0 && <p className="of-muted">No country matches that search.</p>}
        {groups.map(group => {
          const codes = group.countries.map(([code]) => code);
          const count = codes.filter(countrySelected).length;
          const open = !!query || !!openCountryGroups[group.name];
          return (
            <div key={group.name}>
              <div className="of-inline">
                {check('all', count === codes.length, () => toggleCountryCodes(codes), <span className="of-strong">{group.name}</span>)}
                <OfLink aria-expanded={open} onClick={() => setOpenCountryGroups(groupsOpen => ({ ...groupsOpen, [group.name]:!open }))}>{count} of {codes.length}, {open ? 'hide' : 'show'}</OfLink>
              </div>
              {open && (
                <div className="of-checks">
                  {group.countries.map(([code, name]) => check(
                    code, countrySelected(code), () => toggleCountry(code),
                    <><img className="of-flag" src={`/assets/circle-flags/flags/${code.toLowerCase()}.svg`} alt=""/>{name}</>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </>
    );
  };

  const productsPanel = () => (products.length === 0
    ? <p>No products yet. <OfLink onClick={() => onNavigate?.('products')}>Add products</OfLink></p>
    : (
      <>
        {allOrNone(() => setProducts(fulfillableProductIds), () => setProducts([]))}
        <div className="of-checks is-wide">
          {fulfillableProducts.map(product => check(
            product.id, productSelected(product.id), () => toggleProduct(product.id),
            <><ProductThumb src={product.image_data} size={26}/><span className="is-cut">{product.name || 'Untitled product'}</span><span className="of-muted">{product.sku || 'No SKU'}</span></>
          ))}
        </div>
      </>
    ));

  const datesPanel = () => (
    <>
      <div className="of-inline" style={{ gap:'4px 22px' }}>
        {[['', 'Any date'], ['today', 'Today'], ['last7', 'Last 7 days'], ['last30', 'Last 30 days'], ['custom', 'Between two dates']].map(([value, label]) => (
          <label key={value || 'any'} className="of-check">
            <input type="radio" name="order-dates" checked={(form.criteria.datePreset || '') === value} onChange={() => setCriteria({ datePreset:value, dateFrom:value === 'custom' ? timelineBounds.from : '', dateTo:value === 'custom' ? timelineBounds.to : '' })}/>{label}
          </label>
        ))}
      </div>
      {form.criteria.datePreset === 'custom' && (
        <div className="of-inline" style={{ gap:18 }}>
          <label className="of-label">From<input className="of-field" type="date" value={timelineBounds.from} max={timelineBounds.to || undefined} onChange={event => setCriteria({ datePreset:'custom', dateFrom:event.target.value, dateTo:timelineBounds.to })}/></label>
          <label className="of-label">Until<input className="of-field" type="date" value={timelineBounds.to} min={timelineBounds.from || undefined} onChange={event => setCriteria({ datePreset:'custom', dateFrom:timelineBounds.from, dateTo:event.target.value })}/></label>
        </div>
      )}
      {form.criteria.datePreset === 'custom' && form.criteria.dateFrom && form.criteria.dateTo && form.criteria.dateFrom > form.criteria.dateTo && <p className="of-bad">The first date must be before the second one.</p>}
      <p className="of-muted">You do not need dates to avoid sending twice. Every warehouse remembers what it already got.</p>
    </>
  );

  const limitsPanel = () => (
    <>
      <div className="of-inline" style={{ gap:18 }}><span className="of-strong">Sources</span>{allOrNone(() => setSources(sourceOptions), () => setSources([]))}</div>
      <div className="of-checks">{sourceOptions.map(source => check(source, sourceSelected(source), () => toggleSource(source), <><OfSourceLogo source={source}/><span className="is-cut">{sourceLabel(source)}</span></>))}</div>
      <div className="of-inline" style={{ gap:18 }}>
        <label className="of-label">At least this many items<input className="of-field" type="number" min="0" value={form.criteria.minQuantity ?? ''} placeholder="Any" onChange={event => setCriteria({ minQuantity:event.target.value })}/></label>
        <label className="of-label">At most this many items<input className="of-field" type="number" min="0" value={form.criteria.maxQuantity ?? ''} placeholder="Any" onChange={event => setCriteria({ maxQuantity:event.target.value })}/></label>
      </div>
      {check('product', form.criteria.requireProduct, event => setCriteria({ requireProduct:event.target.checked }), 'Hold an order until every item has a product')}
      {check('address', form.criteria.requireShippingAddress, event => setCriteria({ requireShippingAddress:event.target.checked }), 'Hold an order until it has a name, street, city, postal code and country')}
    </>
  );

  const formatPanel = () => (method === 'partner' && selectedRule.partnerFormat ? (
    <>
      <p>{selectedRule.partnerName} set these columns for all its clients. Your own columns come back if you send another way.</p>
      <div className="of-scroll">
        <table className="of-table is-file">
          <thead><tr><th>Column in the file</th><th>What goes in it</th></tr></thead>
          <tbody>{selectedRule.partnerFormat.map((row, index) => <tr key={index}><td>{row.header}</td><td>{fields.find(field => field.key === row.field)?.label || row.field}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  ) : (
    <>
      <div className="of-scroll">
        <table className="of-table is-form">
          <thead><tr><th>Column in the file</th><th>What goes in it</th><th></th></tr></thead>
          <tbody>
            {form.mapping.map((row, index) => (
              <tr key={index}>
                <td><input className="of-field" value={row.header} aria-label={`Column ${index + 1} name`} onChange={event => setMappingRow(index, { header:event.target.value })}/></td>
                <td><select className="of-field" value={row.field} aria-label={`Column ${index + 1} content`} onChange={event => setMappingRow(index, { field:event.target.value })}>{fields.map(field => <option key={field.key} value={field.key}>{field.label}</option>)}</select></td>
                <td>
                  <span className="of-inline" style={{ flexWrap:'nowrap', gap:4 }}>
                    <button type="button" className="of-icon" title="Move up" disabled={index === 0} onClick={() => moveMappingRow(index, -1)}><ChevronUp size={18} strokeWidth={1.8}/></button>
                    <button type="button" className="of-icon" title="Move down" disabled={index === form.mapping.length - 1} onClick={() => moveMappingRow(index, 1)}><ChevronDown size={18} strokeWidth={1.8}/></button>
                    <button type="button" className="of-icon" title="Remove column" onClick={() => removeMappingRow(index)}><Trash2 size={17} strokeWidth={1.8}/></button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <OfLink Icon={Plus} onClick={addMappingRow}>Add a column</OfLink>
      {partRow('formats', 'Use another format', selectedCsvFormat ? `Now ${selectedCsvFormat.name}` : selectedProfile ? `Now ${selectedProfile.name}` : `${csvFormats.length} saved, ${EXPORT_PROFILES.length} ready-made`, () => (
        <>
          <input className="of-field" type="search" value={profileSearch} onChange={event => setProfileSearch(event.target.value)} placeholder="Search formats" aria-label="Search formats"/>
          {csvFormatsLoading && <SkeletonPill width="60%" height={16}/>}
          {visibleCsvFormats.map(format => (
            <OfRow key={format.id} compact Icon={FileSpreadsheet} title={format.name} detail={ofPlural(format.mapping.length, 'column')}>
              <OfLink onClick={() => chooseCsvFormat(format)}>Use</OfLink><OfLink onClick={() => deleteCsvFormat(format)}>Delete</OfLink>
            </OfRow>
          ))}
          {visibleProfiles.map(profile => (
            <OfRow key={profile.id} compact Icon={FileSpreadsheet} title={profile.name} detail={`${profile.partner}, ${profile.region}`}><OfLink onClick={() => chooseExportProfile(profile.id)}>Use</OfLink></OfRow>
          ))}
          {!visibleCsvFormats.length && !visibleProfiles.length && <p className="of-muted">No format matches that search.</p>}
        </>
      ))}
      {partRow('save-format', 'Save these columns for other warehouses', '', () => (
        <>
          <div className="of-inline">
            <input className="of-field" value={csvFormatName} maxLength={80} placeholder="Format name" aria-label="Format name" onChange={event => { setCsvFormatName(event.target.value); setCsvFormatError(''); }}/>
            <OfButton onClick={saveCsvFormat} disabled={csvFormatSaving || !form.mapping.length}>{csvFormatSaving ? 'Saving' : 'Save format'}</OfButton>
          </div>
          <p className="of-muted">An existing name is updated. Warehouses that already use it do not change.</p>
        </>
      ))}
      {csvFormatError && <p className="of-bad">{csvFormatError}</p>}
    </>
  ));

  const field = (label, value, onChange, props = {}) => (
    <label className="of-label">{label}<input className="of-field" value={value} onChange={event => onChange(event.target.value)} {...props}/></label>
  );
  const connectionNote = config => (config?.lastError
    ? <p className="of-bad">Last error: {config.lastError}</p>
    : config?.connection?.lastTestStatus === 'ok' ? <p className="of-ok">Last test worked</p>
    : config?.connection?.lastTestStatus === 'error' ? <p className="of-bad">Last test failed</p> : null);

  const sendingPanel = () => (
    <>
      <p>{method === 'none'
        ? 'You download the file here and pass it on yourself. Ops Agent can also email it for you, on a schedule if you like.'
        : method === 'partner' ? `Press Send and the batch appears in ${selectedRule.partnerName}’s Omnifill. You see here when they pick it up and ship.`
        : autoSend ? 'New orders go out by themselves after every sync.' : 'Orders go out when you press Send.'}</p>
      {partners.map(partner => (selectedRule.partnerId === partner.id ? (
        <OfRow key={partner.id} compact Icon={Warehouse} title={partner.name} detail="Sees only the batches you send from here. No prices, no payment accounts.">
          <OfLink disabled={partnerBusy} onClick={() => linkPartner(null)}>Send another way</OfLink>
          <OfConfirm label="Disconnect" question={`${partner.name} loses sight of every order.`} yes="Disconnect" no="Keep" disabled={partnerBusy} onConfirm={() => endPartner(partner)}/>
        </OfRow>
      ) : (
        <OfRow key={partner.id} compact Icon={Warehouse} title={partner.name} detail="Uses Omnifill too and is connected to your account">
          <OfButton disabled={partnerBusy || dirty} onClick={() => linkPartner(partner)}>Send here</OfButton>
          <OfConfirm label="Disconnect" question={`End the connection with ${partner.name}?`} yes="Disconnect" no="Keep" disabled={partnerBusy} onConfirm={() => endPartner(partner)}/>
        </OfRow>
      )))}
      {method !== 'partner' && <>{partRow('sftp', 'SFTP upload', sftpConfigured ? sftpConfig.connection.host : 'Puts the file into your warehouse’s folder', () => (
        <>
          <div className="of-fields">
            {field('Host', sftpForm.host, value => setSftpForm(f => ({ ...f, host:value })), { placeholder:'sftp.warehouse.com' })}
            {field('Port', sftpForm.port, value => setSftpForm(f => ({ ...f, port:value })), { type:'number', min:1, max:65535 })}
            {field('Login name', sftpForm.username, value => setSftpForm(f => ({ ...f, username:value })), { autoComplete:'off' })}
            {field('Password', sftpForm.password, value => setSftpForm(f => ({ ...f, password:value })), { type:'password', autoComplete:'new-password', placeholder:sftpConfig?.connection?.hasPassword ? 'Saved, leave empty to keep' : '' })}
            {field('Folder', sftpForm.remotePath, value => setSftpForm(f => ({ ...f, remotePath:value })))}
            {field('File name starts with', sftpForm.filePrefix, value => setSftpForm(f => ({ ...f, filePrefix:value })))}
          </div>
          <label className="of-label">Private key, if the warehouse uses one
            <textarea className="of-field" rows={3} value={sftpForm.privateKey} placeholder={sftpConfig?.connection?.hasPrivateKey ? 'Saved, leave empty to keep' : ''} onChange={event => setSftpForm(f => ({ ...f, privateKey:event.target.value }))}/>
          </label>
          {field('Private key passphrase', sftpForm.passphrase, value => setSftpForm(f => ({ ...f, passphrase:value })), { type:'password', autoComplete:'new-password', placeholder:'Optional' })}
          {check('auto', sftpConfigured ? sftpConfig?.autoPush : sftpForm.autoPush, event => (sftpConfigured ? toggleSftpAutoPush(event.target.checked) : setSftpForm(f => ({ ...f, autoPush:event.target.checked }))), 'Send new orders by themselves after every sync')}
          {connectionNote(sftpConfig)}
          <div className="of-inline">
            <OfButton primary onClick={saveSftpConfig} disabled={sftpSaving}>{sftpSaving ? 'Saving' : 'Save SFTP'}</OfButton>
            <OfButton onClick={testSftpConfig} disabled={sftpSaving || !sftpConfigured}>Test the login</OfButton>
            <OfButton onClick={pingSftpConfig} disabled={sftpSaving || !sftpConfigured}>Send a test file</OfButton>
          </div>
        </>
      ))}
      {partRow('shipbob', 'ShipBob', shipbobConfigured ? `Channel ${shipbobConfig.connection.channelId}` : 'Creates the orders in your ShipBob account', () => (
        <>
          <div className="of-fields">
            {field('Access token', shipbobForm.token, value => setShipbobForm(f => ({ ...f, token:value })), { type:'password', autoComplete:'new-password', placeholder:shipbobConfig?.connection?.hasToken ? 'Saved, leave empty to keep' : '' })}
            {field('Channel ID', shipbobForm.channelId, value => setShipbobForm(f => ({ ...f, channelId:value })))}
            {field('Shipping method', shipbobForm.shippingMethod, value => setShipbobForm(f => ({ ...f, shippingMethod:value })))}
            {field('Order type', shipbobForm.orderType, value => setShipbobForm(f => ({ ...f, orderType:value })))}
            {field('Location ID', shipbobForm.locationId, value => setShipbobForm(f => ({ ...f, locationId:value })), { placeholder:'Optional' })}
          </div>
          {check('auto', shipbobConfigured ? shipbobConfig?.autoPush : shipbobForm.autoPush, event => (shipbobConfigured ? toggleShipbobAutoPush(event.target.checked) : setShipbobForm(f => ({ ...f, autoPush:event.target.checked }))), 'Send new orders by themselves after every sync')}
          <p className="of-muted">Every product needs the same SKU here and in ShipBob.{missingSkuCount ? ` ${ofPlural(missingSkuCount, 'order')} here ${missingSkuCount === 1 ? 'has' : 'have'} an item without a SKU.` : ''}</p>
          {connectionNote(shipbobConfig)}
          <div className="of-inline">
            <OfButton primary onClick={saveShipbobConfig} disabled={shipbobSaving}>{shipbobSaving ? 'Saving' : 'Save ShipBob'}</OfButton>
            <OfButton onClick={testShipbobConfig} disabled={shipbobSaving || !shipbobConfigured}>Test the token</OfButton>
            <OfButton onClick={pingShipbobConfig} disabled={shipbobSaving || !shipbobConfigured}>Test the channel</OfButton>
          </div>
        </>
      ))}</>}
      {partners.length === 0 && <p className="of-muted">Does your warehouse use Omnifill too? Ask it to invite you by email. Then you send with one press and see what it shipped.</p>}
      <OfLink onClick={requestSendMethodSupport}>My warehouse needs something else</OfLink>
    </>
  );

  const freePartners = selectedRule?.shipping && method === 'none' && panel !== 'sending' ? partners.filter(partner => !rules.some(rule => rule.partnerId === partner.id)) : [];
  const countriesOnlyEu = form.criteria.countries.length > 0 && form.criteria.countries.every(code => EU_COUNTRY_CODES.includes(code));

  return (
    <OfPage>
      <OfHead title="Warehouses" sub="Anywhere you ship from. They do not need an Omnifill account.">
        <OfButton Icon={Plus} onClick={startNew} disabled={createDisabled}>{creating ? 'Adding' : 'Add a warehouse'}</OfButton>
      </OfHead>
      {createError && <p className="of-bad" style={{ paddingTop:14 }}>{createError}</p>}
      {initialRulesLoading ? (
        <div className="of-section" role="status" aria-label="Loading warehouses" style={{ display:'grid', gap:18 }}>{[30, 80, 72, 76].map(width => <SkeletonPill key={width} width={`${width}%`} height={18}/>)}</div>
      ) : loadError ? (
        <div className="of-section"><p className="of-bad" style={{ marginBottom:12 }}>{loadError}</p><OfButton Icon={RefreshCw} onClick={() => loadRules(selectedId)}>Try again</OfButton></div>
      ) : (
        <>
          <OfTabs label="Warehouses" active={selectedId} tabs={orderedRules.map(rule => ({ id:rule.id, label:rule.name || rule.destination, count:rule.matchCount || null }))} onChange={id => selectRule(rules.find(rule => rule.id === id))}/>
          {selectedRule && (
            <>
              {(error || message) && <p className={error ? 'of-bad' : 'of-ok'} role="status" style={{ paddingTop:16 }}>{error || message}</p>}
              {dirty && (
                <div className="of-savebar">
                  <span className="of-row-text"><span className="of-strong">Changes not saved.</span> {ofPlural(matchingOrders.length, 'order')} fit{matchingOrders.length === 1 ? 's' : ''} this setup, sent ones included.</span>
                  <OfLink onClick={() => setForm(ruleToForm(selectedRule))}>Undo changes</OfLink>
                  <OfButton primary onClick={() => saveRule()} disabled={saving}>{saving ? 'Saving' : 'Save'}</OfButton>
                </div>
              )}
              {freePartners.map(partner => (
                <p key={partner.id} style={{ paddingTop:16 }}><b>{partner.name}</b> is connected to your account. If this is where these orders go, <OfLink onClick={() => { setPanel('sending'); setPart(''); }}>choose it under Sending</OfLink>.</p>
              ))}
              <section className="of-section">
                <div className="of-section-head">
                  <div>
                    <h2>{selectedRule.shipping ? 'Next batch' : 'Next file'}</h2>
                    <div className="of-inline" style={{ gap:'2px 14px' }}>
                      <span className={csvReadyCount ? 'of-ok' : 'of-muted'}>{csvReadyCount ? `${ofPlural(csvReadyCount, 'order')} ${selectedRule.shipping ? 'ready' : 'not downloaded yet'}` : 'Nothing waiting'}</span>
                      {csvHeldCount > 0 && <button type="button" className="of-link of-warn" aria-expanded={heldOpen} onClick={() => setHeldOpen(open => !open)}>{csvHeldCount} held until fixed</button>}
                      {csvSentCount > 0 && check('sent', csvIncludeSent, event => setCsvIncludeSent(event.target.checked), <span className="of-muted">Include {csvSentCount} already sent</span>)}
                    </div>
                  </div>
                  <div className="of-actions">
                    <OfButton Icon={Download} onClick={() => downloadRuleCsv(false)} disabled={!csvExportCount || dirty || sendBusy}>{selectedRule.shipping ? 'Only download' : 'Download a copy'}</OfButton>
                    <OfButton primary Icon={method === 'none' ? Download : Zap} onClick={sendBatch} disabled={!(method === 'none' ? csvExportCount : csvReadyCount) || dirty || sendBusy}>
                      {method === 'none'
                        ? (selectedRule.shipping ? `Download and mark as sent` : 'Download new orders')
                        : csvReadyCount ? `Send ${ofPlural(csvReadyCount, 'order')}` : 'Send'}
                    </OfButton>
                  </div>
                </div>
                {heldOpen && csvHeldCount > 0 && (
                  <div className="of-held">
                    {csvHeld.map(item => (
                      <button key={item.orderId} type="button" className="of-row is-compact" onClick={() => onNavigate?.('orders', `filter=review&order=${encodeURIComponent(item.orderId)}`)}>
                        <span className="of-row-text"><span className="of-strong">{item.orderId}</span> <span className="of-muted">{item.reasons.join(', ')}</span></span>
                        <span className="of-link">Fix <ArrowRight size={16} strokeWidth={1.8}/></span>
                      </button>
                    ))}
                    {csvHeldCount > csvHeld.length && <p className="of-muted">and {csvHeldCount - csvHeld.length} more</p>}
                  </div>
                )}
                <ExportFilePreview ruleId={selectedId} includeSent={csvIncludeSent} refreshKey={rules} total={csvExportCount}/>
              </section>
              <ExportBatchList ruleId={selectedId} shipping={selectedRule.shipping} refreshKey={rules} onChanged={async text => { setError(''); setMessage(text); onOrdersChanged?.(); await loadRules(selectedId, { silent:true, preserveForm:true }); }} onError={setError}/>
              <section className="of-section">
                <h2>Setup</h2>
                {setupRow('name', Warehouse, 'Name', form.destination || 'No name', () => field('Name', form.destination, value => setForm(f => ({ ...f, destination:value, name:value })), { placeholder:'For example EU warehouse' }))}
                {setupRow('which', SlidersHorizontal, 'Which orders', [selectedDestinationSummary(), selectedProductSummary(), timelineSummary === 'All time' ? '' : timelineSummary].filter(Boolean).join('. '), () => (
                  <>
                    {partRow('countries', 'Countries', selectedDestinationSummary(), countriesPanel)}
                    {partRow('products', 'Products', selectedProductSummary(), productsPanel)}
                    {partRow('dates', 'Order dates', timelineSummary === 'All time' ? 'Any date' : timelineSummary, datesPanel)}
                    {partRow('limits', 'Sources and limits', advancedActiveCount ? `${advancedActiveCount} set` : 'None', limitsPanel)}
                  </>
                ))}
                {setupRow('format', FileSpreadsheet, 'File format', method === 'partner' && selectedRule.partnerFormat ? `Set by ${selectedRule.partnerName}` : ofPlural(form.mapping.length, 'column'), formatPanel)}
                {selectedRule.criteria?.allOrders !== true && setupRow('sending', Zap, 'Sending', `${methodName}${method === 'none' || method === 'partner' ? '' : autoSend ? ', by itself' : ', when you press Send'}`, sendingPanel)}
                {setupRow('paperwork', FileText, 'Customs invoices', countriesOnlyEu ? 'Not needed inside the EU' : exportInvoiceMatchedCount ? `${exportInvoiceReadyCount} ready${exportInvoiceSkippedCount ? `, ${exportInvoiceSkippedCount} missing data` : ''}` : 'No orders to invoice', () => (
                  <ExportInvoiceBatch
                    key={selectedId}
                    rule={selectedRule}
                    onClose={() => setPanel('')}
                    onNavigate={onNavigate}
                    onComplete={(invoiceCount, skippedCount) => setMessage(`${ofPlural(invoiceCount, 'invoice')} downloaded${skippedCount ? `, ${ofPlural(skippedCount, 'order')} left out` : ''}.`)}
                  />
                ))}
                {setupRow('log', Clock3, 'Log', 'Every download, test and delivery', () => <ExportRuleLog ruleId={selectedId} refreshKey={logsRefreshKey}/>)}
              </section>
              {selectedRule.criteria?.allOrders !== true && (
                <div style={{ paddingTop:24 }}>
                  {confirmDelete
                    ? <div className="of-inline"><span>Delete {selectedRule.name || 'this warehouse'}? Its orders stay in Omnifill.</span><OfButton danger onClick={deleteRule}>Delete</OfButton><OfLink onClick={() => setConfirmDelete(false)}>Keep it</OfLink></div>
                    : <OfLink Icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete this warehouse</OfLink>}
                </div>
              )}
            </>
          )}
        </>
      )}
    </OfPage>
  );
};
