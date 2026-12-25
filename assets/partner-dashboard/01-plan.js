// The warehouse's plan, used on its Settings page. It pays for all its clients together.
const WhPlan = ({ isManager }) => {
  const { view, note, busy, open } = useOfPlan('/api/partner/billing');
  if (!view) return <section className="of-section">{note || <p className="of-muted">Loading your plan</p>}</section>;
  const choose = isManager ? plan => open('checkout', { plan }) : null;
  if (view.tier === 'none') {
    return (
      <>
        {note}
        <section className="of-section is-plan">
          <OfPlanTitle side="warehouse" name={view.receivesUntil ? 'Your plan has ended' : 'No plan yet'}
            actions={isManager && view.canManageBilling && <OfButton disabled={!!busy} onClick={() => open('portal')}>Invoices and payment</OfButton>}>
            <p className="of-muted">{view.receivesUntil ? `Your clients can send you orders until ${ofDate(view.receivesUntil)}. Choose a plan to go on after that.` : 'You can set your import format and invite clients now. They can send you orders as soon as your plan starts.'}{!isManager && ' The owner of this workspace chooses it.'}</p>
          </OfPlanTitle>
        </section>
        <OfPlanCompare side="warehouse" view={view} busy={busy} onChoose={choose} title="Choose a plan to receive orders"/>
      </>
    );
  }
  return (
    <>
      {note}
      <OfPlan side="warehouse" view={view} orderLabel="Orders received" busy={busy} onManage={isManager && view.canManageBilling ? () => open('portal') : null}
        onChoose={choose} onKeep={isManager ? () => open('keep') : null}>
        {view.endsOn && <p className="of-muted" style={{ paddingTop:14 }}>After your plan ends, your clients can send you orders for 14 more days.</p>}
        {view.clients.length > 0 && (
          <section className="of-section">
            <h2>Orders by client in {ofMonth(view.month).split(' ')[0]}</h2>
            {view.clients.map((client, index) => <OfRow key={index} compact title={client.name}><span>{ofPlural(client.orders, 'order')}</span></OfRow>)}
          </section>
        )}
      </OfPlan>
    </>
  );
};
