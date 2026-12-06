/**
 * The MAP channel: a played city's map on the page, on mana-ui (gameworld/city-map.js lays it: the plan as shapes, what
 * stands on it as markers with icons). Two places: a RADAR in the corner (mana's `radar-corner`: the ground round the
 * pilot, the way it faces up or north up), and the MAP opened with M (mana's `map-screen`: the whole place, a key to its
 * icons beside it), turned through its views with V (from straight above, as a miniature on a table, following), zoomed
 * with + and -, shut with M or Esc; the world is held while it is open, as a menu holds it. What moves is read each
 * frame off the controllable runtime (`window.__mojCtrl`: the pilot, the cars) and the guide (`window.__mojGuide`: where
 * to go). Its look is the theme's, never its own. Emitted only for a page with a city map: absent, not one byte.
 * A map with PINS (`pins`: its region's id, gameworld/city-map.js planMap): on the opened map a cursor the arrows move
 * and P (or Enter) setting a pin there, or lifting the one under it; each raised on the bus for the pins mechanic to
 * keep (game/mechanics.js), carried back in as the next page opens (window.__mojPinsIn), and handed to the compass
 * (window.__mojPins). And SPOTTING (`names`): in play, the place she looks at (a block's name where it stands, inside
 * a narrow cone of the camera's line and 40 m off at least, and a place within a block a beat names, `spots`, 15 m off
 * at least, in her own block too) named under the reticle with its distance; P pins it, or lifts its pin.
 */
import { manaUi, manaUiSource } from '../../../mana-ui/kernel.js';
import { manaCss } from '../../../mana-ui/css.js';
import { themeCss } from '../../../mana-ui/theme.js';
import { withIdioms } from '../../../mana-ui/idioms.js';

const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const B = (p) => ({ bind: `map.${p}` });

/** The spec it draws: the radar (where the map asks for one) and the opened map. */
export function mapSpec(M) {
  // (mana's `map-screen`, with a legend of its own keys: the view turned, the zoom, the way out)
  const screen = { use: 'screen', props: { title: 'Map', layer: 'modal', place: 'full', legend: 'none' }, children: [
    { use: 'split', props: { ratio: 'wide' }, children: [
      { use: 'window', children: [{ use: 'map', props: { shapes: B('shapes'), markers: B('all'), view: B('view'), focus: B('focus'), heading: B('heading'), zoom: B('zoom'), size: 'full', labels: true } }] },
      { use: 'window', props: { title: { word: 'map' } }, children: [{ use: 'each', props: { rows: B('key'), row: { use: 'stack', props: { dir: 'row', align: 'apart' }, children: [{ use: 'icon', props: { name: { item: 'icon' } } }, { use: 'text', props: { value: { item: 'name' } } }] } } }] },
    ] },
    { use: 'legend', props: { rows: [...(M.views.length > 1 ? [{ action: 'tabNext', label: 'View' }] : []), { actions: ['up', 'down'], label: 'Zoom' }, ...(M.pins ? [{ actions: ['left', 'right'], label: 'Move' }, { action: 'accept', label: 'Pin' }] : []), { action: 'back', label: { word: 'back' } }] } },
  ] };
  return withIdioms({
    screens: { map: screen },
    hud: { use: 'hud', children: [...(M.corner ? [{ use: 'radar-corner', props: { shapes: B('shapes'), markers: B('radar'), focus: B('you'), heading: B(M.corner === 'follow' ? 'heading' : 'north'), zoom: M.zoom, label: B('dist') } }] : []),
      // (a planned map's SPOTTING, `names`: the place looked at named under the reticle, its distance, and what P does)
      ...(M.names ? [{ use: 'region', props: { at: 'center', variant: 'bare' }, when: B('spotOn'), children: [{ use: 'stack', props: { align: 'center', gap: 'tight' }, children: [{ use: 'text', props: { value: B('spot'), role: 'label' } }, ...(M.pins ? [{ use: 'text', props: { value: B('spotHint'), role: 'caption' } }] : [])] }] }] : [])] },
  });
}
const MAP_CSS = '.moj-map{position:absolute;inset:0;pointer-events:none;z-index:8}.moj-map .mana-root{background:none}.moj-map.open{z-index:34;pointer-events:auto}'
  // THE RADAR, an instrument and not a picture in a box: round, on no plate, its rim the panel's with a hairline round it
  // and a shadow under it, the ground inside darkened toward its edge (docs/mana-ui.md: the map is an instrument)
  + '.moj-map .mana-place>.mana-region:has(>.mana-map[data-size=corner]){background:none!important;border:0!important;box-shadow:none!important;clip-path:none!important;padding:0!important}'
  + '.moj-map .mana-map[data-size=corner]{border:0;border-radius:50%;clip-path:circle(50% at 50% 50%);box-shadow:0 0 0 4px var(--mana-panel),0 0 0 5px color-mix(in srgb,var(--mana-ink) 30%,transparent),0 10px 28px rgba(0,0,0,.5)}'
  + '.moj-map .mana-map[data-size=corner]::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,transparent 62%,color-mix(in srgb,var(--mana-panel) 70%,transparent))}'
  // THE GROUND, in the look's own night: the frame round the city the panel's, the water a cold blue (the look's shield)
  // under the land; on the opened map only the goal and you are named (every stop's words at once is noise; the key
  // beside it names the rest)
  + '.moj-map .mana-map,.moj-map .mana-map-plane,.moj-map .mana-map-shape[data-kind=land]{background:color-mix(in srgb,var(--mana-panel) 88%,#000)}'
  + '.moj-map .mana-map-shape[data-kind=water]{background:color-mix(in srgb,var(--mana-shield) 42%,var(--mana-panel))}'
  + '.moj-map .mana-map-mark:not([data-kind=goal])>.mana-caption{display:none}'
  // WHERE YOU ARE AND WHERE YOU ARE GOING, found at a glance: you larger, a ring pinging out from you; the goal larger,
  // its words over it (yours never written: the ring says it), its distance on the radar; north on the radar's rim
  + '.moj-map .mana-map-mark[data-you=yes]{z-index:4}.moj-map .mana-map-mark[data-you=yes]>.mana-map-glyph{zoom:1.3;filter:drop-shadow(0 0 1px var(--mana-panel)) drop-shadow(0 0 2px var(--mana-panel))}'
  + '.moj-map .mana-map-mark[data-you=yes]::before{content:"";position:absolute;left:50%;top:50%;width:calc(46 * var(--mana-du));height:calc(46 * var(--mana-du));margin:calc(-23 * var(--mana-du)) 0 0 calc(-23 * var(--mana-du));border-radius:50%;border:2px solid var(--mana-accent);opacity:0;animation:moj-map-ping 1.8s ease-out infinite;pointer-events:none}'
  + '@keyframes moj-map-ping{0%{transform:scale(.35);opacity:.95}100%{transform:scale(1.25);opacity:0}}'
  + '.moj-map .mana-map-mark[data-kind=goal]{z-index:3;flex-direction:column-reverse}.moj-map .mana-map-mark[data-kind=goal]>.mana-icon{zoom:1.45;filter:drop-shadow(0 0 1px var(--mana-panel)) drop-shadow(0 0 2px var(--mana-panel))}'
  + '.moj-map .mana-map-mark[data-kind=goal]>.mana-caption{font-weight:700;color:var(--mana-ink)}'
  + '.moj-map .mana-map-mark[title=N]{color:var(--mana-ink);opacity:.85}.moj-map .mana-map-mark[title=N]>.mana-icon{border:0;background:none;font-weight:800;font-size:calc(15 * var(--mana-du))}'
  // (the radar a size larger, its distance a pill at its foot, and lifted clear of a health strip under it)
  + '.moj-map .mana-map[data-size=corner]{width:calc(290 * var(--mana-du))!important;height:calc(290 * var(--mana-du))!important}'
  + '.moj-map .mana-map[data-size=corner]{clip-path:none!important;overflow:visible!important}.moj-map .mana-map[data-size=corner]>.mana-map-frame{clip-path:circle(50% at 50% 50%)}'
  + '.moj-map .mana-map[data-size=corner]>.mana-caption{left:50%;bottom:0;transform:translate(-50%,55%);z-index:5;padding:calc(2 * var(--mana-du)) calc(9 * var(--mana-du));border-radius:999px;background:color-mix(in srgb,var(--mana-panel) 88%,transparent);color:var(--mana-accent);font-weight:700;white-space:nowrap}'
  + 'body:has(.mana-root[data-hud=yes] .mana-place[data-at=bottom-left] .mana-bar) .moj-map .mana-place[data-at=bottom-left]{transform:translateY(calc(-84 * var(--mana-du)))}'
  // (a mark and the radar's words in the stage's units: the map is a size container, so mana's unit, the container's
  // height over 1080, measured them by the map and shrank them with it, to specks on the radar)
  + '.moj-map .mana-map-mark,.moj-map .mana-map>.mana-caption{--mana-du:calc(100vh / 1080 * var(--mana-k))}'
  + '.moj-map .mana-map[data-size=corner] .mana-map-mark[data-kind=poi]:not([title=N])>.mana-icon{zoom:.8;opacity:.85}';

// (a planned map's places named on the opened map, `names`: its blocks are few and their names are the map)
const NAMES_CSS = '.moj-map.open .mana-map-mark[data-kind=poi]>.mana-caption{display:block}'
  // (what is spotted: under the reticle, never on it, its words haloed on the world as the compass's are)
  + '.moj-map .mana-place[data-at=center]{transform:translateY(72px)}.moj-map .mana-place[data-at=center] .mana-text{color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 6px rgba(0,0,0,.8)!important}';
// (and its corner the page's one radar: the HUD grammar's scope, scene/channels/hud-grammar.js, put away beside it)
const ONE_RADAR_CSS = '.moj-hg .mana-place[data-at=bottom-right]{display:none!important}';

/** The page's side (inlined by toString): the runtime mounted, a frame's read of the pilot, the cars and the goal. */
export function mapPage(M, ui, spec, css) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const root = document.createElement('div'); root.className = 'moj-map'; (document.getElementById('wrap') || document.body).appendChild(root);
  const S = { map: { shapes: M.shapes.filter((m) => !m.when), all: M.markers.filter((m) => !m.when), near: [], radar: [], dist: '', you: { x: 0.5, y: 0.5 }, focus: { x: 0.5, y: 0.5 }, heading: 0, north: 0, zoom: 1, view: M.views[0], key: M.key } };
  const rt = ui.runtime(spec, { read: (p) => ui.readPath(S, p), act: function () {}, now: () => performance.now() / 1000 });
  // (its legend says the keys that work it)
  rt.glyphs({ keys: { tabNext: 'V', up: '+', down: '−', back: 'M', left: '← ↑', right: '→ ↓', accept: 'P' } }); rt.input('keys');
  ui.mount(root, rt, { auto: true });
  const X = (x) => (x - M.box[0]) / M.side, Y = (y) => 1 - (y - M.box[1]) / M.side, r4 = (v) => Math.round(v * 1e4) / 1e4;
  let open = false, vi = 0, zoom = 1, last = 0, sig = '';
  // THE PINS (`M.pins`: the region's id; the pins mechanic carries them, game/mechanics.js): set and lifted at the
  // cursor on the opened map (the arrows move it, P sets one there or lifts the one under it), drawn on the map and its
  // corner, their bearings on the compass (window.__mojPins, scene/channels/hud-grammar.js)
  const PN = { list: [], k: {}, read: false, cursor: null, step: M.side / 48, near: M.side / 60, spot: null };
  // SPOTTING (`M.names`): the places to be seen from afar, each block's name where it stands, in the world's metres
  // (and the places within a block its beats name, `M.spots`: seen from 15 m off, in her own block too)
  const SP = M.names ? [...M.markers.map((m) => ({ label: m.label, at: [M.box[0] + m.x * M.side, M.box[1] + (1 - m.y) * M.side] })), ...(M.spots || []).map((q) => ({ label: q.label, at: q.at, near: true }))] : [];
  let viewV = null;
  const snap = (v) => Math.round(v / 2) * 2;
  function pinsIn() {
    if (!M.pins || PN.read || !Array.isArray(window.__mojPinsIn)) return;
    PN.read = true;
    const set = {}, unset = {};
    for (const k of window.__mojPinsIn) { const q = String(k).split('|'); if (q[1] !== M.pins || q.length < 5) continue; const at = q[2] + '|' + q[3], n = Number(q[4]) || 0; if (k.indexOf('pin:') === 0) set[at] = Math.max(set[at] || 0, n); else unset[at] = Math.max(unset[at] || 0, n); }
    for (const at in set) { PN.k[at] = Math.max(set[at], unset[at] || 0); if (set[at] > (unset[at] || 0)) PN.list.push(at.split('|').map(Number)); }
    window.__mojPins = PN.list.map((q) => q.slice()); sig = '';
  }
  function pinAt(x, y) {
    const raise = (pre, at, k) => { try { if (typeof __inputQueue !== 'undefined') __inputQueue.push({ type: pre + ':|' + M.pins + '|' + at + '|' + k }); } catch (e) { /* no bus */ } };
    const i = PN.list.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) <= PN.near);
    if (i >= 0) { const q = PN.list[i], at = q[0] + '|' + q[1]; raise('unpin', at, PN.k[at] || 1); PN.list.splice(i, 1); }
    else if (PN.list.length < (M.pinsMost || 12)) { const px = snap(x), py = snap(y), at = px + '|' + py, k = (PN.k[at] || 0) + 1; PN.k[at] = k; raise('pin', at, k); PN.list.push([px, py]); }
    window.__mojPins = PN.list.map((q) => q.slice()); sig = ''; read();
  }
  const reach = 1 / (2 * M.zoom) * 1.45;   // what the corner can show round the pilot, its corners included
  const gated = M.markers.some((m) => m.when || m.unless) || M.shapes.some((m) => m.when || m.unless);
  // THE ROUTE: the way to where the guide points, along the streets (the ground the map's roads and walks lay, less its
  // blocks, lots, parks, buildings and water: a grid of RN a side), drawn on the radar and the map as `route` shapes. The
  // ways from every cell to the goal are found once a goal (a breadth-first field); each read walks it down from her,
  // keeping straight where it can, its turns the route's corners
  const RN = 256, RT = { walk: null, key: '', field: null, shapes: [], sig: '' };
  function walkable() {
    if (RT.walk) return RT.walk;
    const W8 = new Uint8Array(RN * RN), on = (q) => [q.x, q.y, q.w, q.h].every(isFinite);
    const fill = (q, v) => { const i0 = Math.max(0, Math.ceil(q.x * RN - 0.5)), i1 = Math.min(RN - 1, Math.floor((q.x + q.w) * RN - 0.5)), j0 = Math.max(0, Math.ceil(q.y * RN - 0.5)), j1 = Math.min(RN - 1, Math.floor((q.y + q.h) * RN - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) W8[j * RN + i] = v; };
    const ways = M.shapes.filter((q) => (q.kind === 'road' || q.kind === 'walk') && on(q));
    if (ways.length) ways.forEach((q) => fill(q, 1)); else W8.fill(1);
    M.shapes.forEach((q) => { if (['block', 'building', 'lot', 'park', 'water'].indexOf(q.kind) >= 0 && on(q)) fill(q, 0); });
    return (RT.walk = W8);
  }
  // (the walkable cell nearest a point of the map, within a few cells: a door or a kerb stands at a block's edge)
  function cellOf(x, y) {
    const W8 = walkable(), ci = Math.min(RN - 1, Math.max(0, Math.floor(x * RN))), cj = Math.min(RN - 1, Math.max(0, Math.floor(y * RN)));
    for (let r = 0; r <= 10; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj;
      if (i >= 0 && j >= 0 && i < RN && j < RN && W8[j * RN + i]) return j * RN + i;
    }
    return -1;
  }
  function route(you, goal) {
    if (!goal) { RT.key = ''; RT.field = null; return []; }
    const key = goal.x + ',' + goal.y;
    if (key !== RT.key) {
      RT.key = key; RT.field = null;
      const W8 = walkable(), g = cellOf(goal.x, goal.y);
      if (g >= 0) {
        const F = new Int32Array(RN * RN).fill(-1), Q = new Int32Array(RN * RN); let h = 0, t = 0;
        F[g] = 0; Q[t++] = g;
        while (h < t) { const c = Q[h++], i = c % RN, j = (c - i) / RN, d = F[c] + 1; if (i > 0 && W8[c - 1] && F[c - 1] < 0) { F[c - 1] = d; Q[t++] = c - 1; } if (i < RN - 1 && W8[c + 1] && F[c + 1] < 0) { F[c + 1] = d; Q[t++] = c + 1; } if (j > 0 && W8[c - RN] && F[c - RN] < 0) { F[c - RN] = d; Q[t++] = c - RN; } if (j < RN - 1 && W8[c + RN] && F[c + RN] < 0) { F[c + RN] = d; Q[t++] = c + RN; } }
        RT.field = F;
      }
    }
    const F = RT.field, s0 = F ? cellOf(you.x, you.y) : -1;
    // (none where it cannot be reached, nor where she all but stands on it)
    if (s0 < 0 || F[s0] < 4) return [];
    const pts = [s0], steps = [1, -1, RN, -RN];
    let c = s0, dir = 0;
    for (let n = 0; F[c] > 0 && n < RN * 4; n++) {
      const i = c % RN, ok = (k) => { const q = c + k; return !((k === 1 && i === RN - 1) || (k === -1 && i === 0) || q < 0 || q >= RN * RN) && F[q] === F[c] - 1; };
      const k = dir && ok(dir) ? dir : steps.find(ok);
      if (!k) break;
      if (k !== dir && c !== s0) pts.push(c);
      dir = k; c += k;
    }
    pts.push(c);
    const hw = 0.75 / RN, cx = (q) => ((q % RN) + 0.5) / RN, cy = (q) => (Math.floor(q / RN) + 0.5) / RN, out = [];
    for (let n = 1; n < pts.length; n++) {
      const ax = cx(pts[n - 1]), ay = cy(pts[n - 1]), bx = cx(pts[n]), by = cy(pts[n]);
      out.push({ kind: 'route', x: r4(Math.min(ax, bx) - hw), y: r4(Math.min(ay, by) - hw), w: r4(Math.abs(bx - ax) + 2 * hw), h: r4(Math.abs(by - ay) + 2 * hw) });
    }
    return out;
  }
  const far = (d) => (d < 1000 ? Math.max(5, Math.round(d / (d < 100 ? 5 : 10)) * (d < 100 ? 5 : 10)) + ' m' : (d / 1000).toFixed(1) + ' km');
  function read() {
    const C = window.__mojCtrl, W = C && C.world, me = W && W.pilotId ? W.byId[W.pilotId] : null;
    if (!me) return;
    if (M.pins) pinsIn();
    const p = me.transform.pos, you = { x: r4(X(p[0])), y: r4(Y(p[1])) };
    // (the runtime's heading is anticlockwise from east; a map's clockwise from north. Rounded: a radar need not shiver)
    const heading = Math.round(((90 - me.transform.heading * 180 / Math.PI) % 360 + 360) % 360 / 2) * 2;
    const GV = window.__mojGuide && window.__mojGuide.view ? window.__mojGuide.view() : null, goal = GV && GV.goal ? GV.goal : null;
    const moving = [{ x: you.x, y: you.y, you: true, heading, kind: 'self', label: 'You' }];
    const gd = goal ? Math.hypot(goal.at[0] - p[0], goal.at[1] - p[1]) : 0, dist = goal ? far(gd) : '';
    if (goal) moving.push({ x: r4(X(goal.at[0])), y: r4(Y(goal.at[1])), kind: 'goal', icon: M.icons.goal, label: goal.say + ' · ' + dist });
    // (a planned map's, `foes`: the foes awake about her, as the grammar's scope showed them, gameworld/radar.js; on her
    // horse, her side is her own)
    if (M.foes) { const side = ((me.riderId && W.byId[me.riderId]) || me).team; for (const e of W.entities) { if (!e || e === me || e.id === me.riderId || !e.transform || e.isCamera || e.dormant || e.downed || e.gone || !e.team || e.team === side || !e.body || !e.body.hittable) continue; moving.push({ x: r4(X(e.transform.pos[0])), y: r4(Y(e.transform.pos[1])), kind: 'foe', label: 'A foe', named: false }); } }
    // (the cars to be had: the few nearest her, never every one parked in the city, which buries the map)
    if (M.cars) { const cs = []; for (const e of W.entities) { if (!e.mount || !e.mount.cab || e.gone || e === me || !e.mount.pool) continue; const d = Math.hypot(e.transform.pos[0] - p[0], e.transform.pos[1] - p[1]); if (d <= 160) cs.push([d, e]); } cs.sort((a, b) => a[0] - b[0]); for (const [, e] of cs.slice(0, 6)) moving.push({ x: r4(X(e.transform.pos[0])), y: r4(Y(e.transform.pos[1])), kind: 'poi', icon: M.icons.car, label: 'A car', named: false }); }
    if (M.pins) { PN.list.forEach((q, i) => moving.push({ x: r4(X(q[0])), y: r4(Y(q[1])), kind: 'item', icon: 'pin', label: 'Pin ' + (i + 1) })); if (open && PN.cursor) moving.push({ x: r4(X(PN.cursor[0])), y: r4(Y(PN.cursor[1])), kind: 'goal', icon: 'plus', label: 'P: pin here' }); }
    // (a level disclosed as it is earned, gameworld/unlocks.js: a mark waits on its bus var, `when`, and goes on another,
    // `unless`; a map with neither shows all it has, as it always did)
    const V = window.__mojBus && window.__mojBus.state ? window.__mojBus.state.vars || {} : {}, seen = (m) => (!m.when || Number(V[m.when]) >= 1) && !(m.unless && Number(V[m.unless]) >= 1);
    const marks = gated ? M.markers.filter(seen) : M.markers, shapes = gated ? M.shapes.filter(seen) : M.shapes, gk = gated ? M.markers.map((m) => (seen(m) ? 1 : 0)).join('') + M.shapes.map((m) => (seen(m) ? 1 : 0)).join('') : '';
    const all = marks.concat(moving.slice(1), [moving[0]]);
    const near = all.filter((m) => m.you || m.kind === 'goal' || (Math.abs(m.x - you.x) < reach && Math.abs(m.y - you.y) < reach));
    // (the radar's own marks: the goal past its rim held on the rim, the way it lies; north on the rim too)
    const rim = 0.42 / M.zoom, onRim = (m) => { const dx = m.x - you.x, dy = m.y - you.y, L = Math.hypot(dx, dy); return L <= rim ? m : { ...m, x: r4(you.x + dx / L * rim), y: r4(you.y + dy / L * rim) }; };
    const radar = [{ x: you.x, y: r4(you.y - rim), kind: 'poi', icon: 'N', label: 'N', named: false }].concat(near.filter((m) => !m.you).map((m) => (m.kind === 'goal' ? onRim(m) : m)), [moving[0]]);
    const way = route(you, goal ? { x: r4(X(goal.at[0])), y: r4(Y(goal.at[1])) } : null), wsig = way.length + ':' + (way.length ? way[0].x + ',' + way[0].y + ',' + way[0].w + ',' + way[0].h : '');
    // (what she looks at: the place whose bearing is nearest the camera's line, inside a narrow cone, never one at her feet)
    let spot = '', hint = '';
    PN.spot = null;
    if (SP.length && !open) {
      let yaw = me.transform.heading;
      if (typeof camera !== 'undefined' && typeof THREE !== 'undefined') { viewV = viewV || new THREE.Vector3(); camera.getWorldDirection(viewV); yaw = Math.atan2(viewV.y, viewV.x); }
      let best = null, bd = Infinity;
      for (const q of SP) {
        const dx = q.at[0] - p[0], dy = q.at[1] - p[1], d = Math.hypot(dx, dy);
        // (never the block she stands in, nor one at her feet; a place within a block from 15 m off, her own block's too)
        if (q.near ? d < 15 : (d < 40 || (M.block && Math.abs(dx) < M.block / 2 && Math.abs(dy) < M.block / 2))) continue;
        const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - yaw), Math.cos(Math.atan2(dy, dx) - yaw)));
        if (a < Math.max(0.05, Math.atan2(12, d)) && a < bd) { bd = a; best = { q, d }; }
      }
      if (best) {
        PN.spot = best.q.at; spot = best.q.label + ' · ' + Math.round(best.d) + ' m';
        hint = PN.list.some((q) => Math.hypot(q[0] - best.q.at[0], q[1] - best.q.at[1]) <= PN.near) ? 'P  lift the pin' : 'P  pin it';
      }
    }
    // (zoomed in from above, the map follows her but never past its own edge)
    const view = M.views[vi], cur = M.pins && open && PN.cursor ? { x: r4(X(PN.cursor[0])), y: r4(Y(PN.cursor[1])) } : null, f0 = view === 'follow' || zoom > 1 ? cur || you : { x: 0.5, y: 0.5 };
    const edge = (v) => Math.min(1 - 0.5 / zoom, Math.max(0.5 / zoom, v)), focus = view === 'plan' && zoom > 1 ? { x: r4(edge(f0.x)), y: r4(edge(f0.y)) } : f0;
    const next = JSON.stringify([gk, you, heading, near.length, all.length, view, zoom, goal && goal.at, dist, wsig, cur, M.pins ? PN.list.length : 0, spot, hint, M.foes ? moving.filter((m) => m.kind === 'foe').map((m) => [Math.round(m.x * 400), Math.round(m.y * 400)]) : 0]);
    if (next === sig) return;
    sig = next;
    S.map = { shapes: way.length ? shapes.concat(way) : shapes, all, near, radar, dist, you, focus, heading, north: 0, zoom: view === 'follow' ? Math.max(zoom, M.zoom / 2) : zoom, view, key: M.key, ...(M.names ? { spot, spotHint: hint, spotOn: !!spot } : {}) };
  }
  function show(on) {
    if (on === open) return;
    if (on && ((window.__mojScenes && window.__mojScenes.on()) || window.__mojMenuOpen || window.__mojManaOpen)) return;   // not over a scene or another menu (`__mojManaOpen`: the mana screen that is up, the journal's, the map's, the bag's)
    open = on; root.classList.toggle('open', on); sig = '';
    // (the cursor starts where she stands)
    if (on && M.pins) { const C = window.__mojCtrl, W = C && C.world, me = W && W.pilotId ? W.byId[W.pilotId] : null; PN.cursor = me ? [me.transform.pos[0], me.transform.pos[1]] : [M.box[0] + M.side / 2, M.box[1] + M.side / 2]; }
    read();
    if (on) rt.open('map'); else rt.close();
    window.__mojManaOpen = on ? 'map' : null; window.__mojMenuOpen = on; window.__mojFreeze = on;
  }
  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'KeyM' && !ev.repeat) { ev.preventDefault(); show(!open); return; }
    // (in play, P pins the place she looks at, or lifts its pin)
    if (!open && M.pins && PN.spot && ev.code === 'KeyP' && !ev.repeat && !window.__mojMenuOpen) { ev.preventDefault(); ev.stopImmediatePropagation(); pinAt(PN.spot[0], PN.spot[1]); return; }
    if (!open) return;
    if (ev.code === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); show(false); }
    else if (ev.code === 'KeyV' && !ev.repeat) { ev.preventDefault(); ev.stopImmediatePropagation(); vi = (vi + 1) % M.views.length; sig = ''; read(); }
    else if (ev.code === 'Equal' || ev.code === 'NumpadAdd') { ev.preventDefault(); zoom = Math.min(8, zoom * 1.5); sig = ''; read(); }
    else if (ev.code === 'Minus' || ev.code === 'NumpadSubtract') { ev.preventDefault(); zoom = Math.max(1, zoom / 1.5); sig = ''; read(); }
    else if (M.pins && PN.cursor && /^Arrow(Up|Down|Left|Right)$/.test(ev.code)) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      const d = PN.step / zoom, v = { ArrowUp: [0, d], ArrowDown: [0, -d], ArrowLeft: [-d, 0], ArrowRight: [d, 0] }[ev.code];
      PN.cursor = [Math.min(M.box[0] + M.side, Math.max(M.box[0], PN.cursor[0] + v[0])), Math.min(M.box[1] + M.side, Math.max(M.box[1], PN.cursor[1] + v[1]))]; sig = ''; read();
    } else if (M.pins && PN.cursor && (ev.code === 'KeyP' || ev.code === 'Enter') && !ev.repeat) { ev.preventDefault(); ev.stopImmediatePropagation(); pinAt(PN.cursor[0], PN.cursor[1]); }
  }, true);
  (function tick() { requestAnimationFrame(tick); const now = performance.now(); if (now - last < 110) return; last = now; read(); })();
  return { state: S, rt, open: () => show(true), close: () => show(false), isOpen: () => open, view: () => M.views[vi], turn: () => { vi = (vi + 1) % M.views.length; sig = ''; read(); }, pins: () => PN.list.map((q) => q.slice()), pin: (x, y) => pinAt(x, y), spotted: () => (PN.spot ? { at: PN.spot.slice(), say: S.map.spot } : null) };
}

/** The page's script ('' for none). `theme`: the look the level's HUD wears. */
export function mapScript(M, theme = null, { shared = null } = {}) {
  if (!M || !Array.isArray(M.shapes) || !Array.isArray(M.views) || !M.views.length) return '';
  const spec = mapSpec(M);
  manaUi.readSpec(spec);
  return `
// THE MAP (scene/channels/map-channel.js): a radar in the corner and the map on M, mana-ui's; its ground gameworld/city-map.js
window.__mojMap = (${mapPage.toString()})(${json(M)}, ${shared || manaUiSource()}, ${json(spec)}, ${json(`${shared ? '' : `${manaCss()}\n${themeCss(theme ?? 'greybox')}\n`}${MAP_CSS}${M.names ? NAMES_CSS : ''}${M.foes && M.corner ? ONE_RADAR_CSS : ''}`)});
`;
}
