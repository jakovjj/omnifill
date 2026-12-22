// ─── PRODUCTS ──────────────────────────────────────────────────
const resizeProductImage = (file) => new Promise((resolve, reject) => {
  if (!file?.type?.startsWith('image/')) { reject(new Error('Choose an image file')); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const webp = canvas.toDataURL('image/webp', 0.78);
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => reject(new Error('Could not read image'));
    img.src = reader.result;
  };
  reader.onerror = () => reject(new Error('Could not read image'));
  reader.readAsDataURL(file);
});

const ProductThumb = ({ src, size = 38 }) => (
  <div style={{ width:size, height:size, borderRadius:8, background: src ? 'transparent' : '#F3F4F6', border: src ? 'none' : '1px solid #E5E7EB', overflow:'hidden', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
    {src
      ? <img src={src} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
      : <Package size={Math.max(15, Math.round(size * 0.45))} strokeWidth={1.7} color="#9CA3AF"/>
    }
  </div>
);

const ProductForm = ({ product, rawName, onSaved, onCancel }) => {
  const [name, setName] = useState(product?.name || rawName || '');
  const [sku, setSku] = useState(product?.sku || '');
  const [imageData, setImageData] = useState(product?.image_data || '');
  const [trackStock, setTrackStock] = useState(!!product?.track_stock);
  const [stockQty, setStockQty] = useState(product?.stock_qty || 0);
  const [lowStockThreshold, setLowStockThreshold] = useState(product?.low_stock_threshold ?? 5);
  const [customsDescription, setCustomsDescription] = useState(product?.customs_description || '');
  const [hsCode, setHsCode] = useState(product?.hs_code || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(product?.country_of_origin || '');
  const [netWeightKg, setNetWeightKg] = useState(product?.net_weight_kg ?? '');
  const [grossWeightKg, setGrossWeightKg] = useState(product?.gross_weight_kg ?? '');
  const [sendConfirmationEmail, setSendConfirmationEmail] = useState(!!product?.send_confirmation_email);
  const [emailTemplateId, setEmailTemplateId] = useState(product?.email_template_id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const handleImage = async file => {
    setError('');
    try {
      setImageData(await resizeProductImage(file));
    } catch (err) {
      setError(err.message || 'Could not upload image');
    }
  };

  const save = async e => {
    e.preventDefault();
    setError('');
    if (netWeightKg !== '' && grossWeightKg !== '' && Number(grossWeightKg) < Number(netWeightKg)) {
      setError('Unit gross weight must be at least the unit net weight.');
      return;
    }
    setSaving(true);
    const body = {
      name: name.trim(),
      sku: sku.trim(),
      image_data: imageData || null,
      track_stock: trackStock,
      stock_qty: Number(stockQty) || 0,
      low_stock_threshold: Math.max(0, Number.parseInt(lowStockThreshold, 10) || 0),
      customs_description: customsDescription.trim(),
      hs_code: hsCode.trim(),
      country_of_origin: countryOfOrigin.trim().toUpperCase(),
      net_weight_kg: netWeightKg === '' ? null : Number(netWeightKg),
      gross_weight_kg: grossWeightKg === '' ? null : Number(grossWeightKg),
      send_confirmation_email: sendConfirmationEmail,
      email_template_id: emailTemplateId === '' ? null : Number(emailTemplateId),
      aliases: rawName ? [{ raw_name: rawName }] : [],
    };
    const path = product ? `/api/products/${product.id}` : '/api/products';
    const { ok, data } = await api(product ? 'PATCH' : 'POST', path, body);
    setSaving(false);
    if (!ok) { setError(data.error || 'Could not save product'); return; }
    onSaved?.(data.product);
  };

  const customsFilled = !!(product?.customs_description || product?.hs_code || product?.country_of_origin || product?.net_weight_kg || product?.gross_weight_kg);

  return (
    <form onSubmit={save} className="of-stack">
      <div className="of-fields">
        <OfField label="Name"><input className="of-field" value={name} onChange={event => setName(event.target.value)}/></OfField>
        <OfField label="SKU your warehouse uses"><input className="of-field" value={sku} onChange={event => setSku(event.target.value)}/></OfField>
      </div>
      <div className="of-inline">
        <ProductThumb src={imageData} size={44}/>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={event => event.target.files?.[0] && handleImage(event.target.files[0])}/>
        <OfLink onClick={() => fileRef.current?.click()}>{imageData ? 'Change picture' : 'Add a picture'}</OfLink>
        {imageData && <OfLink onClick={() => setImageData('')}>Remove</OfLink>}
      </div>
      <label className="of-check"><input type="checkbox" checked={trackStock} onChange={event => setTrackStock(event.target.checked)}/>Count stock and take off what orders use</label>
      {trackStock && (
        <div className="of-fields">
          <OfField label="Units you started with"><input className="of-field" type="number" min="0" step="1" value={stockQty} onChange={event => setStockQty(event.target.value)}/></OfField>
          <OfField label="Warn me when this many are left"><input className="of-field" type="number" min="0" step="1" value={lowStockThreshold} onChange={event => setLowStockThreshold(event.target.value)}/></OfField>
        </div>
      )}
      <label className="of-check"><input type="checkbox" checked={sendConfirmationEmail} onChange={event => setSendConfirmationEmail(event.target.checked)}/>Email the buyer when an order has this product</label>
      {sendConfirmationEmail && (
        <OfField label="Brevo template number"><input className="of-field is-medium" type="number" min="1" step="1" value={emailTemplateId} onChange={event => setEmailTemplateId(event.target.value)}/></OfField>
      )}
      <OfOpen title="Customs details" detail="For invoices on parcels that leave the EU" startOpen={customsFilled}>
        <OfField label="Description in English"><input className="of-field" maxLength={240} value={customsDescription} onChange={event => setCustomsDescription(event.target.value)}/></OfField>
        <div className="of-fields">
          <OfField label="HS code"><input className="of-field" inputMode="numeric" value={hsCode} onChange={event => setHsCode(event.target.value.replace(/\D/g, '').slice(0, 12))}/></OfField>
          <OfField label="Made in"><OrderCountrySelect value={countryOfOrigin} onChange={setCountryOfOrigin}/></OfField>
          <OfField label="Net weight, kg"><input className="of-field" type="number" min="0" step="0.001" value={netWeightKg} onChange={event => setNetWeightKg(event.target.value)}/></OfField>
          <OfField label="Packed weight, kg"><input className="of-field" type="number" min="0" step="0.001" value={grossWeightKg} onChange={event => setGrossWeightKg(event.target.value)}/></OfField>
        </div>
      </OfOpen>
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <button type="submit" className="of-btn is-primary" disabled={saving || !name.trim()}>{saving ? 'Saving' : product ? 'Save product' : 'Add product'}</button>
        {onCancel && <OfLink onClick={onCancel}>Cancel</OfLink>}
      </div>
    </form>
  );
};

const defaultBundleRows = products => [
  { kind: products.length ? 'existing' : 'new', productId: products[0]?.id || '', name:'', sku:'', quantity:1 },
  { kind:'new', productId:'', name:'', sku:'', quantity:1 },
];

const existingBundleRowsFor = (products, rawName, source) => {
  const name = normalizeProductName(rawName);
  if (!name) return null;
  const rows = [];
  for (const p of products) {
    for (const alias of p.bundle_aliases || []) {
      if (normalizeProductName(alias.raw_name) === name && (!alias.source || !source || alias.source === source)) {
        rows.push({ kind:'existing', productId: p.id, name:'', sku:'', quantity: alias.quantity || 1 });
      }
    }
  }
  return rows.length ? rows : null;
};

// Tells Omnifill which product a name on an order means.
const ProductMatch = ({ order, item, products, onClose, onAssigned }) => {
  const [mode, setMode] = useState(products.length ? 'existing' : 'new');
  const [productId, setProductId] = useState(products[0]?.id || '');
  const targetItem = order ? (item || orderItemsForDisplay(order).find(i => !i.product_id) || orderItemsForDisplay(order)[0]) : null;
  const rawName = targetItem?.raw_name || targetItem?.display_name || order?.product;
  const [bundleRows, setBundleRows] = useState(() => existingBundleRowsFor(products, rawName, order?.source) || defaultBundleRows(products));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [checkingImpact, setCheckingImpact] = useState(false);
  const [pendingComponents, setPendingComponents] = useState(null);
  const [impact, setImpact] = useState(null);
  if (!order) return null;
  const bundlePath = targetItem?.id ? `/api/order-items/${encodeURIComponent(targetItem.id)}/bundle` : `/api/orders/${encodeURIComponent(order.id)}/bundle`;
  const bundleImpactPath = targetItem?.id ? `/api/order-items/${encodeURIComponent(targetItem.id)}/bundle-impact` : `/api/orders/${encodeURIComponent(order.id)}/bundle-impact`;

  const assign = async id => {
    setSaving(true);
    const path = targetItem?.id ? `/api/order-items/${encodeURIComponent(targetItem.id)}/product` : `/api/orders/${encodeURIComponent(order.id)}/product`;
    const { ok } = await api('POST', path, { product_id: id });
    setSaving(false);
    if (ok) onAssigned?.(id);
  };

  const updateBundleRow = (index, patch) => {
    setBundleRows(rows => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  };

  const addBundleRow = () => {
    setBundleRows(rows => [...rows, { kind: products.length ? 'existing' : 'new', productId: products[0]?.id || '', name:'', sku:'', quantity:1 }]);
  };

  const removeBundleRow = index => {
    setBundleRows(rows => rows.length > 1 ? rows.filter((_, i) => i !== index) : rows);
  };

  const commitBundle = async (components, applyToAll) => {
    setSaving(true);
    setError('');
    const { ok, data } = await api('POST', bundlePath, { components, applyToAll });
    setSaving(false);
    if (!ok) { setError(data.error || 'Could not save bundle'); return; }
    setPendingComponents(null);
    setImpact(null);
    onAssigned?.();
  };

  const saveBundle = async () => {
    setSaving(true);
    setError('');
    const components = [];
    for (const row of bundleRows) {
      const quantity = Math.max(1, Number.parseInt(row.quantity, 10) || 1);
      if (row.kind === 'existing') {
        if (!row.productId) { setError('Choose a product for every bundle row'); setSaving(false); return; }
        components.push({ product_id: row.productId, quantity });
      } else {
        const name = normalizeProductName(row.name);
        if (!name) { setError('Name every new product in the bundle'); setSaving(false); return; }
        const { ok, data } = await api('POST', '/api/products', { name, sku: row.sku || '', aliases: [] });
        if (!ok) { setError(data.error || 'Could not create bundle product'); setSaving(false); return; }
        components.push({ product_id: data.product.id, quantity });
      }
    }
    setCheckingImpact(true);
    const { ok, data } = await api('GET', bundleImpactPath);
    setCheckingImpact(false);
    const affectedOrders = ok ? (data.affectedOrders || 0) : 0;
    setSaving(false);
    if (affectedOrders > 0) {
      // Other existing orders share this exact item name — ask before touching them.
      setPendingComponents(components);
      setImpact(affectedOrders);
      return;
    }
    await commitBundle(components, false);
  };

  const productOptions = products.map(product => <option key={product.id} value={product.id}>{product.name}{product.sku ? ` (${product.sku})` : ''}</option>);

  return (
    <div className="of-stack of-match">
      <div className="of-section-head">
        <div><h3>What is "{rawName || 'this item'}"?</h3></div>
        <OfLink onClick={onClose}>Close</OfLink>
      </div>
      <OfTabs
        label="How to match it"
        active={mode}
        onChange={setMode}
        tabs={[
          ...(products.length ? [{ id:'existing', label:'A product you have' }] : []),
          { id:'new', label:'A new product' },
          { id:'bundle', label:'A bundle of products' },
        ]}
      />
      {mode === 'existing' && (
        <div className="of-inline">
          <select className="of-field" aria-label="Product" value={productId} onChange={event => setProductId(event.target.value)}>{productOptions}</select>
          <OfButton primary disabled={saving || !productId} onClick={() => assign(productId)}>{saving ? 'Saving' : 'Match'}</OfButton>
        </div>
      )}
      {mode === 'new' && <ProductForm rawName={rawName} onSaved={product => assign(product.id)}/>}
      {mode === 'bundle' && impact != null && (
        <>
          <p>{impact} other {impact === 1 ? 'order has' : 'orders have'} an item with this exact name. Change {impact === 1 ? 'it' : 'them'} too? This cannot be undone.</p>
          <div className="of-inline">
            <OfButton primary disabled={saving} onClick={() => commitBundle(pendingComponents, false)}>Only this order</OfButton>
            <OfButton disabled={saving} onClick={() => commitBundle(pendingComponents, true)}>This and {impact} more</OfButton>
            <OfLink disabled={saving} onClick={() => { setPendingComponents(null); setImpact(null); }}>Cancel</OfLink>
          </div>
        </>
      )}
      {mode === 'bundle' && impact == null && (
        <>
          {bundleRows.map((row, index) => (
            <div key={index} className="of-inline">
              <select className="of-field" aria-label="Kind of product" value={row.kind} onChange={event => updateBundleRow(index, { kind:event.target.value })}>
                {products.length > 0 && <option value="existing">Existing</option>}
                <option value="new">New</option>
              </select>
              {row.kind === 'existing'
                ? <select className="of-field" aria-label="Product" value={row.productId} onChange={event => updateBundleRow(index, { productId:event.target.value })}>{productOptions}</select>
                : (
                  <>
                    <input className="of-field" aria-label="New product name" placeholder="Name" value={row.name} onChange={event => updateBundleRow(index, { name:event.target.value })}/>
                    <input className="of-field" aria-label="New product SKU" placeholder="SKU, optional" value={row.sku} onChange={event => updateBundleRow(index, { sku:event.target.value })}/>
                  </>
                )}
              <input className="of-field is-short" type="number" min="1" aria-label="Quantity" value={row.quantity} onChange={event => updateBundleRow(index, { quantity:event.target.value })}/>
              <button type="button" className="of-icon" aria-label="Remove product" disabled={bundleRows.length === 1} onClick={() => removeBundleRow(index)}><Trash2 size={18} strokeWidth={1.8}/></button>
            </div>
          ))}
          <div className="of-inline is-wide">
            <OfButton primary disabled={saving || checkingImpact} onClick={saveBundle}>{saving || checkingImpact ? 'Saving' : 'Save bundle'}</OfButton>
            <OfLink Icon={Plus} onClick={addBundleRow}>Add product</OfLink>
          </div>
        </>
      )}
      {error && <p className="of-bad" role="alert">{error}</p>}
    </div>
  );
};

const PRODUCTS_PER_PAGE = 50;

const productStock = product => {
  if (!product.track_stock) return null;
  const left = Math.max(0, Number(product.remaining_stock) || 0);
  return { left, low:left <= (Number(product.low_stock_threshold) || 0) };
};

// Names on orders that no product knows yet, with the first order that has each one.
const unknownProductNames = orders => {
  const names = new Map();
  orders.filter(order => !order.deleted && orderStateOf(order) !== 'ignored').forEach(order => {
    orderItemsForDisplay(order).filter(item => !item.product_id && normalizeProductName(item.raw_name || item.display_name)).forEach(item => {
      const name = normalizeProductName(item.raw_name || item.display_name);
      const entry = names.get(name) || { name, order, item, count:0, source:order.source };
      entry.count += 1;
      names.set(name, entry);
    });
  });
  return [...names.values()].sort((a, b) => b.count - a.count);
};

const ProductDetails = ({ product, onSaved, onChanged, onClose }) => {
  const [error, setError] = useState('');
  const remove = async () => {
    const { ok, data } = await api('DELETE', `/api/products/${product.id}`);
    if (!ok) { setError(data?.error || 'The product could not be deleted.'); return; }
    onSaved(`${product.name} deleted.`);
  };
  const names = product.aliases || [];
  return (
    <div className="of-details">
      <ProductForm product={product} onSaved={() => onSaved(`${product.name} saved.`)} onCancel={onClose}/>
      {names.length > 0 && <p className="of-muted">Also known as {names.map(alias => alias.raw_name).join(', ')}</p>}
      <div><OfConfirm Icon={Trash2} label="Delete product" question="Its orders will need a product again." yes="Delete" no="Keep it" onConfirm={remove}/></div>
      {error && <p className="of-bad" role="alert">{error}</p>}
    </div>
  );
};

const ProductsScreen = ({ products, orders, ordersLoading = false, onProductsChanged }) => {
  const [openTarget, setProductOpenTarget] = useState(() => takeOpenTarget('products'));
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'list');
  const [openKey, setOpenKey] = useState(null);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PRODUCTS_PER_PAGE);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!openTarget || !products.length) return;
    if (products.some(item => String(item.id) === String(openTarget.id))) setOpenKey(String(openTarget.id));
    setProductOpenTarget(null);
  }, [openTarget, products]);

  const unknown = unknownProductNames(orders);
  const query = search.trim().toLowerCase();
  const shown = products
    .filter(product => !query || [product.name, product.sku, ...(product.aliases || []).map(alias => alias.raw_name)].join(' ').toLowerCase().includes(query))
    .sort((a, b) => (Number(b.order_count) || 0) - (Number(a.order_count) || 0) || String(a.name).localeCompare(String(b.name)));
  const known = products.flatMap(product => [
    ...(product.aliases || []).map(alias => ({ ...alias, product })),
    ...(product.bundle_aliases || []).map(alias => ({ ...alias, product, bundle:true })),
  ]).sort((a, b) => String(a.raw_name).localeCompare(String(b.raw_name)));

  const done = text => {
    setOpenKey(null);
    setAdding(false);
    setError('');
    setNotice(text);
    onProductsChanged?.();
  };
  const toggle = key => { setNotice(''); setOpenKey(current => (current === key ? null : key)); };
  const forget = async alias => {
    const { ok, data } = await api('DELETE', `/api/products/${alias.product.id}/aliases/${alias.id}`);
    if (!ok) { setError(data?.error || 'That did not save. Try again.'); return; }
    done(`${alias.raw_name} forgotten. Orders with this name need a product again.`);
  };

  return (
    <OfPage>
      <OfHead title="Products" sub="What your warehouse packs, by SKU.">
        {products.length > 8 && <input className="of-field" type="search" aria-label="Search products" placeholder="Search products" value={search} onChange={event => { setSearch(event.target.value); setTab('list'); }}/>}
        <OfButton Icon={Plus} onClick={() => { setAdding(true); setNotice(''); }}>Add product</OfButton>
      </OfHead>
      {adding && (
        <section className="of-section of-stack">
          <h2>New product</h2>
          <ProductForm onSaved={product => done(`${product.name} added.`)} onCancel={() => setAdding(false)}/>
        </section>
      )}
      <OfTabs
        label="Products"
        active={tab}
        onChange={next => { setTab(next); setOpenKey(null); setNotice(''); setAdding(false); }}
        tabs={[
          { id:'list', label:'Products', count:products.length },
          { id:'names', label:'Name matching', count:unknown.length || null, warn:true },
        ]}
      />
      {notice && <p className="of-notice of-ok" role="status">{notice}</p>}
      {error && <p className="of-notice of-bad" role="alert">{error}</p>}

      {tab === 'list' && (
        <>
          {!shown.length && (
            <p className="of-notice of-muted">
              {ordersLoading ? 'Loading your products' : query ? 'No product matches.' : 'Products are made from your first orders. You only confirm the SKUs.'}
            </p>
          )}
          {shown.slice(0, limit).map(product => {
            const key = String(product.id);
            const stock = productStock(product);
            return (
              <div key={key} className="of-setup">
                <button type="button" className="of-row" aria-expanded={openKey === key} onClick={() => toggle(key)}>
                  <ProductThumb src={product.image_data} size={36}/>
                  <div className="of-row-text">
                    <div className="of-strong">{product.name}</div>
                    <p>{product.sku || <span className="of-warn">No SKU</span>}</p>
                  </div>
                  {stock && <span className={stock.left === 0 ? 'of-bad' : stock.low ? 'of-warn' : 'of-muted'}>{stock.left === 0 ? 'Out of stock' : `${stock.left.toLocaleString('en-US')} left`}</span>}
                  <span className="of-muted of-desk">{ofPlural(product.order_count, 'order')}</span>
                  <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
                </button>
                {openKey === key && <div className="of-setup-body"><ProductDetails product={product} onSaved={done} onClose={() => setOpenKey(null)}/></div>}
              </div>
            );
          })}
          {shown.length > limit && <div className="of-notice"><OfButton onClick={() => setLimit(limit + PRODUCTS_PER_PAGE)}>Show more</OfButton></div>}
        </>
      )}

      {tab === 'names' && (
        <>
          <section className="of-section">
            <h2>Names Omnifill does not know</h2>
            {!unknown.length && <p className="of-ok">Every name is matched</p>}
            {unknown.map(entry => (
              <div key={entry.name} className="of-setup">
                <button type="button" className="of-row" aria-expanded={openKey === entry.name} onClick={() => toggle(entry.name)}>
                  <OfSourceLogo source={entry.source}/>
                  <div className="of-row-text"><div className="of-strong">{entry.name}</div><p>{ofPlural(entry.count, 'order')}</p></div>
                  <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
                </button>
                {openKey === entry.name && (
                  <div className="of-setup-body">
                    <ProductMatch order={entry.order} item={entry.item} products={products} onClose={() => setOpenKey(null)} onAssigned={() => done(`${entry.name} matched.`)}/>
                  </div>
                )}
              </div>
            ))}
          </section>
          {known.length > 0 && (
            <section className="of-section">
              <h2>Remembered names</h2>
              {known.map((alias, index) => (
                <div key={alias.id ? `${alias.bundle ? 'b' : 'a'}${alias.id}` : index} className="of-row is-compact">
                  {alias.source ? <OfSourceLogo source={alias.source}/> : <Tag size={22} strokeWidth={1.8}/>}
                  <div className="of-row-text">{alias.raw_name}</div>
                  <span className="of-strong">{alias.bundle ? `${alias.quantity || 1} × ` : ''}{alias.product.sku || alias.product.name}</span>
                  {!alias.bundle && alias.id && <OfConfirm label="Forget" question="Orders with this name will need a product again." yes="Forget" onConfirm={() => forget(alias)}/>}
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </OfPage>
  );
};
