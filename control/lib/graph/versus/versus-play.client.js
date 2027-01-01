/**
 * versus play — the front of a versus game (inlined as text by versus-page.js, never imported).
 *
 * The pure modules and the runtime (versus-runtime.client.js) are concatenated ahead of this script, and `VERSUS`
 * (the game's title, roster recipes, stages, arenas and rules) is injected; the page compiles the fighters.
 * Screens: title → mode select → character select (each player picks a fighter and a scheme) → stage select → the
 * fight → the result (rematch, character select, mode select; against the CPU, a loss offers a continue).
 *
 * Where the fight happens: a game with ARENAS (scapeshift stage worlds carrying the fight channel) hosts the chosen
 * arena's World page in a frame and speaks the level wire to it (ready → init with the picks → outcome back), the
 * game shell's own handshake; the arena draws the fight in 3D. A game without arenas draws the fight here, on a
 * flat backdrop with a crowd band, from its `stages`.
 */

/* global VERSUS, compileFighter, rigJoints, SCHEMES, RT, VS_LEVELS, VS_DUMMY, installVersusInput, menuInput, blip, endInputFrame,
   newMatch, stepMatch, poseOf, drawnPose, drawEffects, drawHud, drawBlade, vsText, vsOutlined, vsShade */

const cv = document.getElementById('versus');
const g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function fit() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
}
window.addEventListener('resize', fit);
fit();

const ROSTER = VERSUS.roster.map((r) => ({ ...r, F: compileFighter(r.recipe) }));
const ARENAS = VERSUS.arenas || [];
const STAGES = ARENAS.length ? ARENAS : VERSUS.stages;
const MODES = [
  { id: 'versus', name: 'Versus', says: 'two players, one keyboard or two pads' },
  { id: 'cpu', name: 'Versus CPU', says: 'you against the machine' },
  { id: 'training', name: 'Training', says: 'the lab: your fighter and a partner on the training ground, your inputs, the frame data, the move list' },
  { id: 'watch', name: 'CPU vs CPU', says: 'watch the roster fight itself' },
];
const WIRE = VERSUS.wire;
// THE GAME'S SKIN AND WORDS (a house game's, the rail's: gameworld/warriors-road.js): its sides' colours, its accent, its
// ink and the words its screens say; a game that names none is drawn as it always was
const SKIN = { p1: '#ff4a3a', p2: '#3a9aff', accent: '#ffd23a', ink: '#0c0a10', glow: '#7affd2', ...(VERSUS.skin || {}) };
const WORDS = { choose: 'CHOOSE YOUR FIGHTER', stage: 'STAGE SELECT', press: 'PRESS START', vs: 'VS', ready: 'READY', mode: 'MODE SELECT', soon: 'SOON', ...(VERSUS.words || {}) };
// how long the face-off holds before the fight (frames)
const VERSUS_HOLD = 150;

const game = {
  screen: 'title', t: 0, mode: 'versus', modeIx: 0, level: 1,
  pick: [{ ix: 0, scheme: 0, locked: false }, { ix: Math.min(1, ROSTER.length - 1), scheme: 0, locked: false }],
  stageIx: 0, pauseIx: 0, pauseBy: 0, resultIx: 0, cont: 0, result: null,
};
let match = null;   // a fight drawn here
let host = null;    // a fight hosted in an arena's frame: { frame, params, names }

installVersusInput((code) => { if (code === 'KeyR' && game.mode === 'training') RT.dummy = (RT.dummy + 1) % VS_DUMMY.length; });

function picks() {
  const a = ROSTER[game.pick[0].ix], b = ROSTER[game.pick[1].ix];
  return {
    a, b, names: [a.name, b.name], colors: [a.color, a.id === b.id ? '#e8e8e8' : b.color],
    schemes: game.pick.map((p) => SCHEMES[p.scheme]), mode: game.mode, level: game.level, rules: VERSUS.rules || {}, look: VERSUS.look,
    seed: (game.t * 2654435761) >>> 0,
  };
}

function startMatch() {
  const P = picks();
  game.result = null;
  if (ARENAS.length) { hostArena(P); return; }
  match = newMatch({ ...P, fighters: [P.a.F, P.b.F] });
  game.screen = 'fight';
}

// ── an arena, hosted ────────────────────────────────────────────────────────────────────────────────────

// THE SELECT IN THE ROUND (a game with arenas): character select stands the two picks in an arena's World page, hosted
// in a frame UNDER this canvas (the canvas draws its screen over the picture, the frame takes no keys), the arena told
// the picks in its `select` mode (versus-arena.client.js); stage select shows each arena so, the picks in it; once the
// stage is chosen the same frame is told the fight, raised over the canvas and given the keys. Training and a rematch
// open their arena straight in the fight.
const showroom = () => ARENAS.find((a) => !a.lab) || ARENAS[0];
function openFrame(arena, select) {
  closeArena();
  const frame = document.createElement('iframe');
  frame.src = arena.src;
  frame.title = arena.name;
  frame.setAttribute('allow', 'gamepad; autoplay');
  frame.style.cssText = `position:fixed;inset:0;width:100%;height:100%;border:0;background:#000;z-index:${select ? 0 : 3}${select ? ';pointer-events:none' : ''}`;
  if (select) frame.tabIndex = -1;
  document.body.appendChild(frame);
  host = { frame, arena, select, ready: false, shown: false, sent: null, params: null, names: null };
  if (!select) frame.addEventListener('load', () => frame.focus());
  return host;
}

function hostArena(P) {
  // (training is fought in the game's LAB, the training ground, whatever stage is picked)
  const arena = (P.mode === 'training' && ARENAS.find((a) => a.lab)) || ARENAS[game.stageIx];
  openFrame(arena, false);
  fightIn(host, P);
  game.screen = 'arena';
}

/** the fight's params from the picks (a character fights in its own body where the arena has it) */
function fightParams(P, mode) {
  const params = { fighters: [P.a.recipe, P.b.recipe], names: P.names, colors: P.colors, schemes: P.schemes, mode, level: P.level, rules: P.rules, seed: P.seed };
  if (P.a.character || P.b.character) params.characters = [P.a.character || null, P.b.character || null];
  return params;
}
function sendInit(h, params) {
  h.frame.contentWindow.postMessage({ moj: WIRE.init, contractVersion: WIRE.version, params: { versus: params }, seed: params.seed }, '*');
}
/** the frame told the fight: raised over the canvas, given the keys (a loaded select frame at once, a new one on ready) */
function fightIn(h, P) {
  h.select = false;
  h.params = fightParams(P, P.mode);
  h.names = P.names;
  h.frame.style.zIndex = '3'; h.frame.style.pointerEvents = 'auto'; h.frame.tabIndex = 0;
  if (h.ready) { sendInit(h, h.params); h.frame.focus(); }
}

function closeArena() {
  if (host && host.frame.parentNode) host.frame.parentNode.removeChild(host.frame);
  host = null;
  window.focus();
}

// the select's frame kept in step with the screen: the showroom on character select, the stage under the cursor on stage
// select (once it has rested there), the picks told again whenever they change
let stageRest = 0;
function syncSelect() {
  if (!ARENAS.length) return;
  const on = game.screen === 'select' || game.screen === 'stage' || game.screen === 'versus';
  if (!on) return;
  let want = host && host.select ? host.arena : showroom();
  if (game.screen === 'stage' || game.screen === 'versus') want = ++stageRest > 18 || game.screen === 'versus' ? STAGES[game.stageIx] : want;
  if (!host || !host.select || host.arena !== want) openFrame(want, true);
  if (!host.ready) return;
  const P = picks(), key = `${game.pick[0].ix}|${game.pick[1].ix}`;
  if (host.sent !== key) { host.sent = key; sendInit(host, { ...fightParams(P, 'select'), portraits: portraitsWanted() }); }
}
const selectShown = () => !!(host && host.select && host.shown);
// THE ROSTER'S PORTRAITS: each character's head and shoulders, drawn by the select's arena (versus-arena.client.js) and
// kept for the game's life; a fighter without a body of its own, or one not drawn yet, shows its initials
const PORTRAITS = {};
const portraitsWanted = () => ROSTER.filter((r) => r.character && !PORTRAITS[r.character]).map((r) => ({ character: r.character, recipe: r.recipe }));
const portraitOf = (r) => { const im = r.character && PORTRAITS[r.character]; return im && im.complete && im.naturalWidth ? im : null; };

window.addEventListener('message', (e) => {
  if (!host || e.source !== host.frame.contentWindow || !e.data || typeof e.data !== 'object') return;
  const msg = e.data;
  if (msg.moj === WIRE.ready) {
    host.ready = true;
    if (host.select) { host.sent = null; syncSelect(); return; }
    sendInit(host, host.params);
    host.frame.focus();
  }
  if (msg.moj === VERSUS_SELECT_SHOWN && host.select) host.shown = true;
  if (msg.moj === VERSUS_PORTRAIT && typeof msg.ref === 'string' && typeof msg.url === 'string' && /^data:image\//.test(msg.url)) { const im = new Image(); im.src = msg.url; PORTRAITS[msg.ref] = im; }
  if (msg.moj === WIRE.outcome) {
    const env = msg.envelope || {};
    const names = host.names;
    closeArena();
    if (env.result === 'abort') { toSelect(); return; }
    const v = env.stats && env.stats.versus ? env.stats.versus : { winner: env.result === 'success' ? 0 : 1, wins: [0, 0] };
    game.result = { winner: v.winner, wins: v.wins, names };
    game.screen = game.mode === 'cpu' && v.winner !== 0 ? 'continue' : 'result';
    game.cont = 10 * 60; game.resultIx = 0;
  }
});

// ── screens ──────────────────────────────────────────────────────────────────────────────────────────────────

function toSelect() { game.screen = 'select'; game.pick[0].locked = false; game.pick[1].locked = false; }

function tickMenus(inp) {
  const any = (k) => inp[0][k] || inp[1][k];
  switch (game.screen) {
    case 'title':
      if (any('ok')) { game.screen = 'mode'; blip('ok'); }
      break;
    case 'mode':
      if (any('up')) { game.modeIx = (game.modeIx + MODES.length - 1) % MODES.length; blip('menu'); }
      if (any('down')) { game.modeIx = (game.modeIx + 1) % MODES.length; blip('menu'); }
      if (MODES[game.modeIx].id === 'cpu') {
        if (any('left')) game.level = (game.level + VS_LEVELS.length - 1) % VS_LEVELS.length;
        if (any('right')) game.level = (game.level + 1) % VS_LEVELS.length;
      }
      if (any('ok')) { game.mode = MODES[game.modeIx].id; blip('ok'); toSelect(); }
      if (any('back')) game.screen = 'title';
      if (host && host.select) closeArena();
      break;
    case 'select': {
      // versus: each player picks their own side; any other mode: player 1 picks both, left then right
      for (let i = 0; i < 2; i++) {
        const P = game.pick[i];
        if (P.locked) continue;
        const ctrl = game.mode === 'versus' ? inp[i] : (i === 0 || game.pick[0].locked ? inp[0] : null);
        if (!ctrl) continue;
        if (ctrl.left) { P.ix = (P.ix + ROSTER.length - 1) % ROSTER.length; blip('menu'); }
        if (ctrl.right) { P.ix = (P.ix + 1) % ROSTER.length; blip('menu'); }
        if (ctrl.up) P.scheme = (P.scheme + SCHEMES.length - 1) % SCHEMES.length;
        if (ctrl.down) P.scheme = (P.scheme + 1) % SCHEMES.length;
        if (ctrl.ok) { P.locked = true; blip('ok'); if (game.mode !== 'versus') break; }
      }
      if (inp[0].back || inp[1].back) {
        const last = game.pick[1].locked ? 1 : game.pick[0].locked ? 0 : -1;
        if (last >= 0) game.pick[last].locked = false; else { game.screen = 'mode'; if (host && host.select) closeArena(); }
      }
      // (training goes from the select straight to the game's lab, the training ground: no stage to pick)
      if (game.pick[0].locked && game.pick[1].locked) { if (game.mode === 'training' && ARENAS.some((a) => a.lab)) startMatch(); else { game.screen = 'stage'; stageRest = 0; } }
      break;
    }
    case 'stage':
      if (any('left')) { game.stageIx = (game.stageIx + STAGES.length - 1) % STAGES.length; blip('menu'); stageRest = 0; }
      if (any('right')) { game.stageIx = (game.stageIx + 1) % STAGES.length; blip('menu'); stageRest = 0; }
      // (with arenas, the face-off first: the two in the chosen arena, then the fight in the same frame)
      if (any('ok')) { blip('ok'); if (ARENAS.length) { game.screen = 'versus'; game.vsT = 0; } else startMatch(); }
      if (any('back')) { game.pick[1].locked = false; game.screen = 'select'; }
      break;
    case 'versus':
      // THE FACE-OFF: held a beat over the chosen arena, then that frame fights (a frame that never comes: a fresh one)
      game.vsT++;
      if (game.vsT >= VERSUS_HOLD && host && host.select && host.ready && host.arena === STAGES[game.stageIx]) { const P = picks(); game.result = null; fightIn(host, P); game.screen = 'arena'; }
      else if (game.vsT > VERSUS_HOLD * 5) startMatch();
      break;
    case 'pause': {
      // the menu is the seat's that opened it: only that player's controller moves it
      const own = (k) => inp[game.pauseBy][k];
      if (own('up')) game.pauseIx = (game.pauseIx + 2) % 3;
      if (own('down')) game.pauseIx = (game.pauseIx + 1) % 3;
      if (own('ok')) {
        if (game.pauseIx === 0) game.screen = 'fight';
        if (game.pauseIx === 1) toSelect();
        if (game.pauseIx === 2) game.screen = 'mode';
      }
      break;
    }
    case 'result':
      if (any('up')) game.resultIx = (game.resultIx + 2) % 3;
      if (any('down')) game.resultIx = (game.resultIx + 1) % 3;
      if (any('ok')) {
        blip('ok');
        if (game.resultIx === 0) startMatch();
        if (game.resultIx === 1) toSelect();
        if (game.resultIx === 2) game.screen = 'mode';
      }
      break;
    case 'continue':
      game.cont--;
      if (any('ok')) { blip('ok'); startMatch(); }
      if (game.cont <= 0 || any('back')) game.screen = 'title';
      break;
    default: break;
  }
}

// ── drawing (the flat fight and the menus) ───────────────────────────────────────────────────────────────────

const BONES = [
  ['shoulder', 'elbowB'], ['elbowB', 'fistB'], ['pelvis', 'kneeB'], ['kneeB', 'ankleB'], ['ankleB', 'toeB'],
  ['pelvis', 'neck'],
  ['pelvis', 'kneeF'], ['kneeF', 'ankleF'], ['ankleF', 'toeF'], ['shoulder', 'elbowF'], ['elbowF', 'fistF'],
];

function drawFighter(p, F, color, view, t, drawn = null) {
  const J = drawn ? drawn.J : rigJoints(F.body, poseOf(p, F, t));
  const S = view.scale;
  const sx = (x) => view.cx + (p.x + x * p.face - view.camX) * S;
  const sy = (y) => view.ground - (p.y + y) * S;
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.ellipse(view.cx + (p.x - view.camX) * S, view.ground + 4, F.body.bodyR * 1.6 * S, 7 * Math.max(0.5, 1 - p.y / 1500), 0, 0, Math.PI * 2);
  g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const lw = Math.max(4, F.body.limbR * 2 * S);
  // a rear-hand weapon is behind the body, a lead-hand one in front of it
  if (F.weapon && F.weapon.grip === 'B') drawBlade(g, F, J, sx, sy, S);
  for (const [a, b] of BONES) {
    const back = a.endsWith('B') || b.endsWith('B');
    const trunk = a === 'pelvis' && b === 'neck';
    g.strokeStyle = '#000';
    g.lineWidth = (trunk ? lw * 1.7 : lw) + 4;
    g.beginPath(); g.moveTo(sx(J[a][0]), sy(J[a][1])); g.lineTo(sx(J[b][0]), sy(J[b][1])); g.stroke();
    g.strokeStyle = back ? vsShade(color, -0.45) : color;
    g.lineWidth = trunk ? lw * 1.7 : lw;
    g.beginPath(); g.moveTo(sx(J[a][0]), sy(J[a][1])); g.lineTo(sx(J[b][0]), sy(J[b][1])); g.stroke();
  }
  if (F.weapon && F.weapon.grip === 'F') drawBlade(g, F, J, sx, sy, S);
  const hr = F.body.head * S;
  g.fillStyle = color; g.strokeStyle = '#000'; g.lineWidth = 3;
  g.beginPath(); g.arc(sx(J.head[0]), sy(J.head[1]), hr, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#000';
  g.beginPath(); g.arc(sx(J.head[0] + F.body.head * 0.45), sy(J.head[1] + F.body.head * 0.15), Math.max(1.5, hr * 0.14), 0, Math.PI * 2); g.fill();
}

function drawStage(stage, view, t) {
  const sky = g.createLinearGradient(0, 0, 0, view.ground);
  sky.addColorStop(0, stage.sky[0]); sky.addColorStop(1, stage.sky[1]);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = vsShade(stage.crowd, -0.35);
  for (let k = -12; k <= 12; k++) {
    const bx = view.cx + (k * 900 - view.camX * 0.3) * view.scale;
    const bh = (900 + ((k * 7919) % 5) * 260) * view.scale;
    g.fillRect(bx, view.ground - 900 * view.scale - bh, 720 * view.scale, bh);
  }
  const heat = match ? Math.min(1, (match.shake || 0) / 6 + (match.superFlash ? 1 : 0)) : 0;
  for (let row = 0; row < 3; row++) {
    const par = 0.55 + row * 0.12;
    const yb = view.ground - (700 - row * 170) * view.scale;
    const step = 260 - row * 20;
    for (let k = -40; k <= 40; k++) {
      const px = view.cx + (k * step + (row * 97) % step - view.camX * par) * view.scale;
      if (px < -40 || px > W + 40) continue;
      const seed = (k * 31 + row * 17) & 7;
      const bob = Math.sin(t * (0.1 + seed * 0.01) + seed) * (2 + heat * 10) * view.scale * 3;
      g.fillStyle = vsShade(stage.crowd, (seed - 3) * 0.06 + row * 0.08);
      g.fillRect(px - 70 * view.scale, yb - 220 * view.scale + bob, 140 * view.scale, 260 * view.scale);
      g.beginPath(); g.arc(px, yb - 280 * view.scale + bob, 62 * view.scale, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = vsShade(stage.crowd, -0.2 - row * 0.1);
    g.fillRect(0, yb, W, 40 * view.scale);
  }
  const fl = g.createLinearGradient(0, view.ground, 0, H);
  fl.addColorStop(0, stage.floor); fl.addColorStop(1, vsShade(stage.floor, -0.5));
  g.fillStyle = fl; g.fillRect(0, view.ground, W, H - view.ground);
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
  for (let k = -12; k <= 12; k++) {
    const top = view.cx + (k * 600 - view.camX) * view.scale;
    const bot = view.cx + (k * 600 * 1.6 - view.camX * 1.6) * view.scale;
    g.beginPath(); g.moveTo(top, view.ground); g.lineTo(bot, H); g.stroke();
  }
  const half = match ? match.s.rules.half : 3800;
  for (const side of [-1, 1]) {
    const wx = view.cx + (side * half - view.camX) * view.scale;
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(side < 0 ? wx - 2000 * view.scale : wx, view.ground - 2600 * view.scale, 2000 * view.scale, 2600 * view.scale + (H - view.ground));
  }
}

function viewFor() {
  const s = match.s;
  // a cutscene super closes the camera in on the two while its script runs (and lets it back out after)
  match.zoom = (match.zoom ?? 1) + ((s.lock?.kind === 'cutscene' ? 1.5 : 1) - (match.zoom ?? 1)) * 0.2;
  const scale = Math.min(W / (s.rules.span + 1600), H / 3600) * match.zoom;
  const mid = (s.p[0].x + s.p[1].x) / 2;
  const lim = Math.max(0, s.rules.half - W / scale / 2 + 200);
  match.cam += (Math.max(-lim, Math.min(lim, mid)) - match.cam) * 0.18;
  const shake = match.shake > 0 ? Math.sin(game.t * 2.3) * match.shake : 0;
  return { scale, camX: match.cam + shake * 6, cx: W / 2, ground: H * (0.84 + 0.08 * (match.zoom - 1)) };
}

function drawFight() {
  const view = viewFor();
  drawStage(STAGES[game.stageIx], view, game.t);
  const s = match.s;
  if (s.rules.edge) {
    g.fillStyle = '#ffd23a';
    for (const side of [-1,1]) g.fillRect(view.cx + (side*s.rules.edge-view.camX)*view.scale-3, view.ground-10, 6, 50);
  }
  const order = s.p[0].mv && !s.p[1].mv ? [1, 0] : [0, 1];
  for (const i of order) drawFighter(s.p[i], match.ctx.fighters[i], match.colors[i], view, game.t + i * 40, drawnPose(match, i));
  drawEffects(g, match, (x, y) => [view.cx + (x - view.camX) * view.scale, view.ground - y * view.scale], view.scale);
  drawHud(g, W, H, match);
}

function drawPanel(title, items, ix, sub) {
  g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(0, 0, W, H);
  vsOutlined(g, title, W / 2, H * 0.22, Math.min(64, W / 12), '#fff');
  if (sub) vsText(g, sub, W / 2, H * 0.22 + 46, 18, '#ffd23a', 'center', 600);
  items.forEach((it, k) => {
    const y = H * 0.4 + k * 54;
    if (k === ix) { g.fillStyle = 'rgba(255,210,58,0.18)'; g.fillRect(W / 2 - 220, y - 22, 440, 44); }
    vsText(g, it, W / 2, y, 26, k === ix ? '#ffd23a' : '#fff');
  });
}

function drawFigureCard(entry, x, y, size, t, color) {
  const fake = { x: 0, y: 0, face: 1, st: 'stand', sf: 0, mv: null };
  drawFighter(fake, entry.F, color || entry.color, { scale: size / 2200, camX: 0, cx: x, ground: y }, t);
}

function drawMenuBackdrop() {
  const grd = g.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, '#1a1024'); grd.addColorStop(1, '#3a1a1a');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,0.04)'; g.lineWidth = 40;
  for (let k = -10; k < 30; k++) { const x = ((k * 140 + game.t * 0.6) % (W + 400)) - 200; g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 400, H); g.stroke(); }
}

function drawSelectFlat() {
  drawMenuBackdrop();
  vsOutlined(g, WORDS.choose, W / 2, 54, Math.min(46, W / 16), '#fff');
  const n = ROSTER.length;
  const cell = Math.min(170, (W - 80) / n);
  const x0 = W / 2 - (cell * n) / 2;
  const y0 = H * 0.62;
  ROSTER.forEach((r, k) => {
    const cx = x0 + cell * k + cell / 2;
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(cx - cell / 2 + 6, y0 - cell + 6, cell - 12, cell - 12);
    drawFigureCard(r, cx, y0 - 14, cell * 0.85, game.t + k * 30);
    vsText(g, r.name, cx, y0 + 16, 16, '#fff');
    for (let i = 0; i < 2; i++) {
      if (game.pick[i].ix !== k) continue;
      g.strokeStyle = i === 0 ? '#ff4a3a' : '#3a9aff'; g.lineWidth = game.pick[i].locked ? 6 : 3;
      const inset = i === 0 ? 6 : 12;
      g.strokeRect(cx - cell / 2 + inset, y0 - cell + inset, cell - inset * 2, cell + 20 - inset * 2);
      vsText(g, i === 0 ? '1P' : (game.mode === 'versus' ? '2P' : 'CPU'), cx + (i === 0 ? -cell / 2 + 20 : cell / 2 - 22), y0 - cell + 22, 13, i === 0 ? '#ff4a3a' : '#3a9aff');
    }
  });
  for (let i = 0; i < 2; i++) {
    const P = game.pick[i], r = ROSTER[P.ix];
    const side = i === 0 ? W * 0.2 : W * 0.8;
    drawFigureCard(r, side, H * 0.42, Math.min(H * 0.32, 300), game.t, i === 1 && game.pick[0].ix === P.ix ? '#e8e8e8' : r.color);
    vsText(g, r.name.toUpperCase(), side, H * 0.46, 26, '#fff');
    vsText(g, r.archetype || '', side, H * 0.46 + 24, 14, '#ffd23a', 'center', 600);
    const cpuSide = (game.mode === 'cpu' && i === 1) || game.mode === 'watch';
    vsText(g, cpuSide ? `CPU · ${game.mode === 'watch' ? 'veteran' : VS_LEVELS[game.level]}` : `▲ ${SCHEMES[P.scheme].toUpperCase()} ▼`, side, H * 0.46 + 46, 15, cpuSide ? '#aaa' : '#7affd2', 'center', 700);
    if (P.locked) vsText(g, WORDS.ready, side, H * 0.12, 20, SKIN.glow);
  }
  vsText(g, schemeHelp(), W / 2, H - 56, 14, 'rgba(255,255,255,0.8)', 'center', 600);
  vsText(g, '1P: WASD move · J/K/L light/medium/heavy · U special · I throw     2P: arrows · 1/2/3 · 4 special · 5 throw (or , . / ; \')', W / 2, H - 30, 13, 'rgba(255,255,255,0.6)', 'center', 500);
}

// the select's bands over the picture: the top's ink for the header, each side's colour at its edge, the foot's ink for
// the roster, so the picture's middle holds the two picks clear
function selectBands() {
  let gr = g.createLinearGradient(0, 0, 0, H * 0.2);
  gr.addColorStop(0, vsRgba(SKIN.ink, 0, 0.88)); gr.addColorStop(1, vsRgba(SKIN.ink, 0, 0));
  g.fillStyle = gr; g.fillRect(0, 0, W, H * 0.2);
  gr = g.createLinearGradient(0, H * 0.62, 0, H * 0.8);
  gr.addColorStop(0, vsRgba(SKIN.ink, 0, 0)); gr.addColorStop(1, vsRgba(SKIN.ink, 0, 0.92));
  g.fillStyle = gr; g.fillRect(0, H * 0.62, W, H * 0.18);
  g.fillStyle = vsRgba(SKIN.ink, 0, 0.92); g.fillRect(0, H * 0.8, W, H * 0.2);
  for (const [x0, col] of [[0, SKIN.p1], [W, SKIN.p2]]) {
    gr = g.createLinearGradient(x0, 0, x0 ? W * 0.84 : W * 0.16, 0);
    gr.addColorStop(0, vsRgba(col, 0, 0.28)); gr.addColorStop(1, vsRgba(col, 0, 0));
    g.fillStyle = gr; g.fillRect(x0 ? W * 0.84 : 0, 0, W * 0.16, H);
  }
}
const initials = (name) => name.split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

// CHARACTER SELECT IN THE ROUND (a fighting game's select): the two picks stand in the arena over the picture's middle,
// each at the middle of its half, a body over half the picture; each one's name plate under its feet (its name, its
// style, its scheme or its CPU); the roster a grid of tiles centred along the foot, each player's cursor its colour; the
// header over all
function drawSelect() {
  if (!ARENAS.length) { drawSelectFlat(); return; }
  if (!selectShown()) {
    drawMenuBackdrop();
    g.globalAlpha = 0.5 + 0.3 * Math.sin(game.t / 12);
    for (const x of [W * 0.25, W * 0.75]) vsText(g, '\u2026', x, H * 0.42, 40, '#fff');
    g.globalAlpha = 1;
  }
  selectBands();
  vsOutlined(g, WORDS.choose, W / 2, H * 0.07, Math.min(44, W / 18), '#fff');
  vsText(g, seatOfPlayer(0)?.label ?? '1P', W * 0.04, H * 0.07, 16, SKIN.p1, 'left', 900);
  vsText(g, game.mode === 'versus' ? (seatOfPlayer(1)?.label ?? '2P') : 'CPU', W * 0.96, H * 0.07, 16, SKIN.p2, 'right', 900);
  // the name plates
  for (let i = 0; i < 2; i++) {
    const P = game.pick[i], r = ROSTER[P.ix], x = W * (i ? 0.75 : 0.25), y = H * 0.725, col = i ? SKIN.p2 : SKIN.p1;
    g.fillStyle = vsRgba(col, -0.3, 0.8);
    const pw = Math.min(W * 0.36, 380);
    g.beginPath(); g.moveTo(x - pw / 2 + 14, y - 26); g.lineTo(x + pw / 2, y - 26); g.lineTo(x + pw / 2 - 14, y + 26); g.lineTo(x - pw / 2, y + 26); g.closePath(); g.fill();
    vsOutlined(g, r.name.toUpperCase(), x, y - 2, Math.min(34, W / 26), '#fff');
    if (r.archetype) vsText(g, r.archetype, x, y + 42, 14, SKIN.accent, 'center', 700);
    const cpuSide = (game.mode === 'cpu' && i === 1) || game.mode === 'watch';
    vsText(g, cpuSide ? `CPU \u00b7 ${game.mode === 'watch' ? 'veteran' : VS_LEVELS[game.level]}` : `\u25b2 ${SCHEMES[P.scheme].toUpperCase()} \u25bc`, x, y + 62, 13, cpuSide ? '#bbb' : SKIN.glow, 'center', 700);
    if (P.locked) vsOutlined(g, WORDS.ready, x, H * 0.17, Math.min(30, W / 30), SKIN.glow);
  }
  // the roster: tiles in rows of up to six, centred along the foot; past it the game's OPEN seats (VERSUS.slots), a
  // fighter still to come, drawn and never picked
  const n = Math.max(ROSTER.length, VERSUS.slots || 0), cols = Math.min(n, 6), rows = Math.ceil(n / cols);
  const c = Math.min(76, (W * 0.56) / cols, (H * 0.15) / rows), gap = 6;
  const x0 = W / 2 - (cols * (c + gap) - gap) / 2, y0 = H * 0.815;
  for (let k = 0; k < n; k++) {
    const r = ROSTER[k], row = Math.floor(k / cols), inRow = Math.min(cols, n - row * cols);
    const x = x0 + ((cols - inRow) * (c + gap)) / 2 + (k % cols) * (c + gap), y = y0 + row * (c + gap);
    if (!r) { drawOpenSeat(x, y, c); continue; }
    const gr = g.createLinearGradient(0, y, 0, y + c);
    gr.addColorStop(0, vsRgba(r.color, -0.1, 0.95)); gr.addColorStop(1, vsRgba(r.color, -0.6, 0.95));
    g.fillStyle = gr; g.fillRect(x, y, c, c);
    const pic = portraitOf(r);
    if (pic) {
      // (the portrait over its colour, its foot darkened under the name)
      g.drawImage(pic, x, y, c, c);
      const foot = g.createLinearGradient(0, y + c * 0.6, 0, y + c);
      foot.addColorStop(0, vsRgba(r.color, -0.6, 0)); foot.addColorStop(1, vsRgba(r.color, -0.7, 0.92));
      g.fillStyle = foot; g.fillRect(x, y + c * 0.6, c, c * 0.4);
    } else vsOutlined(g, initials(r.name), x + c / 2, y + c * 0.42, c * 0.36, '#fff');
    vsText(g, r.name.length > 10 ? r.name.slice(0, 9) + '\u2026' : r.name, x + c / 2, y + c * 0.82, Math.max(9, c * 0.15), '#fff', 'center', 700);
    for (let i = 0; i < 2; i++) {
      if (game.pick[i].ix !== k) continue;
      const inset = i ? 5 : 1;
      g.strokeStyle = i ? SKIN.p2 : SKIN.p1; g.lineWidth = game.pick[i].locked ? 5 : 3;
      g.strokeRect(x + inset, y + inset, c - inset * 2, c - inset * 2);
    }
  }
  vsText(g, schemeHelp(), W / 2, H - 12, 12, 'rgba(255,255,255,0.7)', 'center', 600);
}
// an OPEN seat: a dark tile, its edge dashed, a question mark where a fighter will stand
function drawOpenSeat(x, y, c) {
  g.fillStyle = vsRgba(SKIN.ink, 0.08, 0.9); g.fillRect(x, y, c, c);
  g.save(); g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, c - 4, c - 4); g.restore();
  vsOutlined(g, '?', x + c / 2, y + c * 0.42, c * 0.42, 'rgba(255,255,255,0.55)');
  vsText(g, WORDS.soon, x + c / 2, y + c * 0.82, Math.max(9, c * 0.15), 'rgba(255,255,255,0.5)', 'center', 700);
}

function schemeHelp() {
  const sc = SCHEMES[game.pick[0].scheme];
  if (sc === 'modern') return 'MODERN: L/M/H normals · Special + direction for specials · Special + H super · Throw button (or L+M)';
  if (sc === 'classic') return 'CLASSIC: L/M/H normals · motions + button: ↓↘→ fireball, →↓↘ uppercut, ↓↙← rush · ↓↘→↓↘→ + button super';
  return 'SIMPLE: one attack button, tap again on hit to auto-combo · Special + direction · Special + attack super';
}

// THE TITLE, laid out by the champion front card (playscape/ui/front-cards/champion.json, carried as VERSUS_FRONT): the
// roster's first fighter squared up to the player across a hard diagonal, its side of the cut its colour, sliding in
// from its side; the name huge across the cut, letter by letter; PRESS START as plain words where the card puts the
// menu. A wide frame or an upright phone's, as the card says; a player who turns motion down sees it whole at once.
const TITLE_STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawTitle() {
  const L = VERSUS_FRONT, Fr = W / H <= 0.8 ? L.tall : L.wide;
  const ms = TITLE_STILL ? 1e9 : game.t * (1000 / 60);
  const beat = (part) => { const m = L.motion.find((b) => b.part === part); return m ? m.at : 0; };
  const ease = (at, dur = 700) => { const k = Math.min(1, Math.max(0, (ms - at) / dur)); return 1 - Math.pow(1 - k, 3); };
  const px = (b) => ({ x: (b[0] / 100) * W, y: (b[1] / 100) * H, w: (b[2] / 100) * W, h: (b[3] / 100) * H });
  const champ = ROSTER[0], B = px(Fr.subjects[0]), side = Fr.subjects[0][0] + Fr.subjects[0][2] / 2 < 50 ? -1 : 1;
  // the ground: the champion's side of the cut its colour, the other dark, the cut a line of ink, wiped on
  g.fillStyle = SKIN.ink; g.fillRect(0, 0, W, H);
  const tilt = Math.tan((14 * Math.PI) / 180) * H / 2, wipe = ease(beat('ground'), 600);
  g.save(); g.beginPath(); g.rect(0, 0, W * wipe, H); g.clip();
  const edge = side > 0 ? W : 0, grd = g.createLinearGradient(edge, 0, W / 2, 0);
  grd.addColorStop(0, vsRgba(champ.color, -0.2, 0.6)); grd.addColorStop(1, vsRgba(champ.color, -0.5, 0.16));
  g.fillStyle = grd; g.beginPath();
  g.moveTo(edge, 0); g.lineTo(W / 2 + tilt, 0); g.lineTo(W / 2 - tilt, H); g.lineTo(edge, H);
  g.closePath(); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = Math.max(3, W / 240);
  g.beginPath(); g.moveTo(W / 2 + tilt, 0); g.lineTo(W / 2 - tilt, H); g.stroke();
  g.restore();
  // the name, behind the fighter, each letter rising in on its beat
  const T = px(Fr.title.box), name = VERSUS.title.toUpperCase();
  let size = T.h * 0.82;
  g.font = `900 ${size}px ${VS_FONT}`;
  const full = g.measureText(name).width;
  if (full > T.w) { size *= T.w / full; g.font = `900 ${size}px ${VS_FONT}`; }
  const widths = [...name].map((c) => g.measureText(c).width), total = widths.reduce((a, b) => a + b, 0);
  let x = T.x + (T.w - total) / 2;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  [...name].forEach((c, i) => {
    const p = ease(beat('title') + i * 38);
    g.globalAlpha = p; g.fillStyle = '#fff';
    g.fillText(c, x, T.y + T.h / 2 + (1 - p) * size * 0.16);
    x += widths[i];
  });
  // the house's tagline under the name (gameworld/warriors-road.js), in its accent
  if (VERSUS.tagline) {
    g.globalAlpha = ease(beat('title') + name.length * 38 + 200);
    vsText(g, VERSUS.tagline.toUpperCase(), T.x + T.w / 2, T.y + T.h + Math.min(28, H * 0.04), Math.min(22, W / 40), SKIN.accent, 'center', 800);
  }
  // the champion, turned to the open side, standing on its box's floor
  const p = ease(beat('subject')), scale = (B.h * 0.92) / ((champ.F.body && champ.F.body.height) || 1800);
  g.globalAlpha = p;
  drawFighter({ x: 0, y: 0, face: side > 0 ? -1 : 1, st: 'stand', sf: 0, mv: null }, champ.F, champ.color, { scale, camX: 0, cx: B.x + B.w / 2 + side * (1 - p) * W * 0.08, ground: B.y + B.h * 0.96 }, game.t);
  // the menu: plain words, the prompt breathing once it has entered
  const M = px(Fr.menu.box), mp = ease(beat('menu')), al = Fr === L.tall ? 'center' : 'left', mx = al === 'center' ? M.x + M.w / 2 : M.x;
  g.globalAlpha = mp * (TITLE_STILL ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(game.t / 40)));
  vsText(g, WORDS.press, mx, M.y + Math.min(M.h * 0.3, 40), Math.min(30, W / 18), '#fff', al, 900);
  g.globalAlpha = mp * 0.6;
  vsText(g, 'Enter / Space / J / a gamepad\'s A', mx, M.y + Math.min(M.h * 0.3, 40) + 32, 13, '#fff', al, 500);
  // the roll (the game's credits), a line at a time along the foot, as an arcade's attract shows it
  if (VERSUS.credits && VERSUS.credits.length && !TITLE_STILL) {
    const per = 240, k = Math.floor(game.t / per) % VERSUS.credits.length, f = (game.t % per) / per, r = VERSUS.credits[k];
    g.globalAlpha = mp * Math.min(1, f * 6, (1 - f) * 6) * 0.85;
    vsText(g, `${r.role.toUpperCase()}  \u00b7  ${r.names.join(', ')}`, W / 2, H - Math.min(28, H * 0.05), Math.min(15, W / 60), '#fff', 'center', 700);
  }
  g.globalAlpha = 1;
}

function drawStageSelect() {
  const st = STAGES[game.stageIx], round = selectShown();
  if (!round) drawMenuBackdrop();
  if (!ARENAS.length) drawStage(st, { scale: Math.min(W / 6000, H / 3600), camX: 0, cx: W / 2, ground: H * 0.8 }, game.t);
  if (ARENAS.length) selectBands();
  vsOutlined(g, WORDS.stage, W / 2, ARENAS.length ? H * 0.07 : 54, Math.min(44, W / 18), '#fff');
  const y = ARENAS.length ? H * 0.86 : H * 0.4;
  vsOutlined(g, `\u25c0  ${st.name.toUpperCase()}  \u25b6`, W / 2, y, Math.min(52, W / 15), SKIN.accent);
  if (st.says) vsText(g, st.says, W / 2, y + 40, 16, 'rgba(255,255,255,0.85)', 'center', 600);
  // (where it sits among the stages: a dot a stage)
  STAGES.forEach((_, k) => { g.fillStyle = k === game.stageIx ? SKIN.accent : 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(W / 2 + (k - (STAGES.length - 1) / 2) * 18, y + (st.says ? 70 : 44), 4, 0, Math.PI * 2); g.fill(); });
}

// THE FACE-OFF: the two in the chosen arena, their names at their sides, VS between them rising in, the arena's name under
function drawFaceOff() {
  const k = Math.min(1, game.vsT / 24), e = 1 - Math.pow(1 - k, 3), R = [ROSTER[game.pick[0].ix], ROSTER[game.pick[1].ix]];
  if (!selectShown()) drawMenuBackdrop();
  selectBands();
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1, col = i ? SKIN.p2 : SKIN.p1;
    g.save(); g.globalAlpha = 0.85 * e;
    g.fillStyle = vsRgba(col, -0.35, 0.75);
    const x0 = W / 2 + side * W * 0.5, x1 = W / 2 + side * (W * 0.5 - W * 0.42 * e);
    g.beginPath(); g.moveTo(x0, H * 0.66); g.lineTo(x1 + side * 30, H * 0.66); g.lineTo(x1, H * 0.8); g.lineTo(x0, H * 0.8); g.closePath(); g.fill();
    g.restore();
    vsOutlined(g, R[i].name.toUpperCase(), W * (i ? 0.75 : 0.25), H * 0.73, Math.min(46, W / 20), '#fff');
  }
  const size = Math.min(150, W / 7) * (2 - e);
  g.globalAlpha = e;
  vsOutlined(g, WORDS.vs, W / 2, H * 0.44, size, SKIN.accent);
  g.globalAlpha = 1;
  vsText(g, STAGES[game.stageIx].name.toUpperCase(), W / 2, H * 0.9, 18, 'rgba(255,255,255,0.9)', 'center', 800);
}

const drawResultBackdrop = () => (match && !ARENAS.length ? drawFight() : drawMenuBackdrop());

// ── the loop: a fixed 60 Hz step under requestAnimationFrame ──────────────────────────────────────────────────

let acc = 0, last = performance.now(), slowTick = 0;
function frame(now) {
  acc += Math.min(100, now - last);
  last = now;
  let ticked = false;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    game.t++;
    ticked = true;
    if (game.screen === 'arena') continue;   // the arena's frame has the keys and the fight
    const inp = menuInput();
    if (game.screen === 'fight') {
      // pause on start or escape (never the special button, which is back only in the menus)
      if ((inp[0].pause || inp[1].pause) && match.s.phase !== 'matchEnd') { game.screen = 'pause'; game.pauseIx = 0; game.pauseBy = inp[0].pause ? 0 : 1; continue; }
      if (match.slow > 0) { match.slow--; if (++slowTick % 3) continue; }
      stepMatch(match);
      if (match.end === 150) {
        const s = match.s;
        game.result = { winner: s.winner, wins: s.wins, names: match.names };
        game.screen = game.mode === 'cpu' && s.winner !== 0 ? 'continue' : 'result';
        game.cont = 10 * 60; game.resultIx = 0;
      }
    } else { tickMenus(inp); syncSelect(); }
  }
  if (ticked) endInputFrame();
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W, H);
  const R = game.result;
  switch (game.screen) {
    case 'title': drawTitle(); break;
    case 'mode': drawMenuBackdrop(); drawPanel(WORDS.mode, MODES.map((m) => (m.id === 'cpu' ? `${m.name}  ◀ ${VS_LEVELS[game.level]} ▶` : m.name)), game.modeIx, MODES[game.modeIx].says); break;
    case 'select': drawSelect(); break;
    case 'stage': drawStageSelect(); break;
    case 'versus': drawFaceOff(); break;
    case 'fight': drawFight(); break;
    case 'arena': break;
    case 'pause': drawFight(); drawPanel(`PAUSED · ${seatOfPlayer(game.pauseBy)?.label ?? `P${game.pauseBy + 1}`}`, ['Resume', 'Character select', 'Mode select'], game.pauseIx, 'B toggles the boxes · M mutes'); break;
    case 'result': drawResultBackdrop(); drawPanel(R && R.winner >= 0 ? `${R.names[R.winner].toUpperCase()} WINS` : 'DRAW', ['Rematch', 'Character select', 'Mode select'], game.resultIx, R ? `${R.wins[0]} – ${R.wins[1]}` : ''); break;
    case 'continue': drawResultBackdrop(); drawPanel('CONTINUE?', [String(Math.ceil(game.cont / 60))], 0, 'press a button to fight again'); break;
    default: break;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// a handle for headless checks: the page's state, read only
window.__versus = { game, get match() { return match; }, get host() { return host; }, get seats() { return VS_SEATS; }, ROSTER };
