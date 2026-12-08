/**
 * A BUILDING'S PLAN, CORRIDOR AND CORE (era/programs.js `shape: 'core'`): the packer a building's use takes where a
 * house's takes the parent-seated tree. A CORE (its stair, the storeys' one way up) and WINGS off it, each a CORRIDOR
 * with rooms a bay wide along one side (single-loaded: the corridor's other side the outside wall) or both
 * (double-loaded); the wings laid as an I, an L, a T or a U; a LOBBY in front of the core holding the way in; and an
 * ANNEX (a use's tall room: a warehouse's shed, a lab's instrument bay) at the first wing's far end, on the ground
 * storey, nothing over it. Every storey above the ground is the same plate (a typical floor), so each room upstairs
 * stands over its twin below by construction (era/storeys.js).
 *
 *   CORE   the core's size, the corridor's width, a room's depth: a core 10 × 12 (its stair finds a wall clear of the
 *          doorways: the wings meet it along its front band and its back corner), a corridor wide enough for the kit's
 *          doorway at its end, a room 6 m deep and a bay (the kit's, 6 m) wide
 *   planCore(P, program, kit, rnd) → { rooms, links, ways, entry, goal, findings, under? }   rooms with `storey`; ids
 *          by storey and number (`office-203`: storey 2, the third room), corridors `corridor-2a`, cores `core-2`, the
 *          goal its role alone (`boardroom`)
 *
 * SHUT (`program.shut: true`, opt-in): the annex walled off from the building, no doorway from its corridor; its own
 * ways out its only ones (a sea pen's gate), so a level played in it never enters the building behind its wall.
 *
 * A BASEMENT (`program.basement: true`): a storey under the ground one, every storey above it lifted one (storeys stack
 * from 0, era/storeys.js, so the basement is storey 0 and the building stands with storey 1 at its ground). It is the
 * ground plate's twin room for room, so every ground room stands over one: under the lobby a CONCOURSE, under the core
 * its stair's `core-0` (climbing to `core-1`), under each corridor its own (`corridor-0a`), under each wing room a store
 * (`store-001`), under an annex its undercroft; their doorways the ground's. `basement: { hall: <metres> }` makes that
 * undercroft a hall that high, so the whole storey is lodged that much deeper under the ground (its other rooms keep
 * their height). The core's stair does not climb that far in its shaft: no flight is laid to it, and what joins it is
 * its level's (a lift, a stairwell's door). `basement: { lift: true | { w?, d?, at? } | [{ w?, d?, at? }, …] }` asks for the lift (or
 * several, each its own opening: a sea pen's basin and a platform's well): an opening
 * through the floor between the annex and the hall under it, for a deck that travels it (era/storeys.js; the deck is
 * the level's, a moving thing). `under.ports` names the basement's walls
 * that face out, where a network's passages may leave it (network/): the concourse's front and sides, each basement
 * corridor's far end.
 *
 * DESIGNED AS A FIGHTING MAP (`program.fight`, programs.js FIGHT: each dial opt-in, absent the plan as it was):
 *   rings    a room along a wing opens onto its neighbour on the same side; the first rooms onto the lobby (or the
 *            core, on a building with no stair in it); the lobby a second doorway into the core, at the other end of its
 *            front (the annex is not rung: its corridor's doorway and its gallery are its two ways, and a room's doorway
 *            into it would open a line from the core into the hall)
 *   stagger  of two opposite wings (±x) one leaves the core from its back (the −x, or the +x where a +y wing stands on
 *            the −x side's back), so the core's two side doorways do not face (a single-loaded one keeps its rooms on the
 *            core's side, against its flank); where a wing leaves the core's back (+y), the lobby's doorway stands at the
 *            other end of the core's front
 *   stairs   a STAIR ROOM (`stair-<storey><wing>`) past the far end of each wing with no annex, on every storey, entered
 *            from its corridor near one end and climbed by the building's stair (storeys.js), sized for it: a
 *            switchback's flights and well with a passage beside them, its run with a doorway's floor clear at its foot
 *   gallery  the annex (where it stands taller than two storeys) takes `gallery: { side, from }`: its catwalk on the wall
 *            the wing meets, at the floor of the storey over the ground, opening from that storey's corridor (stage.js
 *            planStage opens it, era/bay.js builds the deck, its rail and its stairs)
 *   (cover is the stage's: compose-dress.js layCover)
 *
 * LAID LARGER (`program.scale`, 1 to 2, opt-in; 1 the plan as it was): a third-person camera wants room a walker does
 * not. The rooms' depth and the bays' width, the corridors, the core and the lobby and the annex's floor are laid that
 * many times larger, each storey (and the annex) the square root of it taller, and the core's stair the `hall` profile
 * (construction/circulation.js: wider flights, more floor at its ends and on its landing).
 *
 * Layout in plan: the core at the origin, x to its right, y to its back; the lobby on its front (−y), the way in on the
 * lobby's front. Pure: the dice are the program's.
 */
import { STAIR_PROFILES } from '../construction/circulation.js';

export const CORE = Object.freeze({ w: 10, d: 12, room: 6, bays: [1, 6], storeys: [1, 6], wings: ['I', 'L', 'T', 'U'], loading: ['single', 'double'], deep: 4 });
/** A building designed with room to fight in (programs.js FIGHT `room`): what a storey gains, its corridors' width, and what its core
 *  gains each way so its stair still finds its run up the taller storey (m). */
export const ROOMY = Object.freeze({ rise: 1, corridor: 6, core: Object.freeze([2, 4]) });
const SLAB_M = 0.5;   // a floor's thickness between storeys (storeys.js SLAB)
const PASSAGE = 2.4;  // a stair room's floor beside its stair's well, so the floor round the hole leads on
// the length two boxes ({ x, y, w, d }) share along a common wall (0 when they do not touch)
const sharedOf = (a, b) => {
  const e = 1e-6;
  if (Math.abs(a.x + a.w - b.x) < e || Math.abs(b.x + b.w - a.x) < e) return Math.max(0, Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y));
  if (Math.abs(a.y + a.d - b.y) < e || Math.abs(b.y + b.d - a.y) < e) return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  return 0;
};

// the wings each shape lays: a direction off the core, or an arm turning +y off another wing's far end
const SHAPES = { I: ['+x', '-x'], L: ['+x', '+y'], T: ['+x', '-x', '+y'], U: ['+x', '-x', 'arm:+x', 'arm:-x'] };
const overlaps = (a, b) => a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.y < b.y + b.d - 1e-9 && b.y < a.y + a.d - 1e-9;

export function planCore(P, program, kit, rnd) {
  const C = P.core, g = kit.grid, need = kit.door.width + 2 * kit.door.frame + kit.wall;
  // (every size on the kit's grid: a gothic kit's is not a metre)
  const snap = (v) => +(Math.max(1, Math.round(v / g)) * g).toFixed(6), up = (v) => +(Math.ceil(v / g - 1e-9) * g).toFixed(6);
  // (room, programs.js FIGHT: the corridors ROOMY.corridor wide and every storey ROOMY.rise taller, the lobby with them)
  const roomy = program.fight?.room === true, S = program.scale ?? 1;
  if (!(typeof S === 'number' && S >= 1 && S <= 2)) throw new Error('program: scale is how much larger a building is laid than a walker needs, 1 to 2');
  const tall = (v) => (S === 1 ? v : +(v * Math.sqrt(S)).toFixed(1));
  const cw = up(Math.max((roomy ? ROOMY.corridor : 3) * S, need + 0.4)), D = snap(CORE.room * S), bay = snap((kit.bay ?? CORE.room) * S), CW = snap((CORE.w + (roomy ? ROOMY.core[0] : 0)) * S), CD = snap((CORE.d + (roomy ? ROOMY.core[1] : 0)) * S), LD = snap(P.lobby.d * S);
  const storeys = program.storeys ?? C.storeys, wings = program.wings ?? C.wings, loading = program.loading ?? C.loading, bays = program.bays ?? C.bays;
  if (!(Number.isInteger(storeys) && storeys >= CORE.storeys[0] && storeys <= CORE.storeys[1])) throw new Error(`program: storeys is a whole number, ${CORE.storeys.join(' to ')}`);
  if (!SHAPES[wings]) throw new Error(`program: wings is ${CORE.wings.join(', ')} (the plan's shape round its core)`);
  if (!CORE.loading.includes(loading)) throw new Error(`program: loading is single (rooms on one side of the corridor) or double (both)`);
  if (!(Number.isInteger(bays) && bays >= CORE.bays[0] && bays <= CORE.bays[1])) throw new Error(`program: bays is a wing's length in bays, ${CORE.bays.join(' to ')}`);
  const h = tall(C.h) + (roomy ? ROOMY.rise : 0), rooms = [], links = [], findings = [], off = program.basement ? 1 : 0;
  const free = (b) => !rooms.some((q) => (q.storey ?? 0) === (b.storey ?? 0) && overlaps(b, q));
  const deepHall = program.basement && typeof program.basement === 'object' ? program.basement.hall : undefined;
  // (a LIFT between the annex and its undercroft: a deck's opening through the floor between them, era/storeys.js)
  const liftAsk = program.basement && typeof program.basement === 'object' ? program.basement.lift : undefined;
  const liftOne = (L) => L && typeof L === 'object' && !Array.isArray(L) && Object.keys(L).every((k) => ['w', 'd', 'at'].includes(k));
  if (liftAsk !== undefined && liftAsk !== true && !liftOne(liftAsk) && !(Array.isArray(liftAsk) && liftAsk.length >= 1 && liftAsk.length <= 4 && liftAsk.every(liftOne))) throw new Error('program: basement.lift is true (a deck between the annex and the hall under it), { w?, d?, at?: [u, v] } (its size in metres, where it stands across the hall, 0 to 1 each way), or a list of up to 4 of them (each its own opening)');
  if (program.basement !== undefined && typeof program.basement !== 'boolean' && !(program.basement && typeof program.basement === 'object' && !Array.isArray(program.basement) && Object.keys(program.basement).every((k) => k === 'hall' || k === 'lift') && (deepHall === undefined || (Number.isFinite(deepHall) && deepHall >= 3.5 && deepHall <= 20)))) throw new Error('program: basement is true (a storey under the ground one: a concourse under the lobby, the plate\'s twin), { hall: 3.5 to 20 } (the same, its annex\'s undercroft that many metres high: the storey lodged that much deeper), or false');
  const put = (b) => { rooms.push(b); return b; };
  // (designed as a fighting map: programs.js FIGHT, each dial opt-in; `ring` a doorway that is a dial's, never a tree's)
  const F = program.fight ?? null, ring = (l) => links.push(l);
  const g0 = (v) => +(Math.round(v / g) * g).toFixed(6);
  // (a doorway's middle along a wall [a, b] (the box's edges), as near its `end` (0 the low, 1 the high) as the stage's
  // clearance lets it stand: half a wall, a frame and half a doorway in from that end; a doorway need not sit on the grid)
  const doorAt = (a, b, end) => { const m = kit.wall / 2 + kit.door.frame + kit.door.width / 2 + 0.01; return +(end ? b - m : a + m).toFixed(6); };
  // (stagger: the opposite wing that leaves from the core's back)
  const back = F?.stagger && SHAPES[wings].includes('+x') && SHAPES[wings].includes('-x') ? (SHAPES[wings].includes('+y') ? '+x' : '-x') : null;
  // the corridors of one storey: their boxes and where their rooms go (a side: the box a bay's room fills)
  const plate = [];
  const wingOf = (dir, letter) => {
    const L = +(bays * bay).toFixed(6), y0 = dir === back ? +(CD - cw).toFixed(6) : 0;
    if (dir === '+x') return { letter, box: { x: CW, y: y0, w: L, d: cw }, along: 'x', sides: [{ y: +(y0 + cw).toFixed(6), d: D }, { y: +(y0 - D).toFixed(6), d: D }], end: { x: CW + L, y: y0, side: '+x' } };
    if (dir === '-x') return { letter, box: { x: -L, y: y0, w: L, d: cw }, along: 'x', sides: [{ y: +(y0 + cw).toFixed(6), d: D }, { y: +(y0 - D).toFixed(6), d: D }], end: { x: -L, y: y0, side: '-x' } };
    if (dir === '+y') return { letter, box: { x: 0, y: CD, w: cw, d: L }, along: 'y', sides: [{ x: cw, w: D }, { x: -D, w: D }], end: { x: 0, y: CD + L, side: '+y' } };
    // an arm: up +y off a wing's far end, its corridor against that wing's corridor's back
    const base = plate.find((p) => p.dir === dir.slice(4));
    const x = +(base.dir === '+x' ? base.box.x + base.box.w - cw : base.box.x).toFixed(6), ya = base.box.y ? +(base.box.y + cw).toFixed(6) : cw;
    return { letter, box: { x, y: ya, w: cw, d: L }, along: 'y', sides: [{ x: x + cw, w: D }, { x: x - D, w: D }], joins: base, end: { x, y: base.box.y ? +(ya + L).toFixed(6) : cw + L, side: '+y' } };
  };
  SHAPES[wings].forEach((dir, i) => plate.push({ dir, ...wingOf(dir, 'abcd'[i]) }));
  // the roles along each storey's wings: the near rooms the service ones, the far ones the use's own, the top storey's
  // farthest room the goal
  const R = P.roles;
  let goal = null;
  const flip = rnd() < 0.5;
  // (fight.stairs: a stair room past each wing's far end with no annex, sized for the building's switchback: its two
  // flights and well across with a passage beside them, its approach, flights and landing along with a doorway's floor
  // clear at its foot)
  const SP = S > 1 ? STAIR_PROFILES.hall : STAIR_PROFILES.game, rise = (off ? Math.max(h, 3.5) : h) + SLAB_M, half = Math.ceil(rise / (2 * SP.riser) - 1e-9);
  const stairW = up(2 * SP.width + SP.well + 2 * SP.in + PASSAGE + kit.wall), stairL = up(cw + SP.foot + half * SP.going + SP.landing + 2 * SP.body + 0.4 + kit.wall);
  const stairBox = (W, cor, tries) => {
    const e = W.end, across = W.along === 'x' ? cor.y : cor.x, alongBox = (lo) => (W.along === 'x' ? { x: +(e.side === '+x' ? e.x : e.x - stairW).toFixed(6), y: lo, w: stairW, d: stairL } : { x: lo, y: +e.y.toFixed(6), w: stairL, d: stairW });
    return tries.map((t) => alongBox(+(t ? across + cw - stairL : across).toFixed(6)));
  };
  const stairsOn = F?.stairs && storeys + off > 1 ? new Map() : null;
  for (let s = 0; s < storeys; s++) {
    const n = s + 1, at = (b) => ({ ...b, h, ...(s + off ? { storey: s + off } : {}) });
    // (the lobby first: the plan's first room is its way in)
    if (!s) put({ id: 'lobby', x: 0, y: -LD, w: CW, d: LD, h: tall(P.lobby.h ?? C.h) + (roomy ? ROOMY.rise : 0), ...(off ? { storey: off } : {}) });
    const core = put(at({ id: `core-${n}`, x: 0, y: 0, w: CW, d: CD }));
    // (stagger, a wing off the core's back: the lobby's doorway to the far end of the core's front from it)
    const lobbyAt = !s && F?.stagger && SHAPES[wings].includes('+y') ? doorAt(0, CW, 1) : null;
    links.push({ from: s ? `core-${s}` : 'lobby', to: core.id, ...(lobbyAt !== null ? { along: lobbyAt, alongX: true } : {}) });
    // the corridors first (an arm claims its corner before the wing's rooms fill it), then each wing's rooms
    const cors = [];
    for (const W of plate) {
      const cor = at({ id: `corridor-${n}${W.letter}`, ...W.box });
      if (!free(cor)) { findings.push({ id: 'unseated', room: cor.id, says: `the ${W.dir} wing's corridor meets another; dropped` }); continue; }
      put(cor); cors.push([W, cor]);
      links.push({ from: W.joins ? `corridor-${n}${W.joins.letter}` : core.id, to: cor.id });
    }
    let k = 0, far = null;
    // (rings: the hubs a wing's first room may open onto, the lobby, or the core where no stair stands in it)
    const hubs = [...(!s ? [rooms.find((q) => q.id === 'lobby')] : []), ...(storeys === 1 && !off ? [core] : [])];
    for (const [W, cor] of cors) {
      // (a single-loaded wing off the core's back keeps its rooms on the core's side, against its flank)
      const sides = loading === 'double' ? W.sides : W.dir === back ? W.sides.slice(1) : W.sides.slice(0, 1), prev = new Map();
      for (let b = 0; b < bays; b++) for (const [si, S] of sides.entries()) {
        // (bays counted out from the core: a −x wing's first bay is its last in x)
        const bx = +(W.dir === '-x' ? W.box.x + (bays - 1 - b) * bay : W.box.x + b * bay).toFixed(6);
        const box = W.along === 'x' ? { x: bx, y: S.y, w: bay, d: S.d } : { x: S.x, y: +(W.box.y + b * bay).toFixed(6), w: S.w, d: bay };
        const near = flip ? si === 1 : si === 0, role = b === bays - 1 && si === 0 ? R.far : b === 0 && near ? R.near : b === 0 ? R.second : R.room;
        const r = at({ id: `${role}-${n}${String(++k).padStart(2, '0')}`, ...box });
        if (!free(r)) continue;
        put(r); links.push({ from: cor.id, to: r.id });
        if (role === R.far) far = r;
        if (F?.rings) {
          // (onto its neighbour on the same side; the first onto a hub it stands against)
          // (the doorways between neighbours at either end of their wall by turns, so no line runs room to room down
          // the wing)
          const p = prev.get(si);
          // (a building with vents, vents.js, keeps its rooms' back walls for the duct: the doorways by turns at the
          // corridor's end of the wall and at its middle)
          if (p && sharedOf(p, r) >= need) {
            const lo = W.along === 'x' ? r.y : r.x, hi = lo + (W.along === 'x' ? r.d : r.w);
            const front = (W.along === 'x' ? cor.y + cor.d / 2 : cor.x + cor.w / 2) > (lo + hi) / 2;
            ring({ from: p.id, to: r.id, along: program.vents ? (b % 2 ? doorAt(lo, hi, front) : +((lo + hi) / 2).toFixed(6)) : doorAt(lo, hi, b % 2), alongX: W.along !== 'x' });
          }
          if (b === 0) { const hub = hubs.find((q) => q && sharedOf(q, r) >= need); if (hub) ring({ from: hub.id, to: r.id }); }
          prev.set(si, r);
        }
      }
    }
    // (rings: the lobby's second doorway into the core where no front room rings it, at the other end of its front, or
    // its middle where stagger set the first at an end)
    if (!s && F?.rings && !links.some((l) => (l.from === 'lobby' || l.to === 'lobby') && !/^core-/.test(l.from === 'lobby' ? l.to : l.from)))
      ring({ from: core.id, to: 'lobby', along: lobbyAt !== null ? g0(CW / 2) : doorAt(0, CW, 0), alongX: true });
    // (fight.stairs: each wing's stair room, its place found on the ground and kept up every storey)
    if (stairsOn) for (const [W, cor] of cors) {
      if (P.annex && W === plate[0]) continue;
      if (!s) { const box = stairBox(W, cor, [0, 1]).find((bx) => free(at({ ...bx }))); stairsOn.set(W.letter, box ?? null); if (!box) findings.push({ id: 'fight', says: `the ${W.dir} wing's second stair finds no ground past its end` }); }
      const box = stairsOn.get(W.letter);
      if (!box || !free(at({ ...box }))) continue;
      const st = put(at({ id: `stair-${n}${W.letter}`, ...box }));
      links.push({ from: cor.id, to: st.id });
      if (s) links.push({ from: `stair-${s}${W.letter}`, to: st.id });
    }
    // the top storey's farthest room (its last wing's last bay) is the goal
    if (s === storeys - 1 && far) {
      const old = far.id;
      goal = far.id = R.goal;
      for (const l of links) { if (l.to === old) l.to = goal; if (l.from === old) l.from = goal; }
    }
  }
  if (!goal) findings.push({ id: 'no-goal', says: `no wing reached a ${R.far} on the top storey: the level's goal falls to the deepest room` });
  // the annex: the use's tall room at the first wing's far end, on the ground, nothing over it; its own ways out
  const ways = [{ room: 'lobby', side: '-y' }];
  if (P.annex) {
    const A = { ...P.annex, w: snap(P.annex.w * S), d: snap(P.annex.d * S), h: tall(P.annex.h) }, W = plate[0], e = W.end, y = W.along === 'x' ? e.y + cw / 2 - A.d / 2 : e.y;
    const box = { id: A.role, x: +(e.side === '+x' ? e.x : e.side === '-x' ? e.x - A.w : Math.round((e.x + cw / 2 - A.w / 2) / g) * g).toFixed(6), y: +(Math.round(y / g) * g).toFixed(6), w: A.w, d: A.d, h: A.h, ...(off ? { storey: off } : {}) };
    if (free(box)) {
      // (shut: no doorway from the corridor, the annex walled off from the building, played alone by its own ways out)
      put(box); if (program.shut !== true) links.push({ from: `corridor-1${W.letter}`, to: box.id });
      for (const side of A.ways ?? []) ways.push({ room: box.id, side });
      // (gallery: its catwalk on the wall the wing meets, at the floor of the storey over the ground, entered from that
      // storey's corridor; a hall no taller than two storeys has no gallery to overlook it from)
      if (F?.gallery) {
        const from = `corridor-2${W.letter}`, side = { '+x': '-x', '-x': '+x', '+y': '-y', '-y': '+y' }[e.side];
        if (!rooms.some((q) => q.id === from)) findings.push({ id: 'fight', says: `the ${A.role} has no storey over the ground beside it to overlook it from: no gallery` });
        else if (A.h < 2 * h + SLAB_M) findings.push({ id: 'fight', says: `the ${A.role} stands ${A.h} m, no taller than two storeys: no gallery` });
        else box.gallery = { side, from };
      }
    } else findings.push({ id: 'unseated', room: A.role, says: `the ${A.role} finds no ground at the ${W.dir} wing's end` });
  }
  if (F?.gallery && !P.annex) findings.push({ id: 'fight', says: 'a building with no tall annex has no hall to lay a gallery round' });
  // the basement: the ground plate's twin, room for room, under it; the ground's doorways its own, and the stair up
  let under = null;
  if (off) {
    const ground = rooms.filter((r) => (r.storey ?? 0) === off), twin = new Map(), bh = Math.max(h, 3.5);
    let k = 0;
    for (const r of ground) {
      const id = r.id === 'lobby' ? 'concourse' : r.id === 'core-1' ? 'core-0' : /^corridor-1/.test(r.id) ? r.id.replace(/^corridor-1/, 'corridor-0') : r.id === P.annex?.role ? `${r.id}-under` : `${P.roles.basement ?? 'store'}-0${String(++k).padStart(2, '0')}`;
      twin.set(r.id, id);
      rooms.push({ id, x: r.x, y: r.y, w: r.w, d: r.d, h: deepHall !== undefined && r.id === P.annex?.role ? Math.max(bh, deepHall) : bh });
    }
    for (const l of [...links]) if (twin.has(l.from) && twin.has(l.to)) links.push({ ...l, from: twin.get(l.from), to: twin.get(l.to) });
    // (a storey lodged deeper than a storey's own height is past what the core's stair climbs in its shaft: no flight is
    // laid, and it is reached as its level joins it, by a lift or a stairwell's door)
    if (deepHall !== undefined && deepHall > bh) findings.push({ id: 'deep-floor', room: 'core-0', says: `floor 0 is lodged ${deepHall} m down: the core's stair does not reach it (a lift or a stairwell's door joins it)` });
    else links.unshift({ from: 'core-0', to: 'core-1' });
    // (its walls that face out: the concourse's front and sides, each corridor's far end where no annex stands)
    const ports = [{ room: 'concourse', side: '-y' }, { room: 'concourse', side: '-x' }, { room: 'concourse', side: '+x' }];
    for (const W of plate) if (twin.has(`corridor-1${W.letter}`) && !(P.annex && W === plate[0] && rooms.some((r) => r.id === `${P.annex.role}-under`))) ports.push({ room: `corridor-0${W.letter}`, side: W.end.side });
    if (P.annex && rooms.some((r) => r.id === `${P.annex.role}-under`)) for (const side of P.annex.ways ?? []) ports.push({ room: `${P.annex.role}-under`, side });
    // (a wall faces out only where no basement room stands against it: a double-loaded wing's front rooms flank the
    // lobby, so its concourse's sides are theirs)
    const base = rooms.filter((r) => !r.storey), byId = new Map(base.map((r) => [r.id, r]));
    const against = (r, side) => base.some((o) => {
      if (o === r) return false;
      const line = side === '-y' ? r.y : side === '+y' ? r.y + r.d : side === '-x' ? r.x : r.x + r.w, oLine = side === '-y' ? o.y + o.d : side === '+y' ? o.y : side === '-x' ? o.x + o.w : o.x;
      if (Math.abs(line - oLine) > 1e-6) return false;
      return side.endsWith('y') ? o.x < r.x + r.w - 1e-6 && o.x + o.w > r.x + 1e-6 : o.y < r.y + r.d - 1e-6 && o.y + o.d > r.y + 1e-6;
    });
    under = { ports: ports.filter((p) => byId.has(p.room) && !against(byId.get(p.room), p.side)), concourse: 'concourse' };
  }
  // every room reached from the way in, and none too many doors from the core's stair
  const adj = new Map(rooms.map((r) => [r.id, []]));
  for (const l of links) { adj.get(l.from)?.push(l.to); adj.get(l.to)?.push(l.from); }
  const depth = new Map([['lobby', 0]]), q = ['lobby'];
  while (q.length) { const id = q.shift(); for (const o of adj.get(id) ?? []) if (!depth.has(o)) { depth.set(o, depth.get(id) + 1); q.push(o); } }
  const walled = (r) => program.shut === true && P.annex && (r.id === P.annex.role || r.id === `${P.annex.role}-under`);
  for (const r of rooms) if (!depth.has(r.id) && !walled(r)) findings.push({ id: 'unreached', room: r.id, says: `no doorway reaches the ${r.id}` });
  const coreDepth = (r) => depth.get(r.id) - depth.get(`core-${(r.storey ?? 0) - off + 1}`);
  for (const r of rooms) if (depth.has(r.id) && r.id.indexOf('core-') !== 0 && r.id !== 'lobby' && (r.storey ?? 0) >= off && coreDepth(r) > CORE.deep) findings.push({ id: 'deep', room: r.id, says: `the ${r.id} is ${coreDepth(r)} doors from the stair` });
  // (the goal's doorway last: a kit seats its set piece in the walk's last room)
  const ordered = goal ? [...links.filter((l) => l.to !== goal), ...links.filter((l) => l.to === goal)] : links;
  const lifts = liftAsk && P.annex && rooms.some((r) => r.id === `${P.annex.role}-under`) ? (Array.isArray(liftAsk) ? liftAsk : [liftAsk]).map((L) => ({ lower: `${P.annex.role}-under`, upper: P.annex.role, ...(L === true ? {} : L) })) : null;
  if (liftAsk && !lifts) findings.push({ id: 'no-lift', says: 'a lift stands between an annex and the hall under it: this building has no annex' });
  return { rooms, links: ordered, ways, entry: 'lobby', goal, findings, plan: { storeys, wings, loading, bays, corridor: cw, ...(off ? { basement: true } : {}), ...(F ? { fight: Object.keys(F).filter((k) => F[k]) } : {}) }, ...(under ? { under } : {}), ...(lifts ? { lifts } : {}) };
}
