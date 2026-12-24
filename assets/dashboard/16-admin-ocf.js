// ─── ADMIN: IMPORT WORDS ───────────────────────────────────────
// Files and shops name the same thing differently ("Deutschland", "DE"). Here an admin
// decides what a new word means. Every later import then understands it.
const OCF_TABS = [['column', 'Column names'], ['country', 'Countries'], ['state', 'States'], ['currency', 'Currencies'], ['status', 'Payment states'], ['source', 'Sources']];
const ocfNew = row => !row.known && !!(row.raw || row.canonical);

const AdminOcfPopup = ({ row, tab, fields, suggestion, waiting, onClose, onSaved }) => {
  const columns = tab === 'column';
  const [value, setValue] = useState(row.canonical || (columns ? '' : row.raw) || '');
  const [label, setLabel] = useState(row.label && !/^Uncataloged|^Source region$/.test(row.label) ? row.label : '');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const useIt = () => { setValue(suggestion.canonical); if (!columns) setLabel(suggestion.label || ''); };
  // The suggestion may arrive after the popup opened. It never replaces what was typed.
  useEffect(() => { if (suggestion?.canonical && !touched) useIt(); }, [suggestion?.canonical]);
  const save = async event => {
    event.preventDefault();
    setBusy(true);
    const { ok, data } = await api('POST', '/api/admin/ocf/rules', {
      domain:tab, raw:row.raw || row.canonical, canonical:value, country:columns ? '' : row.country || '',
      label:columns ? fields.find(field => field.key === value)?.label || '' : label,
    });
    setBusy(false);
    if (!ok) { setError(data?.error || 'That could not be saved.'); return; }
    onSaved(`Saved. “${row.raw || row.canonical}” is understood from now on.`);
  };
  return (
    <OfPopup title={row.raw || row.canonical} onClose={onClose}>
      <div className="of-popup-head">
        <div className="of-row-text"><h2 className="of-break">{row.raw || row.canonical}</h2><p className="of-muted">Seen {ofPlural(row.count, 'time')}{row.sources?.length > 0 && ` in ${row.sources.join(', ')}`}{row.country && `, ${countryDisplayName(row.country)}`}</p></div>
        <button type="button" className="of-icon" aria-label="Close" onClick={onClose}><X size={20} strokeWidth={1.8}/></button>
      </div>
      <form className="of-popup-body of-stack" onSubmit={save}>
        {waiting && !suggestion && <p className="of-muted of-inline"><OpsAgentLogo size={20}/>Ops Agent is looking at it</p>}
        {suggestion && <div className="of-issue"><OpsAgentLogo size={20}/><div>{suggestion.canonical ? <><b>{columns ? fields.find(field => field.key === suggestion.canonical)?.label || suggestion.canonical : suggestion.label || suggestion.canonical}</b>, says Ops Agent. </> : 'Ops Agent is not sure. '}{suggestion.reason}{suggestion.canonical && touched && value !== suggestion.canonical && <> <OfLink onClick={useIt}>Use it</OfLink></>}</div></div>}
        <div className="of-fields">
          {columns ? (
            <OfField label="What this column holds">
              <select className="of-field" value={value} onChange={event => { setTouched(true); setValue(event.target.value); }}><option value="">Choose</option>{fields.map(field => <option key={field.key} value={field.key}>{field.label}</option>)}</select>
            </OfField>
          ) : (
            <>
              <OfField label="Short form Omnifill keeps"><input className="of-field" value={value} onChange={event => { setTouched(true); setValue(event.target.value); }}/></OfField>
              <OfField label="Name to show"><input className="of-field" value={label} onChange={event => { setTouched(true); setLabel(event.target.value); }}/></OfField>
            </>
          )}
        </div>
        {error && <p className="of-bad" role="alert">{error}</p>}
        <div><OfButton primary type="submit" disabled={busy || !value.trim()}>{busy ? 'Saving' : 'Save'}</OfButton></div>
      </form>
    </OfPopup>
  );
};

const AdminOcfScreen = () => {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const [showKnown, setShowKnown] = useState(false);
  const [hints, setHints] = useState({});
  const [waiting, setWaiting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const { ok, data:body } = await api('GET', '/api/admin/ocf');
    if (!ok) { setError(body?.error || 'The words could not be loaded.'); return; }
    setError('');
    setData(body);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!data?.summary?.needsReview) return;
    setWaiting(true);
    api('POST', '/api/admin/ocf/suggestions').then(({ data:body }) => setHints(body?.suggestions || {})).catch(() => {}).finally(() => setWaiting(false));
  }, [data?.generatedAt]);
  if (!data) return <OfPage><OfHead title="Import words"/><p className={error ? 'of-bad' : 'of-muted'} style={{ paddingTop:18 }}>{error || 'Loading'}</p></OfPage>;

  const seen = id => (id === 'column' ? data.observed.columns : data.observed[id]) || [];
  const tabs = OCF_TABS.filter(([id]) => id === 'column' || data.catalog.domains.some(domain => domain.key === id));
  const active = tab || (tabs.find(([id]) => seen(id).some(ocfNew)) || tabs[0])[0];
  const word = query.trim().toLowerCase();
  const matches = row => [row.raw, row.canonical, row.label, row.country, ...(row.sources || [])].join(' ').toLowerCase().includes(word);
  const rows = seen(active).filter(matches).sort((a, b) => Number(ocfNew(b)) - Number(ocfNew(a)) || b.count - a.count);
  const rules = ((active === 'column' ? data.catalog.column : data.catalog.domains.find(domain => domain.key === active))?.rules || []).filter(matches);
  const remove = async rule => {
    const { ok, data:body } = await api('DELETE', `/api/admin/ocf/rules/${rule.id}`);
    if (!ok) { setError(body?.error || 'That could not be removed.'); return; }
    setNotice('Removed.');
    load();
  };
  const meaning = row => (active === 'column' ? row.label || row.canonical : [row.label, row.canonical].filter((value, index, list) => value && list.indexOf(value) === index).join(', '));

  return (
    <OfPage>
      <OfHead title="Import words" sub="What the words in files and shops mean">
        <input className="of-field is-medium" type="search" placeholder="Search" aria-label="Search words" value={query} onChange={event => setQuery(event.target.value)}/>
      </OfHead>
      <OfTabs label="Kind of word" active={active} onChange={id => { setTab(id); setNotice(''); }} tabs={tabs.map(([id, label]) => ({ id, label, count:seen(id).filter(ocfNew).length || null, warn:true }))}/>
      {notice && <p className="of-notice of-ok" role="status">{notice}</p>}
      {error && <p className="of-notice of-bad" role="alert">{error}</p>}
      {rows.length === 0 ? <p className="of-muted" style={{ padding:'28px 0' }}>{word ? 'No word matches that search.' : 'Nothing seen yet.'}</p> : (
        <table className="of-table is-orders is-plain">
          <thead><tr><th>As written</th><th>Means</th>{active === 'state' && <th>Country</th>}{active === 'column' && <th>Seen in</th>}<th>Times</th><th className="is-state">Status</th></tr></thead>
          <tbody>{rows.map((row, index) => {
            const fresh = ocfNew(row);
            return (
              <tr key={`${row.raw}-${row.country || ''}-${index}`} className="is-link" style={fresh ? undefined : { cursor:'default' }} onClick={() => fresh && setOpen(row)}>
                <td className="is-name">{fresh ? <button type="button" className="of-name" onClick={event => { event.stopPropagation(); setOpen(row); }}>{row.raw || row.canonical}</button> : row.raw || <span className="of-muted">Empty</span>}</td>
                <td><span className="of-inline is-line">{active === 'country' && row.known && <OfFlag country={row.canonical}/>}{fresh ? <span className="of-muted">{hints[row.reviewKey]?.label || hints[row.reviewKey]?.canonical ? `Maybe ${hints[row.reviewKey].label || hints[row.reviewKey].canonical}` : 'Not known yet'}</span> : meaning(row)}</span></td>
                {active === 'state' && <td>{row.country && <span className="of-inline is-line"><OfFlag country={row.country}/>{countryDisplayName(row.country)}</span>}</td>}
                {active === 'column' && <td className="of-muted is-cut">{(row.sources || []).join(', ')}</td>}
                <td className="of-muted">{row.count.toLocaleString('en-US')}</td>
                <td className="is-state"><span className={`of-status ${fresh ? 'is-review' : row.raw || row.canonical ? 'is-ready' : 'is-ignored'}`}>{fresh ? 'New' : row.raw || row.canonical ? 'Known' : 'Empty'}</span></td>
                <td className="of-phone-only">{fresh ? 'Not known yet' : meaning(row)}</td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
      <section className="of-section">
        <div className="of-section-head"><h2>All words Omnifill knows, {rules.length}</h2><OfLink onClick={() => setShowKnown(!showKnown)}>{showKnown ? 'Hide' : 'Show'}</OfLink></div>
        {(showKnown || word) && (
          <table className="of-table is-orders is-plain">
            <thead><tr><th>As written</th><th>Means</th><th className="is-state">Added by</th><th></th></tr></thead>
            <tbody>{rules.map((rule, index) => (
              <tr key={`${rule.raw}-${index}`} className="is-link" style={{ cursor:'default' }}>
                <td className="is-name">{rule.raw}</td>
                <td className="of-muted">{meaning(rule)}</td>
                <td className="is-state of-muted">{rule.origin === 'admin' ? 'An admin' : 'Built in'}</td>
                <td className="is-menu">{rule.origin === 'admin' && <OfMenu label={`More for ${rule.raw}`} items={[{ id:'remove', label:'Remove', Icon:Trash2, ask:`Forget “${rule.raw}”?`, onClick:() => remove(rule) }]}/>}</td>
                <td className="of-phone-only">{meaning(rule)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
      {open && <AdminOcfPopup row={open} tab={active} fields={data.catalog.column?.fields || []} suggestion={hints[open.reviewKey]} waiting={waiting} onClose={() => setOpen(null)} onSaved={text => { setOpen(null); setNotice(text); load(); }}/>}
    </OfPage>
  );
};
