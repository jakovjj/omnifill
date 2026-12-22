(function () {
  const GA_ID = 'G-XNH68TGT26';
  const CLARITY_ID = 'wq79wk22zj';
  const META_PIXEL_ID = '659591973725729';
  const STORAGE_KEY = 'omnifill_cookie_consent_v1';
  const CONSENT_COOKIE = 'omnifill_cookie_consent_v1';
  const CONSENT_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
  const CONSENT_DENIED = {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  };

  function consentRecord(analytics) {
    return {
      necessary: true,
      analytics: Boolean(analytics),
      savedAt: new Date().toISOString(),
    };
  }

  function cookieDomainSuffix() {
    const host = window.location.hostname;
    if (host === 'omnifill.net' || host.endsWith('.omnifill.net')) return '; Domain=.omnifill.net';
    return '';
  }

  function readConsentCookie() {
    const prefix = `${CONSENT_COOKIE}=`;
    const value = document.cookie
      .split(';')
      .map(part => part.trim())
      .find(part => part.startsWith(prefix));
    if (!value) return null;
    try {
      return JSON.parse(decodeURIComponent(value.slice(prefix.length)));
    } catch {
      return null;
    }
  }

  function writeConsentCookie(consent) {
    try {
      const encoded = encodeURIComponent(JSON.stringify(consent));
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${CONSENT_COOKIE}=${encoded}; Max-Age=${CONSENT_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}${cookieDomainSuffix()}`;
    } catch {}
  }

  function clearConsentCookie() {
    try {
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secure}${cookieDomainSuffix()}`;
    } catch {}
  }

  function getSavedConsent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      return readConsentCookie();
    }
    const cookieConsent = readConsentCookie();
    if (cookieConsent) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cookieConsent)); } catch {}
    }
    return cookieConsent;
  }

  function saveConsent(analytics) {
    const consent = consentRecord(analytics);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch {}
    writeConsentCookie(consent);
  }

  function ensureGtag() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  }

  function googleAnalyticsConfig() {
    return {
      anonymize_ip: true,
      page_title: document.title,
      page_location: window.location.href,
      page_path: `${window.location.pathname}${window.location.search}`,
      site_host: window.location.hostname,
    };
  }

  function loadGoogleTag() {
    if (window.__omnifillGoogleTagLoaded) return;
    window.__omnifillGoogleTagLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
  }

  function consentState(analytics) {
    return {
      ...CONSENT_DENIED,
      analytics_storage: analytics ? 'granted' : 'denied',
    };
  }

  function setDefaultConsent() {
    if (window.__omnifillConsentDefaultSet) return;
    window.__omnifillConsentDefaultSet = true;
    ensureGtag();
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('consent', 'default', {
      ...CONSENT_DENIED,
      wait_for_update: 500,
    });
  }

  function updateConsent(analytics) {
    if (analytics || window.gtag) {
      ensureGtag();
      window.gtag('consent', 'update', consentState(analytics));
    }
    updateClarityConsent(analytics);
    if (analytics) loadMetaPixel();
    else revokeMetaPixelConsent();
  }

  function configureGoogleAnalytics() {
    if (window.__omnifillAnalyticsLoaded) return;
    window.__omnifillAnalyticsLoaded = true;
    loadGoogleTag();
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, googleAnalyticsConfig());
  }

  function loadAnalytics(analyticsGranted = false) {
    if (!analyticsGranted) {
      disableAnalytics();
      return;
    }
    window[`ga-disable-${GA_ID}`] = false;
    setDefaultConsent();
    updateConsent(true);
    configureGoogleAnalytics();
  }

  function loadClarity() {
    if (window.__omnifillClarityLoaded) return;
    window.__omnifillClarityLoaded = true;
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments);};
      t=l.createElement(r);
      t.async=1;
      t.src='https://www.clarity.ms/tag/'+i;
      y=l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t,y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
  }

  function updateClarityConsent(analytics) {
    if (analytics) loadClarity();
    if (!window.clarity) return;
    window.clarity('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: analytics ? 'granted' : 'denied',
    });
  }

  function ensureMetaQueue() {
    if (window.fbq && window.fbq.loaded) return;
    const fbq = function fbq() {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    if (!window._fbq) window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    window.fbq = fbq;
  }

  function loadMetaPixel() {
    if (navigator.globalPrivacyControl) return false;
    ensureMetaQueue();
    if (!window.__omnifillMetaPixelInitialized) {
      window.__omnifillMetaPixelInitialized = true;
      window.fbq('consent', 'grant');
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }
    if (!window.__omnifillMetaPixelLoaded) {
      window.__omnifillMetaPixelLoaded = true;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    return true;
  }

  function revokeMetaPixelConsent() {
    if (window.fbq) window.fbq('consent', 'revoke');
  }

  function metaPayload(parameters = {}) {
    return Object.fromEntries(
      Object.entries(parameters).filter(([, value]) => value !== undefined && value !== null && value !== '')
    );
  }

  function trackMetaEvent(eventName, parameters = {}) {
    const consent = getSavedConsent();
    if (!consent?.analytics) return false;
    if (!loadMetaPixel()) return false;
    window.fbq('track', eventName, metaPayload(parameters));
    return true;
  }

  function disableAnalytics() {
    window[`ga-disable-${GA_ID}`] = true;
    if (window.gtag) {
      window.gtag('consent', 'update', consentState(false));
    }
    if (window.clarity) {
      window.clarity('consentv2', {
        ad_Storage: 'denied',
        analytics_Storage: 'denied',
      });
    }
    revokeMetaPixelConsent();
  }

  function referrerHost() {
    if (!document.referrer) return '';
    try {
      return new URL(document.referrer).host;
    } catch {
      return '';
    }
  }

  function trackFirstPartyPageView() {
    if (navigator.globalPrivacyControl) return;
    if (window.__omnifillFirstPartyPageViewTracked) return;
    window.__omnifillFirstPartyPageViewTracked = true;
    const payload = JSON.stringify({
      siteHost: window.location.host,
      path: window.location.pathname,
      pageTitle: document.title,
      referrerHost: referrerHost(),
    });
    const blob = new Blob([payload], { type: 'application/json' });
    if (navigator.sendBeacon && navigator.sendBeacon('/api/site-page-view', blob)) return;
    fetch('/api/site-page-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
      credentials: 'same-origin',
    }).catch(() => {});
  }

  function addStyles() {
    if (document.getElementById('omnifill-cookie-consent-styles')) return;
    const style = document.createElement('style');
    style.id = 'omnifill-cookie-consent-styles';
    style.textContent = `
      .omnifill-cookie-backdrop {
        position: fixed;
        right: 18px;
        bottom: 18px;
        z-index: 10000;
        width: min(340px, calc(100vw - 24px));
        box-sizing: border-box;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .omnifill-cookie-modal {
        width: 100%;
        max-height: min(60vh, 420px);
        overflow: auto;
        background: #FFFFFF;
        border: 1px solid #E5E7EB;
        border-radius: 12px;
        box-shadow: 0 14px 34px rgba(17, 24, 39, 0.16);
        color: #111827;
      }
      .omnifill-cookie-body {
        padding: 16px 16px 12px;
      }
      .omnifill-cookie-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
      }
      .omnifill-cookie-icon {
        width: 34px;
        height: 34px;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 10px;
        background: #F3F4F6;
        color: #8B5E34;
      }
      .omnifill-cookie-icon svg {
        width: 20px;
        height: 20px;
      }
      .omnifill-cookie-title {
        margin: 0;
        font-size: 16px;
        line-height: 1.2;
        letter-spacing: 0;
        font-weight: 800;
        color: #1A1A2E;
      }
      .omnifill-cookie-copy {
        margin: 0;
        font-size: 13px;
        line-height: 1.5;
        color: #4B5563;
      }
      .omnifill-cookie-copy + .omnifill-cookie-copy {
        margin-top: 8px;
      }
      .omnifill-cookie-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 16px 16px;
      }
      .omnifill-cookie-inline {
        position: static;
        right: auto;
        bottom: auto;
        width: 100%;
        margin-top: 16px;
      }
      .omnifill-cookie-button {
        min-height: 38px;
        border: 1px solid #D1D5DB;
        border-radius: 10px;
        padding: 9px 12px;
        font: inherit;
        font-size: 13px;
        font-weight: 700;
        line-height: 1.2;
        cursor: pointer;
        background: #FFFFFF;
        color: #374151;
        flex: 1 1 0;
      }
      .omnifill-cookie-button:hover {
        border-color: #9CA3AF;
        color: #111827;
      }
      .omnifill-cookie-button-primary {
        border-color: #1E2433;
        background: #1E2433;
        color: #FFFFFF;
      }
      .omnifill-cookie-button-primary:hover {
        border-color: #111827;
        background: #111827;
        color: #FFFFFF;
      }
      .omnifill-cookie-link {
        color: #006FDD;
        font-weight: 700;
        text-decoration: none;
      }
      .omnifill-cookie-link:hover {
        text-decoration: underline;
      }
      @media (max-width: 560px) {
        .omnifill-cookie-backdrop {
          left: 10px;
          right: 10px;
          bottom: 10px;
          left: max(10px, env(safe-area-inset-left, 0px));
          right: calc(10px + env(safe-area-inset-right, 0px));
          bottom: calc(10px + env(safe-area-inset-bottom, 0px));
          width: auto;
          max-width: none;
        }
        .omnifill-cookie-modal {
          display: flex;
          flex-direction: column;
          max-height: min(320px, calc(100vh - 24px));
          max-height: min(320px, calc(100dvh - 20px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)));
          overflow: hidden;
          border-radius: 10px;
        }
        .omnifill-cookie-body {
          padding: 12px 12px 8px;
          overflow: auto;
          -webkit-overflow-scrolling: touch;
        }
        .omnifill-cookie-header {
          gap: 8px;
          margin-bottom: 8px;
        }
        .omnifill-cookie-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
        }
        .omnifill-cookie-icon svg {
          width: 17px;
          height: 17px;
        }
        .omnifill-cookie-title {
          font-size: 15px;
        }
        .omnifill-cookie-copy {
          font-size: 12px;
          line-height: 1.42;
        }
        .omnifill-cookie-actions {
          gap: 7px;
          padding: 0 12px 12px;
          flex-wrap: wrap;
          flex-shrink: 0;
        }
        .omnifill-cookie-button {
          min-height: 34px;
          padding: 8px 10px;
          font-size: 12px;
          border-radius: 8px;
          flex: 1 1 120px;
          min-width: 0;
        }
        .omnifill-cookie-inline {
          margin-top: 12px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function closeModal(modal) {
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
  }

  function renderModal() {
    if (document.getElementById('omnifill-cookie-consent')) return;
    addStyles();

    const backdrop = document.createElement('div');
    backdrop.id = 'omnifill-cookie-consent';
    backdrop.className = 'omnifill-cookie-backdrop';
    backdrop.setAttribute('role', 'presentation');
    backdrop.innerHTML = `
      <section class="omnifill-cookie-modal" role="dialog" aria-modal="true" aria-labelledby="omnifill-cookie-title" tabindex="-1">
        <div class="omnifill-cookie-body">
          <div class="omnifill-cookie-header">
            <span class="omnifill-cookie-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12.2 3.2a2.7 2.7 0 0 0 3.9 2.4 2.6 2.6 0 0 0 3.4 3.5 2.7 2.7 0 0 1-2.1 4.8 2.8 2.8 0 0 0-2.7 3.8 2.8 2.8 0 0 1-3.7 3.6A8.5 8.5 0 1 1 12.2 3.2Z"></path>
                <circle cx="8.5" cy="9" r="1"></circle>
                <circle cx="13.4" cy="10.8" r="1"></circle>
                <circle cx="9.8" cy="14.3" r="1"></circle>
              </svg>
            </span>
            <h2 class="omnifill-cookie-title" id="omnifill-cookie-title">Cookies</h2>
          </div>
          <p class="omnifill-cookie-copy">Required cookies keep sign-in and security working. Optional analytics and ad measurement help us improve Omnifill. <a class="omnifill-cookie-link" href="/privacy-policy">Privacy Policy</a></p>
        </div>
        <div class="omnifill-cookie-actions">
          <button class="omnifill-cookie-button" type="button" data-cookie-choice="necessary">Only required</button>
          <button class="omnifill-cookie-button omnifill-cookie-button-primary" type="button" data-cookie-choice="analytics">Allow analytics</button>
        </div>
      </section>
    `;

    backdrop.addEventListener('click', event => {
      const button = event.target.closest('[data-cookie-choice]');
      if (!button) return;
      const allowAnalytics = button.dataset.cookieChoice === 'analytics';
      saveConsent(allowAnalytics);
      if (allowAnalytics) loadAnalytics(true);
      else disableAnalytics();
      closeModal(backdrop);
    });

    const shouldInlineDashboardConsent =
      window.location.hostname === 'dashboard.omnifill.net' &&
      window.matchMedia &&
      window.matchMedia('(max-width: 560px)').matches;

    if (shouldInlineDashboardConsent) {
      backdrop.classList.add('omnifill-cookie-inline');
      const root = document.getElementById('root');
      if (root && root.parentNode) root.insertAdjacentElement('afterend', backdrop);
      else document.body.appendChild(backdrop);
    } else {
      document.body.appendChild(backdrop);
    }

    const dialog = backdrop.querySelector('.omnifill-cookie-modal');
    if (dialog) dialog.focus({ preventScroll: true });
  }

  function init() {
    trackFirstPartyPageView();
    const consent = getSavedConsent();
    if (consent) {
      loadAnalytics(Boolean(consent.analytics));
      return;
    }
    disableAnalytics();
    renderModal();
  }

  window.OmnifillCookieConsent = {
    open() {
      renderModal();
    },
    reset() {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      clearConsentCookie();
      window.location.reload();
    },
  };

  window.OmnifillAnalytics = {
    trackMetaEvent,
    trackLead(parameters = {}) {
      return trackMetaEvent('Lead', parameters);
    },
    trackRegistration(parameters = {}) {
      return trackMetaEvent('CompleteRegistration', parameters);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
