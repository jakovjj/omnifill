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
  billing:'plan', assistant:'ai', agent:'ai', auditlog:'ai', permissions:'ai', apikeys:'api',
};
const SETTINGS_TABS = [
  { id:'account', label:'Account', Icon:UserCircle },
  { id:'workspace', label:'Workspace', Icon:Store },
  { id:'documents', label:'Emails and invoices', Icon:Mail },
  { id:'ai', label:'AI', Icon:OpsAgentIcon },
  { id:'api', label:'API', Icon:Code },
  { id:'plan', label:'Plan', Icon:CreditCard },
];

const settingsDate = value => {
  if (!value) return 'never';
  const text = String(value);
  const date = new Date(text.includes('T') ? text : `${text.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return text;
  return date.toLocaleString('en-GB', { day:'numeric', month:'short', ...(date.getFullYear() === new Date().getFullYear() ? {} : { year:'numeric' }), hour:'2-digit', minute:'2-digit' });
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
      setState({ busy:false, error:data.error || 'That did not work. Try again.', done:'' });
      return null;
    }
    setState({ busy:false, error:'', done:typeof done === 'function' ? done(data) : done || '' });
    return data;
  };
  const note = state.error
    ? <p className="of-bad" role="alert">{state.error}</p>
    : state.done ? <p className="of-ok" role="status">{state.done}</p> : null;
  return { run, note, error:state.error, busy:state.busy, setError:error => setState({ busy:false, error, done:'' }) };
};

// Loads one settings document and hands back a way to replace it.
const useSettingsData = (path, pick = data => data) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = async () => {
    try {
      const { ok, data:body } = await api('GET', path);
      if (ok) setData(pick(body));
      else setError(body?.error || 'This could not be loaded. Reload the page.');
    } catch {
      setError('This could not be loaded. Reload the page.');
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
        <OfRow Icon={Mail} title="Email" detail={user?.email && <OfCopy>{user.email}</OfCopy>}>
          <span className={user?.emailVerified ? 'of-ok' : 'of-warn'}>{user?.emailVerified ? 'Confirmed' : 'Not confirmed'}</span>
        </OfRow>
        <OfRow Icon={KeyRound} title="Password" detail={user?.passwordConfigured ? 'You can sign in with your email and password.' : 'You sign in with Google.'}/>
        <TwoFactorSettingsPanel user={user} onUserChange={onUserChange}/>
      </section>
      <section className="of-section">
        <h2>Your data</h2>
        <OfRow Icon={Trash2} title="Delete your account" detail="We check that it is really you, then delete your account and its orders.">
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
        <OfButton primary type="submit" disabled={!changed || action.busy}>Save</OfButton>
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
        <OfButton primary type="submit" disabled={action.busy}>Save</OfButton>
        <OfButton disabled={action.busy || !gmail.schedule?.ruleId || !(gmail.schedule.recipientText || gmail.schedule.recipients?.length)} onClick={sendNow}>Send now</OfButton>
        {action.note}
      </div>
    </form>
  );
};

const BREVO_KEYS_PAGE = 'https://app.brevo.com/settings/keys/api';
const BREVO_IP_PAGE = 'https://app.brevo.com/security/authorised_ips';

const BrevoForm = ({ connection, action, onSaved, onCancel, onDisconnect }) => {
  const [form, setForm] = useState({
    apiKey:'',
    senderName:connection?.senderName || '',
    senderEmail:connection?.senderEmail || '',
    fallbackTemplateId:connection?.fallbackTemplateId ? String(connection.fallbackTemplateId) : '',
  });
  const input = (key, label, props) => (
    <OfField label={label}><input className="of-field" value={form[key]} onChange={event => setForm(current => ({ ...current, [key]:event.target.value }))} {...props}/></OfField>
  );
  const save = async event => {
    event.preventDefault();
    const { apiKey, ...rest } = form;
    const saved = await action.run(() => api('PUT', '/api/brevo/connection', { ...rest, ...(apiKey.trim() ? { apiKey:apiKey.trim() } : {}) }), 'Saved');
    if (saved) onSaved(saved.connection);
  };
  return (
    <form className="of-stack of-brevo-form" onSubmit={save}>
      <div className="of-fields is-two">
        {input('senderName', 'Sender name', { required:true, placeholder:'Your shop' })}
        {input('senderEmail', 'Sender email', { type:'email', required:true, placeholder:'orders@yourshop.com' })}
        {input('apiKey', 'Brevo API key', { type:'password', autoComplete:'off', required:!connection?.hasApiKey, placeholder:connection?.hasApiKey ? 'Saved. Paste a new key to replace it' : 'xkeysib-' })}
        {input('fallbackTemplateId', 'Default template number', { type:'number', min:'1', placeholder:'Optional' })}
      </div>
      <p className="of-muted">Create a key under <a href={BREVO_KEYS_PAGE} target="_blank" rel="noreferrer">API keys in Brevo</a>. The default template is used for products without their own.</p>
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={action.busy}>{connection?.active ? 'Save' : 'Connect Brevo'}</OfButton>
        {onCancel && <OfLink onClick={onCancel}>Cancel</OfLink>}
        {onDisconnect && <OfConfirm label="Disconnect" question="Buyers will stop getting emails." yes="Disconnect" disabled={action.busy} onConfirm={onDisconnect}/>}
      </div>
    </form>
  );
};

// Off until the seller turns it on. Works without a template.
const TrackingEmailSettings = ({ tracking, onSaved }) => {
  const [template, setTemplate] = useState(tracking.templateId ? String(tracking.templateId) : '');
  const action = useSettingsAction();
  const save = async (patch, next, text) => { if (await action.run(() => api('PATCH', '/api/settings', patch), text)) onSaved(next); };
  const counts = [
    tracking.sent > 0 && `${ofPlural(tracking.sent, 'order')} emailed, the last one ${settingsDate(tracking.lastAt)}`,
    tracking.waiting > 0 && `${tracking.waiting} waiting`,
    tracking.failed > 0 && `${tracking.failed} failed`,
  ].filter(Boolean).join(', ');
  return (
    <>
      <RulesToggle title="Tracking number" detail={tracking.on ? `Buyers get an email when their order gets a tracking number.${counts ? ` ${counts}.` : ''}` : 'Email buyers when their order gets a tracking number. Leave it off if your shop already does this.'} checked={tracking.on} onChange={value => save({ trackingEmail:value }, { on:value })}/>
      {tracking.on && (
        <OfRow title="Tracking number template" detail="The number of a Brevo template. Leave it empty to use Omnifill’s short email in English.">
          <input className="of-field" style={{ width:110 }} type="number" min="1" step="1" aria-label="Brevo template number for tracking numbers" placeholder="Optional" value={template} onChange={event => setTemplate(event.target.value)}/>
          {template !== (tracking.templateId ? String(tracking.templateId) : '')
            ? <OfButton primary disabled={action.busy} onClick={() => save({ trackingEmailTemplateId:template }, { templateId:Number(template) || null }, 'Saved')}>Save</OfButton>
            : <OfButton disabled={action.busy} onClick={() => action.run(() => api('POST', '/api/brevo/tracking-email/test', {}), 'Sent. Check your inbox.')}>Send me a test</OfButton>}
        </OfRow>
      )}
      {action.note && <div className="of-brevo-note">{action.note}</div>}
    </>
  );
};

const ConfirmationEmailSettings = ({ user, onUserChange, onNavigate }) => {
  const { data, setData, waiting } = useSettingsData('/api/brevo/status');
  const [editing, setEditing] = useState(false);
  const action = useSettingsAction();
  const options = useSettingsAction();
  if (waiting) return waiting;

  const { connection, waitingEmails = 0, products = {}, sent = {}, tracking = {} } = data;
  const showConnection = next => { setData(current => ({ ...current, connection:next })); setEditing(false); };
  const testConnection = async () => {
    const works = await action.run(() => api('POST', '/api/brevo/connection/test', {}), waitingEmails ? 'Brevo accepts Omnifill again. The waiting emails are being sent.' : 'Connection verified.');
    setData(current => ({
      ...current,
      waitingEmails:works ? 0 : current.waitingEmails,
      connection:works ? works.connection : { ...current.connection, lastTestStatus:'error', lastError:null },
    }));
  };
  const disconnect = async () => {
    const saved = await action.run(() => api('DELETE', '/api/brevo/connection'), 'Brevo is disconnected.');
    if (saved) showConnection(saved.connection);
  };
  const saveOption = async patch => {
    const saved = await options.run(() => api('PATCH', '/api/settings', patch));
    if (saved) await onUserChange?.();
  };

  if (!connection?.active) return (
    <>
      <p>Email buyers automatically when their order arrives, and when it gets a tracking number. Emails go out from your own Brevo account, with your sender and your templates. <a href="https://omnifill.net/docs#order-emails" target="_blank" rel="noreferrer">How to set it up</a></p>
      <BrevoForm connection={connection} action={action} onSaved={showConnection}/>
      {action.note}
    </>
  );

  const failed = connection.lastTestStatus === 'error';
  const checked = connection.lastTestedAt && !failed ? `. Checked ${settingsDate(connection.lastTestedAt)}` : '';
  return (
    <div>
      <OfRow title="Brevo account" detail={`Sends as ${connection.senderName}, ${connection.senderEmail}${checked}`}>
        <span className={`of-status ${waitingEmails ? 'is-review' : failed ? 'is-failed' : 'is-ready'}`}>{waitingEmails ? 'Blocked by Brevo' : failed ? 'Not working' : 'Connected'}</span>
        <OfLink aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close' : 'Edit'}</OfLink>
        <OfButton disabled={action.busy} onClick={testConnection}>Test connection</OfButton>
      </OfRow>
      {waitingEmails > 0 && action.error.startsWith('Brevo is blocking')
        ? <p className="of-brevo-note of-bad" role="alert">Brevo is still blocking Omnifill.</p>
        : action.note && <div className="of-brevo-note">{action.note}</div>}
      {failed && !waitingEmails && !action.note && connection.lastError && <p className="of-brevo-note of-bad">{connection.lastError}</p>}
      {waitingEmails > 0 && (
        <p className="of-brevo-note"><strong>{ofPlural(waitingEmails, 'email')} waiting.</strong> In Brevo, open <a href={BREVO_IP_PAGE} target="_blank" rel="noreferrer">Authorized IPs</a> and turn off blocking for API keys. Then choose Test connection to send them. Emails that wait longer than 3 days are not sent.</p>
      )}
      {editing && <BrevoForm connection={connection} action={action} onSaved={showConnection} onCancel={() => setEditing(false)} onDisconnect={disconnect}/>}
      <OfRow title="Order confirmations" detail={products.on ? `On for ${products.on} of ${ofPlural(products.total, 'product')}` : 'No product sends a confirmation yet. Turn it on when you edit a product.'}>
        <OfLink onClick={() => onNavigate?.('products')}>Open Products</OfLink>
      </OfRow>
      <OfRow title="Confirmations sent" detail={sent.total ? `${ofPlural(sent.total, 'email')}, last one ${settingsDate(sent.lastAt)}` : 'The first one goes out with your next order.'}/>
      <RulesToggle title="One email per product" detail="When off, an order gets one email, for its most valuable product." checked={user?.emailConfirmationSendAllSkus === true} onChange={value => saveOption({ emailConfirmationSendAllSkus:value })}/>
      <RulesToggle title="Send me a copy" detail={`Every confirmation also goes to ${user?.email || 'your account email'}.`} checked={user?.emailConfirmationBccSelf === true} onChange={value => saveOption({ emailConfirmationBccSelf:value })}/>
      {options.note && <div className="of-brevo-note">{options.note}</div>}
      <TrackingEmailSettings tracking={tracking} onSaved={patch => setData(current => ({ ...current, tracking:{ ...current.tracking, ...patch } }))}/>
      {connection.webhookPath && (
        <OfRow title="Report undelivered emails" detail="In Brevo, open Transactional, Settings, Webhooks and add this address. Orders with a bounced email will then need a fix.">
          <SettingsCopy text={`${window.location.origin}${connection.webhookPath}`} label="Copy address"/>
        </OfRow>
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
      <p className="of-muted">You need an EORI number when goods leave the EU or the UK. Some carriers also ask for it on parcels sent into the EU.</p>
      {area('address', 'Business address', 'Street, city, postal code, country')}
      <div className="of-inline is-wide">
        <InvoicePicture label="Logo" value={invoice.logoData} onChange={logoData => change({ logoData })} onError={action.setError}/>
        <InvoicePicture label="Signature" format="png" value={invoice.signatureData} onChange={signatureData => change({ signatureData })} onError={action.setError}/>
      </div>
      <OfOpen title="Customs details" detail="Reason for export, Incoterm and statements">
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
        {area('vatStatement', 'VAT statement', 'For example: Export, no VAT charged.')}
      </OfOpen>
      {area('defaultNote', 'Note at the bottom')}
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={action.busy}>Save</OfButton>
        {action.note}
      </div>
    </form>
  );
};

const DocumentSettings = ({ user, onUserChange, onNavigate, startOpen }) => (
  <section className="of-section">
    <OfOpen Icon={Mail} title="Batches by email" detail="Files for a warehouse, sent from your Gmail" startOpen={startOpen === 'integrations'}><GmailSettings/></OfOpen>
    <OfOpen Icon={Send} title="Emails to buyers" detail="Order confirmations and tracking numbers"><ConfirmationEmailSettings user={user} onUserChange={onUserChange} onNavigate={onNavigate}/></OfOpen>
    <OfOpen Icon={FileText} title="Invoices" detail="Your details, logo and customs text" startOpen={startOpen === 'invoices'}><InvoiceSettings/></OfOpen>
  </section>
);

// ── AI ──
const OPS_ANSWER_LENGTHS = [['short', 'Short'], ['normal', 'Normal'], ['detailed', 'Detailed']];

const OpsAgentChatSettings = ({ settings, action, save }) => {
  const toggle = (key, title, detail, Icon) => (
    <OfRow key={key} Icon={Icon} title={title} detail={detail}>
      <label className="of-check"><input type="checkbox" aria-label={title} checked={settings[key]} disabled={action.busy} onChange={event => save({ [key]:event.target.checked })}/>{settings[key] ? 'On' : 'Off'}</label>
    </OfRow>
  );
  return (
    <>
      {toggle('suggestions', 'Suggest what to ask next', 'The blue buttons under an answer', MessageSquare)}
      {toggle('steps', 'Show the steps it took', 'The small labels above an answer, such as Checked orders', CircleCheck)}
      <OfRow Icon={FileText} title="Length of answers" detail="How much Ops Agent writes back">
        <select className="of-field" style={{ width:120 }} aria-label="Length of answers" value={settings.answerLength} disabled={action.busy} onChange={event => save({ answerLength:event.target.value })}>
          {OPS_ANSWER_LENGTHS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </OfRow>
    </>
  );
};

const OpsAgentMemorySettings = ({ settings, busy, onSave }) => {
  const { data:memories, setData, waiting } = useSettingsData('/api/assistant/memories', body => body.memories || []);
  const [category, setCategory] = useState('warehouses');
  const [content, setContent] = useState('');
  const action = useSettingsAction();

  const save = async event => {
    event.preventDefault();
    const data = await action.run(() => api('POST', '/api/assistant/memories', { category, content:content.trim() }), 'Added');
    if (!data) return;
    setContent('');
    if (Array.isArray(data.memories)) setData(data.memories);
  };
  const forget = async id => {
    const data = await action.run(() => api('DELETE', `/api/assistant/memories/${id}`), 'Removed');
    if (data) setData(Array.isArray(data.memories) ? data.memories : memories.filter(memory => memory.id !== id));
  };

  return (
    <div className="of-stack">
      <p>How your business ships, so you do not have to repeat it. Names, addresses and order numbers of your buyers are never kept here.</p>
      {settings && <SettingsCheck checked={settings.learns} disabled={busy} onChange={learns => onSave({ learns })} detail="Otherwise it only knows what you add below.">Let it add facts it learns in your chats</SettingsCheck>}
      <form className="of-inline is-wide" onSubmit={save}>
        <select className="of-field is-medium" aria-label="About" value={category} onChange={event => setCategory(event.target.value)}>
          {OPS_MEMORY_CATEGORIES_SETTINGS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <input className="of-field is-grow" maxLength={280} aria-label="What to remember" placeholder="EU orders go to the Berlin warehouse" value={content} onChange={event => setContent(event.target.value)}/>
        <OfButton type="submit" Icon={Plus} disabled={!content.trim() || action.busy}>Add</OfButton>
      </form>
      {action.note}
      {waiting}
      {memories?.map(memory => (
        <OfRow key={memory.id} compact title={memory.content} detail={(OPS_MEMORY_CATEGORIES_SETTINGS.find(([id]) => id === memory.category) || [])[1] || memory.category}>
          <OfLink disabled={action.busy} onClick={() => forget(memory.id)}>Remove</OfLink>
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
      <p>These apply to Ops Agent and to your connected AI apps. Ops Agent can always see the whole workspace, and it asks you first for anything set to Not allowed.</p>
      <div>
        <h3 style={{ marginBottom:8 }}>What your AI apps can see</h3>
        <div className="of-checks is-wide">
          {scopeCatalog.filter(scope => scope.access === 'read').map(scope => (
            <SettingsCheck key={scope.id} checked={levelOf(scope.id) !== 'off'} detail={scope.detail} onChange={on => setLevel(scope.id, on ? 'auto' : 'off')}>{scope.label}</SettingsCheck>
          ))}
        </div>
      </div>
      <div>
        <h3 style={{ marginBottom:8 }}>What AI can do</h3>
        {scopeCatalog.filter(scope => scope.access !== 'read').map(scope => (
          <OfRow key={scope.id} compact title={scope.label} detail={scope.detail}>
            <select className="of-field" style={{ width:200 }} aria-label={scope.label} value={levelOf(scope.id)} onChange={event => setLevel(scope.id, event.target.value)}>
              <option value="off">Not allowed</option>
              <option value="approve">Ask me first</option>
              <option value="auto">Allowed without asking</option>
            </select>
          </OfRow>
        ))}
      </div>
      <OfField label={`Daily limit of changes, ${writesToday} used today`}>
        <input className="of-field is-number" type="number" min="1" max="5000" value={draft.maxActionsPerDay} onChange={event => setDraft(current => ({ ...current, maxActionsPerDay:event.target.value }))}/>
      </OfField>
      <div className="of-inline is-wide">
        <OfButton primary type="submit" disabled={action.busy}>Save</OfButton>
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
      <SettingsCheck checked={agents.settings.enabled} disabled={action.busy} onChange={toggle}>Let Claude, ChatGPT and other AI apps use this workspace</SettingsCheck>
      {agents.settings.enabled && (
        <div>
          <h3>Connect Claude or ChatGPT</h3>
          <p className="of-muted">Add a custom connector there with this address, then sign in.</p>
          <div className="of-inline is-wide"><code className="of-code">{url}</code><SettingsCopy text={url}/></div>
        </div>
      )}
      {connections.length > 0 && (
        <div>
          {connections.map(token => (
            <OfRow key={token.id} compact title={token.name} detail={`${token.scopes.map(labelOf).join(', ')}. Last used ${settingsDate(token.lastUsedAt)}`}>
              <OfConfirm label="Remove" question="It stops working right away." yes="Remove" disabled={action.busy} onConfirm={() => remove(token.id)}/>
            </OfRow>
          ))}
        </div>
      )}
      {agents.settings.enabled && <OfOpen title="Connect an app that needs a key" detail="Claude Code, Cursor, VS Code and others">
        <form className="of-stack" onSubmit={create}>
          <OfField label="Name"><input className="of-field is-medium" value={name} placeholder="Claude Code" onChange={event => setName(event.target.value)}/></OfField>
          <div className="of-checks">
            {scopes.map(scope => (
              <SettingsCheck key={scope.id} checked={chosen.includes(scope.id)} onChange={on => setChosen(current => on ? [...current, scope.id] : current.filter(id => id !== scope.id))}>{scope.label}</SettingsCheck>
            ))}
          </div>
          <div><OfButton primary type="submit" disabled={action.busy || !name.trim() || !chosen.length}>Create key</OfButton></div>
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
      </OfOpen>}
      {action.note}
    </div>
  );
};

// The log knows two outcomes, done or not. Why something was not done is a sentence next to it.
const auditLogReason = entry => {
  if (entry.kind === 'access') return entry.note || '';
  if (entry.status === 'rejected') return 'You declined it';
  if (entry.status === 'cancelled') return 'The app took it back';
  if (entry.executionStatus === 'failed') return String(entry.error || '').match(/^Omnifill returned (?:HTTP \d+|an error): (.+)$/s)?.[1] || 'It did not work';
  if (entry.executionStatus === 'running') return 'It has not finished';
  return entry.executionStatus === 'succeeded' ? '' : 'You approved it, but nothing ran';
};
const agentDisplayName = name => (name === 'Omnifill Ops Agent' ? 'Ops Agent' : name);
const AuditLogOutcome = ({ done }) => <span className={done ? 'of-ok' : 'of-muted'}>{done ? 'Done' : 'Not done'}</span>;

// The same plain lines the chat shows before an approval. The raw request is one click further.
const AgentRequestDetails = ({ request, products = [], rules = [] }) => {
  const rows = describeApprovalRequest({ ...request, payload:request.payload || {} }, { products, rules });
  const hasRaw = Object.keys(request.payload || {}).length > 0 || request.resultPreview;
  return (
    <>
      {rows.length > 0 && (
        <dl className="ops-approval-rows">
          {rows.map(([label, value], index) => <React.Fragment key={index}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}
        </dl>
      )}
      {hasRaw && (
        <OfOpen title="Technical details">
          <pre className="of-code">{JSON.stringify(request.payload || {}, null, 2)}</pre>
          {request.resultPreview && <pre className="of-code">{request.resultPreview}</pre>}
        </OfOpen>
      )}
    </>
  );
};

const AUDIT_LOG_RESULTS = [['', 'Everything'], ['done', 'Done'], ['notdone', 'Not done']];

const AuditLog = ({ onBack }) => {
  const [log, setLog] = useState(null);
  const [filter, setFilter] = useState({ agent:'', result:'' });
  const [failed, setFailed] = useState(null);
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(0);

  const load = async (offset = 0) => {
    const request = ++requestRef.current;
    setBusy(true);
    setFailed(null);
    let result = null;
    try { result = await api('GET', `/api/agent-interface/log?${new URLSearchParams({ ...filter, offset })}`); } catch {}
    // A slower answer to an older filter must not replace this one.
    if (request !== requestRef.current) return;
    setBusy(false);
    if (!result?.ok) { setFailed({ offset }); return; }
    setLog(current => {
      if (!offset || !current) return result.data;
      const known = new Set(current.entries.map(entry => entry.id));
      return { ...result.data, entries:[...current.entries, ...result.data.entries.filter(entry => !known.has(entry.id))] };
    });
  };
  useEffect(() => { load(); }, [filter]);

  return (
    <section className="of-section">
      <div className="of-section-head"><h2>Audit log</h2><OfLink onClick={onBack}>Back to AI</OfLink></div>
      <p className="of-muted">Every change Ops Agent and your AI apps made or asked for, and every change to their permissions.</p>
      <div className="of-inline is-wide" style={{ padding:"14px 0" }}>
        <select className="of-field is-medium" aria-label="Who" value={filter.agent} onChange={event => setFilter({ ...filter, agent:event.target.value })}>
          <option value="">Everyone</option>
          <option value="@you">You</option>
          {(log?.agents || []).map(name => <option key={name} value={name}>{agentDisplayName(name)}</option>)}
        </select>
        <select className="of-field is-medium" aria-label="What" value={filter.result} onChange={event => setFilter({ ...filter, result:event.target.value })}>
          {AUDIT_LOG_RESULTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      {!log && !failed && <p className="of-muted">Loading</p>}
      {failed && (
        <div className="of-inline is-wide">
          <p className="of-bad" role="alert">The log could not be loaded.</p>
          <OfLink disabled={busy} onClick={() => load(failed.offset)}>Try again</OfLink>
        </div>
      )}
      {failed?.offset !== 0 && log?.entries.map(entry => {
        const reason = auditLogReason(entry);
        const detail = [`${agentDisplayName(entry.kind === 'access' ? entry.by : entry.agentName)}, ${settingsDate(entry.at)}`, reason].filter(Boolean).join('. ');
        if (entry.kind === 'access') return (
          <OfRow key={entry.id} title={entry.title} detail={detail}><AuditLogOutcome done={!entry.stopped}/></OfRow>
        );
        return (
          <OfOpen key={entry.id} title={agentRequestTitle(entry)} detail={detail} aside={<AuditLogOutcome done={!reason}/>}>
            <AgentRequestDetails request={entry}/>
          </OfOpen>
        );
      })}
      {!failed && log && !log.entries.length && <p className="of-muted">{filter.agent || filter.result ? 'Nothing here matches.' : 'Nothing yet. Changes show up here as soon as AI makes one.'}</p>}
      {!failed && log && log.entries.length < log.total && <div className="of-inline is-wide"><OfLink disabled={busy} onClick={() => load(log.entries.length)}>{`Show older, ${log.total - log.entries.length} left`}</OfLink></div>}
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
        <OfButton type="submit" Icon={Plus} disabled={action.busy || !name.trim()}>Create key</OfButton>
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
  const { data:settings, setData:setSettings, waiting:settingsWaiting } = useSettingsData('/api/assistant/settings', body => body.settings);
  const [showLog, setShowLog] = useState(startOpen === 'auditlog');
  const action = useSettingsAction();
  const save = async patch => {
    const data = await action.run(() => api('PATCH', '/api/assistant/settings', patch), 'Saved');
    if (data) setSettings(data.settings);
  };

  if (showLog) return <AuditLog onBack={() => setShowLog(false)}/>;
  return (
    <>
      {waiting}
      <section className="of-section">
        <div className="of-section-head"><h2>Ops Agent</h2>{action.note}</div>
        {settingsWaiting}
        {settings && <OpsAgentChatSettings settings={settings} action={action} save={save}/>}
        <OfOpen Icon={BookOpen} title="Ops Agent memory" detail="Facts it uses in every chat"><OpsAgentMemorySettings settings={settings} busy={action.busy} onSave={save}/></OfOpen>
        <OpsAgentUsage/>
      </section>
      {agents && (
        <section className="of-section">
          <h2>AI access</h2>
          <OfOpen Icon={Zap} title="Connected AI apps" detail={agents.settings.enabled ? 'On, for Claude, ChatGPT and others' : 'Off'} startOpen={startOpen === 'agent'}><AgentConnections agents={agents} setAgents={setAgents}/></OfOpen>
          <OfOpen Icon={ShieldCheck} title="Permissions" detail="What AI can do without asking you" startOpen={startOpen === 'permissions'}><AgentPermissions agents={agents} setAgents={setAgents}/></OfOpen>
          <OfRow Icon={Clock3} title="Audit log" detail="Everything AI changed or asked for"><OfButton aria-label="Open audit log" onClick={() => setShowLog(true)}>Open</OfButton></OfRow>
        </section>
      )}
    </>
  );
};

// ── API ──
const ApiSettings = () => <section className="of-section"><h2>API keys</h2><ApiKeySettings/></section>;

// ── Plan ──
const PlanSettings = () => {
  const { view, note, busy, open } = useOfPlan('/api/billing');
  if (!view) return <section className="of-section">{note || <p className="of-muted">Loading your plan</p>}</section>;
  const { warehouses } = view;
  const paying = warehouses.filter(warehouse => warehouse.pays);
  const paidBy = view.tier === 'free' && paying.length ? paying.map(warehouse => warehouse.name).join(' and ') : '';
  const whoPays = warehouse => {
    if (!warehouse.pays) return 'It has no plan, so it cannot receive orders in Omnifill. Files you send it yourself count on your plan.';
    return warehouse.until ? `It pays for your orders until ${ofDate(warehouse.until)}. After that you can send it files, which count on your plan.` : 'It pays for every order you send it.';
  };
  return (
    <>
      {note}
      <OfPlan side="seller" view={{ ...view, paidBy }} orderLabel={paying.length ? 'Orders sent elsewhere' : 'Orders sent'}
        orderNote={view.orders.used ? '' : 'An order counts when you send it, not when it comes in.'}
        busy={busy} onManage={view.canManageBilling ? () => open('portal') : null}
        onChoose={plan => open(view.viaStripe ? 'switch' : 'checkout', { plan })} onKeep={() => open('keep')}>
        {warehouses.length > 0 && (
          <section className="of-section">
            <h2>{warehouses.length === 1 ? 'Your connected warehouse' : 'Your connected warehouses'}</h2>
            {warehouses.map(warehouse => (
              <OfRow key={warehouse.name} Icon={Warehouse} logo={warehouse.logo} title={warehouse.name} detail={whoPays(warehouse)}>
                {warehouse.pays && <span className="of-strong">{ofPlural(warehouse.orders, 'order')} paid this month</span>}
              </OfRow>
            ))}
          </section>
        )}
      </OfPlan>
    </>
  );
};

const SettingsScreen = ({ user, onUserChange, onNavigate }) => {
  const [requested, setRequested] = useState(() => {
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

  // A tab always opens at its own start, also when it is the one already open.
  const [visit, setVisit] = useState(0);
  const openTab = id => { setRequested(''); setVisit(count => count + 1); setTab(id); };

  return (
    <OfPage>
      <OfHead title="Settings" Icon={Settings}/>
      <OfTabs label="Settings" tabs={SETTINGS_TABS} active={tab} onChange={openTab}/>
      {tab === 'account' && <AccountSettings user={user} onUserChange={onUserChange} onNavigate={onNavigate}/>}
      {tab === 'workspace' && <WorkspaceSettings user={user} onUserChange={onUserChange}/>}
      {tab === 'documents' && <DocumentSettings user={user} onUserChange={onUserChange} onNavigate={onNavigate} startOpen={requested}/>}
      {tab === 'ai' && <AiSettings key={visit} startOpen={requested}/>}
      {tab === 'api' && <ApiSettings/>}
      {tab === 'plan' && <PlanSettings/>}
    </OfPage>
  );
};
