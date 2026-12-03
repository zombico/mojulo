import { safeJson } from '../emit-util.js';

// In-page script: a stage's SCREENS streaming (compose-dress.js `screen` parts: a test console's three). Each screen is a
// canvas laid on its glass, a hair proud of it, and redrawn on the page's clock a few times a second:
//   · 'text'     a log scrolling up, a line a tick: a stamp, a channel, a reading, a word (OK, a warning now and then
//                in amber), the cursor blinking on the last line
//   · 'numbers'  a table of figures under its header, a few of them ticking over each tick, the changed ones bright
//   · 'diagram'  a schematic on a faint grid (a walker's frame and legs), its joints blinking, a sweep crossing it and a
//                gauge filling under it
// What a screen shows is drawn from its own seeded dice and the moment alone, so a capture's pinned clock
// (window.__mojClock) draws the same frame every time. The screen is never stood on (no ray takes it).
// Absent `screens` ⇒ NOT emitted.
// `cfg`: { screens: [{ at: [x, y, z], n: [x, y, z], r: [x, y, z], w, h, show, seed }] } — at most 24.
export const SCREENS_MAX = 24;

export function screensScript(cfg) {
  return `
// --- screens: a stage's consoles streaming their text, figures and schematics ---
(function () {
  const SC = ${safeJson(cfg)}.screens.slice(0, ${SCREENS_MAX});
  const mul = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const INK = { text: '#7fe3ff', numbers: '#8cf0a0', diagram: '#8fd3ff' }, WARN = '#ffb347', BG = '#03111a';
  const WORDS = ['GAIT', 'LOAD', 'JNT', 'TEMP', 'SERVO', 'HYD', 'CAL', 'SYNC', 'ACT', 'LEG-A', 'LEG-B', 'LEG-C', 'LEG-D', 'FIRE-CTL', 'AZ', 'EL', 'RNG', 'BUS', 'PWR', 'IMU'];
  const S = SC.map((s) => {
    const cw = 256, ch = Math.max(96, Math.min(256, Math.round(256 * s.h / s.w))), cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const tx = new THREE.CanvasTexture(cv);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }));
    const R = new THREE.Vector3(...s.r), U = new THREE.Vector3(0, 0, 1), N = new THREE.Vector3(...s.n);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, N));
    m.position.set(...s.at); m.raycast = function () {}; m.renderOrder = 2;
    scene.add(m);
    return { s, cv, g: cv.getContext('2d'), tx, lines: [], cells: null, hot: [], k: -1 };
  });
  const fmt = (v, d) => (v < 0 ? '-' : ' ') + Math.abs(v).toFixed(d).padStart(6, '0');
  function text(o, t, k, d) {
    const { g, cv } = o, rows = Math.floor((cv.height - 10) / 13);
    while (o.lines.length <= rows) {
      const n = o.lines.length + k, q = mul(o.s.seed * 31 + n), w = WORDS[Math.floor(q() * WORDS.length)], warn = q() < 0.08;
      o.lines.push({ s: 'T+' + String(1000 + n * 7).padStart(5, '0') + ' ' + w.padEnd(8, ' ') + (q() * 99).toFixed(1).padStart(5, ' ') + (warn ? ' WARN' : ' OK'), warn });
    }
    o.lines.shift();
    g.fillStyle = BG; g.fillRect(0, 0, cv.width, cv.height);
    g.font = 'bold 11px monospace'; g.textBaseline = 'top';
    o.lines.forEach((l, i) => { g.fillStyle = l.warn ? WARN : INK.text; g.globalAlpha = 0.45 + 0.55 * (i / o.lines.length); g.fillText(l.s, 6, 5 + i * 13); });
    g.globalAlpha = 1;
    if (Math.floor(t * 2) % 2) { g.fillStyle = INK.text; g.fillRect(6, 5 + (o.lines.length - 1) * 13 + 11, 7, 2); }
  }
  function numbers(o, t, k) {
    const { g, cv } = o, cols = 3, rows = Math.floor((cv.height - 26) / 14), q = mul(o.s.seed * 17 + k);
    if (!o.cells) { const q0 = mul(o.s.seed); o.cells = Array.from({ length: cols * rows }, () => (q0() - 0.3) * 900); }
    o.hot = [];
    for (let j = 0; j < 4; j++) { const i = Math.floor(q() * o.cells.length); o.cells[i] += (q() - 0.5) * 40; o.hot.push(i); }
    g.fillStyle = BG; g.fillRect(0, 0, cv.width, cv.height);
    g.font = 'bold 11px monospace'; g.textBaseline = 'top';
    g.fillStyle = INK.numbers; g.globalAlpha = 0.6; ['CH-1', 'CH-2', 'CH-3'].forEach((h, c) => g.fillText(h, 10 + c * 82, 5));
    g.fillRect(6, 19, cv.width - 12, 1); g.globalAlpha = 1;
    o.cells.forEach((v, i) => { const c = i % cols, r = Math.floor(i / cols); g.fillStyle = o.hot.includes(i) ? '#e8fff0' : INK.numbers; g.globalAlpha = o.hot.includes(i) ? 1 : 0.75; g.fillText(fmt(v, 2), 6 + c * 82, 24 + r * 14); });
    g.globalAlpha = 1;
  }
  // a walker's frame from the side, in a unit box: its hull, its legs knee-jointed, its feet
  const FRAME = [[[0.25, 0.3], [0.75, 0.3], [0.8, 0.38], [0.75, 0.46], [0.25, 0.46], [0.25, 0.3]], [[0.35, 0.46], [0.33, 0.62], [0.27, 0.62], [0.27, 0.8]], [[0.45, 0.46], [0.47, 0.62], [0.41, 0.62], [0.41, 0.8]], [[0.58, 0.46], [0.56, 0.62], [0.62, 0.62], [0.62, 0.8]], [[0.68, 0.46], [0.7, 0.62], [0.76, 0.62], [0.76, 0.8]], [[0.75, 0.36], [0.95, 0.34]]];
  const JOINTS = [[0.35, 0.46], [0.33, 0.62], [0.45, 0.46], [0.47, 0.62], [0.58, 0.46], [0.56, 0.62], [0.68, 0.46], [0.7, 0.62]];
  function diagram(o, t) {
    const { g, cv } = o, W = cv.width, H = cv.height;
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    g.strokeStyle = INK.diagram; g.globalAlpha = 0.12; g.lineWidth = 1;
    for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
    for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 2;
    for (const pl of FRAME) { g.beginPath(); pl.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H))); g.stroke(); }
    JOINTS.forEach(([x, y], i) => { g.fillStyle = Math.floor(t * 3 + i) % 4 ? INK.diagram : WARN; g.beginPath(); g.arc(x * W, y * H, 3, 0, 7); g.fill(); });
    const sx = ((t * 0.35 + (o.s.seed % 7) / 7) % 1) * W;
    g.fillStyle = INK.diagram; g.globalAlpha = 0.18; g.fillRect(sx - 14, 0, 14, H); g.globalAlpha = 0.8; g.fillRect(sx, 0, 1.5, H); g.globalAlpha = 1;
    const fill = (Math.sin(t * 0.9 + o.s.seed) + 1) / 2;
    g.strokeStyle = INK.diagram; g.strokeRect(10.5, H - 16.5, W - 21, 8); g.fillStyle = fill > 0.85 ? WARN : INK.diagram; g.fillRect(12, H - 15, (W - 24) * fill, 5);
  }
  const DRAW = { text, numbers, diagram };
  const clock = () => (window.__mojClock != null ? window.__mojClock : performance.now()) / 1000;
  (function tick() {
    const t = clock(), k = Math.floor(t * 6);
    for (const o of S) { if (o.k === k) continue; const first = o.k < 0; o.k = k; (DRAW[o.s.show] || text)(o, t, k, first); o.tx.needsUpdate = true; }
    requestAnimationFrame(tick);
  })();
})();
`;
}
