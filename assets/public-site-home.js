(function () {
  const DASHBOARD_URL = 'https://dashboard.omnifill.net';
  // The sign-in pages use this header on their own subdomains, where "/" is the app itself.
  const HOME_URL = /^(dashboard|app|partner|admin)\./.test(window.location.hostname) ? 'https://omnifill.net/' : '/';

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
    /* ---- homepage header (adaptive frosted glass) ---- */
    .omnifill-site-header {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      min-height: 82px;
      padding: 0 max(24px, calc((100vw - 1180px) / 2));
      background: linear-gradient(180deg, rgba(6, 17, 31, 0.68) 0%, rgba(9, 25, 46, 0.50) 100%);
      -webkit-backdrop-filter: blur(18px) saturate(175%);
      backdrop-filter: blur(18px) saturate(175%);
      border-bottom: 1px solid rgba(148, 210, 255, 0.14);
      box-shadow: 0 8px 32px rgba(2, 8, 18, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }
    .omnifill-light-page { padding-top: 82px; }
    @media (max-width: 760px) { .omnifill-light-page { padding-top: 60px; } }
    .omnifill-site-header.is-light {
      background: rgba(255, 255, 255, 0.80);
      -webkit-backdrop-filter: blur(18px) saturate(180%);
      backdrop-filter: blur(18px) saturate(180%);
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.07);
    }
    .omnifill-site-logo { gap: 12px; }
    .omnifill-site-logo img {
      width: 46px;
      height: 46px;
      filter: drop-shadow(0 2px 10px rgba(78, 168, 255, 0.26));
      transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.25, 1.2), filter 0.3s ease;
    }
    .omnifill-site-header.is-light .omnifill-site-logo img { filter: none; }
    .omnifill-site-logo:hover img { transform: rotate(-8deg) scale(1.06); }
    .omnifill-site-wordmark {
      font-size: 32px;
      font-weight: 900;
      letter-spacing: -1px;
      text-shadow: 0 2px 14px rgba(0, 111, 221, 0.28);
      transition: text-shadow 0.3s ease;
    }
    .omnifill-site-header.is-light .omnifill-site-wordmark { text-shadow: none; }
    .omnifill-site-header:not(.is-light) .omnifill-site-green { color: #86E85E; }
    .omnifill-site-header:not(.is-light) .omnifill-site-blue { color: #4EA8FF; }
    .omnifill-site-nav { gap: 34px; }
    .omnifill-site-link {
      position: relative;
      color: rgba(235, 245, 255, 0.88);
      font-size: 15.5px;
      font-weight: 700;
      padding: 6px 0;
      transition: color 0.25s ease;
    }
    .omnifill-site-link:hover { color: #FFFFFF; }
    .omnifill-site-header.is-light .omnifill-site-link { color: #1F2937; }
    .omnifill-site-header.is-light .omnifill-site-link:hover { color: #0B1220; }
    .omnifill-site-link::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      border-radius: 2px;
      background: linear-gradient(90deg, #86E85E, #4EA8FF);
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .omnifill-site-link:hover::after { transform: scaleX(1); }
    .omnifill-site-cta {
      margin-left: 10px;
      background: linear-gradient(135deg, rgba(0, 111, 221, 0.28) 0%, rgba(59, 155, 255, 0.14) 100%);
      color: #FFFFFF;
      border: 1px solid rgba(96, 178, 255, 0.72);
      border-radius: 8px;
      padding: 11px 22px;
      font-size: 15px;
      font-weight: 700;
      -webkit-backdrop-filter: blur(14px) saturate(160%);
      backdrop-filter: blur(14px) saturate(160%);
      box-shadow: 0 8px 22px rgba(0, 111, 221, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.24);
      transition: background 0.25s ease, border-color 0.25s ease, color 0.25s ease, box-shadow 0.25s ease, transform 0.2s ease;
    }
    .omnifill-site-cta:hover {
      background: linear-gradient(135deg, rgba(0, 111, 221, 0.42) 0%, rgba(59, 155, 255, 0.22) 100%);
      color: #FFFFFF;
      border-color: #78BFFF;
      box-shadow: 0 0 0 3px rgba(0, 111, 221, 0.22), 0 10px 26px rgba(0, 111, 221, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.32);
      transform: translateY(-1px);
    }
    .omnifill-site-cta .omnifill-site-cta-action { color: inherit; }
    .omnifill-site-header.is-light .omnifill-site-cta {
      background: rgba(0, 111, 221, 0.08);
      color: #006FDD;
      border-color: rgba(0, 111, 221, 0.45);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65);
    }
    .omnifill-site-header.is-light .omnifill-site-cta:hover {
      background: rgba(0, 111, 221, 0.14);
      color: #005BB8;
      border-color: #006FDD;
      box-shadow: 0 6px 18px rgba(0, 111, 221, 0.16);
    }
    @media (max-width: 760px) {
      .omnifill-site-header { min-height: 64px; padding: 12px 16px 12px; }
      .omnifill-site-logo img { width: 36px; height: 36px; }
      .omnifill-site-wordmark { font-size: 26px; }
      .omnifill-site-nav { gap: 16px; }
      .omnifill-site-link { font-size: 14px; padding: 4px 0; }
      .omnifill-site-cta, .omnifill-site-cta:hover { margin-left: 0; padding: 8px 14px; font-size: 13px; border-radius: 8px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .omnifill-site-logo img, .omnifill-site-link::after { transition: none; }
    }
    /* ---- mobile: burger and menu sheet ---- */
    .omnifill-site-burger, .omnifill-site-sheet { display: none; }
    @media (max-width: 760px) {
      .omnifill-site-header { flex-wrap: nowrap !important; justify-content: space-between !important; min-height: 60px !important; padding: 8px 12px 8px 20px !important; }
      .omnifill-site-header .omnifill-site-nav, .omnifill-site-header > .omnifill-site-cta { display: none !important; }
      .omnifill-site-logo { min-height: 44px; display: inline-flex; align-items: center; }
      .omnifill-site-logo img { width: 32px !important; height: 32px !important; }
      .omnifill-site-wordmark { font-size: 23px !important; }
      .omnifill-site-burger { order: 9; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin-left: auto; padding: 0; border: 0; border-radius: 10px; background: transparent; color: #F0F7FF; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: color 0.25s ease; }
      .omnifill-site-header.is-light .omnifill-site-burger,
      html.omnifill-sheet-open .omnifill-site-burger { color: #111827; }
      html.omnifill-sheet-open .omnifill-site-header { background: rgba(255, 255, 255, 0.96) !important; border-bottom-color: rgba(15, 23, 42, 0.08) !important; }
      html.omnifill-sheet-open .omnifill-site-green { color: #73D04B !important; }
      html.omnifill-sheet-open .omnifill-site-blue { color: #006FDD !important; }
      .omnifill-site-burger:focus-visible { outline: 2px solid #006FDD; outline-offset: 2px; }
      .omnifill-site-burger svg line { transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease; transform-origin: 12px 12px; }
      .omnifill-site-burger[aria-expanded="true"] .l1 { transform: translateY(5px) rotate(45deg); }
      .omnifill-site-burger[aria-expanded="true"] .l2 { opacity: 0; }
      .omnifill-site-burger[aria-expanded="true"] .l3 { transform: translateY(-5px) rotate(-45deg); }
      .omnifill-site-sheet { display: block; position: fixed; left: 0; right: 0; top: 60px; bottom: 0; z-index: 60; background: #FFFFFF; padding: 8px 20px calc(24px + env(safe-area-inset-bottom)); overflow-y: auto; opacity: 0; visibility: hidden; transform: translateY(-8px); transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s linear 0.25s; }
      .omnifill-site-sheet.is-open { opacity: 1; visibility: visible; transform: none; transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s; }
      .omnifill-site-sheet a { text-decoration: none; }
      .omnifill-sheet-link { display: flex; align-items: center; justify-content: space-between; min-height: 56px; border-bottom: 1px solid #EEF1F5; color: #111827; font-size: 18px; font-weight: 700; }
      .omnifill-sheet-link svg { color: #9AA4B2; }
      .omnifill-sheet-actions { display: grid; gap: 12px; margin-top: 24px; }
      .omnifill-sheet-btn { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 52px; border-radius: 8px; font-size: 16px; font-weight: 800; background: #FFFFFF; }
      .omnifill-sheet-btn.is-seller { border: 1.5px solid #73D04B; color: #3D8F1E; }
      .omnifill-sheet-btn.is-warehouse { border: 1.5px solid #006FDD; color: #006FDD; }
      .omnifill-sheet-signin { display: block; margin-top: 20px; text-align: center; color: #4B5563; font-size: 15px; font-weight: 600; padding: 14px 12px; }
      .omnifill-sheet-signin b { color: #006FDD; }
      html.omnifill-sheet-open, html.omnifill-sheet-open body { overflow: hidden; }
      .omnifill-site-footer { display: grid !important; grid-template-columns: 1fr 1fr; gap: 0 20px !important; padding: 24px 20px calc(24px + env(safe-area-inset-bottom)) !important; }
      .omnifill-site-footer .omnifill-site-divider { display: none !important; }
      .omnifill-site-footer-logo { gap: 9px; margin: 0 0 14px; }
      .omnifill-site-footer-logo img { width: 26px; height: 26px; filter: none; opacity: 1; }
      .omnifill-site-footer-wordmark { font-size: 18px; color: #111827; }
      .omnifill-site-footer-meta { justify-self: end; margin-bottom: 14px; font-size: 13px; color: #6B7280; }
      .omnifill-site-footer a, .omnifill-site-footer button { display: flex !important; align-items: center; min-height: 44px; font-size: 15px !important; font-weight: 600; color: #374151; text-align: left; }
      .omnifill-site-footer a[href^="mailto:"] { grid-column: 1 / -1; min-height: 52px; margin-bottom: 6px; border-top: 1px solid #E5E7EB; border-bottom: 1px solid #E5E7EB; color: #006FDD; }
    }
    @media (max-width: 760px) and (prefers-reduced-motion: reduce) { .omnifill-site-sheet, .omnifill-site-burger svg line { transition: none; } }
  `;

  function logo() {
    return `
      <a class="omnifill-site-logo" href="${HOME_URL}" aria-label="Omnifill home">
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
        <a class="omnifill-site-link" href="/pricing">Pricing</a>
        <a class="omnifill-site-link" href="/docs">Docs</a>
        <a class="omnifill-site-link" href="/warehouses">Warehouse Partnerships</a>
        <a class="omnifill-site-link" href="https://github.com/jakovjj/omnifill" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
      <a class="omnifill-site-cta" href="${DASHBOARD_URL}">
        <span class="omnifill-site-cta-action">Sign in</span>
      </a>
    `;
    const chev = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.7 4.2H12L17.3 11.3H13Z" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd"/><path d="M13 12.7H17.3L12 19.8H7.7Z" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd" opacity=".6"/></svg>';
    const bag = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 8.4H19.6L20.8 21.2H3.2ZM8.2 11.2A3.8 3.8 0 0 0 15.8 11.2H14A2 2 0 0 1 10 11.2Z" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd"/><path d="M7.2 6.2A4.8 4.8 0 0 1 16.8 6.2H14.3A2.3 2.3 0 0 0 9.7 6.2Z" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd" opacity=".45"/></svg>';
    const wh = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 10.4H21.2V21H18.2V13.8H5.8V21H2.8ZM8.4 16.4H15.6V21H8.4Z" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd"/><path d="M12 3 21.6 8.2H2.4Z" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" fill-rule="evenodd" opacity=".45"/></svg>';
    const burger = document.createElement('button');
    burger.type = 'button';
    burger.className = 'omnifill-site-burger';
    burger.setAttribute('aria-label', 'Menu');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-controls', 'omnifill-site-sheet');
    burger.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" aria-hidden="true"><line class="l1" x1="4" y1="7" x2="20" y2="7"/><line class="l2" x1="4" y1="12" x2="15" y2="12" stroke-opacity=".6"/><line class="l3" x1="4" y1="17" x2="20" y2="17"/></svg>';
    header.appendChild(burger);
    const sheet = document.createElement('div');
    sheet.id = 'omnifill-site-sheet';
    sheet.className = 'omnifill-site-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Menu');
    sheet.innerHTML = `
      <nav aria-label="Menu">
        <a class="omnifill-sheet-link" href="/pricing">Pricing ${chev}</a>
        <a class="omnifill-sheet-link" href="/docs">Docs ${chev}</a>
        <a class="omnifill-sheet-link" href="/warehouses">Warehouse Partnerships ${chev}</a>
        <a class="omnifill-sheet-link" href="https://github.com/jakovjj/omnifill" target="_blank" rel="noopener noreferrer">GitHub ${chev}</a>
      </nav>
      <div class="omnifill-sheet-actions">
        <a class="omnifill-sheet-btn is-seller" href="${DASHBOARD_URL}">${bag}Get started free</a>
        <a class="omnifill-sheet-btn is-warehouse" href="/warehouses">${wh}Partner as a warehouse</a>
      </div>
      <a class="omnifill-sheet-signin" href="${DASHBOARD_URL}">Already have an account? <b>Sign in</b></a>
    `;
    const setOpen = open => {
      sheet.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      document.documentElement.classList.toggle('omnifill-sheet-open', open);
    };
    burger.addEventListener('click', () => setOpen(!sheet.classList.contains('is-open')));
    sheet.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && sheet.classList.contains('is-open')) { setOpen(false); burger.focus(); } });
    window.matchMedia('(min-width: 761px)').addEventListener('change', e => { if (e.matches) setOpen(false); });
    // <div data-public-header="light"> is for pages without a dark photo on top: a white header that keeps its own space.
    const mount = document.querySelector('[data-public-header]');
    const lightPage = mount?.dataset.publicHeader === 'light';
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      const hero = document.querySelector('.landing-hero, .static-hero, .wh-photo-hero');
      const pastHero = lightPage || (hero ? (hero.getBoundingClientRect().bottom <= header.offsetHeight + 8) : (window.scrollY > 8));
      header.classList.toggle('is-light', pastHero);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    if (mount) {
      mount.replaceWith(header);
    } else {
      document.body.insertBefore(header, document.body.firstChild);
    }
    header.after(sheet);
    if (lightPage) document.body.classList.add('omnifill-light-page');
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

  // Used by the sign-in pages: the same header bar with only the logo, placed inside
  // `container`. Returns a function that removes it again.
  function mountHeader({ container }) {
    addStyles();
    const header = document.createElement('div');
    header.className = 'omnifill-site-header';
    header.setAttribute('role', 'banner');
    header.innerHTML = logo();
    container.appendChild(header);
    return () => header.remove();
  }

  window.OmnifillPublicSite = { mountHeader };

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
