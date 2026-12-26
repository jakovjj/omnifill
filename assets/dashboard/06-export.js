// ─── EXPORT SCREEN ─────────────────────────────────────────────
const { Calendar = () => null } = LucideIcons;
const EXPORT_RULE_INITIAL = {
  name: '',
  destination: '',
  active: true,
  criteria: { productIds: [], sources: [], countries: [], states: [], paidOnly: true, excludeRouted: true, datePreset: '', dateFrom: '', dateTo: '', minQuantity: '', maxQuantity: '', notProductIds: [], notSources: [], postalCodes: [], notPostalCodes: [], minValue: '', maxValue: '', valueCurrency: '', minWeight: '', maxWeight: '', requireProduct: true, requireShippingAddress: true },
  mapping: EXPORT_PROFILES[0].mapping.map(([header, field]) => ({ header, field })),
  separator: 'comma',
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
  { name:'European Union', short:'EU', flag:'eu', codes:EU_COUNTRY_CODES },
  { name:'United States', short:'US', flag:'us', codes:['US'] },
  { name:'Canada', flag:'ca', codes:['CA'] },
  { name:'Australia', flag:'au', codes:['AU'] },
  { name:'United Kingdom', short:'UK', flag:'gb', codes:['GB'] },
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

const ExportBatchList = ({ ruleId, shipping, refreshKey, onChanged, onError, onTracking }) => {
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
      <div className="of-section-head"><h2>{shipping ? 'Sent batches' : 'Earlier files'}</h2>{onTracking && batches.some(batch => batch.sent) && <OfButton Icon={Upload} onClick={onTracking}>Upload tracking file</OfButton>}</div>
      {visible.map(batch => (
        <OfRow
          key={batch.id}
          Icon={FileText}
          title={exportTime(batch.createdAt)}
          detail={<>{batch.repeatOf ? `The same ${ofPlural(batch.orderCount, 'order')} as an earlier batch` : ofPlural(batch.orderCount, 'order')}. {batch.sent
            ? <>{EXPORT_METHOD_LABELS[batch.method] || 'Sent'}{batch.method === 'partner' && (batch.shippedCount ? `, ${batch.shippedCount} shipped` : batch.downloadedAt ? ', picked up by the warehouse' : ', not picked up yet')}{batch.method !== 'partner' && batch.trackedCount > 0 && `, ${batch.trackedCount === batch.orderCount ? 'all' : batch.trackedCount} with a tracking number`}</>
            : <span className="of-warn">Downloaded, {ofPlural(batch.openCount, 'order')} not marked as sent</span>}</>}
        >
          {!batch.sent && <OfButton disabled={busy} onClick={() => run(batch, 'mark-sent', data => onChanged(`${ofPlural(data.orderCount, 'order')} marked as sent.`))}>Mark as sent</OfButton>}
          {batch.canUndo && (
            <OfConfirm
              label="Mark as not sent" yes="Mark as not sent" disabled={busy}
              question={`${ofPlural(batch.orderCount, 'order')} can then be sent again.`}
              onConfirm={() => run(batch, 'undo', data => onChanged(`${ofPlural(data.orderCount, 'order')} marked as not sent.${data.autoStopped ? ' Automatic sending is off now.' : ''}`))}
            />
          )}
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
  const firstSkippedNeedsEori = skipped[0]?.issues.includes('your EORI number');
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
    if (!profile?.businessName?.trim() || !profile?.address?.trim()) {
      setError('Complete the seller name and address in Invoice settings first.');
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
                  <div style={{ fontSize:12, color:'#92400E' }}>Add the seller name and address before generating invoices. Goods that leave the EU or the UK also need your EORI number.</div>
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
                  <button type="button" onClick={firstSkippedNeedsEori ? openSettings : () => { onClose(); onNavigate?.(firstSkippedNeedsOrderValue ? 'orders' : 'products'); }} style={{ background:'#fff', border:'1px solid #F59E0B', color:'#92400E', borderRadius:8, padding:'6px 9px', fontSize:11, fontWeight:900, cursor:'pointer', whiteSpace:'nowrap' }}>
                    {firstSkippedNeedsEori ? 'Open settings' : firstSkippedNeedsOrderValue ? 'Open Orders' : 'Open Products'}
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

// What waits at a warehouse, so the list already says which one to open.
const warehouseWaiting = (rule, orders) => {
  const outside = ofOutsideDates(orders, rule);
  if (rule.matchCount) return [rule.shipping ? 'of-ok' : 'of-muted', `${ofPlural(rule.matchCount, 'order')} ${rule.shipping ? 'ready' : 'not downloaded yet'}`];
  if (rule.heldCount) return ['of-warn', `${rule.heldCount} held until fixed`];
  if (rule.overLimitCount) return ['of-warn', `${ofPlural(rule.overLimitCount, 'order')} over your free plan`];
  if (outside) return ['of-warn', `${ofPlural(outside, 'order')} outside its dates`];
  return ['of-muted', 'Nothing waiting'];
};

// Each warehouse keeps its colour, whatever is pointed at and however the list is sorted: the oldest has the first one.
const WAREHOUSE_COLORS = ['#73D04B', '#3B9BFF', '#F5B83D', '#FF8A70', '#35C4B5', '#9B84F0', '#E0709F', '#7A8CA3', '#B98A4E', '#E3D147', '#A9C437', '#C99BEA'];

// Which warehouses take each country, and the spot on the map each one's line starts from.
const warehouseAreas = (warehouses, map, counts) => {
  const picks = new Map(warehouses.map(rule => {
    const countries = rule.criteria?.countries || [];
    return [rule.id, rule.criteria?.takesRest || countries.includes(NO_COUNTRIES_SELECTED) ? [] : countries.length ? countries : ALL_COUNTRY_CODES];
  }));
  const takers = new Map(ALL_COUNTRY_CODES.map(code => {
    const all = warehouses.filter(rule => picks.get(rule.id).includes(code));
    return [code, all.length ? all : warehouses.filter(rule => rule.criteria?.takesRest)];
  }));
  // Where several take a country, the one that chose the fewest shows on the map, or all of them if they chose the same.
  const owners = new Map([...takers].map(([code, all]) => {
    const fewest = Math.min(...all.map(rule => picks.get(rule.id).length));
    return [code, all.filter(rule => picks.get(rule.id).length === fewest)];
  }));
  const used = new Set();
  const spots = new Map();
  const focus = [];
  for (const rule of warehouses) {
    let codes = ALL_COUNTRY_CODES.filter(code => owners.get(code).includes(rule));
    if (!codes.length) codes = ALL_COUNTRY_CODES.filter(code => takers.get(code).includes(rule));
    const ordered = codes.filter(code => counts[code]);
    if (codes.length > 60 && ordered.length) codes = ordered;
    focus.push(...codes);
    const areas = map ? codes.map(code => ({ code, ...areaOf(map, code) })).filter(area => area.box) : [];
    if (!areas.length) continue;
    const weight = area => Math.sqrt(area.size);
    const total = areas.reduce((sum, area) => sum + weight(area), 0);
    const [x, y] = ['x', 'y'].map(axis => areas.reduce((sum, area) => sum + area[axis] * weight(area), 0) / total);
    const far = area => Math.hypot(area.x - x, area.y - y) - weight(area) + (used.has(area.code) ? 200 : 0);
    const spot = areas.reduce((best, area) => (far(area) < far(best) ? area : best));
    used.add(spot.code);
    spots.set(rule.id, spot);
  }
  return { takers, owners, spots, focus };
};

// One warehouse above the map. Its line starts at the coloured edge, or its number says which area is its.
const WarehouseTile = ({ rule, number, color, orders, counts, codes, dim, onOpen, onPoint }) => {
  const [tone, waiting] = warehouseWaiting(rule, orders);
  const name = rule.destination || rule.name;
  const sent = orders.filter(order => !order.deleted && (order.sent_to || []).some(item => item.name === name)).length;
  const flags = [...codes].sort((a, b) => (counts[b] || 0) - (counts[a] || 0)).slice(0, 6);
  return (
    <button
      type="button" className={`of-tile${dim ? ' is-dim' : ''}`} style={{ '--lane':color }} onClick={() => onOpen(rule.id)}
      onPointerEnter={() => onPoint(rule.id)} onPointerLeave={() => onPoint(null)} onFocus={() => onPoint(rule.id)} onBlur={() => onPoint(null)}
    >
      <span className="of-tile-name">
        {number ? <i>{number}</i> : rule.partnerLogo ? <img src={rule.partnerLogo} alt=""/> : <Warehouse size={22}/>}
        <strong title={rule.name || rule.destination}>{rule.name || rule.destination}</strong>
        <ChevronRight size={16} strokeWidth={1.8}/>
      </span>
      <span className="of-tile-area">{flags.length > 0 && <span>{flags.map(code => <img key={code} className="of-flag" src={`/assets/circle-flags/flags/${code.toLowerCase()}.svg`} alt=""/>)}</span>}<em>{homeRuleRegion(rule)}</em></span>
      <span className="of-tile-now"><b className={tone}>{waiting}</b><em>{sent ? `${sent.toLocaleString('en-US')} sent` : 'None sent yet'}</em></span>
    </button>
  );
};

const WAREHOUSE_TILE = 184;
const WAREHOUSE_LINES = 5;
const WAREHOUSES_SHOWN = 12;

// The warehouses, and under them a map of what they cover. A line in its own colour joins each one to its area.
// With more than a few, or without room for one row, numbers on the map do that instead.
const WarehousesOverview = ({ rules, orders, onOpen, onAdd, addDisabled }) => {
  // Always the oldest first, so that a warehouse keeps its colour and number.
  const warehouses = rules.filter(rule => rule.shipping && rule.criteria?.allOrders !== true).sort((a, b) => a.id - b.id);
  const files = rules.filter(rule => !warehouses.includes(rule));
  const [pointed, setPointed] = useState(null);
  const [all, setAll] = useState(false);
  const [batches, setBatches] = useState(null);
  const map = useWorldMap();
  const [stageRef, width] = useBoxSize();
  const ids = warehouses.map(rule => rule.id).join();
  useEffect(() => {
    let current = true;
    Promise.all(warehouses.map(rule => api('GET', `/api/export-rules/${rule.id}/batches`).then(({ ok, data }) => (ok ? data.batches || [] : []).filter(batch => batch.sent).map(batch => ({ ...batch, rule })))))
      .then(lists => { if (current) setBatches(lists.flat().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))); });
    return () => { current = false; };
  }, [ids]);
  const counts = useMemo(() => {
    const found = {};
    for (const order of orders) if (!isIgnoredDashboardOrder(order)) found[order.country] = (found[order.country] || 0) + 1;
    return found;
  }, [orders]);
  const { takers, owners, spots, focus } = useMemo(() => warehouseAreas(warehouses, map, counts), [rules, map, counts]);
  const numbers = new Map(warehouses.map((rule, index) => [rule.id, index + 1]));
  const colors = new Map(warehouses.map((rule, index) => [rule.id, WAREHOUSE_COLORS[index % WAREHOUSE_COLORS.length]]));
  const nameOf = rule => rule.name || rule.destination;

  const height = Math.round(width < 700 ? Math.max(190, width * .5) : Math.min(Math.max(width * .29, 300), 520));
  const view = map && width ? cropTo(map, warehouses.length ? focus : Object.keys(counts), width, height) : null;
  const place = rule => { const spot = spots.get(rule.id); return spot && view && [(spot.x - view[0]) / view[2] * width, (spot.y - view[1]) / view[3] * height]; };
  const side = width < 700 ? 16 : 32;
  const gap = warehouses.length > 4 ? 20 : 32;
  const tileWidth = (width - side * 2 - gap * (warehouses.length - 1)) / warehouses.length;
  const joined = width >= 700 && warehouses.length <= WAREHOUSE_LINES && tileWidth >= WAREHOUSE_TILE;
  const placed = warehouses.map(rule => ({ rule, at:place(rule) }));
  // Joined tiles go from west to east, so that the lines never cross.
  const tiles = joined ? [...placed].sort((a, b) => (a.at?.[0] ?? 1e6) - (b.at?.[0] ?? 1e6)) : all || placed.length <= WAREHOUSES_SHOWN + 3 ? placed : placed.slice(0, WAREHOUSES_SHOWN);
  const hidden = placed.slice(tiles.length);
  // As many in a row as fit, but without a nearly empty last row.
  const fits = Math.max(1, Math.floor((width - side * 2 + 20) / (WAREHOUSE_TILE + 20)));
  const columns = joined ? tiles.length : width < 560 ? 1 : Math.ceil(tiles.length / Math.ceil(tiles.length / fits));
  const drop = joined ? 30 : 0;
  const pins = joined || placed.length < 2 ? [] : placed.filter(item => item.at).sort((a, b) => a.at[0] - b.at[0]).reduce((list, item) => {
    // The nearest free spot around the middle of the area.
    const spot = Array.from({ length:60 }, (_, step) => [item.at[0] + Math.cos(step * 2.4) * step * 2.2, item.at[1] + Math.sin(step * 2.4) * step * 2.2])
      .find(([x, y]) => x > 14 && x < width - 14 && y > 14 && y < height - 14 && list.every(other => Math.hypot(other.x - x, other.y - y) > 25)) || item.at;
    return [...list, { ...item, x:spot[0], y:spot[1] }];
  }, []);

  const stripes = new Map();
  const fill = code => {
    const list = owners.get(code) || [];
    if (!warehouses.length) return counts[code] ? WAREHOUSE_COLORS[0] : '';
    if (list.length < 2) return list[0] ? colors.get(list[0].id) : '';
    const id = `of-stripes-${list.map(rule => rule.id).join('-')}`;
    stripes.set(id, list.map(rule => colors.get(rule.id)));
    return `url(#${id})`;
  };
  ALL_COUNTRY_CODES.forEach(fill);
  const tip = code => {
    const names = (takers.get(code) || []).map(nameOf);
    const count = counts[code] ? `${ofPlural(counts[code], 'order')} so far` : '';
    return [names.join(' and ') || (warehouses.length ? 'No warehouse yet' : ''), count].filter(Boolean).join(', ');
  };
  const point = id => setPointed(warehouses.length > 1 ? id : null);

  // A file of the same orders made again is told on the first batch, not listed as new orders.
  const listed = (batches || []).filter((batch, index) => !batch.repeatOf
    || (!batches.some(other => other.id === batch.repeatOf) && batches.findIndex(other => other.repeatOf === batch.repeatOf) === index));
  const latest = listed.slice(0, width >= 1100 ? 8 : 6);
  const most = Math.max(1, ...latest.map(batch => batch.orderCount));
  const again = batch => {
    if (batch.repeatOf) return 'The same orders as an earlier batch';
    const copies = batches.filter(other => other.repeatOf === batch.id);
    return copies.length ? `Same orders made again ${copies.length === 1 ? 'on' : `${copies.length} times, last on`} ${ofDate(copies[0].createdAt)}` : '';
  };

  return (
    <div className="of-lanes-page" ref={stageRef}>
      {!warehouses.length && (
        <section className="of-section is-first">
          <div className="of-section-head"><h2>Add your first warehouse</h2><OfButton primary Icon={Plus} onClick={onAdd} disabled={addDisabled}>Add a warehouse</OfButton></div>
          <OfRow Icon={SlidersHorizontal} title="Choose its orders" detail="By country, product, shop and more"/>
          <OfRow Icon={FileSpreadsheet} title="Set its file format" detail="Pick the columns, or copy them from a file it already takes"/>
          <OfRow Icon={Zap} title="Send the first batch" detail="Download the file, or connect SFTP or a warehouse that uses Omnifill"/>
        </section>
      )}
      {warehouses.length > 0 && width > 0 && (
        <div className={`of-tiles${joined ? ' is-joined' : ''}${warehouses.length === 1 ? ' is-one' : ''}`} style={{ columnGap:gap, gridTemplateColumns:`repeat(${columns}, minmax(0, 1fr))` }}>
          {tiles.map(({ rule }) => (
            <WarehouseTile
              key={rule.id} rule={rule} number={pins.length > 0 && numbers.get(rule.id)} color={colors.get(rule.id)} orders={orders} counts={counts}
              codes={ALL_COUNTRY_CODES.filter(code => (takers.get(code) || []).includes(rule) && (counts[code] || (rule.criteria?.countries || []).length))}
              dim={pointed !== null && pointed !== rule.id} onOpen={onOpen} onPoint={point}
            />
          ))}
        </div>
      )}
      {!joined && (all || hidden.length > 0) && (
        <div className="of-tiles-more"><OfLink onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${warehouses.length} warehouses`}</OfLink>{hidden.some(({ rule }) => rule.matchCount) && <span className="of-ok">{ofPlural(hidden.reduce((sum, { rule }) => sum + (rule.matchCount || 0), 0), 'order')} ready in the others</span>}</div>
      )}
      <div className="of-stage" style={{ paddingTop:drop }}>
        <AreaMap
          map={map} view={view} height={height || 300} fill={fill} tip={tip}
          dim={code => pointed !== null && !owners.get(code)?.some(rule => rule.id === pointed)}
          onPoint={code => point(code ? owners.get(code)?.[0]?.id ?? null : null)}
          onPick={code => owners.get(code)?.[0] && onOpen(owners.get(code)[0].id)}
        >
          <defs>{[...stripes].map(([id, list]) => (
            <pattern key={id} id={id} width={list.length * 2.4} height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              {list.map((color, index) => <rect key={color} x={index * 2.4} width="2.4" height="4" fill={color}/>)}
            </pattern>
          ))}</defs>
        </AreaMap>
        {pins.map(({ rule, x, y }) => <button key={rule.id} type="button" tabIndex={-1} className={`of-pin${pointed !== null && pointed !== rule.id ? ' is-dim' : ''}`} style={{ left:x, top:y, '--lane':colors.get(rule.id) }} title={nameOf(rule)} onPointerEnter={() => point(rule.id)} onPointerLeave={() => point(null)} onClick={() => onOpen(rule.id)}>{numbers.get(rule.id)}</button>)}
        {joined && view && (
          <svg className="of-area-lines" width={width} height={height + drop} aria-hidden="true">
            {tiles.map(({ rule, at }, index) => {
              if (!at) return null;
              const start = side + index * (tileWidth + gap) + tileWidth / 2;
              const [x, y] = [at[0], at[1] + drop];
              const line = `M${start},0C${start},${Math.max(y * .5, 34)} ${x},${y * .4} ${x},${y}`;
              return (
                <g key={rule.id} className={pointed !== null && pointed !== rule.id ? 'is-dim' : ''}>
                  <path className="is-edge" d={line} pathLength="1"/>
                  <path d={line} pathLength="1" stroke={colors.get(rule.id)}/>
                  <circle cx={x} cy={y} r="6" stroke={colors.get(rule.id)}/>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {warehouses.length > 0 && batches && (
        <section className="of-section">
          <h2>Latest batches</h2>
          {!latest.length && <OfRow Icon={FileText} title="No batches yet" detail="Every batch you send shows up here, with its date and orders"/>}
          <div className="of-sent">
            {latest.map(batch => (
              <button key={`${batch.rule.id}-${batch.id}`} type="button" style={{ '--lane':colors.get(batch.rule.id) }} onClick={() => onOpen(batch.rule.id)}>
                <span>{exportTime(batch.createdAt)}</span>
                <span className="of-sent-name"><b>{nameOf(batch.rule)}</b>{again(batch) && <small>{again(batch)}</small>}</span>
                <span className="of-bar-line"><i style={{ width:`${Math.max(3, (batch.orderCount / most) * 100)}%` }}/></span>
                <b>{ofPlural(batch.orderCount, 'order')}</b>
              </button>
            ))}
          </div>
        </section>
      )}
      {files.length > 0 && (
        <section className="of-section">
          <h2>{files.every(rule => rule.criteria?.allOrders === true) ? 'File of all orders' : 'Other files'}</h2>
          {files.map(rule => {
            const isList = rule.criteria?.allOrders === true;
            const [tone, text] = warehouseWaiting(rule, orders);
            return (
              <OfRow key={rule.id} Icon={FileSpreadsheet} title={nameOf(rule)} detail={isList ? 'Every order in one file, for your own records' : homeRuleRegion(rule)} onClick={() => onOpen(rule.id)}>
                <span className={tone}>{text}</span>
                <ChevronRight size={18} strokeWidth={1.8}/>
              </OfRow>
            );
          })}
        </section>
      )}
    </div>
  );
};

// The Ops Agent can save rules while the form next to it has unsaved picks. Picks it did not touch stay.
const keepUnsavedPicks = (form, before, saved) => {
  const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
  const next = { ...saved, criteria:{ ...saved.criteria } };
  for (const key of ['name', 'destination', 'mapping', 'separator']) if (changed(form[key], before[key]) && !changed(saved[key], before[key])) next[key] = form[key];
  if (saved.criteria.takesRest !== before.criteria.takesRest) return next;
  for (const key of Object.keys(saved.criteria)) if (changed(form.criteria[key], before.criteria[key]) && !changed(saved.criteria[key], before.criteria[key])) next.criteria[key] = form.criteria[key];
  return next;
};

const ExportScreen = ({ orders = [], products = [], ordersLoading = false, onOrdersChanged, onNavigate, agentProps = {} }) => {
  // /warehouses?rules=12 is the export rules page of one warehouse.
  const [openFilter, setOpenFilter] = useState('countries');
  const [addedFilters, setAddedFilters] = useState([]);
  const [openNots, setOpenNots] = useState({});
  const [rulesPageId] = useState(() => Number(new URLSearchParams(window.location.search).get('rules')) || null);
  // /warehouses?format=12 is its file format page.
  const [formatPageId] = useState(() => Number(new URLSearchParams(window.location.search).get('format')) || null);
  // /warehouses?warehouse=12 is one warehouse. Without any of them the page lists all warehouses.
  const [warehousePageId] = useState(() => Number(new URLSearchParams(window.location.search).get('warehouse')) || null);
  const pageId = rulesPageId || formatPageId || warehousePageId;
  const [chatOpen, setChatOpen] = useState(false);
  const [rules, setRules] = useState([]);
  const [fields, setFields] = useState(EXPORT_FIELD_DEFS.map(f => ({ key:f.key, label:f.label })));
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(() => ({ ...EXPORT_RULE_INITIAL, criteria:{ ...EXPORT_RULE_INITIAL.criteria }, mapping:[...EXPORT_RULE_INITIAL.mapping] }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  // The message that says a batch went out. It comes with the truck.
  const [sentMessage, setSentMessage] = useState('');
  const [trackingFor, setTrackingFor] = useState(null);
  const [trackingUndo, setTrackingUndo] = useState(null);
  const [error, setError] = useState('');
  const [createError, setCreateError] = useState('');
  const [csvFormats, setCsvFormats] = useState([]);
  const [csvFormatsLoading, setCsvFormatsLoading] = useState(true);
  const [csvFormatBusy, setCsvFormatBusy] = useState(false);
  const [csvFormatNote, setCsvFormatNote] = useState(null);
  const [sftpSaving, setSftpSaving] = useState(false);
  const [sftpConfig, setSftpConfig] = useState(null);
  const [sftpForm, setSftpForm] = useState({ host:'', port:22, username:'', password:'', privateKey:'', passphrase:'', remotePath:'/inbound/orders', filePrefix:'omnifill_orders', autoPush:false });
  const [shipbobSaving, setShipbobSaving] = useState(false);
  const [shipbobConfig, setShipbobConfig] = useState(null);
  const [shipbobForm, setShipbobForm] = useState({ token:'', channelId:'', shippingMethod:'Standard', orderType:'DTC', locationId:'', autoPush:false });
  const [logsRefreshKey, setLogsRefreshKey] = useState(0);
  const [csvIncludeSent, setCsvIncludeSent] = useState(false);
  const [heldOpen, setHeldOpen] = useState(false);
  const [csvBusy, setCsvBusy] = useState(false);
  const [panel, setPanel] = useState('');
  const [part, setPart] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [partners, setPartners] = useState([]);
  const [invoicesFromEu, setInvoicesFromEu] = useState(false);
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
    if (rule.partnerId && rule.partnerReceives) return 'partner';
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
        setInvoicesFromEu(data.invoicesFromEu === true);
        if (data.fields?.length) setFields(data.fields);
        const nextSelected = preferredId ? nextRules.find(rule => rule.id === preferredId) : null;
        if (nextSelected) {
          setSelectedId(nextSelected.id);
          if (opts.before) setForm(form => keepUnsavedPicks(form, opts.before, ruleToForm(nextSelected)));
          else if (!opts.preserveForm) setForm(ruleToForm(nextSelected));
        } else {
          setSelectedId(null);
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

  useEffect(() => { loadRules(pageId); }, []);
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
      takesRest: rule.criteria?.takesRest === true,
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
      notProductIds: rule.criteria?.notProductIds || [],
      notSources: rule.criteria?.notSources || [],
      postalCodes: rule.criteria?.postalCodes || [],
      notPostalCodes: rule.criteria?.notPostalCodes || [],
      minValue: rule.criteria?.minValue ?? '',
      maxValue: rule.criteria?.maxValue ?? '',
      valueCurrency: rule.criteria?.valueCurrency || '',
      minWeight: rule.criteria?.minWeight ?? '',
      maxWeight: rule.criteria?.maxWeight ?? '',
      requireProduct: rule.criteria?.requireProduct === true,
      requireShippingAddress: rule.criteria?.requireShippingAddress === true,
    },
    mapping: rule.mapping?.length ? rule.mapping : EXPORT_RULE_INITIAL.mapping,
    separator: rule.separator || 'comma',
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
      newWarehouse: true,
    };
    const { ok, data } = await api('POST', '/api/export-rules', payload);
    setCreating(false);
    if (!ok) {
      setCreateError(data?.error || 'Could not add the warehouse.');
      return;
    }
    onNavigate?.('warehouses', `warehouse=${data.rule.id}`);
  };

  const setCriteria = patch => setForm(f => ({ ...f, criteria:{ ...f.criteria, ...patch } }));
  const saveCsvFormat = async (name, { columns, separator }) => {
    setCsvFormatBusy(true);
    const { ok, data } = await api('POST', '/api/csv-export-formats', { name, mapping:columns, separator });
    setCsvFormatBusy(false);
    setCsvFormatNote(ok ? ['of-ok', `${data.format.name} is saved.`] : ['of-bad', data?.error || 'That did not save. Try again.']);
    if (ok) setCsvFormats(current => [data.format, ...current.filter(format => format.id !== data.format.id)]);
  };
  const deleteCsvFormat = async format => {
    setCsvFormatBusy(true);
    const { ok, data } = await api('DELETE', `/api/csv-export-formats/${format.id}`);
    setCsvFormatBusy(false);
    setCsvFormatNote(ok ? null : ['of-bad', data?.error || 'That did not save. Try again.']);
    if (ok) setCsvFormats(current => current.filter(item => item.id !== format.id));
  };

  const matchingOrders = orders.filter(order => {
    const status = normalizeDashboardOrderStatus(order.status);
    const c = form.criteria;
    const items = orderItemsForDisplay(order);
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
    if (!rulesFiltersFit(order, items, c, products)) return false;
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
      separator: nextForm.separator,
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
    if (ok) onNavigate?.('warehouses');
    else setError('That did not work. Try again.');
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
    const text = `${ofPlural(data.orderCount || 0, 'order')} downloaded${markSent ? selectedRule?.shipping ? ' and marked as sent' : '' : '. Nothing was marked as sent'}.${refundsNote(data)}`;
    setMessage(text);
    setSentMessage(markSent && selectedRule?.shipping && data.orderCount ? text : '');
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
    const text = data.skipped ? 'No matching paid orders to push.' : `${data.rowCount || 0} order${data.rowCount === 1 ? '' : 's'} pushed to SFTP.`;
    setMessage(text);
    setSentMessage(data.rowCount ? text : '');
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
    if (!ruleId || !shipBobVisible) return;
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
    setSentMessage(sent && data?.orderCount ? done(data) : '');
  };
  const linkPartner = partner => partnerCall('PUT', `/api/export-rules/${selectedId}/partner`, { partnerId:partner?.id || null },
    () => (partner ? `Connected. ${partner.name} sees what is ready, and the names and addresses once you send it.` : 'You send this warehouse its orders another way now.'));
  const endPartner = partner => partnerCall('DELETE', `/api/warehouse-links/${partner.id}`, undefined, () => `${partner.name} is disconnected and sees nothing of yours any more.`);
  const sendToPartner = () => partnerCall('POST', `/api/export-rules/${selectedId}/partner/send`, {}, data => `${ofPlural(data.orderCount, 'order')} sent to ${selectedRule.partnerName}.${refundsNote(data)}`, true);

  const setPartnerAuto = enabled => partnerCall('POST', `/api/export-rules/${selectedId}/partner/auto-push`, { enabled },
    data => (!enabled ? 'Orders wait until you press Send.'
      : `Ready orders now go to ${selectedRule.partnerName} automatically.${data.orderCount ? ` ${ofPlural(data.orderCount, 'order')} just went out.` : ''} Orders that need a fix still wait for you.`), enabled);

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
  // A new warehouse starts with nothing chosen. The first product or shop picked then counts for every country.
  const noneChosen = form.criteria.countries.includes(NO_COUNTRIES_SELECTED) && !RULES_FILTERS.some(filter => rulesFilterOn(filter, form.criteria));
  const startChoosing = noneChosen ? { countries:[] } : {};
  const explicitProducts = () => noneChosen || form.criteria.productIds.includes(NO_PRODUCTS_SELECTED)
    ? []
    : form.criteria.productIds.length
    ? form.criteria.productIds.filter(id => fulfillableProductIds.map(Number).includes(Number(id)))
    : fulfillableProductIds;
  const selectedProductSummary = () => {
    if (noneChosen || form.criteria.productIds.includes(NO_PRODUCTS_SELECTED)) return 'No products';
    if (form.criteria.productIds.length && explicitProducts().length === 0) return 'No products';
    if (form.criteria.notProductIds.length) return `Not ${selectedSummary(form.criteria.notProductIds, '', productLabel)}`;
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
  const checksActive = [
    form.criteria.requireProduct,
    form.criteria.requireShippingAddress,
  ].filter(Boolean).length;
  // Shipping and sending words used around the page.
  const method = methodIdForRule(selectedRule);
  const partnerReceives = !!selectedRule?.partnerReceives;
  const autoSend = method === 'sftp' ? !!selectedRule?.sftpAutoPush : method === 'shipbob' ? !!selectedRule?.shipbobAutoPush : method === 'partner' && !!selectedRule?.partnerAutoSend;
  const methodName = { none:'File you download', sftp:'SFTP upload', shipbob:'ShipBob', partner:`In Omnifill, to ${selectedRule?.partnerName}` }[method];
  const sendBusy = csvBusy || sftpSaving || shipbobSaving || partnerBusy;
  const dirty = !!selectedRule && JSON.stringify(form) !== JSON.stringify(ruleToForm(selectedRule));
  const orderedRules = [...rules].sort((a, b) => Number(a.criteria?.allOrders === true) - Number(b.criteria?.allOrders === true));
  // One default warehouse gets every order that no other one chose.
  const warehouses = rules.filter(rule => rule.shipping && rule.criteria?.allOrders !== true);
  const otherWarehouses = warehouses.filter(rule => rule.id !== selectedId);
  const sharesOrders = !!selectedRule?.shipping && selectedRule.criteria?.allOrders !== true && otherWarehouses.length > 0;
  const mainRule = warehouses.find(rule => rule.criteria?.takesRest) || null;
  const isMain = sharesOrders && form.criteria.takesRest;
  const savedEmpty = sharesOrders && ['countries', 'productIds', 'sources'].some(key => (selectedRule.criteria?.[key] || []).includes(NO_COUNTRIES_SELECTED));
  const warehouseName = rule => rule.name || rule.destination;
  const setMain = main => setCriteria(main
    ? { ...RULES_NO_FILTERS, takesRest:true }
    : { takesRest:false, countries:[NO_COUNTRIES_SELECTED] });
  const ordersSummary = [
    isMain ? 'Default warehouse' : sharesOrders && form.criteria.countries.includes(NO_COUNTRIES_SELECTED) ? 'Not set yet' : `${selectedDestinationSummary()}. ${selectedProductSummary()}`,
    isMain ? '' : RULES_FILTERS.filter(filter => !['states', 'products'].includes(filter.id) && rulesFilterOn(filter, form.criteria)).map(filter => filter.label).join(', '),
    timelineSummary === 'All time' ? '' : timelineSummary,
  ].filter(Boolean).join('. ');
  const openRules = () => onNavigate?.('warehouses', `rules=${selectedId}`);
  const openFormat = () => { if (!dirty || confirm('Leave without saving your changes?')) onNavigate?.('warehouses', `format=${selectedId}`); };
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
  const partnerAuto = () => check('partner-auto', selectedRule.partnerAutoSend, event => setPartnerAuto(event.target.checked), 'Send ready orders automatically');
  const allOrNone = (onAll, onNone) => (
    <div className="of-inline" style={{ gap:18 }}><OfLink onClick={onAll}>Select all</OfLink><OfLink onClick={onNone}>Clear</OfLink></div>
  );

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
      <p className="of-muted">Dates only choose what goes into the next batch. Other orders still belong to this warehouse and wait. You do not need dates to avoid sending twice. Every warehouse remembers what it already got.</p>
    </>
  );

  const checksPanel = () => (
    <>
      {check('product', form.criteria.requireProduct, event => setCriteria({ requireProduct:event.target.checked }), 'Hold an order until every item has a product')}
      {check('address', form.criteria.requireShippingAddress, event => setCriteria({ requireShippingAddress:event.target.checked }), 'Hold an order until it has a name, street, city, postal code and country')}
    </>
  );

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
        : method === 'partner' ? `${autoSend ? 'Ready orders go' : 'Press Send and the batch goes'} straight into ${selectedRule.partnerName}’s Omnifill. You see here when they pick it up and ship.`
        : autoSend ? 'New orders go out by themselves after every sync.' : 'Orders go out when you press Send.'}</p>
      {partners.map(partner => (selectedRule.partnerId === partner.id ? (
        <OfRow key={partner.id} compact Icon={Warehouse} logo={partner.logo} title={partner.name} detail={partnerReceives ? 'Sees the product, quantity and country of your ready orders. Names and addresses only once they are sent. Never prices.' : 'Has no Omnifill plan, so it cannot receive orders here. Send it the file.'}>
          <OfLink disabled={partnerBusy} onClick={() => linkPartner(null)}>Send another way</OfLink>
          <OfConfirm label="Disconnect" question={`${partner.name} loses sight of every order.`} yes="Disconnect" no="Keep" disabled={partnerBusy} onConfirm={() => endPartner(partner)}/>
        </OfRow>
      ) : (
        <OfRow key={partner.id} compact Icon={Warehouse} logo={partner.logo} title={partner.name} detail="Uses Omnifill too and is connected to your account">
          <OfButton disabled={partnerBusy || dirty} onClick={() => linkPartner(partner)}>Send here</OfButton>
          <OfConfirm label="Disconnect" question={`End the connection with ${partner.name}?`} yes="Disconnect" no="Keep" disabled={partnerBusy} onConfirm={() => endPartner(partner)}/>
        </OfRow>
      )))}
      {method === 'partner' && partnerAuto()}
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
      {shipBobVisible && partRow('shipbob', 'ShipBob', shipbobConfigured ? `Channel ${shipbobConfig.connection.channelId}` : 'Creates the orders in your ShipBob account', () => (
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

  const freePartners = selectedRule?.shipping && method === 'none' && panel !== 'sending' ? partners.filter(partner => !selectedRule.partnerId && !rules.some(rule => rule.partnerId === partner.id)) : [];
  const countriesOnlyEu = form.criteria.countries.length > 0 && form.criteria.countries.every(code => EU_COUNTRY_CODES.includes(code));

  const saveBar = () => dirty && (
    <div className="of-savebar">
      <span className="of-row-text"><span className="of-strong">Changes not saved.</span>{isMain ? '' : ` ${ofPlural(matchingOrders.length, 'order')} fit${matchingOrders.length === 1 ? 's' : ''} this setup, sent ones included.`}</span>
      <OfLink onClick={() => setForm(ruleToForm(selectedRule))}>Undo changes</OfLink>
      <OfButton primary onClick={() => saveRule()} disabled={saving}>{saving ? 'Saving' : 'Save'}</OfButton>
    </div>
  );
  // Shown on the warehouse and on its export rules page. Only the first one links to the other.
  const ruleNotices = withLink => (
    <>
      {savedEmpty && !dirty && (
        <p style={{ paddingTop:16 }}><b>{warehouseName(selectedRule)}</b> gets no orders yet.{mainRule ? ` ${warehouseName(mainRule)} is your default warehouse and gets all the others.` : ' Orders that fit no export rule stay in your account.'} {withLink && <OfLink onClick={openRules}>Set its export rules</OfLink>}</p>
      )}
      {(selectedRule.overlaps || []).map(other => (
        <p key={other.id} className="of-warn" style={{ paddingTop:16 }}>{ofPlural(other.count, 'ready order')} fit{other.count === 1 ? 's' : ''} the export rules of {warehouseName(selectedRule)} and {other.name}. {other.gets === selectedId ? `${warehouseName(selectedRule)} gets ${other.count === 1 ? 'it' : 'them'}, because you added it first.` : other.gets ? `${other.name} gets ${other.count === 1 ? 'it' : 'them'}, because you added it first.` : `The file you make first gets ${other.count === 1 ? 'it' : 'them'}.`} {withLink && <OfLink onClick={openRules}>Change the rules</OfLink>}</p>
      ))}
    </>
  );
  const toWarehouse = () => onNavigate?.('warehouses', `warehouse=${selectedId}`);
  // from is the ready-made format somebody picked. It also names a warehouse that has no name yet.
  const saveFormat = async ({ columns, separator, from }) => {
    const unnamed = !selectedRule.name || /^(Destination #|Warehouse |Unnamed Rule #)\d+$/.test(selectedRule.name);
    const { ok, data } = await api('PATCH', `/api/export-rules/${selectedId}`, {
      ...buildRulePayload({ mapping:columns, separator }), ...(from?.partner && unnamed ? { destination:from.partner, name:from.partner } : {}),
    });
    if (!ok) return { ok, error:data?.error };
    await loadRules(selectedId, { silent:true });
    onOrdersChanged?.();
    return { ok, format:{ columns:data.rule.mapping, separator:data.rule.separator || 'comma' } };
  };

  const leaveTo = open => { if (!dirty || confirm('Leave without saving your changes?')) open(); };

  if (pageId && initialRulesLoading) {
    return <OfPage><div role="status" aria-label={formatPageId ? 'Loading file format' : rulesPageId ? 'Loading export rules' : 'Loading warehouse'} style={{ display:'grid', gap:18 }}><SkeletonPill width="46%" height={30}/><SkeletonPill width="100%" height={360} style={{ borderRadius:16 }}/></div></OfPage>;
  }

  if (formatPageId && selectedRule && !loadError) {
    const name = warehouseName(selectedRule);
    return (
      <OfFormatPage
        key={selectedId} title="File format" back={{ label:name, onClick:toWarehouse }} canEdit={!selectedRule.partnerFormat} fields={fields}
        sub={selectedRule.partnerFormat ? `${name} gets its files like this. ${selectedRule.partnerName} set it for all its clients. Your own columns come back if you send another way.` : `Set it once. Every file for ${name} comes like this.`}
        savedText={`The next file for ${name} comes like this.`}
        saved={{ columns:selectedRule.mapping, separator:selectedRule.separator || 'comma' }} onSave={saveFormat}
        library={{ formats:csvFormats, loading:csvFormatsLoading, busy:csvFormatBusy, note:csvFormatNote, onSave:saveCsvFormat, onDelete:deleteCsvFormat }}
        agent={{
          ...agentProps, params:{ page:'format', ruleId:selectedId }, products, rules, orders, onNavigate,
          intro:<><b>Show me a file this warehouse wants</b>I copy its columns, their order, the separator and the date style.</>,
          onDataChanged:() => { onOrdersChanged?.(); loadRules(selectedId, { silent:true }); },
        }}
      />
    );
  }

  if (rulesPageId && selectedRule && !loadError) {
    const name = warehouseName(selectedRule);
    // The list of all orders only has dates to choose.
    const isList = selectedRule.criteria?.allOrders === true;
    const choosing = !isMain && !isList;
    // The default warehouse still gets the other products from a country that another one chose for some products only.
    const takesAll = rule => !RULES_FILTERS.some(filter => rulesFilterOn(filter, rule.criteria || {}));
    const taken = new Map(otherWarehouses.filter(rule => !isMain || takesAll(rule)).flatMap(rule => (rule.criteria?.countries || []).filter(code => code !== NO_COUNTRIES_SELECTED).map(code => [code, warehouseName(rule)])));
    const chosenCountries = isMain ? ALL_COUNTRY_CODES.filter(code => !taken.has(code)) : explicitCountries();
    const rest = mainRule && mainRule.id !== selectedId ? warehouseName(mainRule) : '';
    const orderCounts = {};
    for (const order of orders) if (!isIgnoredDashboardOrder(order)) orderCounts[order.country] = (orderCounts[order.country] || 0) + 1;
    // On a warehouse with nothing chosen yet, a filter means these orders from every country.
    const setFilter = changes => setCriteria({ ...startChoosing, ...changes });
    // A list with nothing ticked: "is" takes nothing, "is not" takes everything.
    const pickList = (key, notKey, none, all) => {
      const not = form.criteria[notKey].length > 0 || (openNots[key] && !form.criteria[key].some(value => value !== none));
      const chosen = (not ? form.criteria[notKey] : form.criteria[key]).filter(value => value !== none);
      const put = (values, asNot) => setFilter({ [key]:asNot ? [] : values.length ? values : [none], [notKey]:asNot ? values : [] });
      return {
        not, chosen,
        toggle:value => put(chosen.includes(value) ? chosen.filter(item => item !== value) : [...chosen, value], not),
        setNot:asNot => { setOpenNots(current => ({ ...current, [key]:asNot })); put(chosen, asNot); },
        summary:chosen.length ? `${not ? 'Not ' : ''}${rulesNames(chosen.map(value => all(value)))}` : '',
      };
    };
    const productPicks = pickList('productIds', 'notProductIds', NO_PRODUCTS_SELECTED, id => products.find(product => Number(product.id) === Number(id))?.name || `Product ${id}`);
    const shopPicks = pickList('sources', 'notSources', NO_SOURCES_SELECTED, sourceLabel);
    const postalNot = form.criteria.notPostalCodes.length > 0 || (!!openNots.postal && !form.criteria.postalCodes.length);
    const postalCodes = postalNot ? form.criteria.notPostalCodes : form.criteria.postalCodes;
    const setPostal = (codes, not) => setFilter({ postalCodes:not ? [] : codes, notPostalCodes:not ? codes : [] });
    const currencies = [...new Set([form.criteria.valueCurrency, ...orders.map(order => String(order.currency || '').toUpperCase())].filter(code => /^[A-Z]{3}$/.test(code)))];
    if (!currencies.length) currencies.push('USD', 'EUR', 'GBP');
    const commonCurrency = currencies.slice().sort((a, b) => orders.filter(order => String(order.currency || '').toUpperCase() === b).length - orders.filter(order => String(order.currency || '').toUpperCase() === a).length)[0];
    const valueCurrency = form.criteria.valueCurrency || commonCurrency;
    const noWeight = fulfillableProducts.filter(product => rulesProductWeight(product) === null).length;
    const countryNames = codes => rulesNames(codes.map(rulesCountryName));
    const chosenCodes = explicitCountries();
    const countrySummary = !chosenCodes.length ? '' : chosenCodes.length === ALL_COUNTRY_CODES.length ? 'Everywhere'
      : chosenCodes.length > ALL_COUNTRY_CODES.length / 2 ? `Everywhere except ${countryNames(ALL_COUNTRY_CODES.filter(code => !chosenCodes.includes(code)))}`
      : EXPORT_REGION_SHORTCUTS.find(({ codes }) => codes.length === chosenCodes.length && codes.every(code => chosenCodes.includes(code)))?.name || countryNames(chosenCodes);
    const shownFilters = RULES_FILTERS.filter(filter => addedFilters.includes(filter.id) || rulesFilterOn(filter, form.criteria));
    const removeFilter = filter => {
      setAddedFilters(current => current.filter(id => id !== filter.id));
      setOpenNots(current => ({ ...current, productIds:filter.id === 'products' ? false : current.productIds, sources:filter.id === 'sources' ? false : current.sources, postal:filter.id === 'postal' ? false : current.postal }));
      setCriteria(filter.keys);
    };
    const filterParts = {
      states:{
        summary:form.criteria.states.length ? selectedUsStateSummary() : '',
        body:() => (<><p className="of-muted">This only narrows US orders. Other countries stay as they are.</p>{allOrNone(() => setUsStates(ALL_US_STATE_CODES), () => setUsStates([]))}<div className="of-checks">{US_STATE_OPTIONS.map(([code, state]) => check(code, usStateSelected(code), () => toggleUsStateCodes([code]), state))}</div></>),
      },
      postal:{
        summary:postalCodes.length ? `${postalNot ? 'Not ' : ''}${rulesNames(postalCodes)}` : '',
        body:() => (<><RulesIsNot label="Postal code" not={postalNot} onChange={not => { setOpenNots(current => ({ ...current, postal:not })); setPostal(postalCodes, not); }}/><RulesPostalCodes value={postalCodes} onChange={codes => setPostal(codes, postalNot)}/><p className="of-muted">Separate them with commas. 100-149 means every code that starts with 100 to 149.</p></>),
      },
      products:{
        summary:productPicks.summary,
        body:() => (!fulfillableProducts.length
          ? <p>No products yet. <OfLink onClick={() => onNavigate?.('products')}>Add products</OfLink></p>
          : <><RulesIsNot label="Product" not={productPicks.not} onChange={productPicks.setNot}/><RulesPicks searchLabel="Find a product" chosen={productPicks.chosen.map(Number)} onToggle={productPicks.toggle} items={fulfillableProducts.map(product => ({ id:Number(product.id), title:product.name || 'Untitled product', detail:product.sku || 'No SKU', picture:<ProductThumb src={product.image_data} size={36}/> }))}/></>),
      },
      sources:{
        summary:shopPicks.summary,
        body:() => (<><RulesIsNot label="Shop" not={shopPicks.not} onChange={shopPicks.setNot}/><RulesPicks searchLabel="Find a shop" chosen={shopPicks.chosen} onToggle={shopPicks.toggle} items={sourceOptions.map(source => ({ id:source, title:sourceLabel(source), picture:<OfSourceLogo source={source}/> }))}/></>),
      },
      value:{
        summary:rulesRange(form.criteria.minValue, form.criteria.maxValue, ` ${valueCurrency}`),
        body:() => (<><RulesBetween name="order value" step="0.01" min={form.criteria.minValue} max={form.criteria.maxValue} onChange={({ min, max }) => setFilter({ minValue:min, maxValue:max, valueCurrency })}>
          <OfField label="Currency"><select className="of-field" value={valueCurrency} onChange={event => setFilter({ valueCurrency:event.target.value })}>{currencies.map(code => <option key={code}>{code}</option>)}</select></OfField>
        </RulesBetween><p className="of-muted">The total of the order. Orders in another currency do not fit.</p></>),
      },
      quantity:{
        summary:rulesRange(form.criteria.minQuantity, form.criteria.maxQuantity, ' items'),
        body:() => <RulesBetween name="number of items" min={form.criteria.minQuantity} max={form.criteria.maxQuantity} onChange={({ min, max }) => setFilter({ minQuantity:min, maxQuantity:max })}/>,
      },
      weight:{
        summary:rulesRange(form.criteria.minWeight, form.criteria.maxWeight, ' kg'),
        body:() => (<><RulesBetween name="weight" unit="kg" step="0.001" min={form.criteria.minWeight} max={form.criteria.maxWeight} onChange={({ min, max }) => setFilter({ minWeight:min, maxWeight:max })}/>
          <p className="of-muted">Added up from your product weights.{noWeight ? <> {ofPlural(noWeight, 'product')} {noWeight === 1 ? 'has' : 'have'} no weight yet, and orders with {noWeight === 1 ? 'it' : 'them'} do not fit. <OfLink onClick={() => onNavigate?.('products')}>Add weights</OfLink></> : ''}</p></>),
      },
    };
    return (
      <div className={isList ? '' : 'of-rules'}>
        <div className="of-rules-form">
          <OfPage>
            <header className="of-rules-head">
              <OfLink Icon={ChevronLeft} onClick={() => leaveTo(toWarehouse)}>{name}</OfLink>
              <h1>{isList ? <Calendar size={24}/> : <SlidersHorizontal size={24}/>}{isList ? `Dates for ${name}` : 'Export rules'}</h1>
              {!isList && <span className="of-rules-ask"><OfButton Icon={MessageSquare} onClick={() => setChatOpen(true)}>Ask Ops Agent</OfButton></span>}
            </header>
            {error && <p className="of-bad" role="alert">{error}</p>}
            {ruleNotices(false)}
            {sharesOrders && (
              <RulesToggle
                title="Default warehouse"
                detail={isMain ? `${name} gets every order that no other warehouse takes. Filters do not apply.` : `Gets every order that no other warehouse takes. ${rest ? `Now ${rest}.` : 'You have none now.'}`}
                checked={isMain} onChange={setMain}
              />
            )}
            {isMain && rest && <p className="of-warn of-rules-note">Once you save, {rest} gets no orders until you set its filters.</p>}
            {isMain && <section className="of-rules-part"><RulesMap name={name} chosen={new Set(chosenCountries)} taken={taken} restName="" counts={orderCounts} onToggle={null}/></section>}
            {choosing && (
              <section className="of-rules-part">
                <div className="of-rules-title">
                  <h2>Filters</h2>
                  <span className="of-muted">{shownFilters.length ? 'An order has to fit all of them.' : `Which orders ${name} gets.`}</span>
                  <RulesAddFilter filters={RULES_FILTERS.filter(filter => !shownFilters.includes(filter))} onAdd={id => {
                    setAddedFilters(current => [...current, id]);
                    setOpenFilter(id);
                    // Nothing ticked takes nothing, so a half-made filter never lets orders through.
                    if (id === 'products') setFilter({ productIds:[NO_PRODUCTS_SELECTED] });
                    if (id === 'sources') setFilter({ sources:[NO_SOURCES_SELECTED] });
                  }}/>
                </div>
                <div className="of-filter-list">
                  <RulesFilter Icon={Flag} label="Country" summary={countrySummary} open={openFilter === 'countries'} onOpen={() => setOpenFilter(current => (current === 'countries' ? '' : 'countries'))}>
                    <div className="of-quick">
                      <RulesCountrySearch isChosen={countrySelected} onToggle={toggleCountry}/>
                      <button type="button" aria-pressed={chosenCodes.length === ALL_COUNTRY_CODES.length} onClick={() => setCountries(ALL_COUNTRY_CODES)}>All</button>
                      {EXPORT_REGION_SHORTCUTS.map(shortcut => (
                        <button key={shortcut.name} type="button" title={shortcut.name} aria-pressed={form.criteria.countries.length > 0 && countryShortcutState(shortcut) === 'all'} onClick={() => toggleCountryShortcut(shortcut)}>{rulesFlag(shortcut.flag)}{shortcut.short || shortcut.name}</button>
                      ))}
                      {!!chosenCodes.length && <OfLink onClick={() => setCountries([])}>Clear</OfLink>}
                    </div>
                    <RulesMap name={name} chosen={new Set(chosenCountries)} taken={taken} restName={rest} counts={orderCounts} onToggle={toggleCountry}/>
                    <RulesChosenCountries codes={chosenCodes} onToggle={toggleCountry}/>
                  </RulesFilter>
                  {shownFilters.map(filter => (
                    <RulesFilter
                      key={filter.id} Icon={filter.Icon} label={filter.label} summary={filterParts[filter.id].summary}
                      open={openFilter === filter.id} onOpen={() => setOpenFilter(current => (current === filter.id ? '' : filter.id))}
                      onRemove={() => removeFilter(filter)}
                    >{filterParts[filter.id].body()}</RulesFilter>
                  ))}
                </div>
              </section>
            )}
            {isList ? <section className="of-section of-stack">{datesPanel()}</section> : (
              <section className="of-rules-part">
                <div className="of-rules-title"><h2>Before sending</h2></div>
                <div>
                  <OfOpen title="Order dates" detail={timelineSummary === 'All time' ? 'Any date' : timelineSummary}>{datesPanel()}</OfOpen>
                  {selectedRule.shipping && !isList && <OfOpen title="Hold incomplete orders" detail={checksActive ? `${ofPlural(checksActive, 'check')} on` : 'Off'}>{checksPanel()}</OfOpen>}
                </div>
              </section>
            )}
          </OfPage>
          <div className={`of-rules-save${dirty ? ' is-dirty' : ''}`} role="status">
            <span>{dirty
              ? <><b>Not saved yet.</b> {isMain ? 'Gets every order that no other warehouse takes.' : `${ofPlural(matchingOrders.length, 'order')} so far fit${matchingOrders.length === 1 ? 's' : ''} these rules.`}</>
              : <>{message && <CheckCircle2 size={17} strokeWidth={2} className="of-ok"/>}{message ? `${message} ` : ''}{csvReadyCount ? `${ofPlural(csvReadyCount, 'order')} ready for ${name}.` : `No orders ready for ${name} yet.`}</>}</span>
            {dirty && <OfLink onClick={() => { setAddedFilters([]); setOpenNots({}); setForm(ruleToForm(selectedRule)); }}>Undo</OfLink>}
            <OfButton primary onClick={() => saveRule()} disabled={!dirty || saving}>{saving ? 'Saving' : 'Save rules'}</OfButton>
          </div>
        </div>
        {!isList && <aside className={`of-rules-chat${chatOpen ? ' is-open' : ''}`} aria-label="Ops Agent">
          <OpsAgentScreen
            key={selectedId}
            {...agentProps}
            rule={{ id:selectedId, name, main:isMain }}
            products={products}
            rules={rules}
            orders={orders}
            onNavigate={onNavigate}
            onClose={() => setChatOpen(false)}
            onDataChanged={() => { setMessage(''); onOrdersChanged?.(); loadRules(selectedId, { silent:true, before:ruleToForm(selectedRule) }); }}
          />
        </aside>}
      </div>
    );
  }

  if (warehousePageId && selectedRule && !loadError) {
    return (
      <OfPage>
        <header className="of-rules-head">
          <OfLink Icon={ChevronLeft} onClick={() => leaveTo(() => onNavigate?.('warehouses'))}>Warehouses</OfLink>
          <h1><OfWarehouse name={warehouseName(selectedRule)} logo={selectedRule.partnerLogo}/></h1>
        </header>
        {(error || message) && <p className={error ? 'of-bad' : 'of-ok'} role="status" style={{ paddingTop:16 }}>{error || message}{!error && trackingUndo?.text === message && <> <OfLink onClick={trackingUndo.run}>Undo</OfLink></>}{!error && message === sentMessage && <OfSentTruck key={message}/>}</p>}
        {saveBar()}
        {ruleNotices(true)}
        {freePartners.map(partner => (
          <p key={partner.id} style={{ paddingTop:16 }}><b>{partner.name}</b> is connected to your account. If this is where these orders go, <OfLink onClick={() => { setPanel('sending'); setPart(''); }}>choose it under Sending</OfLink>.</p>
        ))}
        {selectedRule.partnerId && !partnerReceives && (
          <p style={{ paddingTop:16 }}><b>{selectedRule.partnerName}</b> has no Omnifill plan, so it cannot receive orders here. Until it has one, send it the file yourself. These orders count on your plan.</p>
        )}
        <section className="of-section">
          <div className="of-section-head">
            <div>
              <h2>{selectedRule.shipping ? 'Next batch' : 'Next file'}</h2>
              <div className="of-inline" style={{ gap:'2px 14px' }}>
                <span className={csvReadyCount ? 'of-ok' : 'of-muted'}>{csvReadyCount ? `${ofPlural(csvReadyCount, 'order')} ${selectedRule.shipping ? 'ready' : 'not downloaded yet'}` : ofOutsideDates(orders, selectedRule) > 0 ? 'Nothing in these dates' : 'Nothing waiting'}</span>
                {ofOutsideDates(orders, selectedRule) > 0 && <span className="of-warn">{ofPlural(ofOutsideDates(orders, selectedRule), 'order')} outside its dates</span>}
                {csvHeldCount > 0 && <button type="button" className="of-link of-warn" aria-expanded={heldOpen} onClick={() => setHeldOpen(open => !open)}>{csvHeldCount} held until fixed</button>}
                {selectedRule.overLimitCount > 0 && <button type="button" className="of-link of-warn" onClick={() => onNavigate?.('settings', 'tab=plan')}>{ofPlural(selectedRule.overLimitCount, 'more order')} over your free plan</button>}
                {csvSentCount > 0 && check('sent', csvIncludeSent, event => setCsvIncludeSent(event.target.checked), <span className="of-muted">Include {csvSentCount} already sent</span>)}
                {method === 'partner' && partnerAuto()}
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
        {trackingFor === selectedId && (
          <SellerTrackingUpload
            orders={orders} rule={selectedRule} onClose={() => setTrackingFor(null)}
            onSaved={async (text, undo) => {
              setTrackingFor(null);
              setError('');
              setMessage(text);
              setTrackingUndo({ text, run:async () => {
                setTrackingUndo(null);
                if (await undo()) { setMessage('The tracking numbers are back to how they were.'); onOrdersChanged?.(); loadRules(selectedId, { silent:true, preserveForm:true }); }
                else setError('That did not save. Try again.');
              } });
              onOrdersChanged?.();
              await loadRules(selectedId, { silent:true, preserveForm:true });
            }}
          />
        )}
        <ExportBatchList ruleId={selectedId} shipping={selectedRule.shipping} refreshKey={rules} onTracking={selectedRule.shipping && !partnerReceives && trackingFor !== selectedId ? () => { setMessage(''); setTrackingUndo(null); setTrackingFor(selectedId); } : null} onChanged={async text => { setError(''); setMessage(text); onOrdersChanged?.(); await loadRules(selectedId, { silent:true, preserveForm:true }); }} onError={setError}/>
        <section className="of-section">
          <h2>Setup</h2>
          {setupRow('name', Warehouse, 'Name', form.destination || 'No name', () => field('Name', form.destination, value => setForm(f => ({ ...f, destination:value, name:value })), { placeholder:'For example EU warehouse' }))}
          <div className="of-setup">
            <button type="button" className="of-row is-compact" onClick={openRules}>
              <SlidersHorizontal size={18} strokeWidth={1.8}/>
              <span className="of-row-text"><span className="of-strong">Export rules</span> <span className="of-muted">{ordersSummary}</span></span>
              <ArrowRight size={18} strokeWidth={1.8} className="of-turn"/>
            </button>
          </div>
          <div className="of-setup">
            <button type="button" className="of-row is-compact" onClick={openFormat}>
              <FileSpreadsheet size={18} strokeWidth={1.8}/>
              <span className="of-row-text"><span className="of-strong">File format</span> <span className="of-muted">{selectedRule.partnerFormat ? `Set by ${selectedRule.partnerName}` : ofPlural(selectedRule.mapping.length, 'column')}</span></span>
              <ArrowRight size={18} strokeWidth={1.8} className="of-turn"/>
            </button>
          </div>
          {selectedRule.criteria?.allOrders !== true && setupRow('sending', Zap, 'Sending', `${methodName}${method === 'none' ? '' : autoSend ? ', by itself' : ', when you press Send'}`, sendingPanel)}
          {setupRow('paperwork', FileText, 'Customs invoices', countriesOnlyEu && invoicesFromEu && !exportInvoiceReadyCount ? 'Optional inside the EU' : exportInvoiceMatchedCount ? `${exportInvoiceReadyCount} ready${exportInvoiceSkippedCount ? `, ${exportInvoiceSkippedCount} missing data` : ''}` : 'No orders to invoice', () => (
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
              ? <div className="of-inline"><span>Delete {selectedRule.name || 'this warehouse'}? {isMain ? 'Its waiting orders stay in Omnifill until another warehouse takes them.' : mainRule && mainRule.id !== selectedId ? `Its waiting orders go to ${warehouseName(mainRule)}.` : 'Its orders stay in Omnifill.'}</span><OfButton danger onClick={deleteRule}>Delete</OfButton><OfLink onClick={() => setConfirmDelete(false)}>Keep it</OfLink></div>
              : <OfLink Icon={Trash2} onClick={() => setConfirmDelete(true)}>Delete this warehouse</OfLink>}
          </div>
        )}
      </OfPage>
    );
  }

  return (
    <OfPage>
      <OfHead title="Warehouses" Icon={Warehouse}>
        {(warehouses.length > 0 || initialRulesLoading) && <OfButton Icon={Plus} onClick={startNew} disabled={createDisabled}>{creating ? 'Adding' : 'Add a warehouse'}</OfButton>}
      </OfHead>
      {createError && <p className="of-bad" style={{ paddingTop:14 }}>{createError}</p>}
      {initialRulesLoading ? (
        <div className="of-section" role="status" aria-label="Loading warehouses" style={{ display:'grid', gap:18 }}>{[30, 80, 72, 76].map(width => <SkeletonPill key={width} width={`${width}%`} height={18}/>)}</div>
      ) : loadError ? (
        <div className="of-section"><p className="of-bad" style={{ marginBottom:12 }}>{loadError}</p><OfButton Icon={RefreshCw} onClick={() => loadRules(pageId)}>Try again</OfButton></div>
      ) : (
        <WarehousesOverview rules={orderedRules} orders={orders} onAdd={startNew} addDisabled={createDisabled} onOpen={id => onNavigate?.('warehouses', `warehouse=${id}`)}/>
      )}
    </OfPage>
  );
};
