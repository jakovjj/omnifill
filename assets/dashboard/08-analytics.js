// ─── ANALYTICS ──────────────────────────────────────────────────
const REPORT_RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time'], ['custom', 'Custom dates']];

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
const ShippingMapPopup = ({ query, period, onClose }) => {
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
  }, [query]);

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

const isoDate = d => d.toISOString().slice(0, 10);
const parseIsoDay = iso => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};
const addDays = (d, days) => {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

// Settings most sellers never need. Kept in this browser.
const REPORT_SETTINGS_KEY = 'omnifill_analytics_settings';
const REPORT_COMPARE = [['before', 'Period before'], ['year', 'A year earlier'], ['none', 'Nothing']];
const REPORT_GROUPS = [['auto', 'Automatic'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month']];
const REPORT_SETTINGS = { compare:'before', group:'auto', source:'', zero:true };
const readReportSettings = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(REPORT_SETTINGS_KEY) || '{}');
    const known = (options, value, normal) => (options.some(([id]) => id === value) ? value : normal);
    return {
      compare:known(REPORT_COMPARE, saved.compare, 'before'),
      group:known(REPORT_GROUPS, saved.group, 'auto'),
      source:PLATFORM_CFG[saved.source] ? saved.source : '',
      zero:saved.zero !== false,
    };
  } catch { return { ...REPORT_SETTINGS }; }
};

const reportDays = ({ from, to }) => Math.round((parseIsoDay(to) - parseIsoDay(from)) / 86400000) + 1;
const reportGroupFor = (period, group) => {
  if (group !== 'auto' || !period) return group === 'auto' ? 'day' : group;
  const days = reportDays(period);
  return days <= 31 ? 'day' : days <= 190 ? 'week' : 'month';
};

// One bar per day, week or month, empty ones included. Weeks count back from the last day, so the newest bar is a whole week.
const groupReportDays = (rows, period, group) => {
  if (!period) return [];
  const bars = [];
  const end = parseIsoDay(period.to);
  const start = parseIsoDay(period.from);
  if (group === 'month') {
    for (let first = start; first <= end;) {
      const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
      bars.push({ from:isoDate(first), to:isoDate(last > end ? end : last) });
      first = addDays(last, 1);
    }
  } else {
    const step = group === 'week' ? 7 : 1;
    for (let last = end; last >= start; last = addDays(last, -step)) {
      const first = addDays(last, 1 - step);
      bars.unshift({ from:isoDate(first < start ? start : first), to:isoDate(last) });
    }
  }
  const month = bar => parseIsoDay(bar.from).toLocaleDateString('en-GB', { timeZone:'UTC', month:'short', year:'numeric' });
  let at = 0;
  const sorted = [...rows].filter(row => row.date >= period.from && row.date <= period.to).sort((a, b) => a.date.localeCompare(b.date));
  return bars.map(bar => {
    const sum = { count:0, revenue:0 };
    for (; at < sorted.length && sorted[at].date <= bar.to; at += 1) { sum.count += sorted[at].count; sum.revenue += sorted[at].revenue; }
    return {
      ...bar, ...sum,
      label:group === 'month' ? month(bar) : ofDate(bar.from),
      title:bar.from === bar.to ? ofDate(bar.from) : `${ofDate(bar.from)} to ${ofDate(bar.to)}`,
    };
  });
};

const reportBeforeText = (period, compare) => {
  if (compare === 'year') return 'a year earlier';
  const days = reportDays(period);
  return days === 1 ? 'the day before' : `the ${days} days before`;
};

// How a number moved, such as "12% more than the 30 days before".
const ReportChange = ({ now, before, words, than }) => {
  if (!before) return <small>{now ? `None ${than === 'a year earlier' ? than : `in ${than}`}` : ''}</small>;
  const change = Math.round(((now - before) / before) * 100);
  if (!change) return <small>About the same as {than}</small>;
  return <small><b className={change > 0 ? 'of-ok' : 'of-bad'}>{Math.abs(change).toLocaleString('en-US')}% {change > 0 ? 'more' : words}</b> than {than}</small>;
};

const reportCsv = (data, bars, groupName) => {
  const currency = data.kpis.currency.toUpperCase();
  const cell = value => {
    const text = String(value ?? '');
    // Stops a spreadsheet from reading a name as a formula.
    const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const rows = [
    ['Group', 'Name', 'From', 'To', 'Orders', 'Units', `Revenue ${currency}`],
    ['Total', '', data.period?.from, data.period?.to, data.kpis.totalOrders, data.byProduct.reduce((sum, row) => sum + row.quantity, 0), data.kpis.totalRevenue.toFixed(2)],
    ...bars.map(bar => [groupName, bar.title, bar.from, bar.to, bar.count, '', bar.revenue.toFixed(2)]),
    ...data.byProduct.map(row => ['Product', row.name, '', '', row.orderCount, row.quantity, row.revenue.toFixed(2)]),
    ...data.bySource.map(row => ['Source', PLATFORM_CFG[row.source]?.label || row.source, '', '', row.count, '', row.revenue.toFixed(2)]),
    ...data.byCountry.map(row => ['Country', countryDisplayName(row.country), '', '', row.count, '', row.revenue.toFixed(2)]),
  ];
  return `\uFEFF${rows.map(row => row.map(cell).join(',')).join('\r\n')}`;
};

const REPORT_SHOPS = ['stripe', 'paypal', 'shopify', 'woocommerce', 'adobe_commerce'];
const AnalyticsStart = ({ onNavigate }) => (
  <>
    <section className="of-section is-start">
      <h2>Add your first orders</h2>
      <OfRow Icon={Plug} title="Connect a shop or payment account" detail="New orders come in by themselves">
        <span className="of-inline of-desk">{REPORT_SHOPS.map(source => <OfSourceLogo key={source} source={source}/>)}</span>
        <OfButton primary Icon={Plug} onClick={() => onNavigate?.('sources')}>Open Sources</OfButton>
      </OfRow>
      <OfRow Icon={SmartCsvIcon} title="Smart CSV upload" detail="Any order file works. Ops Agent reads the columns and shows you the orders before adding them">
        <OfButton Icon={SmartCsvIcon} onClick={() => { setOpenTarget('ops-agent', { upload:true }); onNavigate?.('ops-agent'); }}>Upload a file</OfButton>
      </OfRow>
    </section>
    <section className="of-section">
      <h2>What you will see here</h2>
      <div className="of-columns is-rows">
        <OfRow Icon={BarChart2} title="Orders and revenue" detail="Per day, week or month, compared with the period before"/>
        <OfRow Icon={Package} title="Units sold" detail="How many of each product"/>
        <OfRow Icon={MapPin} title="Countries" detail="Where your orders go, also on a map"/>
        <OfRow Icon={Truck} title="Waiting to be sent" detail="How many orders, and how old the oldest one is"/>
      </div>
    </section>
  </>
);

// Each product with its picture, the best seller first.
const ReportProducts = ({ rows }) => {
  const [all, setAll] = useState(false);
  const total = rows.reduce((sum, row) => sum + row.quantity, 0) || 1;
  return (
    <>
      {(all ? rows : rows.slice(0, 4)).map((row, index) => (
        <button key={row.id} type="button" className="of-sold" title="Show these orders" onClick={row.onClick}>
          <ProductThumb src={row.imageData} size={index ? 44 : 68}/>
          <span>
            <b>{row.name}</b>
            <small>{!index && rows.length > 1 ? 'Best seller, ' : ''}{ofPlural(row.quantity, 'unit')}</small>
            <span className="of-bar-line"><i style={{ width:`${Math.max(1, (row.quantity / total) * 100)}%` }}/></span>
          </span>
          <strong>{Math.round((row.quantity / total) * 100)}%</strong>
        </button>
      ))}
      {rows.length > 4 && <OfLink onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</OfLink>}
    </>
  );
};

// The countries on a map, darker for more. Pressing one opens its orders.
const REPORT_MAP_COLORS = ['#C9EBBB', '#A3DD8A', '#73D04B', '#54B02F', '#3A8A1B'];
const ReportCountryMap = ({ rows, format }) => {
  const map = useWorldMap();
  const [ref, width] = useBoxSize();
  const byCode = new Map(rows.map(row => [row.id, row]));
  const most = Math.max(...rows.map(row => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const height = width ? Math.round(Math.min(Math.max(width * .52, width > 370 ? 256 : 190), 330)) : 280;
  const color = code => { const row = byCode.get(code); return row ? REPORT_MAP_COLORS[Math.min(4, Math.floor((row.value / most) * 4.99))] : ''; };
  return (
    <div className="of-report-map" ref={ref}>
      <AreaMap
        map={map} view={map && width ? cropTo(map, rows.map(row => row.id), width, height) : null} height={height} fill={color}
        tip={code => byCode.has(code) && `${format(byCode.get(code).value)}, ${Math.round((byCode.get(code).value / total) * 100)}%`} onPick={code => byCode.get(code).onClick()}
      />
    </div>
  );
};

const REPORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ReportWeekdays = ({ values, format }) => {
  const most = Math.max(...values, 1);
  return (
    <div className="of-weekdays" role="img" aria-label={values.map((value, day) => `${REPORT_WEEKDAYS[day]} ${format(value)}`).join(', ')}>
      {values.map((value, day) => <div key={REPORT_WEEKDAYS[day]} title={format(value)} className={value === most ? 'is-most' : ''}><i style={{ height:`${Math.max(2, (value / most) * 100)}%` }}/><span>{REPORT_WEEKDAYS[day]}</span></div>)}
    </div>
  );
};

const AnalyticsScreen = ({ orders = [], products = [], ordersLoading = false, onNavigate }) => {
  const [range, setRange] = useState('30');
  const [dates, setDates] = useState({ from:'', to:'' });
  const [productId, setProductId] = useState('');
  const [metric, setMetric] = useState('orders');
  const [settings, setSettings] = useState(readReportSettings);
  const [advanced, setAdvanced] = useState(false);
  const [data, setData] = useState(null);
  const [earlier, setEarlier] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [mapOpen, setMapOpen] = useState(false);
  const advancedRef = useRef(null);

  const change = next => setSettings(current => {
    const saved = { ...current, ...next };
    try { localStorage.setItem(REPORT_SETTINGS_KEY, JSON.stringify(saved)); } catch {}
    return saved;
  });
  const today = isoDate(new Date());
  const datesOk = range !== 'custom' || (parseIsoDay(dates.from) && parseIsoDay(dates.to) && dates.from <= dates.to);
  const filters = new URLSearchParams({
    ...(range === 'custom' ? dates : { range }),
    ...(productId ? { product_ids:productId } : {}),
    ...(settings.source ? { source:settings.source } : {}),
    ...(settings.zero ? {} : { zero:'0' }),
  }).toString();
  const query = `${filters}${settings.compare === 'none' ? '' : `&compare=${settings.compare}`}`;

  useEffect(() => {
    if (!datesOk) return undefined;
    let active = true;
    setError('');
    api('GET', `/api/analytics?${query}`).then(({ ok, data:body }) => {
      if (!active) return;
      if (ok) setData({ ...body, filters });
      else setError('Analytics could not be loaded. Try again.');
    }).catch(() => { if (active) setError('Analytics could not be loaded. Try again.'); });
    return () => { active = false; };
  }, [query, datesOk, attempt]);

  const kpis = data?.kpis;
  const period = data?.period;
  const currency = kpis?.currency || 'usd';
  const group = reportGroupFor(period, settings.group);
  const bars = useMemo(() => groupReportDays(data?.ordersOverTime || [], period, group), [data, group]);
  const withValue = bar => ({ ...bar, value:metric === 'revenue' ? bar.revenue : bar.count });
  const chart = useMemo(() => bars.map(withValue).map(bar => (bar.to === today ? { ...bar, title:`${bar.title}, so far`, open:true } : bar)), [bars, metric]);

  // The days of the earlier period, for the gray line. The chart does not wait for them.
  const previous = data?.previous;
  const earlierQuery = previous?.totalOrders ? new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(data.filters)), from:previous.from, to:previous.to }).toString() : '';
  useEffect(() => {
    if (!earlierQuery) return undefined;
    let active = true;
    api('GET', `/api/analytics?${earlierQuery}`).then(({ ok, data:body }) => { if (active && ok) setEarlier({ query:earlierQuery, days:body.ordersOverTime, currency:body.kpis.currency }); }).catch(() => {});
    return () => { active = false; };
  }, [earlierQuery]);
  const before = useMemo(() => {
    if (!earlierQuery || earlier?.query !== earlierQuery || (metric === 'revenue' && earlier.currency !== currency)) return null;
    const rows = groupReportDays(earlier.days, previous, group).map(withValue);
    // Both end on their last day, so the newest points sit above each other.
    return bars.map((bar, index) => rows[index + rows.length - bars.length] || null);
  }, [earlier, earlierQuery, bars, metric]);
  const weekdays = useMemo(() => {
    const sums = REPORT_WEEKDAYS.map(() => 0);
    for (const row of data?.ordersOverTime || []) sums[(parseIsoDay(row.date).getUTCDay() + 6) % 7] += Number((metric === 'revenue' ? row.revenue : row.count) || 0);
    return sums;
  }, [data, metric]);

  const product = products.find(item => String(item.id) === productId);
  const showOrders = (picked = {}) => {
    const { product:pickedProduct = product, ...rest } = picked;
    setOpenTarget('orders', {
      source:settings.source || undefined,
      ...rest,
      only:{ ...(range === 'all' ? {} : period), ...(pickedProduct ? { productId:String(pickedProduct.id), product:pickedProduct.name } : {}), ...(settings.zero ? {} : { paid:true }) },
    });
    onNavigate?.('orders', 'filter=all');
  };
  const valueOf = row => Number((metric === 'revenue' ? row.revenue : row.count) || 0);
  const ranked = rows => rows.map(row => ({ ...row, value:valueOf(row) })).filter(row => row.value > 0).sort((a, b) => b.value - a.value);
  const units = (data?.byProduct || []).filter(row => row.quantity > 0).map(row => ({ ...row, onClick:() => showOrders({ product:row }) }));
  const sources = ranked(data?.bySource || []).map(row => ({
    ...row, id:row.source, name:PLATFORM_CFG[row.source]?.label || row.source, icon:<OfSourceLogo source={row.source}/>, onClick:() => showOrders({ source:row.source }),
  }));
  const countries = ranked(data?.byCountry || []).map(row => ({
    ...row, id:row.country, name:countryDisplayName(row.country), icon:countryFlagSrc(row.country) ? <OfFlag country={row.country}/> : <span/>, onClick:() => showOrders({ country:row.country }),
  }));
  const money = metric === 'revenue' ? currency : '';
  const format = value => (metric === 'revenue' ? reportMoney(value, currency) : ofPlural(value, 'order'));
  const word = metric === 'revenue' ? 'Revenue' : 'Orders';
  const otherCurrencies = (data?.revenueByCurrency || []).filter(row => row.currency !== currency);

  const waiting = useMemo(() => orders.filter(order => !order.deleted && orderStateOf(order) === 'ready').map(order => String(order.date || '').slice(0, 10)).filter(Boolean).sort(), [orders]);
  const age = waiting.length ? Math.max(0, reportDays({ from:waiting[0], to:today }) - 1) : 0;
  const ageText = age === 0 ? 'today' : age === 1 ? 'yesterday' : `${age} days ago`;
  const usedSources = [...new Set([...orders.map(order => order.source).filter(Boolean), settings.source].filter(Boolean))];
  const isStandard = Object.keys(REPORT_SETTINGS).every(key => settings[key] === REPORT_SETTINGS[key]);
  const compared = (now, before, words) => (previous
    ? <ReportChange now={now} before={before} words={words} than={reportBeforeText(period, settings.compare)}/>
    : null);

  const pickRange = value => {
    if (value === 'custom') setDates({ from:period?.from || isoDate(addDays(new Date(), -29)), to:period?.to || today });
    setRange(value);
  };
  const openAdvanced = () => {
    setAdvanced(true);
    requestAnimationFrame(() => advancedRef.current?.scrollIntoView({ block:'center', behavior:'smooth' }));
  };
  const download = () => {
    saveTextFile(reportCsv(data, bars, group[0].toUpperCase() + group.slice(1)), `omnifill-analytics-${period.from}-to-${period.to}.csv`);
  };

  if (data && !data.hasOrders) return <OfPage><OfHead title="Analytics" Icon={BarChart2}/><AnalyticsStart onNavigate={onNavigate}/></OfPage>;

  const latest = kpis && !kpis.totalOrders ? orders.filter(order => !order.deleted && orderStateOf(order) !== 'ignored').sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5) : [];
  const filtered = productId || settings.source || !settings.zero;

  return (
    <OfPage>
      <OfHead title="Analytics" Icon={BarChart2} sub={!isStandard && <OfLink onClick={openAdvanced}>Advanced settings on</OfLink>}>
        {kpis?.totalOrders > 0 && <OfLink className="of-link is-last" onClick={download}>Download</OfLink>}
        <select className="of-field" aria-label="Period" value={range} onChange={event => pickRange(event.target.value)}>
          {REPORT_RANGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {products.length > 1 && (
          <select className="of-field" aria-label="Product" value={productId} onChange={event => setProductId(event.target.value)}>
            <option value="">All products</option>
            {[...products].sort((a, b) => a.name.localeCompare(b.name)).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        )}
      </OfHead>
      {range === 'custom' && (
        <div className="of-inline of-dates">
          <label>From<input className="of-field" type="date" max={dates.to || today} value={dates.from} onChange={event => setDates({ ...dates, from:event.target.value })}/></label>
          <label>to<input className="of-field" type="date" min={dates.from} max={today} value={dates.to} onChange={event => setDates({ ...dates, to:event.target.value })}/></label>
          {!datesOk && <span className="of-bad" role="alert">{dates.from && dates.to ? 'The first date must be before the last one.' : 'Pick both dates.'}</span>}
        </div>
      )}
      {error && <p className="of-bad of-inline" role="alert">{error}<OfLink onClick={() => setAttempt(attempt + 1)}>Try again</OfLink></p>}
      {!data && !error && <p className="of-muted">Loading</p>}
      {kpis && (
        <div className="of-stats is-report">
          <button type="button" className="of-kpi" aria-pressed={metric === 'orders'} title="Show orders below" onClick={() => setMetric('orders')}><span>Orders</span><strong><OfCount id="orders" value={kpis.totalOrders}/></strong>{compared(kpis.totalOrders, previous?.totalOrders, 'fewer')}</button>
          <button type="button" className="of-kpi" aria-pressed={metric === 'revenue'} title="Show revenue below" onClick={() => setMetric('revenue')}>
            <span>Revenue</span>
            <strong><OfCount id="revenue" value={reportMoney(kpis.totalRevenue, currency)}/></strong>
            {compared(kpis.totalRevenue, previous?.totalRevenue, 'less')}
            {kpis.refunds > 0 && <small>{reportMoney(kpis.refunds, currency)} refunded, already taken off</small>}
            {otherCurrencies.length > 0 && <small>Received in {[...(data.revenueByCurrency || [])].map(row => row.currency.toUpperCase()).join(', ')}</small>}
          </button>
          <div><span>Average order</span><strong><OfCount id="average" value={reportMoney(kpis.avgOrderValue, currency)}/></strong>{kpis.avgOrderValue > 0 && compared(kpis.avgOrderValue, previous?.avgOrderValue, 'less')}</div>
          <button type="button" onClick={() => onNavigate?.('orders', 'filter=ready')}>
            <span>Waiting to be sent</span>
            <strong>{ordersLoading && !orders.length ? '…' : <OfCount id="waiting" value={waiting.length}/>}</strong>
            <small>{!waiting.length ? 'Right now' : waiting.length === 1 ? `Ordered ${ageText}` : `Oldest ordered ${ageText}`}</small>
          </button>
        </div>
      )}
      {kpis && !kpis.totalOrders && (
        <>
          <section className="of-section">
            <h2>No orders {filtered ? 'match' : 'in this period'}</h2>
            <OfRow Icon={Clock3} title={filtered ? 'Your filters leave nothing to show' : `Nothing was ordered ${ofPeriod(period || dates)}`} detail={latest.length ? `Your last order came in on ${ofDate(latest[0].date)}` : ''}>
              {filtered
                ? <OfButton onClick={() => { setProductId(''); change({ source:'', zero:true }); }}>Clear filters</OfButton>
                : range !== 'all' && <OfButton onClick={() => setRange('all')}>Show all time</OfButton>}
            </OfRow>
          </section>
          {latest.length > 0 && (
            <section className="of-section">
              <h2>Latest orders</h2>
              <OfOrderTable orders={latest} onOpen={order => onNavigate?.('orders', `order=${order.id}`)}/>
            </section>
          )}
        </>
      )}
      {kpis?.totalOrders > 0 && (
        <>
          <div className="of-report">
            <section className="of-section">
              <div className="of-section-head">
                <h2>{word} per {group}</h2>
                {before && chart.length > 2 && <p className="of-lines-key"><span>{ofPeriod(period).replace('from ', '')}</span><span className="is-before">{ofPeriod(previous).replace('from ', '')}</span></p>}
              </div>
              <ReportChart rows={chart} before={before} metric={metric} currency={currency} label={`${word} per ${group}`}/>
            </section>
            {units.length > 0 && <section className="of-section"><h2>Products sold</h2><ReportProducts rows={units}/></section>}
          </div>
          <div className="of-report">
            {countries.length > 0 && (
              <section className="of-section">
                <div className="of-section-head"><h2>{word} by country</h2><OfLink onClick={() => setMapOpen(true)}>See each address on a map</OfLink></div>
                <div className="of-report-countries">
                  <ReportCountryMap rows={countries} format={format}/>
                  <div><ReportBars rows={countries} money={money}/></div>
                </div>
              </section>
            )}
            <div>
              <section className="of-section"><h2>{word} by source</h2><ReportBars rows={sources} money={money}/></section>
              {period && reportDays(period) >= 14 && kpis.totalOrders >= 10 && <section className="of-section"><h2>{word} by weekday</h2><ReportWeekdays values={weekdays} format={format}/></section>}
            </div>
          </div>
        </>
      )}
      {data && (
        <section className="of-section of-advanced" ref={advancedRef}>
          <div className="of-section-head">
            <div><h2>Advanced settings</h2>{!advanced && <p className="of-muted">Comparison, chart, source and orders at 0</p>}</div>
            {!isStandard && <OfLink onClick={() => change(REPORT_SETTINGS)}>Reset</OfLink>}
            <OfButton Icon={Settings} aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>{advanced ? 'Close' : 'Open'}</OfButton>
          </div>
          {advanced && (
            <div className="of-columns is-rows">
              <OfRow title="Compare with" detail={range === 'all' ? 'Not used while All time is chosen' : 'The change under each number'}>
                <select className="of-field" aria-label="Compare with" value={settings.compare} onChange={event => change({ compare:event.target.value })}>
                  {REPORT_COMPARE.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </OfRow>
              <OfRow title="Group chart by" detail="Automatic fits the period">
                <select className="of-field" aria-label="Group chart by" value={settings.group} onChange={event => change({ group:event.target.value })}>
                  {REPORT_GROUPS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </OfRow>
              <OfRow title="Source" detail="Only orders from one source">
                <select className="of-field" aria-label="Source" value={settings.source} onChange={event => change({ source:event.target.value })}>
                  <option value="">All sources</option>
                  {usedSources.map(source => <option key={source} value={source}>{PLATFORM_CFG[source]?.label || source}</option>)}
                </select>
              </OfRow>
              <button type="button" className="of-row of-toggle-row" role="switch" aria-checked={settings.zero} onClick={() => change({ zero:!settings.zero })}>
                <span className="of-row-text"><span className="of-strong">Orders at {reportMoney(0, currency).replace('.00', '')}</span><p>{settings.zero ? 'Counted as orders, but never in the average' : 'Left out everywhere on this page'}</p></span>
                <i className="of-toggle" aria-hidden="true"/>
              </button>
            </div>
          )}
        </section>
      )}
      {mapOpen && (
        <ShippingMapPopup
          query={data.filters}
          period={[range === 'custom' ? `${ofDate(period.from)} to ${ofDate(period.to)}` : REPORT_RANGES.find(([value]) => value === range)?.[1], product?.name, PLATFORM_CFG[settings.source]?.label].filter(Boolean).join(', ')}
          onClose={() => setMapOpen(false)}
        />
      )}
    </OfPage>
  );
};
