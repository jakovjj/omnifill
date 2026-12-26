// ─── HELP ──────────────────────────────────────────────────────
const SUPPORT_CATEGORIES = [
  ['Orders', 'Orders'],
  ['Source connection', 'Sources'],
  ['CSV import', 'Uploading a file'],
  ['Export / 3PL', 'Warehouses'],
  ['Billing', 'My plan'],
  ['Account', 'My account'],
  ['Other', 'Something else'],
];
const SUPPORT_FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'text/plain', 'text/csv'];
const SUPPORT_DOCS_URL = 'https://omnifill.net/docs';

const supportStatus = (status, adminMode) => {
  if (status === 'resolved') return ['of-muted', 'Closed'];
  if (status === 'waiting_on_user') return adminMode ? ['of-muted', 'Waiting for them'] : ['of-ok', 'We answered'];
  return adminMode ? ['of-warn', 'Needs an answer'] : ['of-muted', 'We will answer soon'];
};

const supportAgo = value => timeAgo(parseOrderSeenDate({ created_at:value }));

const readSupportFiles = files => Promise.all(Array.from(files || []).slice(0, 4).map(file => new Promise((resolve, reject) => {
  if (!SUPPORT_FILE_TYPES.includes(file.type)) { reject(new Error('Attach a picture, PDF, text or CSV file.')); return; }
  if (file.size > 2 * 1024 * 1024) { reject(new Error('Each file can be up to 2 MB.')); return; }
  const reader = new FileReader();
  reader.onload = () => resolve({ fileName:file.name || `pasted-image-${Date.now()}.png`, mimeType:file.type, dataUrl:reader.result, byteSize:file.size });
  reader.onerror = () => reject(new Error('This file could not be read.'));
  reader.readAsDataURL(file);
})));

const SupportComposer = ({ label, submitLabel, onSubmit, initialMessage = '', children }) => {
  const [message, setMessage] = useState(initialMessage);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const addFiles = async list => {
    setError('');
    try {
      const added = await readSupportFiles(list);
      setFiles(current => [...current, ...added].slice(0, 4));
    } catch (problem) {
      setError(problem.message);
    }
  };
  const paste = event => {
    const pasted = Array.from(event.clipboardData?.files || []);
    if (!pasted.length) return;
    event.preventDefault();
    addFiles(pasted);
  };
  const send = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const problem = await onSubmit({ message:message.trim(), attachments:files });
    setSaving(false);
    if (problem) { setError(problem); return; }
    setMessage('');
    setFiles([]);
  };

  return (
    <form className="of-stack is-narrow" onSubmit={send}>
      <OfField label={label}><textarea className="of-field" rows={4} value={message} onChange={event => setMessage(event.target.value)} onPaste={paste}/></OfField>
      {files.map((file, index) => (
        <div key={`${file.fileName}-${index}`} className="of-inline is-wide">
          <Paperclip size={16} strokeWidth={1.8}/>{file.fileName}
          <OfLink onClick={() => setFiles(current => current.filter((_, position) => position !== index))}>Remove</OfLink>
        </div>
      ))}
      {children}
      {error && <p className="of-bad" role="alert">{error}</p>}
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={saving || !message.trim()}>{saving ? 'Sending' : submitLabel}</OfButton>
        <label className="of-link"><Paperclip size={16} strokeWidth={1.8}/>Attach a file<input type="file" multiple hidden accept={SUPPORT_FILE_TYPES.join(',')} onChange={event => { addFiles(event.target.files); event.target.value = ''; }}/></label>
      </div>
    </form>
  );
};

const SupportNewMessage = ({ user, screen, orders, products, draft, onSent }) => {
  const [category, setCategory] = useState(draft?.category || SUPPORT_CATEGORIES[0][0]);
  const [orderId, setOrderId] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);

  const send = async ({ message, attachments }) => {
    const sourceCounts = {};
    for (const order of orders) sourceCounts[order.source || 'unknown'] = (sourceCounts[order.source || 'unknown'] || 0) + 1;
    const { ok, data } = await api('POST', '/api/support/tickets', {
      category,
      subject:draft?.subject || message.split('\n')[0].slice(0, 90),
      message,
      orderId:orderId.trim() || undefined,
      includeDiagnostics,
      diagnostics:{
        screen,
        path:window.location.pathname,
        orderCount:orders.length,
        productCount:products.length,
        sourceCounts,
        connectedSources:{
          stripe:!!user?.hasStripeConnected,
          paypal:!!user?.hasPayPalConnected,
          shopify:!!user?.hasShopifyConnected,
          woocommerce:!!user?.hasWooCommerceConnected,
          adobe_commerce:!!user?.hasAdobeCommerceConnected,
        },
        viewport:{ width:window.innerWidth, height:window.innerHeight },
        timestamp:new Date().toISOString(),
      },
      pageUrl:window.location.href,
      userAgent:navigator.userAgent,
      attachments,
    });
    if (!ok) return data?.error || 'Your message was not sent. Try again.';
    onSent(data.ticketId);
    return '';
  };

  return (
    <SupportComposer label="What happened, and what did you expect?" submitLabel="Send" initialMessage={draft?.message || ''} onSubmit={send}>
      <div className="of-fields">
        <OfField label="About">
          <select className="of-field" value={category} onChange={event => setCategory(event.target.value)}>
            {SUPPORT_CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </OfField>
        <OfField label="Order number, if it is about one"><input className="of-field" value={orderId} onChange={event => setOrderId(event.target.value)}/></OfField>
      </div>
      <label className="of-check">
        <input type="checkbox" checked={includeDiagnostics} onChange={event => setIncludeDiagnostics(event.target.checked)}/>
        <span>Send along my browser, connected sources and how many orders I have</span>
      </label>
    </SupportComposer>
  );
};

const SupportConversation = ({ id, adminMode, onChanged }) => {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    const { ok, data } = await api('GET', `/api/support/tickets/${id}`);
    if (ok) setDetail(data);
    else setError(data?.error || 'This conversation could not be loaded.');
  };
  useEffect(() => { load(); }, [id]);

  const change = async (method, path, body) => {
    setError('');
    const { ok, data } = await api(method, `/api/support/tickets/${id}${path}`, body);
    if (!ok) return data?.error || 'That did not work. Try again.';
    if (method !== 'DELETE') await load();
    onChanged();
    return '';
  };

  if (!detail) return error ? <p className="of-bad">{error}</p> : <p className="of-muted">Loading</p>;
  const { ticket, messages = [] } = detail;
  const closed = ticket.status === 'resolved';

  return (
    <>
      {(adminMode || ticket.orderId) && (
        <p className="of-muted of-copy">{[adminMode && ticket.user?.email, ticket.category, ticket.orderId && `Order ${ticket.orderId}`, ticket.ticketNumber && `Number ${ticket.ticketNumber}`].filter(Boolean).join(', ')}</p>
      )}
      {messages.map(message => (
        <div key={message.id} className="of-message">
          <h3>{message.authorRole === 'user' && !adminMode ? 'You' : message.authorName}, {supportAgo(message.createdAt)}</h3>
          <p className="of-copy">{message.message}</p>
          {message.attachments?.length > 0 && (
            <div className="of-inline is-wide">
              {message.attachments.map(file => (
                <a key={file.id} className="of-link" href={file.dataUrl} download={file.fileName}>
                  {String(file.mimeType || '').startsWith('image/') ? <img className="of-picture" src={file.dataUrl} alt={file.fileName}/> : <><Paperclip size={16} strokeWidth={1.8}/>{file.fileName}</>}
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
      {!closed && <SupportComposer label="Your answer" submitLabel="Send" onSubmit={({ message, attachments }) => change('POST', '/messages', { message, attachments, asAdmin:adminMode })}/>}
      <div className="of-inline is-wide">
        <OfLink onClick={async () => setError(await change('PATCH', '', { status:closed ? 'open' : 'resolved' }))}>{closed ? 'Open again' : adminMode ? 'Close' : 'This is solved'}</OfLink>
        {adminMode && closed && <OfConfirm label="Remove from the list" question="It stays stored on the server." yes="Remove" onConfirm={async () => setError(await change('DELETE', ''))}/>}
      </div>
      {error && <p className="of-bad" role="alert">{error}</p>}
    </>
  );
};

const SupportScreen = ({ user, screen, orders = [], products = [], adminMode = false }) => {
  const [tickets, setTickets] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('omnifill_support_draft') || 'null');
      sessionStorage.removeItem('omnifill_support_draft');
      return saved;
    } catch {
      return null;
    }
  });
  const [writing, setWriting] = useState(!!draft);

  const load = async () => {
    const { ok, data } = await api('GET', `/api/support/tickets?scope=${adminMode ? 'admin' : 'mine'}`);
    if (ok) setTickets(data);
    else setError(data?.error || 'Your messages could not be loaded.');
  };
  useEffect(() => { load(); }, []);

  const changed = () => {
    load();
    if (adminMode) window.dispatchEvent(new Event('omnifill:admin-summary-refresh'));
  };
  const sent = id => {
    setWriting(false);
    setNotice('Sent. The answer comes by email and shows up here.');
    setOpenId(id);
    load();
  };

  return (
    <OfPage>
      <OfHead title={adminMode ? 'Messages' : 'Help'} Icon={adminMode ? MessageSquare : LifeBuoy}/>
      {!adminMode && (
        <section className="of-section">
          <a className="of-row" href={SUPPORT_DOCS_URL} target="_blank" rel="noreferrer">
            <FileText size={20} strokeWidth={1.8}/>
            <div className="of-row-text"><div className="of-strong">Guides</div><p>How to connect, check and send</p></div>
            <ChevronRight size={18} strokeWidth={1.8}/>
          </a>
          <div className="of-setup">
            <button type="button" className="of-row" aria-expanded={writing} onClick={() => { setWriting(!writing); setNotice(''); }}>
              <MessageSquare size={20} strokeWidth={1.8}/>
              <div className="of-row-text"><div className="of-strong">Write to us</div><p>Right here, or to contact@omnifill.net</p></div>
              <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
            </button>
            {writing && <div className="of-setup-body"><SupportNewMessage user={user} screen={screen} orders={orders} products={products} draft={draft} onSent={sent}/></div>}
          </div>
        </section>
      )}
      {notice && <p className="of-notice of-ok" role="status">{notice}</p>}
      {error && <p className="of-bad" role="alert">{error}</p>}
      {(adminMode || tickets?.length > 0) && (
        <section className="of-section">
          {!adminMode && <h2>Your messages</h2>}
          {tickets && !tickets.length && <p className="of-muted">Nobody is waiting for an answer.</p>}
          {(tickets || []).map(ticket => {
            const [tone, word] = supportStatus(ticket.status, adminMode);
            const isOpen = openId === ticket.id;
            return (
              <div key={ticket.id} className="of-setup">
                <button type="button" className="of-row" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : ticket.id)}>
                  <div className="of-row-text">
                    <div className="of-strong">{ticket.subject}</div>
                    <p>{[adminMode && ticket.user?.email, supportAgo(ticket.lastMessageAt)].filter(Boolean).join(', ')}</p>
                  </div>
                  <span className={tone}>{word}</span>
                  <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
                </button>
                {isOpen && <div className="of-setup-body"><SupportConversation id={ticket.id} adminMode={adminMode} onChanged={changed}/></div>}
              </div>
            );
          })}
        </section>
      )}
    </OfPage>
  );
};
