// The format of a file, one editor for both dashboards: Import format of a warehouse and File format of a
// seller. Change it here and it changes on both sides. The server half is server/file-format.js, the look
// is in assets/ui.css under "The columns of a file".
const OF_EXAMPLE = {
  id:'1048', source:'shopify', source_id:'5821', date:'2026-01-15', first_name:'Clara', last_name:'Weiss', email:'clara@example.com', phone:'+49 30 5550123',
  address_line1:'Kurfürstendamm 21', address_line2:'3rd floor', city:'Berlin', state:'BE', postal_code:'10719', country:'DE', product_sku:'CORE-BOX', product_name:'Core Box', item_quantity:1,
};
const OF_EXTRA_EXAMPLES = { street_name:'Kurfürstendamm', house_number:'21', postal_code_5:'10719', country_iso3:'DEU', country_name:'Germany' };
// The styles the server writes: DATE_FORMATS in server/file-format.js.
const OF_EXAMPLE_DATE = { YYYY:'2026', YY:'26', MM:'01', DD:'15', M:'1', D:'15' };
const ofFieldExample = ({ field, value, format }) => {
  if (field === 'fixed') return value;
  if (field === 'order_date' && format) return format.replace(/YYYY|YY|MM|DD|M|D/g, part => OF_EXAMPLE_DATE[part]);
  return OF_EXTRA_EXAMPLES[field] || EXPORT_FIELD_DEFS.find(item => item.key === field)?.value(OF_EXAMPLE) || '';
};
// What a column can hold, in the groups of the list. The symbol says which kind of data it is.
const [OF_FIELD_KINDS, ofFieldIcon] = (() => {
  const { Hash, Phone, Type, Stack, Calendar, Mail, Minus, Truck, Building2, User, DollarSign, Check, Package, Barcode, Plug, MapPin, Flag } = LucideIcons;
  const kinds = [
    ['Order', { order_id:Hash, source_id:Hash, source:Plug, order_date:Calendar, shipping_method:Truck, amount:DollarSign, currency:DollarSign, status:Check }],
    ['Customer', { full_name:User, first_name:User, last_name:User, company:Building2, email:Mail, phone:Phone }],
    ['Address', { address_line1:MapPin, address_line2:MapPin, street_name:MapPin, house_number:MapPin, unit:MapPin, care_of:MapPin, city:MapPin, state:MapPin, postal_code:MapPin, postal_code_5:MapPin, country:Flag, country_iso3:Flag, country_name:Flag }],
    ['Products', { product_name:Package, sku:Barcode, quantity:Stack }],
  ];
  return [kinds, key => (key === 'fixed' ? Type : kinds.map(([, icons]) => icons[key]).find(Boolean) || Minus)];
})();

const OF_SEPARATORS = [['comma', 'Comma ,'], ['semicolon', 'Semicolon ;'], ['tab', 'Tab'], ['pipe', 'Pipe |']];
// The styles the server writes: DATE_FORMATS in server/file-format.js.
const OF_DATE_FORMATS = ['YYYY-MM-DD', 'YYYY/MM/DD', 'YYYYMMDD', 'DD.MM.YYYY', 'D.M.YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD-MM-YYYY', 'DD.MM.YY', 'DD/MM/YY', 'MM/DD/YY'];
const ofMoved = (list, from, to) => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; };
const ofUnnamedColumn = columns => columns.findIndex(column => !column.header.trim());
const ofUnnamedMessage = columns => `Column ${ofUnnamedColumn(columns) + 1} needs a name. Type one or remove the column.`;

// Dragging a row by its handle, with a mouse, a pen or a finger. The rows only slide while it moves, the
// new order counts once it is let go. Arrow keys on the handle do the same.
const useOfRowDrag = (listRef, count, onMove) => {
  const [drag, setDrag] = useState(null);
  const live = useRef(null);
  const [said, setSaid] = useState('');
  const rows = () => [...listRef.current.querySelectorAll('[data-row]')];
  const move = (from, to) => { onMove(from, to); setSaid(`Column moved to place ${to + 1} of ${count}.`); };
  const stop = keep => {
    const now = live.current;
    if (!now) return;
    live.current = null;
    cancelAnimationFrame(now.frame);
    window.removeEventListener('keydown', now.onKey, true);
    setDrag(null);
    if (keep && now.to !== now.from) move(now.from, now.to);
  };
  useEffect(() => () => { if (live.current) { cancelAnimationFrame(live.current.frame); window.removeEventListener('keydown', live.current.onKey, true); live.current = null; } }, []);
  const handle = index => ({
    onPointerDown:event => {
      if (event.button || live.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      let box = listRef.current.parentElement;
      while (box && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
      box = box || document.scrollingElement;
      const page = box === document.scrollingElement;
      const now = {
        from:index, to:index, pointer:event.pointerId, y:event.clientY, start:event.clientY, scroll:box.scrollTop, frame:0,
        places:rows().map(row => { const { top, height } = row.getBoundingClientRect(); return { top, height }; }),
        onKey:key => { if (key.key === 'Escape') { key.preventDefault(); key.stopPropagation(); stop(false); } },
      };
      live.current = now;
      window.addEventListener('keydown', now.onKey, true);
      // Follows the pointer, and scrolls when it is held near the top or the bottom.
      const step = () => {
        const { top, bottom } = page ? { top:0, bottom:window.innerHeight } : box.getBoundingClientRect();
        const near = now.y < top + 56 ? now.y - top - 56 : now.y > bottom - 56 ? now.y - bottom + 56 : 0;
        if (near && now.y !== now.start) box.scrollTop += Math.max(-12, Math.min(12, near / 4));
        const own = now.places[now.from];
        const last = now.places[now.places.length - 1];
        const by = Math.max(now.places[0].top - own.top, Math.min(last.top + last.height - own.top - own.height, now.y - now.start + box.scrollTop - now.scroll));
        const above = own.top + by;
        // A row with a second line is taller, but it is held by its first one.
        const below = above + Math.min(...now.places.map(place => place.height));
        now.to = now.places.reduce((to, place, at) => {
          const middle = place.top + place.height / 2;
          return at < now.from && above < middle ? Math.min(to, at) : at > now.from && below > middle ? Math.max(to, at) : to;
        }, now.from);
        setDrag(current => (current && current.by === by && current.to === now.to ? current : { from:now.from, to:now.to, by, height:own.height }));
        now.frame = requestAnimationFrame(step);
      };
      step();
    },
    onPointerMove:event => { if (live.current?.pointer === event.pointerId) live.current.y = event.clientY; },
    onPointerUp:event => { if (live.current?.pointer === event.pointerId) stop(true); },
    onPointerCancel:() => stop(false),
    onKeyDown:event => {
      const to = index + ({ ArrowUp:-1, ArrowDown:1 }[event.key] || 0);
      if (to === index || live.current) return;
      event.preventDefault();
      if (to < 0 || to >= count) return;
      move(index, to);
      requestAnimationFrame(() => rows()[to]?.querySelector('.of-drag')?.focus());
    },
  });
  const styleOf = index => {
    if (!drag) return undefined;
    if (index === drag.from) return { transform:`translateY(${drag.by}px)` };
    const by = index > drag.from && index <= drag.to ? -drag.height : index < drag.from && index >= drag.to ? drag.height : 0;
    return { transform:`translateY(${by}px)` };
  };
  return { drag, handle, styleOf, said };
};

// values: what a sample file has in each column.
const OfColumns = ({ rows, fields, values, canEdit = true, onRow, onMove, onRemove }) => {
  const listRef = useRef(null);
  const { drag, handle, styleOf, said } = useOfRowDrag(listRef, rows.length, onMove);
  const known = new Set(OF_FIELD_KINDS.flatMap(([, icons]) => Object.keys(icons)));
  const option = field => <option key={field.key} value={field.key}>{field.label}</option>;
  const shape = `${values ? ' has-sample' : ''}${canEdit ? '' : ' is-fixed'}`;
  return (
    <div className={`of-filecols${drag ? ' is-dragging' : ''}`} ref={listRef}>
      <div className={`of-filecol is-head${shape}`} aria-hidden="true">{canEdit && <span/>}<span className="of-pair"><span>Column in the file</span><span>What goes in it</span></span>{values && <span>In your file</span>}<span>From Omnifill</span>{canEdit && <span/>}</div>
      {rows.map((row, index) => {
        const Kind = ofFieldIcon(row.field);
        return (
          <div key={index} data-row className={`of-filecol${shape}${drag?.from === index ? ' is-held' : ''}`} style={styleOf(index)} role="group" aria-label={`Column ${index + 1}, ${row.header || 'no name'}`}>
            {canEdit && <button type="button" className="of-drag" title="Drag to move" aria-label={`Move ${row.header || `column ${index + 1}`}. Drag it, or use the up and down arrow keys.`} {...handle(index)}><GripVertical size={18}/></button>}
            <div className={`of-pair${row.header.trim() ? '' : ' is-wrong'}`}>
              <input className="is-column-name" disabled={!canEdit} value={row.header} maxLength={120} placeholder="Column name" aria-label={`Column ${index + 1} name`} aria-invalid={!row.header.trim()} onChange={event => onRow(index, { header:event.target.value })}/>
              <span className="of-kind" aria-hidden="true"><Kind size={16}/></span>
              <select disabled={!canEdit} value={row.field} aria-label={`Column ${index + 1} content`} onChange={event => onRow(index, { field:event.target.value, value:undefined, format:undefined })}>
                {OF_FIELD_KINDS.map(([group, icons]) => <optgroup key={group} label={group}>{fields.filter(field => icons[field.key]).map(option)}</optgroup>)}
                <optgroup label="Other">
                  {fields.filter(field => !known.has(field.key)).map(option)}
                  <option value="fixed">Fixed text</option>
                </optgroup>
              </select>
              {row.field === 'fixed' && <input className="of-pair-more" disabled={!canEdit} value={row.value || ''} maxLength={120} placeholder="The text" aria-label={`Column ${index + 1} text`} onChange={event => onRow(index, { value:event.target.value })}/>}
              {row.field === 'order_date' && <select className="of-pair-more" disabled={!canEdit} value={row.format || OF_DATE_FORMATS[0]} aria-label={`Column ${index + 1} date style`} onChange={event => onRow(index, { format:event.target.value })}>{OF_DATE_FORMATS.map(format => <option key={format} value={format}>{format}</option>)}</select>}
            </div>
            {values && <span className="is-sample" data-label="In your file" title={values[index]}>{values[index] || 'Empty'}</span>}
            <span className="is-sample" data-label="From Omnifill">{ofFieldExample(row) || 'Empty'}</span>
            {canEdit && <button type="button" className="of-icon" title="Remove column" aria-label={`Remove ${row.header || `column ${index + 1}`}`} disabled={rows.length === 1} onClick={() => onRemove(index)}><Trash2 size={17} strokeWidth={1.8}/></button>}
          </div>
        );
      })}
      <span className="of-hidden" role="status">{said}</span>
    </div>
  );
};

// format is { columns, separator, values }. onChange gets the next one, and the ready-made or saved format it came from.
// library, for sellers: their own saved formats, { formats, loading, busy, note, onSave(name, format), onDelete(format) }.
const OfFileFormat = ({ format, fields, canEdit = true, library, onChange }) => {
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const { columns, separator } = format;
  const values = format.values?.length === columns.length ? format.values : null;
  const set = (next, sample = values) => onChange({ columns:next, separator, values:sample });
  const allowed = new Set(fields.map(field => field.key));
  const readyMade = profile => profile.mapping.map(([header, field]) => ({ header, field:allowed.has(field) ? field : 'blank' }));
  const same = (one, other, mark) => mark === separator && one.length === other.length && one.every((column, at) => ['header', 'field', 'value', 'format'].every(key => (column[key] || '') === (other[at][key] || '')));
  const wanted = search.trim().toLowerCase();
  const fits = (...texts) => !wanted || texts.some(text => String(text || '').toLowerCase().includes(wanted));
  const saved = (library?.formats || []).filter(item => fits(item.name));
  const profiles = shownExportProfiles().filter(profile => fits(profile.name, profile.partner, profile.region));
  const now = (library?.formats || []).find(item => same(item.mapping, columns, item.separator || 'comma')) || shownExportProfiles().find(profile => same(readyMade(profile), columns, 'comma'));
  const use = (next, mark, from) => { onChange({ columns:next, separator:mark, values:null }, from); setSearch(''); };
  return (
    <>
      <OfColumns rows={columns} fields={fields} values={values} canEdit={canEdit}
        onRow={(index, change) => set(columns.map((column, at) => (at === index ? { ...column, ...change } : column)))}
        onMove={(from, to) => set(ofMoved(columns, from, to), values && ofMoved(values, from, to))}
        onRemove={index => set(columns.filter((_, at) => at !== index), values && values.filter((_, at) => at !== index))}/>
      {canEdit && <OfLink Icon={Plus} onClick={() => set([...columns, { header:'New column', field:'blank' }], values && [...values, ''])}>Add a column</OfLink>}
      <div className="of-separator">
        <label className="of-label">Separator between columns
          <select className="of-field is-medium" disabled={!canEdit} value={separator} onChange={event => onChange({ columns, separator:event.target.value, values })}>{OF_SEPARATORS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
      </div>
      {canEdit && (
        <OfOpen Icon={FileSpreadsheet} title="Use another format" detail={now ? `Now ${now.name}` : `${library ? `${library.formats.length} saved, ` : ''}${shownExportProfiles().length} ready-made`}>
          <input className="of-field" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search formats" aria-label="Search formats"/>
          {library?.loading && <p className="of-muted">Loading your formats</p>}
          {saved.map(item => (
            <OfRow key={item.id} compact Icon={FileSpreadsheet} title={item.name} detail={ofPlural(item.mapping.length, 'column')}>
              <OfLink onClick={() => use(item.mapping.map(column => ({ ...column })), item.separator || 'comma', { name:item.name })}>Use</OfLink>
              <OfConfirm label="Delete" question="Warehouses that use it do not change." yes="Delete" no="Keep" disabled={library.busy} onConfirm={() => library.onDelete(item)}/>
            </OfRow>
          ))}
          {profiles.map(profile => (
            <OfRow key={profile.id} compact Icon={FileSpreadsheet} title={profile.name} detail={`${profile.partner}, ${profile.region}`}><OfLink onClick={() => use(readyMade(profile), 'comma', { name:profile.name, partner:profile.partner })}>Use</OfLink></OfRow>
          ))}
          {!saved.length && !profiles.length && <p className="of-muted">No format matches that search.</p>}
        </OfOpen>
      )}
      {canEdit && library && (
        <OfOpen Icon={Save} title="Save this format for other warehouses" detail="Keeps the columns and the separator">
          <div className="of-inline">
            <input className="of-field" value={name} maxLength={80} placeholder="Format name" aria-label="Format name" onChange={event => setName(event.target.value)}/>
            <OfButton Icon={Check} onClick={() => library.onSave(name.trim(), { columns, separator })} disabled={library.busy || !name.trim() || ofUnnamedColumn(columns) >= 0}>{library.busy ? 'Saving' : 'Save format'}</OfButton>
          </div>
          <p className="of-muted">A name you already use is updated. Warehouses that already have that format do not change.</p>
        </OfOpen>
      )}
      {library?.note && <p className={library.note[0]} role="status">{library.note[1]}</p>}
    </>
  );
};

// The first table of a CSV text: { mark, columns, lines }.
const ofParseCsv = text => {
  const head = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] || '';
  const mark = [',', ';', '\t'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = [[]];
  let cell = '';
  let quoted = false;
  const body = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (quoted) {
      if (char === '"' && body[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = false; else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === mark || char === '\n') {
      rows[rows.length - 1].push(cell.trim());
      cell = '';
      if (char === '\n') rows.push([]);
    } else if (char !== '\r') cell += char;
  }
  rows[rows.length - 1].push(cell.trim());
  const [columns, ...lines] = rows.filter(row => row.some(Boolean));
  return { mark, columns:columns || [], lines };
};
// Which field a column name means, learned from the ready-made formats.
const ofFieldForColumn = (column, fields) => {
  const plain = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  const wanted = plain(column);
  const allowed = new Set(fields.map(field => field.key));
  const known = [
    ...fields.flatMap(field => [[field.label, field.key], [field.key, field.key]]),
    ...EXPORT_PROFILES.flatMap(profile => profile.mapping),
    ['id', 'order_id'], ['orderref', 'order_id'], ['orderno', 'order_id'], ['reference', 'order_id'], ['name', 'full_name'], ['qty', 'quantity'], ['zip', 'postal_code'], ['postcode', 'postal_code'], ['street', 'address_line1'], ['address', 'address_line1'],
    ['address1', 'address_line1'], ['address2', 'address_line2'], ['phonenumber', 'phone'], ['telephone', 'phone'], ['mail', 'email'], ['countrycode', 'country'], ['province', 'state'], ['region', 'state'], ['item', 'product_name'],
  ].filter(([, field]) => allowed.has(field) && field !== 'blank');
  return (known.find(([name]) => plain(name) === wanted) || [])[1] || 'blank';
};

// The one page with unsaved changes. Both apps ask before they leave it: save resolves to true once it worked.
const ofUnsaved = { save:null, path:'' };
const OfLeavePopup = ({ onLeave, onStay }) => {
  const [busy, setBusy] = useState(false);
  const leave = () => { ofUnsaved.save = null; onLeave(); };
  return (
    <OfPopup title="Your format is not saved" onClose={onStay}>
      <div className="of-popup-head"><h2>Your format is not saved</h2></div>
      <div className="of-popup-body of-stack is-question">
        <p>If you leave now, downloads keep the old format and your changes are gone.</p>
        <div className="of-inline is-wide">
          <OfButton primary disabled={busy} onClick={async () => { setBusy(true); if (await ofUnsaved.save()) leave(); else onStay(); }}>{busy ? 'Saving' : 'Save format'}</OfButton>
          <OfButton disabled={busy} onClick={leave}>Leave without saving</OfButton>
          <OfLink disabled={busy} onClick={onStay}>Stay</OfLink>
        </div>
      </div>
    </OfPopup>
  );
};

// The small chat beside a format. What it makes goes into the form, and counts once it is saved there.
const OfFormatChat = ({ agent, sent, draft, onChooseFile, onDraft, onFailed, onFileProblem, onBusy, onClose }) => {
  const now = useRef({});
  now.current = { draft, onDraft, onFailed, onFileProblem, ...agent };
  const { params, intro, entities, onEntity, onSettings, onNavigate, ...rest } = agent;
  const desk = useMemo(() => ({
    small:true, params, intro, sent, entities,
    placeholder:'What should change?',
    stepLabels:{ warehouse_set_format:'Filled in the form', omnifill_set_file_format:'Filled in the form' },
    starters:[
      { Icon:Upload, text:'Copy the format of a file', onClick:onChooseFile },
      { Icon:FileSpreadsheet, text:'Split off the house number' },
      { Icon:FileSpreadsheet, text:draft.separator === 'semicolon' ? 'Use commas' : 'Use semicolons' },
    ],
    body:() => ({ draft:now.current.draft }),
    onAnswer:data => { if (data?.formatDraft) now.current.onDraft(data.formatDraft); },
    onFailed:files => now.current.onFailed(files),
    onFileProblem:message => now.current.onFileProblem(message),
    onBusy,
    onEntity:onEntity && (entity => now.current.onEntity(entity)),
    onSettings:onSettings && (() => now.current.onSettings()),
  }), [sent, entities, draft.separator]);
  return <OpsAgentScreen {...rest} desk={desk} onNavigate={(id, query) => now.current.onNavigate(id, query)} onClose={onClose}/>;
};

// The whole page: Import format of a warehouse, and File format of one of a seller's warehouses.
// saved is { columns, separator } as it counts now. onSave({ columns, separator, from }) resolves to { ok, error }.
// savedText says what a saved format means. agent is what the small chat needs from this side of Omnifill.
const OfFormatPage = ({ title, sub, back, savedText, saved, fields, canEdit = true, library, onSave, agent }) => {
  const same = JSON.stringify([saved.columns, saved.separator]);
  const [form, setForm] = useState({ columns:saved.columns, separator:saved.separator });
  // The file the columns came from: { file, values }, one value for each column.
  const [sample, setSample] = useState(null);
  const [from, setFrom] = useState(null);
  const [busy, setBusy] = useState(false);
  // The one line in the bar at the bottom: [tone, text].
  const [note, setNote] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [sent, setSent] = useState(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const fileRef = useRef(null);
  const formRef = useRef(null);
  const { columns, separator } = form;
  const dirty = canEdit && JSON.stringify([columns, separator]) !== same;
  // Saved somewhere else in the meantime: shown at once, unless there are changes here.
  const before = useRef(same);
  useEffect(() => {
    if (before.current !== same && JSON.stringify([columns, separator]) === before.current) setForm({ columns:saved.columns, separator:saved.separator });
    before.current = same;
  }, [same]);
  const save = async () => {
    const unnamed = ofUnnamedColumn(columns);
    if (unnamed >= 0) {
      setNote(['of-bad', ofUnnamedMessage(columns)]);
      formRef.current?.querySelectorAll('.is-column-name')[unnamed]?.focus();
      return false;
    }
    setBusy(true);
    const { ok, error, format } = await onSave({ columns, separator, from });
    setBusy(false);
    if (!ok) { setNote(['of-bad', error || 'That did not save. Try again.']); return false; }
    if (format) setForm(format);
    setSample(null);
    setFrom(null);
    setNote(['of-ok', `Saved. ${savedText}`]);
    return true;
  };
  ofUnsaved.save = dirty ? save : null;
  ofUnsaved.path = `${window.location.pathname}${window.location.search}`;
  useEffect(() => () => { ofUnsaved.save = null; }, []);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = event => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (next, source) => {
    setForm({ columns:next.columns, separator:next.separator });
    setSample(next.values ? { ...sample, values:next.values } : null);
    setNote(source ? ['', `${source.name} is filled in.`] : null);
    if (source) { setFrom(source); formRef.current?.scrollIntoView({ block:'start' }); }
  };
  const chooseFile = () => fileRef.current?.click();
  const readFile = file => {
    if (!file) return;
    setNote(null);
    setChatOpen(true);
    setSent({ file, message:'Copy the format of this file.' });
  };
  const fromAgent = draft => {
    const nothingNew = JSON.stringify([draft.columns, draft.separator]) === same;
    setNote(nothingNew ? ['', draft.sample ? `${draft.sample.file} has the format you already use. Nothing to save.` : 'This is the format you already use. Nothing to save.']
      : ['', draft.sample ? `Copied from ${draft.sample.file}. Check the columns.` : 'Changed by Ops Agent. Check the columns.']);
    setForm({ columns:draft.columns, separator:draft.separator });
    setSample(draft.sample);
  };
  // Without the agent the column names alone still tell most of it. Returns what the chat says then.
  const matchByName = files => {
    const file = files.find(item => /\.(csv|tsv|txt|xlsx)$/i.test(item.name));
    if (!file) return '';
    const table = ofParseCsv(file.text);
    const next = table.columns.map(header => ({ header, field:ofFieldForColumn(header, fields) }));
    if (next.length < 2 || next.filter(row => row.field === 'blank').length * 2 > next.length) {
      setNote(['of-bad', `${file.name} could not be read. Your columns are unchanged. Try again.`]);
      return '';
    }
    setForm({ columns:next, separator:{ ';':'semicolon', '\t':'tab' }[table.mark] || 'comma' });
    setSample({ file:file.name, values:next.map((_, index) => table.lines[0]?.[index] || '') });
    setNote(['of-warn', `Filled in from ${file.name} by column name only. Check each column and the date style.`]);
    return `I could not read ${file.name}, so the columns are filled in by name only. Check each one before you save.`;
  };
  const undo = () => { setForm({ columns:saved.columns, separator:saved.separator }); setSample(null); setFrom(null); setNote(null); };

  const page = (
    <OfPage>
      {back && <OfLink Icon={ChevronLeft} onClick={back.onClick}>{back.label}</OfLink>}
      <OfHead title={title} Icon={FileSpreadsheet} sub={sub}>
        {canEdit && <>
          <OfButton Icon={Upload} disabled={agentBusy} onClick={chooseFile}>Copy from file</OfButton>
          <input ref={fileRef} type="file" hidden accept=".csv,.tsv,.txt,.xlsx" onChange={event => { readFile(event.target.files?.[0]); event.target.value = ''; }}/>
          <span className="of-rules-ask" style={{ marginTop:0 }}><OfButton Icon={OpsAgentIcon} onClick={() => setChatOpen(true)}>Ask Ops Agent</OfButton></span>
        </>}
      </OfHead>
      <fieldset ref={formRef} className="of-format" disabled={agentBusy} aria-busy={agentBusy}>
        <section className="of-section">
          <h2>{canEdit ? 'Your columns' : 'Columns'}</h2>
          <OfFileFormat format={{ columns, separator, values:sample?.values }} fields={fields} canEdit={canEdit} library={library} onChange={change}/>
        </section>
      </fieldset>
    </OfPage>
  );
  if (!canEdit) return page;
  return (
    <div className="of-rules">
      <div className="of-rules-form">
        {page}
        <div className={`of-rules-save${dirty ? ' is-dirty' : ''}`}>
          <span role="status">
            {agentBusy ? 'Ops Agent is working on it.'
              : note?.[0] ? <span className={note[0]}>{note[0] === 'of-ok' && <Check size={17} strokeWidth={2}/>}{note[1]}</span>
              : <>{dirty && <b>Not saved yet. </b>}{note?.[1] || (dirty ? 'Downloads keep the old format until you save.' : savedText)}</>}
          </span>
          {dirty && <OfLink disabled={busy || agentBusy} onClick={undo}>Undo</OfLink>}
          <OfButton primary disabled={!dirty || busy || agentBusy} onClick={save}>{busy ? 'Saving' : 'Save format'}</OfButton>
        </div>
      </div>
      <aside className={`of-rules-chat${chatOpen ? ' is-open' : ''}`} aria-label="Ops Agent">
        <OfFormatChat agent={agent} sent={sent} draft={{ columns, separator }} onChooseFile={chooseFile} onDraft={fromAgent} onFailed={matchByName}
          onFileProblem={message => setNote(['of-bad', message])} onBusy={setAgentBusy} onClose={() => setChatOpen(false)}/>
      </aside>
    </div>
  );
};
