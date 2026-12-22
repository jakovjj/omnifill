(function () {
  const DASHBOARD_URL = 'https://dashboard.omnifill.net';

  const isHome = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
  const sectionPrefix = isHome ? '' : '/';

  const styles = `
    .omnifill-site-header,
    .omnifill-site-footer {
      box-sizing: border-box;
      font-family: 'Inter', sans-serif;
    }
    .omnifill-site-header *,
    .omnifill-site-footer * {
      box-sizing: border-box;
    }
    .omnifill-site-header a,
    .omnifill-site-footer a {
      text-decoration: none;
    }
    .omnifill-site-header {
      background: #fff;
      border-bottom: 1px solid #E5E7EB;
      min-height: 74px;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 24px;
      padding: 0 48px;
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .omnifill-site-logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: #1A1A2E;
      text-decoration: none;
      flex-shrink: 0;
    }
    .omnifill-site-logo img {
      width: 37px;
      height: 37px;
      object-fit: contain;
    }
    .omnifill-site-wordmark {
      font-size: 25px;
      font-weight: 800;
      letter-spacing: -0.6px;
      line-height: 1;
    }
    .omnifill-site-green { color: #73D04B; }
    .omnifill-site-blue { color: #006FDD; }
    .omnifill-site-nav {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      margin-left: auto;
      gap: 28px;
    }
    .omnifill-site-link {
      color: #4B5563;
      font-size: 15px;
      font-weight: 600;
      white-space: nowrap;
    }
    .omnifill-site-link:hover,
    .omnifill-site-footer a:hover {
      color: #1A1A2E;
      text-decoration: none;
    }
    .omnifill-site-cta {
      background: #FFFFFF;
      color: #006FDD;
      border: 1px solid #D8E4F2;
      border-radius: 8px;
      padding: 10px 20px;
      font-size: 14px;
      font-weight: 700;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .omnifill-site-cta:hover {
      color: #005BB8;
      background: #F8FBFF;
      border-color: #BFD7F2;
      text-decoration: none;
    }
    .omnifill-site-cta-prefix {
      display: none;
    }
    .omnifill-site-footer {
      border-top: 1px solid #E5E7EB;
      background: #fff;
      color: #9CA3AF;
      padding: 30px 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 12px;
      margin: 0;
    }
    .omnifill-site-footer-logo {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      color: #9CA3AF;
      margin-right: 4px;
    }
    .omnifill-site-footer-logo img {
      width: 20px;
      height: 20px;
      object-fit: contain;
      filter: grayscale(1);
      opacity: 0.58;
    }
    .omnifill-site-footer-wordmark {
      font-size: 14px;
      font-weight: 800;
      letter-spacing: -0.35px;
      line-height: 1;
      color: #9CA3AF;
    }
    .omnifill-site-footer a {
      color: #9CA3AF;
      font-weight: 500;
    }
    .omnifill-site-footer button {
      border: 0;
      padding: 0;
      background: transparent;
      color: #9CA3AF;
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }
    .omnifill-site-footer-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }
    .omnifill-site-divider {
      color: #D1D5DB;
    }
    @media (max-width: 760px) {
      .omnifill-site-header {
        height: auto;
        min-height: 64px;
        padding: 12px 14px 12px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 9px 11px;
      }
      .omnifill-site-logo { order: 1; gap: 8px; }
      .omnifill-site-logo img {
        width: 31px;
        height: 31px;
      }
      .omnifill-site-wordmark {
        font-size: 22px;
      }
      .omnifill-site-nav {
        order: 3;
        flex-basis: 100%;
        width: 100%;
        max-width: none;
        justify-content: center;
        margin-left: 0;
        gap: 12px;
        flex-wrap: nowrap;
        overflow: visible;
        padding: 0;
      }
      .omnifill-site-cta {
        order: 2;
        width: auto;
        margin: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 12px;
        border: 1px solid #DCEBFA;
        border-radius: 999px;
        background: #F8FBFF;
        color: #5F6B7A;
        font-size: 12px;
        font-weight: 700;
      }
      .omnifill-site-cta:hover {
        background: #EEF6FF;
        color: #1A1A2E;
      }
      .omnifill-site-cta-prefix {
        display: inline;
        font-weight: 500;
        color: #6B7280;
      }
      .omnifill-site-cta-action {
        color: #006FDD;
      }
      .omnifill-site-footer {
        padding: 24px 20px;
      }
    }
    @media (max-width: 460px) {
      .omnifill-site-header {
        padding: 10px 12px 12px;
      }
      .omnifill-site-nav {
        gap: 10px;
      }
      .omnifill-site-link {
        font-size: 13.5px;
      }
      .omnifill-site-cta {
        width: auto;
      }
    }
    @media (max-width: 360px) {
      .omnifill-site-logo img {
        width: 21px;
        height: 21px;
      }
      .omnifill-site-nav {
        gap: 8px;
      }
      .omnifill-site-link {
        font-size: 12px;
      }
    }
    /* ---- homepage header ---- */
    .omnifill-site-header {
      min-height: 84px;
      padding: 0 max(20px, calc((100vw - 1120px) / 2));
      background: rgba(255,255,255,0.92);
      -webkit-backdrop-filter: saturate(160%) blur(14px);
      backdrop-filter: saturate(160%) blur(14px);
      border-bottom: 0;
      transition: background 0.3s ease, box-shadow 0.3s ease;
    }
    .omnifill-site-header.is-scrolled {
      background: rgba(255,255,255,0.9);
      box-shadow: 0 12px 32px rgba(15,23,42,0.08);
    }
    .omnifill-site-logo { gap: 12px; }
    .omnifill-site-logo img {
      width: 48px;
      height: 48px;
      transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1.2);
    }
    .omnifill-site-logo:hover img { transform: rotate(-8deg) scale(1.06); }
    .omnifill-site-wordmark {
      font-size: 33px;
      font-weight: 900;
      letter-spacing: -1.1px;
    }
    .omnifill-site-nav { gap: 34px; }
    .omnifill-site-link {
      position: relative;
      color: #1F2937;
      font-size: 15.5px;
      font-weight: 700;
      padding: 6px 0;
    }
    .omnifill-site-link::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      border-radius: 2px;
      background: linear-gradient(90deg, #73D04B, #006FDD);
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .omnifill-site-link:hover::after { transform: scaleX(1); }
    .omnifill-site-cta { margin-left: 10px; background: #FFFFFF; color: #006FDD; border: 1px solid #006FDD; border-radius: 8px; padding: 11px 22px; font-size: 15px; font-weight: 700; box-shadow: none; }
    .omnifill-site-cta:hover { background: #EEF6FF; color: #006FDD; border-color: #006FDD; }
    .omnifill-site-cta .omnifill-site-cta-action { color: #006FDD; }
    .omnifill-site-header { border-bottom: 1px solid #E5EAF2; }
    @media (max-width: 760px) {
      .omnifill-site-header, .omnifill-site-header.is-scrolled { min-height: 64px; padding: 12px 16px 12px; background: rgba(255,255,255,0.97); }
      .omnifill-site-logo img { width: 36px; height: 36px; }
      .omnifill-site-wordmark { font-size: 26px; }
      .omnifill-site-nav { gap: 16px; }
      .omnifill-site-link { font-size: 14px; padding: 4px 0; }
      .omnifill-site-cta, .omnifill-site-cta:hover { margin-left: 0; padding: 8px 14px; font-size: 13px; border-radius: 8px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .omnifill-site-logo img, .omnifill-site-link::after { transition: none; }
    }
  `;

  function logo() {
    return `
      <a class="omnifill-site-logo" href="/" aria-label="Omnifill home">
        <img src="/assets/logo.webp" alt="">
        <span class="omnifill-site-wordmark">
          <span class="omnifill-site-green">Omni</span><span class="omnifill-site-blue">fill</span>
        </span>
      </a>
    `;
  }

  function addStyles() {
    if (document.getElementById('omnifill-public-site-styles')) return;
    const style = document.createElement('style');
    style.id = 'omnifill-public-site-styles';
    style.textContent = styles;
    document.head.appendChild(style);
  }

  function renderHeader() {
    const header = document.createElement('div');
    header.className = 'omnifill-site-header';
    header.setAttribute('role', 'banner');
    header.innerHTML = `
      ${logo()}
      <div class="omnifill-site-nav" role="navigation" aria-label="Public site navigation">
        <a class="omnifill-site-link" href="${sectionPrefix}#how-it-works">How it works</a>
        <a class="omnifill-site-link" href="/warehouses-next.html">For warehouses</a>
        <a class="omnifill-site-link" href="/docs">Docs</a>
      </div>
      <a class="omnifill-site-cta" href="${DASHBOARD_URL}">
        <span class="omnifill-site-cta-action">Sign in</span>
      </a>
    `;
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const mount = document.querySelector('[data-public-header]');
    if (mount) {
      mount.replaceWith(header);
    } else {
      document.body.insertBefore(header, document.body.firstChild);
    }
  }

  function renderFooter() {
    const footer = document.createElement('div');
    footer.className = 'omnifill-site-footer';
    footer.setAttribute('role', 'contentinfo');
    footer.innerHTML = `
      <span class="omnifill-site-footer-logo">
        <img src="/assets/logo.webp" alt="">
        <span class="omnifill-site-footer-wordmark">Omnifill</span>
      </span>
      <span class="omnifill-site-footer-meta">© 2025-2026 <span data-public-version></span></span>
      <span class="omnifill-site-divider">|</span>
      <a href="mailto:contact@omnifill.net">contact@omnifill.net</a>
      <span class="omnifill-site-divider">|</span>
      <a href="/privacy-policy">Privacy Policy</a>
      <span class="omnifill-site-divider">|</span>
      <a href="/terms-of-service">Terms of Service</a>
      <span class="omnifill-site-divider">|</span>
      <a href="/data-processing-agreement">DPA</a>
      <span class="omnifill-site-divider">|</span>
      <a href="/resources/">Resources</a>
      <span class="omnifill-site-divider">|</span>
      <button type="button" data-cookie-settings>Cookie settings</button>
      <span class="omnifill-site-divider">|</span>
      <a href="/status">System Status</a>
    `;
    footer.addEventListener('click', event => {
      if (!event.target.closest('[data-cookie-settings]')) return;
      window.OmnifillCookieConsent?.open?.();
    });
    const mount = document.querySelector('[data-public-footer]');
    if (mount) {
      footer.style.marginTop = mount.style.marginTop;
      mount.replaceWith(footer);
    } else {
      document.body.appendChild(footer);
    }
  }

  async function loadFooterVersion() {
    for (const path of ['/version.json', 'https://dashboard.omnifill.net/api/version']) {
      try {
        const response = await fetch(path, { cache: 'no-store' });
        if (!response.ok) continue;
        const data = await response.json();
        const mount = document.querySelector('[data-public-version]');
        if (mount && data?.version) {
          mount.textContent = `v${data.version}`;
          return;
        }
      } catch {}
    }
  }

  function init() {
    if (document.body.dataset.publicShell === 'off') return;
    addStyles();
    if (!document.querySelector('.omnifill-site-header')) renderHeader();
    if (!document.querySelector('.omnifill-site-footer')) renderFooter();
    loadFooterVersion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
