// The warehouse's plan, used on its Settings page. It pays for all its clients together.
const WhPlan = ({ isManager }) => {
  const { view, note, busy, open } = useOfPlan('/api/partner/billing');
  if (!view) return <section className="of-section">{note || <p className="of-muted">Loading your plan</p>}</section>;
  const choose = isManager ? plan => open('checkout', { plan }) : null;
  if (view.tier === 'none') {
    return (
      <>
        {note}
        <OfPlanCards side="warehouse" view={view} busy={busy} onChoose={choose} title={view.receivesUntil ? 'Your plan has ended' : 'Choose a plan to receive orders'}>
          <p style={{ paddingBottom:18 }}>{view.receivesUntil ? `Your clients can send you orders until ${ofDate(view.receivesUntil)}. Choose a plan to go on after that.` : 'You can set your import format and invite clients now. They can send you orders as soon as your plan starts.'}{!isManager && ' The owner of this workspace chooses it.'}</p>
          {isManager && view.canManageBilling && <div style={{ paddingBottom:18 }}><OfButton disabled={busy} onClick={() => open('portal')}>Invoices and payment</OfButton></div>}
        </OfPlanCards>
      </>
    );
  }
  const orderNote = `From all your clients together, counted when they send them. They pay nothing for these.${view.endsOn ? ' After your plan ends they can send you orders for 14 more days.' : ''}`;
  return (
    <>
      {note}
      <OfPlan side="warehouse" view={view} orderLabel="Orders received" orderNote={orderNote} busy={busy} onManage={isManager && view.canManageBilling ? () => open('portal') : null}
        onChoose={choose} onKeep={isManager ? () => open('keep') : null}/>
      {view.clients.length > 0 && (
        <section className="of-section">
          <h2>Orders by client</h2>
          <table className="of-table of-plan-cost"><tbody>{view.clients.map((client, index) => <tr key={index}><td>{client.name}</td><td>{ofPlural(client.orders, 'order')}</td></tr>)}</tbody></table>
        </section>
      )}
    </>
  );
};
