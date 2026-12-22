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
      min-height: 60px;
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
      gap: 8px;
      color: #1A1A2E;
      text-decoration: none;
      flex-shrink: 0;
    }
    .omnifill-site-logo img {
      width: 27px;
      height: 27px;
      object-fit: contain;
    }
    .omnifill-site-wordmark {
      font-size: 19px;
      font-weight: 800;
      letter-spacing: -0.5px;
      line-height: 1;
    }
    .omnifill-site-green { color: #73D04B; }
    .omnifill-site-blue { color: #006FDD; }
    .omnifill-site-nav {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      margin-left: auto;
      gap: 24px;
    }
    .omnifill-site-link {
      color: #6B7280;
      font-size: 14px;
      font-weight: 500;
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
      padding: 8px 18px;
      font-size: 13px;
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
        min-height: 60px;
        padding: 10px 14px 12px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 9px 11px;
      }
      .omnifill-site-logo {
        gap: 0;
      }
      .omnifill-site-logo img {
        width: 23px;
        height: 23px;
      }
      .omnifill-site-wordmark {
        display: none;
      }
      .omnifill-site-nav {
        width: auto;
        max-width: calc(100% - 36px);
        justify-content: center;
        margin-left: 0;
        gap: 12px;
        flex-wrap: nowrap;
        overflow: visible;
        padding: 0;
      }
      .omnifill-site-cta {
        width: min(340px, 100%);
        margin: 1px auto 0;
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
        font-size: 12.5px;
      }
      .omnifill-site-cta {
        width: min(320px, 100%);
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
        <a class="omnifill-site-link" href="${sectionPrefix}#pricing">Early access</a>
        <a class="omnifill-site-link" href="/resources/">Resources</a>
        <a class="omnifill-site-link" href="/docs">Docs</a>
      </div>
      <a class="omnifill-site-cta" href="${DASHBOARD_URL}">
        <span class="omnifill-site-cta-prefix">Already have an account?</span>
        <span class="omnifill-site-cta-action">Log in</span>
      </a>
    `;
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
