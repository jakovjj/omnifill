// The parts of a warehouse's export rules page (/warehouses?rules=<id>). ExportScreen owns the form.

// Which part of the drawing each button shows: x, y, width and height in assets/world-map.json.
const RULES_MAP_VIEWS = [
  ['World', [14, 6, 980, 420]],
  ['Europe', [388, 24, 226, 134]],
  ['North America', [90, 24, 260, 200]],
  ['South America', [200, 214, 200, 238]],
  ['Africa', [396, 132, 220, 254]],
  ['Asia', [540, 60, 320, 236]],
  ['Oceania', [760, 246, 240, 190]],
];
let worldMapRequest = null;
const loadWorldMap = () => {
  worldMapRequest ||= fetch('/assets/world-map.json?v=1').then(response => (response.ok ? response.json() : Promise.reject(new Error('No map')))).catch(() => { worldMapRequest = null; return null; });
  return worldMapRequest;
};
const rulesFlag = code => <img className="of-flag" src={`/assets/circle-flags/flags/${code.toLowerCase()}.svg`} alt=""/>;
const rulesCountryName = code => ALL_COUNTRIES.find(country => country.code === code)?.name || code;

// Slides to the next part of the map instead of jumping.
const useSlidingView = target => {
  const [view, setView] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { from.current = target; setView(target); return undefined; }
    let frame;
    const began = performance.now();
    const step = now => {
      const part = Math.min(1, (now - began) / 320);
      const eased = 1 - (1 - part) ** 3;
      from.current = part === 1 ? target : start.map((value, i) => value + (target[i] - value) * eased);
      setView(from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return view;
};

// Green goes to this warehouse, blue to another one that chose it.
const RulesMap = ({ name, chosen, taken, restName, counts, onToggle, startAt = 'World' }) => {
  const [map, setMap] = useState(null);
  const [region, setRegion] = useState(() => Math.max(0, RULES_MAP_VIEWS.findIndex(([label]) => label === startAt)));
  const [hover, setHover] = useState(null);
  const boxRef = useRef(null);
  const view = useSlidingView(RULES_MAP_VIEWS[region][1]);
  useEffect(() => { let here = true; loadWorldMap().then(data => { if (here) setMap(data || false); }); return () => { here = false; }; }, []);
  if (map === false) return null;
  const tone = code => (chosen.has(code) ? ' is-ours' : taken.has(code) ? ' is-theirs' : '');
  const over = event => {
    const code = event.target.dataset?.code;
    if (!code || event.pointerType === 'touch') { setHover(null); return; }
    const box = boxRef.current.getBoundingClientRect();
    setHover({ code, x:Math.min(Math.max(event.clientX - box.left, 90), box.width - 90), y:event.clientY - box.top });
  };
  const goesTo = code => (chosen.has(code) ? name : taken.get(code) || restName || 'No warehouse');
  return (
    <div className={`of-world${onToggle ? '' : ' is-fixed'}`} ref={boxRef}>
      <svg
        viewBox={view.join(' ')} aria-hidden="true"
        onPointerMove={over} onPointerLeave={() => setHover(null)}
        onClick={event => { const code = event.target.dataset?.code; if (code) onToggle?.(code); }}
      >
        {map && <path className="is-land" d={map.other}/>}
        {map && Object.entries(map.countries).map(([code, shape]) => <path key={code} data-code={code} className={`is-country${tone(code)}`} d={shape}/>)}
        {map && Object.entries(map.dots).map(([code, [x, y]]) => <circle key={code} data-code={code} className={`is-country${tone(code)}`} cx={x} cy={y} r={view[2] * .0042}/>)}
      </svg>
      {hover && (
        <div className="of-world-tip" style={{ left:hover.x, top:hover.y }}>
          <span>{rulesFlag(hover.code)}<b>{rulesCountryName(hover.code)}</b></span>
          <small>{goesTo(hover.code)}{counts[hover.code] ? `, ${ofPlural(counts[hover.code], 'order')} so far` : ''}</small>
        </div>
      )}
      <div className="of-world-foot">
        <div className="of-world-views" role="group" aria-label="Part of the map">
          {RULES_MAP_VIEWS.map(([label], index) => <button key={label} type="button" aria-pressed={region === index} onClick={() => setRegion(index)}>{label}</button>)}
        </div>
        <div className="of-world-key">
          <span className="is-ours">{name}</span>
          {[...new Set(taken.values())].slice(0, 3).map(other => <span key={other} className="is-theirs">{other}</span>)}
          {onToggle && chosen.size < ALL_COUNTRY_CODES.length && <span>{restName ? `${restName} gets the rest` : 'No warehouse yet'}</span>}
        </div>
      </div>
    </div>
  );
};

const RulesCountrySearch = ({ isChosen, onToggle }) => {
  const [text, setText] = useState('');
  const query = text.trim().toLowerCase();
  const found = query ? ALL_COUNTRIES.filter(({ code, name }) => name.toLowerCase().includes(query) || code.toLowerCase() === query)
    .sort((a, b) => Number(b.code.toLowerCase() === query) - Number(a.code.toLowerCase() === query) || a.name.toLowerCase().indexOf(query) - b.name.toLowerCase().indexOf(query)).slice(0, 7) : [];
  const pick = code => { onToggle(code); setText(''); };
  return (
    <div className="of-find">
      <Search size={16} strokeWidth={1.9}/>
      <input
        className="of-field" type="text" value={text} placeholder="Find a country" aria-label="Find a country"
        onChange={event => setText(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter' && found[0]) { event.preventDefault(); pick(found[0].code); } if (event.key === 'Escape') setText(''); }}
      />
      {query && (
        <div className="of-find-list">
          {found.map(({ code, name }) => <button key={code} type="button" onClick={() => pick(code)}>{rulesFlag(code)}<span>{name}</span>{isChosen(code) && <small>Remove</small>}</button>)}
          {!found.length && <p className="of-muted">No country with that name.</p>}
        </div>
      )}
    </div>
  );
};

// The chosen countries as flags. A long list says what is missing instead.
const RulesChosenCountries = ({ codes, onToggle }) => {
  const [all, setAll] = useState(false);
  if (!codes.length) return <p className="of-muted">No countries yet. Click them on the map, or use the buttons above it.</p>;
  if (codes.length === ALL_COUNTRY_CODES.length) return <p>Every country. Click one on the map to leave it out.</p>;
  const mostly = codes.length > ALL_COUNTRY_CODES.length / 2;
  const list = (mostly ? ALL_COUNTRY_CODES.filter(code => !codes.includes(code)) : codes).slice().sort((a, b) => rulesCountryName(a).localeCompare(rulesCountryName(b)));
  const shown = all || list.length <= 14 ? list : list.slice(0, 12);
  return (
    <div className="of-picked">
      {mostly && <span>Every country except</span>}
      {shown.map(code => (
        <button key={code} type="button" title={mostly ? `Add ${rulesCountryName(code)} again` : `Remove ${rulesCountryName(code)}`} onClick={() => onToggle(code)}>{rulesFlag(code)}{rulesCountryName(code)}<X size={13} strokeWidth={2.2}/></button>
      ))}
      {list.length > 14 && <OfLink onClick={() => setAll(open => !open)}>{all ? 'Show fewer' : `and ${list.length - shown.length} more`}</OfLink>}
    </div>
  );
};

const RulesSwitch = ({ label, value, options, onChange }) => (
  <div className="of-switch" role="radiogroup" aria-label={label}>
    {options.map(([id, text]) => <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => value !== id && onChange(id)}>{text}</button>)}
  </div>
);

// ─── Filters ───
// Same checks as server/rule-filters.js, for the count shown before saving.
const rulesPlainCode = value => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const rulesPostalFits = (postalCode, patterns) => {
  const code = rulesPlainCode(postalCode);
  return !!code && patterns.some(pattern => {
    const range = String(pattern).trim().match(/^(\d+)\s*-\s*(\d+)$/);
    if (!range || range[1].length !== range[2].length || range[1] > range[2]) return !!rulesPlainCode(pattern) && code.startsWith(rulesPlainCode(pattern));
    const start = code.slice(0, range[1].length);
    return start.length === range[1].length && start >= range[1] && start <= range[2];
  });
};
const rulesProductWeight = product => product?.gross_weight_kg ?? product?.net_weight_kg ?? null;
const rulesFiltersFit = (order, items, c, products) => {
  const between = (value, min, max) => (!(Number(min) > 0) && !(Number(max) > 0))
    || (Number.isFinite(value) && !(Number(min) > 0 && value < Number(min)) && !(Number(max) > 0 && value > Number(max)));
  if (c.notProductIds.length && items.every(item => c.notProductIds.map(Number).includes(Number(item.product_id)))) return false;
  if (c.notSources.includes(order.source)) return false;
  if (c.postalCodes.length && !rulesPostalFits(order.postal_code, c.postalCodes)) return false;
  if (c.notPostalCodes.length && rulesPostalFits(order.postal_code, c.notPostalCodes)) return false;
  if (!between(items.reduce((sum, item) => sum + item.quantity, 0), c.minQuantity, c.maxQuantity)) return false;
  if ((Number(c.minValue) > 0 || Number(c.maxValue) > 0)
    && (String(order.currency || '').toUpperCase() !== c.valueCurrency || !between(Number.parseFloat(order.amount), c.minValue, c.maxValue))) return false;
  const weights = items.map(item => { const weight = rulesProductWeight(products.find(product => Number(product.id) === Number(item.product_id))); return weight === null ? NaN : Number(weight) * item.quantity; });
  return between(weights.reduce((sum, weight) => sum + weight, 0), c.minWeight, c.maxWeight);
};

// What the seller can filter by. keys are the fields of the rule that a filter sets.
const RULES_FILTERS = [
  { id:'states', group:'Destination', label:'US state', Icon:LucideIcons.Map, keys:{ states:[] } },
  { id:'postal', group:'Destination', label:'Postal code', Icon:LucideIcons.Hash, keys:{ postalCodes:[], notPostalCodes:[] } },
  { id:'products', group:'Order', label:'Product', Icon:LucideIcons.Package, keys:{ productIds:[], notProductIds:[] } },
  { id:'sources', group:'Order', label:'Shop', Icon:LucideIcons.Store, keys:{ sources:[], notSources:[] } },
  { id:'value', group:'Order', label:'Order value', Icon:LucideIcons.Banknote, keys:{ minValue:'', maxValue:'', valueCurrency:'' } },
  { id:'quantity', group:'Order', label:'Number of items', Icon:LucideIcons.Stack, keys:{ minQuantity:'', maxQuantity:'' } },
  { id:'weight', group:'Order', label:'Weight', Icon:LucideIcons.Weight, keys:{ minWeight:'', maxWeight:'' } },
];
const RULES_NO_FILTERS = Object.assign({ countries:[] }, ...RULES_FILTERS.map(filter => filter.keys));
const rulesFilterOn = (filter, criteria) => Object.entries(filter.keys).some(([key, empty]) => key !== 'valueCurrency' && (Array.isArray(empty) ? criteria[key]?.length > 0 : Number(criteria[key]) > 0));
const rulesRange = (min, max, unit) => {
  const [from, to] = [Number(min) > 0, Number(max) > 0];
  return from && to ? `${min} to ${max}${unit}` : from ? `${min}${unit} or more` : to ? `Up to ${max}${unit}` : '';
};
const rulesNames = names => (names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(', '));

const RulesFilter = ({ Icon, label, summary, open, onOpen, onRemove, children }) => (
  <div className={`of-filter${open ? ' is-open' : ''}`}>
    <div className="of-filter-head">
      <button type="button" className="of-filter-open" aria-expanded={open} onClick={onOpen}>
        <Icon size={20} strokeWidth={1.8}/>
        <span className="of-strong">{label}</span>
        <span className={`of-filter-value${summary ? '' : ' is-empty'}`}>{summary || 'Not set'}</span>
        <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
      </button>
      {onRemove && <button type="button" className="of-icon" title="Remove filter" aria-label={`Remove the ${label} filter`} onClick={onRemove}><X size={16} strokeWidth={2}/></button>}
    </div>
    {open && <div className="of-filter-body">{children}</div>}
  </div>
);

const RulesAddFilter = ({ filters, onAdd }) => {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    boxRef.current?.querySelector('.of-filter-menu button')?.focus();
    const outside = event => { if (!boxRef.current?.contains(event.target)) setOpen(false); };
    const key = event => {
      if (event.key === 'Escape') { setOpen(false); boxRef.current?.querySelector('button')?.focus(); return; }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      const buttons = [...boxRef.current.querySelectorAll('.of-filter-menu button')];
      buttons[(buttons.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', key); };
  }, [open]);
  if (!filters.length) return null;
  return (
    <div className="of-filter-add" ref={boxRef}>
      <OfButton Icon={Plus} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>Add filter</OfButton>
      {open && (
        <div className="of-filter-menu" role="menu">
          {[...new Set(filters.map(filter => filter.group))].map(group => (
            <div key={group} role="group" aria-label={group}>
              <p>{group}</p>
              {filters.filter(filter => filter.group === group).map(({ id, label, Icon }) => <button key={id} type="button" role="menuitem" onClick={() => { setOpen(false); onAdd(id); }}><Icon size={18} strokeWidth={1.8}/>{label}</button>)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// "Is" and "Is not" keep the same picks in two fields of the rule.
const RulesIsNot = ({ label, not, onChange }) => <RulesSwitch label={label} value={not ? 'not' : 'is'} options={[['is', 'Is'], ['not', 'Is not']]} onChange={value => onChange(value === 'not')}/>;

const RulesPicks = ({ items, chosen, onToggle, searchLabel }) => {
  const [text, setText] = useState('');
  const query = text.trim().toLowerCase();
  const shown = items.filter(item => !query || `${item.title} ${item.detail || ''}`.toLowerCase().includes(query));
  return (
    <>
      {items.length > 8 && <div className="of-find"><Search size={16} strokeWidth={1.9}/><input className="of-field" type="text" value={text} placeholder={searchLabel} aria-label={searchLabel} onChange={event => setText(event.target.value)}/></div>}
      <div className="of-picks">
        {shown.map(({ id, picture, title, detail }) => (
          <label key={id}>
            <input type="checkbox" checked={chosen.includes(id)} onChange={() => onToggle(id)}/>
            {picture}
            <span><b>{title}</b>{detail && <small>{detail}</small>}</span>
          </label>
        ))}
        {!shown.length && <p className="of-muted">Nothing with that name.</p>}
      </div>
    </>
  );
};

const RulesPostalCodes = ({ value, onChange }) => {
  const read = text => text.split(/[,;\n]+/).map(part => part.trim()).filter(Boolean);
  const [text, setText] = useState(value.join(', '));
  useEffect(() => { setText(current => (read(current).join() === value.join() ? current : value.join(', '))); }, [value.join()]);
  return (
    <OfField label="Starts with">
      <input className="of-field" type="text" value={text} placeholder="90, 100-149, SW1" autoComplete="off" onChange={event => { setText(event.target.value); onChange(read(event.target.value)); }}/>
    </OfField>
  );
};

const RulesBetween = ({ name, unit, step = 1, min, max, onChange, children }) => (
  <div className="of-inline of-between">
    <OfField label={`At least${unit ? `, ${unit}` : ''}`}><input className="of-field" type="number" min="0" step={step} value={min} placeholder="Any" aria-label={`Lowest ${name}`} onChange={event => onChange({ min:event.target.value, max })}/></OfField>
    <OfField label={`At most${unit ? `, ${unit}` : ''}`}><input className="of-field" type="number" min="0" step={step} value={max} placeholder="Any" aria-label={`Highest ${name}`} onChange={event => onChange({ min, max:event.target.value })}/></OfField>
    {children}
  </div>
);

const RulesToggle = ({ title, detail, checked, onChange }) => (
  <button type="button" className="of-row of-toggle-row" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
    <span className="of-row-text"><span className="of-strong">{title}</span><p>{detail}</p></span>
    <i className="of-toggle" aria-hidden="true"/>
  </button>
);
