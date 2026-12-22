const IconBase = ({ size = 16, strokeWidth = 2, color = 'currentColor', style, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={style}>
    {children}
  </svg>
);

const ArrowRight = props => <IconBase {...props}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></IconBase>;
const Check = props => <IconBase {...props}><path d="M20 6 9 17l-5-5"/></IconBase>;
const Close = props => <IconBase {...props}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></IconBase>;
const MapPin = props => <IconBase {...props}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></IconBase>;
const Bot = props => <IconBase {...props}><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></IconBase>;
const ShieldCheck = props => <IconBase {...props}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></IconBase>;
const BookOpen = props => <IconBase {...props}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></IconBase>;
const ShoppingBag = props => <IconBase {...props}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></IconBase>;
const Warehouse = props => <IconBase {...props}><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/><rect width="12" height="12" x="6" y="10"/></IconBase>;
const Copy = props => <IconBase {...props}><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></IconBase>;
const Tag = props => <IconBase {...props}><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></IconBase>;
const CircleCheck = props => <IconBase {...props}><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></IconBase>;
const Package = props => <IconBase {...props}><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/></IconBase>;
const Refresh = props => <IconBase {...props}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></IconBase>;
const Folder = props => <IconBase {...props}><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></IconBase>;
const Code = props => <IconBase {...props}><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></IconBase>;
const Mail = props => <IconBase {...props}><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></IconBase>;
const FileSheet = props => <IconBase {...props}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/></IconBase>;
const BarChart = props => <IconBase {...props}><path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M12 16V8"/><path d="M17 16v-6"/></IconBase>;

const DASHBOARD_URL = 'https://dashboard.omnifill.net';
const CONTACT_EMAIL = 'contact@omnifill.net';
const WAREHOUSE_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Warehouse workspace')}`;

// 240x120 equirectangular world land bitmask (Natural Earth 110m, latitudes >= -60deg).
const WORLD_MASK_W = 240;
const WORLD_MASK_H = 120;
const WORLD_MASK_B64 = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj/z////3EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/++f///w8AAPADgAEAAOADAAAAAAAAAAAAAAAg3N4f/v///wcAAB8AAAAAAAA4AAAAAAAAAAAAAAADAOAH/P///wcAAA4AAAAAAAAwAAAAAAAAAAAAAAC8cQwBAP///wcAAAAAAIAHAMD/DwDwAAAAAAAAAOAAAAAAAPz//wMAAAAAAGAAAPz/AQAAAAAAAAAAAOBdc/MDAPj//wEAAAAAABjAwP///z9gAAAAA4AAAED8A/P/AOD//wEAAAAAADjg/v///z//HwCAAPj/A0/8X4PwB/D//wAAAOA/AADh/v///////wM+A/7///8Pw56BB+D/DwAAAPz/Y+zf/f//////////N/D///////+Bf/D/AQAAAP7/x////v//////////GP7//////7/wJ+AfAH4AAD9++P//////////////AOD//////88GH8AfAAwAwJ////////////////9/APz//////wNxDIAPAAAA8M///////////////98/APzf/////wHwAwAGAAAA+M///////////////+ADAPAB+P///wHwMwAAAAAA8A//////////////ZBgAAIACgP///wPgfwAAAAAQAAf///////////8fAA4AACAAAP///z/gfwAAAAAwYMf///////////8PAB8AAAQAAP7////5/wMAAABoQOj///////////8DAA8AAAAAgPz////5/wcAAADs+P////////////9/AAcAAAAAAPj////7/wMAAADg+f////////////9/AAEAAAAAAPj/////zwAAAAAw/v////////////+/AAAAAAAAAPD/////Gw4AAACg//////////////8fAAAAAAAAAOD/////HxAAAADA//////////////8fAAAAAAAAAOD//////wAAAACA//9P/vj///////8PAAAAAAAAAOD/////EwAAAACA//wHfPz////////HAAAAAAAAAOD/////AQAAAAD8g/EH8Pj////////gAAAAAAAAAOD/////AAAAAAD8Aebn+fH//////z8AAAAAAAAAAOD///9/AAAAAAD8AGT8//H//////xpgAAAAAAAAAMD///8/AAAAAAD8AMT8//H/////fzggAAAAAAAAAID///8fAAAAAABwdAD8/////////zE4AAAAAAAAAID///8fAAAAAACwfwBD/////////zA/AAAAAAAAAAD+//8PAAAAAAD4fwAA/////////wAHAAAAAAAAAAD8//8DAAAAAAD8/2OA/////////4EAAAAAAAAAAADo//8DAAAAAAD8/+///////////wEAAAAAAAAAAADo/wkCAAAAAAD+//////z//////wEAAAAAAAAAAADYfwACAAAAAID///8///n//////wEAAAAAAAAAAACgfwAWAAAAAMD///9//+H//////wAAAAAAAAAAAAAgfwAAAAAAAMD///9//jPg////fwAAAAAAAAAAAAAAfgAAAAAAAOD//////H/A////PwEAAAAAAAAAAAAAfAAIAAAAAOD//////f/A/+f/BwAAAAAAAAAAAAAAfDBwAAAAAOD/////+X8A/sN/AAAAAAAAAAAAAAAA+DgAAwAAAOD/////+T8A/oB/AwAAAAAAAAAAAAAA4B8AAAAAAOD/////8x8AfoB/AAMAAAAAAAAAAAAAgPwAAAAAAOD/////8wcAPoD+AAEAAAAAAAAAAAAAAPgBAAAAAOD/////7wEAHAD+AQEAAAAAAAAAAAAAAMAAAAAAAOD/////PwAAHAD8AQQAAAAAAAAAAAAAAICAAgAAAMD/////HwMAGADgAAoAAAAAAAAAAAAAAADBfgAAAID//////wMAGABAAAAAAAAAAAAAAAAAAADy/wAAAID//////wEAIAAGAAwAAAAAAAAAAAAAAADw/wEAAAD//////wEAIAAIAAgAAAAAAAAAAAAAAADw/x8AAAD8+P///wAAAAAZYAAAAAAAAAAAAAAAAADg/z8AAAAAwP///wAAAAAbMAAAAAAAAAAAAAAAAADw/z8AAAAAwP//fwAAAAAWfAAAAAAAAAAAAAAAAAD4/38AAAAAwP//HwAAAAAcficAAAAAAAAAAAAAAAD8//8BAAAAwP//DwAAAAAYPiABAAAAAAAAAAAAAAD8//8DAAAAwP//BwAAAAA4vgEaAAAAAAAAAAAAAAD8//8/AAAAgP//BwAAAABwEBL+AAAAAAAAAAAAAAD8////AAAAAP//AwAAAABgAADwAQAAAAAAAAAAAAD8////AQAAAP//AwAAAADABADyAwEAAAAAAAAAAAD4////AQAAAP7/AwAAAAAAHADwBgQAAAAAAAAAAADw////AAAAAP7/BwAAAAAAAAQADAAAAAAAAAAAAADw//9/AAAAAP7/BwAAAAAAAAAAAAAAAAAAAAAAAADg//9/AAAAAP7/BwAAAAAAAICHAAAAAAAAAAAAAADg//8/AAAAAP//BwEAAAAAANDHAAAAAAAAAAAAAADA//8/AAAAAP//hwMAAAAAAPjHAQAAAAAAAAAAAAAA//8/AAAAAP//4QEAAAAAAPzfAQAAAAAAAAAAAAAA/v8/AAAAAP//4AEAAAAAAP7/AwAAAAAAAAAAAAAA/v8fAAAAAP5/wAAAAAAAgP//ByAAAAAAAAAAAAAA/v8fAAAAAP7/4AAAAAAA4P//D0AAAAAAAAAAAAAA/v8HAAAAAPz/4AAAAAAA8P//HwAAAAAAAAAAAAAA/v8AAAAAAPx/YAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/38AAAAAAPgfAAAAAAAA4P//PwAAAAAAAAAAAAAA/z8AAAAAAPAPAAAAAAAA4P//PwAAAAAAAAAAAAAA/x8AAAAAAPAHAAAAAAAA4B/+PwAAAAAAAAAAAAAA/w8AAAAAAPABAAAAAAAA4Af0HwAAAAAAAAAAAAAA/wMAAAAAAAAAAAAAAAAAAADwDwAIAAAAAAAAAACA/wMAAAAAAAAAAAAAAAAAAADgDwAQAAAAAAAAAACA/wEAAAAAAAAAAAAAAAAAAADAAgBwAAAAAAAAAACAfwAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAQAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAMAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAgwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

const DEG2RAD = Math.PI / 180;

let cachedGlobeDots = null;
function getGlobeDots() {
  if (cachedGlobeDots) return cachedGlobeDots;
  const bin = atob(WORLD_MASK_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const dots = [];
  const N = 8600;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2;
    const lat = Math.asin(y) / DEG2RAD;
    if (lat < -60) continue;
    const theta = goldenAngle * i;
    const lon = (((theta / DEG2RAD) % 360) + 540) % 360 - 180;
    const mx = Math.floor(((lon + 180) / 360) * WORLD_MASK_W) % WORLD_MASK_W;
    const my = Math.max(0, Math.min(WORLD_MASK_H - 1, Math.floor(((90 - lat) / 180) * WORLD_MASK_H)));
    const idx = my * WORLD_MASK_W + mx;
    if (bytes[idx >> 3] & (1 << (idx & 7))) {
      const phi = lat * DEG2RAD;
      const lam = lon * DEG2RAD;
      const cPhi = Math.cos(phi);
      dots.push([cPhi * Math.sin(lam), Math.sin(phi), cPhi * Math.cos(lam)]);
    }
  }
  cachedGlobeDots = dots;
  return dots;
}

function latLonToVec(lat, lon) {
  const phi = lat * DEG2RAD;
  const lam = lon * DEG2RAD;
  const cPhi = Math.cos(phi);
  return [cPhi * Math.sin(lam), Math.sin(phi), cPhi * Math.cos(lam)];
}

function rotatePoint(x, y, z, cosLon, sinLon, cosLat, sinLat) {
  const x1 = x * cosLon - z * sinLon;
  const z1 = x * sinLon + z * cosLon;
  const y2 = y * cosLat - z1 * sinLat;
  const z2 = y * sinLat + z1 * cosLat;
  return [x1, y2, z2];
}

const HeroGlobe = ({ cursor, cardRef }) => {
  const canvasRef = React.useRef(null);
  const cursorRef = React.useRef(cursor);
  const cycleStartRef = React.useRef(performance.now());
  const redrawRef = React.useRef(null);

  React.useEffect(() => {
    cursorRef.current = cursor;
    cycleStartRef.current = performance.now();
    if (redrawRef.current) redrawRef.current();
  }, [cursor]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dots = getGlobeDots();
    let reducedMotion = false;
    try {
      reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {}
    const initialGeo = HERO_STORIES[cursorRef.current].geo;
    let curLat = initialGeo.view.lat;
    let curLon = initialGeo.view.lon;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pixelW = 0;
    let pixelH = 0;
    let cardBox = null;
    let rafId = 0;
    let lastTime = performance.now();

    const measure = () => {
      const hero = canvas.parentElement;
      if (!hero) return false;
      const rect = hero.getBoundingClientRect();
      const nextW = rect.width || hero.clientWidth || window.innerWidth || 0;
      const nextH = rect.height || hero.clientHeight || 0;
      if (nextW < 2 || nextH < 2) return false;
      width = nextW;
      height = nextH;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextPW = Math.max(1, Math.round(width * dpr));
      const nextPH = Math.max(1, Math.round(height * dpr));
      if (nextPW !== pixelW || nextPH !== pixelH) {
        pixelW = nextPW;
        pixelH = nextPH;
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      if (cardRef && cardRef.current) {
        const cr = cardRef.current.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0) {
          cardBox = {
            left: cr.left - rect.left,
            top: cr.top - rect.top,
            right: cr.right - rect.left,
            bottom: cr.bottom - rect.top,
            width: cr.width,
            height: cr.height,
          };
        } else {
          cardBox = null;
        }
      } else {
        cardBox = null;
      }
      return true;
    };

    const renderFrame = (now) => {
      if (width < 2 || height < 2) {
        if (!measure()) {
          rafId = window.requestAnimationFrame(renderFrame);
          return;
        }
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const ex = HERO_STORIES[cursorRef.current];
      const geo = ex.geo;
      const elapsed = (now - cycleStartRef.current) / 1000;
      const driftLon = reducedMotion ? 0 : Math.sin(now * 0.00032) * 2.2;
      const driftLat = reducedMotion ? 0 : Math.cos(now * 0.00024) * 1.1;

      const targetLon = geo.view.lon + driftLon;
      const targetLat = geo.view.lat + driftLat;
      if (reducedMotion) {
        curLon = targetLon;
        curLat = targetLat;
      } else {
        const dLon = ((targetLon - curLon + 540) % 360) - 180;
        const ease = 1 - Math.exp(-3.4 * dt);
        curLon += dLon * ease;
        curLat += (targetLat - curLat) * ease;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isDesktop = width > 1100;
      const isTablet = width > 720 && width <= 1100;
      const R = isDesktop
        ? Math.min(height * 0.45, width * 0.215, 290)
        : isTablet
          ? Math.min(height * 0.34, 215)
          : Math.min(width * 0.42, 165);
      if (R < 20) return;

      const cx = isDesktop
        ? (cardBox ? Math.min(width - R * 0.52, cardBox.left + cardBox.width * 0.58) : width * 0.78)
        : isTablet
          ? width * 0.80
          : width * 0.84;
      const cy = isDesktop
        ? Math.max(R * 0.76, height * 0.44)
        : isTablet
          ? height * 0.34
          : height * 0.22;
      const globeAlpha = isDesktop ? 1 : (isTablet ? 0.62 : 0.40);

      // 1. Soft ambient atmospheric glow behind the globe
      ctx.save();
      ctx.globalAlpha = globeAlpha;
      const halo = ctx.createRadialGradient(cx, cy, R * 0.35, cx, cy, R * 1.45);
      halo.addColorStop(0, 'rgba(0, 111, 221, 0.20)');
      halo.addColorStop(0.55, 'rgba(0, 217, 166, 0.06)');
      halo.addColorStop(1, 'rgba(6, 17, 31, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // 2. Sphere body with subtle directional shading
      const bodyGrad = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.34, R * 0.08, cx, cy, R);
      bodyGrad.addColorStop(0, 'rgba(18, 43, 76, 0.72)');
      bodyGrad.addColorStop(0.68, 'rgba(8, 22, 42, 0.82)');
      bodyGrad.addColorStop(1, 'rgba(4, 11, 22, 0.90)');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Crisp subtle atmosphere rim
      const rimGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rimGrad.addColorStop(0, 'rgba(148, 226, 255, 0.24)');
      rimGrad.addColorStop(0.45, 'rgba(0, 217, 166, 0.14)');
      rimGrad.addColorStop(1, 'rgba(0, 111, 221, 0.06)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      const lonRad = curLon * DEG2RAD;
      const latRad = curLat * DEG2RAD;
      const cosLon = Math.cos(lonRad);
      const sinLon = Math.sin(lonRad);
      const cosLat = Math.cos(latRad);
      const sinLat = Math.sin(latRad);

      // 3. Subtle latitude / longitude graticule (front hemisphere only)
      ctx.strokeStyle = 'rgba(148, 200, 255, 0.045)';
      ctx.lineWidth = 0.8;
      for (const gLat of [-30, 0, 30, 60]) {
        ctx.beginPath();
        let started = false;
        for (let l = -180; l <= 180; l += 6) {
          const v = latLonToVec(gLat, l);
          const p = rotatePoint(v[0], v[1], v[2], cosLon, sinLon, cosLat, sinLat);
          if (p[2] > 0.02) {
            const sx = cx + p[0] * R;
            const sy = cy - p[1] * R;
            if (!started) { ctx.moveTo(sx, sy); started = true; }
            else ctx.lineTo(sx, sy);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }
      for (let gLon = -150; gLon <= 180; gLon += 30) {
        ctx.beginPath();
        let started = false;
        for (let la = -60; la <= 84; la += 6) {
          const v = latLonToVec(la, gLon);
          const p = rotatePoint(v[0], v[1], v[2], cosLon, sinLon, cosLat, sinLat);
          if (p[2] > 0.02) {
            const sx = cx + p[0] * R;
            const sy = cy - p[1] * R;
            if (!started) { ctx.moveTo(sx, sy); started = true; }
            else ctx.lineTo(sx, sy);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Precompute active origin unit vectors for regional dot glow
      const originVecs = geo.origins.map(o => latLonToVec(o.lat, o.lon));

      // 4. Land dots (back hemisphere faint, front hemisphere crisp with active-region cyan glow)
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const x1 = d[0] * cosLon - d[2] * sinLon;
        const z1 = d[0] * sinLon + d[2] * cosLon;
        const y2 = d[1] * cosLat - z1 * sinLat;
        const z2 = d[1] * sinLat + z1 * cosLat;
        const sx = cx + x1 * R;
        const sy = cy - y2 * R;

        if (z2 < 0) {
          ctx.fillStyle = 'rgba(120, 175, 235, 0.055)';
          ctx.fillRect(sx - 0.65, sy - 0.65, 1.3, 1.3);
        } else {
          let proximity = 0;
          for (let j = 0; j < originVecs.length; j++) {
            const ov = originVecs[j];
            const dp = d[0] * ov[0] + d[1] * ov[1] + d[2] * ov[2];
            if (dp > 0.945) {
              const pGlow = (dp - 0.945) / 0.055;
              if (pGlow > proximity) proximity = pGlow;
            }
          }
          const depth = Math.pow(z2, 0.65);
          const r = 0.95 + 0.85 * depth + proximity * 0.45;
          if (proximity > 0.05) {
            const a = Math.min(0.95, 0.35 + 0.55 * depth + proximity * 0.35);
            ctx.fillStyle = `rgba(${Math.round(186 - proximity * 155)}, ${Math.round(220 + proximity * 27)}, ${Math.round(255 - proximity * 71)}, ${a.toFixed(3)})`;
          } else {
            const a = 0.16 + 0.58 * depth;
            ctx.fillStyle = `rgba(186, 220, 255, ${a.toFixed(3)})`;
          }
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Active order origin pins + city pills + pointer line to HeroNarrative card
      const projectedPins = [];
      const pulsePhase = reducedMotion ? 0.35 : ((now * 0.0007) % 1);
      const pulse2Phase = reducedMotion ? 0.7 : (((now * 0.0007) + 0.5) % 1);

      for (let i = 0; i < geo.origins.length; i++) {
        const origin = geo.origins[i];
        const ov = originVecs[i];
        const p = rotatePoint(ov[0], ov[1], ov[2], cosLon, sinLon, cosLat, sinLat);
        if (p[2] <= 0.04) continue;

        const px = cx + p[0] * R;
        const py = cy - p[1] * R;
        projectedPins.push({ x: px, y: py, z: p[2], origin });

        // Expanding ripples
        for (const ph of [pulsePhase, pulse2Phase]) {
          const rr = 5 + ph * 22;
          const ra = (1 - ph) * 0.55;
          ctx.strokeStyle = `rgba(31, 247, 184, ${ra.toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(px, py, rr, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Glow core
        const pinGlow = ctx.createRadialGradient(px, py, 0, px, py, 14);
        pinGlow.addColorStop(0, 'rgba(31, 247, 184, 0.62)');
        pinGlow.addColorStop(1, 'rgba(31, 247, 184, 0)');
        ctx.fillStyle = pinGlow;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1FF7B8';
        ctx.beginPath();
        ctx.arc(px, py, 4.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // City pill label (desktop & tablet)
        if (isDesktop || isTablet) {
          ctx.font = '700 11px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
          const textW = ctx.measureText(origin.label).width;
          const padX = 9;
          const pillW = textW + padX * 2 + 10;
          const pillH = 22;
          const alignLeft = origin.labelSide === 'left';
          const pillX = alignLeft ? (px - pillW - 11) : (px + 11);
          const pillY = py - pillH / 2 - 2;

          ctx.fillStyle = 'rgba(6, 17, 31, 0.84)';
          ctx.strokeStyle = 'rgba(31, 247, 184, 0.42)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(pillX, pillY, pillW, pillH, 11);
          } else {
            ctx.rect(pillX, pillY, pillW, pillH);
          }
          ctx.fill();
          ctx.stroke();

          // Tiny green indicator dot inside pill
          ctx.fillStyle = '#1FF7B8';
          ctx.beginPath();
          ctx.arc(pillX + 9, pillY + pillH / 2, 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#F0FDFA';
          ctx.textBaseline = 'middle';
          ctx.fillText(origin.label, pillX + 16, pillY + pillH / 2 + 0.5);
        }
      }

      // 7. Architectural leader pointer from active pin(s) to the floating HeroNarrative card
      if (isDesktop && cardBox && projectedPins.length > 0) {
        const lineFade = reducedMotion ? 1 : Math.min(1, Math.max(0, (elapsed - 0.15) / 0.45));
        for (let i = 0; i < projectedPins.length; i++) {
          const pin = projectedPins[i];
          const targetX = projectedPins.length === 1
            ? cardBox.left + 44
            : cardBox.left + (i === 0 ? cardBox.width * 0.68 : cardBox.width * 0.24);
          const targetY = cardBox.top;

          // Only connect cleanly when pin is above or left of the card
          if (pin.y < targetY - 12 || pin.x < cardBox.left - 12) {
            const elbowY = pin.y < targetY - 24
              ? pin.y + (targetY - pin.y) * 0.52
              : targetY - 16;

            const grad = ctx.createLinearGradient(pin.x, pin.y, targetX, targetY);
            grad.addColorStop(0, `rgba(31, 247, 184, ${(0.82 * lineFade).toFixed(3)})`);
            grad.addColorStop(0.65, `rgba(115, 208, 75, ${(0.42 * lineFade).toFixed(3)})`);
            grad.addColorStop(1, `rgba(255, 255, 255, ${(0.34 * lineFade).toFixed(3)})`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(pin.x, pin.y + 6);
            ctx.lineTo(pin.x, elbowY);
            ctx.lineTo(targetX, elbowY);
            ctx.lineTo(targetX, targetY);
            ctx.stroke();

            // Crisp terminal anchor dot on the card border
            ctx.fillStyle = `rgba(31, 247, 184, ${(0.9 * lineFade).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(targetX, targetY, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(6, 17, 31, 0.9)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const scheduleRedraw = () => {
      measure();
      if (reducedMotion) {
        renderFrame(performance.now());
      }
    };
    redrawRef.current = scheduleRedraw;

    measure();
    const onResize = () => scheduleRedraw();
    window.addEventListener('resize', onResize, { passive: true });
    let ro = null;
    try {
      if ('ResizeObserver' in window && canvas.parentElement) {
        ro = new ResizeObserver(scheduleRedraw);
        ro.observe(canvas.parentElement);
        if (cardRef && cardRef.current) ro.observe(cardRef.current);
      }
    } catch {}

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      redrawRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
    };
  }, [cardRef]);

  return (
    <div className="hero-globe-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="hero-globe-canvas"/>
    </div>
  );
};

// Worked examples. Only sources Omnifill supports and features it has.
// Warehouses are described generically: these are illustrations, not customers.
const EXAMPLES = [
  {
    key: 'postal',
    country: 'fr',
    geo: {
      view: { lat: 21, lon: 12 },
      origins: [{ lat: 45.764, lon: 4.836, label: 'Lyon, FR', labelSide: 'right' }],
      routes: [{ from: [45.764, 4.836], to: [51.924, 4.478] }],
    },
    customer: 'Claire in Lyon paid through Stripe, with a Paris postal code.',
    omnifill: 'Omnifill flagged the mismatch and suggested the Lyon code.',
    warehouse: 'After you confirmed, the order went out in your warehouse\u2019s format.',
    source: 'stripe', sourceName: 'Stripe',
    countries: ['fr'],
    title: ['Postal code ', 'doesn\u2019t match', ' the city'],
    did: 'Claire paid through Stripe with a Paris postal code and a Lyon address. Omnifill flagged it and suggested the Lyon code.',
    steps: [
      ['Payment arrives', 'The Stripe payment syncs into Omnifill with the address exactly as Claire typed it.'],
      ['Address checked', 'Google Address Validation finds the street in Lyon, but 75011 is a Paris postal code.'],
      ['Flagged with a suggestion', 'Omnifill marks the order and suggests the Lyon postal code for that street. Nothing changes yet.'],
      ['You confirm, it ships', 'You accept the suggestion and the corrected order goes into the next warehouse file.'],
    ],
  },
  {
    key: 'twice',
    country: 'us',
    geo: {
      view: { lat: 16, lon: -96 },
      origins: [{ lat: 39.739, lon: -104.990, label: 'Denver, US', labelSide: 'right' }],
      routes: [{ from: [39.739, -104.990], to: [41.878, -87.630] }],
    },
    customer: 'Ethan in Denver shows up twice in a Kickstarter export.',
    omnifill: 'Omnifill held both rows as a possible duplicate.',
    warehouse: 'You kept one, so the warehouse packed one parcel.',
    source: 'kickstarter', sourceName: 'Kickstarter',
    countries: ['us'],
    title: ['Same backer, ', 'ordered twice', ''],
    did: 'Ethan from Denver appears twice in the Kickstarter export. Omnifill held both rows for your review.',
    steps: [
      ['Export imported', 'You upload the Kickstarter CSV. Columns, backers and reward names are read automatically.'],
      ['Duplicate spotted', 'Two rows share the same name, email and address, so Omnifill groups them as a possible duplicate.'],
      ['Held for review', 'Neither row goes to the warehouse while it waits. You see both side by side.'],
      ['One parcel', 'You keep the right one and ignore the other. Only one order goes into the batch.'],
    ],
  },
  {
    key: 'sku',
    country: 'gb',
    geo: {
      view: { lat: 27, lon: 6 },
      origins: [{ lat: 53.801, lon: -1.549, label: 'Leeds, UK', labelSide: 'right' }],
      routes: [{ from: [53.801, -1.549], to: [51.924, 4.478] }],
    },
    customer: 'Sophie in Leeds ordered a product name with no SKU on Shopify.',
    omnifill: 'Omnifill matched it to the SKU your warehouse stocks.',
    warehouse: 'The warehouse got the SKU it knows, not a guess.',
    source: 'shopify', sourceName: 'Shopify',
    countries: ['gb'],
    title: ['Product name, ', 'no SKU', ''],
    did: 'Sophie in Leeds ordered \u201cStarter Bundle, Blue\u201d. Omnifill matched it to the SKU your warehouse stocks.',
    steps: [
      ['Order syncs', 'The Shopify order arrives with a product name but no SKU your warehouse knows.'],
      ['Matched to a SKU', 'Omnifill compares the name with your product list and picks the SKU it matches.'],
      ['Flagged when unsure', 'If the name could be more than one product, the line is flagged for you instead of guessed.'],
      ['Remembered', 'The match is saved, so the next order with that product name maps on its own.'],
    ],
  },
  {
    key: 'routing',
    country: 'hr',
    geo: {
      view: { lat: 17, lon: -42 },
      origins: [
        { lat: 45.815, lon: 15.982, label: 'Zagreb, HR', labelSide: 'left' },
        { lat: 30.267, lon: -97.743, label: 'Austin, US', labelSide: 'right' },
      ],
      routes: [
        { from: [45.815, 15.982], to: [51.924, 4.478] },
        { from: [30.267, -97.743], to: [41.878, -87.630] },
      ],
    },
    customer: 'Orders from Zagreb and Austin arrived in one WooCommerce batch.',
    omnifill: 'Routing rules sent each order to the warehouse for its country.',
    warehouse: 'Each warehouse got only its own orders, in its own columns.',
    source: 'woocommerce', sourceName: 'WooCommerce',
    countries: ['hr', 'us'],
    title: ['One batch, ', 'two warehouses', ''],
    did: 'Orders from Zagreb and Austin arrived together. Each one went to the warehouse that ships to that country, in its own format.',
    steps: [
      ['Orders collected', 'New WooCommerce orders from Croatia and the United States land in the same batch.'],
      ['Routing rules', 'Your rules look at each order\u2019s country and pick the warehouse that ships there.'],
      ['Two formats', 'EU orders are written in your EU warehouse\u2019s columns, US orders in your US warehouse\u2019s.'],
      ['Two files out', 'Each warehouse receives only its own orders, by CSV or SFTP, ready to import.'],
    ],
  },
];

const HERO_STORIES = [
  ...EXAMPLES,
  {
    key: 'berlin',
    country: 'de',
    geo: {
      view: { lat: 25, lon: 18 },
      origins: [{ lat: 52.520, lon: 13.405, label: 'Berlin, DE', labelSide: 'right' }],
      routes: [{ from: [52.520, 13.405], to: [51.924, 4.478] }],
    },
    customer: 'Lena in Berlin typed a misspelled street and a Munich postal code on PayPal.',
    omnifill: 'Omnifill flagged both fields and pinned the verified Berlin address.',
    warehouse: 'Once you approved, the confirmed row went straight to your EU warehouse.',
  },
  {
    key: 'toronto',
    country: 'ca',
    geo: {
      view: { lat: 19, lon: -72 },
      origins: [{ lat: 43.653, lon: -79.383, label: 'Toronto, CA', labelSide: 'right' }],
      routes: [{ from: [43.653, -79.383], to: [41.878, -87.630] }],
    },
    customer: 'Marcus in Toronto ordered a collector\u2019s bundle on Shopify.',
    omnifill: 'Omnifill expanded the bundle into its three component SKUs automatically.',
    warehouse: 'The pick sheet listed all three SKUs with exact quantities.',
  },
  {
    key: 'madrid',
    country: 'es',
    geo: {
      view: { lat: 17, lon: 4 },
      origins: [{ lat: 40.417, lon: -3.704, label: 'Madrid, ES', labelSide: 'right' }],
      routes: [{ from: [40.417, -3.704], to: [51.924, 4.478] }],
    },
    customer: 'Nuria in Madrid bought a gift on Stripe with a different billing address.',
    omnifill: 'Omnifill kept the recipient\u2019s shipping details instead of the payer\u2019s.',
    warehouse: 'The parcel went to the right doorstep without manual edits.',
  },
  {
    key: 'newyork',
    country: 'us',
    geo: {
      view: { lat: 17, lon: -68 },
      origins: [{ lat: 40.713, lon: -74.006, label: 'New York, US', labelSide: 'right' }],
      routes: [{ from: [40.713, -74.006], to: [41.878, -87.630] }],
    },
    customer: 'Daniel in New York cancelled and refunded a Stripe order ten minutes later.',
    omnifill: 'Omnifill marked the refunded order as ignored before export.',
    warehouse: 'It never reached the US warehouse batch, saving a wasted shipment.',
  },
];

const HERO_NARRATIVE_CYCLE_MS = 10000;

const HeroNarrative = ({ cursor, onSelect, cardRef, onPauseChange }) => {
  const narrative = HERO_STORIES[cursor];
  return (
    <div
      className="hero-narrative"
      aria-label="Example order"
      onMouseEnter={() => onPauseChange && onPauseChange(true)}
      onMouseLeave={() => onPauseChange && onPauseChange(false)}
    >
      <div className="hero-narrative-slot" ref={cardRef}>
        <div className="hero-narrative-card" key={cursor}>
        <div className="hero-narrative-row is-customer">
          <span className="hero-narrative-marker nx-mark"><Package size={14} strokeWidth={2}/></span>
          <div className="hero-narrative-body">
            <span className="hero-narrative-label">
              Order
              {narrative.country && <img className="hero-narrative-flag" src={'/assets/circle-flags/flags/' + narrative.country + '.svg'} alt=""/>}
            </span>
            <p className="hero-narrative-text">{narrative.customer}</p>
          </div>
        </div>
        <div className="hero-narrative-row is-omnifill">
          <span className="hero-narrative-marker nx-mark"><img src="assets/logo.webp" alt="" width="16" height="16"/></span>
          <div className="hero-narrative-body">
            <span className="hero-narrative-label">Omnifill</span>
            <p className="hero-narrative-text">{narrative.omnifill}</p>
          </div>
        </div>
        <div className="hero-narrative-row is-warehouse">
          <span className="hero-narrative-marker nx-mark"><Warehouse size={14} strokeWidth={2}/></span>
          <div className="hero-narrative-body">
            <span className="hero-narrative-label">Warehouse</span>
            <p className="hero-narrative-text">{narrative.warehouse}</p>
          </div>
        </div>
          <span className="nx-narrative-progress" aria-hidden="true"/>
        </div>
      </div>
      <div className="hero-narrative-dots" role="tablist" aria-label="Order examples">
        {HERO_STORIES.map((item, idx) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={idx === cursor}
            aria-label={item.geo.origins.map(o => o.label).join(' & ')}
            className={'hero-narrative-dot' + (idx === cursor ? ' is-active' : '')}
            onClick={() => onSelect(idx)}
          />
        ))}
      </div>
      <p className="hero-narrative-sr" aria-live="polite" aria-atomic="true">
        {narrative.customer + ' ' + narrative.omnifill + ' ' + narrative.warehouse}
      </p>
    </div>
  );
};

const AiTile = ({ className = '' }) => (
  <span className={'nx-ai-pair ' + className} role="img" aria-label="Omnifill Ops Agent, Codex and Claude">
    <span className="nx-ai-badge is-pilot"><img src="assets/ops-agent/ops-agent-bot-small.svg" alt="" width="24" height="24"/></span>
    <span className="nx-ai-badge is-codex"><img src="assets/codex-mark-next.svg" alt="" width="20" height="20"/></span>
    <span className="nx-ai-badge is-claude"><img src="assets/claude-spark-next.svg" alt="" width="20" height="20"/></span>
  </span>
);

const EU_STARS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 - 90) * (Math.PI / 180);
  return {
    x: +(20 + 14.3 * Math.cos(angle)).toFixed(2),
    y: +(20 + 14.3 * Math.sin(angle)).toFixed(2),
  };
});

const GdprBadge = () => (
  <div className="nx-gdpr-badge" role="img" aria-label="GDPR Compliant — EU Data Protection">
    <span className="nx-gdpr-crest" aria-hidden="true">
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
        <defs>
          <linearGradient id="nxEuCrest" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0044B3"/>
            <stop offset="100%" stopColor="#002B7A"/>
          </linearGradient>
          <linearGradient id="nxGdprShield" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF"/>
            <stop offset="100%" stopColor="#E5F1FF"/>
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19" fill="url(#nxEuCrest)" stroke="rgba(191,232,255,0.34)" strokeWidth="1"/>
        {EU_STARS.map((s, idx) => (
          <path
            key={idx}
            d="M0,-2.05 L0.48,-0.66 L1.95,-0.63 L0.78,0.25 L1.20,1.66 L0,0.82 L-1.20,1.66 L-0.78,0.25 L-1.95,-0.63 L-0.48,-0.66 Z"
            transform={`translate(${s.x}, ${s.y})`}
            fill="#FFD447"
          />
        ))}
        <path d="M20 12.6 L14.2 14.9 V19.9 C14.2 23.8 16.7 26.8 20 28.2 C23.3 26.8 25.8 23.8 25.8 19.9 V14.9 Z" fill="url(#nxGdprShield)"/>
        <path d="M17.3 20.1 L19.2 22.0 L23.0 18.1" stroke="#1E9E4A" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
    <span className="nx-gdpr-text">
      <strong className="nx-gdpr-title">GDPR Compliant</strong>
      <span className="nx-gdpr-sub">EU Data Protection</span>
    </span>
  </div>
);

const CheckBadge = () => (
  <span className="nx-badge is-check" role="img" aria-label="Checked">
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2.2 4.5 5.1v6.2c0 4.9 3.2 8.6 7.5 10.5 4.3-1.9 7.5-5.6 7.5-10.5V5.1Z" fill="#2FA84F"/><path d="m8.4 12.1 2.5 2.5 4.9-5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </span>
);
const SolidBadge = ({ tone, label, children }) => (
  <span className={'nx-solid-badge is-' + tone} role="img" aria-label={label}>
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{children}</svg>
  </span>
);
const ShieldSolid = () => <SolidBadge tone="green" label="Shield with check"><path d="M12 2.2 4.5 5.1v6.2c0 4.9 3.2 8.6 7.5 10.5 4.3-1.9 7.5-5.6 7.5-10.5V5.1Z" fill="currentColor"/><path d="m8.4 12.1 2.5 2.5 4.9-5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></SolidBadge>;
const LockSolid = () => <SolidBadge tone="blue" label="Lock"><path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="2.6" fill="currentColor"/><circle cx="12" cy="15.2" r="1.7" fill="#FFFFFF"/><path d="M12 15.6v2.6" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round"/></SolidBadge>;
const BookSolid = () => <SolidBadge tone="blue" label="Book"><path d="M3 4.5A1.5 1.5 0 0 1 4.5 3H9a3 3 0 0 1 3 3v15a2.5 2.5 0 0 0-2.5-2.5H4.5A1.5 1.5 0 0 1 3 17Z" fill="currentColor"/><path d="M21 4.5A1.5 1.5 0 0 0 19.5 3H15a3 3 0 0 0-3 3v15a2.5 2.5 0 0 1 2.5-2.5h5a1.5 1.5 0 0 0 1.5-1.5Z" fill="currentColor" opacity="0.72"/></SolidBadge>;
const AuditSolid = () => <SolidBadge tone="green" label="Audit log"><path d="M6 2.5h8.5L19 7v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6 2.5Z" fill="currentColor"/><path d="M8.5 11.5h7M8.5 15h5M8.5 8h3.5" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round"/></SolidBadge>;

const FileTrio = () => (
  <span className="nx-trio" role="img" aria-label="CSV, spreadsheet and API file formats">
    <span className="nx-trio-badge is-csv"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="#2FA84F"/><path d="M15 2v5h5" fill="#9FE0B2"/><text x="12" y="17.6" textAnchor="middle" fontSize="6.4" fontWeight="800" fontFamily="Inter, Arial, sans-serif" fill="#FFFFFF">CSV</text></svg></span>
    <span className="nx-trio-badge is-xlsx"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="#107C41"/><path d="M15 2v5h5" fill="#7FC9A0"/><rect x="7" y="10.5" width="10" height="8" rx="0.8" fill="#FFFFFF"/><path d="M7 13.2h10M7 15.9h10M11 10.5v8" stroke="#107C41" strokeWidth="1.1"/></svg></span>
    <span className="nx-trio-badge is-api"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="#006FDD" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4.5c-2 0-3 1-3 3v2c0 1.2-.8 2-2 2.5 1.2.5 2 1.3 2 2.5v2c0 2 1 3 3 3"/><path d="M16 4.5c2 0 3 1 3 3v2c0 1.2.8 2 2 2.5-1.2.5-2 1.3-2 2.5v2c0 2-1 3-3 3"/><path d="M10 12h.01M14 12h.01" strokeWidth="3"/></svg></span>
  </span>
);

const SheetBadge = () => (
  <span className="nx-badge is-sheet" role="img" aria-label="Spreadsheet file">
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="#1E9E4A"/><path d="M15 2v5h5" fill="#7FD49B"/><rect x="7" y="10.5" width="10" height="8" rx="0.8" fill="#FFFFFF"/><path d="M7 13.2h10M7 15.9h10M11 10.5v8" stroke="#1E9E4A" strokeWidth="1.1"/></svg>
  </span>
);

const ChoiceButtons = ({ className = '', style, hero = false }) => (
  <div className={'nx-choices ' + className} style={style}>
    <a className="nx-choice is-seller" href={DASHBOARD_URL}>
      {hero ? <><Package size={19} strokeWidth={2}/>Get started free <ArrowRight size={16} strokeWidth={2.3}/></> : <><ShoppingBag size={20} strokeWidth={1.9}/>I sell products</>}
    </a>
    <a className="nx-choice is-warehouse" href="/warehouses">
      {hero ? <><Warehouse size={19} strokeWidth={1.9}/>For warehouses &amp; 3PLs <ArrowRight size={16} strokeWidth={2.3}/></> : <><Warehouse size={20} strokeWidth={1.9}/>I work at a warehouse</>}
    </a>
  </div>
);

// Decorative circles spread over the whole (longer) page, same colors as the live page's circle field.
const ORBS = [
  { top: '4%', left: '-60px', size: 220, c: 'g' }, { top: '9%', right: '-80px', size: 260, c: 'b' },
  { top: '17%', left: '6%', size: 120, c: 'b' }, { top: '23%', right: '8%', size: 160, c: 'g' },
  { top: '31%', left: '-40px', size: 200, c: 'g' }, { top: '38%', right: '-60px', size: 230, c: 'b' },
  { top: '46%', left: '10%', size: 140, c: 'b' }, { top: '53%', right: '4%', size: 180, c: 'g' },
  { top: '61%', left: '-70px', size: 240, c: 'b' }, { top: '69%', right: '-50px', size: 200, c: 'g' },
  { top: '78%', left: '5%', size: 150, c: 'g' }, { top: '86%', right: '9%', size: 170, c: 'b' },
  { top: '93%', left: '-50px', size: 210, c: 'b' },
];

const Orbs = () => (
  <div className="nx-orbs" aria-hidden="true">
    {ORBS.filter(o => (o.left || o.right).startsWith('-')).map((o, i) => (
      <span key={i} className={'nx-orb is-' + o.c} style={{ top: o.top, left: o.left, right: o.right, width: o.size, height: o.size, animationDelay: `${-i * 3.7}s` }}/>
    ))}
  </div>
);

const EXAMPLE_MAP_VERSION = '20261222-examples2';

// Each field: what was typed, and for a flagged field the suggestion and the reason. bad marks the part to underline.
// Names are made up; the addresses are public shops and landmarks. The pin sits at the centre of the map image.
const ADDRESS_EXAMPLES = [
  {
    id: 'berlin', name: 'Lena Hoffmann',
    street: { typed: 'Kurfurstendam 21', bad: 'Kurfurstendam', fixed: 'Kurfürstendamm 21', why: 'Street looks misspelled' },
    postal: { typed: '80331', bad: '80331', fixed: '10719', why: '80331 is in Munich' },
    city: { typed: 'Berlin' }, country: { typed: 'Germany' },
  },
  {
    id: 'london', name: 'Oliver Bennett', postalLast: true,
    street: { typed: '188 Regnt Street', bad: 'Regnt', fixed: '188 Regent Street', why: 'Street looks misspelled' },
    postal: { typed: '', fixed: 'W1B 5BT', why: 'Postcode was left out' },
    city: { typed: 'London' }, country: { typed: 'United Kingdom' },
  },
  {
    id: 'paris', name: 'Camille Laurent',
    street: { typed: '99 Rue de Rivolli', bad: 'Rivolli', fixed: '99 Rue de Rivoli', why: 'Street looks misspelled' },
    postal: { typed: '69001', bad: '69001', fixed: '75001', why: '69001 is in Lyon' },
    city: { typed: 'Paris' }, country: { typed: 'France' },
  },
  {
    id: 'vienna', name: 'Jonas Gruber',
    street: { typed: 'Mariahilfer S. 45', bad: 'Mariahilfer S.', fixed: 'Mariahilfer Straße 45', why: 'Street name is cut short' },
    postal: { typed: '1060' },
    city: { typed: 'Wein', bad: 'Wein', fixed: 'Wien', why: 'City looks misspelled' }, country: { typed: 'Austria' },
  },
  {
    id: 'new-york', name: 'Emily Carter', postalLast: true,
    street: { typed: '350 5th Avnue', bad: 'Avnue', fixed: '350 5th Avenue', why: 'Street looks misspelled' },
    postal: { typed: '10011', bad: '10011', fixed: '10118', why: '10011 is a different area' },
    city: { typed: 'New York' }, country: { typed: 'United States' },
  },
  {
    id: 'amsterdam', name: 'Sanne de Vries',
    street: { typed: 'Damrakk 1', bad: 'Damrakk', fixed: 'Damrak 1', why: 'Street looks misspelled' },
    postal: { typed: '1012', bad: '1012', fixed: '1012 LG', why: 'The letters were left out' },
    city: { typed: 'Amsterdam' }, country: { typed: 'Netherlands' },
  },
  {
    id: 'zagreb', name: 'Ivana Kovačić',
    street: { typed: 'Illica 10', bad: 'Illica', fixed: 'Ilica 10', why: 'Street looks misspelled' },
    postal: { typed: '21000', bad: '21000', fixed: '10000', why: '21000 is in Split' },
    city: { typed: 'Zagreb' }, country: { typed: 'Croatia' },
  },
];

const ADDRESS_FIELDS = [['street', 'Street'], ['postal', 'Postal code'], ['city', 'City'], ['country', 'Country']];

const exampleMapSrc = example => `assets/address-examples/${example.id}.webp?v=${EXAMPLE_MAP_VERSION}`;

// A random example per page load, never the same one twice in a row on refresh.
// The last one is kept in this tab's history entry, so nothing is stored on the visitor's device.
function pickFirstExample() {
  const count = ADDRESS_EXAMPLES.length;
  let last = -1;
  try { if (Number.isInteger(window.history.state?.nxExample)) last = window.history.state.nxExample; } catch {}
  const pick = Math.floor(Math.random() * count);
  return pick === last ? (pick + 1) % count : pick;
}

const ALSO_DOES = [
  {
    icon: FileSheet,
    title: 'Fills in customs invoices',
    body: 'Shipping outside the EU? Get the commercial invoice as a PDF, already filled in.',
  },
  {
    icon: Copy,
    title: 'Holds duplicate orders',
    body: 'Two orders from the same customer? You see them side by side before two parcels go out.',
  },
  {
    icon: Tag,
    title: 'Matches products to SKUs',
    body: 'Different names for the same product all lead to one SKU, and Omnifill remembers them.',
  },
  {
    icon: Package,
    title: 'Expands bundles',
    body: 'Set up a bundle once. Every order after that lists the exact items to pack.',
  },
  {
    icon: ShieldCheck,
    title: 'Skips refunded orders',
    body: 'Omnifill checks your stores for refunds right before orders go out.',
  },
  {
    icon: BarChart,
    title: 'Shows your sales',
    body: 'Revenue, top products and countries from every store and payment account in one place.',
  },
];

// The Ops Agent's face. The chat shows it at 32 to 40px, so it uses the detailed drawing too.
const OPS_AGENT_MARK = 'assets/ops-agent/ops-agent-bot.svg';

// Example chats for the Ops Agent introduction. Everything here is something it can do today; people and orders are made up.
const AGENT_CHATS = [
  {
    ask: 'Orders to Norway and Switzerland go in the non-EU export.',
    answer: 'I set up a rule for that. Two open orders match it now:',
    rows: [['Ingrid Berg', 'Oslo, Norway'], ['Luca Meier', 'Zürich, Switzerland']],
    done: 'You approved the new rule',
  },
  {
    ask: 'Turn this email into an order.',
    file: 'order-from-marta.eml',
    answer: 'Here is the order from Marta\u2019s email:',
    rows: [['Ship to', 'Marta Nowak, Długa 12, Kraków'], ['Items', '2 × Board game'], ['Paid', '€58.00']],
    done: 'You approved the new order',
  },
  {
    ask: 'Which orders have an address problem?',
    answer: 'Two orders need a look before they ship:',
    rows: [['Sanne de Vries', 'Postal code has no letters'], ['Camille Laurent', '69001 is in Lyon, not Paris']],
    after: 'Want me to use the suggested addresses?',
  },
  {
    ask: 'Email the EU batch to my warehouse.',
    answer: 'The email is ready. Check it before it goes out:',
    rows: [['To', 'warehouse@example.com'], ['Orders', '14'], ['File', 'eu-batch.csv']],
    done: 'You approved it, and it was sent',
  },
];

const OpsAgentIntro = () => {
  const [active, setActive] = React.useState(0);
  return (
    <div className="nx-agent reveal" data-reveal="soft">
      <div className="nx-agent-intro">
        <div className="nx-agent-head">
          <img src={OPS_AGENT_MARK} alt="" width="256" height="256" loading="lazy" decoding="async"/>
          <h2>Meet the Omnifill <span>Ops Agent.</span></h2>
        </div>
        <p>Ask about your orders or tell it what to do, in your own words. It works with your orders, products and warehouses, and nothing is emailed out until you approve it.</p>
        <div className="nx-agent-asks" role="group" aria-label="Example requests">
          {AGENT_CHATS.map((chat, i) => (
            <button key={chat.ask} type="button" aria-pressed={i === active} onClick={() => setActive(i)}>{chat.ask}</button>
          ))}
        </div>
        <a className="nx-text-link" href="/docs#ops-agent">See everything it can do <ArrowRight size={15} strokeWidth={2.4}/></a>
      </div>
      <div className="nx-agent-chats" aria-live="polite">
        {AGENT_CHATS.map((chat, i) => (
          <div key={chat.ask} className={'nx-agent-chat' + (i === active ? ' is-active' : '')} aria-hidden={i !== active}>
            <div className="nx-agent-ask">{chat.ask}{chat.file && <small>{chat.file}</small>}</div>
            <div className="nx-agent-reply">
              <img src={OPS_AGENT_MARK} alt="Ops Agent" width="64" height="64" loading="lazy" decoding="async"/>
              <div>
                <p>{chat.answer}</p>
                <dl>{chat.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                {chat.after && <p>{chat.after}</p>}
                {chat.done && <p className="nx-confirmed"><CircleCheck size={18} strokeWidth={2.4}/>{chat.done}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AddressExamples = () => {
  const [index, setIndex] = React.useState(pickFirstExample);
  const wanted = React.useRef(index);
  const example = ADDRESS_EXAMPLES[index];
  const [address, postalCode, city, country] = ADDRESS_FIELDS.map(([key]) => example[key].fixed || example[key].typed);
  const fullAddress = example.postalLast ? `${address}, ${city} ${postalCode}` : `${address}, ${postalCode} ${city}`;

  React.useEffect(() => {
    try { window.history.replaceState({ ...window.history.state, nxExample: index }, ''); } catch {}
  }, [index]);

  // Load the next map before switching, so the card never shows an empty map.
  const showNext = () => {
    const next = (wanted.current + 1) % ADDRESS_EXAMPLES.length;
    wanted.current = next;
    const show = () => { if (wanted.current === next) setIndex(next); };
    const img = new Image();
    img.onload = show;
    img.onerror = show;
    img.src = exampleMapSrc(ADDRESS_EXAMPLES[next]);
  };

  return (
  <section className="nx-messy" aria-labelledby="messy-title">
    <div className="nx-section-head is-center reveal" data-reveal="soft">
      <h2 id="messy-title">Every address checked <span>before it ships.</span></h2>
    </div>
    <div className="nx-check reveal" data-reveal="soft">
      <div className="nx-check-top">
        <h3>Order from {example.name}</h3>
        <button type="button" className="nx-example-next" onClick={showNext}><Refresh size={17} strokeWidth={2.3}/>Show another example</button>
      </div>
      <div className="nx-example-swap" key={example.id} aria-live="polite">
        <div className="nx-check-main">
          <table className="nx-check-fields">
            <thead><tr><td></td><th scope="col">Customer typed</th><th scope="col">Omnifill suggests</th></tr></thead>
            <tbody>
              {ADDRESS_FIELDS.map(([key, label]) => {
                const field = example[key];
                const [before, after] = field.bad ? field.typed.split(field.bad) : [];
                return (
                  <tr key={key} className={field.fixed ? 'is-flagged' : undefined}>
                    <th scope="row">{label}</th>
                    <td>{field.bad ? <>{before}<mark className="nx-typo">{field.bad}</mark>{after}</> : field.typed || <span className="nx-check-empty">Nothing</span>}</td>
                    <td>{field.fixed ? <><b>{field.fixed}</b><small>{field.why}</small></> : <span className="nx-check-ok"><Check size={17} strokeWidth={2.6}/>Looks right</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="nx-real-map" role="img" aria-label={`Pinned delivery address: ${fullAddress}`}>
            <img className="nx-real-map-img" src={exampleMapSrc(example)} alt="" width="640" height="420" loading="lazy" decoding="async" draggable={false}/>
            <span className="nx-real-map-pin" aria-hidden="true">
              <svg width="28" height="36" viewBox="0 0 28 36" fill="none">
                <path d="M14 1C6.82 1 1 6.82 1 14c0 9.75 13 21 13 21s13-11.25 13-21C27 6.82 21.18 1 14 1Z" fill="#006FDD" stroke="#FFFFFF" strokeWidth="2"/>
                <circle cx="14" cy="14" r="4.8" fill="#FFFFFF"/>
              </svg>
              <span className="nx-real-map-pill">{fullAddress}</span>
            </span>
            <span className="nx-real-map-attr" aria-hidden="true">&copy; OpenStreetMap contributors</span>
          </div>
        </div>
        <div className="nx-check-result">
          <p className="nx-confirmed"><CircleCheck size={19} strokeWidth={2.4}/>You confirm, and your warehouse gets this row:</p>
          <table className="nx-row-table">
            <thead><tr><th className="is-wide">Name</th><th>Address</th><th>Postal code</th><th>City</th><th className="is-wide">Country</th></tr></thead>
            <tbody><tr><td className="is-wide">{example.name}</td><td>{address}</td><td>{postalCode}</td><td>{city}</td><td className="is-wide">{country}</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>
    <p className="nx-messy-note">Nothing changes until you confirm. What matters is that the parcel can be delivered.</p>

    <OpsAgentIntro/>

    <div className="nx-does">
      <div className="nx-section-head is-center reveal" data-reveal="soft">
        <h2>What else does <span>Omnifill do?</span></h2>
      </div>
      <ul className="nx-does-list reveal" data-reveal="soft">
        {ALSO_DOES.map(item => {
          const Icon = item.icon;
          return (
            <li key={item.title}>
              <h3><Icon size={20} strokeWidth={2.1}/>{item.title}</h3>
              <p>{item.body}</p>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
  );
};

const TwoDoors = () => (
  <section className="nx-doors reveal-group" aria-label="Who Omnifill is for">
    <article className="nx-door is-seller reveal-child motion-card" data-reveal="left" style={{ '--reveal-delay': '40ms' }}>
      <div className="nx-door-head">
        <span className="nx-feature-icon" aria-hidden="true"><ShoppingBag size={26} strokeWidth={1.9}/></span>
        <h2>Sell anywhere. <span>Ship from one place.</span></h2>
      </div>
      <ul className="nx-checks">
        <li><Check size={15} strokeWidth={2.6}/>Connect Stripe, PayPal and your shop.</li>
        <li><Check size={15} strokeWidth={2.6}/>Addresses checked and shown on a map.</li>
        <li><Check size={15} strokeWidth={2.6}/>Send ready-to-ship orders to any warehouse via API, SFTP or export, even if they do not use Omnifill.</li>
      </ul>
      <a className="nx-choice is-seller nx-door-btn" href={DASHBOARD_URL}><ShoppingBag size={20} strokeWidth={1.9}/>I sell products</a>
    </article>
    <article className="nx-door is-warehouse reveal-child motion-card" data-reveal="right" style={{ '--reveal-delay': '120ms' }}>
      <div className="nx-door-head">
        <span className="nx-feature-icon" aria-hidden="true"><Warehouse size={26} strokeWidth={1.9}/></span>
        <h2>Every client's orders. <span>One place.</span></h2>
      </div>
      <ul className="nx-checks">
        <li><Check size={15} strokeWidth={2.6}/>Invite your clients into your warehouse workspace.</li>
        <li><Check size={15} strokeWidth={2.6}/>See every client's orders and update their status.</li>
        <li><Check size={15} strokeWidth={2.6}/>Get each batch in your import format.</li>
      </ul>
      <a className="nx-door-link" href="/warehouses">See how it works for warehouses <ArrowRight size={13} strokeWidth={2.4}/></a>
      <a className="nx-choice is-warehouse nx-door-btn" href="/warehouses"><Warehouse size={20} strokeWidth={1.9}/>For warehouses &amp; 3PLs</a>
    </article>
  </section>
);

const FEATURES = [
  {
    badge: ShieldSolid,
    title: 'Configurable approval level',
    body: 'Choose how much runs automatically and what waits for human sign-off, from auto-sending clean batches to approving every AI edit and export by hand.',
  },
  {
    badge: LockSolid,
    title: 'Encrypted keys & 2FA',
    body: 'Payment, store, SFTP, and warehouse API credentials are encrypted at rest, protected by authenticator-app 2FA, and never exposed to warehouse workspaces.',
  },
  {
    badge: AuditSolid,
    title: 'Full delivery audit trail',
    body: 'Every CSV export, SFTP drop, and API send is logged with order counts, timestamps, and status, while conflict checks block overlapping rules so nothing ships twice.',
  },
  {
    badge: BookSolid,
    title: 'Public code & clear docs',
    body: 'Read the docs for every source, export format, and MCP tool, or inspect the source code directly on GitHub before you rely on it.',
    link: { href: '/docs', label: 'Read the docs' },
  },
];

const Features = () => (
  <section className="nx-features" aria-labelledby="features-title">
    <div className="nx-section-head is-center reveal" data-reveal="soft">
      <h2 id="features-title">Built to trust <span>in production.</span></h2>
    </div>
    <div className="nx-feature-grid reveal-group">
      {FEATURES.map((f, i) => {
        const Badge = f.badge;
        return (
          <article key={f.title} className="nx-feature reveal-child motion-card" data-reveal="soft" style={{ '--reveal-delay': `${60 + i * 70}ms` }}>
            {f.ai ? <AiTile className="is-feature"/> : <Badge/>}
            <h3>{f.title}</h3>
            <p>{f.body}</p>
            {f.link && <a className="nx-text-link" href={f.link.href}>{f.link.label} <ArrowRight size={13} strokeWidth={2.4}/></a>}
          </article>
        );
      })}
    </div>
  </section>
);

// How it works: sources flow into Omnifill, handoffs flow out. Coordinates share one 1120x440 frame.
const FLOW_W = 1120, FLOW_H = 440, HUB = { x: 560, y: 220 };
const FLOW_SOURCES = [
  { name: 'Stripe', logo: 'stripe', x: 96, y: 52, info: 'Paid checkouts: customer name, email, phone, shipping address, line items with SKUs, amount. Refunded orders are ignored before they ship.' },
  { name: 'PayPal', logo: 'paypal', x: 168, y: 118, info: 'Payments: recipient name, email, phone, shipping address, cart items, amount.' },
  { name: 'Shopify', logo: 'shopify', x: 92, y: 186, info: 'Orders: recipient, email, phone, shipping address, line items with SKUs, total, payment status. Refunded and cancelled orders are ignored before they ship.' },
  { name: 'WooCommerce', logo: 'woocommerce', x: 170, y: 254, info: 'Orders: shipping name and address, email, phone, line items with SKUs, total, order status.' },
  { name: 'Kickstarter (CSV)', logo: 'kickstarter', x: 94, y: 322, info: 'Backer export (CSV): backer name, email, shipping address, reward, pledge amount, pledge status.' },
  { name: 'Gamefound (CSV)', logo: 'gamefound', x: 166, y: 388, info: 'Backer export (CSV): backer name, email, shipping address, reward, pledge amount, pledge status.' },
];
const FLOW_OUTS = [
  { label: 'CSV', icon: FileSheet, x: 930, y: 60, csv: true, info: 'Your warehouse\u2019s own columns, in its order.' },
  { label: 'SFTP', icon: Folder, x: 966, y: 140, info: 'The file is dropped into the warehouse\u2019s SFTP folder, by hand or on a schedule.' },
  { label: 'API', icon: Code, x: 980, y: 220, info: 'Sent straight into the warehouse\u2019s system, where it has one, for example ShipBob.' },
  { label: 'Email', icon: Mail, x: 966, y: 300, info: 'A ready file emailed to the warehouse inbox, on a schedule you set.' },
  { label: 'Workspace', icon: Warehouse, x: 930, y: 380, info: 'The warehouse sees your orders in its own Omnifill workspace and updates their status.' },
];
const inPath = p => `M${p.x + 30} ${p.y} C ${p.x + 230} ${p.y}, ${HUB.x - 210} ${HUB.y}, ${HUB.x - 70} ${HUB.y}`;
const outPath = p => `M${HUB.x + 70} ${HUB.y} C ${HUB.x + 210} ${HUB.y}, ${p.x - 220} ${p.y}, ${p.x - 28} ${p.y}`;
const pct = (v, total) => (v / total * 100) + '%';

const HubLogo = () => (
  <span className="nx-hub-logo" role="img" aria-label="Omnifill">
    <svg className="nx-hub-streaks" viewBox="0 0 512 512" aria-hidden="true">
      <rect className="nx-streak" x="218" y="122" width="159" height="22" rx="11" style={{ animationDuration: '1.1s', animationDelay: '0s' }}/>
      <rect className="nx-streak" x="159" y="172" width="155" height="23" rx="11.5" style={{ animationDuration: '0.9s', animationDelay: '-0.35s' }}/>
      <rect className="nx-streak" x="73" y="224" width="30" height="23" rx="11.5" style={{ animationDuration: '1.3s', animationDelay: '-0.7s' }}/>
      <rect className="nx-streak" x="119" y="224" width="141" height="23" rx="11.5" style={{ animationDuration: '1.0s', animationDelay: '-0.15s' }}/>
      <rect className="nx-streak" x="28" y="276" width="35" height="24" rx="12" style={{ animationDuration: '1.4s', animationDelay: '-0.95s' }}/>
      <rect className="nx-streak" x="78" y="276" width="172" height="24" rx="12" style={{ animationDuration: '0.85s', animationDelay: '-0.5s' }}/>
      <rect className="nx-streak" x="112" y="330" width="127" height="22" rx="11" style={{ animationDuration: '1.2s', animationDelay: '-0.25s' }}/>
    </svg>
    <img className="nx-hub-box" src="assets/logo-box-next.webp" alt="" width="112" height="112"/>
  </span>
);

const HowItWorks = () => (
  <section id="how-it-works" className="nx-how reveal" data-reveal="soft" aria-labelledby="how-title" style={{ scrollMarginTop: 90 }}>
    <div className="nx-section-head is-center">
      <h2 id="how-title">Orders in from anywhere. <span>Ready to ship out.</span></h2>
    </div>
    <div className="nx-flow">
      <svg className="nx-flow-lines" viewBox={`0 0 ${FLOW_W} ${FLOW_H}`} aria-hidden="true">
        <defs>
          <linearGradient id="nxFlowIn" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="490" y2="0"><stop offset="0" stopColor="#73D04B" stopOpacity="0.15"/><stop offset="1" stopColor="#73D04B" stopOpacity="0.7"/></linearGradient>
          <linearGradient id="nxFlowOut" gradientUnits="userSpaceOnUse" x1="630" y1="0" x2="1000" y2="0"><stop offset="0" stopColor="#006FDD" stopOpacity="0.7"/><stop offset="1" stopColor="#006FDD" stopOpacity="0.15"/></linearGradient>
        </defs>
        {FLOW_SOURCES.map((p, i) => <path key={p.logo} id={'nx-in-' + i} d={inPath(p)} className={'nx-flow-path'} stroke="url(#nxFlowIn)"/>)}
        {FLOW_OUTS.map((p, i) => <path key={p.label} id={'nx-out-' + i} d={outPath(p)} className={'nx-flow-path'} stroke="url(#nxFlowOut)"/>)}
        {FLOW_SOURCES.map((p, i) => <path key={'f' + p.logo} d={inPath(p)} className={'nx-flow-dash is-in'}/>)}
        {FLOW_OUTS.map((p, i) => <path key={'f' + p.label} d={outPath(p)} className={'nx-flow-dash is-out'}/>)}
        {FLOW_SOURCES.map((p, i) => (
          <circle key={'d' + p.logo} r="4.5" className={'nx-flow-dot is-in'} opacity="0">
            <animateMotion dur="3.2s" begin={`-${(i * 0.53).toFixed(2)}s`} repeatCount="indefinite" calcMode="linear" rotate="auto"><mpath href={'#nx-in-' + i}/></animateMotion>
            <animate attributeName="opacity" dur="3.2s" begin={`-${(i * 0.53).toFixed(2)}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.12;0.85;1"/>
          </circle>
        ))}
        {FLOW_OUTS.map((p, i) => (
          <circle key={'d' + p.label} r="4.5" className={'nx-flow-dot is-out'} opacity="0">
            <animateMotion dur="3.2s" begin={`-${(0.3 + i * 0.64).toFixed(2)}s`} repeatCount="indefinite" calcMode="linear" rotate="auto"><mpath href={'#nx-out-' + i}/></animateMotion>
            <animate attributeName="opacity" dur="3.2s" begin={`-${(0.3 + i * 0.64).toFixed(2)}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.12;0.85;1"/>
          </circle>
        ))}
      </svg>
      <ul className="nx-flow-group is-sources" aria-label="Order sources">
        {FLOW_SOURCES.map((p, i) => (
          <li key={p.logo} className="nx-flow-node" style={{ left: pct(p.x, FLOW_W), top: pct(p.y, FLOW_H) }}>
            <span className="nx-flow-item">
              <span className="nx-flow-logo"><img src={'assets/payment_processors/logo/' + p.logo + '.webp'} alt={p.name} width="36" height="36" loading="lazy"/></span>
            </span>
          </li>
        ))}
      </ul>
      <div className="nx-flow-hub" style={{ left: pct(HUB.x, FLOW_W), top: pct(HUB.y, FLOW_H) }}>
        <span className="nx-flow-hub-ring" aria-hidden="true"/>
        <HubLogo/>
      </div>
      <ul className="nx-flow-group is-outs" aria-label="Warehouse handoffs">
        {FLOW_OUTS.map((p, i) => {
          const Icon = p.icon;
          return (
            <li key={p.label} className="nx-flow-node is-out" style={{ left: pct(p.x, FLOW_W), top: pct(p.y, FLOW_H) }}>
              <span className="nx-flow-item">
                <span className="nx-flow-icon"><Icon size={22} strokeWidth={2}/></span>
                <span className="nx-flow-label">{p.label}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
    <div className="nx-flow-m nx-m-only">
      <ul className="nx-fm-row is-sources" aria-label="Order sources">
        {FLOW_SOURCES.map(p => (
          <li key={p.logo}><span className="nx-flow-logo"><img src={'assets/payment_processors/logo/' + p.logo + '.webp'} alt={p.name} width="26" height="26" loading="lazy"/></span></li>
        ))}
      </ul>
      <svg className="nx-fm-fan is-in" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
        {FLOW_SOURCES.map((p, i) => { const x = (i + 0.5) * 100; return <path key={p.logo} d={`M${x} 0 C ${x} 40, 300 30, 300 70`} className="nx-fm-line" vectorEffect="non-scaling-stroke"/>; })}
      </svg>
      <div className="nx-fm-hub"><HubLogo/></div>
      <svg className="nx-fm-fan is-out" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
        {FLOW_OUTS.map((p, i) => { const x = (i + 0.5) * 120; return <path key={p.label} d={`M300 0 C 300 40, ${x} 30, ${x} 70`} className="nx-fm-line" vectorEffect="non-scaling-stroke"/>; })}
      </svg>
      <ul className="nx-fm-row is-outs" aria-label="Warehouse handoffs">
        {FLOW_OUTS.map(p => { const Icon = p.icon; return (
          <li key={p.label}><span className="nx-flow-icon"><Icon size={20} strokeWidth={2}/></span><span className="nx-fm-label">{p.label}</span></li>
        ); })}
      </ul>
    </div>
    <p className="nx-flow-caption">Every source becomes one Omnifill order format, then goes out as the exact file each warehouse imports.</p>
  </section>
);

const DashboardShowcase = () => (
  <section className="dashboard-showcase reveal" data-reveal="soft" aria-labelledby="dashboard-showcase-title">
    <div className="dashboard-showcase-inner">
      <div className="dashboard-showcase-header">
        <div className="eyebrow">The dashboard</div>
        <h2 id="dashboard-showcase-title">Every order on one screen.</h2>
        <p>Orders, address checks and export status, next to your live order feed.</p>
      </div>
      <div className="dashboard-pro-layout">
        <figure className="dashboard-pro-visual">
          <div className="dashboard-browser-bar" aria-hidden="true">
            <span className="dashboard-window-dots"><span></span><span></span><span></span></span>
            <span className="dashboard-url-pill">dashboard.omnifill.net</span>
          </div>
          <div className="dashboard-pro-frame">
            <picture>
              <source media="(max-width: 640px)" srcSet="assets/dashboard_showcase/dashboard_showcase_phone_crop.png?v=20260521-real-png" width="536" height="620"/>
              <img
                src="assets/dashboard_showcase/dashboard_showcase.png?v=20260521-real-png"
                alt="Omnifill dashboard showing revenue, orders, export readiness, live orders, and dashboard shortcuts."
                loading="lazy"
                decoding="async"
                width="1659"
                height="832"
                draggable={false}
              />
            </picture>
          </div>
        </figure>
      </div>
    </div>
  </section>
);

const Examples = () => {
  const [open, setOpen] = React.useState(-1);
  const [shown, setShown] = React.useState(0);
  const toggle = i => { if (open === i) { setOpen(-1); } else { setShown(i); setOpen(i); } };
  const ex = EXAMPLES[shown];
  return (
    <section className="nx-examples" aria-labelledby="examples-title">
      <div className="nx-section-head reveal" data-reveal="soft">
        <h2 id="examples-title">From order <span>to warehouse file.</span></h2>
        <p>Open one to see each step Omnifill takes.<span className="nx-m-only"> Swipe for more.</span></p>
      </div>
      <div className="nx-example-grid reveal-group">
        {EXAMPLES.map((e, i) => (
          <button type="button" key={e.key} className={'nx-example reveal-child' + (open === i ? ' is-open' : '')} data-reveal="soft" style={{ '--reveal-delay': `${50 + i * 60}ms`, order: i * 2 }} aria-expanded={open === i} aria-controls="nx-example-panel" onClick={() => toggle(i)}>
            <span className="nx-example-marks">
              <img className="nx-example-logo" src={'assets/payment_processors/logo/' + e.source + '.webp'} alt={e.sourceName} height="28"/>
              {e.countries.map(c => <img key={c} className="nx-example-flag" src={'/assets/circle-flags/flags/' + c + '.svg'} alt="" width="26" height="26"/>)}
            </span>
            <span className="nx-example-title">{e.title[0]}<em>{e.title[1]}</em>{e.title[2]}</span>
            <span className="nx-example-mid">{e.did}</span>
            <span className="nx-text-link">{open === i ? 'Hide the steps' : 'See the steps'} <ArrowRight size={13} strokeWidth={2.4}/></span>
          </button>
        ))}
        <div id="nx-example-panel" className={'nx-example-panel' + (open >= 0 ? ' is-open' : '')} style={{ order: (open >= 0 ? open : shown) * 2 + 1 }} role="region" aria-label="Steps" aria-hidden={open < 0}>
          <div className="nx-example-panel-clip">
            <ol className="nx-timeline">
              {ex.steps.map(([title, body]) => (
                <li key={title}><span className="nx-tl-dot" aria-hidden="true"/><strong>{title}</strong><p>{body}</p></li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      {open >= 0 && (
        <div className="nx-example-panel-m nx-m-only" role="region" aria-label={'Steps: ' + ex.title.join('')}>
          <ol className="nx-timeline">
            {ex.steps.map(([title, body]) => (
              <li key={title}><span className="nx-tl-dot" aria-hidden="true"/><strong>{title}</strong><p>{body}</p></li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
};

const Founder = () => (
  <section id="founder" className="nx-founder reveal" data-reveal="soft" aria-labelledby="founder-title">
    <div className="nx-founder-card">
      <img className="nx-founder-photo" src="assets/founder-ceoi-next.webp" alt="Jakov Jandrić at a programming competition" width="160" height="160" loading="lazy" decoding="async"/>
      <div>
        <h2 id="founder-title">Built by someone who fixed these files by hand.</h2>
        <p>
          I'm Jakov Jandrić. I sold my own products and shipped them through a 3PL, and every batch meant rebuilding a spreadsheet so the warehouse could import it.
          Omnifill is the tool I wanted: orders in from anywhere, one clean file out.
        </p>
        <div className="nx-founder-meta">
          <span>Founder, Glare Studios LLC</span>
          <a href="https://www.linkedin.com/in/jakov-jandri%C4%87-94861527b/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
    </div>
  </section>
);

const ClosingCta = () => (
  <section className="nx-closing reveal" data-reveal="soft" aria-labelledby="closing-title">
    <h2 id="closing-title">Start with your next batch.</h2>
    <ChoiceButtons className="is-center"/>
  </section>
);

const LandingPage = () => {
  const [heroCursor, setHeroCursor] = React.useState(0);
  const [heroPaused, setHeroPaused] = React.useState(false);
  const heroCardRef = React.useRef(null);

  React.useEffect(() => {
    if (heroPaused) return undefined;
    const id = setInterval(() => setHeroCursor(current => (current + 1) % HERO_STORIES.length), HERO_NARRATIVE_CYCLE_MS);
    return () => clearInterval(id);
  }, [heroCursor, heroPaused]);

  React.useEffect(() => {
    const revealEls = [...document.querySelectorAll('.reveal, .reveal-group')];
    let observer;
    let arrowObserver;
    const arrowTimers = [];
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach(el => observer.observe(el));
      const flowWrap = document.querySelector('.flow-wrap');
      if (flowWrap) {
        arrowObserver = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.querySelectorAll('.flow-arrow').forEach((arrow, i) => {
              arrowTimers.push(setTimeout(() => arrow.classList.add('is-animating'), 900 + i * 300));
            });
            entry.target.classList.add('is-flowing');
            arrowObserver.unobserve(entry.target);
          });
        }, { threshold: 0.3 });
        arrowObserver.observe(flowWrap);
      }
    } else {
      revealEls.forEach(el => el.classList.add('is-visible'));
    }
    return () => {
      if (observer) observer.disconnect();
      if (arrowObserver) arrowObserver.disconnect();
      arrowTimers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className="homepage-circle-field nx-calm" style={{ minHeight:'100vh', background:'#F8F9FA', position:'relative', overflow:'hidden' }}>
      <Orbs/>
      <div className="landing-shell" style={{ maxWidth:960, margin:'0 auto', padding:'0 48px', position:'relative', zIndex:1 }}>
        <section className="landing-hero" aria-labelledby="home-title">
          <HeroGlobe cursor={heroCursor} cardRef={heroCardRef}/>
          <div className="hero-inner">
            <div className="hero-content">
              <h1 id="home-title" className="hero-title nx-hero-title"><span className="nx-l1 nx-in" style={{ '--in': '60ms' }}>Fulfillment ops,</span> <span className="nx-l2 nx-in" style={{ '--in': '180ms' }}>on autopilot.</span></h1>
              <p className="hero-copy nx-hero-copy nx-in" style={{ '--in': '320ms' }}>Omnifill connects your stores, payment accounts and exports, verifies every order, maps products to SKUs, and routes ready-to-ship data straight to each warehouse, with end-to-end fulfillment assistance built in.</p>
              <p className="hero-copy nx-hero-copy-m nx-m-only nx-in" style={{ '--in': '320ms' }}>Connect your stores and payment accounts. Omnifill verifies every order, maps products, and routes ready-to-ship data straight to your warehouse.</p>
              <ChoiceButtons hero className="is-hero hero-actions nx-in" style={{ '--in': '440ms' }}/>
              <div className="nx-proof" aria-label="What Omnifill does">
                <div className="nx-proof-item nx-in" style={{ '--in': '580ms' }}>
                  <CheckBadge/>
                  <strong>Every order checked</strong>
                  <span>Addresses validated and pinned on the map, duplicates caught, products matched to SKUs. Nothing ships until it's right.</span>
                </div>
                <div className="nx-proof-item nx-in" style={{ '--in': '660ms' }}>
                  <FileTrio/>
                  <strong>Ready for any warehouse</strong>
                  <span>Send clean, ready-to-ship orders to each warehouse via API, SFTP or file export. Set up your routing once and every batch follows.</span>
                </div>
                <div className="nx-proof-item nx-in" style={{ '--in': '740ms' }}>
                  <AiTile/>
                  <strong>AI-native</strong>
                  <span>Omnifill Ops Agent built in, plus full MCP support so Claude, Codex and other AI tools can import, fix and export your orders. You approve what ships.</span>
                </div>
              </div>
            </div>
            <div className="nx-hero-side nx-in" style={{ '--in': '520ms' }}><HeroNarrative cursor={heroCursor} onSelect={setHeroCursor} cardRef={heroCardRef} onPauseChange={setHeroPaused}/></div>
            <div className="nx-hero-foot-bar nx-in" style={{ '--in': '820ms' }}>
              <p className="nx-hero-foot">
                <em className="is-accent">Free</em> up to 50 orders a month and{' '}
                <a className="nx-hero-foot-link" href="https://github.com/jakovjj/omnifill" target="_blank" rel="noopener noreferrer"><em>open-source</em></a>.{' '}
                Made in the <em>EU</em> with{' '}
                <span className="nx-hero-heart" role="img" aria-label="love">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="rgba(255,255,255,0.14)" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
                  </svg>
                </span>
              </p>
              <GdprBadge/>
            </div>
          </div>
        </section>

        <TwoDoors/>

        <HowItWorks/>

        <AddressExamples/>

        <Features/>

        <Founder/>

        <ClosingCta/>
      </div>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<LandingPage/>);
