// Upload tracking file: one panel for sellers (a file their warehouse sent back) and warehouses.
// The file is read in the browser. Only order numbers, tracking numbers and carriers are sent on.
const TRACKING_PLAIN = value => String(value ?? '').trim().toLowerCase();
const TRACKING_WORDS = value => TRACKING_PLAIN(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o');
// The same person whether the file has "Weiss Clara" or "Clara Weiss".
const trackingPersonKey = (name, postal) => {
  const words = TRACKING_WORDS(name).split(/[^\p{L}\p{N}]+/u).filter(Boolean).sort().join(' ');
  const code = TRACKING_WORDS(postal).replace(/[^a-z0-9]/g, '');
  return words && code ? `${words}|${code}` : '';
};
// Excel turns a long number in a CSV into 1.23E+13, and the last digits are gone for good.
const trackingCutByExcel = value => /^\d([.,]\d+)?e\+\d+$/i.test(value);

// Report titles above the header are one filled cell. The header is the first line with more.
const trackingTable = text => {
  const { columns, lines } = ofParseCsv(text);
  const rows = [columns, ...lines];
  const start = rows.findIndex(row => row.filter(Boolean).length > 1);
  return start < 0 ? { columns:[], lines:[] } : { columns:rows[start], lines:rows.slice(start + 1) };
};

// Which column is which: the order number by its values, the others by their names.
const trackingColumns = ({ columns, lines }, orders) => {
  const named = (pattern, not) => columns.findIndex(column => pattern.test(TRACKING_WORDS(column)) && !not?.test(TRACKING_WORDS(column)));
  const known = new Set(orders.flatMap(order => order.numbers).map(TRACKING_PLAIN));
  const hits = columns.map((_, column) => lines.filter(line => known.has(TRACKING_PLAIN(line[column]))).length);
  const best = hits.indexOf(Math.max(...hits));
  const first = named(/^(first|given)[ _]?name/);
  const last = named(/^(last|family|sur)[ _]?name|^surname/);
  const full = named(/recipient|consignee|receiver|full[ _]?name|customer[ _]?name|ship.*name|^name$/, /company|first|last|mail|phone/);
  const people = { full, first, last, postal:named(/post(al)?[ _]?code|postcode|postal|^zip|zip[ _]?code|^psc$|^plz$/) };
  const byPerson = people.postal >= 0 && (full >= 0 || last >= 0) ? people : null;
  const tracking = named(/track|waybill|awb|consignment.*(no|num|id)|parcel.*(id|no|num|code)|shipment.*(id|no|num)|zasilk|sendung/, /url|link|status|date|event/);
  // Without a telling name, the one column that is full of long, different codes.
  const codes = tracking >= 0 ? [] : columns.map((name, index) => index).filter(index => index !== (hits[best] ? best : -1)
    && !/phone|mobile|tel|ean|gtin|sku|hs[ _]?code|date|time|zip|post|order|reference/.test(TRACKING_WORDS(columns[index]))
    && (values => values.length > 0 && new Set(values).size > values.length * .8 && values.every(value => /^[A-Z0-9-]{9,40}$/i.test(value) && (value.match(/\d/g) || []).length >= 7 && !/^\d{4}-\d\d-\d\d/.test(value)))(lines.map(line => line[index]).filter(Boolean)));
  return {
    pick:{
      order:hits[best] ? best : byPerson ? 'person' : named(/order|reference|^id$/),
      tracking:tracking >= 0 ? tracking : codes.length === 1 ? codes[0] : -1,
      carrier:named(/carrier|courier|shipping[ _]?(company|service|method)|dopravce/, /track|number|url/),
    },
    byPerson, hits:hits[best] || 0,
  };
};

// orders: [{ key, numbers, name, postal, closed, tracking }]. closed: may not get a number.
// needsNumber: a line without a tracking number is left out (a warehouse can mark shipped without one).
const trackingMatches = ({ lines }, pick, byPerson, orders, { needsNumber }) => {
  const index = new Map();
  const put = (value, order) => { if (value) index.set(value, [...(index.get(value) || []), order]); };
  for (const order of orders) {
    if (pick.order === 'person') put(trackingPersonKey(order.name, order.postal), order);
    else new Set(order.numbers.map(TRACKING_PLAIN)).forEach(value => put(value, order));
  }
  const result = { found:new Map(), unknown:0, several:new Set(), closed:new Set(), empty:0, cut:0 };
  if (pick.order === -1) return result;
  for (const line of lines) {
    const cell = column => (column >= 0 ? String(line[column] ?? '').trim() : '');
    const number = cell(pick.tracking);
    if (trackingCutByExcel(number)) { result.cut += 1; continue; }
    if (needsNumber && !number) { result.empty += 1; continue; }
    const key = pick.order === 'person'
      ? trackingPersonKey(byPerson.full >= 0 ? cell(byPerson.full) : `${cell(byPerson.first)} ${cell(byPerson.last)}`, cell(byPerson.postal))
      : TRACKING_PLAIN(cell(pick.order));
    let matches = index.get(key) || [];
    if (!matches.length) { result.unknown += 1; continue; }
    // Somebody who ordered twice is never guessed, only recognized when an order already has this very number.
    if (matches.length > 1 && number) { const same = matches.filter(order => String(order.tracking || '').split(', ').includes(number)); if (same.length) matches = same; }
    if (matches.length !== 1) { result.several.add(matches[0].name); continue; }
    const [order] = matches;
    if (order.closed) { result.closed.add(order.key); continue; }
    // One line for each parcel, or for each product of the same parcel.
    const before = result.found.get(order.key);
    const numbers = new Set([...(before?.tracking.split(', ') || []), number].filter(Boolean));
    result.found.set(order.key, { order, tracking:[...numbers].join(', '), carrier:cell(pick.carrier) || before?.carrier || '' });
  }
  return result;
};

// ── Screen ──

// notes(found) adds lines under the result. save(list, wantedMarkSent) returns true when it worked.
const OfTrackingUpload = ({ orders, intro, needsNumber, closedText, notes, button, busy, onSave, onClose }) => {
  const [file, setFile] = useState(null);
  const [pick, setPick] = useState({ order:-1, tracking:-1, carrier:-1 });
  const [error, setError] = useState('');
  const read = async chosen => {
    if (!chosen) return;
    setError('');
    setFile(null);
    try {
      if (!/\.(csv|tsv|txt|xlsx|xls|xlsb|numbers|ods)$/i.test(chosen.name)) throw new Error(`${chosen.name} is not a table. Use an Excel (.xlsx) or CSV file.`);
      const problem = assistantFileProblem(chosen);
      if (problem) throw new Error(problem);
      const parts = /\.xlsx$/i.test(chosen.name) ? await readAssistantExcelFile(chosen) : [await readAssistantTextFile(chosen)];
      const tables = parts.map(part => trackingTable(part.text)).filter(table => table.columns.length > 1 && table.lines.length)
        .map(table => ({ ...table, ...trackingColumns(table, orders) }));
      if (!tables.length) throw new Error('No table found. Use a file with a header line, an order number and a tracking number.');
      const [best] = tables.sort((a, b) => b.hits - a.hits || (b.pick.tracking >= 0) - (a.pick.tracking >= 0));
      setFile({ name:chosen.name, ...best });
      setPick(best.pick);
    } catch (problem) { setError(problem.message); }
  };
  const result = useMemo(() => (file ? trackingMatches(file, pick, file.byPerson, orders, { needsNumber }) : null), [file, pick, orders]);
  const found = result ? [...result.found.values()] : [];
  const ready = pick.order !== -1 && (!needsNumber || pick.tracking >= 0);
  const column = (key, label, none, extra) => (
    <OfField label={label}>
      <select className="of-field" value={pick[key]} onChange={event => { const { value } = event.target; setPick(current => ({ ...current, [key]:value === 'person' ? value : Number(value) })); }}>
        <option value={-1}>{none}</option>
        {extra}
        {file.columns.map((name, index) => <option key={index} value={index}>{name || `Column ${index + 1}`}</option>)}
      </select>
    </OfField>
  );
  return (
    <OfPanel title="Upload tracking file" onClose={onClose}>
      <p className="of-muted">{intro}</p>
      <div className="of-inline is-wide"><label className="of-btn of-file"><Upload size={16} strokeWidth={1.8}/>{file ? 'Choose another file' : 'Choose file'}<input type="file" accept=".csv,.tsv,.txt,.xlsx" onChange={event => { read(event.target.files?.[0]); event.target.value = ''; }}/></label>{file && <span className="of-muted">{file.name}</span>}</div>
      {error && <p className="of-bad" role="alert">{error}</p>}
      {file && (
        <>
          <div className="of-fields">
            {column('order', 'Order number', 'Choose a column', file.byPerson && <option value="person">None, use name and postal code</option>)}
            {column('tracking', 'Tracking number', needsNumber ? 'Choose a column' : 'Not in this file')}
            {column('carrier', 'Carrier', 'Not in this file')}
          </div>
          {!ready ? <p className="of-warn">Choose the column with the {pick.order === -1 ? 'order number' : 'tracking number'}.</p> : (
            <>
              {found.length > 0 && (
                <table className="of-table">
                  <thead><tr><th>Order</th><th>Tracking number</th></tr></thead>
                  <tbody>{found.slice(0, 5).map(({ order, tracking, carrier }) => (
                    <tr key={order.key}><td>{order.name}<span className="of-under">{order.id}</span></td><td className="of-break">{tracking}<span className="of-under">{carrier}</span></td></tr>
                  ))}</tbody>
                </table>
              )}
              <div>
                <p><span className={found.length ? 'of-ok' : 'of-warn'}>{ofPlural(found.length, 'order')} found{found.length > 5 && ', the first 5 are shown'}.</span>{pick.order === 'person' && found.length > 0 && ' Matched by name and postal code, so check a few.'}</p>
                {result.unknown > 0 && <p className="of-muted">{ofPlural(result.unknown, 'line')} match{result.unknown === 1 ? 'es' : ''} no order.</p>}
                {result.several.size > 0 && <p className="of-warn">{[...result.several].slice(0, 8).join(', ')}{result.several.size > 8 && ` and ${result.several.size - 8} more`} {result.several.size === 1 ? 'has' : 'have'} more than one order, so {result.several.size === 1 ? 'this line is' : 'these lines are'} left out.</p>}
                {result.empty > 0 && <p className="of-muted">{ofPlural(result.empty, 'line')} {result.empty === 1 ? 'has' : 'have'} no tracking number.</p>}
                {result.cut > 0 && <p className="of-warn">{ofPlural(result.cut, 'tracking number')} lost {result.cut === 1 ? 'its' : 'their'} last digits when the file was saved in Excel. Ask for the original file, or an .xlsx with that column as text.</p>}
                {result.closed.size > 0 && <p className="of-muted">{closedText(result.closed.size)}</p>}
              </div>
              {found.length > 0 && notes?.(found)}
            </>
          )}
          <div><OfButton primary Icon={Truck} disabled={!ready || !found.length || busy} onClick={async () => { const problem = await onSave(found); if (problem) setError(problem); }}>{button(found.length)}</OfButton></div>
        </>
      )}
    </OfPanel>
  );
};

// ── Seller side ──

const ofTrackingOf = order => (order.shipments || []).filter(shipment => shipment.tracking);
// Warehouses outside Omnifill that got the order. A connected one adds its own numbers.
const ofOwnSends = order => (order.sent_to || []).filter(sent => !sent.inOmnifill);
const ofCanAddTracking = order => (isSentOrder(order) || ofOwnSends(order).length > 0) && (!(order.sent_to || []).length || ofOwnSends(order).length > 0) && !isIgnoredDashboardOrder(order);

// Whether buyers get their number by email. Off unless the seller turned it on in Settings.
const useTrackingEmail = () => {
  const [on, setOn] = useState(false);
  const [wanted, setWanted] = useState(true);
  useEffect(() => { api('GET', '/api/brevo/status').then(({ ok, data }) => setOn(!!(ok && data.connection?.active && data.tracking?.on))).catch(() => {}); }, []);
  return {
    emailBuyers:on && wanted,
    field:label => on && <label className="of-check"><input type="checkbox" checked={wanted} onChange={event => setWanted(event.target.checked)}/>{label}</label>,
  };
};
const ofTrackingEmailText = count => (count ? ` ${ofPlural(count, 'buyer')} will get an email in 15 minutes.` : '');

// rule: on the page of one warehouse, only its orders count.
const SellerTrackingUpload = ({ orders, rule, onClose, onSaved }) => {
  const [busy, setBusy] = useState(false);
  const [markSent, setMarkSent] = useState(true);
  const email = useTrackingEmail();
  const list = useMemo(() => orders.filter(order => !order.deleted && (!rule
    || (order.sent_to || []).some(sent => sent.ruleId === rule.id)
    || (!(order.sent_to || []).length && (isSentOrder(order) || (order.fulfillment_destinations || []).some(item => item.ruleId === rule.id)))))
    .map(order => {
      const own = ofOwnSends(order).filter(sent => !rule || sent.ruleId === rule.id);
      const current = (order.shipments || []).filter(shipment => !shipment.byWarehouse && (!own.length || own.some(sent => sent.ruleId === shipment.ruleId)));
      const open = !isSentOrder(order) && !(order.sent_to || []).length;
      return {
        key:order.id, id:order.id, numbers:[order.id, order.source_id].filter(Boolean), name:ofOrderName(order), postal:order.postal_code, open,
        closed:isIgnoredDashboardOrder(order) || (open ? (order.fulfillment_destinations || []).length > 1 : !ofCanAddTracking(order)) || own.length > 1,
        current:current[0], tracking:ofTrackingOf(order).map(shipment => shipment.tracking).join(', '),
      };
    }), [orders, rule?.id]);
  const save = async found => {
    const wanted = markSent ? found : found.filter(({ order }) => !order.open);
    if (!wanted.length) return 'None of these orders is marked as sent yet.';
    setBusy(true);
    const send = (items, extra) => api('POST', '/api/orders/tracking', { orders:items, ruleId:rule?.id, ...extra }).catch(() => ({ ok:false }));
    const { ok, data } = await send(wanted.map(({ order, tracking, carrier }) => ({ id:order.id, tracking, carrier })), { markSent, emailBuyers:email.emailBuyers });
    setBusy(false);
    if (!ok) return data?.error || 'That did not save. Try again.';
    const left = Object.values(data.skipped).reduce((sum, count) => sum + count, 0);
    onSaved(`${ofPlural(data.updated, 'order')} got ${data.updated === 1 ? 'its tracking number' : 'tracking numbers'}.${data.markedSent ? ` ${data.markedSent} of them ${data.markedSent === 1 ? 'was' : 'were'} not marked as sent yet and ${data.markedSent === 1 ? 'is' : 'are'} now.` : ''}${left ? ` ${left} left out.` : ''}${ofTrackingEmailText(data.emailing)}`,
      async () => (await send(wanted.map(({ order }) => ({ id:order.id, tracking:order.current?.tracking || '', carrier:order.current?.carrier || '' })))).ok);
    return '';
  };
  return (
    <OfTrackingUpload
      orders={list} busy={busy} onSave={save} onClose={onClose} needsNumber
      intro={`Use the Excel or CSV file ${rule ? rule.name || rule.destination || 'your warehouse' : 'your warehouse'} sent you after shipping. Omnifill reads the tracking numbers and puts them on the right orders.`}
      button={count => (busy ? 'Saving' : `Add to ${ofPlural(count, 'order')}`)}
      closedText={count => `${ofPlural(count, 'order')} left out. ${count === 1 ? 'It is' : 'They are'} ignored, went to several warehouses, or belong${count === 1 ? 's' : ''} to a warehouse that adds its own tracking numbers in Omnifill.`}
      notes={found => {
        const open = found.filter(({ order }) => order.open).length;
        const replaced = found.filter(({ order, tracking }) => order.current?.tracking && order.current.tracking !== tracking).length;
        return (
          <>
            {replaced > 0 && <p className="of-warn">{ofPlural(replaced, 'order')} already {replaced === 1 ? 'has' : 'have'} another tracking number. It will be replaced.</p>}
            {open > 0 && <label className="of-check"><input type="checkbox" checked={markSent} onChange={event => setMarkSent(event.target.checked)}/>{ofPlural(open, 'order')} {open === 1 ? 'is' : 'are'} not marked as sent yet. Mark {open === 1 ? 'it' : 'them'} as sent, so {open === 1 ? 'it does' : 'they do'} not ship twice.</label>}
            {email.field('Email buyers their tracking number. The emails wait 15 minutes, so you can still undo.')}
          </>
        );
      }}
    />
  );
};

// One number typed by hand, in the order itself.
const OrderTrackingForm = ({ order, onCancel, onSaved }) => {
  const sends = ofOwnSends(order);
  const currentOf = id => (order.shipments || []).find(shipment => !shipment.byWarehouse && shipment.ruleId === id);
  const [ruleId, setRuleId] = useState(() => (sends.find(sent => !currentOf(sent.ruleId)) || sends[0])?.ruleId || 0);
  const [form, setForm] = useState(() => ({ carrier:currentOf(ruleId)?.carrier || '', tracking:currentOf(ruleId)?.tracking || '' }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const email = useTrackingEmail();
  const current = currentOf(ruleId);
  const save = async (event, tracking = form.tracking) => {
    event?.preventDefault();
    setSaving(true);
    setError('');
    const { ok, data } = await api('POST', '/api/orders/tracking', { orders:[{ id:order.id, ruleId, tracking, carrier:form.carrier }], emailBuyers:!!tracking.trim() && email.emailBuyers }).catch(() => ({ ok:false }));
    setSaving(false);
    if (!ok || !data?.updated) { setError(data?.error || 'That did not save. Try again.'); return; }
    onSaved(tracking.trim() ? `Tracking number saved${data.emailing ? '. The buyer will get an email in 15 minutes.' : ''}` : 'Tracking number removed');
  };
  return (
    <form className="of-stack is-narrow" onSubmit={save}>
      {sends.length > 1 && (
        <OfField label="Warehouse">
          <select className="of-field" value={ruleId} onChange={event => { const id = Number(event.target.value); setRuleId(id); setForm({ carrier:currentOf(id)?.carrier || '', tracking:currentOf(id)?.tracking || '' }); }}>
            {sends.map(sent => <option key={sent.ruleId} value={sent.ruleId}>{sent.name}</option>)}
          </select>
        </OfField>
      )}
      <div className="of-fields">
        <OfField label="Tracking number"><input className="of-field" value={form.tracking} maxLength={500} autoFocus onChange={event => setForm(value => ({ ...value, tracking:event.target.value }))}/></OfField>
        <OfField label="Carrier"><input className="of-field" value={form.carrier} maxLength={60} placeholder="Optional" onChange={event => setForm(value => ({ ...value, carrier:event.target.value }))}/></OfField>
      </div>
      {email.field('Email the buyer in 15 minutes')}
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={saving || !form.tracking.trim()}>{saving ? 'Saving' : 'Save'}</OfButton>
        {current && <OfLink disabled={saving} onClick={() => save(null, '')}>Remove</OfLink>}
        <OfLink onClick={onCancel}>Cancel</OfLink>
      </div>
    </form>
  );
};
