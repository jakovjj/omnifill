// ─── ANALYTICS ──────────────────────────────────────────────────
const REPORT_RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']];

// From few orders to many: the colour gets darker all the way, so it also reads without colour vision.
const HEAT_COLORS = [
  [0, 150, 220, 120, 0],
  [0.16, 134, 214, 110, 0.44],
  [0.38, 38, 178, 160, 0.66],
  [0.66, 0, 111, 221, 0.80],
  [1, 8, 38, 104, 0.90],
];
// A place needs this many orders before it can get the darkest colour.
const HEAT_FULL_ORDERS = 6;
const HEAT_CELL = 3;
const HEAT_EDGE = Math.exp(-4.5);
const HEAT_MARGIN = 90;
const HEAT_DOT_ZOOM = 10;
const HEAT_MAP_STYLE = [
  { elementType:'geometry', stylers:[{ saturation:-100 }, { lightness:25 }] },
  { elementType:'labels.icon', stylers:[{ visibility:'off' }] },
  { elementType:'labels.text.fill', stylers:[{ color:'#5B6675' }] },
  { elementType:'labels.text.stroke', stylers:[{ color:'#FFFFFF' }] },
  { featureType:'water', elementType:'geometry', stylers:[{ color:'#DFE7EF' }] },
  { featureType:'poi', stylers:[{ visibility:'off' }] },
  { featureType:'transit', stylers:[{ visibility:'off' }] },
  { featureType:'administrative.country', elementType:'geometry.stroke', stylers:[{ color:'#A9B6C6' }] },
];

const heatPalette = (() => {
  const palette = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i += 1) {
    const at = i / 255;
    const next = Math.max(1, HEAT_COLORS.findIndex(stop => stop[0] >= at));
    const [from, to] = [HEAT_COLORS[next - 1], HEAT_COLORS[next]];
    const part = (at - from[0]) / (to[0] - from[0]);
    for (let c = 0; c < 4; c += 1) {
      const value = from[c + 1] + (to[c + 1] - from[c + 1]) * part;
      palette[i * 4 + c] = c === 3 ? value * 255 : value;
    }
  }
  return palette;
})();

// How far one order spreads, in pixels.
const heatSpread = zoom => Math.max(11, Math.min(26, 5 + zoom * 2.4));

const heatWorldPoint = (location, zoom) => {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin(Number(location.latitude) * Math.PI / 180);
  return {
    x:(Number(location.longitude) + 180) / 360 * size,
    y:(0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
};

// The hottest spot at this zoom. Colours are measured against it, so they stay put while the map moves.
const heatPeak = (locations, zoom) => {
  const spread = heatSpread(zoom);
  const points = locations.map(location => ({ ...heatWorldPoint(location, zoom), count:location.count }));
  return points.reduce((peak, a) => Math.max(peak, points.reduce((sum, b) => (
    sum + b.count * Math.exp(-((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / (2 * spread * spread))
  ), 0)), HEAT_FULL_ORDERS);
};

const heatCountry = location => countryCodeFromValue(location.country) || String(location.country || '').trim().toUpperCase();

const heatTop = (members, nameOf) => {
  const names = new Map();
  members.forEach(member => {
    const name = nameOf(member);
    if (!name) return;
    const key = name.toLowerCase();
    const entry = names.get(key) || { name, count:0 };
    entry.count += member.count;
    names.set(key, entry);
  });
  return [...names.values()].sort((a, b) => b.count - a.count);
};

const heatGroupLabel = (members, count) => {
  const countries = heatTop(members, heatCountry);
  const cities = heatTop(members, member => String(member.city || '').trim());
  const country = countries[0] ? countryDisplayName(countries[0].name) : '';
  if (cities[0] && cities[0].count * 2 >= count) {
    return [cities.length > 1 ? `${cities[0].name} area` : cities[0].name, country].filter(Boolean).join(', ');
  }
  if (countries.length > 1) return `${country} and nearby`;
  return country || 'Unknown place';
};

// Addresses that share one smudge on the screen count as one place.
const heatGroups = (locations, zoom) => {
  const reach = heatSpread(zoom) * 2;
  const groups = [];
  [...locations].sort((a, b) => b.count - a.count).forEach(location => {
    const point = heatWorldPoint(location, zoom);
    let nearest = null;
    let best = reach;
    groups.forEach(group => {
      const distance = Math.hypot(group.x - point.x, group.y - point.y);
      if (distance < best) { best = distance; nearest = group; }
    });
    if (!nearest) { nearest = { ...point, count:0, members:[] }; groups.push(nearest); }
    const total = nearest.count + location.count;
    nearest.x += (point.x - nearest.x) * location.count / total;
    nearest.y += (point.y - nearest.y) * location.count / total;
    nearest.count = total;
    nearest.members.push(location);
  });
  return groups.map(group => ({
    count:group.count,
    members:group.members,
    addresses:group.members.reduce((sum, member) => sum + Number(member.locationCount || 1), 0),
    label:heatGroupLabel(group.members, group.count),
    country:heatTop(group.members, heatCountry)[0]?.name || '',
  }));
};

// Google removed its own heatmap in May 2026, so this draws one over the map.
const createHeatLayer = (maps, map, onMove) => {
  const layer = new maps.OverlayView();
  const canvas = document.createElement('canvas');
  const small = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;pointer-events:none;';
  let locations = [];
  let peak = { zoom:null, value:1 };
  let groups = { zoom:null, list:[] };
  let frame = 0;
  let listener = null;

  // Screen positions, once for every copy of the world in view.
  const place = location => {
    const projection = layer.getProjection();
    const point = projection.fromLatLngToContainerPixel(new maps.LatLng(Number(location.latitude), Number(location.longitude)));
    const world = projection.getWorldWidth();
    return [-1, 0, 1].map(copy => ({ x:point.x + copy * world, y:point.y }));
  };

  const paint = () => {
    frame = 0;
    const projection = layer.getProjection();
    if (!projection || !canvas.parentNode) return;
    const box = map.getDiv();
    const width = box.offsetWidth + HEAT_MARGIN * 2;
    const height = box.offsetHeight + HEAT_MARGIN * 2;
    const zoom = map.getZoom();
    const spread = heatSpread(zoom);
    if (peak.zoom !== zoom) peak = { zoom, value:heatPeak(locations, zoom) };

    const columns = Math.ceil(width / HEAT_CELL);
    const rows = Math.ceil(height / HEAT_CELL);
    const heat = new Float32Array(columns * rows);
    const reach = Math.ceil(spread * 3 / HEAT_CELL);
    const fall = 2 * (spread / HEAT_CELL) ** 2;
    const dots = [];
    locations.forEach(location => place(location).forEach(point => {
      const x = point.x + HEAT_MARGIN;
      const y = point.y + HEAT_MARGIN;
      if (x < -spread * 3 || y < -spread * 3 || x > width + spread * 3 || y > height + spread * 3) return;
      dots.push({ x, y, count:location.count });
      const cx = x / HEAT_CELL;
      const cy = y / HEAT_CELL;
      for (let row = Math.max(0, Math.floor(cy) - reach); row <= Math.min(rows - 1, Math.floor(cy) + reach); row += 1) {
        for (let column = Math.max(0, Math.floor(cx) - reach); column <= Math.min(columns - 1, Math.floor(cx) + reach); column += 1) {
          // Taking the last bit off makes the edge fade to nothing instead of stopping.
          const near = Math.exp(-((column + 0.5 - cx) ** 2 + (row + 0.5 - cy) ** 2) / fall) - HEAT_EDGE;
          if (near > 0) heat[row * columns + column] += location.count * near;
        }
      }
    }));

    small.width = columns;
    small.height = rows;
    const smallContext = small.getContext('2d');
    const image = smallContext.createImageData(columns, rows);
    heat.forEach((value, i) => {
      if (!value) return;
      // Close to a square root, so a single order stays visible next to a big city.
      const color = Math.min(255, Math.round((value / peak.value) ** 0.55 * 255)) * 4;
      for (let c = 0; c < 4; c += 1) image.data[i * 4 + c] = heatPalette[color + c];
    });
    smallContext.putImageData(image, 0, 0);

    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const center = map.getCenter();
    const inPane = projection.fromLatLngToDivPixel(center);
    const inBox = projection.fromLatLngToContainerPixel(center);
    canvas.style.left = `${inPane.x - inBox.x - HEAT_MARGIN}px`;
    canvas.style.top = `${inPane.y - inBox.y - HEAT_MARGIN}px`;
    const context = canvas.getContext('2d');
    context.scale(ratio, ratio);
    context.imageSmoothingQuality = 'high';
    // Up close the heat gives way to the addresses themselves.
    context.globalAlpha = zoom >= HEAT_DOT_ZOOM + 2 ? 0.45 : 1;
    context.drawImage(small, 0, 0, columns * HEAT_CELL, rows * HEAT_CELL);
    context.globalAlpha = 1;
    if (zoom >= HEAT_DOT_ZOOM) dots.forEach(dot => {
      context.beginPath();
      context.arc(dot.x, dot.y, Math.min(12, 4 + Math.sqrt(dot.count)), 0, Math.PI * 2);
      context.fillStyle = '#006FDD';
      context.fill();
      context.lineWidth = 1.5;
      context.strokeStyle = '#FFFFFF';
      context.stroke();
    });
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };

  layer.onAdd = () => {
    layer.getPanes().overlayLayer.appendChild(canvas);
    listener = map.addListener('bounds_changed', () => { queue(); onMove(); });
  };
  layer.draw = queue;
  layer.onRemove = () => {
    if (frame) cancelAnimationFrame(frame);
    if (listener) maps.event.removeListener(listener);
    canvas.remove();
  };
  layer.setLocations = next => {
    locations = next;
    peak = { zoom:null, value:1 };
    groups = { zoom:null, list:[] };
    queue();
  };
  // The place under the pointer, and where to put its label.
  layer.groupAt = pixel => {
    if (!layer.getProjection()) return null;
    const zoom = map.getZoom();
    if (groups.zoom !== zoom) groups = { zoom, list:heatGroups(locations, zoom) };
    let found = null;
    let best = heatSpread(zoom) * 1.6;
    groups.list.forEach(group => group.members.forEach(member => place(member).forEach(point => {
      const distance = Math.hypot(point.x - pixel.x, point.y - pixel.y);
      if (distance < best) { best = distance; found = { group, x:point.x, y:point.y }; }
    })));
    return found;
  };
  layer.setMap(map);
  return layer;
};

// Where parcels went, as a heatmap on a real map.
const ShippingMapPopup = ({ range, productId, period, onClose }) => {
  const [data, setData] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [spot, setSpot] = useState(null);
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const spotRef = useRef(null);
  const movedRef = useRef(false);
  const showSpot = next => { spotRef.current = next; setSpot(next); };

  useEffect(() => {
    let active = true;
    let retryTimer = null;
    const query = new URLSearchParams({ range, ...(productId ? { product_ids:productId } : {}) });
    const load = attempt => {
      api('GET', `/api/analytics/shipping-map?${query}`).then(({ ok, data:body }) => {
        if (!active) return;
        if (!ok) { setError(body?.error || 'The map could not be loaded.'); return; }
        if (!body.browserApiKey) { setError('The map is not set up on this server.'); return; }
        setData(body);
        if (body.pendingCount > 0 && !body.geocodingError && attempt < 7) {
          retryTimer = setTimeout(() => load(attempt + 1), 1100);
        }
      }).catch(() => { if (active) setError('The map could not be loaded.'); });
    };
    load(0);
    return () => { active = false; if (retryTimer) clearTimeout(retryTimer); };
  }, [range, productId]);

  useEffect(() => {
    if (!data?.browserApiKey) return undefined;
    let active = true;
    const box = boxRef.current;
    const refuse = () => { if (active) setError('Google Maps did not accept this server.'); };
    const moved = () => { movedRef.current = true; };
    window.addEventListener(GOOGLE_MAPS_AUTH_FAILURE_EVENT, refuse);
    box?.addEventListener('wheel', moved, { passive:true });
    box?.addEventListener('pointerdown', moved);
    loadGoogleMaps(data.browserApiKey).then(maps => {
      if (!active || !box) return;
      const map = new maps.Map(box, {
        center:{ lat:30, lng:0 },
        zoom:2,
        minZoom:2,
        maxZoom:16,
        styles:HEAT_MAP_STYLE,
        backgroundColor:'#DFE7EF',
        gestureHandling:'greedy',
        clickableIcons:false,
        mapTypeControl:false,
        streetViewControl:false,
        fullscreenControl:false,
        cameraControl:false,
        zoomControl:true,
      });
      mapRef.current = map;
      const layer = createHeatLayer(maps, map, () => { if (spotRef.current) showSpot(null); });
      layerRef.current = layer;
      map.addListener('mousemove', event => {
        const next = layer.groupAt(event.pixel);
        map.setOptions({ draggableCursor:next ? 'pointer' : null });
        if (next?.group !== spotRef.current?.group) showSpot(next);
      });
      map.addListener('mouseout', () => showSpot(null));
      // With a mouse the label is already there, so a click goes closer. A first tap shows the label.
      map.addListener('click', event => {
        const next = layer.groupAt(event.pixel);
        if (!next || next.group !== spotRef.current?.group) { showSpot(next); return; }
        const bounds = new maps.LatLngBounds();
        next.group.members.forEach(member => bounds.extend({ lat:Number(member.latitude), lng:Number(member.longitude) }));
        const zoom = map.getZoom();
        showSpot(null);
        map.fitBounds(bounds, 80);
        maps.event.addListenerOnce(map, 'idle', () => {
          if (map.getZoom() <= zoom) map.setZoom(zoom + 1);
          else if (map.getZoom() > 13) map.setZoom(Math.max(13, zoom));
        });
      });
      setReady(true);
    }).catch(() => { if (active) setError('The map could not be loaded.'); });
    return () => {
      active = false;
      window.removeEventListener(GOOGLE_MAPS_AUTH_FAILURE_EVENT, refuse);
      box?.removeEventListener('wheel', moved);
      box?.removeEventListener('pointerdown', moved);
      layerRef.current?.setMap(null);
      layerRef.current = null;
    };
  }, [data?.browserApiKey]);

  useEffect(() => {
    const maps = window.google?.maps;
    const map = mapRef.current;
    if (!ready || !maps || !map) return;
    const locations = (data?.locations || []).map(location => ({ ...location, count:Number(location.count || 0) })).filter(location => location.count > 0);
    showSpot(null);
    layerRef.current?.setLocations(locations);
    if (!locations.length || movedRef.current) return;
    const bounds = new maps.LatLngBounds();
    locations.forEach(location => bounds.extend({ lat:Number(location.latitude), lng:Number(location.longitude) }));
    map.fitBounds(bounds, 48);
    maps.event.addListenerOnce(map, 'idle', () => { if (map.getZoom() > 9 && !movedRef.current) map.setZoom(9); });
  }, [ready, data]);

  const found = (data?.locations || []).length;
  const pending = data?.pendingCount > 0 && !data.geocodingError;
  const failed = data?.failedCount || 0;
  const notes = [
    !ready ? 'Loading the map' : pending ? 'Finding the last addresses' : !found ? 'No addresses in this period.' : '',
    failed > 0 && `${ofPlural(failed, 'address', 'addresses')} could not be placed.`,
    data?.truncated && 'Only the busiest places are shown.',
  ].filter(Boolean).join(' ');
  const width = boxRef.current?.offsetWidth || 0;

  return (
    <OfPopup title="Where parcels went" onClose={onClose}>
      <div className="of-popup-head">
        <div className="of-row-text"><h2>Where parcels went</h2><p className="of-muted">{period}</p></div>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      {error ? <p className="of-bad of-heat-foot" role="alert">{error}</p> : (
        <>
          <div className="of-heat">
            <div className="of-heat-map" ref={boxRef}/>
            {spot && (
              <div className={`of-heat-tip${spot.y < 90 ? ' is-under' : ''}`} style={{ left:Math.max(120, Math.min(width - 120, spot.x)), top:spot.y }}>
                <OfFlag country={spot.group.country}/>
                <div>
                  <strong>{spot.group.label}</strong>
                  <span>{ofPlural(spot.group.count, 'order')}{spot.group.addresses > 1 && `, ${ofPlural(spot.group.addresses, 'address', 'addresses')}`}</span>
                </div>
              </div>
            )}
          </div>
          <div className="of-heat-foot">
            <span className="of-heat-key">Fewer orders<i/>More orders</span>
            {notes && <span className="of-muted" role="status">{notes}</span>}
          </div>
        </>
      )}
    </OfPopup>
  );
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
              <div className="of-section-head"><h2>{word} by country</h2><OfLink onClick={() => setMapOpen(true)}>Show on a map</OfLink></div>
              <ReportBars rows={countries} money={money}/>
            </section>
          </div>
        </>
      )}
      {mapOpen && (
        <ShippingMapPopup
          range={range}
          productId={productId}
          period={[REPORT_RANGES.find(([value]) => value === range)?.[1], products.find(product => String(product.id) === productId)?.name].filter(Boolean).join(', ')}
          onClose={() => setMapOpen(false)}
        />
      )}
    </OfPage>
  );
};
