// ─── ORDERS ────────────────────────────────────────────────────
const ORDER_TABLE_CORE_COLUMNS = [
  { id:'order_id', label:'Order' },
  { id:'name', label:'Name' },
  { id:'location', label:'Ships to' },
  { id:'product', label:'Items' },
  { id:'date', label:'Date' },
  { id:'amount', label:'Amount' },
  { id:'email', label:'Email' },
  { id:'phone', label:'Phone' },
  { id:'tracking', label:'Tracking number' },
];

const DEFAULT_ORDER_TABLE_SETTINGS = {
  columnOrder:ORDER_TABLE_CORE_COLUMNS.map(column => column.id),
  hiddenColumns:['amount', 'email', 'phone'],
  customVariables:[],
};

const normalizeOrderTableSettings = value => {
  const raw = value && typeof value === 'object' ? value : {};
  const customVariables = (Array.isArray(raw.customVariables) ? raw.customVariables : [])
    .map(variable => ({
      id:String(variable?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48),
      label:String(variable?.label || '').trim().slice(0, 80),
      code:String(variable?.code || '').slice(0, 8000),
    }))
    .filter((variable, index, list) => variable.id && variable.label && variable.code && list.findIndex(item => item.id === variable.id) === index)
    .slice(0, 12);
  const allowed = new Set([
    ...ORDER_TABLE_CORE_COLUMNS.map(column => column.id),
    ...customVariables.map(variable => `custom:${variable.id}`),
  ]);
  const columnOrder = [...new Set((Array.isArray(raw.columnOrder) ? raw.columnOrder : []).filter(id => allowed.has(id)))];
  ORDER_TABLE_CORE_COLUMNS.forEach(column => { if (!columnOrder.includes(column.id)) columnOrder.push(column.id); });
  customVariables.forEach(variable => {
    const id = `custom:${variable.id}`;
    if (!columnOrder.includes(id)) columnOrder.push(id);
  });
  const hiddenColumns = [...new Set((Array.isArray(raw.hiddenColumns) ? raw.hiddenColumns : []).filter(id => allowed.has(id)))];
  return {
    columnOrder,
    hiddenColumns,
    customVariables,
  };
};

const fulfillmentRoutesForOrder = order => {
  const routes = Array.isArray(order?.fulfillment_destinations)
    ? order.fulfillment_destinations
    : order?.fulfillment_destination
    ? [order.fulfillment_destination]
    : [];
  return routes.filter(Boolean);
};

// "Ready, no warehouse" is the part of Ready that no warehouse takes.
const orderMatchesState = (order, state) => (state === 'unplaced'
  ? orderStateOf(order) === 'ready' && !(order.fulfillment_destinations || []).length
  : orderStateOf(order) === state);

const csvEscapeOrders = value => {
  const text = String(value ?? '');
  // Spreadsheets run a cell that starts like a formula. Phone numbers such as +385 91 are left alone.
  const s = /^[=\t\r]|^[+\-@].*([|!=]|[a-z]\()/is.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const ORDERS_BULK_EXPORT_FIELDS = [
  'order_id', 'source_id', 'source', 'order_date', 'full_name', 'company', 'email', 'phone',
  'address_line1', 'city', 'state', 'postal_code', 'country', 'sku',
  'product_name', 'quantity', 'amount', 'currency', 'status',
];

const exportOrdersCsv = orders => {
  const fieldDefs = Object.fromEntries((typeof EXPORT_FIELD_DEFS !== 'undefined' ? EXPORT_FIELD_DEFS : []).map(field => [field.key, field]));
  const rows = orders.flatMap(order => orderItemsForDisplay(order).map(item => ({
    ...order,
    item_raw_name:item.raw_name || item.display_name,
    item_sku:item.display_sku || item.sku || item.product_sku || '',
    item_quantity:item.quantity || 1,
    product_name:item.product_name || item.display_name,
    product_sku:item.product_sku || item.display_sku || '',
  })));
  const shipped = (row, key) => [...new Set(ofTrackingOf(row).map(shipment => shipment[key]).filter(Boolean))].join(', ');
  const header = [...ORDERS_BULK_EXPORT_FIELDS.map(field => csvEscapeOrders(fieldDefs[field]?.label || field)), 'Carrier', 'Tracking number'].join(',');
  const body = rows.map(row => [...ORDERS_BULK_EXPORT_FIELDS.map(field => fieldDefs[field]?.value(row) ?? ''), shipped(row, 'carrier'), shipped(row, 'tracking')].map(csvEscapeOrders).join(','));
  const blob = new Blob([`\uFEFF${[header, ...body].join('\n')}`], { type:'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `omnifill-selected-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const orderSuggestedAddress = order => {
  if (!order.address_check_suggestion_available) return null;
  try {
    const suggestion = JSON.parse(order.address_check_suggestion_json || 'null');
    return suggestion?.address_line1 ? { ...suggestion, address_line2:order.address_line2, country:suggestion.country || order.country } : null;
  } catch { return null; }
};

// Words that the other address does not have are marked: red on the typed one, green on the suggestion.
const OrderAddressLines = ({ address, against, mark:Mark }) => {
  const words = value => value.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const known = new Set(against ? orderAddressLines(against).flatMap(words) : []);
  return orderAddressLines(address).map((line, index) => (
    <div key={index}>
      {!against ? line : line.split(/(\s+)/).map((part, partIndex) => (
        words(part).some(word => !known.has(word)) ? <Mark key={partIndex}>{part}</Mark> : part
      ))}
    </div>
  ));
};

// The items sit in the same row as the address, so the map below can use the full width.
const OrderAddress = ({ order, held, onEdit, onUpdate, onChanged, onFixed, children }) => {
  const [config, setConfig] = useState(null);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    fetchMapsConfig().then(next => { if (active) setConfig(next); });
    return () => { active = false; };
  }, []);

  const status = order.address_check_status || '';
  const suggestion = orderSuggestedAddress(order);
  const needsUnit = order.address_check_action === 'add_subpremise';
  const point = orderMapPoint(order);
  const query = point ? `${point.lat},${point.lng}` : orderAddressLines(order).join(', ');

  const check = async () => {
    setWorking('check');
    setError('');
    const { ok, status:code, data } = await api('POST', `/api/orders/${encodeURIComponent(order.id)}/validate-address`, {});
    setWorking('');
    if (!ok) {
      setError(data?.error || (code === 503 ? 'Address checks are not set up yet.' : 'The address could not be checked. Try again in a minute.'));
      return;
    }
    const next = data?.addressCheck || {};
    onUpdate({
      address_check_status:next.status || null,
      address_check_reason:next.reason || null,
      address_check_formatted:next.formatted || null,
      address_check_lat:next.lat ?? null,
      address_check_lng:next.lng ?? null,
      address_check_action:next.action || null,
    });
    onChanged();
  };

  const decide = async (keepCurrentAddress, text) => {
    setWorking(keepCurrentAddress ? 'keep' : 'use');
    setError('');
    const { ok, data } = await api('POST', `/api/orders/${encodeURIComponent(order.id)}/apply-suggested-address`, keepCurrentAddress ? { keepCurrentAddress } : {});
    setWorking('');
    if (!ok) { setError(data?.error || 'That did not save. Try again.'); return; }
    onFixed(text, data?.order);
  };

  return (
    <div className="of-stack">
      <div className={`of-columns${suggestion ? ' is-three' : ''}`}>
        <div>
          <h3>{held || suggestion ? 'What the customer typed' : 'Ships to'}</h3>
          <div className="of-copy">
            {ofOrderName(order)}
            {order.company && <div>{order.company}</div>}
            <OrderAddressLines address={order} against={suggestion} mark="mark"/>
          </div>
          {!held && [order.email, order.phone].filter(Boolean).map(line => <div key={line} className="of-muted of-break"><OfCopy>{line}</OfCopy></div>)}
        </div>
        {suggestion && (
          <div>
            <h3>Suggested</h3>
            <div className="of-copy">
              {ofOrderName(order)}
              {order.company && <div>{order.company}</div>}
              <OrderAddressLines address={suggestion} against={order} mark="ins"/>
            </div>
          </div>
        )}
        {children}
      </div>
      <OrderMap order={order} apiKey={config?.browserApiKey}/>
      <div className="of-inline is-wide">
        {held && needsUnit && <OfButton primary onClick={onEdit}>Add the unit or suite</OfButton>}
        {suggestion && !needsUnit && (
          <OfButton primary={held} disabled={!!working} onClick={() => decide(false, 'Address updated')}>
            {working === 'use' ? 'Saving' : 'Use suggestion'}
          </OfButton>
        )}
        {held && ['review', 'invalid'].includes(status) && (
          <OfButton disabled={!!working} onClick={() => decide(true, 'Address kept as typed')}>
            {working === 'keep' ? 'Saving' : 'Keep as typed'}
          </OfButton>
        )}
        {held && !needsUnit && <OfLink onClick={onEdit}>Edit by hand</OfLink>}
        {!held && status === 'valid' && <span className="of-ok of-inline"><Check size={16}/>Address checked</span>}
        {!held && !status && <span className="of-muted">Address not checked yet</span>}
        {config?.addressCheckConfigured && (
          <OfLink disabled={!!working} onClick={check}>{working === 'check' ? 'Checking' : status ? 'Check again' : 'Check address'}</OfLink>
        )}
        {query && <a className="of-link" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
      </div>
      {error && <p className="of-bad" role="alert">{error}</p>}
    </div>
  );
};

const ORDER_EDIT_FIELDS = [
  ['first_name', 'First name'], ['last_name', 'Last name'], ['company', 'Company'], ['email', 'Email'], ['phone', 'Phone'],
  ['address_line1', 'Street and number'], ['address_line2', 'Address line 2'], ['postal_code', 'Postal code'], ['city', 'City'],
  ['state', 'State or province'], ['country', 'Country'], ['date', 'Order date'], ['amount', 'Amount'], ['currency', 'Currency'],
];

const OrderCountrySelect = ({ value, onChange }) => {
  const codes = Object.keys(DIAL_CODE_BY_COUNTRY).sort((a, b) => countryDisplayName(a).localeCompare(countryDisplayName(b)));
  return (
    <select className="of-field" value={value} onChange={event => onChange(event.target.value)}>
      <option value="">Choose a country</option>
      {value && !codes.includes(value) && <option value={value}>{countryDisplayName(value)}</option>}
      {codes.map(code => <option key={code} value={code}>{countryDisplayName(code)}</option>)}
    </select>
  );
};

const OrderEditForm = ({ order, guardRef, onCancel, onSaved }) => {
  const items = orderItemsForDisplay(order);
  const [form, setForm] = useState(() => Object.fromEntries(ORDER_EDIT_FIELDS.map(([key]) => [key, String(order[key] ?? '')])));
  const [itemForm, setItemForm] = useState(() => Object.fromEntries(items.filter(item => item.id)
    .map(item => [item.id, { quantity:String(item.quantity), amount:String(item.amount ?? ''), removed:false }])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const changed = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== String(order[key] ?? '')));
  const itemChanges = items.filter(item => item.id).map(item => ({ id:item.id, item, edit:itemForm[item.id] }))
    .filter(({ item, edit }) => edit.removed || edit.quantity !== String(item.quantity) || edit.amount !== String(item.amount ?? ''));
  const dirty = Object.keys(changed).length > 0 || itemChanges.length > 0;
  useEffect(() => {
    if (guardRef) guardRef.current = dirty;
    return () => { if (guardRef) guardRef.current = false; };
  }, [dirty]);

  const setItem = (id, patch) => setItemForm(current => ({ ...current, [id]:{ ...current[id], ...patch } }));
  const left = Object.values(itemForm).filter(item => !item.removed).length;

  const save = async event => {
    event.preventDefault();
    if (!dirty) { onCancel(); return; }
    setSaving(true);
    setError('');
    const itemResults = await Promise.all(itemChanges.map(({ id, edit }) => (edit.removed
      ? api('DELETE', `/api/order-items/${encodeURIComponent(id)}`)
      : api('PATCH', `/api/order-items/${encodeURIComponent(id)}`, { quantity:edit.quantity, amount:edit.amount }))));
    const failed = itemResults.find(result => !result.ok);
    const result = failed || (Object.keys(changed).length
      ? await api('PATCH', `/api/orders/${encodeURIComponent(order.id)}`, changed)
      : { ok:true, data:{} });
    setSaving(false);
    if (!result.ok) { setError(result.data?.error || 'The changes did not save. Try again.'); return; }
    if (guardRef) guardRef.current = false;
    onSaved(result.data?.order);
  };

  return (
    <form className="of-stack" onSubmit={save}>
      <div className="of-fields">
        {ORDER_EDIT_FIELDS.map(([key, label]) => (
          <OfField key={key} label={label}>
            {key === 'country'
              ? <OrderCountrySelect value={form.country} onChange={country => setForm(current => ({ ...current, country }))}/>
              : <input className="of-field" type={key === 'date' ? 'date' : 'text'} value={form[key]} onChange={event => setForm(current => ({ ...current, [key]:event.target.value }))}/>}
          </OfField>
        ))}
      </div>
      {items.some(item => item.id) && (
        <div>
          <h3>Items</h3>
          {items.filter(item => item.id && !itemForm[item.id].removed).map(item => (
            <div key={item.id} className="of-item">
              <span className="of-item-name">{item.display_name}</span>
              <input className="of-field" type="number" min="1" aria-label={`Quantity of ${item.display_name}`} value={itemForm[item.id].quantity} onChange={event => setItem(item.id, { quantity:event.target.value })}/>
              <input className="of-field" inputMode="decimal" placeholder="Price" aria-label={`Price of ${item.display_name}`} value={itemForm[item.id].amount} onChange={event => setItem(item.id, { amount:event.target.value })}/>
              <button type="button" className="of-icon" disabled={left <= 1} title={left <= 1 ? 'An order needs at least one item' : 'Remove item'} aria-label={`Remove ${item.display_name}`} onClick={() => setItem(item.id, { removed:true })}><Trash2 size={18} strokeWidth={1.8}/></button>
            </div>
          ))}
        </div>
      )}
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={saving}>{saving ? 'Saving' : 'Save changes'}</OfButton>
        <OfLink onClick={onCancel} disabled={saving}>Cancel</OfLink>
      </div>
    </form>
  );
};

// What can be done with an order, for the three dots and the popup. "ask" is a question to confirm first.
const orderActions = order => {
  const state = orderStateOf(order);
  const type = orderReviewIssues(order)[0]?.type;
  const sent = isSentOrder(order);
  return [
    { id:'edit', label:'Edit order', Icon:Edit3 },
    state === 'ready' && { id:'sent', label:'Mark as sent', Icon:Check, text:'Marked as sent' },
    sent && { id:'again', label:'Send again', Icon:RefreshCw, status:'paid', text:'It will be in the next file', ask:'Put it in the next warehouse file again?' },
    state === 'ready' && { id:'hold', label:'Hold', Icon:Flag, status:'problem', text:'Order is on hold' },
    !sent && type === 'status' && { id:'clear', label:'Clear the hold', Icon:Check, status:'paid', text:'Hold cleared' },
    state === 'ignored'
      ? { id:'restore', label:'Restore', Icon:Eye, status:'paid', text:'Order restored' }
      : { id:'ignore', label:'Ignore', Icon:EyeOff, status:'ignored', text:'Order ignored' },
    ofCanAddTracking(order) && { id:'tracking', label:(order.shipments || []).some(shipment => !shipment.byWarehouse && shipment.tracking) ? 'Change tracking number' : 'Add tracking number', Icon:Truck },
    { id:'invoice', label:'Customs invoice', Icon:FileText },
    { id:'email', label:'Resend confirmation email', Icon:Mail, text:'Confirmation email sent' },
  ].filter(Boolean);
};

const runOrderAction = async (order, action) => {
  const path = `/api/orders/${encodeURIComponent(order.id)}`;
  const { ok, data } = await (action.status ? api('PATCH', path, { status:action.status })
    : action.id === 'sent' ? api('POST', '/api/orders/bulk-action', { action:'mark_sent', handoffMethod:'manual', orderIds:[order.id] })
    : api('POST', `${path}/resend-confirmation-email`, {})).catch(() => ({ ok:false }));
  const failed = (data?.results || []).find(result => !result.ok);
  if (ok && !failed) return { ok:true, order:data?.order };
  return { ok:false, error:data?.error || failed?.error || (action.id === 'email' ? 'The email could not be sent.' : 'That did not save. Try again.') };
};

// Everything about one order. It opens in a popup, or inside the chat with the Ops Agent.
const OrderDetails = ({ order, products = [], dateFormat, guardRef, start = '', onUpdate, onChanged, onDone, onNavigate }) => {
  const [panel, setPanel] = useState(start);
  const [matching, setMatching] = useState(null);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const issues = orderReviewIssues(order);
  const has = type => issues.some(issue => issue.type === type);
  const addressHeld = has('address_invalid') || has('missing_address');
  const items = orderItemsForDisplay(order);
  const unmatched = items.filter(item => !item.product_id);
  const money = Number(order.amount) ? formatMoneyCompact(Number(order.amount), order.currency) : '';
  const path = `/api/orders/${encodeURIComponent(order.id)}`;

  // The order leaves the list only when nothing else is wrong with it.
  const finish = (text, updated) => {
    setPanel('');
    setMatching(null);
    setError('');
    if (updated) onUpdate?.(order.id, updated);
    onChanged?.();
    if (updated && !orderReviewIssues({ ...order, ...updated }).length) onDone?.(text, order);
    else setNotice(text);
  };

  const run = async (name, request, text) => {
    setWorking(name);
    setError('');
    setNotice('');
    const { ok, data } = await request();
    setWorking('');
    if (!ok) { setError(data?.error || 'That did not save. Try again.'); return; }
    finish(text, data?.order);
  };
  const setStatus = (status, text) => run(status, () => api('PATCH', path, { status }), text);

  const act = async action => {
    if (['edit', 'invoice', 'tracking'].includes(action.id)) { setPanel(action.id); return; }
    setWorking(action.id);
    setError('');
    setNotice('');
    const result = await runOrderAction(order, action);
    setWorking('');
    if (!result.ok) { setError(result.error); return; }
    if (action.id === 'email') { setNotice(action.text); return; }
    if (result.order) { finish(action.text, result.order); return; }
    onChanged?.();
    onDone?.(action.text, order);
  };

  const history = [
    [order.date, `Came in from ${PLATFORM_CFG[order.source]?.label || order.source || 'a file'}`],
    ...(isEditedOrder(order) ? [['', 'Edited by hand']] : []),
    ...(order.sent_to || []).map(sent => [sent.sentAt, <>Sent to <OfWarehouse name={sent.name} logo={sent.logo}/></>]),
    ...(order.refund?.history || []).map(item => [item.at, item.text]),
    ...(order.shipments || []).map(shipment => [shipment.shippedAt, shipment.byWarehouse
      ? <>Shipped by <OfWarehouse name={shipment.name} logo={shipment.logo}/>{shipment.carrier && ` with ${shipment.carrier}`}{shipment.tracking && <>, tracking <OfCopy className="of-break">{shipment.tracking}</OfCopy></>}</>
      : <>Tracking number added{shipment.name && ` for ${shipment.name}`}: {shipment.carrier && `${shipment.carrier} `}<OfCopy className="of-break">{shipment.tracking}</OfCopy></>]),
  ];

  if (panel === 'edit') {
    return (
      <div className="of-details">
        <OrderEditForm order={order} guardRef={guardRef} onCancel={() => setPanel('')} onSaved={updated => finish('Changes saved', updated)}/>
      </div>
    );
  }

  return (
    <div className="of-details">
      {issues.map(issue => (
        <div key={issue.type} className="of-issue">
          {issue.type.includes('address') ? <MapPin size={18} strokeWidth={1.8}/> : issue.type === 'product_mapping' ? <Tag size={18} strokeWidth={1.8}/> : <Flag size={18} strokeWidth={1.8}/>}
          <div><b className="of-warn">{issue.label}.</b> {issue.detail}</div>
        </div>
      ))}

      {has('duplicate') && (
        <div className="of-inline is-wide">
          <OfButton primary disabled={!!working} onClick={() => setStatus('ignored', 'Duplicate ignored')}>Ignore this one</OfButton>
          <OfButton disabled={!!working} onClick={() => setStatus('paid', 'Kept as a separate order')}>Not a duplicate</OfButton>
        </div>
      )}
      {has('status') && !has('duplicate') && (
        <div className="of-inline is-wide">
          <OfButton primary={issues.length === 1} disabled={!!working} onClick={() => setStatus('paid', 'Hold cleared')}>{order.refund?.state === 'part' ? 'Send it anyway' : 'It is fine, clear the hold'}</OfButton>
          {order.refund?.state === 'part' && <OfButton disabled={!!working} onClick={() => setStatus('ignored', 'Order ignored')}>Do not send it</OfButton>}
        </div>
      )}
      {has('refund_sent') && (
        <div className="of-inline is-wide">
          <OfButton primary disabled={!!working} onClick={() => run('seen', () => api('POST', `${path}/refund-seen`, {}), 'Taken off your list')}>Done, take it off the list</OfButton>
        </div>
      )}

      <OrderAddress
        order={order}
        held={addressHeld}
        onEdit={() => setPanel('edit')}
        onUpdate={patch => onUpdate?.(order.id, patch)}
        onChanged={() => onChanged?.()}
        onFixed={finish}
      >
        <div>
          <h3>Items{money && `, ${money}`}</h3>
          {items.map((item, index) => (
            <div key={item.id || index} className="of-item">
              {item.product_image_data && <ProductThumb src={item.product_image_data} size={40}/>}
              <span className="of-item-name">{item.quantity} × {item.display_name}{item.display_sku && <span className="of-under">{item.display_sku}</span>}</span>
              {item.product_id
                ? <button type="button" className="of-icon" title="Change product" aria-label={`Change product for ${item.display_name}`} onClick={() => setMatching(item)}><Edit3 size={16} strokeWidth={1.8}/></button>
                : <OfLink onClick={() => setMatching(item)}>Match product</OfLink>}
            </div>
          ))}
        </div>
      </OrderAddress>

      {matching && (
        <ProductMatch
          key={matching.id || matching.raw_name}
          order={order}
          item={matching}
          products={products}
          onClose={() => setMatching(null)}
          onAssigned={() => {
            setMatching(null);
            onChanged?.();
            const last = has('product_mapping') && issues.length === 1 && unmatched.length <= 1;
            if (last) onDone?.('Product matched', order);
            else setNotice('Product matched');
          }}
        />
      )}
      {panel === 'tracking' && <OrderTrackingForm order={order} onCancel={() => setPanel('')} onSaved={text => { setPanel(''); setNotice(text); onChanged?.(); }}/>}
      {panel === 'invoice' && <OrderInvoice order={order} onClose={() => setPanel('')} onNavigate={onNavigate}/>}

      {(order.review_notes || []).map(note => <p key={note.type} className="of-muted"><b>{note.label}.</b> {note.detail}</p>)}

      <div className="of-history">
        {history.map(([date, text], index) => (
          <div key={index}><span className="of-muted">{date ? formatDate(String(date).slice(0, 10), dateFormat) : ''}</span><span>{text}</span></div>
        ))}
        {(order.source_id || order.stripe_id) && <div><span className="of-muted">Source ID</span><OfCopy className="of-break">{order.source_id || order.stripe_id}</OfCopy></div>}
      </div>

      <div className="of-inline is-wide">
        {orderActions(order).filter(action => action.id !== 'clear').map(action => (action.ask
          ? <OfConfirm key={action.id} Icon={action.Icon} label={action.label} question={action.ask} yes={action.label} disabled={!!working} onConfirm={() => act(action)}/>
          : <OfLink key={action.id} Icon={action.Icon} disabled={!!working} onClick={() => act(action)}>{working === 'email' && action.id === 'email' ? 'Sending' : action.label}</OfLink>))}
        {isEditedOrder(order) && (
          <OfConfirm label="Undo all edits" question="Go back to what the source sent?" yes="Undo edits" disabled={!!working} onConfirm={() => run('revert', () => api('POST', `${path}/revert`, {}), 'Edits undone')}/>
        )}
      </div>
      {error && <p className="of-bad" role="alert">{error}</p>}
      {!error && notice && <p className="of-ok" role="status">{notice}</p>}
    </div>
  );
};

const MANUAL_ORDER_INITIAL = {
  date: new Date().toISOString().slice(0, 10),
  first_name: '',
  last_name: '',
  company: '',
  email: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: '',
  postal_code: '',
  country: '',
  product_id: '',
  qty: 1,
  amount: '',
  currency: 'usd',
  status: 'paid',
};

const MANUAL_CURRENCY_OPTIONS = [
  { value:'usd', label:'$ USD' },
  { value:'eur', label:'€ EUR' },
  { value:'gbp', label:'£ GBP' },
  { value:'cad', label:'C$ CAD' },
  { value:'aud', label:'A$ AUD' },
  { value:'jpy', label:'¥ JPY' },
];

const newAddressSessionToken = () => (
  window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
);

const addressSuggestionErrorMessage = (status, data) => {
  const raw = String(data?.error || '').trim();
  if (status === 503 || /not configured/i.test(raw)) return '';
  if (/referer|referrer|not allowed|blocked/i.test(raw)) return 'Google Places key is blocked by the dashboard domain restriction.';
  if (/not been used|disabled|not enabled|ApiNotActivated/i.test(raw)) return 'Enable Places API (New) for this Google project.';
  if (/billing/i.test(raw)) return 'Google billing is not enabled for address suggestions.';
  if (/quota|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT/i.test(raw)) return 'Google Places quota has been reached.';
  if (/denied|PERMISSION_DENIED|REQUEST_DENIED/i.test(raw)) return 'Google denied the address request.';
  return raw ? `Address suggestions are unavailable: ${raw.slice(0, 120)}` : 'Address suggestions are unavailable.';
};

const ManualOrder = ({ products = [], onClose, onAdded, onProductsChanged }) => {
  const [form, setForm] = useState(() => ({ ...MANUAL_ORDER_INITIAL }));
  const [manualItems, setManualItems] = useState(() => [{ key: `${Date.now()}-0`, product_id:'', qty:1 }]);
  const [localProducts, setLocalProducts] = useState(products || []);
  const [newProductOpen, setNewProductOpen] = useState(!products?.length);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [addressStatus, setAddressStatus] = useState('');
  const [addressSessionToken, setAddressSessionToken] = useState(() => newAddressSessionToken());
  const addressBlurTimer = useRef(null);
  const setField = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const setItemField = (key, field, value) => setManualItems(items => items.map(item => item.key === key ? { ...item, [field]: value } : item));
  const addItem = productId => setManualItems(items => [...items, { key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, product_id:productId || '', qty:1 }]);
  const removeItem = key => setManualItems(items => items.length > 1 ? items.filter(item => item.key !== key) : items);
  const sourceId = () => `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const selectedItems = manualItems.map(item => ({
    ...item,
    product: localProducts.find(p => String(p.id) === String(item.product_id)),
    qty: Math.max(1, Number.parseInt(item.qty, 10) || 1),
  }));

  useEffect(() => {
    setLocalProducts(products || []);
    if (products?.length) setNewProductOpen(false);
  }, [products]);

  useEffect(() => () => {
    if (addressBlurTimer.current) clearTimeout(addressBlurTimer.current);
  }, []);

  useEffect(() => {
    const input = String(form.address_line1 || '').trim();
    if (!addressOpen || input.length < 3) {
      setAddressSuggestions([]);
      setAddressLoading(false);
      setAddressStatus('');
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAddressLoading(true);
      setAddressStatus('');
      const { ok, data, status } = await api(
        'GET',
        `/api/address/autocomplete?input=${encodeURIComponent(input)}&sessionToken=${encodeURIComponent(addressSessionToken)}`,
        undefined,
        { signal: controller.signal },
      ).catch(error => {
        if (error.name === 'AbortError') return { ok:false, aborted:true };
        return { ok:false, data:{} };
      });
      if (controller.signal.aborted) return;
      setAddressLoading(false);
      if (!ok) {
        setAddressSuggestions([]);
        setAddressStatus(addressSuggestionErrorMessage(status, data));
        return;
      }
      setAddressSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
    }, 240);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.address_line1, addressOpen, addressSessionToken]);

  const chooseAddressSuggestion = async suggestion => {
    if (!suggestion?.placeId) return;
    setAddressLoading(true);
    setAddressStatus('');
    const { ok, data } = await api(
      'GET',
      `/api/address/place/${encodeURIComponent(suggestion.placeId)}?sessionToken=${encodeURIComponent(addressSessionToken)}`,
    );
    setAddressLoading(false);
    setAddressOpen(false);
    setAddressSuggestions([]);
    setAddressSessionToken(newAddressSessionToken());
    if (!ok || !data?.address) {
      setAddressStatus('Could not fill that address.');
      return;
    }
    const address = data.address;
    setForm(f => ({
      ...f,
      address_line1: address.address_line1 || suggestion.text || f.address_line1,
      address_line2: address.address_line2 || f.address_line2,
      city: address.city || f.city,
      state: address.state || f.state,
      postal_code: address.postal_code || f.postal_code,
      country: address.country || f.country,
    }));
  };

  const submit = async () => {
    setError('');
    const hasCustomer = form.first_name.trim() || form.last_name.trim() || form.email.trim();
    if (!hasCustomer) { setError('Add a customer name or email.'); return; }
    if (!selectedItems.length || selectedItems.some(item => !item.product)) { setError('Select or create a product for every item.'); return; }
    setSaving(true);
    const parsedAmount = parseFloat(String(form.amount || '').replace(/[^0-9.-]/g, ''));
    const totalQty = selectedItems.reduce((sum, item) => sum + item.qty, 0) || selectedItems.length;
    const firstItem = selectedItems[0];
    const order = {
      ...form,
      source: 'manual',
      source_id: sourceId(),
      product: firstItem.product.name,
      product_id: firstItem.product.id,
      qty: firstItem.qty,
      items: selectedItems.map(item => ({
        raw_name: item.product.name,
        product_id: item.product.id,
        sku: item.product.sku || '',
        quantity: item.qty,
        amount: Number.isFinite(parsedAmount) ? (parsedAmount * item.qty / totalQty).toFixed(2) : null,
        currency: (form.currency || 'usd').trim().toLowerCase(),
      })),
      currency: (form.currency || 'usd').trim().toLowerCase(),
    };
    const { ok, data } = await api('POST', '/api/orders/import', { orders: [order] });
    setSaving(false);
    if (!ok) {
      setError(data?.error || 'Could not add order.');
      return;
    }
    onAdded?.();
  };

  const field = ([key, label, type = 'text']) => (
    <OfField key={key} label={label}>
      <input className="of-field" type={type} value={form[key]} onChange={event => setField(key, event.target.value)}/>
    </OfField>
  );

  return (
    <section className="of-section of-stack">
      <div className="of-section-head"><h2>Add an order</h2><OfLink onClick={onClose}>Close</OfLink></div>
      <div>
        {manualItems.map(item => (
          <div key={item.key} className="of-inline of-manual-item">
            <select className="of-field" aria-label="Product" value={item.product_id} disabled={!localProducts.length} onChange={event => setItemField(item.key, 'product_id', event.target.value)}>
              <option value="">{localProducts.length ? 'Choose a product' : 'Create a product first'}</option>
              {localProducts.map(product => <option key={product.id} value={product.id}>{product.name}{product.sku ? ` (${product.sku})` : ''}</option>)}
            </select>
            <input className="of-field is-short" type="number" min="1" aria-label="Quantity" value={item.qty} onChange={event => setItemField(item.key, 'qty', event.target.value)}/>
            <button type="button" className="of-icon" aria-label="Remove item" disabled={manualItems.length === 1} onClick={() => removeItem(item.key)}><Trash2 size={18} strokeWidth={1.8}/></button>
          </div>
        ))}
        <div className="of-inline is-wide">
          {localProducts.length > 0 && <OfLink Icon={Plus} onClick={() => addItem()}>Add item</OfLink>}
          {!newProductOpen && <OfLink Icon={Tag} onClick={() => setNewProductOpen(true)}>New product</OfLink>}
        </div>
        {newProductOpen && (
          <ProductForm
            onSaved={product => {
              setLocalProducts(list => [product, ...list.filter(item => item.id !== product.id)]);
              setManualItems(items => {
                const empty = items.findIndex(item => !item.product_id);
                if (empty === -1) return [...items, { key:`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, product_id:product.id, qty:1 }];
                return items.map((item, index) => (index === empty ? { ...item, product_id:product.id } : item));
              });
              setNewProductOpen(false);
              onProductsChanged?.();
            }}
            onCancel={localProducts.length ? () => setNewProductOpen(false) : null}
          />
        )}
      </div>
      <div className="of-fields">
        {[['first_name', 'First name'], ['last_name', 'Last name'], ['company', 'Company'], ['email', 'Email', 'email'], ['phone', 'Phone']].map(field)}
        <div className="of-suggest">
          <OfField label="Street and number">
            <input
              className="of-field"
              value={form.address_line1}
              autoComplete="off"
              onFocus={() => {
                if (addressBlurTimer.current) clearTimeout(addressBlurTimer.current);
                if (String(form.address_line1 || '').trim().length >= 3) setAddressOpen(true);
              }}
              onBlur={() => { addressBlurTimer.current = setTimeout(() => setAddressOpen(false), 160); }}
              onChange={event => { setField('address_line1', event.target.value); setAddressOpen(true); }}
            />
          </OfField>
          {addressOpen && (addressLoading || addressStatus || addressSuggestions.length > 0) && (
            <div className="of-suggest-list">
              {!addressSuggestions.length && <p className="of-muted">{addressStatus || 'Searching addresses'}</p>}
              {addressSuggestions.map(suggestion => (
                <button key={suggestion.placeId} type="button" onMouseDown={event => event.preventDefault()} onClick={() => chooseAddressSuggestion(suggestion)}>
                  <b>{suggestion.mainText || suggestion.text}</b> <span className="of-muted">{suggestion.secondaryText}</span>
                </button>
              ))}
              {addressSuggestions.length > 0 && <p className="of-muted">Powered by Google</p>}
            </div>
          )}
        </div>
        {[['address_line2', 'Address line 2'], ['postal_code', 'Postal code'], ['city', 'City'], ['state', 'State or province']].map(field)}
        <OfField label="Country"><OrderCountrySelect value={form.country} onChange={country => setField('country', country)}/></OfField>
        {[['date', 'Order date', 'date'], ['amount', 'Amount']].map(field)}
        <OfField label="Currency">
          <select className="of-field" value={form.currency} onChange={event => setField('currency', event.target.value)}>
            {MANUAL_CURRENCY_OPTIONS.map(currency => <option key={currency.value} value={currency.value}>{currency.label}</option>)}
          </select>
        </OfField>
      </div>
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <OfButton primary disabled={saving} onClick={submit}>{saving ? 'Adding' : 'Add order'}</OfButton>
        <OfLink disabled={saving} onClick={onClose}>Cancel</OfLink>
      </div>
    </section>
  );
};

const OrderInvoice = ({ order, onClose, onNavigate }) => {
  const initialDraft = commercialInvoiceDraftForOrder(order);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [invoiceNumber, setInvoiceNumber] = useState(initialDraft.invoiceNumber);
  const [invoiceDate, setInvoiceDate] = useState(initialDraft.invoiceDate);
  const [shipment, setShipment] = useState(initialDraft.shipment);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  useEffect(() => {
    let active = true;
    api('GET', '/api/invoice-settings').then(({ ok, data }) => {
      if (!active) return;
      if (!ok) {
        setError(data?.error || 'Could not load invoice settings.');
        setLoading(false);
        return;
      }
      const next = data?.settings || {};
      setProfile(next);
      setInvoiceNumber(`${next.invoicePrefix || 'INV'}-${order.id}`);
      setShipment(prev => ({
        ...prev,
        reasonExport:next.defaultReasonExport || COMMERCIAL_INVOICE_REASON_OPTIONS[0],
        incoterm:next.defaultIncoterm || '',
        freightStatement:next.defaultFreightStatement || '',
      }));
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setError('Could not load invoice settings.');
      setLoading(false);
    });
    return () => { active = false; };
  }, [order.id]);
  const openInvoiceSettings = () => {
    try { sessionStorage.setItem('omnifill_settings_page', 'invoices'); } catch {}
    onClose();
    onNavigate?.('settings');
  };
  const updateShipment = (key, value) => {
    setShipment(prev => ({ ...prev, [key]:value }));
    setError('');
  };
  const updateShipmentItem = (index, key, value) => {
    setShipment(prev => ({
      ...prev,
      items:prev.items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]:value } : item),
    }));
    setError('');
  };
  const generate = async () => {
    const validation = validateCommercialInvoiceDraft({ profile, order, invoiceNumber, invoiceDate, shipment });
    if (validation.error) {
      setError(validation.error);
      return;
    }
    const invoiceWindow = window.open('', '_blank');
    if (!invoiceWindow) {
      setError('Your browser blocked the invoice window. Allow pop-ups and try again.');
      return;
    }
    invoiceWindow.opener = null;
    invoiceWindow.document.write('<!doctype html><title>Preparing commercial invoice</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font:14px Arial,sans-serif;color:#475467;background:#f8fafc">Preparing PDF...</body>');
    invoiceWindow.document.close();
    setGenerating(true);
    setError('');
    try {
      const [logoData, signatureData] = await Promise.all([
        invoiceImageForPdf(profile.logoData),
        invoiceImageForPdf(profile.signatureData),
      ]);
      const response = await fetch('/api/commercial-invoices/pdf', {
        method:'POST',
        credentials:'same-origin',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({
          invoiceNumber:invoiceNumber.trim(),
          invoiceDate,
          profileImages:{ logoData, signatureData },
          order:{
            id:order.id,
            currency:String(order.currency || 'usd').toUpperCase(),
            firstName:order.first_name || '',
            lastName:order.last_name || '',
            company:order.company || '',
            addressLine1:order.address_line1 || '',
            addressLine2:order.address_line2 || '',
            city:order.city || '',
            state:order.state || '',
            postalCode:order.postal_code || '',
            country:order.country || '',
            email:order.email || '',
            phone:order.phone || '',
          },
          shipment:{
            ...shipment,
            grossWeightKg:validation.grossWeightKg,
          },
        }),
      });
      if (!response.ok) {
        let message = 'Could not generate the commercial invoice PDF.';
        try {
          const data = await response.json();
          if (data?.error) message = data.error;
        } catch {}
        throw new Error(message);
      }
      const pdfBlob = await response.blob();
      if (pdfBlob.type !== 'application/pdf') throw new Error('The server did not return a PDF.');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      invoiceWindow.location.replace(pdfUrl);
      onClose();
    } catch (err) {
      if (!invoiceWindow.closed) invoiceWindow.close();
      setError(err?.message || 'Could not generate the commercial invoice PDF.');
    } finally {
      setGenerating(false);
    }
  };
  const ready = profile?.businessName && profile?.address;
  return (
    <div className="of-stack of-match">
      <div className="of-section-head"><h3>Customs invoice</h3><OfLink onClick={onClose}>Close</OfLink></div>
      {loading ? <SkeletonPill width="100%" height={58} style={{ borderRadius:8 }}/> : (
        <>
          <CommercialInvoiceFields
            order={order}
            invoiceNumber={invoiceNumber}
            invoiceDate={invoiceDate}
            shipment={shipment}
            onInvoiceNumberChange={value => { setInvoiceNumber(value); setError(''); }}
            onInvoiceDateChange={value => { setInvoiceDate(value); setError(''); }}
            onShipmentChange={updateShipment}
            onShipmentItemChange={updateShipmentItem}
          />
          <div className="of-inline is-wide">
            <span>{ready ? `From ${profile.businessName}` : 'Add your business name and address first.'}</span>
            <OfLink onClick={openInvoiceSettings}>{ready ? 'Change' : 'Open invoice settings'}</OfLink>
          </div>
          {error && <p className="of-bad" role="alert">{error}</p>}
          <div className="of-inline is-wide">
            <OfButton primary disabled={generating || !ready} onClick={generate}>{generating ? 'Making the PDF' : 'Make PDF'}</OfButton>
            <OfLink disabled={generating} onClick={onClose}>Cancel</OfLink>
          </div>
        </>
      )}
    </div>
  );
};

const ORDER_BULK_ACTIONS = { reroute:'back in the queue', mark_needs_review:'on hold', ignore:'ignored', mark_sent:'marked as sent' };
const ORDERS_PER_PAGE = 200;

const OrderAiCheck = ({ loading, result, error, onClose, onOpenOrder }) => (
  <section className="of-section">
    <div className="of-section-head"><h2>Ops Agent check</h2><OfLink onClick={onClose}>Close</OfLink></div>
    {loading && <p className="of-muted">Reading your orders. This takes a few seconds.</p>}
    {!loading && error && <p className="of-bad" role="alert">{error}</p>}
    {!loading && !error && result && (
      <>
        {result.summary && <p>{result.summary}</p>}
        {!(result.findings || []).length && <p className="of-ok">Nothing else looks wrong.</p>}
        {(result.findings || []).map((finding, index) => (
          <OfRow key={index} Icon={Flag} title={finding.title} detail={finding.detail}>
            {(finding.orderIds || []).map(id => <OfLink key={id} onClick={() => onOpenOrder(id)}>{id}</OfLink>)}
          </OfRow>
        ))}
        <p className="of-muted">Checked {ofPlural(result.analyzed, 'order')}{result.truncated ? ', the newest ones' : ''}. It can miss things, so use your own judgment.</p>
      </>
    )}
  </section>
);

const OrdersScreen = ({ orders, products, ordersLoading = false, ordersError = '', onUpdateOrder, onProductsChanged, onRefresh, syncing, dateFormat = 'DD-MM-YYYY', onSetDateFormat, onNavigate }) => {
  const [openId, setOpenId] = useState(null);
  const [openPanel, setOpenPanel] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [target] = useState(() => takeOpenTarget('orders') || {});
  const [search, setSearch] = useState(target.search || '');
  const [srcF, setSrcF] = useState(target.source || 'all');
  const [countryF, setCountryF] = useState(target.country || 'all');
  // What Analytics counted: a period, a product, no orders at zero.
  const [only, setOnly] = useState(target.only || null);
  const [filter, setFilter] = useState(() => new URLSearchParams(window.location.search).get('filter') || '');
  const [limit, setLimit] = useState(ORDERS_PER_PAGE);
  const [bulkWorking, setBulkWorking] = useState('');
  const [bulkError, setBulkError] = useState('');
  const [sentNote, setSentNote] = useState(null);
  const [notice, setNotice] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [aiAuditOpen, setAiAuditOpen] = useState(false);
  const [aiAuditLoading, setAiAuditLoading] = useState(false);
  const [aiAuditResult, setAiAuditResult] = useState(null);
  const [aiAuditError, setAiAuditError] = useState('');
  const [orderTableSettings, setOrderTableSettings] = useState(DEFAULT_ORDER_TABLE_SETTINGS);
  const [orderTableDraft, setOrderTableDraft] = useState(DEFAULT_ORDER_TABLE_SETTINGS);
  const [orderTableSettingsSaving, setOrderTableSettingsSaving] = useState(false);
  const [customColumnResults, setCustomColumnResults] = useState({});
  const [customVariableEditor, setCustomVariableEditor] = useState(null);
  const customWorkerRef = useRef(null);
  const customSandboxRunRef = useRef(0);
  const unsavedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api('GET', '/api/order-table-settings').then(({ ok, data }) => {
      if (!ok || cancelled) return;
      const settings = normalizeOrderTableSettings(data?.settings);
      setOrderTableSettings(settings);
      setOrderTableDraft(settings);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    customWorkerRef.current?.terminate();
    customWorkerRef.current = null;
    if (!orderTableSettings.customVariables.length) {
      setCustomColumnResults({});
      return undefined;
    }
    const runId = customSandboxRunRef.current + 1;
    customSandboxRunRef.current = runId;
    const resultsForEveryOrder = result => Object.fromEntries(orders.map(order => [
      order.id,
      Object.fromEntries(orderTableSettings.customVariables.map(variable => [variable.id, result])),
    ]));
    setCustomColumnResults(current => {
      const calculating = {};
      orders.forEach(order => {
        calculating[order.id] = Object.fromEntries(orderTableSettings.customVariables.map(variable => [
          variable.id,
          current[order.id]?.[variable.id] || { value:'Calculating...' },
        ]));
      });
      return calculating;
    });
    let worker;
    try {
      worker = new Worker('/assets/dashboard-compiled/custom-column-worker.js?v=20260807-2');
      customWorkerRef.current = worker;
    } catch (error) {
      setCustomColumnResults(resultsForEveryOrder({ value:'Unavailable', error:String(error?.message || error) }));
      return undefined;
    }
    const timeout = window.setTimeout(() => {
      worker.terminate();
      if (customWorkerRef.current === worker) customWorkerRef.current = null;
      if (customSandboxRunRef.current === runId) {
        setCustomColumnResults(resultsForEveryOrder({ value:'Timed out', error:'Code exceeded the 3 second limit.' }));
      }
    }, 3000);
    worker.onmessage = event => {
      if (event.data?.runId !== runId || customSandboxRunRef.current !== runId) return;
      window.clearTimeout(timeout);
      worker.terminate();
      if (customWorkerRef.current === worker) customWorkerRef.current = null;
      const next = {};
      orders.forEach((order, orderIndex) => {
        next[order.id] = {};
        orderTableSettings.customVariables.forEach((variable, variableIndex) => {
          next[order.id][variable.id] = event.data.results?.[orderIndex]?.[variableIndex]
            || { value:'Unavailable', error:'The custom column did not return a result.' };
        });
      });
      setCustomColumnResults(next);
    };
    worker.onerror = event => {
      window.clearTimeout(timeout);
      worker.terminate();
      if (customWorkerRef.current === worker) customWorkerRef.current = null;
      if (customSandboxRunRef.current === runId) {
        setCustomColumnResults(resultsForEveryOrder({ value:'Unavailable', error:event.message || 'The custom-column worker could not start.' }));
      }
    };
    worker.postMessage({
      runId,
      definitions:orderTableSettings.customVariables.map(({ id, label, code }) => ({ id, label, code })),
      orders,
    });
    return () => {
      window.clearTimeout(timeout);
      worker.terminate();
      if (customWorkerRef.current === worker) customWorkerRef.current = null;
    };
  }, [orders, orderTableSettings]);

  // Opens on what needs a fix, and stays there once the list has loaded.
  useEffect(() => {
    if (filter || !orders.length) return;
    setFilter(!search && orders.some(order => orderStateOf(order) === 'review') ? 'review' : 'all');
  }, [orders, filter]);

  // Keeps the address shareable, and opens the one order a link points to.
  useEffect(() => {
    if (!filter) return;
    const url = new URL(window.location.href);
    url.searchParams.set('filter', filter);
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  }, [filter]);
  useEffect(() => {
    const url = new URL(window.location.href);
    const linked = orders.find(order => order.id === url.searchParams.get('order'));
    if (!linked) return;
    showOrder(linked);
    url.searchParams.delete('order');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  }, [orders]);

  const shown = filter || 'all';
  const matchesFields = order => {
    if (srcF !== 'all' && order.source !== srcF) return false;
    if (countryF !== 'all' && String(order.country || '').trim().toUpperCase() !== countryF) return false;
    if (only?.from && !(String(order.date || '').slice(0, 10) >= only.from && String(order.date || '').slice(0, 10) <= only.to)) return false;
    if (only?.productId && !orderItemsForDisplay(order).some(item => String(item.product_id) === only.productId)) return false;
    if (only?.paid && !Number(order.amount)) return false;
    const text = [order.id, order.source_id, order.first_name, order.last_name, order.company, order.email, ...ofTrackingOf(order).map(shipment => shipment.tracking)].filter(Boolean).join(' ').toLowerCase();
    return !search.trim() || text.includes(search.trim().toLowerCase());
  };
  const matches = (order, state) => (state === 'all'
    ? orderStateOf(order) !== 'ignored'
    : orderMatchesState(order, state));
  const base = orders.filter(order => !order.deleted && matchesFields(order));
  const count = state => base.filter(order => matches(order, state)).length;
  const counts = { review:count('review'), ready:count('ready'), unplaced:count('unplaced'), sent:count('sent'), ignored:count('ignored'), all:count('all') };
  const filtered = base.filter(order => matches(order, shown));
  const sources = [...new Set(orders.map(order => order.source).filter(Boolean))];
  const countries = [...new Set(orders.map(order => String(order.country || '').trim().toUpperCase()).filter(Boolean))]
    .sort((a, b) => countryDisplayName(a).localeCompare(countryDisplayName(b)));

  const openOrder = openId ? orders.find(order => order.id === openId) : null;
  const selectedOrders = filtered.filter(order => selectedIds.has(order.id));
  const allSelected = filtered.length > 0 && selectedOrders.length === filtered.length;
  const canMarkSent = selectedOrders.length > 0 && selectedOrders.every(order => orderStateOf(order) === 'ready' && fulfillmentRoutesForOrder(order).length);
  const selectedUnplaced = selectedOrders.filter(order => orderStateOf(order) === 'ready' && !fulfillmentRoutesForOrder(order).length).length;
  const toggleSelected = id => setSelectedIds(current => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  const leaveEdits = () => {
    if (!unsavedRef.current) return true;
    setNotice({ text:'Save or cancel your changes first.', warn:true });
    return false;
  };
  const showOrder = (order, panel = '') => {
    if (!leaveEdits()) return;
    setNotice(null);
    setOpenPanel(panel);
    setOpenId(order.id);
  };
  const closeOrder = () => { if (leaveEdits()) { setNotice(null); setOpenId(null); } };
  const runMenuAction = async (order, action) => {
    if (['edit', 'invoice', 'tracking'].includes(action.id)) { showOrder(order, action.id); return; }
    setNotice(null);
    const result = await runOrderAction(order, action);
    if (!result.ok) { setNotice({ text:`${ofOrderName(order)}: ${result.error}`, warn:true }); return; }
    if (result.order) onUpdateOrder?.(order.id, result.order);
    if (action.id !== 'email') onProductsChanged?.();
    setNotice({ text:`${ofOrderName(order)}: ${action.text.charAt(0).toLowerCase()}${action.text.slice(1)}.` });
  };
  const changeFilter = next => {
    if (!leaveEdits()) return;
    setNotice(null);
    setOpenId(null);
    setSelectedIds(new Set());
    setSentNote(null);
    setLimit(ORDERS_PER_PAGE);
    setFilter(next);
  };
  // After a fix, the next order that needs one is a click away.
  const finishOrder = (text, order) => {
    const next = shown === 'review' ? filtered.find(item => item.id !== order.id) : null;
    setOpenId(null);
    setNotice({ text:`${ofOrderName(order)}: ${text.charAt(0).toLowerCase()}${text.slice(1)}.`, next });
  };

  const runBulk = async (action, extra = {}) => {
    if (!selectedOrders.length || bulkWorking) return;
    setBulkWorking(action);
    setBulkError('');
    setNotice(null);
    const { ok, data } = await api('POST', '/api/orders/bulk-action', { action, orderIds:selectedOrders.map(order => order.id), ...extra })
      .catch(() => ({ ok:false }));
    setBulkWorking('');
    if (!ok) { setBulkError(data?.error || 'That did not save. Try again.'); return; }
    if (action === 'resend_confirmation_email') {
      const skipped = data?.skipped || [];
      setNotice({ text:`${ofPlural(data?.queued || 0, 'email')} will be sent${skipped.length ? `, ${skipped.length} skipped: ${skipped[0].reason}` : ''}.` });
    } else {
      setNotice({ text:`${ofPlural(selectedOrders.length, 'order')} ${ORDER_BULK_ACTIONS[action]}.` });
    }
    setSentNote(null);
    setSelectedIds(new Set());
    onProductsChanged?.();
  };

  const runAiAudit = async () => {
    if (aiAuditLoading) return;
    setAiAuditOpen(true);
    setAiAuditLoading(true);
    setAiAuditError('');
    const { ok, status, data } = await api('POST', '/api/orders/ai-audit', {});
    setAiAuditLoading(false);
    setAiAuditResult(ok ? data : null);
    if (!ok) setAiAuditError(data?.error || (status === 503 ? 'Ops Agent is not set up yet.' : 'The check failed. Try again in a minute.'));
  };

  const customVariableByColumnId = Object.fromEntries(orderTableSettings.customVariables.map(variable => [`custom:${variable.id}`, variable]));
  const columns = orderTableSettings.columnOrder
    .filter(id => !orderTableSettings.hiddenColumns.includes(id))
    .map(id => ORDER_TABLE_CORE_COLUMNS.find(column => column.id === id) || (customVariableByColumnId[id] ? { id, label:customVariableByColumnId[id].label, custom:true } : null))
    .filter(Boolean);

  const toggleSettings = () => {
    setOrderTableDraft(normalizeOrderTableSettings(orderTableSettings));
    setCustomVariableEditor(null);
    setSettingsError('');
    setSettingsOpen(open => !open);
  };

  const moveDraftColumn = (id, direction) => {
    setOrderTableDraft(current => {
      const index = current.columnOrder.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.columnOrder.length) return current;
      const columnOrder = [...current.columnOrder];
      [columnOrder[index], columnOrder[target]] = [columnOrder[target], columnOrder[index]];
      return { ...current, columnOrder };
    });
  };

  const toggleDraftColumn = id => {
    setOrderTableDraft(current => ({
      ...current,
      hiddenColumns:current.hiddenColumns.includes(id)
        ? current.hiddenColumns.filter(value => value !== id)
        : [...current.hiddenColumns, id],
    }));
  };

  const saveCustomVariable = () => {
    const label = String(customVariableEditor?.label || '').trim();
    const code = String(customVariableEditor?.code || '').trim();
    if (!label || !code) {
      setSettingsError('Add a column name and JavaScript code.');
      return;
    }
    const id = customVariableEditor.id || `variable_${Date.now().toString(36)}`;
    setOrderTableDraft(current => {
      const exists = current.customVariables.some(variable => variable.id === id);
      return normalizeOrderTableSettings({
        ...current,
        customVariables:exists
          ? current.customVariables.map(variable => variable.id === id ? { id, label, code } : variable)
          : [...current.customVariables, { id, label, code }],
        columnOrder:exists ? current.columnOrder : [...current.columnOrder, `custom:${id}`],
      });
    });
    setCustomVariableEditor(null);
    setSettingsError('');
  };

  const removeCustomVariable = id => {
    const columnId = `custom:${id}`;
    setOrderTableDraft(current => normalizeOrderTableSettings({
      ...current,
      customVariables:current.customVariables.filter(variable => variable.id !== id),
      columnOrder:current.columnOrder.filter(value => value !== columnId),
      hiddenColumns:current.hiddenColumns.filter(value => value !== columnId),
    }));
    if (customVariableEditor?.id === id) setCustomVariableEditor(null);
  };

  const saveOrderTableSettings = async () => {
    if (orderTableSettingsSaving) return;
    setOrderTableSettingsSaving(true);
    setSettingsError('');
    const { ok, data } = await api('PATCH', '/api/order-table-settings', orderTableDraft);
    setOrderTableSettingsSaving(false);
    if (!ok) {
      setSettingsError(data?.error || 'Could not save table columns.');
      return;
    }
    const settings = normalizeOrderTableSettings(data?.settings);
    setOrderTableSettings(settings);
    setOrderTableDraft(settings);
    setSettingsOpen(false);
    setNotice({ text:'Columns saved.' });
  };

  // Two lines in one cell read better than two narrow columns. The list of orders that need
  // a fix shows what is wrong instead of the usual columns.
  const fixing = shown === 'review';
  const has = id => columns.some(column => column.id === id);
  // The column shows up with the first tracking number in the list, so it is never empty.
  const anyTracking = filtered.some(order => ofTrackingOf(order).length > 0);
  const numberUnderName = fixing || (has('order_id') && has('name'));
  const phoneUnderEmail = has('email') && has('phone');
  const shownColumns = fixing
    ? [{ id:'name', label:'Name' }, { id:'issue', label:'What to fix' }, { id:'location', label:'Ships to' }, { id:'product', label:'Items' }, { id:'date', label:'Date' }]
    : columns.filter(column => !(column.id === 'order_id' && numberUnderName) && !(column.id === 'phone' && phoneUnderEmail) && (column.id !== 'tracking' || anyTracking));

  const cell = (column, order) => {
    if (column.custom) {
      const result = customColumnResults[order.id]?.[column.id.slice(7)] || { value:'' };
      return <td key={column.id} className={`is-cut${result.error ? ' of-bad' : ''}`} title={result.error || result.value || ''}>{result.value}</td>;
    }
    if (column.id === 'issue') {
      const [issue, ...others] = orderReviewIssues(order);
      return <td key="issue" className="is-issue"><b>{issue?.label}.</b> {issue?.detail}{others.length > 0 && ` And ${ofPlural(others.length, 'more thing', 'more things')}.`}</td>;
    }
    if (column.id === 'order_id') return <td key={column.id} className="of-muted is-line"><OfCopy>{order.id}</OfCopy>{isEditedOrder(order) && <Edit3 size={13} strokeWidth={1.8} className="of-edited" aria-label="Edited by hand"/>}</td>;
    if (column.id === 'name') {
      return (
        <td key={column.id} className="is-name is-cut">
          <button type="button" className="of-name" aria-haspopup="dialog" onClick={event => { event.stopPropagation(); showOrder(order); }}>{ofOrderName(order)}</button>
          {numberUnderName && <span className="of-under"><OfCopy>{order.id}</OfCopy>{isEditedOrder(order) && <Edit3 size={13} strokeWidth={1.8} className="of-edited" aria-label="Edited by hand"/>}</span>}
        </td>
      );
    }
    if (column.id === 'location') return <td key={column.id}><span className="of-inline is-line"><OfFlag country={order.country}/>{cleanCity(order.city) || countryDisplayName(order.country)}</span></td>;
    if (column.id === 'product') {
      const image = orderItemsForDisplay(order).find(item => item.product_image_data)?.product_image_data;
      return (
        <td key={column.id} className="is-cut is-items" title={ofOrderItems(order)}>
          <span className="of-with-picture">{image && <ProductThumb src={image} size={32}/>}<span className="is-cut">{ofOrderItems(order)}</span></span>
        </td>
      );
    }
    if (column.id === 'date') return <td key={column.id} className="of-muted is-line">{ofDate(order.date)}</td>;
    if (column.id === 'amount') return <td key={column.id} className="is-line">{Number(order.amount) ? formatMoneyCompact(Number(order.amount), order.currency) : ''}</td>;
    if (column.id === 'tracking') {
      const sent = ofTrackingOf(order);
      const numbers = sent.map(shipment => shipment.tracking).join(', ');
      return <td key={column.id} className="is-cut" title={numbers}><OfCopy>{numbers}</OfCopy>{sent.length > 0 && <span className="of-under">{[...new Set(sent.map(shipment => shipment.carrier).filter(Boolean))].join(', ')}</span>}</td>;
    }
    const phone = () => { const { code, rest } = splitPhoneByCountry(order.phone, order.country); return [code, rest].filter(Boolean).join(' '); };
    if (column.id === 'email') return <td key={column.id} className="is-cut" title={order.email}><OfCopy>{order.email}</OfCopy>{phoneUnderEmail && <span className="of-under"><OfCopy>{phone()}</OfCopy></span>}</td>;
    return <td key={column.id} className="is-line"><OfCopy>{phone()}</OfCopy></td>;
  };

  const emptyText = search || srcF !== 'all' || countryF !== 'all' || only
    ? 'No orders match.'
    : { review:'Nothing needs a fix.', ready:'Nothing is waiting to be sent.', sent:'Nothing has been sent yet.' }[shown] || 'Nothing here.';

  return (
    <OfPage>
      <OfHead title="Orders" Icon={Package}>
        {orders.length > 0 && (
          <>
            <input className="of-field" type="search" aria-label="Search orders" placeholder="Search orders" value={search} onChange={event => { setSearch(event.target.value); if (shown === 'review' && event.target.value) setFilter('all'); }}/>
            {sources.length > 1 && (
              <select className="of-field" aria-label="Source" value={srcF} onChange={event => setSrcF(event.target.value)}>
                <option value="all">All sources</option>
                {sources.map(source => <option key={source} value={source}>{PLATFORM_CFG[source]?.label || source}</option>)}
              </select>
            )}
            {countries.length > 1 && (
              <select className="of-field" aria-label="Country" value={countryF} onChange={event => setCountryF(event.target.value)}>
                <option value="all">All countries</option>
                {countries.map(code => <option key={code} value={code}>{countryDisplayName(code)}</option>)}
              </select>
            )}
          </>
        )}
        <OfButton Icon={RefreshCw} disabled={syncing} onClick={onRefresh}>{syncing ? 'Syncing' : 'Sync'}</OfButton>
        <OfButton Icon={Plus} onClick={() => setManualOpen(open => !open)}>Add order</OfButton>
        <button type="button" className="of-icon" title="Columns" aria-label="Columns" aria-expanded={settingsOpen} onClick={toggleSettings}><SlidersHorizontal size={20} strokeWidth={1.8}/></button>
      </OfHead>

      {manualOpen && (
        <ManualOrder
          products={products || []}
          onClose={() => setManualOpen(false)}
          onAdded={() => { setManualOpen(false); setNotice({ text:'Order added.' }); onProductsChanged?.(); }}
          onProductsChanged={onProductsChanged}
        />
      )}

      {settingsOpen && (
        <section className="of-section of-stack">
          <div className="of-section-head"><h2>Columns</h2><OfLink onClick={toggleSettings}>Close</OfLink></div>
          <div>
            {orderTableDraft.columnOrder.map((id, index) => {
              const core = ORDER_TABLE_CORE_COLUMNS.find(column => column.id === id);
              const custom = id.startsWith('custom:') ? orderTableDraft.customVariables.find(variable => variable.id === id.slice(7)) : null;
              if (!core && !custom) return null;
              const label = core?.label || custom.label;
              return (
                <div key={id} className="of-inline of-column-row">
                  <label className="of-check"><input type="checkbox" checked={!orderTableDraft.hiddenColumns.includes(id)} onChange={() => toggleDraftColumn(id)}/>{label}</label>
                  <button type="button" className="of-icon" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => moveDraftColumn(id, -1)}><ChevronUp size={18} strokeWidth={1.8}/></button>
                  <button type="button" className="of-icon" aria-label={`Move ${label} down`} disabled={index === orderTableDraft.columnOrder.length - 1} onClick={() => moveDraftColumn(id, 1)}><ChevronDown size={18} strokeWidth={1.8}/></button>
                  {custom && <OfLink onClick={() => setCustomVariableEditor({ ...custom })}>Edit</OfLink>}
                  {custom && <OfLink onClick={() => removeCustomVariable(custom.id)}>Delete</OfLink>}
                </div>
              );
            })}
          </div>
          {customVariableEditor ? (
            <div className="of-stack">
              <OfField label="Column name"><input className="of-field" maxLength={80} value={customVariableEditor.label} onChange={event => setCustomVariableEditor(current => ({ ...current, label:event.target.value }))}/></OfField>
              <OfField label="JavaScript">
                <textarea className="of-field is-code" rows={6} spellCheck={false} value={customVariableEditor.code} onChange={event => setCustomVariableEditor(current => ({ ...current, code:event.target.value }))}/>
              </OfField>
              <p className="of-muted">Return a value using <code>order</code>. Your other columns are in <code>columns</code>. You can also use <code>coalesce</code>, <code>upper</code>, <code>lower</code> and <code>money</code>. The Ops Agent can write this for you.</p>
              <div className="of-inline is-wide">
                <OfButton onClick={saveCustomVariable}>Keep column</OfButton>
                <OfLink onClick={() => setCustomVariableEditor(null)}>Cancel</OfLink>
              </div>
            </div>
          ) : (
            <OfLink Icon={Plus} disabled={orderTableDraft.customVariables.length >= 12} onClick={() => setCustomVariableEditor({ label:'', code:'return order.country === "US" ? "Domestic" : "International";' })}>Add your own column</OfLink>
          )}
          <OfField label="Dates in order details">
            <select className="of-field is-medium" value={dateFormat} onChange={event => onSetDateFormat?.(event.target.value)}>
              {DATE_FORMATS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </OfField>
          {settingsError && <p className="of-bad" role="alert">{settingsError}</p>}
          <div className="of-inline is-wide">
            <OfButton primary disabled={orderTableSettingsSaving || !!customVariableEditor} onClick={saveOrderTableSettings}>{orderTableSettingsSaving ? 'Saving' : 'Save columns'}</OfButton>
            <OfLink onClick={toggleSettings}>Cancel</OfLink>
          </div>
        </section>
      )}

      {ordersError && !orders.length ? (
        <section className="of-section of-stack">
          <h2>Your orders did not load</h2>
          <p className="of-muted">They are safe. The page could not reach the server.</p>
          <div><OfButton onClick={onRefresh}>Try again</OfButton></div>
        </section>
      ) : !orders.length ? (
        <section className="of-section of-stack">
          {ordersLoading ? <p className="of-muted">Loading your orders</p> : (
            <>
              <h2>No orders yet</h2>
              <p className="of-muted">Connect a shop or payment account and its orders show up here.</p>
              <div><OfButton primary Icon={Plug} onClick={() => onNavigate?.('sources')}>Connect a source</OfButton></div>
            </>
          )}
        </section>
      ) : (
        <>
          <OfTabs
            label="Orders by status"
            active={shown === 'unplaced' ? 'ready' : shown}
            onChange={changeFilter}
            tabs={[
              { id:'review', label:'Needs a fix', count:counts.review, warn:true },
              { id:'ready', label:'Ready', count:counts.ready },
              { id:'sent', label:'Sent', count:counts.sent },
              ...(counts.ignored || shown === 'ignored' ? [{ id:'ignored', label:'Ignored', count:counts.ignored }] : []),
              { id:'all', label:'All', count:counts.all },
            ]}
          />
          {only && (
            <p className="of-only">Only orders {[only.product && `with ${only.product}`, only.from && ofPeriod(only), only.paid && 'above 0'].filter(Boolean).join(', ')}<OfLink onClick={() => { setOnly(null); setSrcF('all'); setCountryF('all'); }}>Show all orders</OfLink></p>
          )}
          {aiAuditOpen && (
            <OrderAiCheck
              loading={aiAuditLoading}
              result={aiAuditResult}
              error={aiAuditError}
              onClose={() => setAiAuditOpen(false)}
              onOpenOrder={id => { const order = orders.find(item => item.id === id); if (order) showOrder(order); }}
            />
          )}
          {notice && (
            <p className="of-notice of-inline" role="status">
              <span className={notice.warn ? 'of-warn' : 'of-ok'}>{notice.text}</span>
              {notice.undo && <OfLink onClick={async () => { const { undo } = notice; const done = await undo(); setNotice(done ? { text:'The tracking numbers are back to how they were.' } : { text:'That did not save. Try again.', warn:true, undo }); onProductsChanged?.(); }}>Undo</OfLink>}
              {notice.next && <OfLink Icon={ArrowRight} onClick={() => showOrder(notice.next)}>Next one: {ofOrderName(notice.next)}</OfLink>}
            </p>
          )}
          {shown === 'ready' && counts.unplaced > 0 && counts.unplaced < counts.ready && (
            <p className="of-notice of-inline"><span>{ofPlural(counts.unplaced, 'order')} {counts.unplaced === 1 ? 'does' : 'do'} not match any warehouse.</span><OfLink onClick={() => changeFilter('unplaced')}>Show {counts.unplaced === 1 ? 'it' : 'them'}</OfLink></p>
          )}
          {shown === 'unplaced' && (
            <p className="of-notice of-inline"><span>These match no warehouse, so no file includes them.</span><OfLink onClick={() => onNavigate?.('warehouses')}>Change what a warehouse takes</OfLink><OfLink onClick={() => changeFilter('ready')}>Show all ready</OfLink></p>
          )}
          {shown === 'sent' && !trackingOpen && !selectedOrders.length && base.some(ofCanAddTracking) && (
            <p className="of-notice of-inline"><span className="of-muted">Your warehouse sent you tracking numbers?</span><OfLink Icon={Upload} onClick={() => { setNotice(null); setTrackingOpen(true); }}>Upload tracking file</OfLink></p>
          )}
          {shown === 'sent' && trackingOpen && (
            <div style={{ paddingBottom:24 }}><SellerTrackingUpload
              orders={orders}
              onClose={() => setTrackingOpen(false)}
              onSaved={(text, undo) => { setTrackingOpen(false); setNotice({ text, undo }); onProductsChanged?.(); }}
            /></div>
          )}
          {selectedOrders.length > 0 && (
            <div className="of-savebar">
              <b>{selectedOrders.length} selected</b>
              {sentNote == null ? (
                <>
                  <OfButton Icon={Download} onClick={() => exportOrdersCsv(selectedOrders)}>Download CSV</OfButton>
                  {canMarkSent && <OfButton Icon={Check} disabled={!!bulkWorking} onClick={() => setSentNote('')}>Mark as sent</OfButton>}
                  {selectedOrders.every(isSentOrder) && <OfConfirm Icon={RefreshCw} label="Send again" question="Put them in the next warehouse file again?" yes="Send again" disabled={!!bulkWorking} onConfirm={() => runBulk('reroute')}/>}
                  {!selectedOrders.some(isSentOrder) && shown !== 'ignored' && <OfLink disabled={!!bulkWorking} onClick={() => runBulk('mark_needs_review')}>Hold</OfLink>}
                  {shown === 'ignored'
                    ? <OfLink disabled={!!bulkWorking} onClick={() => runBulk('reroute')}>Restore</OfLink>
                    : <OfLink disabled={!!bulkWorking} onClick={() => runBulk('ignore')}>Ignore</OfLink>}
                  <OfLink disabled={!!bulkWorking} onClick={() => runBulk('resend_confirmation_email')}>Resend confirmation emails</OfLink>
                  <OfLink onClick={() => setSelectedIds(new Set())}>Clear</OfLink>
                  {selectedUnplaced > 0 && <span className="of-muted">To mark these as sent, leave out the {selectedUnplaced === 1 ? 'one' : selectedUnplaced} without a warehouse.</span>}
                </>
              ) : (
                <>
                  <span>The next warehouse file leaves them out.</span>
                  <input className="of-field" aria-label="Note" placeholder="Note, optional" value={sentNote} onChange={event => setSentNote(event.target.value)}/>
                  <OfButton primary disabled={!!bulkWorking} onClick={() => runBulk('mark_sent', { handoffMethod:'manual', note:sentNote })}>{bulkWorking ? 'Saving' : 'Mark as sent'}</OfButton>
                  <OfLink onClick={() => setSentNote(null)}>Cancel</OfLink>
                </>
              )}
              {bulkError && <span className="of-bad" role="alert">{bulkError}</span>}
            </div>
          )}
          {filtered.length === 0 ? <p className="of-notice of-muted">{emptyText}</p> : (
            <div className="of-scroll">
              <table className={`of-table is-orders${fixing ? ' is-fixing' : ''}`}>
                <thead>
                  <tr>
                    <th><input type="checkbox" className="of-pick" aria-label="Select all orders in this list" checked={allSelected} ref={node => { if (node) node.indeterminate = selectedOrders.length > 0 && !allSelected; }} onChange={() => setSelectedIds(allSelected ? new Set() : new Set(filtered.map(order => order.id)))}/></th>
                    <th>From</th>
                    {shownColumns.map(column => <th key={column.id}>{column.id === 'email' && phoneUnderEmail ? 'Contact' : column.label}</th>)}
                    {!fixing && <th>Warehouse</th>}
                    <th className="is-state">Status</th>
                    <th className="is-menu" aria-label="Actions"/>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, limit).map(order => (
                    <tr key={order.id} className={`is-link${ofJustArrived(order.id) ? ' is-new' : ''}`} onClick={() => showOrder(order)}>
                      <td className="is-pick" onClick={event => event.stopPropagation()}><input type="checkbox" className="of-pick" aria-label={`Select order ${order.id}`} checked={selectedIds.has(order.id)} onChange={() => toggleSelected(order.id)}/></td>
                      <td className="is-logo"><OfSourceLogo source={order.source}/></td>
                      {shownColumns.map(column => cell(column, order))}
                      {!fixing && <td className="is-cut"><OfOrderWarehouse order={order}/></td>}
                      <td className="is-state"><OfOrderStatus order={order}/></td>
                      <td className="is-menu" onClick={event => event.stopPropagation()}>
                        <OfMenu label={`Actions for ${ofOrderName(order)}`} items={orderActions(order).map(action => ({ ...action, onClick:() => runMenuAction(order, action) }))}/>
                      </td>
                      <td className="of-phone-only">{[countryDisplayName(order.country), ofOrderItems(order)].filter(Boolean).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {filtered.length > limit && <div className="of-notice"><OfButton onClick={() => setLimit(current => current + ORDERS_PER_PAGE)}>Show {Math.min(ORDERS_PER_PAGE, filtered.length - limit)} more of {filtered.length}</OfButton></div>}
          {shown === 'review' && !aiAuditOpen && (
            <div className="of-section"><OfRow Icon={OpsAgentIcon} title="Look for anything else" detail="Ops Agent reads your open orders for problems the automatic checks miss." onClick={runAiAudit}><ChevronRight size={18} strokeWidth={1.8}/></OfRow></div>
          )}
        </>
      )}
      {openOrder && (
        <OfPopup title={`Order ${openOrder.id}`} onClose={closeOrder}>
          <div className="of-popup-head">
            <OfSourceLogo source={openOrder.source}/>
            <div className="of-row-text">
              <h2>{ofOrderName(openOrder)}</h2>
              <p className="of-muted"><OfCopy>{openOrder.id}</OfCopy></p>
            </div>
            <OfOrderStatus order={openOrder}/>
            <button type="button" className="of-icon" aria-label="Close" onClick={closeOrder}><X size={20} strokeWidth={1.8}/></button>
          </div>
          <div className="of-popup-body">
            <OrderDetails
              key={`${openOrder.id}-${openPanel}`}
              order={openOrder}
              start={openPanel}
              products={products || []}
              dateFormat={dateFormat}
              guardRef={unsavedRef}
              onUpdate={onUpdateOrder}
              onChanged={onProductsChanged}
              onDone={finishOrder}
              onNavigate={onNavigate}
            />
            {notice?.warn && <p className="of-warn" role="alert">{notice.text}</p>}
          </div>
        </OfPopup>
      )}
    </OfPage>
  );
};
