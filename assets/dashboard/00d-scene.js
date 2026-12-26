// Drawings and small movements shared by the seller and warehouse dashboards.
// They play when a page opens or something happens, then stand still. With reduced motion they never move.

// ── Isometric drawing: x runs down to the right, y down to the left, z up ──
const SCENE = {
  kraft:['#DDB585', '#C1935F', '#A87A49'], flagged:['#FFD27A', '#F2AE3A', '#D98F1D'],
  belt:['#3E648E', '#2B4F78', '#1F4064'], gate:['#4AA3FF', '#0F72DA', '#0A5AB0'], sign:['#FFFFFF', '#DCE7F3', '#F7FAFD'],
  wall:['#FFFFFF', '#FFFFFF', '#D0E0C4'], green:['#8BE066', '#5DB338', '#4A9A2A'],
  hall:['#E9F3FF', '#0F72DA', '#0A5AB0'], roof:['#FFFFFF', '#DCE7F3', '#B9CADC'],
  tapes:['#3B9BFF', '#73D04B', '#E4577E', '#F4F7FB'],
};
const sceneEase = part => { const k = Math.max(0, Math.min(1, part)); return k * k * (3 - 2 * k); };
const sceneMix = (a, b, part) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - part) + parseInt(b.slice(i, i + 2), 16) * part).toString(16).padStart(2, '0')).join('')}`;

const sceneBoard = canvas => {
  const ctx = canvas.getContext('2d');
  const board = { ctx, width:0, height:0, scale:20, left:0, top:0, ratio:1 };
  board.fit = () => {
    const box = canvas.getBoundingClientRect();
    board.ratio = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    board.width = box.width;
    board.height = box.height;
    canvas.width = Math.round(box.width * board.ratio);
    canvas.height = Math.round(box.height * board.ratio);
  };
  board.clear = () => { ctx.setTransform(board.ratio, 0, 0, board.ratio, 0, 0); ctx.clearRect(0, 0, board.width, board.height); };
  board.at = ([x, y, z = 0]) => [board.left + (x - y) * .866 * board.scale, board.top + ((x + y) * .5 - z) * board.scale];
  board.face = (color, points) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach((point, index) => { const [left, top] = board.at(point); if (index) ctx.lineTo(left, top); else ctx.moveTo(left, top); });
    ctx.closePath();
    ctx.fill();
  };
  board.box = (x, y, z, w, d, h, [top, left, right]) => {
    board.face(left, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]);
    board.face(right, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]]);
    board.face(top, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]);
  };
  board.parcel = (x, y, z, size, tape, colors = SCENE.kraft) => {
    const h = size * .8;
    const [a, b] = [x + size * .38, x + size * .62];
    board.box(x, y, z, size, size, h, colors);
    board.face(tape, [[a, y, z + h], [b, y, z + h], [b, y + size, z + h], [a, y + size, z + h]]);
    board.face(tape, [[a, y + size, z + h * .6], [b, y + size, z + h * .6], [b, y + size, z + h], [a, y + size, z + h]]);
  };
  board.pallet = (x, y, w, d) => {
    [0, .42, .84].forEach(part => board.box(x, y + d * part, 0, w, d * .16, .12, ['#8A6440', '#6E4E31', '#5B4027']));
    board.box(x, y, .12, w, d, .07, ['#B58A5C', '#8A6440', '#76552F']);
  };
  // The truck faces down to the right. stripe is the colour of this side of Omnifill.
  board.truck = (x, y, stripe) => {
    const wheel = (at, size) => {
      const [left, top] = board.at([at, y + 1.5, .3]);
      ctx.fillStyle = '#06111F';
      ctx.beginPath(); ctx.ellipse(left, top, size * board.scale * .8, size * board.scale, -.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#A9B6C6';
      ctx.beginPath(); ctx.ellipse(left, top, size * board.scale * .34, size * board.scale * .44, -.5, 0, 7); ctx.fill();
    };
    board.box(x, y, .3, 4.3, 1.5, .16, ['#24456A', '#1B3656', '#132A45']);
    board.box(x, y, .46, 3.1, 1.5, 1.75, SCENE.roof);
    board.face(stripe, [[x, y + 1.5, .8], [x + 3.1, y + 1.5, .8], [x + 3.1, y + 1.5, 1.15], [x, y + 1.5, 1.15]]);
    board.box(x + 3.2, y + .05, .46, 1.05, 1.4, 1.25, SCENE.gate);
    board.face('#CFE6FF', [[x + 4.25, y + .2, 1.05], [x + 4.25, y + 1.3, 1.05], [x + 4.25, y + 1.3, 1.58], [x + 4.25, y + .2, 1.58]]);
    board.face('#CFE6FF', [[x + 3.55, y + 1.45, 1.05], [x + 4.15, y + 1.45, 1.05], [x + 4.15, y + 1.45, 1.58], [x + 3.55, y + 1.45, 1.58]]);
    board.face('#FFE08A', [[x + 4.25, y + .95, .6], [x + 4.25, y + 1.3, .6], [x + 4.25, y + 1.3, .78], [x + 4.25, y + .95, .78]]);
    wheel(x + .75, .32); wheel(x + 1.55, .32); wheel(x + 3.75, .32);
  };
  return board;
};

// The middle of a belt as short steps with round corners. Legs run along x, then back along y, in turn.
const sceneBelt = (legs, turn = .85) => {
  const corners = [[0, 0]];
  legs.forEach((leg, index) => { const [x, y] = corners[index]; corners.push(index % 2 ? [x, y - leg] : [x + leg, y]); });
  const steps = [];
  const add = (x, y, angle) => { const last = steps.at(-1); steps.push({ x, y, angle, far:last ? last.far + Math.hypot(x - last.x, y - last.y) : 0 }); };
  add(0, 0, 0);
  for (let i = 1; i < legs.length; i += 1) {
    const [x, y] = corners[i];
    for (let n = 0; n <= 12; n += 1) {
      const angle = (n / 12) * Math.PI / 2;
      if (i % 2) add(x - turn + Math.sin(angle) * turn, y - turn + Math.cos(angle) * turn, -angle);
      else add(x + turn - Math.cos(angle) * turn, y + turn - Math.sin(angle) * turn, angle - Math.PI / 2);
    }
  }
  add(...corners[legs.length], legs.length % 2 ? 0 : -Math.PI / 2);
  const at = far => {
    let n = 1;
    while (n < steps.length - 1 && steps[n].far < far) n += 1;
    const [a, b] = [steps[n - 1], steps[n]];
    const part = (far - a.far) / (b.far - a.far);
    return { x:a.x + (b.x - a.x) * part, y:a.y + (b.y - a.y) * part, angle:a.angle + (b.angle - a.angle) * part };
  };
  return { steps, at, end:corners[legs.length], long:steps.at(-1).far };
};
const sceneBeltEdge = (spot, side, z = .3) => [spot.x - Math.sin(spot.angle) * side, spot.y + Math.cos(spot.angle) * side, z];

const drawBelt = (board, belt) => {
  const run = [{ x:-.5, y:0, angle:0 }, ...belt.steps];
  for (let i = 1; i < run.length; i += 1) {
    const [a, b] = [run[i - 1], run[i]];
    board.face(sceneMix(SCENE.belt[1], SCENE.belt[2], sceneEase(-Math.sin((a.angle + b.angle) / 2))), [sceneBeltEdge(a, .44, .06), sceneBeltEdge(b, .44, .06), sceneBeltEdge(b, .44), sceneBeltEdge(a, .44)]);
  }
  board.face(SCENE.belt[0], [...run.map(spot => sceneBeltEdge(spot, .44)), ...run.map(spot => sceneBeltEdge(spot, -.44)).reverse()]);
};
const drawBeltLines = (board, belt, moved) => {
  const { ctx } = board;
  ctx.strokeStyle = 'rgba(200, 226, 252, .45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let far = moved % .5; far < belt.long; far += .5) {
    const spot = belt.at(far);
    ctx.moveTo(...board.at(sceneBeltEdge(spot, -.36)));
    ctx.lineTo(...board.at(sceneBeltEdge(spot, .36)));
  }
  ctx.stroke();
};
// A parcel that turns with the belt. The tape goes on where taped starts.
const drawRidingParcel = (board, spot, size, tape) => {
  const [h, r, z] = [size * .8, size / 2, .3];
  const [cos, sin] = [Math.cos(spot.angle), Math.sin(spot.angle)];
  const at = (u, v, up) => [spot.x + u * cos - v * sin, spot.y + u * sin + v * cos, z + up];
  const shade = (nu, nv) => {
    const [nx, ny] = [nu * cos - nv * sin, nu * sin + nv * cos];
    return nx + ny > .02 ? sceneMix(SCENE.kraft[1], SCENE.kraft[2], sceneEase(nx - ny + .5)) : null;
  };
  [1, -1].forEach(side => {
    const [long, end] = [shade(0, side), shade(side, 0)];
    if (long) board.face(long, [at(-r, side * r, 0), at(r, side * r, 0), at(r, side * r, h), at(-r, side * r, h)]);
    if (end) board.face(end, [at(side * r, -r, 0), at(side * r, r, 0), at(side * r, r, h), at(side * r, -r, h)]);
  });
  board.face(SCENE.kraft[0], [at(-r, -r, h), at(r, -r, h), at(r, r, h), at(-r, r, h)]);
  if (tape) board.face(tape, [at(-r, -size * .12, h), at(r, -size * .12, h), at(r, size * .12, h), at(-r, size * .12, h)]);
};

// Parcels stacked on pallets, one after another. age is how long ago the picture opened.
const drawStack = (board, x, y, count, age, { colors, tape, size = .62, wide = 2, deep = 2 } = {}) => {
  const step = size + .06;
  for (let i = 0; i < count; i += 1) {
    const part = sceneEase((age - .25 - i * .07) / .32);
    if (part <= 0) break;
    const [column, row, level] = [i % wide, Math.floor(i / wide) % deep, Math.floor(i / (wide * deep))];
    board.ctx.globalAlpha = part;
    board.parcel(x + .06 + column * step, y + .06 + row * step, .19 + level * size * .8 + (1 - part) * .7, size, tape || SCENE.tapes[i % 2], colors);
    board.ctx.globalAlpha = 1;
  }
};
// Up to 12 orders are one parcel each. More than that fills the pallet, slowly.
const sceneParcels = (count, most) => (count <= 12 ? Math.min(count, most) : Math.min(most, 12 + Math.floor(Math.log2(count / 12) * 2)));

const drawHall = (board, x, y) => {
  board.box(x, y, 0, 4.6, 3.5, 2.5, SCENE.hall);
  board.box(x - .15, y - .15, 2.5, 4.9, 3.8, .22, SCENE.roof);
};
const drawDoor = (board, x, y) => {
  board.face('#0B2542', [[x, y, .1], [x + 1.5, y, .1], [x + 1.5, y, 1.4], [x, y, 1.4]]);
  [1.45, 1.61, 1.77].forEach(z => board.face('#FFFFFF', [[x, y, z], [x + 1.5, y, z], [x + 1.5, y, z + .09], [x, y, z + .09]]));
};

let sceneLogo = null;
const loadSceneLogo = () => {
  if (!sceneLogo) { sceneLogo = new Image(); sceneLogo.src = '/assets/logo-loader.webp'; }
  return sceneLogo;
};

// Sellers: from the shop through Omnifill to the warehouse. The pallet holds the orders ready to send,
// the yellow parcels wait for a fix.
const SELLER_BELT = sceneBelt([1.9, 2, 4, 3.9]);
const sellerScene = {
  place:board => {
    board.scale = Math.min(18.8, board.width / 23.6, board.height / 8.7);
    board.left = board.width / 2 - 5.1 * board.scale - board.scale * .5;
    board.top = board.height - 2.95 * board.scale;
    return { gateX:3.9, gateY:-2 };
  },
  still:(board, { gateX, gateY }) => {
    drawBelt(board, SELLER_BELT);
    board.box(gateX - .3, gateY - 1.55, 0, .6, .35, 1.95, SCENE.gate);
    board.box(-3.6, -1.7, 0, 3.1, 3.4, 2.3, SCENE.wall);
    board.box(-3.75, -1.85, 2.3, 3.4, 3.7, .22, SCENE.green);
    board.face('#24456A', [[-.5, -.75, .2], [-.5, .75, .2], [-.5, .75, 1.35], [-.5, -.75, 1.35]]);
    board.face('#BFE0FF', [[-3.1, 1.7, .7], [-1.2, 1.7, .7], [-1.2, 1.7, 1.75], [-3.1, 1.7, 1.75]]);
    for (let i = 0; i < 6; i += 1) board.face(i % 2 ? '#FFFFFF' : '#5DB338', [[-.5, -1.5 + i * .5, 2.05], [-.5, -1 + i * .5, 2.05], [.35, -1 + i * .5, 1.5], [.35, -1.5 + i * .5, 1.5]]);
    const [endX, endY] = SELLER_BELT.end;
    drawHall(board, endX - 1.7, endY - 3.9);
    drawDoor(board, endX - .75, endY - .4);
  },
  moving:(board, { gateX, gateY }, { moved, age, ready, review }) => {
    drawBeltLines(board, SELLER_BELT, moved);
    const things = [];
    const gateFar = SELLER_BELT.steps.find(step => step.angle === 0 && step.x > 2).far + gateX - SELLER_BELT.steps.find(step => step.angle === 0 && step.x > 2).x;
    let busy = false;
    for (let far = moved % 2.7, k = 0; far < SELLER_BELT.long; far += 2.7, k += 1) {
      const spot = SELLER_BELT.at(far);
      const id = Math.floor(moved / 2.7) - k;
      const past = far - gateFar;
      if (Math.abs(past) < .8) busy = true;
      things.push([spot.x + spot.y, () => {
        board.ctx.globalAlpha = Math.max(0, Math.min(1, far / .4, (SELLER_BELT.long - far) / .4));
        drawRidingParcel(board, spot, .7, past > 0 ? SCENE.tapes[((id % 4) + 4) % 4] : null);
        board.ctx.globalAlpha = 1;
      }]);
    }
    things.push([gateX + gateY + 1, () => {
      const { ctx, scale } = board;
      board.box(gateX - .3, gateY + 1.2, 0, .6, .35, 1.95, SCENE.gate);
      board.box(gateX - .45, gateY - 1.75, 1.95, .9, 3.5, 1.02, SCENE.sign);
      board.box(gateX - .2, gateY - .2, 2.97, .4, .4, .22, busy ? ['#A6EE84', '#73D04B', '#5DB338'] : ['#C8D6E5', '#A9BCD0', '#8FA5BC']);
      const [left, top] = board.at([gateX + .45, gateY + 1.75, 2.97]);
      const logo = loadSceneLogo();
      ctx.save();
      ctx.translate(left, top);
      ctx.transform(.866, -.5, 0, 1, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      ctx.font = `900 ${scale * .54}px Inter, sans-serif`;
      ctx.textBaseline = 'middle';
      const tall = scale * .86;
      const omni = ctx.measureText('Omni').width;
      const start = (scale * 3.5 - tall - scale * .06 - omni - ctx.measureText('fill').width) / 2;
      if (logo.naturalWidth) ctx.drawImage(logo, start, scale * .08, tall, tall);
      ctx.fillStyle = '#4FA82C';
      ctx.fillText('Omni', start + tall + scale * .06, scale * .54);
      ctx.fillStyle = '#006FDD';
      ctx.fillText('fill', start + tall + scale * .06 + omni, scale * .54);
      ctx.restore();
    }]);
    const [endX, endY] = SELLER_BELT.end;
    things.push([endX + endY + 1.6, () => {
      board.pallet(endX + 1.15, endY + .1, 1.44, 1.44);
      drawStack(board, endX + 1.15, endY + .1, sceneParcels(ready, 16), age);
    }]);
    if (review > 0) things.push([2.8 + 1.4, () => {
      board.pallet(2.45, .35, 1.44, 1.44);
      drawStack(board, 2.45, .35, sceneParcels(review, 8), age, { colors:SCENE.flagged, tape:'#B45309' });
    }]);
    things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  },
};

// Warehouses: orders come in on the belt, stand on pallets until they ship, and the truck waits outside.
const WAREHOUSE_BELT = sceneBelt([2.2, 2.4, 2.4, 2.2]);
const warehouseScene = {
  place:board => {
    board.scale = Math.min(18.8, board.width / 23.6, board.height / 8.7);
    board.left = board.width / 2 - 8.6 * board.scale;
    board.top = board.height - 2.95 * board.scale;
    return {};
  },
  still:board => {
    drawBelt(board, WAREHOUSE_BELT);
    const [endX, endY] = WAREHOUSE_BELT.end;
    drawHall(board, endX - 1.7, endY - 3.9);
    drawDoor(board, endX - .75, endY - .4);
  },
  moving:(board, place, { moved, age, toShip, problems, incoming }) => {
    drawBeltLines(board, WAREHOUSE_BELT, moved);
    const [endX, endY] = WAREHOUSE_BELT.end;
    const things = [];
    if (incoming > 0 || toShip > 0) for (let far = moved % 2.3, k = 0; far < WAREHOUSE_BELT.long; far += 2.3, k += 1) {
      const spot = WAREHOUSE_BELT.at(far);
      const id = Math.floor(moved / 2.3) - k;
      things.push([spot.x + spot.y, () => {
        board.ctx.globalAlpha = Math.max(0, Math.min(1, far / .4, (WAREHOUSE_BELT.long - far) / .4));
        drawRidingParcel(board, spot, .7, SCENE.tapes[((id % 4) + 4) % 4]);
        board.ctx.globalAlpha = 1;
      }]);
    }
    const parcels = sceneParcels(toShip, 24);
    const first = Math.min(12, Math.ceil(parcels / 2));
    [[endX + 1.15, endY + .1, first], [endX + 3.05, endY - 1.8, parcels - first]].forEach(([x, y, count]) => things.push([x + y + 1.4, () => {
      board.pallet(x, y, 1.44, 1.44);
      drawStack(board, x, y, count, age);
    }]));
    if (problems > 0) things.push([endX + endY + 2.8, () => {
      board.pallet(endX - 1, endY + 2.1, 1.44, 1.44);
      drawStack(board, endX - 1, endY + 2.1, sceneParcels(problems, 8), age, { colors:SCENE.flagged, tape:'#B45309' });
    }]);
    const arrive = 1 - sceneEase((age - .1) / 1.4);
    things.push([endX + endY + 1.9 + arrive * 5, () => board.truck(endX + 3.75 + arrive * 7, endY - 3.75, '#3B9BFF')]);
    things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  },
};

// Plays for a few seconds, slows down and stops. It plays again when pulse changes or the pointer comes over.
const scenesShown = new Set();
const OfScene = ({ side, pulse, ...numbers }) => {
  const ref = useRef(null);
  const latest = useRef(numbers);
  const player = useRef(null);
  latest.current = numbers;
  useEffect(() => {
    const scene = side === 'warehouse' ? warehouseScene : sellerScene;
    const [back, front] = [...ref.current.children].map(sceneBoard);
    const still = ofStill();
    // Coming back to the page shows the finished picture and only a short move.
    const again = scenesShown.has(side);
    scenesShown.add(side);
    const me = { moved:12.6, age:still || again ? 99 : 0, left:still ? 0 : again ? 2.5 : 8, before:0, frame:0, seen:false };
    const paint = () => { front.clear(); scene.moving(front, scene.place(front), { ...latest.current, moved:me.moved, age:me.age }); };
    const fit = () => { back.fit(); back.clear(); scene.still(back, scene.place(back)); front.fit(); paint(); };
    const loop = now => {
      const passed = Math.min(.05, (now - (me.before || now)) / 1000);
      me.before = now;
      me.left = Math.max(0, me.left - passed);
      me.age += passed;
      me.moved += passed * 1.3 * sceneEase(me.left / 1.4);
      paint();
      me.frame = me.seen && me.left > 0 ? requestAnimationFrame(loop) : 0;
    };
    const start = () => { if (me.seen && me.left > 0 && !me.frame) { me.before = 0; me.frame = requestAnimationFrame(loop); } };
    me.paint = paint;
    me.play = seconds => { if (still) return; me.left = Math.max(me.left, seconds); start(); };
    player.current = me;
    fit();
    const size = new ResizeObserver(fit);
    size.observe(ref.current);
    const seen = new IntersectionObserver(entries => { me.seen = entries.at(-1).isIntersecting; start(); });
    seen.observe(ref.current);
    document.fonts?.ready.then(() => { if (player.current === me) paint(); });
    const logo = loadSceneLogo();
    if (!logo.complete) logo.addEventListener('load', () => { if (player.current === me) paint(); }, { once:true });
    return () => { player.current = null; me.seen = false; cancelAnimationFrame(me.frame); size.disconnect(); seen.disconnect(); };
  }, [side]);
  const drawn = JSON.stringify(numbers);
  useEffect(() => { player.current?.paint(); }, [drawn]);
  const first = useRef(true);
  useEffect(() => { if (first.current) first.current = false; else player.current?.play(5); }, [pulse]);
  return <div ref={ref} className="of-scene" aria-hidden="true" onPointerEnter={() => player.current?.play(4)}><canvas/><canvas/></div>;
};

// A parcel goes on the truck and the truck leaves. Shown once, after the words that say what was sent.
const OfSentTruck = ({ side = 'seller' }) => {
  const ref = useRef(null);
  const [gone, setGone] = useState(ofStill());
  useEffect(() => {
    if (gone) return undefined;
    const board = sceneBoard(ref.current);
    board.fit();
    board.scale = 8.5;
    let frame = 0;
    let age = 0;
    let before = 0;
    const loop = now => {
      age += Math.min(.05, (now - (before || now)) / 1000);
      before = now;
      const load = sceneEase(age / .55);
      const drive = Math.max(0, age - .75) ** 2 * 9;
      board.left = 30;
      board.top = 19;
      board.clear();
      // The road runs straight across, so the truck leaves to the right instead of down.
      board.ctx.save();
      board.ctx.translate(drive * 6, 0);
      board.ctx.globalAlpha = Math.max(0, 1 - Math.max(0, age - 1.35) / .35);
      if (load < 1) board.parcel(-2.1 + load * 1.9, .35 - load * .1, .2 + Math.sin(load * Math.PI) * .9 + load * .5, .8, '#3B9BFF');
      board.truck(0, 0, side === 'warehouse' ? '#3B9BFF' : '#73D04B');
      board.ctx.restore();
      if (age < 1.75) frame = requestAnimationFrame(loop); else setGone(true);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return gone ? null : <canvas ref={ref} className="of-sent-truck" aria-hidden="true"/>;
};
