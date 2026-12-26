const IconBase = ({ size = 16, strokeWidth = 2, color = 'currentColor', style, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={style}>
    {children}
  </svg>
);

const ArrowRight = props => <IconBase {...props}><path d="M13 5.2 21 12 13 18.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M3 10.4H11V13.6H3Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".6"/></IconBase>;
const Check = props => <IconBase {...props}><path d="M9.8 14.2 19 4.4 21.4 6.8 9.8 19.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M5 10.6 8 13.6V18.8L2.6 13.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".6"/></IconBase>;
const Close = props => <IconBase {...props}><path d="M5.8 3.8 20.2 18.2 18.2 20.2 3.8 5.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M18.2 3.8 20.2 5.8 15 11 13 9ZM9 13 11 15 5.8 20.2 3.8 18.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".6"/></IconBase>;
const MapPin = props => <IconBase {...props}><path d="M12 2.5A6.7 6.7 0 0 1 18.7 9.2C18.7 13 15 16.6 12 19.6 9 16.6 5.3 13 5.3 9.2A6.7 6.7 0 0 1 12 2.5ZM12 6.7A2.5 2.5 0 1 0 12 11.7 2.5 2.5 0 1 0 12 6.7Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M3 17.5 6.6 16.3 8.5 18.9 5.6 21.2H18.4L15.5 18.9 17.4 16.3 21 17.5 22 22H2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const Bot = props => <IconBase {...props}><path d="M4.6 8.9H19.4A2 2 0 0 1 21.4 10.9V13.5A2 2 0 0 1 19.4 15.5H4.6A2 2 0 0 1 2.6 13.5V10.9A2 2 0 0 1 4.6 8.9ZM7.2 10.3V14.1H10V10.3ZM14 10.3V14.1H16.8V10.3Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M5.4 6.7A4.3 4.3 0 0 1 9.7 3H14.3A4.3 4.3 0 0 1 18.6 6.7ZM5.4 17.7A4.3 4.3 0 0 0 9.7 21.2H14.3A4.3 4.3 0 0 0 18.6 17.7Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const ShieldCheck = props => <IconBase {...props}><path d="M11 2.9 4 5.6V11.4C4 16.2 6.8 19.6 11 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13 2.9 20 5.6V11.4C20 16.2 17.2 19.6 13 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const BookOpen = props => <IconBase {...props}><path d="M10.8 5.8 2.6 4V18.2L10.8 20.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13.2 5.8 21.4 4V18.2L13.2 20.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const ShoppingBag = props => <IconBase {...props}><path d="M4.4 8.4H19.6L20.8 21.2H3.2ZM8.2 11.2A3.8 3.8 0 0 0 15.8 11.2H14A2 2 0 0 1 10 11.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M7.2 6.2A4.8 4.8 0 0 1 16.8 6.2H14.3A2.3 2.3 0 0 0 9.7 6.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" opacity=".45"/></IconBase>;
const Warehouse = props => <IconBase {...props}><path d="M2.8 10.4H21.2V21H18.2V13.8H5.8V21H2.8ZM8.4 16.4H15.6V21H8.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M12 3 21.6 8.2H2.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" opacity=".45"/></IconBase>;
const Copy = props => <IconBase {...props}><path d="M9 8.6H20.8V21.2H9Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M3.2 2.8H15V6H6.4V15.2H3.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const Tag = props => <IconBase {...props}><path d="M7.2 8.2H16.8L19 11V21H5V11ZM8 12.4V17.6H16V12.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M8.2 3H15.8V6H8.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const CircleCheck = props => <IconBase {...props}><path d="M10.7 12.7 14.7 8.6 16.3 10.2 10.7 15.9 7.6 12.8 9.2 11.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M12 2.6A9.4 9.4 0 1 1 12 21.4 9.4 9.4 0 1 1 12 2.6ZM12 5.4A6.6 6.6 0 1 0 12 18.6 6.6 6.6 0 1 0 12 5.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".6"/></IconBase>;
const Package = props => <IconBase {...props}><path d="M3.2 9 11 13.1V21.4L3.2 17.3ZM20.8 9 13 13.1V21.4L20.8 17.3Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M12 2.6 20.2 6.9 12 11.2 3.8 6.9Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" opacity=".45"/></IconBase>;
const Refresh = props => <IconBase {...props}><path d="M3.1 10.4A9 9 0 0 1 18.2 5.5L16.2 7.7A6 6 0 0 0 6.2 10.4ZM21 3V9.8H14.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M20.9 13.6A9 9 0 0 1 5.8 18.5L7.8 16.3A6 6 0 0 0 17.8 13.6ZM3 21V14.2H9.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".6"/></IconBase>;
const Folder = props => <IconBase {...props}><path d="M2.8 8.6H21.2V20.2H2.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M2.8 3.8H10L12.2 6.4H2.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const Code = props => <IconBase {...props}><path d="M7 6.4V9.6L4.8 12 7 14.4V17.6L2 12ZM17 6.4V9.6L19.2 12 17 14.4V17.6L22 12Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13.2 4H15.4L10.8 20H8.6Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const Mail = props => <IconBase {...props}><path d="M2.6 8.3 12 15.5 21.4 8.3V19.2H2.6Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M2.6 5H21.4L12 12.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const FileSheet = props => <IconBase {...props}><path d="M4.2 2.6H13V9.4H19.8V21.4H4.2ZM7 11.8V14.1H11.2V11.8ZM12.8 11.8V14.1H17V11.8ZM7 16.1V18.4H11.2V16.1ZM12.8 16.1V18.4H17V16.1Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M15.2 2.6 19.8 7.2H15.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
const BarChart = props => <IconBase {...props}><path d="M3.2 15.8H7.2V21H3.2ZM10 11.2H14V21H10ZM16.8 6.8H20.8V21H16.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M3.2 12H7.2V13.4H3.2ZM10 7.4H14V8.8H10ZM16.8 3H20.8V4.4H16.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;

const DASHBOARD_URL = 'https://dashboard.omnifill.net';
const SIGN_UP_URL = `${DASHBOARD_URL}/?onboarding=seller`;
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

    let inView = true;
    const renderFrame = (now) => {
      if (width < 2 || height < 2) {
        if (!measure()) {
          rafId = inView ? window.requestAnimationFrame(renderFrame) : 0;
          return;
        }
      }

      // On screens faster than 90 Hz every second frame is enough for a globe that turns this slowly
      if (!reducedMotion && now > lastTime && now - lastTime < 11) {
        rafId = inView ? window.requestAnimationFrame(renderFrame) : 0;
        return;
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
      // Dots of the same brightness are collected and painted together: 26 fills instead of about 2,300
      const backDots = new Path2D(), frontDots = [];
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const x1 = d[0] * cosLon - d[2] * sinLon;
        const z1 = d[0] * sinLon + d[2] * cosLon;
        const y2 = d[1] * cosLat - z1 * sinLat;
        const z2 = d[1] * sinLat + z1 * cosLat;
        const sx = cx + x1 * R;
        const sy = cy - y2 * R;

        if (z2 < 0) {
          backDots.rect(sx - 0.65, sy - 0.65, 1.3, 1.3);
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
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const step = Math.round(depth * 24), group = frontDots[step] || (frontDots[step] = new Path2D());
            group.moveTo(sx + r, sy);
            group.arc(sx, sy, r, 0, Math.PI * 2);
          }
        }
      }
      ctx.fillStyle = 'rgba(120, 175, 235, 0.055)';
      ctx.fill(backDots);
      frontDots.forEach((group, step) => {
        ctx.fillStyle = `rgba(186, 220, 255, ${(0.16 + 0.58 * step / 24).toFixed(3)})`;
        ctx.fill(group);
      });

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

      rafId = !reducedMotion && inView ? window.requestAnimationFrame(renderFrame) : 0;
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
    // Off screen, or only its last quarter showing: nobody watches the globe
    const watcher = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting;
      canvas.closest('section')?.classList.toggle('nx-resting', !inView);
      if (inView && !rafId && !reducedMotion) { lastTime = performance.now(); rafId = window.requestAnimationFrame(renderFrame); }
    }, { rootMargin: '-25% 0px 0px 0px' }) : null;
    if (watcher) watcher.observe(canvas);

    return () => {
      inView = false;
      if (watcher) watcher.disconnect();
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
    <svg style={{ color: '#2FA84F' }} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2.9 4 5.6V11.4C4 16.2 6.8 19.6 11 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13 2.9 20 5.6V11.4C20 16.2 17.2 19.6 13 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></svg>
  </span>
);
const SolidBadge = ({ tone, label, children }) => (
  <span className={'nx-solid-badge is-' + tone} role="img" aria-label={label}>
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{children}</svg>
  </span>
);
const ShieldSolid = () => <SolidBadge tone="green" label="Shield with check"><path d="M11 2.9 4 5.6V11.4C4 16.2 6.8 19.6 11 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13 2.9 20 5.6V11.4C20 16.2 17.2 19.6 13 21.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></SolidBadge>;
const LockSolid = () => <SolidBadge tone="blue" label="Lock"><path d="M4 11.4H20V21.2H4ZM10.6 14V18.6H13.4V14Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M6.6 9.2V7.8A5.4 5.4 0 0 1 17.4 7.8V9.2H14.8V7.9A2.8 2.8 0 0 0 9.2 7.9V9.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></SolidBadge>;
const BookSolid = () => <SolidBadge tone="blue" label="Book"><path d="M10.8 5.8 2.6 4V18.2L10.8 20.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M13.2 5.8 21.4 4V18.2L13.2 20.4Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></SolidBadge>;
const AuditSolid = () => <SolidBadge tone="green" label="Audit log"><path d="M4.2 2.6H13V9.4H19.8V21.4H4.2ZM7.2 11.8V14H16.8V11.8ZM7.2 16V18.2H14V16Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M15.2 2.6 19.8 7.2H15.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></SolidBadge>;

const FileTrio = () => (
  <span className="nx-trio" role="img" aria-label="CSV file, spreadsheet and SFTP folder">
    <span className="nx-trio-badge is-csv"><svg style={{ color: '#2FA84F' }} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 2.6H13V9.4H19.8V21.4H4.2ZM7.2 11.8V14H16.8V11.8ZM7.2 16V18.2H14V16Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M15.2 2.6 19.8 7.2H15.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></svg></span>
    <span className="nx-trio-badge is-xlsx"><svg style={{ color: '#107C41' }} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 2.6H13V9.4H19.8V21.4H4.2ZM7 11.8V14.1H11.2V11.8ZM12.8 11.8V14.1H17V11.8ZM7 16.1V18.4H11.2V16.1ZM12.8 16.1V18.4H17V16.1Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M15.2 2.6 19.8 7.2H15.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></svg></span>
    <span className="nx-trio-badge is-sftp"><svg style={{ color: '#006FDD' }} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 8.6H21.2V20.2H2.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M2.8 3.8H10L12.2 6.4H2.8Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></svg></span>
  </span>
);

const SheetBadge = () => (
  <span className="nx-badge is-sheet" role="img" aria-label="Spreadsheet file">
    <svg style={{ color: '#1E9E4A' }} width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 2.6H13V9.4H19.8V21.4H4.2ZM7 11.8V14.1H11.2V11.8ZM12.8 11.8V14.1H17V11.8ZM7 16.1V18.4H11.2V16.1ZM12.8 16.1V18.4H17V16.1Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M15.2 2.6 19.8 7.2H15.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></svg>
  </span>
);

const ChoiceButtons = ({ className = '', style, hero = false }) => (
  <div className={'nx-choices ' + className} style={style}>
    <a className="nx-choice is-seller" href={SIGN_UP_URL}>
      {hero ? <><Package size={19} strokeWidth={2}/>Get started free <ArrowRight size={16} strokeWidth={2.3}/></> : <><ShoppingBag size={20} strokeWidth={1.9}/>I sell products</>}
    </a>
    <a className="nx-choice is-warehouse" href="/warehouses">
      {hero ? <><Warehouse size={19} strokeWidth={1.9}/>Partner as a warehouse <ArrowRight size={16} strokeWidth={2.3}/></> : <><Warehouse size={20} strokeWidth={1.9}/>I work at a warehouse</>}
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

// The Ops Agent logo, drawn in the page so it can blink and look aside. The moves are in index.html under
// .nx-bot. The dashboard has a version with more moods (OpsBot in 15-assistant.js). The eyes are their own
// layer because browsers move whole elements smoothly but redraw shapes inside one SVG frame by frame.
const OpsAgentBot = ({ className = '' }) => {
  const id = `nx-botbot${React.useId().replace(/[^a-z0-9]/gi, '')}`;
  const fill = name => `url(#${id}${name})`;
  const view = '2 0.5 124 124';
  const gradient = (name, stops) => (
    <linearGradient id={id + name} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color}/>)}
    </linearGradient>
  );
  return (
    <span className={('nx-bot ' + className).trim()} aria-hidden="true">
      <span className="nx-bot-all">
        <svg viewBox={view}>
          <defs>
            {gradient('head', [[0, '#2F93FF'], [0.55, '#0A72E3'], [1, '#0057BD']])}
            {gradient('visor', [[0, '#16345C'], [1, '#050F20']])}
            {gradient('green', [[0, '#8BE35C'], [1, '#46A822']])}
            {gradient('eye', [[0, '#C4FF9E'], [1, '#6FDC3E']])}
          </defs>
          {[5, 106].map(x => <rect key={x} x={x} y="44" width="17" height="40" rx="7.5" fill={fill('green')}/>)}
          {[10, 114].map(x => <rect key={x} x={x} y="53" width="4" height="22" rx="2" fill="#2F7F12" opacity=".55"/>)}
          <path d="M48 12H80C101 12 113 26 113 47V76C113 99 99 113 79 113H49C29 113 15 99 15 76V47C15 26 27 12 48 12Z" fill={fill('head')}/>
          <path d="M86 18.5C94 20 99.5 23.5 103 28.5" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3.5" strokeLinecap="round"/>
          <path d="M50 12V31M78 12V31" stroke="#004FAE" strokeWidth="3"/>
          <path d="M35 40H93C107 40 113 49 112 60L111 74C110 86 102 93 91 93H83C74 93 72 84 64 84C56 84 54 93 45 93H37C26 93 18 86 17 74L16 60C15 49 21 40 35 40Z" fill={fill('visor')} stroke={fill('green')} strokeWidth="6" strokeLinejoin="round"/>
          <path d="M31 49H58" stroke="#fff" strokeOpacity=".28" strokeWidth="4.5" strokeLinecap="round"/>
        </svg>
        <span className="nx-bot-look">
          <svg className="nx-bot-eyes" viewBox={view}>
            {[35, 76].map(x => (
              <g key={x}>
                <rect x={x} y="54" width="17" height="25" rx="8.5" fill={fill('eye')}/>
                <circle cx={x + 11} cy="61.5" r="3.6" fill="#fff"/>
              </g>
            ))}
          </svg>
        </span>
      </span>
    </span>
  );
};

// Example chats for the Ops Agent introduction. Everything here is something it can do today; people and orders are made up.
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

const LockSolidIcon = props => <IconBase {...props}><path d="M4 11.4H20V21.2H4ZM10.6 14V18.6H13.4V14Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M6.6 9.2V7.8A5.4 5.4 0 0 1 17.4 7.8V9.2H14.8V7.9A2.8 2.8 0 0 0 9.2 7.9V9.2Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></IconBase>;
// The homepage below the globe. Drawings are canvas or inline SVG, so nothing extra is downloaded.
const KRAFT = ['#DDB585', '#C1935F', '#A87A49'];
const stillPage = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A small isometric drawing board: x runs down to the right, y down to the left, z up.
function isoBoard(canvas) {
  const ctx = canvas.getContext('2d');
  const me = { ctx, w: 0, h: 0, s: 30, ox: 0, oy: 0, ratio: 1 };
  me.fit = () => {
    const box = canvas.getBoundingClientRect();
    me.ratio = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    me.w = box.width; me.h = box.height;
    canvas.width = Math.round(box.width * me.ratio); canvas.height = Math.round(box.height * me.ratio);
  };
  me.clear = () => { ctx.setTransform(me.ratio, 0, 0, me.ratio, 0, 0); ctx.clearRect(0, 0, me.w, me.h); };
  me.at = (x, y, z = 0) => [me.ox + (x - y) * 0.866 * me.s, me.oy + (x + y) * 0.5 * me.s - z * me.s];
  me.face = (color, points) => {
    ctx.fillStyle = color; ctx.beginPath();
    points.forEach((p, i) => { const q = me.at(p[0], p[1], p[2]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fill();
  };
  me.box = (x, y, z, w, d, h, c) => {
    me.face(c[1], [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]);
    me.face(c[2], [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]);
    me.face(c[0], [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]);
  };
  me.parcel = (x, y, z, size, tape) => {
    const h = size * 0.8, a = x + size * 0.38, b = x + size * 0.62;
    me.box(x, y, z, size, size, h, KRAFT);
    me.face(tape, [[a, y, z + h], [b, y, z + h], [b, y + size, z + h], [a, y + size, z + h]]);
    me.face(tape, [[a, y + size, z + h * 0.62], [b, y + size, z + h * 0.62], [b, y + size, z + h], [a, y + size, z + h]]);
    me.face('#FFFFFF', [[x + size, y + size * 0.2, z + h * 0.3], [x + size, y + size * 0.55, z + h * 0.3], [x + size, y + size * 0.55, z + h * 0.68], [x + size, y + size * 0.2, z + h * 0.68]]);
  };
  me.pallet = (x, y, w, d) => {
    [0, 0.42, 0.84].forEach(k => me.box(x, y + d * k, 0, w, d * 0.16, 0.12, ['#8A6440', '#6E4E31', '#5B4027']));
    me.box(x, y, 0.12, w, d, 0.07, ['#B58A5C', '#8A6440', '#76552F']);
  };
  return me;
}

// Draws while the canvas is on screen; with reduced motion it draws one still picture.
// draw returns true once nothing moves any more. setting draws a still layer on a canvas of its own, only when the size changes.
function useDrawing(draw, first, setting) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const canvases = [...ref.current.querySelectorAll('canvas')], board = isoBoard(canvases[canvases.length - 1]), back = setting && isoBoard(canvases[0]);
    let clock = first, before = 0, id = 0, on = false, done = false;
    const paint = () => { board.clear(); done = draw(board, clock) === true; };
    const fit = () => { if (back) { back.fit(); back.clear(); setting(back); } board.fit(); paint(); };
    const loop = now => { clock += Math.min(0.05, (now - (before || now)) / 1000); before = now; paint(); id = on && !done ? requestAnimationFrame(loop) : 0; };
    fit();
    window.addEventListener('resize', fit);
    canvases.forEach(canvas => canvas.addEventListener('contextrestored', fit));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    if (LOGO && !LOGO.complete) LOGO.addEventListener('load', paint, { once: true });
    let seen;
    if (!stillPage() && 'IntersectionObserver' in window) {
      seen = new IntersectionObserver(entries => {
        on = entries[entries.length - 1].isIntersecting;
        if (on && !id && !done) { before = 0; id = requestAnimationFrame(loop); }
      });
      seen.observe(ref.current);
    }
    return () => { on = false; cancelAnimationFrame(id); if (seen) seen.disconnect(); window.removeEventListener('resize', fit); };
  }, []);
  return ref;
}

/* From the shop on the left, through Omnifill, to the warehouse on the right.
   Legs run along x, then back along y, in turn. Their lengths put the gate exactly halfway, where the two colours meet. */
const TAPES = ['#3B9BFF', '#73D04B', '#E4577E', '#F4F7FB'], BELT = ['#33577F', '#24456A', '#1B3656'];
const TRIP_WIDE = [3.5, 3.8, 3.5, 3.8, 5.2, 4.8, 5, 4.8], TRIP_SMALL = [1.9, 2, 4, 3.9];
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const glide = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

// The middle of the belt as many short steps, with round corners. Each step knows its distance and direction.
function beltPath(legs, turn) {
  const corners = [[0, 0]];
  legs.forEach((leg, i) => { const p = corners[i]; corners.push(i % 2 ? [p[0], p[1] - leg] : [p[0] + leg, p[1]]); });
  const steps = [];
  const add = (x, y, angle) => { const last = steps[steps.length - 1]; steps.push({ x, y, angle, far: last ? last.far + Math.hypot(x - last.x, y - last.y) : 0 }); };
  add(0, 0, 0);
  for (let i = 1; i < legs.length; i += 1) {
    const [x, y] = corners[i], up = i % 2;
    // up: from x to y, the angle goes from 0 to a quarter turn; otherwise back again
    const cx = up ? x - turn : x + turn, cy = up ? y - turn : y + turn;
    for (let n = 0; n <= 14; n += 1) {
      const a = (n / 14) * Math.PI / 2;
      if (up) add(cx + Math.sin(a) * turn, cy + Math.cos(a) * turn, -a);
      else add(cx - Math.cos(a) * turn, cy - Math.sin(a) * turn, a - Math.PI / 2);
    }
  }
  add(...corners[legs.length], -Math.PI / 2);
  const at = far => {
    let n = 1; while (n < steps.length - 1 && steps[n].far < far) n += 1;
    const a = steps[n - 1], b = steps[n], k = (far - a.far) / (b.far - a.far);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: a.angle + (b.angle - a.angle) * k };
  };
  return { steps, at, end: corners[legs.length], long: steps[steps.length - 1].far };
}
const TRIPS = [beltPath(TRIP_WIDE, 1.15), beltPath(TRIP_SMALL, 0.85)];

// A parcel that turns with the belt. taped: how much of the tape is on, from the front end to the back.
function turningParcel(b, spot, size, tape, taped) {
  const h = size * 0.8, r = size / 2, z = 0.3, cos = Math.cos(spot.angle), sin = Math.sin(spot.angle);
  const at = (u, v, up) => [spot.x + u * cos - v * sin, spot.y + u * sin + v * cos, z + up];
  const side = (nu, nv, make) => {
    const nx = nu * cos - nv * sin, ny = nu * sin + nv * cos;
    if (nx + ny > 0.02) make(mix(KRAFT[1], KRAFT[2], glide(nx - ny + 0.5)));
  };
  const w = size * 0.12;
  [1, -1].forEach(e => {
    side(0, e, color => b.face(color, [at(-r, e * r, 0), at(r, e * r, 0), at(r, e * r, h), at(-r, e * r, h)]));
    side(e, 0, color => {
      b.face(color, [at(e * r, -r, 0), at(e * r, r, 0), at(e * r, r, h), at(e * r, -r, h)]);
      if (e > 0 ? taped > 0 : taped >= 1) b.face(tape, [at(e * r, -w, h * 0.62), at(e * r, w, h * 0.62), at(e * r, w, h), at(e * r, -w, h)]);
    });
  });
  b.face(KRAFT[0], [at(-r, -r, h), at(r, -r, h), at(r, r, h), at(-r, r, h)]);
  if (taped > 0) { const back = r - size * Math.min(1, taped); b.face(tape, [at(back, -w, h), at(r, -w, h), at(r, w, h), at(back, w, h)]); }
  return at;
}
// The shipping label: white, with an address line and a barcode. p gives a point from across (0 to 1) and up (0 to 1).
function shippingLabel(b, p) {
  const patch = (color, x1, y1, x2, y2) => b.face(color, [p(x1, y1), p(x2, y1), p(x2, y2), p(x1, y2)]);
  patch('#FFFFFF', 0, 0, 1, 1); patch('#8FA5BC', 0.12, 0.72, 0.66, 0.84);
  [0.12, 0.27, 0.36, 0.52, 0.66, 0.8].forEach((x, i) => patch('#06111F', x, 0.14, x + (i % 2 ? 0.05 : 0.09), 0.56));
}
// The Omnifill mark at 160 px, ready to draw. A copy kept on a second canvas can go blank when the graphics card runs out of memory.
const LOGO = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: 'data:image/webp;base64,UklGRgogAABXRUJQVlA4TP0fAAAvn8AnEOpQ27YN4/x/uGv2iFDYtg3SdgyHYJbnUMrVKd2w1xQo3+0xIOEZYTf+f9eSlMlsXBIYG73ynf85/3POve/1quehpbkpbDBorV2imNrXvd33dc97aPghTOJYFzVrb9uIZqoaDeNNAM9q6643YeCuOWuiuTXuhoBKoTOYCNAabo0NntaaGCYJArkectXBZMbEkya2llGsRQpdY6LpNac2g1dFAASgVQSqTTQmm8Kui99oeJlsBGthjdXrbk1VV425sz6ujmMiGBv10KoLc0UEU+SwiSBceahqb/A0NP5mgI9BN7Jt1bYzxpxrH7jwxcwMLnvfUgiKg5mlcH6Sn46tbWskp3fmfJghcuZt9BJ8JuzIlFVkZruGsaC7UKX/g//7fhDrrwYzSAJt26bdDLO2otq2bdu2EdS2bdu2bduxUyO4557lwG0bR7L3Wg5T9kra+gVW5f9bLsnZO5/ryC3sTayL6j3P8/yfl885fWAZb+FUnvc9ODv+PzUqnJsY335VqJdU1zpU48LQo+atOAbJnCvYtlOvjGNmZoauaO5aFTo2LhXFzEcH268LTbVrm5HjpirMieN4lGvDA25VmI6LXlRhuIZxYY5jXmo/XSNXdsUxTO0dvOHIZZKpVVmVuYNN9RX0HQRUipnRMkgmN1GrshDmdOUaxoeZugMTxYpbRk6tY1CBvoLYWBoXakG3tiVJbgTPaAVdmH2r+EtE5ApAgkpxJOh0gqaRcgC2cSSp4pnvBDDfNgmAICV57pnftUcMTp0Wtn+GZOfx7rFt3Nlm7GvbtpMOp+Pk0rattY5Ri549Pl3PMxUfVzTTVf/6ILiRpEhaLw7mUXd1z70AVY/n8x/nKYHIy6tssPuhMvLzVZbSW+Q+5YN+PRUt3qM5BG3hHtJ9Vy0DN6vpdk720EAPI5NHg5QIXEq4K+Gq5MuP4FYykIvJl788TxQQExASIJP+QCX9+w/88pcHfrl/f0YlQPZwoFtL/wCaM7DZfZW3WI/McPef/ordPsRqtBJqCi1JR62NPhp9FII+jN5FWbtWZUKrmPRu2rUypmmlt7nMZcrK9jmRWoVvNv45cM06bKFWuqjU3Dfs2w1FFulzeU+kEEAmm4ySkqVMoYQUM4YUm8qz2fJi8Zwtt+TIZrNMEJEkK0xGQCFgMTAmkP/iDXRR5NCxyNi5yOA8hcGpQmCjJDT4RglBeEpiQQmYABNZIAqTWGiBGCiTmsUXX5xRLL7Q4oJIRx84X5aw4EfoTmVwQIlpWiGAJxtzhz0hShSUyd4vXu5ZzpgCgEBAGCHi0zTTMFL6lHeZplw8CxQpldnyaSAoDJQulwRIGCV93j8ZC3jyoBSeA/uLl+IKfvlVhfWe/MWXNfN0/Wa5TCegIowu6r2vGe7tI72UMrKFkoWaxUwzqdlo3WhpNBvTH/Ue/qi6+KtSxarVMloZ8axWc/rTn/vc7ZU0ljhaDtc9/T2Mboxqhrk3srou8v1UNPvyVB60sPmCdkJsmB5tjbVDxR+mY+KDuBKMaYSom4zszUxOyYOUBTQDNYC6jsEa2BogXSdsi9OayxooXVfHSH29641TNw6DNIQ1hHQdDWgKaEbptzXVNe11xzuejYkawANScJuevUGzb5fuqR7k5VW2VpTN9myQc0hIIsAQKAEdbIjnYHdgMwYnVAQj//+qyvnlfVVMOb/8qjpWnBTW/aLyuGgls36uCVZCIiUUhARE6bCWqMpBxSQn4kkMDtM+ChxMoSenXQfbIU1+3lpDQErmPQlKsuQ5RRsiVLKOlTGlk0JoWgZNs7o2JTolEjTeewVDkGECoT1cv3PdJxYZMZmxcxPVhr3QnTWw1Q8FeyRoJaDeSxkS7StCTmH9Fyo2B2JUGxYZHCGe/jadKW8KrTB4lGS8zzKBEUVke61dI57+LB2KjJ2rjjEGdE3roBpRoEeCsn+WEQgBVkK2wB6OvtXXrB4whZHTNPQjT6cUJq4ZQ12e5DTKrtAGRiFBMu/9sKbANGKWXbYWR56ojU4jqMBRjHHArKyHTUzM07KDFNV7P5uwNs8ZWnmmBqoByTSBZvcpR3uY+22k0WeEDz3Sd3skRY88wLriOoCZ5ADRJzjAAczl134c4pMxcek4zJ7567jjeXqUylJfIsHGUGEsRK0w43A8ckNtmgjzJPICVdjJyeMAHWcByyLsegG0gLQcaTlpuWElw56sqEhyWKGIM219/TOLNlLEs2xRPRB2IxuRMqxUabnTAmDHrQemra+vh4hjetUxyfraTSe70AT7mYTE0BYJGgWqz0gLQVZAGnKGNtzntSuFJOn6d5XsK4c4C9kJI+AiXGBvkgvJRLLYSZs2cgqTnKSNSRxpJzuRksglRI4njf2iF7WxaOt5LgmtRnEX1uQk2cAlMPuxv46cuTojSFGyLFMgEjKWCk5I4nHB6Gqj82Tpj9OfRf6plAKlHCEDIcKPWlIpUDF82fw0kArhuUwMTAjPNTEzPNFM8UQLEePLA59LmYEihSCz3LFQVXnCmos2JqkG2DEjbMIvaw2JRorqJYzUQqJILCEJijuX2yaFkfR2JSJfTwUa416qZeGJkNrGGBaPJ6ratFaYtZMxMPhrUD3v5eQZhGlExKQXBvdtIR29FpqYfhEpk2UK0jsGVNj4P3ZwWNcuZqO3znSJJTTgPBGeEp4Qvvc5z9m792S9KeCzWSb6qqzAQMlmqehPd7rs6SghxcVU6RnSM9BTSqqyVRQUgvQ0kGluVHfGgOtT1crUMMpDwSYhKaSmdcrsIkpLaAeNHjnKeZIHaZce3P3psG8HJYXRxjsaYzS+OTzSOwZjDBua19dDWatHeufQq9ckb/J28x5jDv616PdIYxj/at7kbWN00S+3h9yxmN83m26T6MPMO+S90XLtZe6lWJFOVS+WgtmVMvLNvD3TL+K9hCBABWAsPaohli6LcpMYHJKujAnD3dNfbT+mtrcyqQNcDWC1S646UNVxehPYm7mrW1Z3SO52kHs4pwfczSB1cHUv0L1cpbink3t6H8tV3TxdPydXNTCqi7saJHo7l7s5nZfsRsndKsn1XOrh2RuZu5upOv7u3afJN+8XVvicoeiiRaoW2sFJQbwJrFiVZc4JICUgkWt2Ny054MooOVJbCKQozLqSVW8aVbZ0ztUJUjG7f+s9N87RpSbHdTJ2pqIi7WAmg2hnolu8ChttB9G2bUxjBm03nepKZQorVxz+iQ8zqNIrxqsAbAljqnnShi8vvUuoNmzWALu2XZX6gRCtO+dIVFZRxYTiG/MMSKtQFiW2VVEde9Kkg4kQOa4EKVmDR0a+rPXJ4IIqk+X1xigydg/2Yjqr/6wtOVmGCKAVUhRLicr2cVplHmuA6baFjrwK3DMmACEI14ZSMiENEjiHZNr/FTeSzsNMILe/9pd1u40VmogADYHqHIn8eHqWZU/fSmL3dUaZkXadJz8540bVFE927SenRtoaNAXQaeVqGmPK13edzNhAjv6w6chJdqVzbuXIvoxFSmRegmaN6moFGuXX+s35PQw/eMnd9+b7aaBe6zLAzE4apbqqa2MfhNkzscw5JwDt0xYYA6w5RFKCVnmEH86T4OCE8pFGLT4PV8Un1az1XNzOhe1GuU0x7zP+fqsRrSs66Gjkdd6uOrm8nSJ3MEIxQDGkmgCQijxQVz4yAApAxVnqYZxUnFBcUCAoIBUX1cPOur3zHFwi1I1udFZJpSSX2sLVmahAVNzawa3tevUGrR2d+Z/33W99vd50/XOai8uvCzklaEJErGi+ULz7rVsnFApJExcyykZtwBLprzvnCBDG0uIebnyhmtXd7NHISeyUoHFIUP3wGoobWDYyaeYer1p7h5iNZqAVUBNoSYZ7PSjut7BCVOqRH08llz4dehVGk456kY56Ai2BoKWY1ChhVDH/HYwW3hYzX1BvccE36yX0JJMaRR71K6PMr7xdeIe56Y8vU2aMQh9GLTP8+83Jf7q2DW8eB2t2t3gBQclCNEJSS0JO8SR37ioCSdmuVgeHaENMaCIHqCC3zkkJAi0Bdo8g/k8YmXD4N8buONrHq/zqAjLWk0lYQmvsuW5VtnnQ76cCFdf7Q+yGxPU/eS7xxJtsijIdkB4C/+QEhmPaRS194XDvB8ooUYQnCCkhgJRsSighSCm3ziyKI5VYFAu7KC4xoxCEB9Kd7Kfr5vR/3PcGxp+oCHblAMEIyChLpN6wMn0tPnBBo7yUnc9JZR25HtijEEgyQsa5+rAhkKcmGDks7yeFkExh5LTRU1KMa+2nSVLCQrD+NRxTtdxhDkr39OfA77IpJSQuCC7uR4BAA4E8+Y+/OQrTp0QOfpM77angAIAS1DbWUiSjUgTL19QwJoxgwICFLAVmjTBggJmgtrZ2oYUWb6zdwyl/vSFn+P9hAdx6KoOjDH9iotxxBWkZyImWsBp6ik68a69YMnqhkCRY94lnGfVyi1Wc7LZMYJRkSCLr9gUTNu6LLbQBapMZO4OAeoYCAdiFKxSMwmpILFIu0uj/OIMAOMoRnuDyJZ0IIgweUfoVQF2D3afysE8uQLXWV4E14kGUKDJQQN7//vdn30+RUlldWU0RUlndt2+XLtP0qb7kJS/ZZ5ouXXbBRHn/+/v07VtdTcmSbzQn//H6023uVgNlM23D/oOUDcFWSWQflbLOMrboxv9qTABQizpKLeymK1/W5GDNgeKcI4xKUEIarC7FyrMCnqdtzdZrMOu4c96GmywkWRWKXObvBq8/yYm07OKGyy8PcxcgIGchp+AGvm60dJGpVmEFnhLVOueEz+YqssjYW9qS7EKWuMUhlCx6iOdz91DKtF/1qtuv+tyHOMQhzARqFmqaHj2Uao6kVtNDtgmsjbdW8RTf36iONzfTTRlcuLLatIZVJMZMrBjJSJIBmx6OO683LBilUIgB5qSE1Z8ObNE6+gTEoHN9GmWxMVy27Eq37as0oEOjCvTMIi1CtqxH7BJZfDi4o1l2cjkaJ18y5miwCgRpqFjQcuoIZwXaiJjBk3lrElkuUMqAZK4ALAOg4SrDs4yJpw0vm92J7XYHNQa6zHZ4lfkBlA1UmdtA2qyK04azDOQY6GVo2eyP1hhayyi9D+i1PqdYS/BgAKOwNY21FBLaQ7A84p1ZJkEl0Fg7OMUvDg7v0Ngbgxl58DLTufrvIAHKUMkqMHZBPgkTF80L+wG1JtrAQPNaSEjQLHyfMSJ2eTv18eDQKWE/8v2pjnz+rB0tcn/WRleODmLk86kdbbTRAp8/a1u3foZF4POptezXOtpora3et5/ooDUIZlnNhB1BGhjLUikxoiCUzD8IZT+WT8gn5n7ttmdHawBdNs218ipMx10OcW4OCSowYiwxemz9JnWZ5Gznr1GD7mpzgQ4JmYWXtDaw5mZnhFXHMlyx7ejhWOpGvXZ7vxy9sk6mGh8moUDpYRnv6/2WDjYmyOx6A3E7UfS1tnzAJrLtTQSsTopkUhCFUCBh4+8HQ7WAuL0Iq7QnAmoOETD9oR2kHkGtszqJzWFiMU5/mT8mPkHs0YIdWkWJ4r0EmSMgYZRfkrRXXTY5MZ62aVQUPz50tZsP4Ibv+60kwZLMoBOiHQptMYafQTSwyKEzxtP29gol3TKUHHZ/wpg8PUJahxoqgeOAXdDbJnwPabljT5btI0W9SGBCp4jObYsOQBwDXFNH657kPUWiLHPOLbnJ3a01etw+yyRfx7GXs3l99yHXF9Ijup6ORsVkk8G2LmDVs2F6FJYfZyUK2SgcnIAqbS7wJjMQnM9zcWkLG1jeJ0Dd0324e+AeHPdG17RGR4G3Cf5SPWQpnHEIQF3fAZQ4GI0KSijN0EgT9+8Xs3q8GxQY/W2BU6w+xHTRTGfX2ybE5u1YsKtzGYl2h5AOXZekJ59W5EtPxL1AB1jrpSwLlX4ylrqU+LGlQVY6VA6QJODrpIRefD1vgsIsdS7zvzOJ2HiW/6DfOUcAh/5gsV3lSXPV4ogQ2xPwq+P8cjLrPz3wjm2DWdSKGvZt1xSjiVhRfxW5HyrdmPJipshLhCscNtGFakyAiv//17669yqMDNl5ErQ3cM4dcv/QPToaopN3Q6Q+cgwxm8paz4L7k5ZMKRBF8YgT2fEuCmewecgkOp5Wa1OWo3f3/fBF/K9+5f2HR+oEiKVG6UTrFkrGGSJmAzE00mDukHvEHBnzf4On57mjhVUHZXOGWroA5Ktp6F7CuNBbc5HRfbJ1IjONT/avdZbefT+4HgLyIQpEyy7rASIPIvI8Ef3tYFSIKBSBFP2GStGyy+5rX78xgRxBOuoupaOvfc3crjukoh1t+GvmkfZFmQ8p1Q/59rk55x9MxHSihyxy4GhDU3R8qrVkdSu8BKzG8S6rXuFZVQTiqPtTa9EtsKXf1RWK3Ch6008mnpFgo1x+QS+Jb4rc2QTW4BtF7mi2SJ/rLdtGtFGvmaqltgRmEzqb4F0EziK4Fw0NwT0EVrPYYoE9NDT8JHiGdyxo6ik0NATPJnQ3odfNVoN3s7Nb3zp4FsHTXKzhbg0NO7tbz9wzBM4wxBmMqoPK6PlOBaIaabIKNnJfx6mStAQJ6F9NYjTv0AfRLxE0QMmDgiT63JDGQ3FvI7V6C1BC3DbMXRQTpKNIRwG3BopwBOGG2IM2fDoWYOYNBKnG8uDKfrmGX67BREHHKFfKCDcOJd0rx6GE++WuT7DrcRjpSrf5SwK40iYmOiY5SrmmurpxhDrLJzAdKB1BFsN3IWXVYUV0B/ITXQwxBJ3tFSSWQo3xdsv1VXakCRAZUrMgz54+d+3lnO3NKO84zmgMUVAKwph+VEqx+sZayshCazxnPYp5p0RZdUY/DyIjCAhAY41Q29gophMXMi8bR880mvuBiz9ETzUutLgJJMDguWpZJPd+N/ESPdG3kIWhn99Y7YcXiWRjUYTdy/KCssvtIYm++wvYBDZId4cxHqXXbtyv42XrPxDCcxtNFMiCc8GCl6LrIoBXB0Z7RmaNMUV/D2pq495EgWzWyIsLpf4xwqgOPGz0q0D6kpcxCs+r+x2CNugj65TWyipwSXvugGs7KZlvSmQzalHujG//1yg1Bb0NFYonEAhQMtIAeNDTbyOc9CnRY54cWAsKZk1NKyegi1ZYWMogV7jNuqZ1n6C0tLDwBCcoFB9KS+fbpvhtaxKHnk+kOQFAMsQ+cOtcLIj+lXDnbf58iBvp4Qr62XWZslKiFATcnyslKVVl3MWcSGGhAmX5ct9oAnuRuxehvQnNRWAMC3prjkjoE9BGPGzkPpU09ONQZxPYm+DZBPcihtA5hM8huDfhudlH+B5+8pPHhNam5z5WvOLQWlxixTv7VugevvWt8D6E9yZ0F+GzCN+bIe5N+PVmiNeb193t399a8T68PUHOeRDtJH6lVbYBe/Q5Ceo3ZPKfhfubzEijYxS35mQfNAXvmxhew7MbGS1spZGTK/zrvCiP/oDbT0l0Thn9nD72fYNjJll+NxysMua+LPfcOamck7tjQe4VW6i94vxZ1Fzxy9U+8dHVeeIHHD1/FnWuuPMss3TWesX5nfPzH6DNE39M6xN/zJgn1vaJP5YvzxXPoo2dM9bO+fa+W841Dw+bzK80bfnGksuSoLVEpOZdL0bLeQw+aNLKjWIZj5B14kt7UIrOqJUVFtAeRU6DJlh/M9dtan7sdthKk53BzLL2tuH7x/7ipFSJQDKkRcD2I8G+rBN1cxWuG7tzdNy8eL1qjB40L2HJPEZR/HjkSt2FPHalGy7Qw8XlaJSF4ltZSXUyBLPwwmOMU0KLI0GlMYXhha8CUhSWm/rhxTpmRFmIoVrWNykhSJ7yeqVFikl8au4KRIzcrGvoeEiy2chSmwa5QZOyXtSgs+0W0PBM9zyFRx4Yc+yvjr0qsGlbg8xmgLXnka4+nZYaegUKlPWVbMrgEqvsArbPicblIMtE1HJvUIFsQBYXhSb6XF3jYG3MsV849kJaVmdZSku3F4K5v4DEUMPL3ERvl+PJkZdXWSLDtKSnPuUypx74TCcA+xEK3EeznAS6yDiDERcp5ffX6657N9YcwmQOnbvgSoadiS31/+w4im3UgnetBdd+Et6JRhkdNFrr7ioSEuaU6fOd68vTKQNLpoWqIg9dU1VVXlWUyI+nMrmp1BSF+yazSv5zou7685xCgWlREQNivS3Dy16wtkg9/aVbnaBUrYdnUrnTBRAOVkniHZrRIBntDFcHINa/V1KuZ4j1M87IItYDcv3MEnL9zBDZy4mUReYBOACRKTBTpkxBSF8FjHTHr+KMlBkpKNNZZwVHCuIBxbXfP6aORp6KmWRa1PxaltJadc71byfXpku0iJTEeDGLi5SaoqkRouRibOm262Eb8BfUzZbOn9W+AIv4Yeg9GEkueLwLXtDb4oIXvKB3FOefeWbfLPaklihTk5xMK6G20Fp0PJlS5GQn+6SSZMIJN7vZQ5zpjxuc6uereopvLpUuI27FkIW2oR0EinP76wjBEydlMTPaqHyhDUc/BulYcZhzrt73JGNAiRtPSO6WNDsZLiq9rhr6HEhEkfDylOGjMKU/qVhOmTJNsZgNZUzpQgnpdMlOnS5ZWVk5zTSXPNEPl5PP8sdNTvbD1eXYC0iinVUNJsvAAol+V58jhT/mCtmQRPjHQt8mhfXSI6EV2sihT55PGOYvm/hmMPGl7rYROp8Hws/5ykJJF/NKOGUSRSSIiYn8/8y/3bIn/+HaBuzVjAHMjDSXLmzMk+h3Q5oACe86dlhpDMG3bmpgCst/AzuGhghivts1h7GWFhX9bUeDig8/ckc82gWQ0z/7V3sClAgZCBg6tBQ60IehQwcaGQgyEGaggXCcta2tZYf3l8RQTEmhpD/p91dTzvL7bU7yzeVGeBSwNlCA10WpyQ/fc45yaglU+HpIRbfrniuTn0Hc4fcJ6qIBq88WuWVtRl1phoo/zPs0f9dogwpQcZ87zPtHJuIWE0/MBdpKFrKETCFR7GQnksRd2rZt+5qdSCpkFYoLtQolC82FnkYrY2Gk0bPZ7Fn/vc/Jfrp2ePOarPe4r7700MMbhS4lp0eNvtD7ogE6vKrdxOuoEGKIkGgzEs0aVbusg5FJE4LXeXh4JxthC3KCyQnqnDtkME8Hx7/lQht0lTAojXL1zcZaCXf9Ba6DkD7IrIMf3vjGQXVw46app54apINMdXDjTPqTygWm2sOs/dy1h2flpXKel/Mmns5Lw4lW3naqX25MnfrPXdfrNaAXzt84/5KDbQ5UtmK51M6bwl2nDvugMEx9WUxWCFLSbHgxxwxvF+k4emnyUaqaaO1YD7TrByxJfNgtOGQuxyUxNNvwqVcX6jEcxJE/zqARv30d6P84g/wfvwZFuYHgzzMoJ8+gz55FlQYE7s9auyry8ymP9+NZiyMXqfmqjSJCMrFlDmufoeNv0NoU7+AcE6j9uK61YF6WzQ4tkc2aoNauqxXnSWW7+XuLpMIXBQiJEMh8ARiJJ7CHtRdoLUp2rXLulCm6WN6EePeRmzSL0ni794CC8cMBLQb/j0ZGIebCBmi2gw8a9j0MI5eV9V/eFERvO4X4eoxz6MpGpYihpL8+3w12C5CQDo5GtOksd7G0NR7H4snOk+M2r2R+ZAPOkVDymBTJ/A6MJcgejjulWXojbrYDhpauIdGMSdheQxbjgmeep0Vzi65WHeseHI0OSAgYgbGDbv6CZctZZ42ysuX2NGtJrVQZ2W+qj6U3R56EOWOeBKz3vkdC5r/GEM/kXYF4iy9U4PwMCcvE0oACJTxue4sBXiclTOhikIYr9wsQ51yfwrK7qr+ljqxaxUhzgSaKb4zdedklNgUGx7AvkUA5MLBGlTduLhdttDVu9mjkRAvfLyesHVCQ2Y7F/YjbJEgBn6flJQuULsVSIQBZ4JwbWrCIowlm56GTHh84YDxFxbAX0NumuY4Pzdvx3tXeT1/93sV6/Be9Z/Xa+NFeFF+AbKr0Z4kU1X/pYzx2KhqjNUCfpoOsfrAm9uxu42pfqg3oylZ9vPVGM6k0dcU6L7zIZkv7bs8IO/gSn2koYCOqtKTIR+6olQyFBeUMTklSKeGlKKEdMrsuEORugLyfFNKjR4LUqAZygKk755aN5U1o/aOgpg5Qq0SBBQf7mejvkJrhJSXjlgRp3j1qwlN5rishLbJyhY7pFNJyr4VeQspjNXhmUT7BF8zAVK77M4MwQoDNMjc0tJfR/7CjAWt9cuSCOEXlMY0ht7eFrHLtIApp62KrJGC0FZzCyPL0Sf8cOCJWWU8M6SHITPxvQNb8zb/dp4fcsiba8PygywpyIQAnJZY8U1NiUqNHduX3rR8ws2JlFpM4cDCxk02CCShps9hvFaxBOrTuJnNSAsrtrhkSNqskaC0FWnyd2zN/NbiNG7h7DjKfds7dcU7ehKm8NM1bALXRytUsp9h41pWM+uRx82a3Gr+0uwz/puRDtfIwsGVvKdKjURiJp0jiXXOAHRp0bqg7T4vR/9PRaYd/4yN3xL0VrlRhRh5cXmSNWCJtjDuoCIEVSkd2U+9XaYR9um/qXL3vQGsDxx4z26poFdCBzwT0vm1k6j4v3kGJ+islwTA9S0mCAErwPauzbA4JMra1iXwwG7RFVRCBNxtY//4ms9Fuu5nRo0Rp7cY7l2Xe+6z1epDRJweleeLpb9MhSaqGlGvDQzoFE2LXKEmUpN4PljAy4mUQIZnloS02ctqurGQ1kfinNejjrbeOniyk5SU7+CxzJf5Yatma477qZTq1GVVFOA7YmGE24c8ThpdkJDJS/4u1RlukBsqCAl9nrLxRnSIJ1tuisFGvtnCKlCDRPH0W68ibULEXaW3LATGqD2voZXCCUZNbTOTtKNhj6iOCaQYD401UIyZNtKy3xfObBoZHOS1M3m99fsqMNEG1YryFcVWMSaNRS1H1eD7/cXYLAAA=' });
const GATE = ['#4AA3FF', '#0F72DA', '#0A5AB0'], GATE_TOP = ['#FFFFFF', '#DCE7F3', '#F7FAFD'];
const edge = (p, side, z) => [p.x - Math.sin(p.angle) * side, p.y + Math.cos(p.angle) * side, z];
// Where everything stands, for both layers
function placeTrip(b) {
  const small = b.w < 700, trip = TRIPS[small ? 1 : 0], legs = small ? TRIP_SMALL : TRIP_WIDE;
  const half = legs.reduce((sum, leg) => sum + leg, 0) * 0.433;
  b.s = Math.min(41, b.w / (half * 2 + 13.2));
  b.ox = b.w / 2 - half * b.s; b.oy = b.h - (b.h < 300 ? 99 : 137);
  // The gate stands halfway, on the long middle leg
  const mid = legs.length / 2, gx = legs.slice(0, mid).reduce((x, leg, i) => x + (i % 2 ? 0 : leg), 0) + legs[mid] / 2, gy = -legs.slice(0, mid).reduce((y, leg, i) => y + (i % 2 ? leg : 0), 0);
  return { small, trip, gx, gy };
}
// The still layer: shop, warehouse, belt and the far post of the gate
function drawTripSetting(b) {
  const { trip, gx, gy } = placeTrip(b);
  // The belt: the sides that face us first, then the top
  const first = { x: -0.5, y: 0, angle: 0 }, run = [first, ...trip.steps];
  for (let i = 1; i < run.length; i += 1) {
    const p = run[i - 1], q = run[i];
    // Only the left-hand side of the ride faces us, and it turns from the y side to the x side
    b.face(mix(BELT[1], BELT[2], glide(-Math.sin((p.angle + q.angle) / 2))), [edge(p, 0.44, 0.08), edge(q, 0.44, 0.08), edge(q, 0.44, 0.3), edge(p, 0.44, 0.3)]);
    b.ctx.strokeStyle = b.ctx.fillStyle; b.ctx.lineWidth = 0.8; b.ctx.stroke();
  }
  b.ctx.fillStyle = BELT[0]; b.ctx.beginPath();
  [...run.map(p => edge(p, 0.44, 0.3)), ...run.map(p => edge(p, -0.44, 0.3)).reverse()].forEach((p, i) => { const q = b.at(...p); if (i) b.ctx.lineTo(q[0], q[1]); else b.ctx.moveTo(q[0], q[1]); });
  b.ctx.closePath(); b.ctx.fill();
  b.box(gx - 0.3, gy - 1.55, 0, 0.6, 0.35, 1.95, GATE);
  // The shop: a small building with a striped awning over its counter
  const WALL = ['#FFFFFF', '#F1F6EC', '#D9E6CF'], GREEN = ['#8BE066', '#5DB338', '#4A9A2A'];
  {
    b.box(-3.6, -1.7, 0, 3.1, 3.4, 2.3, WALL);
    b.box(-3.75, -1.85, 2.3, 3.4, 3.7, 0.22, GREEN);
    b.face('#24456A', [[-0.5, -0.75, 0.2], [-0.5, 0.75, 0.2], [-0.5, 0.75, 1.35], [-0.5, -0.75, 1.35]]);
    b.face('#BFE0FF', [[-3.1, 1.7, 0.7], [-1.2, 1.7, 0.7], [-1.2, 1.7, 1.75], [-3.1, 1.7, 1.75]]);
    for (let i = 0; i < 6; i += 1) b.face(i % 2 ? '#FFFFFF' : '#5DB338', [[-0.5, -1.5 + i * 0.5, 2.05], [-0.5, -1 + i * 0.5, 2.05], [0.35, -1 + i * 0.5, 1.5], [0.35, -1.5 + i * 0.5, 1.5]]);
  }
  // The warehouse: a wide hall with a door where the belt ends, and stock beside it
  const [ex, ey] = trip.end, HALL = ['#E9F3FF', '#0F72DA', '#0A5AB0'], ROOF = ['#FFFFFF', '#DCE7F3', '#B9CADC'];
  {
    b.box(ex - 1.7, ey - 3.9, 0, 4.6, 3.5, 2.7, HALL);
    b.box(ex - 1.85, ey - 4.05, 2.7, 4.9, 3.8, 0.24, ROOF);
    b.face('#0B2542', [[ex - 0.75, ey - 0.4, 0.1], [ex + 0.75, ey - 0.4, 0.1], [ex + 0.75, ey - 0.4, 1.4], [ex - 0.75, ey - 0.4, 1.4]]);
    for (let i = 0; i < 3; i += 1) b.face('#FFFFFF', [[ex - 0.75, ey - 0.4, 1.45 + i * 0.16], [ex + 0.75, ey - 0.4, 1.45 + i * 0.16], [ex + 0.75, ey - 0.4, 1.54 + i * 0.16], [ex - 0.75, ey - 0.4, 1.54 + i * 0.16]]);
  }
}
// The moving layer: lines on the belt, parcels, and what stands in front of them
function drawTrip(b, t) {
  const { small, trip, gx, gy } = placeTrip(b), { end, long } = trip, [ex, ey] = end, things = [];
  const put = (depth, fn) => things.push({ depth, fn });
  b.ctx.strokeStyle = 'rgba(190,220,250,0.5)'; b.ctx.lineWidth = 1.2; b.ctx.beginPath();
  for (let far = (t * 1.3) % 0.5; far < long; far += 0.5) {
    const p = trip.at(far), m = b.at(...edge(p, -0.36, 0.3)), n = b.at(...edge(p, 0.36, 0.3));
    b.ctx.moveTo(m[0], m[1]); b.ctx.lineTo(n[0], n[1]);
  }
  b.ctx.stroke();
  const gate = trip.steps.find(p => p.angle === 0 && p.x > gx - 0.001 && Math.abs(p.y - gy) < 0.01);
  const gateFar = gate.far - (gate.x - gx), front = gx + 0.45, size = 0.7, every = small ? 2.7 : 2.4;
  let lamp = false;
  // Parcels: plain until the gate, which rolls the tape on and presses the shipping label to the side
  for (let k = 0, far = (t * 1.3) % every; far < long; k += 1, far += every) {
    const spot = trip.at(far), id = Math.floor((t * 1.3) / every) - k, past = far - gateFar, tape = TAPES[((id % 4) + 4) % 4], depth = spot.x + spot.y;
    if (Math.abs(past) < 0.8) lamp = true;
    const taped = (past + size / 2 - 0.45) / size, seen = Math.min(1, far / 0.4, (long - far) / 0.4);
    const r = size / 2, onSide = at => (across, up) => at(-r * 0.62 + across * size * 0.62, r + 0.004, size * (0.14 + up * 0.5));
    put(depth, () => {
      b.ctx.globalAlpha = Math.max(0, seen);
      const at = turningParcel(b, spot, size, tape, taped);
      if (past >= 1.75) shippingLabel(b, onSide(at));
      b.ctx.globalAlpha = 1;
    });
    if (past > -0.55 && past < 1.75) put(Math.max(depth, gx + gy + 1.02) + 0.05, () => {
      // Printed: it slides down out of the gate. Then it follows the parcel and lands on it.
      const cos = Math.cos(spot.angle), sin = Math.sin(spot.angle), parcelAt = (u, v, up) => [spot.x + u * cos - v * sin, spot.y + u * sin + v * cos, 0.3 + up];
      const out = glide((past + 0.55) / 0.9), move = glide((past - 0.5) / 1.05), target = onSide(parcelAt);
      shippingLabel(b, (across, up) => {
        const from = [front + 0.03 + across * 0.8, gy + 0.62, 1.95 - 0.72 * out + up * 0.72 * out], to = target(across, up);
        return from.map((v, i) => v + (to[i] - v) * move + (i === 1 ? Math.sin(move * Math.PI) * 0.35 : 0));
      });
    });
  }
  const lampColor = lamp ? ['#A6EE84', '#73D04B', '#5DB338'] : ['#C8D6E5', '#A9BCD0', '#8FA5BC'];
  put(gx + gy + 1.0, () => {
    b.box(gx - 0.3, gy + 1.2, 0, 0.6, 0.35, 1.95, GATE); b.box(gx - 0.45, gy - 1.75, 1.95, 0.9, 3.5, 1.02, GATE_TOP); b.box(gx - 0.2, gy - 0.2, 2.97, 0.4, 0.4, 0.24, lampColor);
    const c = b.ctx, p = b.at(gx + 0.45, gy + 1.75, 2.97), s = b.s, tall = s * 0.86, logo = LOGO && LOGO.naturalWidth ? LOGO : null;
    c.save(); c.translate(p[0], p[1]); c.transform(0.866, -0.5, 0, 1, 0, 0); c.imageSmoothingQuality = 'high';
    c.font = `900 ${s * 0.53}px Inter, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left';
    const one = c.measureText('Omni').width, all = tall + s * 0.06 + one + c.measureText('fill').width, from = (s * 3.5 - all) / 2, text = from + tall + s * 0.06;
    if (logo) c.drawImage(logo, from, s * 0.08, tall, tall);
    c.fillStyle = '#4FA82C'; c.fillText('Omni', text, s * 0.54); c.fillStyle = '#006FDD'; c.fillText('fill', text + one, s * 0.54); c.restore();
  });
  put(ex + ey + 1.6, () => { b.pallet(ex + 1.1, ey + 0.1, 1.44, 1.44); for (let q = 0; q < 7; q += 1) b.parcel(ex + 1.16 + (q % 2) * 0.68, ey + 0.16 + ((q >> 1) % 2) * 0.68, 0.19 + (q >> 2) * 0.5, 0.62, TAPES[q % 2]); });
  things.sort((m, n) => m.depth - n.depth).forEach(one => one.fn());
}

const TwoDoors = () => {
  const trip = useDrawing(drawTrip, 12.4, drawTripSetting);
  return (
    <section className="hp-doors" aria-label="Who Omnifill is for">
      <div className="hp-wrap hp-doors-text">
        <div className="hp-door is-seller">
          <h2>Make your fulfillment <span>autonomous.</span></h2>
          <ul>
            <li><ShoppingBag size={22}/>Connect Stripe, PayPal and your shop.</li>
            <li><MapPin size={22}/>Every address is checked on a map.</li>
            <li><FileSheet size={22}/>Any warehouse gets a file it can import.</li>
          </ul>
          <a className="hp-button is-green" href={SIGN_UP_URL}>Get started free <ArrowRight size={18}/></a>
        </div>
        <div className="hp-door is-warehouse">
          <h2>Streamline every client <span>you ship for.</span></h2>
          <ul>
            <li><Package size={22}/>Orders come from your clients’ stores.</li>
            <li><ShieldCheck size={22}/>Mistakes are fixed before they reach you.</li>
            <li><FileSheet size={22}/>Every batch is in your import format.</li>
          </ul>
          <a className="hp-button" href="/warehouses">Partner as a warehouse <ArrowRight size={18}/></a>
        </div>
      </div>
      <div className="hp-trip" ref={trip} role="img" aria-label="Parcels ride from a shop through the Omnifill check to a warehouse."><canvas/><canvas/></div>
    </section>
  );
};

/* Pick where the order comes from and how the warehouse wants it */
const FROM = [
  { logo: 'stripe-mark', name: 'Stripe', rows: [['shipping_details.name', 'Lena Hoffmann'], ['address.line1', 'Kurfürstendamm 21'], ['address.postal_code', '10719'], ['address.city', 'Berlin'], ['line_items', 'Soy candle, fig × 2']] },
  { logo: 'paypal', name: 'PayPal', rows: [['shipping.name.full_name', 'Lena Hoffmann'], ['address_line_1', 'Kurfürstendamm 21'], ['postal_code', '10719'], ['admin_area_2', 'Berlin'], ['items', 'Soy candle, fig × 2']] },
  { logo: 'shopify', name: 'Shopify', rows: [['shipping_address.name', 'Lena Hoffmann'], ['address1', 'Kurfürstendamm 21'], ['zip', '10719'], ['city', 'Berlin'], ['line_items.title', 'Soy candle, fig × 2']] },
  { logo: 'woocommerce', name: 'WooCommerce', rows: [['shipping.first_name', 'Lena'], ['shipping.address_1', 'Kurfürstendamm 21'], ['shipping.postcode', '10719'], ['shipping.city', 'Berlin'], ['line_items.name', 'Soy candle, fig × 2']] },
  { logo: 'etsy', name: 'Etsy', file: true, rows: [['Ship Name', 'Lena Hoffmann'], ['Ship Address1', 'Kurfürstendamm 21'], ['Ship Zipcode', '10719'], ['Ship City', 'Berlin'], ['Item Name', 'Soy candle, fig × 2']] },
  { logo: 'kickstarter', name: 'Kickstarter', file: true, rows: [['Shipping Name', 'Lena Hoffmann'], ['Shipping Address 1', 'Kurfürstendamm 21'], ['Shipping Postal Code', '10719'], ['Shipping City', 'Berlin'], ['Reward Title', 'Soy candle, fig × 2']] },
];
const TO = [
  { icon: FileSheet, name: 'CSV', title: 'batch-12.csv', show: () => <table><thead><tr><th>Ref</th><th>Recipient</th><th>ZIP</th><th>SKU</th><th>Qty</th></tr></thead><tbody><tr className="is-now"><td>1048</td><td>L. Hoffmann</td><td>10719</td><td>CANDLE-FIG</td><td>2</td></tr><tr><td>1049</td><td>J. Martin</td><td>75004</td><td>COFFEE-1KG</td><td>1</td></tr><tr><td>1050</td><td>A. Novak</td><td>1000</td><td>NOTE-A5</td><td>3</td></tr></tbody></table> },
  { icon: Folder, name: 'SFTP', title: 'Your warehouse’s folder', show: () => <ul className="hp-files"><li><Folder size={22}/>incoming</li><li><FileSheet size={22}/>batch-10.csv</li><li><FileSheet size={22}/>batch-11.csv</li><li className="is-now"><FileSheet size={22}/>batch-12.csv <span>just now</span></li></ul> },
  { icon: Mail, name: 'Email', title: 'To warehouse@example.com', show: () => <div className="hp-mail"><b>New orders, batch 12</b><p>14 orders are ready to ship. The file is attached.</p><span><FileSheet size={22}/>batch-12.csv</span></div> },
  { icon: Warehouse, name: 'Workspace', title: 'Your warehouse’s Omnifill', show: () => <ul className="hp-rows"><li className="is-now"><b>Lena Hoffmann</b><span>Berlin</span><em>To ship</em></li><li><b>Jules Martin</b><span>Paris</span><em>To ship</em></li><li><b>Ana Novak</b><span>Ljubljana</span><em className="is-done">Shipped</em></li></ul> },
];

const HowItWorks = () => {
  const [from, setFrom] = React.useState(0);
  const [to, setTo] = React.useState(0);
  const touched = React.useRef(false), section = React.useRef(null), step = React.useRef(0);
  React.useEffect(() => {
    if (stillPage() || !('IntersectionObserver' in window)) return undefined;
    let timer = 0;
    const seen = new IntersectionObserver(entries => {
      clearInterval(timer);
      if (entries[entries.length - 1].isIntersecting) timer = setInterval(() => {
        if (touched.current) return;
        step.current += 1;
        if (step.current % 2) setTo(n => (n + 1) % TO.length); else setFrom(n => (n + 1) % FROM.length);
      }, 2600);
    }, { threshold: 0.3 });
    seen.observe(section.current);
    return () => { clearInterval(timer); seen.disconnect(); };
  }, []);
  const source = FROM[from], out = TO[to];
  return (
    <section id="how-it-works" className="hp-section" aria-labelledby="how-title" ref={section}>
      <div className="hp-wrap">
        <div className="hp-bar"><h2 id="how-title">Orders in from anywhere. <span>Ready to ship out.</span></h2><p>Pick a shop and a way to send it.</p></div>
        <div className="hp-swap">
          <div className="hp-picks is-from" role="group" aria-label="Where the order comes from">
            {FROM.map((f, i) => <button key={f.logo} type="button" aria-pressed={i === from} onClick={() => { touched.current = true; setFrom(i); }}><img src={`assets/payment_processors/logo/${f.logo}.webp`} alt="" width="34" height="34" loading="lazy"/><span>{f.name}</span></button>)}
          </div>
          <div className="hp-in"><h3>{source.file ? `Your ${source.name} file` : `An order from ${source.name}`}</h3><dl key={from}>{source.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
          <div className="hp-hub" aria-hidden="true"><i/><HubLogo/><i/></div>
          <div className="hp-out"><h3>{out.title}</h3><div className="hp-out-show" key={to}>{out.show()}</div></div>
          <div className="hp-picks is-to" role="group" aria-label="How the warehouse gets it">
            {TO.map((o, i) => { const Icon = o.icon; return <button key={o.name} type="button" aria-pressed={i === to} onClick={() => { touched.current = true; setTo(i); }}><Icon size={26}/><span>{o.name}</span></button>; })}
          </div>
        </div>
      </div>
    </section>
  );
};

/* What the buyer typed, in large type, next to the map it belongs on */
const AddressExamples = () => {
  const [index, setIndex] = React.useState(pickFirstExample);
  const [fixed, setFixed] = React.useState(false);
  const wanted = React.useRef(index), section = React.useRef(null);
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    if (!('IntersectionObserver' in window)) { setNear(true); return undefined; }
    const watcher = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setNear(true); watcher.disconnect(); } }, { rootMargin: '900px 0px' });
    watcher.observe(section.current);
    return () => watcher.disconnect();
  }, []);
  const example = ADDRESS_EXAMPLES[index];
  const value = key => example[key].fixed || example[key].typed;
  const full = example.postalLast ? `${value('street')}, ${value('city')} ${value('postal')}` : `${value('street')}, ${value('postal')} ${value('city')}`;
  React.useEffect(() => {
    try { window.history.replaceState({ ...window.history.state, nxExample: index }, ''); } catch {}
  }, [index]);
  const showNext = () => {
    const next = (wanted.current + 1) % ADDRESS_EXAMPLES.length;
    wanted.current = next;
    const show = () => { if (wanted.current === next) { setFixed(false); setIndex(next); } };
    const img = new Image();
    img.onload = show; img.onerror = show; img.src = exampleMapSrc(ADDRESS_EXAMPLES[next]);
  };
  const part = key => {
    const f = example[key];
    if (!f.fixed) return <span>{f.typed}</span>;
    if (fixed) return <mark>{f.fixed}</mark>;
    if (!f.typed) return <u className="is-missing">{ADDRESS_FIELDS.find(one => one[0] === key)[1]}?</u>;
    const [before, after] = f.typed.split(f.bad);
    return <span>{before}<u>{f.bad}</u>{after}</span>;
  };
  const lines = example.postalLast ? ['city', 'postal'] : ['postal', 'city'];
  return (
    <section className={'hp-address' + (fixed ? ' is-fixed' : '')} aria-labelledby="address-title" ref={section}>
      <div className="hp-wrap">
        <div className="hp-address-text">
          <h2 id="address-title">Every address checked <span>before it ships.</span></h2>
          <div className="hp-typed" aria-live="polite" key={example.id}>
            <small>{fixed ? `Order from ${example.name}` : `${example.name} typed`}</small>
            <p>{part('street')}</p>
            <p>{part(lines[0])} {part(lines[1])}</p>
            <p>{example.country.typed}</p>
          </div>
          {fixed ? <p className="hp-why is-done"><CircleCheck size={24}/>You accepted the suggestion, so the warehouse gets this address.</p>
            : <ul className="hp-why">{ADDRESS_FIELDS.filter(([key]) => example[key].fixed).map(([key]) => <li key={key}><MapPin size={22}/>{example[key].why}</li>)}</ul>}
          <div className="hp-actions">
            <button type="button" className="hp-button is-green" onClick={() => setFixed(!fixed)}>{fixed ? 'Show what was typed' : 'Use the suggestion'}</button>
            <button type="button" className="hp-button is-pale" onClick={showNext}><Refresh size={18}/>Another address</button>
          </div>
        </div>
        <div className="hp-map" role="img" aria-label={fixed ? `Map with a pin on ${full}` : 'Map of the area'}>
          <div className="hp-map-floor"><img src={near ? exampleMapSrc(example) : undefined} alt="" width="640" height="420" loading="lazy" decoding="async" draggable={false}/><i/></div>
          <div className="hp-map-pin" key={example.id + fixed} aria-hidden="true"><b>{full}</b><svg width="64" height="82" viewBox="4 1.6 16 19"><path d="M12 2.5A6.7 6.7 0 0 1 18.7 9.2C18.7 13 15 16.6 12 19.6 9 16.6 5.3 13 5.3 9.2A6.7 6.7 0 0 1 12 2.5Z" fill="#006FDD" stroke="#FFFFFF" strokeWidth=".9" strokeLinejoin="round"/><circle cx="12" cy="9.2" r="2.6" fill="#FFFFFF"/></svg></div>
          <small>&copy; OpenStreetMap contributors</small>
        </div>
      </div>
    </section>
  );
};

// Each request has a symbol, and so does every line of the answer: a country flag or an icon.
const AGENT_CHATS = [
  { icon: Warehouse, ask: 'Orders to Norway and Switzerland go in the non-EU export.', answer: 'I set up a rule for that. Two open orders match it now:',
    rows: [['no', 'Ingrid Berg', 'Oslo, Norway'], ['ch', 'Luca Meier', 'Zürich, Switzerland']], done: 'You approved the new rule' },
  { icon: Mail, ask: 'Turn this email into an order.', file: 'order-from-marta.eml', answer: 'Here is the order from Marta’s email:',
    rows: [[MapPin, 'Ship to', 'Marta Nowak, Długa 12, Kraków'], [Package, 'Items', '2 × Board game'], [Tag, 'Paid', '€58.00']], done: 'You approved the new order' },
  { icon: MapPin, ask: 'Which orders have an address problem?', answer: 'Two orders need a look before they ship:',
    rows: [['nl', 'Sanne de Vries', 'Postal code has no letters'], ['fr', 'Camille Laurent', '69001 is in Lyon, not Paris']], after: 'Want me to use the suggested addresses?' },
  { icon: FileSheet, ask: 'Email the EU batch to my warehouse.', answer: 'The email is ready. Check it before it goes out:',
    rows: [[Warehouse, 'To', 'warehouse@example.com'], [Package, 'Orders', '14'], [FileSheet, 'File', 'eu-batch.csv']], done: 'You approved it, and it was sent' },
];
const AgentBand = () => {
  const [active, setActive] = React.useState(0);
  return (
    <section className="hp-agent" aria-labelledby="agent-title">
      <div className="hp-wrap">
        <div>
          <h2 id="agent-title">Meet the Omnifill <span>Ops Agent.</span></h2>
          <p className="hp-agent-lead">Ask about your orders or tell it what to do, in your own words. It works with your orders, products and warehouses, and nothing is emailed out until you approve it.</p>
          <div className="hp-asks" role="group" aria-label="Example requests">
            {AGENT_CHATS.map(({ icon: Icon, ask }, i) => <button key={ask} type="button" aria-pressed={i === active} onClick={() => setActive(i)}><i><Icon size={24}/></i>{ask}</button>)}
          </div>
          <a className="nx-text-link" href="/docs#ops-agent">See everything it can do <ArrowRight size={15} strokeWidth={2.4}/></a>
        </div>
        <div className="hp-agent-desk">
          <OpsAgentBot className="is-idle"/>
          <div className="nx-agent-chats" aria-live="polite">
            {AGENT_CHATS.map((chat, i) => (
              <div key={chat.ask} className={'nx-agent-chat' + (i === active ? ' is-active' : '')} aria-hidden={i !== active}>
                <div className="nx-agent-ask">{chat.ask}{chat.file && <small><Mail size={16}/>{chat.file}</small>}</div>
                <div className="nx-agent-reply">
                  <OpsAgentBot/>
                  <div>
                    <p>{chat.answer}</p>
                    <dl>{chat.rows.map(([Mark, k, v]) => <div key={k}><dt>{typeof Mark === 'string' ? <img src={`/assets/circle-flags/flags/${Mark}.svg`} alt="" width="24" height="24"/> : <Mark size={24}/>}{k}</dt><dd>{v}</dd></div>)}</dl>
                    {chat.after && <p>{chat.after}</p>}
                    {chat.done && <p className="nx-confirmed"><CircleCheck size={20} strokeWidth={2.4}/>{chat.done}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/* Six things Omnifill does, each one drawn */
const Cube = ({ x = 0, y = 0, k = 1, tape = '#3B9BFF', off = false }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} opacity={off ? 0.42 : 1}>
    <path d="M30 0 60 15 30 30 0 15Z" fill="#DDB585"/><path d="M0 15 30 30V60L0 45Z" fill="#C1935F"/><path d="M60 15 30 30V60L60 45Z" fill="#A87A49"/>
    <path d="M11.4 9.3 41.4 24.3 48.6 20.7 18.6 5.7Z" fill={tape}/><path d="M36 38 46 33V42L36 47Z" fill="#FFFFFF"/>
  </g>
);
const SHOWN = [
  { title: 'Fills in customs invoices', body: 'The commercial invoice for each order, as a finished PDF.', tone: 'sky', art: (
    <><g transform="rotate(-5 130 90)"><path d="M74 12H164L190 38V172H74Z" fill="#FFFFFF"/><path d="M164 12V38H190Z" fill="#BCD9F7"/><path d="M90 40H140" stroke="#06111F" strokeWidth="8"/><g className="hp-write" stroke="#8FB9E6" strokeWidth="6"><path d="M90 68H174"/><path d="M90 86H160"/><path d="M90 104H174"/><path d="M90 122H146"/></g><path d="M146 150H174" stroke="#006FDD" strokeWidth="9"/></g><Cube x={176} y={104} k={1.15}/></>) },
  { title: 'Holds duplicate orders', body: 'The same order twice? The second one waits for you.', tone: 'mint', art: (
    <><Cube x={42} y={62} k={1.5} tape="#73D04B"/><g className="hp-hold"><Cube x={154} y={62} k={1.5} tape="#73D04B" off/><circle cx="199" cy="62" r="25" fill="#F0A330"/><path d="M191 51V73M207 51V73" stroke="#2E1B00" strokeWidth="6"/></g></>) },
  { title: 'Matches products to SKUs', body: 'Three names for one product end up as one SKU.', tone: 'sky', art: (
    <><g fontFamily="Inter, sans-serif" fontWeight="700" fontSize="14" fill="#234714"><g className="hp-names">{[['Fig candle', 28], ['Candle (fig)', 76], ['Soy candle, FIG', 124]].map(([name, y]) => <g key={name}><path d={`M10 ${y}H138V${y + 34}H10Z`} fill="#FFFFFF"/><text x="22" y={y + 22}>{name}</text></g>)}</g></g><path d="M142 45C160 45 158 93 176 93M142 93H176M142 141C160 141 158 93 176 93" fill="none" stroke="#5DB338" strokeWidth="4"/><path d="M178 52H256V134H178Z" fill="#06111F"/><g fill="#FFFFFF">{[190, 196, 205, 210, 219, 228, 233, 241].map((x, i) => <path key={x} d={`M${x} 64h${i % 3 ? 3 : 5}v40h-${i % 3 ? 3 : 5}z`}/>)}</g><text x="217" y="123" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="11.5" fill="#FFFFFF">CANDLE-FIG</text></>) },
  { title: 'Expands bundles', body: 'Set up a bundle once, and every order lists what to pack.', tone: 'mint', art: (
    <><g className="hp-pop"><Cube x={70} y={16} k={0.8} tape="#E4577E"/><Cube x={110} y={0} k={0.8} tape="#73D04B"/><Cube x={150} y={16} k={0.8} tape="#F4F7FB"/></g><path d="M65 100 130 132V180L65 148Z" fill="#C1935F"/><path d="M195 100 130 132V180L195 148Z" fill="#A87A49"/><path d="M65 100 130 68 195 100 130 132Z" fill="#7A5632"/><path d="M65 100 130 132 108 148 40 114Z" fill="#DDB585"/><path d="M195 100 130 132 152 148 220 114Z" fill="#C99C68"/></>) },
  { title: 'Skips refunded orders', body: 'Refunds are checked again right before a batch goes out.', tone: 'sky', art: (
    <><g><Cube x={18} y={76} k={1.1}/><Cube x={184} y={76} k={1.1} tape="#73D04B"/></g><g className="hp-back"><Cube x={97} y={48} k={1.1} tape="#F0A330"/></g><path d="M130 24a25 25 0 1 0 .1 0Z" fill="#F0A330"/><path d="M126 42H135A8.5 8.5 0 0 1 135 59H120" fill="none" stroke="#2E1B00" strokeWidth="5"/><path d="M114 42 127 32V52Z" fill="#2E1B00"/></>) },
  { title: 'Shows your sales', body: 'Revenue, products and countries from every shop together.', tone: 'mint', art: (
    <g className="hp-stack">{[1, 2, 3, 5].map((n, i) => <g key={i}>{Array.from({ length: n }, (_, k) => <Cube key={k} x={18 + i * 58} y={132 - k * 24} k={0.85} tape={i === 3 ? '#73D04B' : '#3B9BFF'}/>)}</g>)}</g>) },
];
const AlsoDoes = () => (
  <section className="hp-section" aria-labelledby="does-title">
    <div className="hp-wrap">
      <h2 id="does-title">But that’s not all! <span>Omnifill also…</span></h2>
      <ul className="hp-does">{SHOWN.map(one => <li key={one.title} className={'is-' + one.tone}><svg viewBox="0 -6 260 192" aria-hidden="true">{one.art}</svg><h3>{one.title}</h3><p>{one.body}</p></li>)}</ul>
    </div>
  </section>
);

const TRUST = [
  [ShieldCheck, 'You set what needs approval', 'From sending ready orders on its own to asking you every time.'],
  [LockSolidIcon, 'Encrypted keys and 2FA', 'Warehouses never see your shop or payment accounts.'],
  [FileSheet, 'Every delivery is logged', 'What was sent, with its orders, time and status.'],
  [Code, 'Open source', 'Read the code on GitHub and the docs for every source.'],
];
const TrustAndFounder = () => (
  <section className="hp-trust" aria-labelledby="trust-title">
    <div className="hp-wrap">
      <div>
        <h2 id="trust-title">Built to trust <span>in production.</span></h2>
        <ul>{TRUST.map(([Icon, title, body]) => <li key={title}><Icon size={30}/><div><h3>{title}</h3><p>{body}</p></div></li>)}</ul>
      </div>
      <figure id="founder">
        <img src="assets/founder-ceoi-next.webp" alt="Jakov Jandrić at a programming competition" width="150" height="150" loading="lazy" decoding="async"/>
        <figcaption><h3>Built by someone who fixed these files by hand.</h3><p>I’m Jakov Jandrić. I shipped my own products through a 3PL, and every batch meant rebuilding a spreadsheet. Omnifill is the tool I wanted.</p><p>Founder, Glare Studios LLC <a href="https://www.linkedin.com/in/jakov-jandri%C4%87-94861527b/" target="_blank" rel="noopener noreferrer">LinkedIn</a></p></figcaption>
      </figure>
    </div>
  </section>
);

/* Fifty parcels, one for every free order of the month */
function drawFifty(b, t) {
  b.s = Math.min(b.w / 7.6, b.h / 6.7); b.ox = b.w / 2; b.oy = b.h / 2 + b.s * 0.78;
  const size = 0.72, from = -1.9;
  b.pallet(-2, -2, 3.9, 3.9);
  const count = Math.min(50, Math.floor(t * 14));
  for (let i = 0; i < 50; i += 1) {
    if (i > count) break;
    const x = i % 5, y = Math.floor(i / 5) % 5, z = Math.floor(i / 25), land = Math.min(1, t * 14 - i);
    if (land > 0) b.parcel(from + x * 0.755, from + y * 0.755, 0.19 + z * 0.585 + (1 - land) * (1 - land) * 1.6, size, TAPES[(x + y * 2 + z) % 4]);
  }
  return t * 14 > 51;
}
const ClosingCta = () => {
  const ref = useDrawing(drawFifty, stillPage() ? 9 : 0);
  return (
    <section className="hp-closing" aria-labelledby="closing-title">
      <div className="hp-wrap">
        <div>
          <h2 id="closing-title">Your first 50 orders every month are free.</h2>
          <div className="hp-actions"><a className="hp-button is-dark" href={SIGN_UP_URL}><ShoppingBag size={20}/>I sell products</a><a className="hp-button is-light" href="/warehouses"><Warehouse size={20}/>I work at a warehouse</a></div>
        </div>
        <div className="hp-fifty" ref={ref} role="img" aria-label="A pallet with fifty parcels"><canvas/></div>
      </div>
    </section>
  );
};

const LandingPage = () => {
  React.useEffect(() => { restOffScreen(); slowCircles(); }, []);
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
                  <span>Send clean, ready-to-ship orders to each warehouse by SFTP, email or file export. Set up your routing once and every batch follows.</span>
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
                  <svg style={{ color: '#FFFFFF' }} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.1 7.2C10 4.8 8.5 3.8 6.8 3.8 4.1 3.8 2.2 6 2.2 8.8 2.2 13.4 7 17.2 11.1 20.6Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd"/><path d="M12.9 7.2C14 4.8 15.5 3.8 17.2 3.8 19.9 3.8 21.8 6 21.8 8.8 21.8 13.4 17 17.2 12.9 20.6Z" fill="currentColor" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" opacity=".45"/></svg>
                </span>
              </p>
              <GdprBadge/>
            </div>
          </div>
        </section>

      </div>
      <div className="hp-page">
        <TwoDoors/>
        <HowItWorks/>
        <AddressExamples/>
        <AgentBand/>
        <AlsoDoes/>
        <TrustAndFounder/>
        <ClosingCta/>
      </div>
    </div>
  );
};

// Animations rest while their section is off screen. The browser would otherwise redraw for them on every frame.
function restOffScreen() {
  if (!('IntersectionObserver' in window)) return;
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('nx-resting', !entry.isIntersecting)), { rootMargin: '120px 0px' });
  document.querySelectorAll('.hp-page > *, .hp-does > *, .nx-orb').forEach(one => watcher.observe(one));
}
// The background circles drift about one pixel a second, so ten small moves a second look the same as sixty.
function slowCircles() {
  if (!document.getAnimations || stillPage()) return;
  const circles = document.getAnimations().filter(one => /^nx(Orb|Drift[AB])$/.test(one.animationName));
  circles.forEach(one => one.pause());
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), passed = now - last;
    last = now;
    if (document.hidden) return;
    circles.forEach(one => { if (one.playState === 'paused' && !one.effect.target.classList.contains('nx-resting')) one.currentTime += passed; });
  }, 100);
}

ReactDOM.createRoot(document.getElementById('root')).render(<LandingPage/>);
