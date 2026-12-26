// ─── ROUTING ───────────────────────────────────────────────────
const LEGACY_ADMIN_SCREEN_PATHS = {
  'admin-users': '/users',
  'support-admin': '/support',
  'delivery-logs': '/delivery-logs',
  'admin-ocf': '/ocf',
};

const maybeRedirectLegacyAdminPath = () => {
  const segment = window.location.pathname.replace(/^\//, '').split('/')[0];
  const adminPath = LEGACY_ADMIN_SCREEN_PATHS[segment];
  if (adminPath) window.location.href = `https://admin.omnifill.net${adminPath}`;
};

maybeRedirectLegacyAdminPath();

// Back from Google: open what the pricing page asked for, not Home.
try {
  const asked = JSON.parse(sessionStorage.getItem(PLAN_ASKED_KEY) || 'null');
  sessionStorage.removeItem(PLAN_ASKED_KEY);
  if (asked && window.location.pathname === '/' && Date.now() - asked.at < 15 * 60 * 1000) {
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'plan');
    if (asked.buy) params.set('buy', asked.buy);
    window.history.replaceState({}, '', `/settings?${params}`);
  }
} catch {}

// Opens Stripe's page for the plan. If that is not possible, for example because the plan is paid already, onStop shows the plan page.
const OpenCheckout = ({ plan, onStop }) => {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.delete('buy');
    window.history.replaceState({}, '', `/settings?${params}`);
    try { sessionStorage.removeItem(PLAN_ASKED_KEY); } catch {}
    api('POST', '/api/billing/checkout', { plan }).then(({ ok, data }) => {
      if (ok && data?.url) window.location.href = data.url; else onStop();
    }).catch(onStop);
    // The back button of the browser can show this page again as it was left.
    const onShow = event => { if (event.persisted) onStop(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  return (
    <div role="status" style={{ minHeight:'100vh', display:'grid', placeContent:'center', justifyItems:'center', gap:22, padding:24, background:'#0E4429', color:'#fff', fontFamily:'Inter, sans-serif', textAlign:'center' }}>
      <img src="/assets/plans/mark-seller.webp" alt="" style={{ width:120 }}/>
      <div style={{ fontSize:24, fontWeight:800, letterSpacing:'-.02em' }}>Opening the payment page</div>
      <div style={{ fontSize:16, color:'#C9E8D2' }}>{PLANS_TO_BUY[plan]}</div>
    </div>
  );
};

const DASHBOARD_FEATURE_CHUNKS = [
  '00-ui.js',
  '00d-scene.js',
  '00b-file-format.js',
  '00c-tracking.js',
  '00-plan.js',
  '02-sidebar.js',
  '03-sources.js',
  '03a-connect.js',
  '04-products.js',
  '05-orders.js',
  '06-export.js',
  '06a-export-rules.js',
  '07-settings.js',
  '07b-approvals.js',
  '08-analytics.js',
  '09-home.js',
  '09b-welcome.js',
  '10-support.js',
  '14-setup-guide.js',
  '14a-xlsx-reader.js',
  '15-assistant.js',
];

const DASHBOARD_FEATURE_VERSION_QUERY = (() => {
  const src = document.currentScript?.getAttribute('src') || '';
  const queryStart = src.indexOf('?');
  return queryStart >= 0 ? src.slice(queryStart) : '';
})();

let dashboardFeatureChunksPromise = null;

const loadDashboardFeatureScript = file => new Promise((resolve, reject) => {
  const existing = document.querySelector(`script[src*="/assets/dashboard-compiled/${file}"]`);
  if (existing) {
    resolve();
    return;
  }

  const script = document.createElement('script');
  script.src = `/assets/dashboard-compiled/${file}${DASHBOARD_FEATURE_VERSION_QUERY}`;
  script.async = false;
  script.dataset.dashboardFeatureChunk = file;
  script.onload = () => resolve();
  script.onerror = () => reject(new Error(`Could not load ${file}`));
  document.body.appendChild(script);
});

const loadDashboardFeatureChunks = () => {
  if (!dashboardFeatureChunksPromise) {
    dashboardFeatureChunksPromise = Promise.all(
      DASHBOARD_FEATURE_CHUNKS.map(loadDashboardFeatureScript)
    ).catch(error => {
      dashboardFeatureChunksPromise = null;
      throw error;
    });
  }
  return dashboardFeatureChunksPromise;
};

const useDashboardFeatureChunks = enabled => {
  const [status, setStatus] = useState(enabled ? 'loading' : 'idle');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!enabled) {
      setStatus('idle');
      setError('');
      return () => { active = false; };
    }

    setStatus('loading');
    setError('');
    loadDashboardFeatureChunks()
      .then(() => {
        if (active) setStatus('ready');
      })
      .catch(err => {
        if (!active) return;
        setError(err?.message || 'Dashboard assets could not load.');
        setStatus('error');
      });

    return () => { active = false; };
  }, [enabled]);

  return {
    ready: !enabled || status === 'ready',
    loading: enabled && status === 'loading',
    error,
  };
};

const VALID_SCREENS = ['home', 'orders', 'warehouses', 'analytics', 'ops-agent', 'approvals', 'products', 'sources', 'help', 'settings', 'adobe-commerce-setup', 'adobe-commerce-identity'];

// Old names, still used by bookmarks, emails and the Ops Agent's links.
const SCREEN_ALIASES = { export:'warehouses', support:'help', reports:'analytics', setup:'home' };
const screenPath = (screen, query = '') => `${screen === 'home' ? '/' : `/${screen}`}${query ? `?${query}` : ''}`;

const pathToScreen = (pathname) => {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  if (/^\/connectors\/adobe-commerce\/setup\/\d+$/i.test(cleanPath)) return 'adobe-commerce-setup';
  if (/^\/connectors\/adobe-commerce\/identity$/i.test(cleanPath)) return 'adobe-commerce-identity';
  const segment = cleanPath.replace(/^\//, '').split('/')[0];
  if (!segment) return 'home';
  const screen = SCREEN_ALIASES[segment] || segment;
  return VALID_SCREENS.includes(screen) ? screen : 'home';
};

const ONBOARDING_FOCUS_KEY = 'omnifill_onboarding_focus';
const ONBOARDING_FOCUS_TARGETS = {
  'connect-source': ['Connect with Stripe', 'Connect with PayPal', 'Connect with Shopify', 'Connect with WooCommerce', 'Connect with Adobe Commerce', 'Upload CSV'],
  'manual-order': ['Add order'],
  'new-product': ['Product'],
  'map-products': ['Define', 'Assign', 'Aliases'],
  'new-rule': ['New rule'],
  'send-batch': ['Download CSV and mark Routed', 'Set up SFTP'],
  'view-activity': ['View activity'],
  'connect-gmail': ['Connect Gmail'],
};

const readOnboardingFocus = () => {
  try {
    const focus = JSON.parse(sessionStorage.getItem(ONBOARDING_FOCUS_KEY) || 'null');
    if (!focus?.screen || !focus?.focus) return null;
    focus.screen = SCREEN_ALIASES[focus.screen] || focus.screen;
    if (Date.now() - Number(focus.createdAt || 0) > 15 * 60 * 1000) {
      sessionStorage.removeItem(ONBOARDING_FOCUS_KEY);
      return null;
    }
    return focus;
  } catch { return null; }
};

const clearOnboardingFocus = () => {
  try { sessionStorage.removeItem(ONBOARDING_FOCUS_KEY); } catch {}
};

const normalizeButtonText = value => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();

const isVisibleOnboardingTarget = element => {
  if (!element || element.disabled || element.getAttribute('aria-disabled') === 'true') return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
};

// How many changes wait for a yes. Read again now and then, because AI apps can ask at any time.
const usePendingApprovals = () => {
  const [count, setCount] = useState(0);
  const load = useCallback(() => {
    if (document.hidden) return;
    api('GET', '/api/agent-interface/pending').then(({ ok, data }) => { if (ok) setCount(data.count); }).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 30 * 1000);
    window.addEventListener('focus', load);
    window.addEventListener('omnifill:approvals', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('omnifill:approvals', load);
    };
  }, []);
  return [count, setCount];
};

const DEFAULT_SOURCE_SYNC_SETTINGS = { enabled:true, intervalMinutes:10 };

// ─── DASHBOARD SHELL ───────────────────────────────────────────
const Dashboard = ({ tweaks, setTweak, user, notice, onLogout, onUserChange }) => {
  const [screen, setScreenName] = useState(() => pathToScreen(window.location.pathname));
  const [visit, setVisit] = useState(0);
  const [noticeClosed, setNoticeClosed] = useState(false);
  // The address always carries the page and what is open on it.
  // The page somebody wants while a file format is not saved yet.
  const [leaving, setLeaving] = useState(null);
  const setScreen = useCallback((name, query = '') => {
    const next = SCREEN_ALIASES[name] || name;
    const path = screenPath(next, query);
    if (ofUnsaved.save) { setLeaving(() => () => setScreen(name, query)); return; }
    if (path !== `${window.location.pathname}${window.location.search}`) window.history.pushState({}, '', path);
    setScreenName(next);
    setVisit(count => count + 1);
  }, []);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [exportRules, setExportRules] = useState([]);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [exportRulesLoaded, setExportRulesLoaded] = useState(false);
  const [loadingExportRules, setLoadingExportRules] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sourceSyncSettings, setSourceSyncSettings] = useState(DEFAULT_SOURCE_SYNC_SETTINGS);
  const ordersRequestIdRef = useRef(0);

  useEffect(() => {
    const openAssistant = () => setScreen('ops-agent');
    window.addEventListener('omnifill:open-assistant', openAssistant);
    return () => window.removeEventListener('omnifill:open-assistant', openAssistant);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileNavOpen]);

  const [approvalCount, setApprovalCount] = usePendingApprovals();
  const [syncing, setSyncing] = useState(false);
  const productScreens = ['home', 'orders', 'approvals', 'products', 'warehouses', 'help'];

  const fetchOrders = useCallback(async () => {
    const requestId = ordersRequestIdRef.current + 1;
    ordersRequestIdRef.current = requestId;
    setOrdersError('');
    try {
      const result = await api('GET', '/api/orders');
      if (requestId !== ordersRequestIdRef.current) return result;
      if (result.ok) setOrders(Array.isArray(result.data) ? result.data : []);
      else setOrdersError(result.data?.error || 'Could not load orders.');
      setLoadingOrders(false);
      return result;
    } catch (error) {
      if (requestId === ordersRequestIdRef.current) {
        setOrdersError('Could not load orders.');
        setLoadingOrders(false);
      }
      return { ok:false, data:null, error };
    }
  }, []);

  const fetchProducts = useCallback((force = false) => {
    if (!force && productsLoaded) return Promise.resolve();
    setLoadingProducts(true);
    return api('GET', '/api/products').then(({ ok, data }) => {
      if (ok) setProducts(data);
      if (ok) setProductsLoaded(true);
      setLoadingProducts(false);
    }).catch(() => {
      setLoadingProducts(false);
    });
  }, [productsLoaded]);

  const fetchExportRules = useCallback(() => {
    setLoadingExportRules(true);
    return api('GET', '/api/export-rules').then(({ ok, data }) => {
      setExportRules(ok && Array.isArray(data?.rules) ? data.rules : []);
      if (ok && data?.plan) setCurrentPlan(data.plan);
      setExportRulesLoaded(true);
      setLoadingExportRules(false);
    }).catch(() => {
      setExportRulesLoaded(true);
      setLoadingExportRules(false);
    });
  }, []);

  const fetchSourceSyncSettings = useCallback(() => (
    api('GET', '/api/source-sync/settings').then(({ ok, data }) => {
      if (ok) setSourceSyncSettings(data || DEFAULT_SOURCE_SYNC_SETTINGS);
    }).catch(() => {})
  ), []);

  const refreshOrdersAndProducts = useCallback(() => {
    fetchOrders();
    fetchProducts(true);
    onUserChange?.();
  }, [fetchOrders, fetchProducts, onUserChange]);

  const refreshFulfillmentSetup = useCallback(() => {
    refreshOrdersAndProducts();
    fetchExportRules();
  }, [fetchExportRules, refreshOrdersAndProducts]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);
  useEffect(() => { fetchProducts(); }, [fetchProducts]);
  useEffect(() => { fetchExportRules(); }, [fetchExportRules]);
  useEffect(() => { fetchSourceSyncSettings(); }, [fetchSourceSyncSettings]);
  useEffect(() => {
    if ((screen === 'home' || screen === 'warehouses') && exportRulesLoaded) fetchExportRules();
  }, [screen, fetchExportRules, exportRulesLoaded]);
  useEffect(() => {
    if (productScreens.includes(screen)) fetchProducts();
  }, [screen, fetchProducts]);

  const syncLiveSources = useCallback(async ({ dueOnly = false } = {}) => {
    setSyncing(true);
    let syncError = '';
    try {
      const { ok: syncOk, data: syncData } = await api('POST', '/api/source-sync/run', { dueOnly });
      if (syncOk && syncData?.settings) setSourceSyncSettings(syncData.settings);
      if (syncOk && syncData?.ok === false && !dueOnly) syncError = syncData?.lastError || 'Some sources could not sync.';
      if (!syncOk && !dueOnly) syncError = syncData?.error || 'Could not sync sources.';
    } catch {
      if (!dueOnly) syncError = 'Could not sync sources.';
    }
    const ordersResult = await fetchOrders();
    if (ordersResult?.ok && syncError) setOrdersError(syncError);
    if (productScreens.includes(screen)) fetchProducts(true);
    onUserChange?.();
    setSyncing(false);
  }, [fetchOrders, fetchProducts, onUserChange, screen]);

  useEffect(() => {
    if (sourceSyncSettings?.enabled === false) return undefined;
    const intervalMinutes = Math.max(1, Number(sourceSyncSettings?.intervalMinutes || DEFAULT_SOURCE_SYNC_SETTINGS.intervalMinutes) || DEFAULT_SOURCE_SYNC_SETTINGS.intervalMinutes);
    const id = setInterval(() => syncLiveSources({ dueOnly:true }), intervalMinutes * 60 * 1000);
    return () => clearInterval(id);
  }, [sourceSyncSettings?.enabled, sourceSyncSettings?.intervalMinutes, syncLiveSources]);

  useEffect(() => {
    if (screen === 'orders' && !loadingOrders) syncLiveSources({ dueOnly:true });
  }, [screen, loadingOrders]);

  useEffect(() => {
    const onShortcut = event => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
      event.preventDefault();
      setScreen('ops-agent');
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (ofUnsaved.save) {
        const wanted = `${window.location.pathname}${window.location.search}`;
        window.history.pushState({}, '', ofUnsaved.path);
        setLeaving(() => () => { window.history.pushState({}, '', wanted); onPopState(); });
        return;
      }
      setScreenName(pathToScreen(window.location.pathname));
      setVisit(count => count + 1);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Old addresses such as /export open the page that replaced them.
  useEffect(() => {
    const segment = window.location.pathname.replace(/^\//, '').split('/')[0];
    if (!SCREEN_ALIASES[segment]) return;
    const query = window.location.search.slice(1) || '';
    window.history.replaceState({}, '', screenPath(SCREEN_ALIASES[segment], query));
    setVisit(count => count + 1);
  }, []);

  useEffect(() => {
    const focus = readOnboardingFocus();
    if (focus && focus.screen !== screen) {
      clearOnboardingFocus();
      return;
    }
    if (!focus || focus.screen !== screen) return;

    const labels = ONBOARDING_FOCUS_TARGETS[focus.focus] || [];
    if (!labels.length) return;

    let highlighted = [];
    let observer = null;
    let attempts = 0;
    const normalizedLabels = labels.map(normalizeButtonText);

    const cleanupHighlights = () => {
      highlighted.forEach(element => {
        element.classList.remove('onboarding-action-highlight');
        element.removeEventListener('click', handleTargetClick);
      });
      highlighted = [];
    };

    function handleTargetClick() {
      cleanupHighlights();
      clearOnboardingFocus();
      observer?.disconnect();
    }

    const applyHighlight = () => {
      cleanupHighlights();
      const root = document.querySelector('[data-dashboard-content]') || document;
      const candidates = Array.from(root.querySelectorAll('button, a')).filter(element => {
        const text = normalizeButtonText(element.textContent || element.getAttribute('aria-label') || element.getAttribute('title'));
        return isVisibleOnboardingTarget(element) && normalizedLabels.some(label => text.includes(label));
      });

      highlighted = candidates.slice(0, focus.focus === 'connect-source' ? 5 : 1);
      highlighted.forEach(element => {
        element.classList.add('onboarding-action-highlight');
        element.addEventListener('click', handleTargetClick, { once:true });
      });
      if (highlighted[0]) highlighted[0].scrollIntoView({ block:'nearest', inline:'nearest', behavior:'smooth' });
      return highlighted.length > 0;
    };

    const retry = () => {
      attempts += 1;
      const found = applyHighlight();
      if (found || attempts >= 16) observer?.disconnect();
    };

    const timeout = setTimeout(retry, 180);
    observer = new MutationObserver(retry);
    const content = document.querySelector('[data-dashboard-content]');
    if (content) observer.observe(content, { childList:true, subtree:true });

    return () => {
      clearTimeout(timeout);
      observer?.disconnect();
      cleanupHighlights();
    };
  }, [screen, loadingOrders, loadingProducts, orders.length, products.length]);

  const handleUpdateOrder = (id, patch) => {
    const nextPatch = typeof patch === 'string' ? { status: patch } : (patch || {});
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...nextPatch } : o));
  };

  const productImageById = useMemo(
    () => new Map(products.map(product => [String(product.id), product.image_data || ''])),
    [products]
  );
  const ordersWithProductImages = useMemo(
    () => orders.map(order => ({
      ...order,
      items: Array.isArray(order.items)
        ? order.items.map(item => ({
            ...item,
            product_image_data: item.product_id ? productImageById.get(String(item.product_id)) || null : null,
          }))
        : order.items,
      product_image_data: order.product_id ? productImageById.get(String(order.product_id)) || null : null,
    })),
    [orders, productImageById]
  );
  const activeOrdersWithProductImages = useMemo(
    () => ordersWithProductImages.filter(order => !isIgnoredDashboardOrder(order)),
    [ordersWithProductImages]
  );
  const activeOrderCount = activeOrdersWithProductImages.length;
  // Read again after every batch, so the count is never old.
  const planState = currentPlan || user?.plan || {};
  const isFreeWorkspace = planState.plan === 'free' && !planState.paid;
  const setupOrdersLoading = loadingOrders && ordersWithProductImages.length === 0;
  const setupProductsLoading = loadingProducts && !productsLoaded;
  const setupRulesLoading = loadingExportRules && !exportRulesLoaded;
  const setupGuideSteps = buildSetupGuideSteps({
    orders: ordersWithProductImages,
    products,
    rules: exportRules,
    ordersLoading: setupOrdersLoading,
    productsLoading: setupProductsLoading,
    rulesLoading: setupRulesLoading,
  });
  const setupGuideProgress = setupGuideProgressFromSteps(setupGuideSteps);

  const assistantContext = {
    screen,
    setupProgress: setupGuideProgress,
    loading: {
      orders: setupOrdersLoading,
      products: setupProductsLoading,
      exportRules: setupRulesLoading,
    },
    counts: {
      orders: setupOrdersLoading ? null : activeOrderCount,
      products: setupProductsLoading ? null : products.length,
      exportRules: setupRulesLoading ? null : exportRules.length,
      setupDone: setupGuideProgress.done,
      setupTotal: setupGuideProgress.total,
    },
  };
  const screenMap = {
    home:      <HomeScreen user={user} orders={ordersWithProductImages} products={products} rules={exportRules} setupSteps={setupGuideProgress.loading ? [] : setupGuideSteps} ordersLoading={loadingOrders} ordersError={ordersError} onNavigate={setScreen} onRefresh={refreshFulfillmentSetup} onUserChange={onUserChange}/>,
    'ops-agent': <OpsAgentScreen onNavigate={setScreen} onDataChanged={refreshFulfillmentSetup} orders={ordersWithProductImages} products={products} rules={exportRules} onUpdateOrder={handleUpdateOrder} dateFormat={tweaks.dateFormat} dashboardContext={assistantContext}/>,
    sources:   <SourcesScreen orders={ordersWithProductImages} ordersLoading={loadingOrders} onOrdersChanged={refreshOrdersAndProducts} onNavigate={setScreen} autoSyncSettings={sourceSyncSettings} onAutoSyncSettingsChange={setSourceSyncSettings}/>,
    orders:    <OrdersScreen orders={ordersWithProductImages} products={products} ordersLoading={loadingOrders} ordersError={ordersError} onUpdateOrder={handleUpdateOrder} onProductsChanged={refreshOrdersAndProducts} onRefresh={() => syncLiveSources({ dueOnly:false })} syncing={syncing} dateFormat={tweaks.dateFormat} onSetDateFormat={v => setTweak('dateFormat', v)} onNavigate={setScreen}/>,
    products:  <ProductsScreen products={products} orders={ordersWithProductImages} ordersLoading={loadingOrders || loadingProducts} onProductsChanged={refreshOrdersAndProducts}/>,
    warehouses: <ExportScreen orders={ordersWithProductImages} products={products} ordersLoading={loadingOrders} onOrdersChanged={refreshFulfillmentSetup} onNavigate={setScreen} agentProps={{ onUpdateOrder:handleUpdateOrder, dateFormat:tweaks.dateFormat, dashboardContext:assistantContext }}/>,
    analytics: <AnalyticsScreen orders={ordersWithProductImages} products={products} ordersLoading={loadingOrders} onNavigate={setScreen}/>,
    help:      <SupportScreen user={user} screen={screen} orders={ordersWithProductImages} products={products}/>,
    settings:  <SettingsScreen user={user} onUserChange={onUserChange} onNavigate={setScreen}/>,
    approvals: <ApprovalsScreen products={products} rules={exportRules} onNavigate={setScreen} onCount={setApprovalCount} onDataChanged={refreshFulfillmentSetup}/>,
    'adobe-commerce-setup': <AdobeCommerceSetupScreen onNavigate={setScreen}/>,
    'adobe-commerce-identity': <AdobeCommerceIdentityScreen onNavigate={setScreen}/>,
  };
  const contentBackground = '#FFFFFF';

  const navigateFromSidebar = (nextScreen, query) => {
    setMobileNavOpen(false);
    setScreen(nextScreen, query);
  };
  const reviewCount = activeOrdersWithProductImages.filter(order => orderStateOf(order) === 'review').length;
  // Nothing to show while a warehouse pays for everything that goes out.
  const usage = isFreeWorkspace && planState.orderLimit && (planState.ordersUsed || !planState.warehousePays) ? { used:planState.ordersUsed, limit:planState.orderLimit } : null;

  return (
    <div className="dashboard-shell" data-side="seller">
      <div className="of-mobile-bar">
        <button type="button" onClick={() => setMobileNavOpen(open => !open)} aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileNavOpen}>
          {mobileNavOpen ? <X size={22} strokeWidth={1.9}/> : <MenuIcon size={22} strokeWidth={1.9}/>}
        </button>
        {[...CLIENT_NAV_GROUPS.flat(), ...CLIENT_NAV_FOOT].find(item => item.id === screen)?.label || 'Omnifill'}
      </div>
      <Sidebar active={screen} onNavigate={navigateFromSidebar} user={user} onLogout={onLogout} reviewCount={reviewCount} approvalCount={approvalCount} mobileOpen={mobileNavOpen}/>
      {leaving && <OfLeavePopup onStay={() => setLeaving(null)} onLeave={() => { setLeaving(null); leaving(); }}/>}
      <div className="dashboard-main">
        <OfTopBar>
          {approvalCount > 0 && <button type="button" className="is-waiting" onClick={() => setScreen('approvals')}>{ofPlural(approvalCount, 'pending approval')}</button>}
          {usage && <button type="button" onClick={() => setScreen('settings', 'tab=billing')}>{usage.used} of {usage.limit} free orders sent this month</button>}
          {!loadingOrders && activeOrderCount > 0 && <span>{ofPlural(activeOrderCount, 'order')}</span>}
        </OfTopBar>
        {notice && !noticeClosed && (
          <div className="of-news" role="status">
            <span>{notice}</span>
            <button type="button" className="of-icon" aria-label="Close" onClick={() => setNoticeClosed(true)}><X size={18} strokeWidth={1.8}/></button>
          </div>
        )}
        <div data-dashboard-content="true" style={{ flex:1, overflow: (screen === 'help' || screen === 'ops-agent') ? 'hidden' : 'auto', background:contentBackground }}>
          {loadingOrders && screen === 'orders'
            ? (
              <div style={{ padding:'24px 28px', display:'grid', gap:14 }} aria-label="Loading orders" role="status">
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:12 }}>
                  <SkeletonPill width={180} height={26} style={{ borderRadius:8 }}/>
                  <SkeletonPill width={120} height={32} style={{ borderRadius:8 }}/>
                </div>
                <div style={{ border:'1px solid #E5E7EB', borderRadius:10, background:'#fff', padding:16, display:'grid', gap:12 }}>
                  {[0, 1, 2, 3, 4, 5].map(row => (
                    <div key={row} style={{ display:'grid', gridTemplateColumns:'110px 1fr 140px 90px', gap:14, alignItems:'center' }}>
                      <SkeletonPill width="90%" height={14}/>
                      <SkeletonPill width={row % 2 === 0 ? '72%' : '58%'} height={14}/>
                      <SkeletonPill width="80%" height={14}/>
                      <SkeletonPill width="70%" height={20} style={{ borderRadius:6 }}/>
                    </div>
                  ))}
                </div>
              </div>
            )
            : <React.Fragment key={visit}>{screenMap[screen]}</React.Fragment>
          }
        </div>
      </div>
    </div>
  );
};

// ─── APP ROOT ──────────────────────────────────────────────────
const App = () => {
  const { user, loading, signup, login, verifyEmail, verifyMfa, transferAuth, resendVerification, forgotPassword, resetPassword, logout, refreshAuth } = useAuth();
  const { tweaks, setTweak, TweaksPanel } = useTweaks(TWEAK_DEFAULTS);
  const warehouseInvite = useWarehouseInvite(user, refreshAuth);
  const [buying, setBuying] = useState(() => planAskedInAddress()?.buy || '');
  const dashboardFeatures = useDashboardFeatureChunks(!!user && !buying);

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('signup') !== 'google') return;
    window.OmnifillAnalytics?.trackLead?.({
      content_name: 'Google signup',
      status: 'verified',
    });
    window.OmnifillAnalytics?.trackRegistration?.({
      content_name: 'Google signup',
    });
    params.delete('signup');
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  }, [user?.email]);

  if (loading || warehouseInvite.busy) {
    return <DashboardLoader/>;
  }

  if (!user || warehouseInvite.invite) {
    return (
      <AuthScreen
        key={user ? 'connect' : warehouseInvite.invite ? 'invite' : 'signin'}
        invite={warehouseInvite.invite && { ...warehouseInvite.invite, signedInAs:user?.email }}
        notice={warehouseInvite.notice}
        onJoin={warehouseInvite.join}
        onConnect={warehouseInvite.connect}
        onDecline={warehouseInvite.decline}
        onSwitchAccount={logout}
        onSignup={(email, password, intent) => signup(email, password, intent)}
        onLogin={(identifier, password) => login(identifier, password)}
        onVerifyEmail={(email, code) => verifyEmail(email, code)}
        onVerifyMfa={(payload) => verifyMfa(payload)}
        onTransferAuth={(token) => transferAuth(token)}
        onResendVerification={(email) => resendVerification(email)}
        onForgotPassword={(email) => forgotPassword(email)}
        onResetPassword={(email, code, password) => resetPassword(email, code, password)}
      />
    );
  }

  if (buying) return <OpenCheckout plan={buying} onStop={() => setBuying('')}/>;

  if (!dashboardFeatures.ready) {
    if (dashboardFeatures.error) {
      return (
        <div style={{ minHeight:'100vh', background:'#F8F9FA', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
          <div style={{ width:'100%', maxWidth:420, background:'#fff', border:'1px solid #E5E7EB', borderRadius:8, padding:24, textAlign:'center' }}>
            <h1 style={{ margin:'0 0 8px', fontSize:18, fontWeight:900, color:'#111827' }}>Dashboard could not load</h1>
            <p style={{ margin:'0 0 16px', fontSize:13, lineHeight:1.5, color:'#6B7280' }}>{dashboardFeatures.error}</p>
            <button type="button" onClick={() => window.location.reload()} style={{ background:'#006FDD', color:'#fff', border:'none', borderRadius:8, padding:'10px 13px', fontSize:13, fontWeight:900, cursor:'pointer' }}>Refresh</button>
          </div>
        </div>
      );
    }
    return <DashboardLoader/>;
  }

  return (
    <>
      <Dashboard tweaks={tweaks} setTweak={setTweak} user={user} notice={warehouseInvite.notice} onLogout={logout} onUserChange={refreshAuth}/>
      <TweaksPanel>
        <TweakSection title="Colors">
          <TweakColor id="accentBlue"  label="Primary Blue"/>
          <TweakColor id="accentGreen" label="Accent Green"/>
          <TweakColor id="sidebarBg"   label="Sidebar"/>
        </TweakSection>
      </TweaksPanel>
    </>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
