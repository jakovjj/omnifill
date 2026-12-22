// ─── ANALYTICS ──────────────────────────────────────────────────
const REPORT_RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']];

const reportMoney = (n, cur) => {
  const sym = { usd: '$', eur: '€', gbp: '£', cad: 'C$', aud: 'A$' };
  const s = sym[(cur || 'usd').toLowerCase()] || (cur || 'USD').toUpperCase() + ' ';
  return s + (n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const shippingMapModeForZoom = zoom => {
  const z = Number(zoom || 2);
  if (z >= 10) return 'exact';
  if (z >= 6) return 'place';
  return 'wide';
};
const shippingMapCountryCode = value => (
  countryCodeFromValue(value) || String(value || '').trim().toUpperCase() || 'unknown'
);
const shippingMapUsStateCode = value => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const normalized = typeof normalizeUsStateCode === 'function'
    ? normalizeUsStateCode(raw)
    : raw.replace(/\./g, '').replace(/\s+/g, ' ').toUpperCase();
  const validCodes = typeof ALL_US_STATE_CODES !== 'undefined' ? ALL_US_STATE_CODES : [];
  return validCodes.includes(normalized) ? normalized : '';
};
const shippingMapUsStateName = code => {
  const rows = typeof US_STATE_OPTIONS !== 'undefined' ? US_STATE_OPTIONS : [];
  return rows.find(([candidate]) => candidate === code)?.[1] || code;
};
const shippingMapPlaceLabel = location => {
  const country = shippingMapCountryCode(location.country);
  const countryLabel = countryDisplayName(country);
  const city = String(location.city || '').trim();
  if (city) return [city, countryLabel].filter(Boolean).join(', ');
  const stateCode = country === 'US' ? shippingMapUsStateCode(location.state) : '';
  if (stateCode) return `${shippingMapUsStateName(stateCode)}, United States`;
  const state = String(location.state || '').trim();
  const rawLabel = String(location.label || '').trim();
  const startsWithState = state && rawLabel.toLowerCase().startsWith(`${state.toLowerCase()},`);
  return startsWithState ? (countryLabel || 'Shipping location') : (rawLabel || countryLabel || 'Shipping location');
};
const shippingMapLevelLabel = level => (
  level === 'state' ? 'state' :
  level === 'country' ? 'country' :
  level === 'place' ? 'place' :
  'shipping location'
);
const aggregateShippingMapLocations = (locations, zoom) => {
  const mode = shippingMapModeForZoom(zoom);
  if (mode === 'exact') {
    return (locations || []).map(location => ({
      ...location,
      label:shippingMapPlaceLabel(location),
      country:shippingMapCountryCode(location.country),
      level:'exact',
      locationCount: Number(location.locationCount || 1),
    }));
  }
  const groups = new Map();
  (locations || []).forEach(location => {
    const country = shippingMapCountryCode(location.country);
    const stateCode = country === 'US' ? shippingMapUsStateCode(location.state) : '';
    const useStateGroup = mode === 'wide' && country === 'US' && stateCode;
    const useCountryGroup = mode === 'wide' && country !== 'US' && country !== 'unknown';
    const city = String(location.city || '').trim();
    const fallbackKey = `${Number(location.latitude || 0).toFixed(4)}:${Number(location.longitude || 0).toFixed(4)}`;
    const key = useStateGroup
      ? `state:${stateCode}`
      : useCountryGroup
        ? `country:${country}`
        : `place:${country}:${(city || fallbackKey).toLowerCase()}`;
    const label = useStateGroup
      ? `${shippingMapUsStateName(stateCode)}, United States`
      : useCountryGroup
        ? countryDisplayName(country)
        : shippingMapPlaceLabel(location);
    const count = Number(location.count || 0);
    const current = groups.get(key) || {
      latitudeSum:0,
      longitudeSum:0,
      count:0,
      locationCount:0,
      label,
      city:useStateGroup || useCountryGroup ? '' : city,
      state:useStateGroup ? stateCode : '',
      country,
      level:useStateGroup ? 'state' : useCountryGroup ? 'country' : 'place',
    };
    current.latitudeSum += Number(location.latitude || 0) * count;
    current.longitudeSum += Number(location.longitude || 0) * count;
    current.count += count;
    current.locationCount += Number(location.locationCount || 1);
    groups.set(key, current);
  });
  return Array.from(groups.values())
    .filter(group => group.count > 0)
    .map(group => ({
      latitude:group.latitudeSum / group.count,
      longitude:group.longitudeSum / group.count,
      count:group.count,
      locationCount:group.locationCount,
      label:group.label,
      city:group.city,
      state:group.state,
      country:group.country,
      level:group.level,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
};
const createShippingMapPopup = (maps, map) => {
  const overlay = new maps.OverlayView();
  const container = document.createElement('div');
  container.style.cssText = [
    'position:absolute',
    'display:none',
    'transform:translate(-50%, calc(-100% - 14px))',
    'z-index:20',
    'pointer-events:none',
    'font-family:Inter,sans-serif',
  ].join(';');
  const card = document.createElement('div');
  card.style.cssText = [
    'display:flex',
    'align-items:center',
    'gap:10px',
    'min-width:180px',
    'max-width:260px',
    'padding:10px 12px',
    'background:#FFFFFF',
    'border:1px solid rgba(148,163,184,0.35)',
    'border-radius:12px',
    'box-shadow:0 16px 42px rgba(15,23,42,0.20)',
    'color:#0F172A',
  ].join(';');
  const flagWrap = document.createElement('div');
  flagWrap.style.cssText = [
    'width:26px',
    'height:26px',
    'border-radius:999px',
    'overflow:hidden',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'background:#EEF6FF',
    'border:1px solid #D7E7FF',
    'flex-shrink:0',
  ].join(';');
  const textWrap = document.createElement('div');
  textWrap.style.cssText = 'min-width:0;display:grid;gap:2px;';
  const title = document.createElement('div');
  title.style.cssText = 'font-size:13px;font-weight:900;line-height:1.25;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  const meta = document.createElement('div');
  meta.style.cssText = 'font-size:11px;font-weight:700;line-height:1.3;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  textWrap.append(title, meta);
  const arrow = document.createElement('div');
  arrow.style.cssText = [
    'position:absolute',
    'left:50%',
    'bottom:-6px',
    'width:12px',
    'height:12px',
    'background:#fff',
    'border-right:1px solid rgba(148,163,184,0.35)',
    'border-bottom:1px solid rgba(148,163,184,0.35)',
    'transform:translateX(-50%) rotate(45deg)',
  ].join(';');
  card.append(flagWrap, textWrap);
  container.append(card, arrow);
  let position = null;
  overlay.onAdd = () => overlay.getPanes().floatPane.appendChild(container);
  overlay.draw = () => {
    if (!position) return;
    const point = overlay.getProjection().fromLatLngToDivPixel(position);
    container.style.left = `${point.x}px`;
    container.style.top = `${point.y}px`;
  };
  overlay.onRemove = () => container.remove();
  overlay.show = location => {
    position = new maps.LatLng(Number(location.latitude), Number(location.longitude));
    flagWrap.replaceChildren();
    const flagSrc = countryFlagSrc(location.country);
    if (flagSrc) {
      const img = document.createElement('img');
      img.src = flagSrc;
      img.alt = '';
      img.style.cssText = 'width:100%;height:100%;display:block;';
      flagWrap.appendChild(img);
    } else {
      const dot = document.createElement('span');
      dot.style.cssText = 'width:10px;height:10px;border-radius:999px;background:#006FDD;display:block;';
      flagWrap.appendChild(dot);
    }
    title.textContent = location.label || 'Shipping location';
    const orderText = `${Number(location.count || 0).toLocaleString()} order${Number(location.count || 0) === 1 ? '' : 's'}`;
    const locationText = Number(location.locationCount || 0) > 1
      ? ` · ${Number(location.locationCount || 0).toLocaleString()} locations`
      : '';
    meta.textContent = `${orderText}${locationText} · ${shippingMapLevelLabel(location.level)}`;
    container.style.display = 'block';
    overlay.draw();
  };
  overlay.hide = () => {
    position = null;
    container.style.display = 'none';
  };
  overlay.setMap(map);
  return overlay;
};

// Where parcels went, on a real map. Opens in place under the countries.
const ShippingMap = ({ range, productId }) => {
  const [shippingMapData, setShippingMapData] = useState(null);
  const [shippingMapReady, setShippingMapReady] = useState(false);
  const [shippingMapError, setShippingMapError] = useState('');
  const shippingMapRef = useRef(null);
  const shippingMapInstance = useRef(null);
  const shippingMapCircles = useRef([]);
  const shippingMapZoomListener = useRef(null);
  const shippingMapClickListener = useRef(null);
  const shippingMapPopupOverlay = useRef(null);
  const shippingMapFittedFilter = useRef('');

  useEffect(() => {
    let active = true;
    let retryTimer = null;
    const qs = new URLSearchParams();
    qs.set('range', range);
    if (productId) qs.set('product_ids', productId);

    setShippingMapData(null);
    setShippingMapReady(false);
    setShippingMapError('');
    const load = attempt => {
      api('GET', `/api/analytics/shipping-map?${qs}`).then(({ ok, data: mapData }) => {
        if (!active) return;
        if (!ok) {
          setShippingMapError(mapData?.error || 'The map could not be loaded.');
          return;
        }
        setShippingMapData(mapData);
        if (mapData.pendingCount > 0 && !mapData.geocodingError && attempt < 7) {
          retryTimer = setTimeout(() => load(attempt + 1), 1100);
        }
      });
    };
    load(0);

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [range, productId]);

  useEffect(() => {
    if (!shippingMapData || !shippingMapRef.current) return;
    if (!shippingMapData.browserApiKey) {
      setShippingMapError('The map is not set up on this server.');
      return;
    }
    let active = true;
    const onAuthFailure = () => {
      if (active) setShippingMapError('Google Maps did not accept this server.');
    };
    window.addEventListener(GOOGLE_MAPS_AUTH_FAILURE_EVENT, onAuthFailure);
    loadGoogleMaps(shippingMapData.browserApiKey).then(maps => {
      if (!active || !shippingMapRef.current) return;
      if (!shippingMapInstance.current) {
        shippingMapInstance.current = new maps.Map(shippingMapRef.current, {
          center:{ lat:20, lng:0 },
          zoom:2,
          gestureHandling:'greedy',
          mapTypeControl:false,
          streetViewControl:false,
          fullscreenControl:false,
        });
      }
      setShippingMapReady(true);
    }).catch(() => {
      if (active) setShippingMapError('The map could not be loaded.');
    });
    return () => {
      active = false;
      window.removeEventListener(GOOGLE_MAPS_AUTH_FAILURE_EVENT, onAuthFailure);
    };
  }, [shippingMapData?.browserApiKey]);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = shippingMapInstance.current;
    if (!shippingMapReady || !maps || !map) return;

    shippingMapCircles.current.forEach(({ circle }) => circle.setMap(null));
    shippingMapCircles.current = [];
    if (shippingMapZoomListener.current) {
      maps.event.removeListener(shippingMapZoomListener.current);
      shippingMapZoomListener.current = null;
    }
    if (shippingMapClickListener.current) {
      maps.event.removeListener(shippingMapClickListener.current);
      shippingMapClickListener.current = null;
    }
    if (shippingMapPopupOverlay.current) {
      shippingMapPopupOverlay.current.hide();
      shippingMapPopupOverlay.current.setMap(null);
      shippingMapPopupOverlay.current = null;
    }

    const sourceLocations = shippingMapData?.locations || [];
    if (!sourceLocations.length) {
      return;
    }
    const popup = createShippingMapPopup(maps, map);
    shippingMapPopupOverlay.current = popup;
    const bubbleRadiusPx = (count, maxCount, level) => {
      const base = level === 'exact' ? 7 : level === 'place' ? 10 : 14;
      const spread = level === 'exact' ? 19 : level === 'place' ? 23 : 30;
      return base + spread * Math.sqrt(Number(count || 0) / Math.max(Number(maxCount || 0), 1));
    };
    const metersPerPixel = (latitude, zoom) => (
      156543.03392 * Math.cos(Number(latitude || 0) * Math.PI / 180) / Math.pow(2, zoom)
    );
    const clearCircles = () => {
      shippingMapCircles.current.forEach(({ circle }) => circle.setMap(null));
      shippingMapCircles.current = [];
    };
    const renderBubbles = () => {
      popup.hide();
      clearCircles();
      const zoom = map.getZoom() || 2;
      const locations = aggregateShippingMapLocations(sourceLocations, zoom);
      const maxCount = Math.max(...locations.map(location => Number(location.count || 0)), 1);
      shippingMapCircles.current = locations.map(location => {
        const center = { lat:Number(location.latitude), lng:Number(location.longitude) };
        const circle = new maps.Circle({
          map,
          center,
          radius:1000,
          strokeColor:'#006FDD',
          strokeOpacity:0.92,
          strokeWeight:1.5,
          fillColor:'#006FDD',
          fillOpacity:location.level === 'exact' ? 0.32 : location.level === 'place' ? 0.28 : 0.24,
          clickable:true,
          zIndex:Math.min(1000, Number(location.count || 0)),
        });
        circle.addListener('mouseover', () => popup.show(location));
        circle.addListener('click', () => popup.show(location));
        circle.addListener('mouseout', () => popup.hide());
        return { circle, location, radiusPx:bubbleRadiusPx(location.count, maxCount, location.level) };
      });
      shippingMapCircles.current.forEach(({ circle, location, radiusPx }) => {
        circle.setRadius(Math.max(20, radiusPx * metersPerPixel(location.latitude, zoom)));
      });
    };

    const filterKey = `${range}:${productId}`;
    if (shippingMapFittedFilter.current !== filterKey) {
      const bounds = new maps.LatLngBounds();
      sourceLocations.forEach(location => bounds.extend({ lat:Number(location.latitude), lng:Number(location.longitude) }));
      if (sourceLocations.length === 1) {
        map.setCenter(bounds.getCenter());
        map.setZoom(9);
        renderBubbles();
      } else {
        map.fitBounds(bounds, 48);
        maps.event.addListenerOnce(map, 'idle', () => {
          if (map.getZoom() > 10) map.setZoom(10);
          renderBubbles();
        });
      }
      shippingMapFittedFilter.current = filterKey;
    } else {
      renderBubbles();
    }
    shippingMapZoomListener.current = map.addListener('zoom_changed', renderBubbles);
    shippingMapClickListener.current = map.addListener('click', () => popup.hide());

    return () => {
      clearCircles();
      if (shippingMapZoomListener.current) {
        maps.event.removeListener(shippingMapZoomListener.current);
        shippingMapZoomListener.current = null;
      }
      if (shippingMapClickListener.current) {
        maps.event.removeListener(shippingMapClickListener.current);
        shippingMapClickListener.current = null;
      }
      if (shippingMapPopupOverlay.current) {
        shippingMapPopupOverlay.current.setMap(null);
        shippingMapPopupOverlay.current = null;
      }
    };
  }, [shippingMapReady, shippingMapData, range, productId]);

  const found = (shippingMapData?.locations || []).length;
  const pending = shippingMapData?.pendingCount > 0 && !shippingMapData.geocodingError;
  const failed = shippingMapData?.failedCount || 0;
  if (shippingMapError) return <p className="of-bad">{shippingMapError}</p>;
  return (
    <div className="of-stack">
      <div className="of-big-map" ref={shippingMapRef}/>
      <p className="of-muted">
        {!shippingMapReady ? 'Loading the map' : pending ? 'Finding the last addresses' : !found ? 'No addresses in this period.' : 'Bigger circles mean more orders. Zoom in to see cities.'}
        {failed > 0 && ` ${ofPlural(failed, 'address', 'addresses')} could not be placed.`}
        {shippingMapData?.truncated && ' Only the busiest places are shown.'}
      </p>
    </div>
  );
};

const ReportBars = ({ rows, money }) => {
  const [all, setAll] = useState(false);
  const most = Math.max(...rows.map(row => row.value), 1);
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return (
    <>
      {(all ? rows : rows.slice(0, 6)).map(row => (
        <div key={row.id} className="of-bar">
          {row.icon}
          <span className="of-bar-name">{row.name}</span>
          <span className="of-bar-line"><i style={{ width:`${Math.max(1, (row.value / most) * 100)}%` }}/></span>
          <span className="of-strong">{money ? reportMoney(row.value, money) : row.value.toLocaleString('en-US')}</span>
          <span className="of-muted">{Math.round((row.value / total) * 100)}%</span>
        </div>
      ))}
      {rows.length > 6 && <OfLink onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</OfLink>}
    </>
  );
};

const ReportChart = ({ rows, metric, currency }) => {
  const canvas = useRef(null);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    let chart = null;
    let active = true;
    const format = value => metric === 'revenue' ? reportMoney(value, currency) : ofPlural(value, 'order');
    loadChartJs().then(() => {
      if (!active || !canvas.current) return;
      const green = '#4FA82E';
      const tick = { font:{ family:'Inter, sans-serif', size:12 }, color:'#5B6675' };
      chart = new window.Chart(canvas.current, {
        type:'line',
        data:{
          labels:rows.map(row => ofDate(row.date)),
          datasets:[{
            data:rows.map(row => row.value),
            borderColor:green, borderWidth:2, tension:0.08, fill:false,
            pointRadius:rows.length > 30 ? 0 : 3, pointHoverRadius:4, pointHitRadius:18,
            pointBackgroundColor:'#fff', pointBorderColor:green,
          }],
        },
        options:{
          responsive:true, maintainAspectRatio:false, animation:false,
          interaction:{ mode:'index', intersect:false },
          plugins:{ legend:{ display:false }, tooltip:{ displayColors:false, callbacks:{ label:item => format(item.raw) } } },
          scales:{
            x:{ grid:{ display:false }, border:{ color:'#E5EAF0' }, ticks:{ ...tick, maxTicksLimit:8, maxRotation:0 } },
            y:{
              beginAtZero:true, grid:{ color:'#E5EAF0' }, border:{ display:false },
              ticks:{ ...tick, maxTicksLimit:6, precision:0, callback:value => metric === 'revenue' ? reportMoney(value, currency).replace(/\.00$/, '') : value },
            },
          },
        },
      });
    }).catch(() => { if (active) setProblem('The chart could not be loaded.'); });
    return () => { active = false; chart?.destroy(); };
  }, [rows, metric, currency]);
  return problem ? <p className="of-bad">{problem}</p> : <div className="of-chart"><canvas ref={canvas} role="img" aria-label={metric === 'revenue' ? 'Revenue per day' : 'Orders per day'}/></div>;
};

const AnalyticsScreen = ({ products = [] }) => {
  const [range, setRange] = useState('30');
  const [productId, setProductId] = useState('');
  const [metric, setMetric] = useState('revenue');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setError('');
    const query = new URLSearchParams({ range, ...(productId ? { product_ids:productId } : {}) });
    api('GET', `/api/analytics?${query}`).then(({ ok, data:body }) => {
      if (!active) return;
      if (ok) setData(body);
      else setError(body?.error || 'The report could not be loaded. Try again.');
    }).catch(() => { if (active) setError('The report could not be loaded. Try again.'); });
    return () => { active = false; };
  }, [range, productId]);

  const kpis = data?.kpis;
  const currency = kpis?.currency || 'usd';
  const valueOf = row => Number((metric === 'revenue' ? row.revenue : row.count) || 0);
  const daily = useMemo(
    () => fillDailyAnalytics(data?.ordersOverTime || [], range, null).map(row => ({ date:row.date, value:valueOf(row) })),
    [data, metric],
  );
  const ranked = rows => rows.map(row => ({ ...row, value:valueOf(row) })).filter(row => row.value > 0).sort((a, b) => b.value - a.value);
  const sources = ranked(data?.bySource || []).map(row => ({ ...row, id:row.source, name:PLATFORM_CFG[row.source]?.label || row.source, icon:<OfSourceLogo source={row.source}/> }));
  const countries = ranked(data?.byCountry || []).map(row => ({ ...row, id:row.country || 'none', name:row.country ? countryDisplayName(row.country) : 'No country', icon:<OfFlag country={row.country}/> }));
  const money = metric === 'revenue' ? currency : '';
  const word = metric === 'revenue' ? 'Revenue' : 'Orders';
  const otherCurrencies = (data?.revenueByCurrency || []).filter(row => row.currency && row.currency !== currency);

  return (
    <OfPage>
      <OfHead title="Analytics">
        <select className="of-field is-medium" aria-label="Period" value={range} onChange={event => setRange(event.target.value)}>
          {REPORT_RANGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {products.length > 1 && (
          <select className="of-field is-medium" aria-label="Product" value={productId} onChange={event => setProductId(event.target.value)}>
            <option value="">All products</option>
            {[...products].sort((a, b) => a.name.localeCompare(b.name)).map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
        )}
        <select className="of-field is-medium" aria-label="Show" value={metric} onChange={event => setMetric(event.target.value)}>
          <option value="revenue">Show revenue</option>
          <option value="orders">Show orders</option>
        </select>
      </OfHead>
      {error && <p className="of-bad" role="alert">{error}</p>}
      {!data && !error && <p className="of-muted">Loading</p>}
      {kpis && kpis.totalOrders === 0 && <p className="of-muted">No orders in this period.</p>}
      {kpis?.totalOrders > 0 && (
        <>
          <div className="of-stats">
            <div><span>Orders</span><strong>{kpis.totalOrders.toLocaleString('en-US')}</strong></div>
            <div>
              <span>Revenue</span>
              <strong>{reportMoney(kpis.totalRevenue, currency)}</strong>
              {otherCurrencies.length > 0 && <small>Received in {[currency, ...otherCurrencies.map(row => row.currency)].map(code => code.toUpperCase()).join(', ')}</small>}
            </div>
            <div><span>Average order</span><strong>{reportMoney(kpis.avgOrderValue, currency)}</strong></div>
            {kpis.topProduct && <div><span>Best seller</span><strong className="is-text of-with-picture">{kpis.topProduct.imageData && <ProductThumb src={kpis.topProduct.imageData} size={28}/>}{kpis.topProduct.name}</strong><small>{ofPlural(kpis.topProduct.orderCount, 'order')}, {reportMoney(kpis.topProduct.revenue, kpis.topProduct.currency)}</small></div>}
          </div>
          <section className="of-section">
            <h2>{word} per day</h2>
            <ReportChart rows={daily} metric={metric} currency={currency}/>
          </section>
          <div className="of-columns">
            <section className="of-section"><h2>{word} by source</h2><ReportBars rows={sources} money={money}/></section>
            <section className="of-section">
              <div className="of-section-head"><h2>{word} by country</h2><OfLink onClick={() => setMapOpen(!mapOpen)}>{mapOpen ? 'Hide the map' : 'Show on a map'}</OfLink></div>
              <ReportBars rows={countries} money={money}/>
            </section>
          </div>
          {mapOpen && <section className="of-section"><h2>Where parcels went</h2><ShippingMap range={range} productId={productId}/></section>}
        </>
      )}
    </OfPage>
  );
};
