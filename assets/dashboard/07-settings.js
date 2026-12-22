// ─── SETTINGS SCREEN ───────────────────────────────────────────
const OPS_MEMORY_CATEGORIES_SETTINGS = [
  ['warehouses', 'Warehouses'],
  ['products', 'Products'],
  ['routing', 'Where orders go'],
  ['rules', 'What to flag'],
  ['preferences', 'Preferences'],
  ['general', 'General'],
];
const API_KEY_ABILITIES = [['products', 'Products'], ['stock', 'Stock'], ['email_validation', 'Email checks']];

// Older links and buttons name the pages Settings had before they became tabs.
const SETTINGS_TAB_FOR_PAGE = {
  security:'account', data:'account', preferences:'workspace', invoices:'documents', integrations:'documents',
  billing:'plan', assistant:'ai', apikeys:'ai', agent:'ai',
};
const SETTINGS_TABS = [
  { id:'account', label:'Account' },
  { id:'workspace', label:'Workspace' },
  { id:'documents', label:'Emails and invoices' },
  { id:'ai', label:'AI and API' },
  { id:'plan', label:'Plan' },
];

const settingsDate = value => {
  if (!value) return 'never';
  const text = String(value);
  const date = new Date(text.includes('T') ? text : `${text.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return text;
  return date.toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
};

// Runs one request at a time and keeps what to say about it.
const useSettingsAction = () => {
  const [state, setState] = useState({ busy:false, error:'', done:'' });
  const run = async (request, done) => {
    setState({ busy:true, error:'', done:'' });
    let result;
    try {
      result = await request();
    } catch {
      result = { ok:false, data:{ error:'Omnifill could not be reached. Try again.' } };
    }
    const data = result.data || {};
    if (!result.ok) {
      setState({ busy:false, error:data.error || 'This did not work. Try again.', done:'' });
      return null;
    }
    setState({ busy:false, error:'', done:typeof done === 'function' ? done(data) : done || '' });
    return data;
  };
  const note = state.error
    ? <p className="of-bad" role="alert">{state.error}</p>
    : state.done ? <p className="of-ok" role="status">{state.done}</p> : null;
  return { run, note, busy:state.busy, setError:error => setState({ busy:false, error, done:'' }) };
};

// Loads one settings document and hands back a way to replace it.
const useSettingsData = (path, pick = data => data) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = async () => {
    try {
      const { ok, data:body } = await api('GET', path);
      if (ok) setData(pick(body));
      else setError(body?.error || 'This could not be loaded. Reload the page to try again.');
    } catch {
      setError('This could not be loaded. Reload the page to try again.');
    }
  };
  useEffect(() => { load(); }, []);
  return { data, setData, load, waiting:error ? <p className="of-bad">{error}</p> : data ? null : <p className="of-muted">Loading</p> };
};

const SettingsCopy = ({ text, label = 'Copy' }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return <OfLink onClick={copy}>{copied ? 'Copied' : label}</OfLink>;
};

const SettingsCheck = ({ checked, onChange, disabled, detail, children }) => (
  <label className="of-check">
    <input type="checkbox" checked={!!checked} disabled={disabled} onChange={event => onChange(event.target.checked)}/>
    <span>{children}{detail && <span className="of-muted of-block">{detail}</span>}</span>
  </label>
);

const resizeInvoiceImage = (file, outputFormat = 'webp') => new Promise((resolve, reject) => {
  if (!file?.type?.startsWith('image/')) {
    reject(new Error('Choose a PNG, JPEG or WebP picture.'));
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 420 / img.width, 180 / img.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const webp = outputFormat === 'png' ? '' : canvas.toDataURL('image/webp', 0.86);
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('This picture could not be read.'));
    img.src = reader.result;
  };
  reader.onerror = () => reject(new Error('This picture could not be read.'));
  reader.readAsDataURL(file);
});

// ── Account ──
const AccountSettings = ({ user, onUserChange, onNavigate }) => {
  const askForDeletion = () => {
    try {
      sessionStorage.setItem('omnifill_support_draft', JSON.stringify({
        category:'Account',
        subject:'Delete my account',
        message:'Please delete my account and its data.',
      }));
    } catch {}
    onNavigate?.('help');
  };
  return (
    <>
      <section className="of-section">
        <h2>Sign-in</h2>
        <OfRow title="Email" detail={user?.email || ''}>
          <span className={user?.emailVerified ? 'of-ok' : 'of-warn'}>{user?.emailVerified ? 'Confirmed' : 'Not confirmed'}</span>
        </OfRow>
        <OfRow title="Password" detail={user?.passwordConfigured ? 'You can sign in with your email and password.' : 'You sign in with Google.'}/>
        <TwoFactorSettingsPanel user={user} onUserChange={onUserChange}/>
      </section>
      <section className="of-section">
        <h2>Your data</h2>
        <OfRow title="Delete your account" detail="We check that it is really you, then delete your account and its orders.">
          <OfLink onClick={askForDeletion}>Ask us to delete it</OfLink>
        </OfRow>
      </section>
    </>
  );
};

// ── Workspace ──
const WorkspaceSettings = ({ user, onUserChange }) => {
  const saved = {
    preferredAnalyticsCurrency:user?.preferredAnalyticsCurrency || '',
    convertedRevenueMixing:user?.convertedRevenueMixing !== false,
    addressNormalizationMode:user?.addressNormalizationMode || 'cosmetic',
  };
  const [draft, setDraft] = useState(saved);
  const action = useSettingsAction();
  const change = patch => setDraft(current => ({ ...current, ...patch }));
  const changed = Object.keys(saved).some(key => saved[key] !== draft[key]);

  const save = async event => {
    event.preventDefault();
    const data = await action.run(() => api('PATCH', '/api/settings', { ...draft, preferredAnalyticsCurrency:draft.preferredAnalyticsCurrency || null }), 'Saved');
    if (data) await onUserChange?.();
  };

  return (
    <form className="of-section of-stack is-narrow" onSubmit={save}>
      <OfField label="Currency in Analytics">
        <select className="of-field" value={draft.preferredAnalyticsCurrency} onChange={event => change({ preferredAnalyticsCurrency:event.target.value })}>
          <option value="">The one most orders use</option>
          {MANUAL_CURRENCY_OPTIONS.map(currency => <option key={currency.value} value={currency.value}>{currency.label}</option>)}
        </select>
      </OfField>
      <SettingsCheck checked={draft.convertedRevenueMixing} onChange={convertedRevenueMixing => change({ convertedRevenueMixing })} detail="Otherwise Analytics only counts orders in the currency above.">Convert other currencies and add them in</SettingsCheck>
      <OfField label="How names and addresses are written">
        <select className="of-field" value={draft.addressNormalizationMode} onChange={event => change({ addressNormalizationMode:event.target.value })}>
          <option value="cosmetic">Tidy capital letters and spaces</option>
          <option value="off">Exactly as the buyer typed them</option>
          <option value="standardize">In the postal format of the country</option>
        </select>
      </OfField>
      <p className="of-muted">An address that looks wrong is flagged with a suggestion. You decide.</p>
      <div className="of-inline is-wide">
        <button type="submit" className="of-btn is-primary" disabled={!changed || action.busy}>Save</button>
        {action.note}
      </div>
    </form>
  );
};

// ── Emails and invoices ──
const GmailSettings = () => {
  const { data:gmail, setData, waiting } = useSettingsData('/api/gmail/status');
  const [draft, setDraft] = useState(null);
  const action = useSettingsAction();
  const change = patch => setDraft(current => ({ ...current, ...patch }));

  useEffect(() => {
    if (!gmail) return;
    const schedule = gmail.schedule || {};
    setDraft({
      enabled:!!schedule.enabled,
      ruleId:schedule.ruleId ? String(schedule.ruleId) : '',
      recipientText:schedule.recipientText || (schedule.recipients || []).join(', '),
      subject:schedule.subject || 'Omnifill order export',
      message:schedule.message || 'Attached is the latest Omnifill CSV export for {rule}.',
      triggerType:schedule.triggerType === 'new_order' ? 'new_order' : 'interval',
      intervalMinutes:Number(schedule.intervalMinutes || 1440),
      markRouted:schedule.markRouted !== false,
      includeEmpty:!!schedule.includeEmpty,
    });
  }, [gmail]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get('gmail');
    if (!result) return;
    if (result === 'error') {
      const reason = params.get('msg');
      action.setError({
        missing_refresh_token:'Google did not allow Omnifill to send later. Connect again and accept everything it asks.',
        invalid_gmail_state:'The Google page was open for too long. Connect again.',
      }[reason] || 'Gmail was not connected. Try again.');
    }
    params.delete('gmail');
    params.delete('msg');
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
  }, []);

  if (waiting || !draft) return waiting;
  const connection = gmail.connection;

  const save = async event => {
    event.preventDefault();
    const data = await action.run(() => api('PUT', '/api/gmail/export-schedule', {
      ...draft, ruleId:draft.ruleId ? Number(draft.ruleId) : null, intervalMinutes:Number(draft.intervalMinutes) || 1440,
    }), 'Saved');
    if (data) setData(data);
  };
  const sendNow = async () => {
    const data = await action.run(
      () => api('POST', '/api/gmail/export-schedule/send-now', {}),
      result => result.skipped ? 'Nothing new to send.' : `Sent with ${ofPlural(result.rowCount, 'row')}.`,
    );
    if (data) setData(data);
  };
  const disconnect = async () => {
    const data = await action.run(() => api('DELETE', '/api/gmail/disconnect'), 'Gmail is disconnected.');
    if (data) setData(data);
  };

  if (!connection) return (
    <>
      <div className="of-inline is-wide">
        <OfButton primary disabled={!gmail.configured} onClick={() => { window.location.href = '/api/gmail/connect'; }}>Connect Gmail</OfButton>
        <span className="of-muted">{gmail.configured ? 'Batches are then sent from your own address.' : 'Gmail is not available on this server.'}</span>
      </div>
      {action.note}
    </>
  );

  return (
    <form className="of-stack" onSubmit={save}>
      <div className="of-inline is-wide">
        <span className="of-ok">Connected as {connection.email}</span>
        <OfConfirm label="Disconnect" question="Batches will stop going out by email." yes="Disconnect" disabled={action.busy} onConfirm={disconnect}/>
      </div>
      <SettingsCheck checked={draft.enabled} onChange={enabled => change({ enabled })}>Send batches by email</SettingsCheck>
      <div className="of-fields">
        <OfField label="Warehouse">
          <select className="of-field" value={draft.ruleId} onChange={event => change({ ruleId:event.target.value })}>
            <option value="">Choose one</option>
            {(gmail.rules || []).map(rule => <option key={rule.id} value={rule.id}>{rule.name}</option>)}
          </select>
        </OfField>
        <OfField label="Send to"><input className="of-field" value={draft.recipientText} placeholder="orders@warehouse.com" onChange={event => change({ recipientText:event.target.value })}/></OfField>
        <OfField label="When">
          <select className="of-field" value={draft.triggerType} onChange={event => change({ triggerType:event.target.value })}>
            <option value="interval">On a schedule</option>
            <option value="new_order">As soon as an order comes in</option>
          </select>
        </OfField>
        {draft.triggerType === 'interval' && <OfField label="Every how many minutes"><input className="of-field" type="number" min="15" max="10080" value={draft.intervalMinutes} onChange={event => change({ intervalMinutes:event.target.value })}/></OfField>}
      </div>
      <OfField label="Subject"><input className="of-field" value={draft.subject} onChange={event => change({ subject:event.target.value })}/></OfField>
      <OfField label="Message"><textarea className="of-field" rows={3} value={draft.message} onChange={event => change({ message:event.target.value })}/></OfField>
      <SettingsCheck checked={draft.markRouted} onChange={markRouted => change({ markRouted })} detail="Turn this off only for a test. The same orders would go out again.">Remember which orders were sent</SettingsCheck>
      <SettingsCheck checked={draft.includeEmpty} onChange={includeEmpty => change({ includeEmpty })}>Send an email even when there is nothing new</SettingsCheck>
      {gmail.schedule?.lastSentAt && <p className="of-muted">Last sent {settingsDate(gmail.schedule.lastSentAt)}{gmail.schedule.nextRunAt ? `, next ${settingsDate(gmail.schedule.nextRunAt)}` : ''}</p>}
      {gmail.schedule?.lastError && <p className="of-bad">The last email failed: {gmail.schedule.lastError}</p>}
      <div className="of-inline is-wide">
        <button type="submit" className="of-btn is-primary" disabled={action.busy}>Save</button>
        <OfButton disabled={action.busy || !gmail.schedule?.ruleId || !(gmail.schedule.recipientText || gmail.schedule.recipients?.length)} onClick={sendNow}>Send now</OfButton>
        {action.note}
      </div>
    </form>
  );
};

const ConfirmationEmailSettings = ({ user, onUserChange }) => {
  const { data, setData, waiting } = useSettingsData('/api/brevo/status', body => ({ connection:body.connection }));
  const [form, setForm] = useState(null);
  const action = useSettingsAction();
  const options = useSettingsAction();
  const connection = data?.connection;
  const change = patch => setForm(current => ({ ...current, ...patch }));

  useEffect(() => {
    if (!data) return;
    setForm({
      apiKey:'',
      senderName:connection?.senderName || '',
      senderEmail:connection?.senderEmail || '',
      fallbackTemplateId:connection?.fallbackTemplateId ? String(connection.fallbackTemplateId) : '',
    });
  }, [data]);

  if (waiting || !form) return waiting;

  const save = async event => {
    event.preventDefault();
    const { apiKey, ...rest } = form;
    const saved = await action.run(() => api('PUT', '/api/brevo/connection', { ...rest, ...(apiKey.trim() ? { apiKey:apiKey.trim() } : {}) }), 'Saved');
    if (saved) setData({ connection:saved.connection });
  };
  const disconnect = async () => {
    const saved = await action.run(() => api('DELETE', '/api/brevo/connection'), 'Brevo is disconnected.');
    if (saved) setData({ connection:saved.connection });
  };
  const saveOption = async patch => {
    const saved = await options.run(() => api('PATCH', '/api/settings', patch), 'Saved');
    if (saved) await onUserChange?.();
  };

  return (
    <div className="of-stack">
      <p>Buyers get an email when their order is in. It is sent through your own Brevo account, for the products where you turned it on.</p>
      {connection?.active && (
        <div className="of-inline is-wide">
          <span className="of-ok">Connected</span>
          <OfConfirm label="Disconnect" question="Buyers will stop getting these emails." yes="Disconnect" disabled={action.busy} onConfirm={disconnect}/>
        </div>
      )}
      {connection?.lastTestStatus === 'error' && connection.lastError && <p className="of-bad">The last check failed: {connection.lastError}</p>}
      <form className="of-stack" onSubmit={save}>
        <div className="of-fields">
          <OfField label="Brevo API key"><input className="of-field" type="password" autoComplete="off" value={form.apiKey} placeholder={connection?.hasApiKey ? 'Saved. Paste a new one to replace it' : 'xkeysib-'} onChange={event => change({ apiKey:event.target.value })}/></OfField>
          <OfField label="Sender name"><input className="of-field" value={form.senderName} onChange={event => change({ senderName:event.target.value })}/></OfField>
          <OfField label="Sender email"><input className="of-field" type="email" value={form.senderEmail} onChange={event => change({ senderEmail:event.target.value })}/></OfField>
          <OfField label="Template number when a product has none"><input className="of-field" type="number" min="1" value={form.fallbackTemplateId} onChange={event => change({ fallbackTemplateId:event.target.value })}/></OfField>
        </div>
        <div className="of-inline is-wide">
          <button type="submit" className="of-btn is-primary" disabled={action.busy}>Save</button>
          {connection?.hasApiKey && <OfButton disabled={action.busy} onClick={() => action.run(() => api('POST', '/api/brevo/connection/test', {}), 'The key works.')}>Test the key</OfButton>}
          {action.note}
        </div>
      </form>
      <SettingsCheck checked={user?.emailConfirmationSendAllSkus === true} disabled={options.busy} onChange={value => saveOption({ emailConfirmationSendAllSkus:value })} detail="Otherwise one email goes out, for the most valuable product.">Send one email for each product in the order</SettingsCheck>
      <SettingsCheck checked={user?.emailConfirmationBccSelf === true} disabled={options.busy} onChange={value => saveOption({ emailConfirmationBccSelf:value })}>Send me a copy of each one</SettingsCheck>
      {options.note}
      {connection?.webhookPath && (
        <div>
          <h3>Stop writing to addresses that bounce</h3>
          <p>In Brevo, open Transactional, Settings, Webhooks and add this address.</p>
          <div className="of-inline is-wide"><code className="of-code">{window.location.origin}{connection.webhookPath}</code><SettingsCopy text={`${window.location.origin}${connection.webhookPath}`}/></div>
        </div>
      )}
    </div>
  );
};

const INVOICE_TEXT_FIELDS = [
  ['businessName', 'Business name'], ['email', 'Email'], ['phone', 'Phone'],
  ['taxId', 'VAT or tax number'], ['eori', 'EORI number'], ['invoicePrefix', 'Invoice numbers start with'],
];

const InvoicePicture = ({ label, value, onChange, onError, format }) => {
  const choose = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      onChange(await resizeInvoiceImage(file, format));
    } catch (error) {
      onError(error.message);
    }
  };
  return (
    <div>
      <h3>{label}</h3>
      <div className="of-inline is-wide">
        {value && <img className="of-picture" src={value} alt={label}/>}
        <label className="of-link">{value ? 'Replace' : 'Choose a picture'}<input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={choose}/></label>
        {value && <OfLink onClick={() => onChange('')}>Remove</OfLink>}
      </div>
    </div>
  );
};

const InvoiceSettings = () => {
  const { data:invoice, setData, waiting } = useSettingsData('/api/invoice-settings', body => body.settings || {});
  const action = useSettingsAction();
  if (waiting) return waiting;
  const change = patch => setData({ ...invoice, ...patch });
  const input = (key, label, props = {}) => (
    <OfField key={key} label={label}><input className="of-field" value={invoice[key] || ''} onChange={event => change({ [key]:event.target.value })} {...props}/></OfField>
  );
  const area = (key, label, placeholder) => (
    <OfField label={label}><textarea className="of-field" rows={2} value={invoice[key] || ''} placeholder={placeholder} onChange={event => change({ [key]:event.target.value })}/></OfField>
  );

  const save = async event => {
    event.preventDefault();
    const data = await action.run(() => api('PATCH', '/api/invoice-settings', invoice), 'Saved');
    if (data?.settings) setData({ ...invoice, ...data.settings });
  };

  return (
    <form className="of-stack" onSubmit={save}>
      <div className="of-fields">{INVOICE_TEXT_FIELDS.map(([key, label]) => input(key, label, key === 'invoicePrefix' ? { maxLength:24 } : {}))}</div>
      {area('address', 'Business address', 'Street, city, postal code, country')}
      <div className="of-inline is-wide">
        <InvoicePicture label="Logo" value={invoice.logoData} onChange={logoData => change({ logoData })} onError={action.setError}/>
        <InvoicePicture label="Signature" format="png" value={invoice.signatureData} onChange={signatureData => change({ signatureData })} onError={action.setError}/>
      </div>
      <OfOpen title="For parcels that leave the EU" detail="Customs reason, Incoterm and statements">
        <div className="of-fields">
          <OfField label="Reason for export">
            <select className="of-field" value={invoice.defaultReasonExport} onChange={event => change({ defaultReasonExport:event.target.value })}>
              {COMMERCIAL_INVOICE_REASON_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </OfField>
          <OfField label="Incoterm">
            <select className="of-field" value={invoice.defaultIncoterm} onChange={event => change({ defaultIncoterm:event.target.value })}>
              <option value="">Choose for each parcel</option>
              {COMMERCIAL_INVOICE_INCOTERM_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          </OfField>
          {input('signerName', 'Who signs')}
          {input('defaultFreightStatement', 'Freight statement', { placeholder:'Freight included in DDP price' })}
        </div>
        {area('dispatchAddress', 'Goods leave from, if not your business address', 'Warehouse, street, city, postal code, country')}
        {area('vatStatement', 'VAT statement', 'Export of goods outside the EU, no VAT charged.')}
      </OfOpen>
      {area('defaultNote', 'Note at the bottom')}
      <div className="of-inline is-wide">
        <button type="submit" className="of-btn is-primary" disabled={action.busy}>Save</button>
        {action.note}
      </div>
    </form>
  );
};

const DocumentSettings = ({ user, onUserChange, startOpen }) => (
  <section className="of-section">
    <OfOpen Icon={Mail} title="Batches by email" detail="Files for a warehouse, sent from your Gmail" startOpen={startOpen === 'integrations'}><GmailSettings/></OfOpen>
    <OfOpen Icon={CircleCheck} title="Order confirmations" detail="Emails to your buyers"><ConfirmationEmailSettings user={user} onUserChange={onUserChange}/></OfOpen>
    <OfOpen Icon={FileText} title="Invoices" detail="Your details, logo and customs text" startOpen={startOpen === 'invoices'}><InvoiceSettings/></OfOpen>
  </section>
);

// ── AI and API ──
const OpsAgentMemorySettings = () => {
  const { data:memories, setData, waiting } = useSettingsData('/api/assistant/memories', body => body.memories || []);
  const [category, setCategory] = useState('warehouses');
  const [content, setContent] = useState('');
  const action = useSettingsAction();

  const save = async event => {
    event.preventDefault();
    const data = await action.run(() => api('POST', '/api/assistant/memories', { category, content:content.trim() }), 'Remembered');
    if (!data) return;
    setContent('');
    if (Array.isArray(data.memories)) setData(data.memories);
  };
  const forget = async id => {
    const data = await action.run(() => api('DELETE', `/api/assistant/memories/${id}`), 'Forgotten');
    if (data) setData(Array.isArray(data.memories) ? data.memories : memories.filter(memory => memory.id !== id));
  };

  return (
    <div className="of-stack">
      <p>How your business ships, so you do not have to repeat it. Names, addresses and order numbers of your buyers are never kept here.</p>
      <form className="of-inline is-wide" onSubmit={save}>
        <select className="of-field is-medium" aria-label="About" value={category} onChange={event => setCategory(event.target.value)}>
          {OPS_MEMORY_CATEGORIES_SETTINGS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <input className="of-field is-grow" maxLength={280} aria-label="What to remember" placeholder="EU orders go to the Berlin warehouse" value={content} onChange={event => setContent(event.target.value)}/>
        <button type="submit" className="of-btn" disabled={!content.trim() || action.busy}>Add</button>
      </form>
      {action.note}
      {waiting}
      {memories?.map(memory => (
        <OfRow key={memory.id} compact title={memory.content} detail={(OPS_MEMORY_CATEGORIES_SETTINGS.find(([id]) => id === memory.category) || [])[1] || memory.category}>
          <OfLink disabled={action.busy} onClick={() => forget(memory.id)}>Forget</OfLink>
        </OfRow>
      ))}
    </div>
  );
};

const agentConnectionSnippets = (token, url) => {
  const auth = `Bearer ${token}`;
  return [
    ['Claude Code', 'Run this in a terminal.', `claude mcp add --transport http --scope user omnifill ${url} --header "Authorization: ${auth}"`],
    ['Claude Desktop', 'Add this to claude_desktop_config.json and restart Claude.', JSON.stringify({ mcpServers:{ omnifill:{ command:'npx', args:['-y', 'mcp-remote', url, '--header', 'Authorization:${OMNIFILL_AUTH}'], env:{ OMNIFILL_AUTH:auth } } } }, null, 2)],
    ['Cursor, VS Code and others', 'For any app that takes an MCP address with headers.', JSON.stringify({ mcpServers:{ omnifill:{ url, headers:{ Authorization:auth } } } }, null, 2)],
  ];
};

const AgentPermissions = ({ agents, setAgents }) => {
  const { settings, scopeCatalog = [], writesToday = 0 } = agents;
  const [draft, setDraft] = useState({
    requireApproval:settings.requireApproval !== false,
    maxActionsPerDay:settings.maxActionsPerDay || 200,
    allowedScopes:settings.allowedScopes || [],
    scopePolicies:settings.scopePolicies || {},
  });
  const action = useSettingsAction();
  const levelOf = id => !draft.allowedScopes.includes(id) ? 'off' : draft.scopePolicies[id] === 'auto' ? 'auto' : 'approve';
  const setLevel = (id, level) => setDraft(current => ({
    ...current,
    allowedScopes:level === 'off' ? current.allowedScopes.filter(scope => scope !== id) : [...new Set([...current.allowedScopes, id])],
    scopePolicies:level === 'off' ? current.scopePolicies : { ...current.scopePolicies, [id]:level },
  }));

  const save = async event => {
    event.preventDefault();
    const data = await action.run(() => api('PATCH', '/api/agent-interface/settings', { ...draft, enabled:settings.enabled }), 'Saved');
    if (data) setAgents(data);
  };

  return (
    <form className="of-stack" onSubmit={save}>
      <div>
        <h3>What they may see</h3>
        <div className="of-checks is-wide">
          {scopeCatalog.filter(scope => scope.access === 'read').map(scope => (
            <SettingsCheck key={scope.id} checked={levelOf(scope.id) !== 'off'} detail={scope.detail} onChange={on => setLevel(scope.id, on ? 'auto' : 'off')}>{scope.label}</SettingsCheck>
          ))}
        </div>
      </div>
      <div>
        <h3>What they may do</h3>
        {scopeCatalog.filter(scope => scope.access !== 'read').map(scope => (
          <OfRow key={scope.id} compact title={scope.label} detail={scope.detail}>
            <select className="of-field is-medium" aria-label={scope.label} value={levelOf(scope.id)} onChange={event => setLevel(scope.id, event.target.value)}>
              <option value="off">Not allowed</option>
              <option value="approve">Ask me first</option>
              <option value="auto">Allowed</option>
            </select>
          </OfRow>
        ))}
      </div>
      <OfField label={`Most changes in one day, ${writesToday} so far today`}>
        <input className="of-field is-number" type="number" min="1" max="5000" value={draft.maxActionsPerDay} onChange={event => setDraft(current => ({ ...current, maxActionsPerDay:event.target.value }))}/>
      </OfField>
      <div className="of-inline is-wide">
        <button type="submit" className="of-btn is-primary" disabled={action.busy}>Save</button>
        {action.note}
      </div>
    </form>
  );
};

const AgentConnections = ({ agents, setAgents }) => {
  const url = agents.mcp?.url || `${window.location.origin}/api/mcp`;
  const allowed = agents.settings.allowedScopes || [];
  const scopes = (agents.scopeCatalog || []).filter(scope => allowed.includes(scope.id));
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState(allowed);
  const [created, setCreated] = useState(null);
  const action = useSettingsAction();
  const connections = (agents.tokens || []).filter(token => token.status === 'active');
  const labelOf = id => (agents.scopeCatalog || []).find(scope => scope.id === id)?.label || id;

  const toggle = async enabled => {
    const { requireApproval, maxActionsPerDay, allowedScopes, scopePolicies } = agents.settings;
    const data = await action.run(
      () => api('PATCH', '/api/agent-interface/settings', { enabled, requireApproval, maxActionsPerDay, allowedScopes, scopePolicies }),
      enabled ? 'Your AI apps can connect.' : 'Every connection is refused now.',
    );
    if (data) setAgents(data);
  };
  const create = async event => {
    event.preventDefault();
    setCreated(null);
    const data = await action.run(() => api('POST', '/api/agent-interface/tokens', { name, scopes:chosen.filter(id => allowed.includes(id)) }));
    if (!data) return;
    setAgents(data);
    setCreated(data.createdToken || null);
    setName('');
  };
  const remove = async id => {
    const data = await action.run(() => api('DELETE', `/api/agent-interface/tokens/${id}`), 'Removed');
    if (data) setAgents(data);
  };

  return (
    <div className="of-stack">
      <SettingsCheck checked={agents.settings.enabled} disabled={action.busy} onChange={toggle}>Let Claude, Codex and other AI apps use this workspace</SettingsCheck>
      <div>
        <h3>In Claude, add a custom connector with this address and sign in</h3>
        <div className="of-inline is-wide"><code className="of-code">{url}</code><SettingsCopy text={url}/></div>
      </div>
      {connections.length > 0 && (
        <div>
          {connections.map(token => (
            <OfRow key={token.id} compact title={token.name} detail={`${token.scopes.map(labelOf).join(', ')}. Last used ${settingsDate(token.lastUsedAt)}`}>
              <OfConfirm label="Remove" question="It stops working right away." yes="Remove" disabled={action.busy} onConfirm={() => remove(token.id)}/>
            </OfRow>
          ))}
        </div>
      )}
      <OfOpen title="Connect an app that needs a key">
        <form className="of-stack" onSubmit={create}>
          <OfField label="Name"><input className="of-field is-medium" value={name} placeholder="Claude Code" onChange={event => setName(event.target.value)}/></OfField>
          <div className="of-checks">
            {scopes.map(scope => (
              <SettingsCheck key={scope.id} checked={chosen.includes(scope.id)} onChange={on => setChosen(current => on ? [...current, scope.id] : current.filter(id => id !== scope.id))}>{scope.label}</SettingsCheck>
            ))}
          </div>
          <div><button type="submit" className="of-btn is-primary" disabled={action.busy || !name.trim() || !chosen.length}>Create key</button></div>
        </form>
        {created?.token && (
          <div className="of-stack">
            <p className="of-ok">{created.name} is ready. Copy the key now, it is shown only once.</p>
            <div className="of-inline is-wide"><code className="of-code">{created.token}</code><SettingsCopy text={created.token}/></div>
            {agentConnectionSnippets(created.token, url).map(([app, hint, text]) => (
              <div key={app}>
                <h3>{app}</h3>
                <p className="of-muted">{hint}</p>
                <pre className="of-code">{text}</pre>
                <SettingsCopy text={text}/>
              </div>
            ))}
          </div>
        )}
      </OfOpen>
      {action.note}
    </div>
  );
};

const agentRequestOutcome = request => {
  if (['rejected', 'cancelled'].includes(request.status)) return ['of-muted', request.status === 'rejected' ? 'You said no' : 'Cancelled'];
  if (request.executionStatus === 'failed') return ['of-bad', 'Failed'];
  if (request.executionStatus === 'succeeded') return ['of-ok', 'Done'];
  return ['of-warn', 'In progress'];
};

const AgentRequestDetails = ({ request }) => (
  <>
    {request.payload && Object.keys(request.payload).length > 0 && <pre className="of-code">{JSON.stringify(request.payload, null, 2)}</pre>}
    {request.resultPreview && <pre className="of-code">{request.resultPreview}</pre>}
    {request.reviewNote && <p className="of-muted">{request.reviewNote}</p>}
  </>
);

const AgentWaiting = ({ agents, setAgents }) => {
  const action = useSettingsAction();
  const requests = agents.requests || [];
  const waiting = requests.filter(request => request.status === 'pending');

  const review = async (id, decision) => {
    const data = await action.run(() => api('POST', `/api/agent-interface/requests/${id}/review`, { decision }), decision === 'approve' ? 'Done' : 'Declined');
    if (!data) return;
    setAgents(data);
    if (data.execution && !data.execution.ok) action.setError(`You approved it, but it failed: ${data.execution.error || 'unknown error'}`);
  };

  return (
    <>
      {waiting.length > 0 && (
        <section className="of-section">
          <h2>Waiting for your yes</h2>
          {waiting.map(request => (
            <OfOpen key={request.id} title={request.summary || request.actionLabel} detail={`${request.agentName}, ${settingsDate(request.requestedAt)}`} startOpen>
              <AgentRequestDetails request={request}/>
              <div className="of-inline is-wide">
                <OfButton primary disabled={action.busy} onClick={() => review(request.id, 'approve')}>Do it</OfButton>
                <OfButton disabled={action.busy} onClick={() => review(request.id, 'reject')}>No</OfButton>
              </div>
            </OfOpen>
          ))}
        </section>
      )}
      {action.note}
    </>
  );
};

const RECENT_AGENT_ACTIONS = 3;
const AgentHistory = ({ requests = [] }) => {
  const [all, setAll] = useState(false);
  const past = requests.filter(request => request.status !== 'pending').slice(0, 50);
  if (!past.length) return null;
  return (
    <section className="of-section">
      <h2>What AI apps did</h2>
      {past.slice(0, all ? past.length : RECENT_AGENT_ACTIONS).map(request => {
        const [tone, word] = agentRequestOutcome(request);
        return (
          <OfOpen key={request.id} title={request.summary || request.actionLabel} detail={`${request.agentName}, ${settingsDate(request.executedAt || request.reviewedAt || request.requestedAt)}`} aside={<span className={tone}>{word}</span>}>
            <AgentRequestDetails request={request}/>
          </OfOpen>
        );
      })}
      {past.length > RECENT_AGENT_ACTIONS && (
        <div className="of-inline is-wide"><OfLink onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${past.length}`}</OfLink></div>
      )}
    </section>
  );
};

const ApiKeySettings = () => {
  const { data:keys, load, waiting } = useSettingsData('/api/keys', body => (Array.isArray(body) ? body.filter(key => key.status === 'active') : []));
  const [name, setName] = useState('');
  const [abilities, setAbilities] = useState(['products', 'stock']);
  const [created, setCreated] = useState(null);
  const action = useSettingsAction();
  const flip = (list, id, on) => on ? [...list, id] : list.filter(item => item !== id);

  const create = async event => {
    event.preventDefault();
    const data = await action.run(() => api('POST', '/api/keys', { name, capabilities:abilities }));
    if (!data) return;
    setCreated(data);
    setName('');
    await load();
  };
  const update = async (key, capabilities) => {
    if (await action.run(() => api('PATCH', `/api/keys/${key.id}`, { capabilities }), 'Saved')) await load();
  };
  const remove = async key => {
    setCreated(null);
    if (await action.run(() => api('DELETE', `/api/keys/${key.id}`), 'Removed')) await load();
  };

  return (
    <div className="of-stack">
      <p>Show live stock on your own site or read products from a script. These keys can only read. <a href="https://omnifill.net/docs#api" target="_blank" rel="noreferrer">How to use them</a></p>
      <form className="of-inline is-wide" onSubmit={create}>
        <input className="of-field is-medium" aria-label="Key name" placeholder="Stock on my site" value={name} onChange={event => setName(event.target.value)}/>
        {API_KEY_ABILITIES.map(([id, label]) => <SettingsCheck key={id} checked={abilities.includes(id)} onChange={on => setAbilities(flip(abilities, id, on))}>{label}</SettingsCheck>)}
        <button type="submit" className="of-btn" disabled={action.busy || !name.trim()}>Create key</button>
      </form>
      {created?.key && (
        <div>
          <p className="of-ok">Copy this key now, it is shown only once.</p>
          <div className="of-inline is-wide"><code className="of-code">{created.key}</code><SettingsCopy text={created.key}/></div>
        </div>
      )}
      {action.note}
      {waiting}
      {keys?.map(key => (
        <OfRow key={key.id} compact title={key.name} detail={`${key.keyPrefix}..., last used ${settingsDate(key.lastUsedAt)}`}>
          {API_KEY_ABILITIES.map(([id, label]) => <SettingsCheck key={id} checked={(key.capabilities || []).includes(id)} disabled={action.busy} onChange={on => update(key, flip(key.capabilities || [], id, on))}>{label}</SettingsCheck>)}
          <OfConfirm label="Remove" question="Whatever uses it stops working." yes="Remove" disabled={action.busy} onConfirm={() => remove(key)}/>
        </OfRow>
      ))}
    </div>
  );
};

const OpsAgentUsage = () => {
  const { data:usage, waiting } = useSettingsData('/api/assistant/usage', body => body.usage || {});
  if (waiting) return waiting;
  const percent = usage.budgetMicros > 0 ? Math.min(100, (Number(usage.usedMicros || 0) / usage.budgetMicros) * 100) : 0;
  return (
    <p className={`of-usage ${percent >= 90 ? 'of-bad' : percent >= 70 ? 'of-warn' : 'of-muted'}`}>
      Ops Agent has used {percent > 0 && percent < 1 ? 'less than 1%' : `${Math.round(percent)}%`} of this week’s allowance.{usage.resetAt && ` It starts again on ${ofDate(usage.resetAt)}.`}
    </p>
  );
};

const AiSettings = ({ startOpen }) => {
  const { data:agents, setData:setAgents, waiting } = useSettingsData('/api/agent-interface');
  return (
    <>
      {waiting}
      {agents && <AgentWaiting agents={agents} setAgents={setAgents}/>}
      <section className="of-section">
        <h2>Setup</h2>
        {agents && (
          <>
            <OfOpen Icon={Zap} title="Your own AI apps" detail={agents.settings.enabled ? 'On' : 'Off'} startOpen={startOpen === 'agent'}><AgentConnections agents={agents} setAgents={setAgents}/></OfOpen>
            <OfOpen Icon={ShieldCheck} title="What AI may do alone" detail="And what needs your yes"><AgentPermissions agents={agents} setAgents={setAgents}/></OfOpen>
          </>
        )}
        <OfOpen Icon={BookOpen} title="What Ops Agent remembers" detail="Facts it uses in every chat"><OpsAgentMemorySettings/></OfOpen>
        <OfOpen Icon={KeyRound} title="API keys" detail="For your own site or scripts" startOpen={startOpen === 'apikeys'}><ApiKeySettings/></OfOpen>
        <OpsAgentUsage/>
      </section>
      {agents && <AgentHistory requests={agents.requests}/>}
    </>
  );
};

// ── Plan ──
const planStatus = user => {
  const plan = user?.plan || {};
  const subscription = user?.subscription;
  const until = subscription?.currentPeriodEnd ? ofDate(subscription.currentPeriodEnd) : '';
  if (plan.plan === 'free') {
    const limit = Number(plan.orderLimit || 0);
    return { name:'Free', detail:limit ? `${Number(plan.ordersUsed || 0)} of ${limit} orders used this month` : '' };
  }
  if (subscription?.plan === 'referred') return { name:'Pro', detail:'Included through your warehouse' };
  if (subscription?.plan === 'custom' && subscription.currentPeriodEnd === '2099-12-31') return { name:'Pro', detail:'Yours for good' };
  if (subscription?.status === 'trialing') return { name:'Pro, free trial', detail:until && `Until ${until}` };
  if (subscription?.status === 'past_due') return { name:'Pro', detail:'The last payment did not go through', bad:true };
  if (subscription?.status === 'active') return { name:'Pro', detail:until && `Renews on ${until}` };
  return { name:'No plan', detail:until && `Ended on ${until}` };
};

const PlanSettings = ({ user }) => {
  const action = useSettingsAction();
  const status = planStatus(user);
  const onPro = status.name.startsWith('Pro');
  const openPage = async (path, body) => {
    const data = await action.run(() => api('POST', path, body));
    if (data?.url) window.location.href = data.url;
    else if (data) action.setError('The payment page could not open. Try again.');
  };
  return (
    <section className="of-section">
      <OfRow title={status.name} detail={status.bad ? '' : status.detail}>
        {status.bad && <span className="of-bad">{status.detail}</span>}
        {onPro && user?.subscription?.canManageBilling && <OfButton disabled={action.busy} onClick={() => openPage('/api/billing/portal')}>Invoices and payment</OfButton>}
      </OfRow>
      {!onPro && (
        <OfRow title="Pro" detail="Unlimited orders and automatic sending. Free for the first 14 days.">
          <OfButton disabled={action.busy} onClick={() => openPage('/api/billing/checkout', { plan:'monthly' })}>$29 a month</OfButton>
          <OfButton primary disabled={action.busy} onClick={() => openPage('/api/billing/checkout', { plan:'yearly' })}>$290 a year</OfButton>
        </OfRow>
      )}
      <OfRow title="Bigger operation?" detail="Help with the setup, faster answers and custom connections.">
        <a className="of-link" href="https://omnifill.net/enterprise">Talk to us</a>
      </OfRow>
      {action.note}
    </section>
  );
};

const SettingsScreen = ({ user, onUserChange, onNavigate }) => {
  const [requested] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    let page = params.get('gmail') ? 'integrations' : params.get('billing') ? 'billing' : params.get('tab') || '';
    try {
      page = sessionStorage.getItem('omnifill_settings_page') || page;
      sessionStorage.removeItem('omnifill_settings_page');
    } catch {}
    return page;
  });
  const [tab, setTab] = useState(() => {
    const id = SETTINGS_TAB_FOR_PAGE[requested] || requested;
    return SETTINGS_TABS.some(item => item.id === id) ? id : 'account';
  });

  return (
    <OfPage>
      <OfHead title="Settings"/>
      <OfTabs label="Settings" tabs={SETTINGS_TABS} active={tab} onChange={setTab}/>
      {tab === 'account' && <AccountSettings user={user} onUserChange={onUserChange} onNavigate={onNavigate}/>}
      {tab === 'workspace' && <WorkspaceSettings user={user} onUserChange={onUserChange}/>}
      {tab === 'documents' && <DocumentSettings user={user} onUserChange={onUserChange} startOpen={requested}/>}
      {tab === 'ai' && <AiSettings startOpen={requested}/>}
      {tab === 'plan' && <PlanSettings user={user}/>}
    </OfPage>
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
const fillDailyAnalytics = (rows = [], range = 'all', applied = null) => {
  const byDate = new Map(rows.map(r => [r.date, r]));
  const dates = rows.map(r => parseIsoDay(r.date)).filter(Boolean).sort((a, b) => a - b);
  if (range === 'all' && dates.length === 0) return [];

  const today = new Date();
  let start;
  let end;
  if (range === 'custom' && applied?.from && applied?.to) {
    start = parseIsoDay(applied.from);
    end = parseIsoDay(applied.to);
  } else if (range !== 'all') {
    end = parseIsoDay(isoDate(today));
    start = addDays(end, -Number(range || 0));
  } else {
    start = dates[0];
    end = dates[dates.length - 1];
  }
  if (!start || !end || start > end) return rows;

  const filled = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const date = isoDate(d);
    const row = byDate.get(date);
    filled.push({ date, count: Number(row?.count || 0), revenue: Number(row?.revenue || 0) });
  }
  return filled;
};

const GOOGLE_MAPS_AUTH_FAILURE_EVENT = 'omnifill-google-maps-auth-failure';
let googleMapsLoadPromise = null;
const loadGoogleMaps = apiKey => {
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (!apiKey) return Promise.reject(new Error('Google Maps is not configured.'));
  if (!googleMapsLoadPromise) {
    googleMapsLoadPromise = new Promise((resolve, reject) => {
      const callbackName = '__omnifillGoogleMapsReady';
      const script = document.createElement('script');
      const query = new URLSearchParams({
        key:apiKey,
        v:'weekly',
        loading:'async',
        callback:callbackName,
      });
      window.gm_authFailure = () => {
        window.dispatchEvent(new CustomEvent(GOOGLE_MAPS_AUTH_FAILURE_EVENT));
      };
      window[callbackName] = () => {
        delete window[callbackName];
        resolve(window.google.maps);
      };
      script.id = 'google-maps-loader';
      script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
      script.async = true;
      script.onerror = () => {
        delete window[callbackName];
        googleMapsLoadPromise = null;
        reject(new Error('Google Maps could not be loaded.'));
      };
      document.head.appendChild(script);
    });
  }
  return googleMapsLoadPromise;
};
