// Living prints: scenes drawn in code so their parts can actually move.
// 1) The assembly line: printed ants walk a four-frame cycle and carry printed loads on a running belt with turning gears.
// It runs only on screen and stop for reduced motion (one still frame is drawn instead).
const NS = 'http://www.w3.org/2000/svg';
const INK = '#13110e';
const PAPER = '#dfdcd5';
const RED = '#c8271b';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
};

// Run a draw(t) loop only while the target is visible.
function loop(target, draw) {
  draw(0);
  if (still) return;
  let raf = 0, on = false, t0 = performance.now();
  const tick = (now) => { draw((now - t0) / 1000); raf = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(tick); }
    if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
  }).observe(target);
}

/* ── 1. Assembly line ───────────────────────────── */
function gearPath(r, teeth) {
  let d = '';
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r * 0.78 : r;
    const a1 = a - Math.PI / (teeth * 2) * 0.55, a2 = a + Math.PI / (teeth * 2) * 0.55;
    d += `${i ? 'L' : 'M'}${(Math.cos(a1) * rr).toFixed(1)} ${(Math.sin(a1) * rr).toFixed(1)}L${(Math.cos(a2) * rr).toFixed(1)} ${(Math.sin(a2) * rr).toFixed(1)}`;
  }
  return d + 'Z';
}

// The ants are printed frames (a four-step walk cycle cut from one carved sheet); the items they carry are separate prints.
const FRAMES = [0, 1, 2, 3].map((i) => `assets/l/karinca-${i}.webp`);
const ANT_W = 218 * 0.86, ANT_H = 235 * 0.86;   // frame size in scene units
const HANDS_X = 118 * 0.86;                      // centre between the raised hands
const ITEMS = [['deste', 108], ['kagit', 149], ['kutu', 107], ['disli', 116], ['kagit', 149], ['rulo', 78], ['kutu', 107], ['zarf', 84]];
// Decode every frame and load before the scene starts, so the first swaps never flicker.
const ready = (srcs) => Promise.all(srcs.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); }));

function assemblyLine(host) {
  const W = 1600, H = 440, BELT = 350;
  const box = { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true', class: 'hat-svg' };
  // The still belt body lives in its own SVG with the carved-edge filter, so it is never repainted;
  // everything that moves sits in a second, unfiltered SVG on top.
  const base = el('svg', box);
  const svg = el('svg', box);
  host.append(base, svg);
  const carved = el('g', { filter: 'url(#ince)' }, base);
  el('rect', { x: 0, y: BELT + 10, width: W, height: H - BELT, fill: INK }, carved);
  el('rect', { x: 0, y: BELT, width: W, height: 12, fill: INK }, carved);
  const belt = el('g', {}, svg);
  const dashes = el('g', {}, belt);
  for (let x = -80; x < W + 80; x += 40) el('path', { d: `M${x} ${BELT + 30}h22`, stroke: PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' }, dashes);
  const lip = el('g', {}, belt);
  for (let x = -48; x < W + 48; x += 24) el('rect', { x, y: BELT + 3, width: 12, height: 5, rx: 2, fill: PAPER }, lip);
  const gears = [];
  for (let x = 100; x < W; x += 200) {
    const g = el('g', {}, belt);
    el('path', { d: gearPath(24, 9), fill: PAPER }, g);
    el('circle', { r: 8, fill: INK }, g);
    gears.push([x, g]);
  }
  const SPAN = W + ANT_W * 2 + 100;   // wrap fully off both edges, even when slice shows the whole width
  const ants = ITEMS.map(([name, h], i) => {
    const g = el('g', {}, svg);
    const item = el('image', { href: `assets/l/esya-${name}.webp`, width: 96, height: h * 0.8, x: -48, y: -h * 0.8 + 6 }, el('g', {}, g));
    const body = el('image', { href: FRAMES[0], width: ANT_W, height: ANT_H, x: -HANDS_X, y: 0 }, g);
    return { g, body, item, itemG: item.parentNode, h: h * 0.8, x0: (i * SPAN) / ITEMS.length, ph: i * 1.3, spin: name === 'disli', frame: 0 };
  });

  loop(host, (t) => {
    dashes.setAttribute('transform', `translate(${(t * 60) % 40} 0)`);
    lip.setAttribute('transform', `translate(${(t * 60) % 24} 0)`);
    for (const [x, g] of gears) g.setAttribute('transform', `translate(${x} ${BELT + 62}) rotate(${(t * 140) % 360})`);
    for (const a of ants) {
      const x = ((a.x0 + t * 70) % SPAN) - ANT_W - 50;
      const p = t * 7.5 + a.ph;                  // walk phase: one frame per quarter turn
      const frame = Math.floor(p / (Math.PI / 2)) % 4;
      const bob = frame % 2 ? -5 : 0;
      if (frame !== a.frame) { a.frame = frame; a.body.setAttribute('href', FRAMES[frame]); }
      a.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(BELT + 4 - ANT_H + bob).toFixed(1)})`);
      // The load wobbles on the raised hands; the cog keeps turning.
      const rot = Math.sin(p * 0.5) * 5 + (a.spin ? (t * 80) % 360 : 0);
      a.itemG.setAttribute('transform', `translate(0 ${(Math.sin(p) * 2).toFixed(1)}) rotate(${rot.toFixed(1)} 0 ${(-a.h / 2 + 6).toFixed(1)})`);
    }
  });
  host.classList.add('canli');
}

const line = document.getElementById('hat');
if (line) ready([...FRAMES, ...ITEMS.map(([n]) => `assets/l/esya-${n}.webp`)]).then(() => assemblyLine(line));
