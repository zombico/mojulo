/**
 * the match-3 board — Philosopher's Stone on the World page (inlined into the page's match3 block after the core and
 * the saga, and the crystal patch under the board's own name: scene/channels/match3.js). From the page it uses only what
 * a channel may: `THREE`, `scene`, `camera`, `controls`, `wrap`, `decodeF32` (through the patch), and `__ctrlOwnsCamera`
 * (it owns the camera).
 *
 * The board: an upright slab at the back of the room, a niche a cell and brass between them, and in each niche a STONE,
 * the reagent's mineral (match3/sets.js) as an exact polytope shaded live by the crystal response: every stone of one
 * kind is one instanced mesh, each turning slowly about its own c axis so its facets catch the light. A product of a
 * bigger run is its reagent's stone glowing (the glow dial), marked: Aqua Vitae with a bar of light along its line, the
 * Athanor with a ring; the Philosopher's Stone is the set's own stone.
 *
 * The game is the core's: the page applies the action, the state is at once what the core says, and the board plays
 * what changed in BEATS while the state is already ahead, read from the cascade frames the core hands back:
 *   swap     the two stones change places (a swap that makes no run slides there and back: `nope`)
 *   charge   the Stone swung onto a reagent: it swells and turns before its colour goes
 *   pop      a pass's matched stones burst and shrink away; the products it mints grow in their place
 *   fall     the columns drop under gravity, the refill falling in from above the slab
 *   shuffle  a board left with no move: every stone out, and back in its new place
 *   end      the level's result
 *
 * The pads: a press on a stone picks it and a press on its neighbour swaps them; a drag from a stone toward a neighbour
 * swaps at once; the arrows move a cursor and Space or Enter picks under it. Enter after the end plays on (the saga's
 * next level when won, the same level again when not).
 *
 * As a level: hosted in a game's frame it posts READY, plays what INIT brings (`params.match3`: level, seed) over its
 * own, and posts the OUTCOME: success when the saga's level is won or the trial reaches its level, fail when the moves
 * or the clock run out; the score, the moves, the stars and the level as stats. On its own it starts at once.
 */
/* global M3, M3K, M3A, THREE, scene, camera, controls, wrap, __m3Patch */

const MB = M3.board, CELL = MB.cell, O = MB.origin;
const m3Hosted = window.parent !== window;
const M3_FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
const cellPos = (x, y) => [O[0] + x * CELL, O[1], O[2] - y * CELL];

// ── the overlay and the camera ─────────────────────────────────────────────────────────────────
const m3ov = document.createElement('canvas');
m3ov.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6';
wrap.appendChild(m3ov);
const m3g = m3ov.getContext('2d');
let OW = 0, OH = 0, ODPR = 1;
function fitOverlay() {
  ODPR = Math.min(2, window.devicePixelRatio || 1);
  OW = wrap.clientWidth || window.innerWidth; OH = wrap.clientHeight || window.innerHeight;
  m3ov.width = Math.round(OW * ODPR); m3ov.height = Math.round(OH * ODPR);
}
window.addEventListener('resize', fitOverlay);
fitOverlay();
controls.enabled = false;
__ctrlOwnsCamera = true;   // the page's loop leaves the camera to the board

// ── the sound: the cabinet's theme and its foley (M3A, the beats kernel), begun on the first press ─────────────
// (hosted, the play shell owns a level's sound: the board plays none of its own)
let m3Audio = null, m3Muted = false;
function m3Sound() {
  if (m3Hosted || typeof M3A === 'undefined') return null;
  if (!m3Audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return null;
    const ctx = new Ctx(), eng = M3A.kernel.createEngine(ctx, {});
    eng.setMuted(m3Muted); eng.startAmbient(M3A.theme, M3A.patches);
    m3Audio = { ctx, eng };
  }
  if (m3Audio.ctx.state === 'suspended') m3Audio.ctx.resume();
  return m3Audio;
}
const heard = [];   // the cues played, in order (for probes)
function sfx(id) { if (m3Audio && !m3Muted && M3A.sfx.cues[id]) { m3Audio.eng.playCue(M3A.sfx.cues[id]); if (heard.length < 64) heard.push(id); } }
function setMuted(m) { m3Muted = m; if (m3Audio) m3Audio.eng.setMuted(m); if (muteBtn) { muteBtn.textContent = m ? 'sound off' : 'sound on'; muteBtn.setAttribute('aria-pressed', String(m)); } }
let muteBtn = null, menuBtn = null;
function setMenuBtn() { if (menuBtn) menuBtn.style.display = phase === 'menu' ? 'none' : 'block'; }
if (!m3Hosted && typeof M3A !== 'undefined') {
  muteBtn = document.createElement('button');
  muteBtn.style.cssText = `position:absolute;right:16px;bottom:16px;z-index:7;font:600 13px ${M3_FONT};color:#efe6cc;background:rgba(8,10,16,.7);border:1px solid #c9a227;border-radius:14px;padding:6px 14px;cursor:pointer`;
  muteBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); m3Sound(); setMuted(!m3Muted); });
  wrap.appendChild(muteBtn); setMuted(false);
}
if (M3.menu && !m3Hosted) {
  menuBtn = document.createElement('button'); menuBtn.textContent = 'menu';
  menuBtn.style.cssText = `position:absolute;left:16px;bottom:16px;z-index:7;font:600 13px ${M3_FONT};color:#efe6cc;background:rgba(8,10,16,.7);border:1px solid #c9a227;border-radius:14px;padding:6px 14px;cursor:pointer;display:none`;
  menuBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); m3Sound(); toMenu(); });
  wrap.appendChild(menuBtn);
}

// ── the slab ──────────────────────────────────────────────────────────────────────────────────
const slab = new THREE.Group();
scene.add(slab);
const W = M3.W, H = M3.H, SW = W * CELL, SH = H * CELL, CX = O[0] + (W - 1) * CELL / 2, CZ = O[2] - (H - 1) * CELL / 2;
const box = (w, d, h, color) => new THREE.Mesh(new THREE.BoxGeometry(w, d, h), new THREE.MeshBasicMaterial({ color }));
// the stone the slab is cut from, its frame in brass, a niche a cell (two tones, as a board is), brass between them
const back = box(SW + 0.7, 0.4, SH + 0.7, 0x14161c); back.position.set(CX, O[1] + 0.34, CZ); slab.add(back);
for (const [w, h, x, z] of [[SW + 0.7, 0.08, CX, CZ + SH / 2 + 0.31], [SW + 0.7, 0.08, CX, CZ - SH / 2 - 0.31], [0.08, SH + 0.7, CX - SW / 2 - 0.31, CZ], [0.08, SH + 0.7, CX + SW / 2 + 0.31, CZ]]) {
  const b = box(w, 0.1, h, 0xb08d3a); b.position.set(x, O[1] + 0.12, z); slab.add(b);
}
const niches = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const [px, , pz] = cellPos(x, y);
  const n = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.94, CELL * 0.94).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: (x + y) % 2 ? 0x1c2029 : 0x232834 }));
  n.position.set(px, O[1] + 0.13, pz); slab.add(n); niches.push(n);
}
const brass = new THREE.MeshBasicMaterial({ color: 0x8a6d2c });
for (let x = 0; x <= W; x++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, SH), brass); b.position.set(O[0] + (x - 0.5) * CELL, O[1] + 0.12, CZ); slab.add(b); }
for (let y = 0; y <= H; y++) { const b = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.02, 0.025), brass); b.position.set(CX, O[1] + 0.12, O[2] - (y - 0.5) * CELL); slab.add(b); }

// ── the stones: one instanced mesh a kind ─────────────────────────────────────────────────────
const CAP = W * H * 2;
const meshes = {};
for (const [k, body] of Object.entries(M3.stones)) {
  const pos = [];
  for (const f of body.f) for (let i = 1; i + 1 < f.length; i++) for (const j of [f[0], f[i], f[i + 1]]) pos.push(body.v[j][0], body.v[j][1], body.v[j][2]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  const a = new Float32Array((pos.length / 3) * 8);
  for (let i = 0; i < pos.length / 3; i++) a.set([0, 0, 0, body.r, body.axis[0], body.axis[1], body.axis[2], 0], i * 8);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), CAP);
  mesh.count = 0; mesh.frustumCulled = false;
  __m3Patch(mesh, { crystal: { gems: [body.key], a, cmu: M3.cmu } });
  scene.add(mesh);
  meshes[k] = { mesh, axis: new THREE.Vector3(body.axis[0], body.axis[1], body.axis[2]) };
}
// the products' marks, drawn over their stones: a bar of light along Aqua Vitae's line, a ring round the Athanor
const additive = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const barMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.07).rotateX(Math.PI / 2), additive(0x9ff3ff, 0.85), CAP);
const ringMesh = new THREE.InstancedMesh(new THREE.RingGeometry(CELL * 0.4, CELL * 0.46, 40).rotateX(Math.PI / 2), additive(0xffc060, 0.8), CAP);
for (const m of [barMesh, ringMesh]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); }
// the cursor and the pick: a frame on a cell
const frameGeo = new THREE.RingGeometry(CELL * 0.46, CELL * 0.52, 4).rotateZ(Math.PI / 4).rotateX(Math.PI / 2);
const cursor = new THREE.Mesh(frameGeo, additive(0xffffff, 0.55)); cursor.visible = false; scene.add(cursor);
const picked = new THREE.Mesh(frameGeo, additive(0xffd76a, 0.95)); picked.visible = false; scene.add(picked);

// ── the pieces: what is drawn where (the referee's grid as it plays out) ───────────────────────────
const keyOf = (c) => (!c ? null : c.kind === 'stone' ? 'stone' : c.kind === 'line' || c.kind === 'area' ? `r${c.c}-${c.kind}` : `r${c.c}`);
let pid = 0;
// a stone rests at its own turn about its c axis and turns only while it moves (a swap, a fall): the move's spin is
// folded into its rest when the move ends, so it never jumps and never idles
const piece = (c, x, y, s = 1) => ({ id: pid, key: keyOf(c), axis: c && c.axis, x, y, s, rest: (pid++ * 2.399) % (Math.PI * 2), spin: 0 });
const fold = (p) => { if (p) { p.rest = (p.rest + p.spin) % (Math.PI * 2); p.spin = 0; p.tilt = 0; } };
let grid = [];        // grid[y][x]: the piece in that niche (as the board stands between beats)
let loose = [];       // pieces drawn outside the grid: the dying, the falling
function gridFrom(g) { grid = g.map((row, y) => row.map((c, x) => (c ? piece(c, x, y) : null))); loose = []; }
// the board set to a grid, keeping every piece already where the grid has its kind (so a stone keeps its turn)
function settleTo(g) {
  grid = g.map((row, y) => row.map((c, x) => {
    const p = grid[y] && grid[y][x];
    if (!c) return null;
    if (p && p.key === keyOf(c)) { p.x = x; p.y = y; p.s = 1; fold(p); p.axis = c.axis; return p; }
    return piece(c, x, y);
  }));
  loose = [];
}

const AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1), qt = new THREE.Quaternion();
const v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
let now = 0;
function drawPieces() {
  const all = [];
  for (const row of grid) for (const p of row) if (p) all.push(p);
  for (const p of loose) all.push(p);
  const count = {};
  for (const k of Object.keys(meshes)) count[k] = 0;
  let bars = 0, rings = 0;
  for (const p of all) {
    if (!p.key || p.s <= 0.001) continue;
    const M = meshes[p.key]; if (!M) continue;
    const [px, py, pz] = cellPos(p.x, p.y);
    // above the slab's top a refill grows in as it enters
    const s = p.s * Math.max(0, Math.min(1, p.y + 1));
    if (s <= 0.001) continue;
    q4.setFromAxisAngle(M.axis, p.rest + p.spin);
    if (p.tilt) q4.premultiply(qt.setFromAxisAngle(p.tiltAxis === 'z' ? AZ : AX, p.tilt));
    m4.compose(v3.set(px, py, pz), q4, s3.set(s, s, s));
    M.mesh.setMatrixAt(count[p.key]++, m4);
    if (p.key.endsWith('-line')) {
      q4.setFromAxisAngle(v3.set(0, 1, 0), p.axis === 'v' ? Math.PI / 2 : 0);
      m4.compose(v3.set(px, py - CELL * 0.45, pz), q4, s3.set(s, s, s)); barMesh.setMatrixAt(bars++, m4);
    } else if (p.key.endsWith('-area')) {
      q4.identity(); m4.compose(v3.set(px, py - CELL * 0.45, pz), q4, s3.set(s, s, s)); ringMesh.setMatrixAt(rings++, m4);
    }
  }
  for (const [k, M] of Object.entries(meshes)) { M.mesh.count = count[k]; M.mesh.instanceMatrix.needsUpdate = true; }
  barMesh.count = bars; ringMesh.count = rings; barMesh.instanceMatrix.needsUpdate = ringMesh.instanceMatrix.needsUpdate = true;
  return all.length;
}

// ── the game ──────────────────────────────────────────────────────────────────────────────────
// the mode played: the page's own, or one picked on its title menu (standalone with `menu`: the saga, free play, or the
// Alchemist's Trial as the cabinet plays it, against the clock until the fire goes out)
let MODE = M3.mode, SAGA = MODE === 'saga', reach = MODE === 'trial' ? M3.reach : Infinity, plays = 0;
const MENU = !!M3.menu && !m3Hosted;
const MODES = [
  { id: 'saga', name: 'The Saga', about: 'level after level: a goal in its moves, up to three stars' },
  { id: 'free', name: 'Free Play', about: 'no end: transmute for the best score' },
  { id: 'trial', name: 'The Alchemist\'s Trial', about: 'against the clock: each target crossed, a shorter fire' },
];
let pick = Math.max(0, MODES.findIndex((m) => m.id === M3.mode)), menuHits = [];
// the trial's fire burns only while a move can be made (the cabinet's clock pauses through a cascade), lit once the
// opening banner has gone
let lit = false, fed = null, fireShow = 0;   // the fire unlit until the first touch, as the cabinet's clock; fed by a chain; the gauge as drawn
let S = null, phase = MENU ? 'menu' : 'wait', waited = 0, lastParams = null, level = M3.level || 1, ended = null;
const queue = [], seen = [];
let beat = null, banner = null;
const stepCore = (s, a) => (SAGA ? M3K.sagaStep(s, a) : M3K.step(s, a));
function begin(params) {
  lastParams = params || {};
  const P = lastParams;
  if (SAGA) {
    level = Number.isInteger(P.level) ? Math.max(1, Math.min(M3.saga.levels, P.level)) : level;
    S = M3K.sagaStart(level === M3.level ? M3.spec : M3K.sagaLevel(level, M3.saga.seed));
  } else {
    S = M3K.newGame(Number.isInteger(P.seed) ? P.seed : (M3.seed + plays * 7919) >>> 0, MODE === 'trial' ? { mode: 'timed' } : {});
  }
  plays++; lit = false; fed = null; fireShow = 0; ended = null; phase = 'play'; queue.length = 0; beat = null; cur = { x: Math.floor(W / 2), y: Math.floor(H / 2) };
  gridFrom(S.grid);
  say(SAGA ? `LEVEL ${level}` : MODE === 'trial' ? 'THE TRIAL' : 'TRANSMUTE', '#ffe9a8', 1.4);
}
function say(text, color = '#fff', left = 1.1) { banner = { text, color, left }; }
// a mode picked on the menu: the game begun in it (the trial the cabinet's, with no level that ends it)
function start(id) {
  const m = MODES.find((x) => x.id === id); if (!m) return false;
  MODE = id; SAGA = id === 'saga'; reach = id === 'trial' && M3.mode === 'trial' ? M3.reach : Infinity;
  begin({ level }); setMenuBtn(); return true;
}
function toMenu() {
  if (!MENU || phase === 'menu') return;
  phase = 'menu'; ended = null; queue.length = 0; beat = null; loose = []; banner = null; S = null; setMenuBtn();
}
// (behind the title at first, a board dealt at rest)
if (MENU) gridFrom(M3K.newGame(M3.seed).grid);

// the beats' times (s): the swap, its reject and the pop are the pixel cabinet's (pixelizer/philosophers-stone-shell.js:
// SWAP_SLIDE_MS 200 on cubic-bezier(.4,0,.2,1), a 90 ms beat after it, POP_MS 300 ease-in; a reject 200 ms out and 200
// back). A fall is gravity's: every stone of it starts at rest under one pull, so a drop of d cells lands in
// DROP_S * sqrt(d), the long drops after the short, and each hops once as it lands
const T = Object.freeze({ swap: 0.2, after: 0.09, nope: 0.4, charge: 0.24, pop: 0.3, shuffle: 0.6 });
const DROP_S = 0.5, HOP_S = 0.15, HOP = 0.09;
const dropTime = (d) => DROP_S * Math.sqrt(Math.max(0, d));
// the trial's fire is fed by every run a move dissolves, more the deeper in its chain (a run, a second, a third ...),
// never past the level's cap; crossing the target relights it whole, as the cabinet's does
const FUEL_MS = 1000;
// a CSS cubic-bezier(x1, y1, x2, y2) as an easing of u in 0..1 (x solved by Newton's steps, then y)
function bezier(x1, y1, x2, y2) {
  const c = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  const d = (a, b, t) => 3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
  return (u) => { if (u <= 0) return 0; if (u >= 1) return 1; let t = u; for (let i = 0; i < 8; i++) { const e = c(x1, x2, t) - u, g = d(x1, x2, t); if (Math.abs(e) < 1e-5 || !g) break; t = Math.max(0, Math.min(1, t - e / g)); } return c(y1, y2, t); };
}
const SLIDE = bezier(0.4, 0, 0.2, 1);
// an action taken: the state moves at once, the board plays what changed
function act(a) {
  if (phase !== 'play' || ended || beat || queue.length) return false;
  lit = true;   // the cabinet's clock starts at the player's first touch
  const P = S, N = stepCore(S, a);
  S = N;
  if (N === P) { if (a.type === 'swap') queue.push({ kind: 'nope', a: a.a, b: a.b, dur: T.nope }); return false; }
  if (N.moves === P.moves) {   // a pick (or a second pick beside the first that makes no run: there and back)
    if (a.type === 'select' && P.sel && !N.sel && Math.abs(P.sel.x - a.x) + Math.abs(P.sel.y - a.y) === 1) queue.push({ kind: 'nope', a: P.sel, b: { x: a.x, y: a.y }, dur: T.nope });
    return true;
  }
  const F = N.cascade || [];
  const stoneSwap = a.type === 'swap' ? [a.a, a.b].some((c) => P.grid[c.y][c.x] && P.grid[c.y][c.x].kind === 'stone')
    : P.sel ? [P.sel, a].some((c) => P.grid[c.y][c.x] && P.grid[c.y][c.x].kind === 'stone') : false;
  if (stoneSwap) queue.push({ kind: 'charge', at: [a.a || P.sel, a.b || a].find((c) => P.grid[c.y][c.x].kind === 'stone'), dur: T.charge });
  else { queue.push({ kind: 'swap', a: a.a || P.sel, b: a.b || { x: a.x, y: a.y }, dur: T.swap }); queue.push({ kind: 'hold', dur: T.after }); }
  const passes = Math.floor((F.length - 1) / 2);
  for (let i = 0; i < passes; i++) {
    queue.push({ kind: 'pop', from: F[2 * i].grid, to: F[2 * i + 1].grid, chain: i, dur: T.pop, fuel: MODE === 'trial' && N.level === P.level ? FUEL_MS * (i + 1) : 0 });
    queue.push({ kind: 'fall', from: F[2 * i + 1].grid, to: F[2 * i + 2].grid, dur: 0 });
  }
  if (F.length && (F.length - 1) % 2 === 1) queue.push({ kind: 'shuffle', to: F[F.length - 1].grid, dur: T.shuffle });
  if (outcome()) queue.push({ kind: 'end', dur: 0.01 });
  return true;
}
// the level's result as the state says it, or null while it plays on
function outcome() {
  if (SAGA) return S.over && S.result ? { won: S.result === 'won', stars: S.stars } : null;
  if (MODE === 'trial') return S.level >= reach ? { won: true, stars: 0 } : S.over ? { won: false, stars: 0 } : null;
  return null;
}

function startBeat(B) {
  seen.push(B.kind);
  if (B.kind === 'swap') sfx('swap'); else if (B.kind === 'nope') sfx('invalid'); else if (B.kind === 'charge') sfx('stone'); else if (B.kind === 'shuffle') sfx('reshuffle');
  if (B.kind === 'swap' || B.kind === 'nope') {
    B.pa = grid[B.a.y][B.a.x]; B.pb = grid[B.b.y][B.b.x];
  } else if (B.kind === 'charge') {
    B.p = grid[B.at.y][B.at.x];
  } else if (B.kind === 'pop') {
    if (B.fuel && S && S.timeCap) { const was = S.timeLeft; S = { ...S, timeLeft: Math.min(S.timeCap, S.timeLeft + B.fuel) }; if (S.timeLeft > was) { fed = { ms: S.timeLeft - was, t: 0.9 }; } }
    B.dying = []; B.born = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = B.from[y][x], b = B.to[y][x];
      if (a && (!b || keyOf(b) !== keyOf(a))) { const p = grid[y][x]; if (p) { B.dying.push(p); loose.push(p); } grid[y][x] = null; }
      if (b && (!a || keyOf(b) !== keyOf(a))) { const p = piece(b, x, y, 0); B.born.push(p); grid[y][x] = p; }
    }
    const minted = B.born.map((p) => p.key).filter(Boolean);
    sfx(minted.includes('stone') ? 'stone' : minted.some((k) => k.endsWith('-line') || k.endsWith('-area')) ? 'promote' : B.chain >= 1 ? 'cascade' : 'match');
    if (minted.includes('stone')) say('THE PHILOSOPHER\'S STONE', '#fff6c0', 1.6);
    else if (minted.some((k) => k.endsWith('-area'))) say('THE ATHANOR', '#ffc060', 1.2);
    else if (minted.some((k) => k.endsWith('-line'))) say('AQUA VITAE', '#9ff3ff', 1.2);
    else if (B.chain >= 1) say(`CHAIN ×${B.chain + 1}`, '#ffe9a8', 0.9);
  } else if (B.kind === 'fall') {
    // each column: what survived drops in order to the bottom; the refill starts above the slab and falls in
    B.moves = [];
    const next = Array.from({ length: H }, () => new Array(W).fill(null));
    for (let x = 0; x < W; x++) {
      const kept = [];
      for (let y = H - 1; y >= 0; y--) if (grid[y][x]) kept.push(grid[y][x]);
      let y1 = H - 1;
      for (const p of kept) { B.moves.push({ p, y0: p.y, y1 }); next[y1][x] = p; y1--; }
      const n = y1 + 1;
      for (let y = y1; y >= 0; y--) { const p = piece(B.to[y][x], x, y - n); B.moves.push({ p, y0: y - n, y1: y }); next[y][x] = p; }
    }
    grid = next;
    B.dur = Math.max(0.05, ...B.moves.map((m) => (m.y1 > m.y0 ? dropTime(m.y1 - m.y0) + HOP_S : 0)));
  } else if (B.kind === 'shuffle') {
    B.old = grid.flat().filter(Boolean); loose.push(...B.old);
    grid = B.to.map((row, y) => row.map((c, x) => (c ? piece(c, x, y, 0) : null)));
  }
}
// a moving stone turns about its c axis (a swap a half turn, a fall a third of a half turn a cell) and tumbles across its
// path, leaning into the move and back upright as it lands
const SWAP_TURN = Math.PI, FALL_TURN = Math.PI / 3, TUMBLE = 0.55;
function stepBeat(B, u) {
  if (B.kind === 'swap' || B.kind === 'nope') {
    const k = B.kind === 'swap' ? SLIDE(u) : SLIDE(u < 0.5 ? 2 * u : 2 - 2 * u);   // a reject: out, and back
    const lean = TUMBLE * Math.sin(Math.PI * u) * (B.kind === 'swap' ? 1 : 0.5), across = B.a.x !== B.b.x ? 'z' : 'x';
    if (B.pa) { B.pa.x = B.a.x + (B.b.x - B.a.x) * k; B.pa.y = B.a.y + (B.b.y - B.a.y) * k; B.pa.spin = SWAP_TURN * k; B.pa.tilt = lean; B.pa.tiltAxis = across; }
    if (B.pb) { B.pb.x = B.b.x + (B.a.x - B.b.x) * k; B.pb.y = B.b.y + (B.a.y - B.b.y) * k; B.pb.spin = -SWAP_TURN * k; B.pb.tilt = -lean; B.pb.tiltAxis = across; }
  } else if (B.kind === 'charge') {
    if (B.p) { B.p.s = 1 + 0.35 * Math.sin(Math.PI * u); B.p.spin = 9 * u * u; }
  } else if (B.kind === 'pop') {
    for (const p of B.dying) p.s = 1 - 0.82 * u * u;   // the cabinet's pop: shrunk ease-in to 0.18, then gone
    for (const p of B.born) p.s = u < 0.6 ? (u / 0.6) * 1.25 : 1.25 - 0.25 * ((u - 0.6) / 0.4);
  } else if (B.kind === 'fall') {
    const t = u * B.dur;
    for (const m of B.moves) {
      const d = m.y1 - m.y0; if (d <= 0) continue;
      const T1 = dropTime(d), f = Math.min(1, t / T1), h = t > T1 ? Math.min(1, (t - T1) / HOP_S) : 0;
      m.p.y = m.y0 + d * f * f - (h > 0 && h < 1 ? HOP * Math.min(1, d) * Math.sin(Math.PI * h) : 0);
      m.p.spin = FALL_TURN * d * f; m.p.tilt = TUMBLE * Math.sin(Math.PI * f); m.p.tiltAxis = 'x';
    }
  } else if (B.kind === 'shuffle') {
    for (const p of B.old) p.s = Math.max(0, 1 - u * 2.2);
    for (const row of grid) for (const p of row) if (p) p.s = Math.max(0, Math.min(1, (u - 0.45) / 0.55));
  }
}
function endBeat(B) {
  if (B.kind === 'swap') { stepBeat(B, 1); fold(B.pa); fold(B.pb); if (B.pa) { B.pa.x = B.b.x; B.pa.y = B.b.y; } if (B.pb) { B.pb.x = B.a.x; B.pb.y = B.a.y; } grid[B.a.y][B.a.x] = B.pb; grid[B.b.y][B.b.x] = B.pa; }
  else if (B.kind === 'nope') { stepBeat(B, 0); for (const q of [B.pa, B.pb]) if (q) { q.spin = 0; q.tilt = 0; } }
  else if (B.kind === 'charge') { if (B.p) { B.p.s = 1; fold(B.p); } }
  else if (B.kind === 'pop') { loose = loose.filter((p) => !B.dying.includes(p)); for (const p of B.born) p.s = 1; }
  else if (B.kind === 'fall') { stepBeat(B, 1); for (const m of B.moves) fold(m.p); }
  else if (B.kind === 'shuffle') { loose = loose.filter((p) => !B.old.includes(p)); for (const row of grid) for (const p of row) if (p) p.s = 1; }
  else if (B.kind === 'end') finish();
  // between beats the board is the referee's: when the queue is spent, every niche is set from the state
  if (!queue.length && B.kind !== 'nope') settleTo(S.grid);
}

function post(msg) { if (m3Hosted) window.parent.postMessage(msg, '*'); }
function finish() {
  const o = outcome(); if (!o || ended) return;
  ended = o; phase = 'over';
  sfx(o.won ? 'levelup' : 'timesup');
  say(o.won ? (SAGA ? `LEVEL ${level} · ${'★'.repeat(o.stars)}${'☆'.repeat(3 - o.stars)}` : 'TRANSMUTED') : SAGA ? 'OUT OF MOVES' : `THE FIRE IS OUT · ${S.score}`, o.won ? '#ffe9a8' : '#ff9a8a', 1e9);
  if (m3Hosted) post({ moj: M3.wire.outcome, envelope: { contractVersion: M3.wire.version, result: o.won ? 'success' : 'fail', events: [], stats: { match3: { mode: MODE, score: S.score, moves: S.moves, stars: o.stars, level: SAGA ? level : S.level } } } });
}
if (m3Hosted) {
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || typeof d !== 'object' || d.moj !== M3.wire.init || d.contractVersion !== M3.wire.version) return;
    begin((d.params && d.params.match3) || {});
  });
  post({ moj: M3.wire.ready, contractVersion: M3.wire.version, levelRef: 'match3' });
}

// ── the pads ─────────────────────────────────────────────────────────────────────────────────
let cur = { x: Math.floor(W / 2), y: Math.floor(H / 2) }, cursorOn = false, press = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const slabPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), O[1]);
function cellUnder(ev) {
  const r = wrap.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.ray.intersectPlane(slabPlane, v3);
  if (!hit) return null;
  return { fx: (hit.x - O[0]) / CELL, fy: (O[2] - hit.z) / CELL };
}
const inBoard = (c) => c.x >= 0 && c.x < W && c.y >= 0 && c.y < H;
function tap(c) {
  if (!S || !inBoard(c)) return;
  if (phase === 'over') { playOn(); return; }
  act({ type: 'select', x: c.x, y: c.y });
}
function playOn() {
  if (m3Hosted || phase !== 'over') return;
  if (SAGA && ended && ended.won && level < M3.saga.levels) level++;
  begin({ ...lastParams, level });
}
wrap.addEventListener('pointerdown', (ev) => {
  m3Sound();
  if (phase === 'menu') {
    const r = wrap.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
    const hit = menuHits.find((b) => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
    if (hit) start(hit.id);
    return;
  }
  const h = cellUnder(ev); if (!h) return;
  press = { x: Math.round(h.fx), y: Math.round(h.fy), fx: h.fx, fy: h.fy, done: false };
  cursorOn = false;
});
wrap.addEventListener('pointermove', (ev) => {
  if (!press || press.done) return;
  const h = cellUnder(ev); if (!h) return;
  const dx = h.fx - press.fx, dy = h.fy - press.fy;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.45) return;
  const a = { x: press.x, y: press.y }, b = Math.abs(dx) > Math.abs(dy) ? { x: a.x + Math.sign(dx), y: a.y } : { x: a.x, y: a.y + Math.sign(dy) };
  press.done = true;
  if (inBoard(a) && inBoard(b) && S && phase === 'play') { if (S.sel) S = { ...S, sel: null }; act({ type: 'swap', a, b }); }
});
wrap.addEventListener('pointerup', () => { if (press && !press.done) tap({ x: press.x, y: press.y }); press = null; });
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') { m3Sound(); setMuted(!m3Muted); return; }
  m3Sound();
  if (phase === 'menu') {
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { pick = (pick + (e.code === 'ArrowUp' ? MODES.length - 1 : 1)) % MODES.length; e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'Space') { start(MODES[pick].id); e.preventDefault(); }
    else if (/^Digit[1-9]$/.test(e.code) && MODES[+e.code.slice(5) - 1]) start(MODES[+e.code.slice(5) - 1].id);
    return;
  }
  if (e.code === 'Escape') { toMenu(); return; }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
  if (d) { cursorOn = true; cur = { x: Math.max(0, Math.min(W - 1, cur.x + d[0])), y: Math.max(0, Math.min(H - 1, cur.y + d[1])) }; e.preventDefault(); return; }
  if (e.code === 'Space' || e.code === 'Enter') { if (phase === 'over') playOn(); else { cursorOn = true; tap(cur); } e.preventDefault(); }
});

// ── the frame ────────────────────────────────────────────────────────────────────────────────
function frameCamera(dt) {
  const aspect = (wrap.clientWidth || 16) / (wrap.clientHeight || 9), fov = 38, t = Math.tan((fov / 2) * Math.PI / 180);
  const dist = Math.max((SH / 2 + 0.75) / t, (SW / 2 + 0.6) / (t * aspect));
  camera.position.set(CX, O[1] - dist, CZ + 0.35);   // still: the board's light holds while nothing moves
  camera.lookAt(CX, O[1], CZ);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
function text(str, x, y, size, color, align = 'center', weight = 800) { m3g.font = `${weight} ${size}px ${M3_FONT}`; m3g.textAlign = align; m3g.textBaseline = 'middle'; m3g.fillStyle = color; m3g.fillText(str, x, y); }
function outlined(str, x, y, size, color) { m3g.font = `900 ${size}px ${M3_FONT}`; m3g.textAlign = 'center'; m3g.textBaseline = 'middle'; m3g.lineWidth = Math.max(3, size / 9); m3g.strokeStyle = '#000'; m3g.lineJoin = 'round'; m3g.strokeText(str, x, y); m3g.fillStyle = color; m3g.fillText(str, x, y); }
function goalLine() {
  if (SAGA) { const g = S.spec.goal; return g.collect ? `dissolve ${Math.min(S.collected[g.collect.c], g.collect.n)} / ${g.collect.n} ${M3.names.reagents[g.collect.c]}` : `reach ${g.score}`; }
  if (MODE === 'trial') return reach === Infinity ? `level ${S.level} · cross ${S.target} before the fire dies` : `level ${S.level} of ${reach} · target ${S.target}`;
  return 'free play';
}
// a narrow screen (a phone held upright): the two panels share its width and the goal line drops below them
const narrow = () => OW < 640;
function panel(x, align, rows) {
  const w = Math.min(230, Math.floor((OW - 44) / 2)), left = align === 'left' ? x : x - w, top = 16, h = 30 + rows.length * 28;
  m3g.fillStyle = 'rgba(8,10,16,0.7)'; m3g.fillRect(left, top, w, h); m3g.fillStyle = '#c9a227'; m3g.fillRect(align === 'left' ? left : left + w - 4, top, 4, h);
  rows.forEach(([k, v], i) => { text(k, left + 14, top + 22 + i * 28, 13, 'rgba(230,220,190,0.75)', 'left', 600); text(String(v), left + w - 14, top + 22 + i * 28, 20, '#fff', 'right', 800); });
}
function draw() {
  m3g.setTransform(ODPR, 0, 0, ODPR, 0, 0);
  m3g.clearRect(0, 0, OW, OH);
  if (phase === 'menu') { drawMenu(); return; }
  if (!S) { outlined('GET READY', OW / 2, OH / 2, 40, '#fff'); return; }
  panel(16, 'left', [[SAGA ? `Level ${level}` : MODE === 'trial' ? `Trial · level ${S.level}` : 'Free play', ''], ['score', S.score]]);
  const right = SAGA ? [['moves', S.movesLeft], ['stars', `${S.spec.stars.filter((t) => S.score >= t).length} / 3`]]
    : MODE === 'trial' ? [['time', Math.ceil((S.timeLeft || 0) / 1000)], ['target', S.target]] : [['moves', S.moves], ['chain', S.chain]];
  panel(OW - 16, 'right', right);
  text(goalLine(), OW / 2, narrow() ? 132 : 30, 15, 'rgba(240,230,200,0.9)', 'center', 700);
  if (MODE === 'trial' && S.timeCap) drawFire();
  if (phase === 'over' && !m3Hosted) text((ended && ended.won && SAGA && level < M3.saga.levels ? 'tap or press Enter for the next level' : 'tap or press Enter to play again') + (MENU ? ' · Esc for the menu' : ''), OW / 2, OH - 26, 15, '#f4ecd6', 'center', 600);
  if (banner) outlined(banner.text, OW / 2, OH * 0.2, narrow() ? 28 : 42, banner.color);
}

// the trial's fire: a gauge of the time left, burning down from the right (ember red low, gold full), its seconds on it
function drawFire() {
  const nar = narrow(), pw = Math.min(230, Math.floor((OW - 44) / 2));
  const w = nar ? OW - 40 : Math.max(180, Math.min(440, OW - 2 * (pw + 40))), h = 18, x = (OW - w) / 2, y = nar ? 150 : 50;
  const f = Math.max(0, Math.min(1, fireShow)), low = f < 0.25;
  m3g.fillStyle = 'rgba(8,10,16,0.8)'; m3g.fillRect(x - 3, y - 3, w + 6, h + 6);
  m3g.strokeStyle = '#8a6d2c'; m3g.lineWidth = 1.5; m3g.strokeRect(x - 3, y - 3, w + 6, h + 6);
  if (f > 0) {
    const g = m3g.createLinearGradient(x, 0, x + w * f, 0);
    // the cabinet's stages: hale above half, waning to a quarter, dying below it (its green, yellow and red, as flame)
    const [c0, c1, c2] = f > 0.5 ? ['#b8460c', '#f0a030', '#fff0a8'] : !low ? ['#9a2c08', '#e8641a', '#ffc24a'] : ['#6a1004', '#d8320f', '#ff7a3a'];
    g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
    m3g.fillStyle = g; m3g.fillRect(x, y, w * f, h);
  }
  if (fed) { m3g.fillStyle = `rgba(255,236,160,${0.35 * Math.min(1, fed.t / 0.5)})`; m3g.fillRect(x, y, w * f, h); }
  text(lit ? `the fire · ${Math.ceil((S.timeLeft || 0) / 1000)}s` : `the fire · ${Math.ceil((S.timeLeft || 0) / 1000)}s · lit by your first move`, x + w / 2, y + h / 2 + 1, 12, '#fff', 'center', 800);
  if (fed) text(`+${Math.round(fed.ms / 1000)}s`, nar ? x + w : x + w + 10, nar ? y + h + 14 : y + h / 2 + 1, 14, `rgba(255,220,120,${Math.min(1, fed.t / 0.4)})`, nar ? 'right' : 'left', 800);
}

// the title menu: a veil over the board, the name, a row a mode (tap one, or the arrows and Enter)
function drawMenu() {
  m3g.fillStyle = 'rgba(6,7,11,0.72)'; m3g.fillRect(0, 0, OW, OH);
  const nar = narrow(), w = Math.min(460, OW - 40), x = (OW - w) / 2, h = nar ? 70 : 76, gap = 14;
  const top = OH / 2 - (MODES.length * (h + gap)) / 2 + (nar ? 40 : 30);
  outlined('PHILOSOPHER\'S STONE', OW / 2, top - (nar ? 78 : 92), nar ? 30 : 46, '#ffe9a8');
  text('swap two reagents to line up three; transmute the rest', OW / 2, top - (nar ? 44 : 50), nar ? 12 : 15, 'rgba(240,230,200,0.85)', 'center', 600);
  menuHits = MODES.map((m, i) => {
    const y = top + i * (h + gap), on = i === pick;
    m3g.fillStyle = on ? 'rgba(201,162,39,0.22)' : 'rgba(14,16,24,0.88)'; m3g.fillRect(x, y, w, h);
    m3g.fillStyle = '#c9a227'; m3g.fillRect(x, y, on ? 6 : 3, h);
    text(m.name, x + 22, y + h * 0.36, nar ? 19 : 22, '#fff', 'left', 800);
    text(m.about, x + 22, y + h * 0.7, nar ? 12 : 14, 'rgba(240,230,200,0.8)', 'left', 600);
    return { id: m.id, x, y, w, h };
  });
}

// the page calls this from its frame step with its clock in seconds
let lastT = null;
function stepMatch3Board(t) {
  if (lastT === null) lastT = t;
  const dt = Math.min(0.1, Math.max(0, t - lastT));
  lastT = t; now += dt;
  if (phase === 'wait') { if (!m3Hosted || (waited += dt) > 1.5) begin({}); }
  else if (phase === 'menu') { /* the title: the board at rest behind it */ }
  else {
    if (!beat && queue.length) { beat = queue.shift(); beat.t = 0; startBeat(beat); }
    if (beat) { beat.t += dt; const u = Math.min(1, beat.t / Math.max(1e-3, beat.dur)); stepBeat(beat, u); if (u >= 1) { const B = beat; beat = null; endBeat(B); } }
    if (fed && (fed.t -= dt) <= 0) fed = null;
    if (S && S.timeCap) { const want = S.timeLeft / S.timeCap; fireShow = want > fireShow ? fireShow + (want - fireShow) * Math.min(1, dt * 6) : want; }
    if (MODE === 'trial' && phase === 'play' && !ended && S && lit && !beat && !queue.length) { const before = S; S = M3K.step(S, { type: 'tick', dt: dt * 1000 }); if (S.over && !before.over && !beat && !queue.length) queue.push({ kind: 'end', dur: 0.01 }); }
    if (MODE === 'trial' && phase === 'play' && !ended && S && S.level >= reach && !beat && !queue.length) queue.push({ kind: 'end', dur: 0.01 });
  }
  if (banner && (banner.left -= dt) <= 0) banner = null;
  frameCamera(dt);
  drawPieces();
  const sel = S && S.sel;
  picked.visible = !!sel && phase === 'play';
  if (sel) { const [x, y, z] = cellPos(sel.x, sel.y); picked.position.set(x, y - CELL * 0.4, z);  }
  cursor.visible = cursorOn && phase === 'play';
  if (cursor.visible) { const [x, y, z] = cellPos(cur.x, cur.y); cursor.position.set(x, y - CELL * 0.42, z); }
  draw();
}

// the drawn board as a signature (each niche its kind's key), to hold against the referee's grid
const signature = (g) => g.map((row) => row.map((c) => keyOf(c) || '.').join(' ')).join('\n');
function firstSwap(s) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = { x: x + dx, y: y + dy }; if (!inBoard(b)) continue;
    if (stepCore(s, { type: 'swap', a: { x, y }, b }) !== s) return { a: { x, y }, b };
  }
  return null;
}
window.__mojMatch3 = {
  get state() { return S; }, get phase() { return phase; }, get beat() { return beat ? beat.kind : null; }, get seen() { return seen.slice(); },
  // whether a press would be taken now: in play, nothing on the board moving or waiting to
  get ready() { return phase === 'play' && !ended && !beat && !queue.length && !!S; },
  get ended() { return ended; }, get mode() { return MODE; },
  // a mode begun as the menu begins it (saga, free, trial)
  start: (id) => start(id),
  // the sound: none until the first press, then its context's state (or muted)
  get heard() { return heard.slice(); },
  get sound() { return m3Audio ? (m3Muted ? 'muted' : m3Audio.ctx.state) : 'none'; },
  swap: (ax, ay, bx, by) => act({ type: 'swap', a: { x: ax, y: ay }, b: { x: bx, y: by } }),
  select: (x, y) => act({ type: 'select', x, y }),
  // the first swap that makes a run, as the core finds it (null on a board with none)
  hint: () => (S ? firstSwap(S) : null),
  // the referee's grid and the board as drawn, each as rows of its kinds' keys: equal whenever the board is at rest
  grid: () => (S ? signature(S.grid) : ''),
  drawn: () => signature(grid.map((row) => row.map((p) => (p && p.s > 0.5 ? (p.key === 'stone' ? { kind: 'stone' } : { c: +p.key.slice(1).split('-')[0], kind: p.key.includes('-') ? p.key.split('-')[1] : 'gem' }) : null)))),
  stones: () => Object.values(meshes).reduce((n, M) => n + M.mesh.count, 0),
  // every drawn stone's matrix, summed with its place in the list: the same at rest, frame after frame, unless one moves
  pose: () => Object.values(meshes).reduce((t, M) => { const A = M.mesh.instanceMatrix.array; for (let i = 0; i < M.mesh.count * 16; i++) t += A[i] * ((i % 16) + 1); return t; }, 0),
  // the camera as the board set it, and where the slab's corners fall on the screen (0..1): the framing's check
  view: () => { const c = (x, y) => { v3.set(...cellPos(x, y)).project(camera); return [+((v3.x + 1) / 2).toFixed(3), +((1 - v3.y) / 2).toFixed(3)]; }; return { fov: camera.fov, aspect: +camera.aspect.toFixed(3), at: camera.position.toArray().map((v) => +v.toFixed(2)), corners: [c(0, 0), c(W - 1, 0), c(0, H - 1), c(W - 1, H - 1)] }; },
  // a probe's run: so many moves played at once (each the first that makes a run), every stone set where the state says
  run(n) {
    if (phase === 'wait' || phase === 'menu') begin({});
    for (let i = 0; i < n && !outcome(); i++) { const m = firstSwap(S); if (!m) break; S = stepCore(S, { type: 'swap', a: m.a, b: m.b }); }
    queue.length = 0; beat = null; loose = []; gridFrom(S.grid);
    if (outcome()) finish();
    return S;
  },
};
