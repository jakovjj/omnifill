// ─── OPS AGENT OF A WAREHOUSE ──────────────────────────────────
// The chat itself is shared with the seller dashboard: assets/dashboard/15-assistant.js. A desk tells it
// that it is on the warehouse side: what the first screen says, what links open, and which page it is on.
const WH_STARTERS = [
  { Icon:Truck, text:'What do we have to ship?' },
  { Icon:Inbox, text:'Which batches are not downloaded yet?' },
  { Icon:Upload, text:'Add tracking numbers from a file', attach:true },
  { Icon:BarChart2, text:'How many orders did we ship this week, by client?' },
];

// What an answer may link to: orders by either number, and clients.
const useWhEntities = (orders, batches) => useMemo(() => {
  const found = new Map();
  orders.forEach(order => [order.id, order.sourceId].forEach(number => { if (number && number.length > 3 && !found.has(number)) found.set(number, { type:'order', id:order.id, order }); }));
  batches.forEach(batch => { if (batch.client.length > 2) found.set(batch.client, { type:'client', id:batch.clientUserId, name:batch.client }); });
  return found;
}, [orders, batches]);

const WhAgent = ({ batches, orders, onNavigate, onOpenOrder, onChanged }) => {
  const entities = useWhEntities(orders, batches);
  const desk = useMemo(() => ({
    params:{ workspace:'warehouse' }, starters:WH_STARTERS, entities,
    onEntity:entity => (entity.type === 'order' ? onOpenOrder(entity.order) : onNavigate('orders', { tab:'all', search:entity.name })),
    onSettings:() => onNavigate('settings', { tab:'agent' }),
  }), [entities]);
  return <OpsAgentScreen desk={desk} onNavigate={id => onNavigate(id)} onDataChanged={onChanged}/>;
};

const WhAgentMemory = () => {
  const [memories, setMemories] = useState(null);
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (method, path, body) => {
    setBusy(true);
    const { ok, data } = await api(method, path, body);
    setBusy(false);
    setError(ok ? '' : data?.error || 'That did not save. Try again.');
    if (ok) setMemories(data.memories);
    return ok;
  };
  useEffect(() => { run('GET', '/api/assistant/memories'); }, []);
  return (
    <section className="of-section">
      <h2>Ops Agent memory</h2>
      <p className="of-muted">Facts about how you work that Ops Agent uses in all your chats. Only you see them. It cannot keep order numbers, postal codes, emails or phone numbers.</p>
      <form className="of-inline" style={{ padding:'14px 0 18px' }} onSubmit={async event => { event.preventDefault(); if (await run('POST', '/api/assistant/memories', { category:'warehouses', content:content.trim() })) setContent(''); }}>
        <input className="of-field is-grow" style={{ maxWidth:520 }} maxLength={280} aria-label="What to remember" placeholder="For example: pickup is at 15:00" value={content} onChange={event => setContent(event.target.value)}/>
        <OfButton type="submit" Icon={Plus} disabled={busy || !content.trim()}>Add</OfButton>
      </form>
      {error && <p className="of-bad" role="alert" style={{ paddingBottom:16 }}>{error}</p>}
      {memories?.length === 0 && <p className="of-muted">Nothing here yet. Add a fact, or tell Ops Agent in a chat to remember it.</p>}
      {memories?.map(memory => <OfRow key={memory.id} compact title={<span className="of-memory">{memory.content}</span>}><OfLink disabled={busy} onClick={() => run('DELETE', `/api/assistant/memories/${memory.id}`)}>Forget</OfLink></OfRow>)}
    </section>
  );
};
