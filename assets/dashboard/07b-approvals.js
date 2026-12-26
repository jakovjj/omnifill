// ─── APPROVALS SCREEN ──────────────────────────────────────────
// Everything Ops Agent and connected AI apps may only do after a yes, and what was decided lately.
const APPROVALS_SHOWN_DECIDED = 10;

const approvalReviewed = request => request.status !== 'pending' && !!request.reviewedBy;

const ApprovalRow = ({ request, products, rules, busy, onReview }) => {
  const [open, setOpen] = useState(false);
  const facts = describeApprovalRequest({ ...request, payload:request.payload || {} }, { products, rules });
  const [first] = facts;
  const what = first ? `${first[0]} ${String(first[1]).length > 80 ? `${String(first[1]).slice(0, 77)}...` : first[1]}` : '';
  return (
    <div className="of-setup of-approval">
      <div className="of-row">
        <button type="button" className="of-approval-open" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronRight size={18} strokeWidth={1.8} className="of-turn"/>
          <span className="of-row-text">
            <span className="of-strong">{agentRequestTitle(request)}</span>
            <span className="of-muted">{[what, `Asked by ${agentDisplayName(request.agentName)}, ${settingsDate(request.requestedAt)}`].filter(Boolean).join('. ')}</span>
          </span>
        </button>
        <OfButton primary Icon={Check} disabled={busy} onClick={() => onReview(request.id, 'approve')}>Approve</OfButton>
        <OfButton Icon={X} disabled={busy} onClick={() => onReview(request.id, 'reject')}>Decline</OfButton>
      </div>
      {open && <div className="of-setup-body"><AgentRequestDetails request={request} products={products} rules={rules}/></div>}
    </div>
  );
};

const ApprovalsScreen = ({ products, rules, onNavigate, onCount, onDataChanged }) => {
  const { data, setData, load, waiting:loading } = useSettingsData('/api/agent-interface');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requests = data?.requests || [];
  const pending = requests.filter(request => request.status === 'pending');
  const decided = requests.filter(approvalReviewed)
    .sort((a, b) => String(b.reviewedAt).localeCompare(String(a.reviewedAt)))
    .slice(0, APPROVALS_SHOWN_DECIDED);
  useEffect(() => { if (data) onCount(pending.length); }, [data]);

  // Shows a request that comes in while the page is open.
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) load(); }, 20 * 1000);
    return () => clearInterval(timer);
  }, []);

  const review = async (id, decision) => {
    setBusy(true);
    setError('');
    const { ok, data:result } = await api('POST', `/api/agent-interface/requests/${id}/review`, { decision }).catch(() => ({ ok:false }));
    setBusy(false);
    if (ok) setData(result);
    else {
      setError(result?.error || 'That did not save. Try again.');
      load();
    }
    if (decision === 'approve') onDataChanged?.();
  };

  const changes = (data?.scopeCatalog || []).filter(scope => scope.access !== 'read');
  const { allowedScopes = [], scopePolicies = {} } = data?.settings || {};
  const free = changes.filter(scope => allowedScopes.includes(scope.id) && scopePolicies[scope.id] === 'auto').length;

  return (
    <OfPage>
      <OfHead title="Approvals" Icon={ShieldCheck} sub={data ? (pending.length ? ofPlural(pending.length, 'pending approval') : 'No pending approvals') : ''}/>
      {!data && <section className="of-section">{loading}</section>}
      {error && <p className="of-bad of-approval-error" role="alert">{error}</p>}
      {data && (
        <>
          <section className="of-section">
            <h2>Pending</h2>
            {pending.map(request => <ApprovalRow key={request.id} request={request} products={products} rules={rules} busy={busy} onReview={review}/>)}
            {!pending.length && <OfRow title="You are up to date" detail="When Ops Agent or a connected AI app wants to change something, it waits here for your approval."/>}
          </section>
          {decided.length > 0 && (
            <section className="of-section">
              <div className="of-section-head"><h2>Recently decided</h2><OfLink onClick={() => onNavigate('settings', 'tab=auditlog')}>Open audit log</OfLink></div>
              {decided.map(request => {
                const reason = auditLogReason(request);
                return (
                  <OfOpen
                    key={request.id}
                    title={agentRequestTitle(request)}
                    detail={[`${agentDisplayName(request.agentName)}, ${settingsDate(request.reviewedAt)}`, reason].filter(Boolean).join('. ')}
                    aside={request.executionStatus === 'failed' ? <span className="of-bad">Not done</span> : <AuditLogOutcome done={!reason}/>}
                  >
                    <AgentRequestDetails request={request} products={products} rules={rules}/>
                  </OfOpen>
                );
              })}
            </section>
          )}
          <section className="of-section">
            <h2>What needs your approval</h2>
            <OfRow Icon={ShieldCheck} title="Permissions" detail={free ? `AI can make ${free} of ${ofPlural(changes.length, 'kind')} of change without asking you.` : 'AI asks you before every change.'}>
              <OfButton aria-label="Open permissions" onClick={() => onNavigate('settings', 'tab=permissions')}>Open</OfButton>
            </OfRow>
          </section>
        </>
      )}
    </OfPage>
  );
};
