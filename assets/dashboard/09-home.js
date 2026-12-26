// HOME SCREEN
const SOURCE_WARNING_MS = 24 * 60 * 60 * 1000;
const SOURCE_ERROR_MS = 72 * 60 * 60 * 1000;

const parseHomeDate = value => {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? `${raw.replace(' ', 'T')}Z`
    : raw.replace(' ', 'T');
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const sourceHealthStatus = (source, now) => {
  if (source.lastError || source.state === 'FAILED') {
    return { key: 'error', message: source.lastError || 'Connection needs attention' };
  }
  if (!source.connected) {
    return { key: 'warning', message: source.state === 'AWAITING_ACTIVATION' ? 'Awaiting activation' : 'Setup incomplete' };
  }
  const syncedAt = parseHomeDate(source.lastSyncedAt);
  if (!syncedAt) return { key: 'warning', message: 'Never synced' };
  const age = now.getTime() - syncedAt.getTime();
  if (age > SOURCE_ERROR_MS) return { key: 'error', message: 'Sync is stale' };
  if (age > SOURCE_WARNING_MS) return { key: 'warning', message: 'Sync is aging' };
  return { key: 'healthy', message: 'Sync current' };
};

const HOME_ISSUES = [
  { key:'address', types:['address_invalid', 'missing_address'], title:'Addresses that may not arrive', Icon:MapPin },
  { key:'duplicate', types:['duplicate'], title:'Possible duplicates', Icon:Copy },
  { key:'product', types:['product_mapping'], title:'Items without a product', Icon:Tag },
  { key:'refund', types:['refund_sent'], title:'Refunded after sending', Icon:RefreshCw },
  { key:'hold', types:['status'], title:'Orders on hold', Icon:Flag },
];

const homeNames = orders => {
  const names = [...new Set(orders.map(ofOrderName))];
  return names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', ');
};

const homeRuleRegion = rule => {
  if (rule.criteria?.takesRest) return 'Default warehouse';
  if ((rule.criteria?.countries || []).includes('__NONE__')) return 'Gets no orders until you set its export rules';
  const countries = (rule.criteria?.countries || []).filter(code => /^[A-Z]{2}$/.test(code));
  if (!countries.length) return 'All countries';
  if (countries.length <= 3) return countries.map(countryDisplayName).join(', ');
  return `${countries.length} countries`;
};

const useHomeSources = (user, onDone) => {
  const [overrides, setOverrides] = useState({});
  const [syncing, setSyncing] = useState('');
  const rawSourceHealth = user?.sourceHealth || {};
  const automaticSources = [
    {
      id: 'stripe',
      connected: rawSourceHealth.stripe?.connected ?? !!user?.hasStripeConnected,
      lastSyncedAt: rawSourceHealth.stripe?.lastSyncedAt,
      syncPath: '/api/stripe/sync',
      syncBody: { mode: 'checkout_sessions' },
    },
    {
      id: 'paypal',
      connected: rawSourceHealth.paypal?.connected ?? !!user?.hasPayPalConnected,
      lastSyncedAt: rawSourceHealth.paypal?.lastSyncedAt,
      syncPath: '/api/paypal/sync',
      syncBody: {},
    },
    {
      id: 'shopify',
      connected: rawSourceHealth.shopify?.connected ?? !!user?.hasShopifyConnected,
      lastSyncedAt: rawSourceHealth.shopify?.lastSyncedAt,
      lastError: rawSourceHealth.shopify?.lastError,
      syncPath: '/api/shopify/sync',
      syncBody: {},
    },
    {
      id: 'woocommerce',
      connected: rawSourceHealth.woocommerce?.connected ?? !!user?.hasWooCommerceConnected,
      lastSyncedAt: rawSourceHealth.woocommerce?.lastSyncedAt,
      syncPath: '/api/woocommerce/sync',
      syncBody: {},
    },
    {
      id: 'adobe_commerce',
      connected: rawSourceHealth.adobe_commerce?.connected ?? !!user?.hasAdobeCommerceConnected,
      state: rawSourceHealth.adobe_commerce?.state,
      lastError: rawSourceHealth.adobe_commerce?.lastError,
      lastSyncedAt: rawSourceHealth.adobe_commerce?.lastSyncedAt,
      connectionId: rawSourceHealth.adobe_commerce?.id,
      syncPath: rawSourceHealth.adobe_commerce?.id ? `/api/connectors/adobe-commerce/${rawSourceHealth.adobe_commerce.id}/sync` : '',
      syncBody: {},
    },
  ].map(source => ({ ...source, ...(overrides[source.id] || {}) }));
  const now = new Date();
  const sources = automaticSources
    .filter(source => source.connected || source.lastError || (source.id === 'adobe_commerce' && source.connectionId))
    .map(source => ({ ...source, health:sourceHealthStatus(source, now) }));

  const sync = async source => {
    setSyncing(source.id);
    const { ok, data } = await api('POST', source.syncPath, source.syncBody || {});
    setSyncing('');
    setOverrides(prev => ({
      ...prev,
      [source.id]: ok ? { lastSyncedAt:new Date().toISOString(), lastError:'' } : { lastError:data?.error || 'Could not sync' },
    }));
    if (ok) onDone();
  };
  return { sources, sync, syncing };
};

const HomeToday = ({ orders, rules, sources, sync, syncing, setupSteps, onNavigate }) => {
  const review = orders.filter(order => orderStateOf(order) === 'review');
  const groups = HOME_ISSUES
    .map(issue => ({ ...issue, orders:review.filter(order => issue.types.includes(orderReviewIssues(order)[0].type)) }))
    .filter(group => group.orders.length);
  const brokenSources = sources.filter(source => source.health.key === 'error');
  const warehouses = orders.length ? rules.filter(rule => rule.shipping && rule.active) : [];
  const unplaced = orders.filter(order => orderStateOf(order) === 'ready' && !(order.fulfillment_destinations || []).length);
  const latest = [...orders]
    .sort((a, b) => (parseOrderDate(b)?.getTime() || 0) - (parseOrderDate(a)?.getTime() || 0))
    .slice(0, 8);

  return (
    <>
      <SetupTrack steps={setupSteps} onNavigate={onNavigate}/>
      {(groups.length > 0 || brokenSources.length > 0) && (
        <section className="of-section">
          <h2>Needs a fix</h2>
          {brokenSources.map(source => (
            <OfRow key={source.id} tone="is-warn" Icon={Plug} title={`${PLATFORM_CFG[source.id]?.label || source.id} is not syncing`} detail={source.health.message}>
              {source.connected && source.syncPath
                ? <OfButton disabled={syncing === source.id} onClick={() => sync(source)}>{syncing === source.id ? 'Syncing' : 'Try again'}</OfButton>
                : <OfButton onClick={() => onNavigate('sources')}>Reconnect</OfButton>}
            </OfRow>
          ))}
          {groups.map(group => (
            <OfRow
              key={group.key}
              tone="is-warn"
              Icon={group.Icon}
              title={group.title}
              detail={homeNames(group.orders)}
              onClick={() => onNavigate('orders', `filter=review&order=${encodeURIComponent(group.orders[0].id)}`)}
            >
              <span className="of-strong">{group.orders.length}</span>
              <span className="of-link">Fix <ArrowRight size={16} strokeWidth={1.8}/></span>
            </OfRow>
          ))}
        </section>
      )}
      {(warehouses.length > 0 || unplaced.length > 0) && (
        <section className="of-section">
          <h2>Ready to send</h2>
          {warehouses.map(rule => (
            <OfRow
              key={rule.id}
              tone={rule.matchCount > 0 ? 'is-ready' : ''}
              Icon={Warehouse}
              logo={rule.partnerLogo}
              title={rule.name || rule.destination}
              detail={[homeRuleRegion(rule), rule.lastSentAt ? `Last sent ${ofDate(rule.lastSentAt)}` : 'Nothing sent yet'].join('. ')}
            >
              {rule.matchCount > 0 ? (
                <>
                  <span className="of-strong">{ofPlural(rule.matchCount, 'order')}</span>
                  <OfButton primary onClick={() => onNavigate('warehouses', `warehouse=${rule.id}`)}>Review and send</OfButton>
                </>
              ) : rule.overLimitCount > 0
                ? <OfButton onClick={() => onNavigate('settings', 'tab=plan')}>{ofPlural(rule.overLimitCount, 'order')} over your free plan</OfButton>
                : (rule.criteria?.countries || []).includes('__NONE__')
                  ? <OfButton primary onClick={() => onNavigate('warehouses', `rules=${rule.id}`)}>Set export rules</OfButton>
                  : ofOutsideDates(orders, rule) > 0
                    ? <OfButton onClick={() => onNavigate('warehouses', `warehouse=${rule.id}`)}>{ofPlural(ofOutsideDates(orders, rule), 'order')} outside its dates</OfButton>
                    : <span className="of-ok">Nothing waiting</span>}
            </OfRow>
          ))}
          {unplaced.length > 0 && (
            <OfRow Icon={Package} title="Not in any warehouse yet" detail="These orders are fine, but no warehouse takes their country or product." onClick={() => onNavigate('orders', 'filter=unplaced')}>
              <span className="of-strong">{ofPlural(unplaced.length, 'order')}</span>
              <span className="of-link">See them <ArrowRight size={16} strokeWidth={1.8}/></span>
            </OfRow>
          )}
        </section>
      )}
      {latest.length > 0 && (
        <section className="of-section">
          <div className="of-section-head"><h2>Latest orders</h2><OfLink onClick={() => onNavigate('orders')}>All orders</OfLink></div>
          <OfOrderTable orders={latest} onOpen={order => onNavigate('orders', `order=${encodeURIComponent(order.id)}`)}/>
        </section>
      )}
    </>
  );
};

const homeBillingNote = user => {
  const subscription = user?.subscription || {};
  if (['past_due', 'unpaid'].includes(subscription.status)) return 'Your last payment did not go through.';
  if (subscription.status !== 'trialing' || !subscription.currentPeriodEnd) return '';
  const days = Math.max(0, Math.ceil((new Date(`${subscription.currentPeriodEnd}T00:00:00Z`) - Date.now()) / 86400000));
  return days <= 3 ? `Your trial ends in ${ofPlural(days, 'day')}.` : '';
};

const HomeScreen = ({ user, orders, rules, setupSteps:openSetup = [], ordersLoading = false, ordersError = '', onNavigate, onRefresh, onUserChange }) => {
  const lastRefreshRef = useRef(Date.now());
  const refresh = () => { onRefresh?.(); onUserChange?.(); };
  const { sources, sync, syncing } = useHomeSources(user, refresh);
  // A connected shop finishes the first step, even before its first order.
  const setupSteps = openSetup.map(step => (step.key === 'source' && sources.some(source => source.connected) ? { ...step, status:'done' } : step));

  useEffect(() => {
    const refreshIfStale = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastRefreshRef.current < 5 * 60 * 1000) return;
      lastRefreshRef.current = Date.now();
      refresh();
    };
    window.addEventListener('focus', refreshIfStale);
    document.addEventListener('visibilitychange', refreshIfStale);
    return () => {
      window.removeEventListener('focus', refreshIfStale);
      document.removeEventListener('visibilitychange', refreshIfStale);
    };
  }, [onRefresh, onUserChange]);

  const active = orders.filter(order => !isIgnoredDashboardOrder(order));
  const reviewCount = active.filter(order => orderStateOf(order) === 'review').length;
  // Same rule as the Warehouses page: fine to send, and a warehouse takes it now.
  const readyCount = active.filter(order => orderStateOf(order) === 'ready' && (order.fulfillment_destinations || []).length).length;
  const title = ordersLoading ? 'Home'
    : ordersError && !orders.length ? 'Orders could not load'
    : reviewCount ? `${ofPlural(reviewCount, 'order needs', 'orders need')} a fix, ${readyCount.toLocaleString('en-US')} ready to send`
    : readyCount ? `${ofPlural(readyCount, 'order')} ready to send`
    : active.length ? 'All caught up' : 'Bring in your first orders';

  noteArrivals(orders.map(order => order.id));

  const synced = sources.map(source => parseHomeDate(source.lastSyncedAt)).filter(Boolean);
  const sourceNote = !sources.length ? null
    : sources.some(source => source.health.key === 'error') ? 'Some sources are not syncing'
    : synced.length ? `All sources synced ${timeAgo(new Date(Math.min(...synced)))}` : 'Waiting for the first sync';
  const billingNote = homeBillingNote(user);

  const billing = billingNote && (
    <OfRow Icon={CreditCard} title={billingNote}><OfButton onClick={() => onNavigate('settings', 'tab=billing')}>Open billing</OfButton></OfRow>
  );

  if (!ordersLoading && !ordersError && !orders.length) {
    return <WelcomeHome sources={sources} rules={rules} setupSteps={setupSteps} onNavigate={onNavigate}>{billing}</WelcomeHome>;
  }

  return (
    <OfPage>
      <OfHead title={title} sub={sourceNote && <div className="of-inline">{sources.map(source => <OfSourceLogo key={source.id} source={source.id}/>)}{sourceNote}</div>} scene={<OfScene side="seller" pulse={ordersLoading ? 0 : active.length} ready={readyCount} review={reviewCount}/>}>
        {ordersError && !orders.length && <OfButton Icon={RefreshCw} onClick={refresh}>Try again</OfButton>}
      </OfHead>
      {billing}
      {ordersLoading
        ? <div className="of-section" role="status" aria-label="Loading orders" style={{ display:'grid', gap:18 }}>{[70, 55, 62, 48].map(width => <SkeletonPill key={width} width={`${width}%`} height={18}/>)}</div>
        : <HomeToday orders={active} rules={rules} sources={sources} sync={sync} syncing={syncing} setupSteps={setupSteps} onNavigate={onNavigate}/>}
    </OfPage>
  );
};
