/**
 * THE INFILTRATION LEVEL — a stealth action game's level as a designed game lays it (`levels.<id>.infiltration`,
 * world.js; levels.js lays it as one stage): the operative of the infiltration yard (infiltration-room.js: the run, the
 * crouch and the crawl, the takedown, the fists and the sleep dart, the dive, the ledge, the weapon menu), on a ground of
 * its own, its cover laid, its guards on their rounds with the garrison's alarm, its tasks done in order. Being seen is
 * never a fail: it raises the alarm, and the way out of it is to hide until it dies down (alarm.js). Played as any
 * designed level is, so the game's screens, its saves, its script and its results reach it.
 *
 *   levels.<id>.infiltration: {
 *     ground?   { half?: 20 }   the greybox floor, a square `half` metres each way of its middle, walled
 *     start     [x, y], heading? (degrees, 90: up the floor)    where the operative stands
 *     exit      [x, y] | { at, radius?, text? }                  the way on: reached, the level is won
 *     cover?    [{ id, at: [x, y], size: [w, d, h] }]            boxes to hide behind (under 0.7 m a body lying, about a
 *               metre a crouch), each a collider and a box drawn
 *     guards?   [{ id, kind: 'patrol', at, to, speed?, cone?, range?, look? } | { id, kind: 'post', at, facing, cone?,
 *               range? }]   a patrol walks from `at` to `to` and back; a post stands at `at` looking toward `facing`;
 *               `cone` its sight's half-angle (radians, 0.6), `range` its reach (14 m), `look: { secs }` a patrol that
 *               looks all the way round at each end
 *     alarm?    the garrison's numbers over the yard's (alarm.js: confirm, radio, found, detected, vigilant, sweep, every)
 *     backup?   { count, from: [x, y] }   bodies sent at a call that goes through, gone again when it dies down
 *     tasks?    [{ reach: [x, y], radius?, text? } | { take: [x, y], radius?, text? } | { act: '<bus event>', text? }]
 *               done in order before the exit (an act: a scene's end, `scene-end:<id>`; a terminal's insert)
 *   }
 *
 *   INFILTRATION                       the numbers: the floor's half, a guard's sight, a patrol's pace, a reach's radius
 *   readInfiltration(v, at?)           → the level's words read (throws, teaching)
 *   infiltrationStage(G, P)            → its stage manifest: the floor, its walls and its cover
 *   infiltrationEnds(P)                → { spawn, heading, exit, exitFrom, beats, planar } (levels.js reads a stage's ends)
 *   infiltrationMechanics(P)           → the level's mechanics: its tasks and the exit on the objectives mechanic
 *   reflexMoment(P)       → the world clock's moment a level's `alarm.reflex` lays, or null
 *   infiltrationCast(G, P, { refs?, stunt?, moves? }) → { figures, entities, camera, events, fxStyle, figureGrade, castLight, legend }
 *     moves   the made hero's own clips for its moves, where it was made with them (none, the yard's fallbacks):
 *             { vault?, roll?, climb?, toss?: '<clip>', crouch?: { idle, walk }, prone?: { idle, crawl }, stunt?: true }
 *             (stunt: made with the ledge's own poses, its hang and its shimmy played from them)
 *                                       the operative at its start and each guard on its round, the backup asleep
 *   INFILTRATION_TASK                  the objectives mechanic's id (its task var, `objectives.js` objectiveNames)
 *
 * Pure, no dice.
 */
import { infiltrationRoom, INFILTRATION_LEGEND } from './infiltration-room.js';
import { floorOf } from './practice-room.js';
import { shipDeck } from './ship-deck.js';
import { seaPen, SEA_PEN } from './sea-pen.js';
import { cliffYard } from './cliff-yard.js';
import { siteOf } from './infiltration-site.js';
import { buildingOf } from './infiltration-building.js';
import { MECHA_ARCHETYPES } from '../mecha-shelf/index.js';
import { gaitOf } from '../mecha-shelf/mecha-gait.js';
import { rowOfHandle } from '../vehicle-registry/roster.js';
import { MECHA_PALETTES } from '../mecha-shelf/mecha-common.js';
import { mechaFootprint } from '../mecha-shelf/mecha-figure.js';
import { CRAFT_ARCHETYPES, craftFootprint } from '../craft-shelf/index.js';
// a machine's framing: its reach at most (a submarine framed whole would put the camera outside any hall), its look point
// that share of its height; a rigged frame's fold the seconds it takes
const MACHINE = Object.freeze({ reach: 12, aim: 0.55, fold: 3 });
import { cloudBand } from '../matte-paint/sky.js';
import { pieceFaces } from './stealth-dress.js';
import { bakeStageLight } from '../era/stage.js';
import { resolveProps } from '../era/compose-lay.js';
import { INFILTRATION, readInfiltration } from './infiltration-words.js';

export const INFILTRATION_TASK = 'obj';
const r2 = (v) => Math.round(v * 100) / 100;
export { INFILTRATION, readInfiltration };

// the deck's and the night's values: a ship's grey steel in two tones, its hull darker, its rail lighter; a night's
// floor the same greys dimmed
const DECK = Object.freeze({ steel: ['#5d6266', '#565b5f'], hull: '#30363b', rail: '#7a8086', side: 3.2, sea: -3, cell: 2 });
const NIGHT = Object.freeze({ bg: '#05080d', sky: Object.freeze({ zenith: [6, 10, 18], horizon: [24, 32, 44], day: 0, stars: 0.6, seed: 7 }), dim: 0.55, ambient: Object.freeze([0.42, 0.46, 0.56]),
  // (an open night: a low moon over the sea behind thin cloud, the cloud band painted round the dome, matte-paint/sky.js;
  // the sea's haze. `moon` the dome's: u across the front sky, h its height)
  moon: Object.freeze({ u: 0.64, h: 0.32, phase: 0.82 }), clouds: Object.freeze({ kind: 'fair', cover: 0.45, seed: 7 }), haze: Object.freeze({ color: '#18202c', density: 0.0055 }) });
// (a textured face's light by day where nothing lights it: the open air)
const DAY_AMBIENT = Object.freeze([0.9, 0.9, 0.9]);
const quad = (a, b, c, d, fill, group, two = false) => ({ corners: [a, b, c, d], fill, group, ...(two ? { doubleSided: true } : {}) });
const dimmed = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// a box's faces (its top and four sides) from z0 to z1, and (where it is walked against) its collider
function boxOf(x0, x1, y0, y1, z0, z1, fill, group) {
  return [quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], fill, group, true),
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], fill, group, true), quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], fill, group, true),
    quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], fill, group, true), quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], fill, group, true),
    ...(z0 > 0 ? [quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], fill, group, true)] : [])];
}

/** The stage: the floor walled round (or a ship's deck railed round over its sea), the cover's boxes on it (each a
 *  collider a body hides behind, or crawls under where it is raised), the scenery seen beyond it. */
// (every place a level names held to its ground, each time a level is laid: a ship's walk inside its rail, a pen's quays)
function placesOn(P, inside, off, guards = false) {
  const on = (p, w) => { if (!inside(p[0], p[1])) throw new Error(`infiltration${w} is off ${off}`); };
  on(P.start, '.start');
  P.tasks.forEach((t, i) => t.at && on(t.at, `.tasks[${i}]`));
  if (P.exit) on(P.exit.at, '.exit.at');
  P.cover.forEach((c, i) => on(c.at, `.cover[${i}].at`));
  if (guards) P.guards.forEach((g, i) => { if (!(g.z > 0)) on(g.at, `.guards[${i}].at`); });
}
// (a ship's deck, built once a ship and a speed: its build is the slow part)
const SHIPS = new Map();
function shipOf(P) {
  const key = `${P.ship.word}|${P.ship.speed}|${!!P.night}`;
  if (!SHIPS.has(key)) {
    SHIPS.set(key, shipDeck(P.ship.word, { speed: P.ship.speed, night: !!P.night, ...(P.night ? { sky: NIGHT.sky } : {}) }));
    if (SHIPS.size > 4) SHIPS.delete(SHIPS.keys().next().value);
  }
  const S = SHIPS.get(key);
  placesOn(P, S.inside, `the ${S.label}'s deck (its walk runs ${S.y0} to ${S.yEnd} m along, ${S.halfAt(0).toFixed(1)} m each side amidships)`);
  return S;
}

// (a sea pen, built once a ship: the pen and its ship's build are the slow part; every place the level names on a quay)
const PENS = new Map();
function penOf(P) {
  const key = `${P.pen.ship}|${!!P.night}`;
  if (!PENS.has(key)) {
    PENS.set(key, seaPen({ ship: P.pen.ship, night: !!P.night, ...(P.night ? { sky: NIGHT.sky } : {}) }));
    if (PENS.size > 4) PENS.delete(PENS.keys().next().value);
  }
  const S = PENS.get(key);
  placesOn(P, S.inside, `the sea pen's quays (the west quay ${S.bounds.W} to ${-S.bounds.bx} m across, the head quay ${S.bounds.by1} to ${S.bounds.H} m along)`, true);
  return S;
}

// (a SHIP MOORED on a site, ground.site.ship: the ship's deck at the apron's floor, the boat water under it at its
// waterline on a swell a third as tall as the open sea's; built once a ship, as a pen's was; in a building, its hall's
// second opening kept dry, `dry` [x0, y0, x1, y1]: a platform's well over the undercroft is not the basin)
const MOORED = Object.freeze({ swell: 0.35 });
function siteShipOf(P) {
  const W = P.site?.ship ?? P.building?.ship; if (!W) return null;
  const gw = (g) => ({ side: g.side === 'port' ? -1 : 1, at: g.at, reach: g.reach }), gangway = Array.isArray(W.gangway) ? W.gangway.map(gw) : W.gangway ? gw(W.gangway) : null;
  const T = P._site ?? (P.site ? siteOf(P) : buildingOf(P)), D = shipDeck(W.vehicle, { speed: 0, night: !!P.night, ...(P.night ? { sky: NIGHT.sky } : {}), ...(gangway ? { gangway } : {}), ...(W.wear ? { wear: W.wear } : {}) }), at = T.world(W.at);
  const heading = T.heading(W.heading ?? Math.PI / 2);
  // (its deck walked: the shelf's walk, rails, house and gangway carried from the ship's frame onto the land, a quarter turn
  // at a time, as its boxes stay boxes; its deck at the floor)
  const q = Math.round((heading - Math.PI / 2) / (Math.PI / 2));
  if (Math.abs(heading - Math.PI / 2 - q * Math.PI / 2) > 1e-3) throw new Error('infiltration.ground.site.ship.heading: a moored ship lies along one of its frame\'s axes (a quarter turn)');
  const c = Math.round(Math.cos(q * Math.PI / 2)), s = Math.round(Math.sin(q * Math.PI / 2)), on = (p) => [r2(at[0] + p[0] * c - p[1] * s), r2(at[1] + p[0] * s + p[1] * c), r2(T.floor + p[2])];
  const box = (b) => { const a = on(b.min), z = on(b.max); return { ...b, min: [Math.min(a[0], z[0]), Math.min(a[1], z[1]), a[2]], max: [Math.max(a[0], z[0]), Math.max(a[1], z[1]), z[2]] }; };
  // (and its cargo on its deck, laid as a deck level's cover is: a piece of the kit where it names one, else a box)
  const cf = [], cc = [];
  for (const c of W.cargo ?? []) {
    const [x, y] = c.at, [w, d, h] = c.size, z0 = c.z ?? 0, x0 = r2(x - w / 2), x1 = r2(x + w / 2), y0 = r2(y - d / 2), y1 = r2(y + d / 2);
    if (c.piece) cf.push(...pieceFaces(c.piece, { x0, x1, y0, y1, z0, h }, { colour: c.colour ?? null, group: `cargo:${c.id}` }));
    else cf.push(...boxOf(x0, x1, y0, y1, z0, r2(z0 + h), dimmed(c.colour ?? '#6d6f74', P.night ? NIGHT.dim : 1), `cargo:${c.id}`));
    cc.push({ min: [x0, y0, z0], max: [x1, y1, r2(z0 + h)], ...(z0 > 0 ? { hold: false } : {}), of: `cargo:${c.id}` });
  }
  const deck = { faces: [...D.faces, ...cf].map((f) => ({ ...f, corners: f.corners.map(on) })), colliders: [...D.colliders, ...cc].map(box) };
  // (the figure stood from its keel: its deck `deckZ` over it, so the keel that far under the floor; ship-deck.js `at`)
  return { figure: D.figure, at: [at[0], at[1], r2(T.floor + D.at[2])], heading, deck,
    shipSea: { at, heading,
      ...(P.building?.harbor ? { harbor: { ...(P.building.cargoBay ? { cargoBay: P.building.cargoBay } : {}), vessel: W.vehicle, seed: P.building.seed ?? 1, floor: T.floor, opening: T.opening, cargo: W.cargo || [] } } : {}),
      speed: 0, z: r2(T.floor + D.seaZ), ...(T.wells ? { dry: T.wells[0] } : {}), sea: { ...D.sea, swell: D.sea.swell.map((w) => ({ ...w, amp: Math.round(w.amp * MOORED.swell * 1000) / 1000 })) } } };
}
// A GANGWAY'S FOOT KEPT CLEAR: a built stage's dressing (compose-dress.js, laid once as its `props`: compose-lay.js)
// leaves out what stands where a moored ship's gangway comes down onto the quay, LANDING metres out from its end and to
// either side of it, so the way off the ship is a way and not a climb. A stage with props of its own, none, or no
// gangway, as it was.
export const LANDING = Object.freeze({ out: 4.5, side: 2.5 });
function landingClear(recipe, deck) {
  const G = (deck?.colliders ?? []).filter((c) => c.of === 'ship:gangway');
  if (!G.length || !recipe || recipe.kind !== 'stage' || recipe.compose === undefined || recipe.props !== undefined) return recipe;
  const rails = deck.colliders.filter((c) => c.of === 'ship:rail');
  // (a gangway over each side: each one's foot its own, the two told apart by which side of the ship's middle they stand)
  const span = (k) => (rails.length ? Math.max(...rails.map((c) => c.max[k])) - Math.min(...rails.map((c) => c.min[k])) : 0), across = span(0) <= span(1) ? 0 : 1;
  const middle = rails.length ? (Math.min(...rails.map((c) => c.min[across])) + Math.max(...rails.map((c) => c.max[across]))) / 2 : 0;
  const sides = rails.length ? [G.filter((c) => c.min[across] + c.max[across] < 2 * middle), G.filter((c) => c.min[across] + c.max[across] >= 2 * middle)].filter((g) => g.length) : [G];
  const feet = sides.map((g) => {
    const mn = [Math.min(...g.map((c) => c.min[0])), Math.min(...g.map((c) => c.min[1]))], mx = [Math.max(...g.map((c) => c.max[0])), Math.max(...g.map((c) => c.max[1]))];
    // (its long axis runs out from the ship: the end farther from the deck's rail line is the quay's)
    const X = mx[0] - mn[0] >= mx[1] - mn[1], ax = X ? 0 : 1, sx = 1 - ax;
    const mid = rails.length ? (Math.min(...rails.map((c) => c.min[ax])) + Math.max(...rails.map((c) => c.max[ax]))) / 2 : (mn[ax] + mx[ax]) / 2;
    const out = Math.abs(mx[ax] - mid) >= Math.abs(mn[ax] - mid) ? 1 : -1, end = out > 0 ? mx[ax] : mn[ax];
    const lo = [0, 0], hi = [0, 0];
    lo[ax] = Math.min(end, end + out * LANDING.out); hi[ax] = Math.max(end, end + out * LANDING.out);
    lo[sx] = mn[sx] - LANDING.side; hi[sx] = mx[sx] + LANDING.side;
    return { lo, hi };
  });
  const props = (resolveProps(recipe).props ?? []).filter((it) => !(it.at && feet.some(({ lo, hi }) => it.at[0] >= lo[0] && it.at[0] <= hi[0] && it.at[1] >= lo[1] && it.at[1] <= hi[1])));
  return { ...recipe, props };
}
const SITE_SHIPS = new WeakMap();
const siteShip = (P) => { if (!SITE_SHIPS.has(P)) SITE_SHIPS.set(P, siteShipOf(P)); return SITE_SHIPS.get(P); };

// (a cliff yard, built once: every place the level names on its apron, off its buildings; a raised guard on its own)
let YARD = null;
function yardOf(P) {
  if (!YARD) YARD = cliffYard({ night: !!P.night });
  placesOn(P, YARD.inside, `the cliff yard's apron (inside its fence, off its buildings: ${YARD.bounds.x0} to ${YARD.bounds.x1} m across, ${YARD.bounds.y0} to ${YARD.bounds.y1} m in from the cliff)`, true);
  return YARD;
}
// (a BUILT ground, the sea pen's or the yard's: its own faces, colliders, lamps, night and marks)
const builtOf = (P) => (P.pen ? penOf(P) : P.yard ? yardOf(P) : null);

// (a SITE's words carried onto its land once, infiltration-site.js: every place from the main building's door to the
// world, the heading turned as the land turns it, and the apron's floor the height the level stands at; any other
// ground's words as they are, its floor 0)
const LANDED = new WeakMap();
function onLand(P) {
  if (!P.site && !P.building) return P;
  if (LANDED.has(P)) return LANDED.get(P);
  // (a building's places from the middle of its hall, on its floor: infiltration-building.js)
  const T = P.site ? siteOf(P) : buildingOf(P), w = (p) => (p ? T.world(p) : p);
  const L = { ...P, floor: T.floor, heading: T.heading(P.heading), start: w(P.start), _site: T,
    tasks: P.tasks.map((t) => (t.at ? { ...t, at: w(t.at) } : t)), ...(P.exit ? { exit: { ...P.exit, at: w(P.exit.at) } } : {}),
    guards: P.guards.map((g) => ({ ...g, at: w(g.at), ...(g.to ? { to: w(g.to) } : {}), ...(g.facing ? { facing: w(g.facing) } : {}) })),
    ...(P.lying ? { lying: P.lying.map((b) => ({ ...b, at: w(b.at) })) } : {}),
    ...(P.things ? { things: P.things.map((b) => ({ ...b, at: w(b.at) })) } : {}),
    ...(P.machines ? { machines: P.machines.map((b) => ({ ...b, at: w(b.at) })) } : {}),
    ...(P.backup ? { backup: { ...P.backup, from: w(P.backup.from) } } : {}),
    ...(P.marks ? { marks: P.marks.map((m) => ({ ...m, at: [...w(m.at.slice(0, 2)), (m.at[2] ?? 0) + T.floor] })) } : {}) };
  LANDED.set(P, L);
  return L;
}

export function infiltrationStage(G, P0) {
  const P = onLand(P0);
  // (A SITE: the geocube's own recipe, built by it; nothing of ours drawn)
  // (a ship seen and never walked, `walked: false`: its sea under it, no deck laid on the stage: a scene takes it away whole)
  if (P.site || P.building) {
    const Sh = siteShip(P), seen = (P.site?.ship ?? P.building?.ship)?.walked === false;
    return { ...landingClear(P._site.recipe, Sh && !seen ? Sh.deck : null), title: 'infiltration', ...(Sh ? { shipSea: Sh.shipSea, ...(seen ? {} : { moored: Sh.deck }) } : {}) };
  }
  const k = P.night ? NIGHT.dim : 1, faces = [], colliders = [];
  const Pn = P.pen ? penOf(P) : null, Bt = builtOf(P);
  const S = P.ship ? shipOf(P) : null;
  if (Bt) {
    // (A SEA PEN: its quays, rails, rock, control room, gantry and door; its ship moored in it, a body of the cast. A CLIFF
    // YARD: its apron, fence, buildings, tower and masts, the cliff and the sea below)
    faces.push(...Bt.faces); colliders.push(...Bt.colliders);
  } else if (S) {
    // (A SHIP: its walk under its own deck, its rail, its house and what stands on it, from the shelf's build; the ship
    // drawn as a body of the cast, infiltrationCast)
    faces.push(...S.faces); colliders.push(...S.colliders);
  } else if (P.deck) {
    const { length, beam, rail } = P.deck, X = beam / 2, Y = length / 2, C = DECK.cell, side = DECK.side;
    // (the deck in cells of steel, its hull's sides down to the water, a rail round its edge: a body is never off it)
    for (let x = -X; x < X - 1e-6; x += C) for (let y = -Y; y < Y - 1e-6; y += C) {
      const x1 = Math.min(X, x + C), y1 = Math.min(Y, y + C), n = Math.round((x + X) / C) + Math.round((y + Y) / C);
      faces.push(quad([r2(x), r2(y), 0], [r2(x1), r2(y), 0], [r2(x1), r2(y1), 0], [r2(x), r2(y1), 0], dimmed(DECK.steel[n % 2], k), 'deck:floor', true));
    }
    const hull = dimmed(DECK.hull, k);
    faces.push(quad([-X, -Y, -side], [X, -Y, -side], [X, -Y, 0], [-X, -Y, 0], hull, 'deck:hull', true), quad([X, Y, -side], [-X, Y, -side], [-X, Y, 0], [X, Y, 0], hull, 'deck:hull', true),
      quad([-X, Y, -side], [-X, -Y, -side], [-X, -Y, 0], [-X, Y, 0], hull, 'deck:hull', true), quad([X, -Y, -side], [X, Y, -side], [X, Y, 0], [X, -Y, 0], hull, 'deck:hull', true));
    // (the rail drawn thin; its collider thick and outboard, deeper than a vault crosses (free-run.js `depth`), so a body
    // run at it is never carried over it or through it in one step)
    const T = 0.12, O = 2, R = dimmed(DECK.rail, k);
    for (const [x0, x1, y0, y1, c] of [[-X, X, -Y, -Y + T, [-X - O, X + O, -Y - O, -Y + T]], [-X, X, Y - T, Y, [-X - O, X + O, Y - T, Y + O]], [-X, -X + T, -Y, Y, [-X - O, -X + T, -Y - O, Y + O]], [X - T, X, -Y, Y, [X - T, X + O, -Y - O, Y + O]]]) {
      faces.push(...boxOf(x0, x1, y0, y1, 0, rail, R, 'deck:rail'));
      colliders.push({ min: [r2(c[0]), r2(c[2]), 0], max: [r2(c[1]), r2(c[3]), rail], hold: false });
    }
  } else {
    const F = floorOf({ half: P.half });
    faces.push(...(k === 1 ? F.faces : F.faces.map((f) => ({ ...f, fill: dimmed(f.fill, k) })))); colliders.push(...F.colliders);
  }
  // (the cover: a box on the floor, or raised off it, a pipe run a body crawls under)
  for (const c of P.cover) {
    const [x, y] = c.at, [w, d, h] = c.size, z0 = c.z ?? 0, x0 = r2(x - w / 2), x1 = r2(x + w / 2), y0 = r2(y - d / 2), y1 = r2(y + d / 2);
    // (a box that stands as a piece, stealth-dress.js: a container, crates, drums, textured and lit as the stage is)
    if (c.piece) faces.push(...pieceFaces(c.piece, { x0, x1, y0, y1, z0, h }, { colour: c.colour ?? null, group: `cover:${c.id}` }));
    else faces.push(...boxOf(x0, x1, y0, y1, z0, r2(z0 + h), dimmed(c.colour ?? '#6d6f74', k), `cover:${c.id}`));
    colliders.push({ min: [x0, y0, z0], max: [x1, y1, r2(z0 + h)], ...(z0 > 0 ? { hold: false } : {}) });
  }
  // (the sea: one plane to the horizon under the deck's edge)
  // (lower than a vault lands, free-run.js: the deck's edge is never a way down to it)
  // (a ship's sea is the boat water, live: shipSea below)
  if (P.sea && !S && !Bt) { const W = 2400, z = DECK.sea; faces.push(quad([-W, -W, z], [W, -W, z], [W, W, z], [-W, W, z], P.sea.colour, 'sea', true)); }
  // (the scenery: seen, never walked; at night its lit faces (a window, a lamp) keep their colour)
  for (const b of P.scenery ?? []) {
    const [x, y, z] = b.at, [w, d, h] = b.size;
    faces.push(...boxOf(r2(x - w / 2), r2(x + w / 2), r2(y - d / 2), r2(y + d / 2), z, r2(z + h), b.lit ?? dimmed(b.colour, k), `scenery:${b.id}`));
  }
  // (the LIGHT on what is textured, era/stage.js bakeStageLight: a sea pen's lamps over its night, else the level's own
  // ambient alone; a flat face keeps its fill)
  if (faces.some((f) => f.tint)) { const lit = bakeStageLight(faces, Bt ? Bt.lamps : [], Bt ? Bt.ambient : P.night ? NIGHT.ambient : DAY_AMBIENT); faces.length = 0; faces.push(...lit); }
  return { kind: 'controllable', title: 'infiltration', bg: P.night ? NIGHT.bg : '#1b1d22', faces, colliders, ...(P.night ? { sky: nightSky(P) } : {}),
    // (an open night's sea haze: the far land, the fortress and the sea softened into the horizon; none under a roof)
    ...(P.night && !P.pen ? { haze: { ...NIGHT.haze } } : {}),
    ...(S ? { shipSea: { at: [0, 0], heading: S.heading, speed: S.speed, z: S.seaZ, sea: S.sea } } : Pn ? { shipSea: Pn.shipSea } : {}),
    // (what no body stands on and no scene's camera is lifted onto: the pen's roof, the scenery seen beyond the play)
    ...(Bt || P.scenery ? { footless: [...(Bt ? Bt.footless : []), ...(P.scenery ? ['scenery:'] : [])] } : {}) };
}

/** Where the level starts and ends (levels.js reads a stage's ends). */
export function infiltrationEnds(P0) {
  const P = onLand(P0), fl = P.floor ?? 0;
  const at3 = (p) => [p[0], p[1], fl];
  // (a level with no exit ends where its last placed task is, else where it starts)
  const last = P.exit?.at ?? [...P.tasks].reverse().find((t) => t.at)?.at ?? P.start;
  return { spawn: at3(P.start), heading: P.heading, exit: at3(last), exitFrom: 'the way on', beats: [{ beat: 'trailhead', at: at3(P.start) }, ...P.tasks.filter((t) => t.at).map((t, k) => ({ beat: `task-${k + 1}`, at: at3(t.at) })), { beat: 'exit', at: at3(last) }], planar: true, ...(P.marks || P.pen || P.yard ? { marks: [...(P.pen || P.yard ? Object.entries(builtOf(P).marks).filter(([id]) => !(P.marks ?? []).some((m) => m.id === id)).map(([id, at]) => ({ id, at: at.slice() })) : []), ...(P.marks ?? []).map((m) => ({ id: m.id, at: m.at.slice() }))] } : {}) };
}

/** The level's mechanics: its tasks in order, the way on the last (objectives.js), each said as a location toast (its
 *  words a place's name, its `where` the line under it), no count of them shown; being seen loses nothing. */
export function infiltrationMechanics(P0) {
  const P = onLand(P0), fl = P.floor ?? 0;
  const tasks = [...P.tasks.map((t, k) => ({ id: `t${k + 1}`, kind: t.kind, text: t.text, ...(t.where ? { where: t.where } : {}), ...(t.at ? { at: [t.at[0], t.at[1], fl], radius: t.radius, planar: true } : { on: t.on }) })),
    ...(P.exit ? [{ id: `t${P.tasks.length + 1}`, kind: 'reach', text: P.exit.text, ...(P.exit.where ? { where: P.exit.where } : {}), at: [P.exit.at[0], P.exit.at[1], fl], radius: P.exit.radius, planar: true }] : [])];
  // (said as places, quietly at the side, never an order across the screen: a stealth level is read, not shouted; and
  // no count of them, which tells how much of the level is left)
  return [{ kind: 'objectives', id: INFILTRATION_TASK, say: 'place', quiet: true, tasks }];
}

// THE CAST'S LIGHT at night (the cast rig, color-theorist/cast-rig-core.js: a body under the world's light, its rim and
// its lift the night's): the practice room's studio rig lifts a dark suit near six times and rims it near white, so in
// a dark level every body reads as picked out. At night a body takes the night's light instead: in a sea pen its key the
// lamps' sodium from overhead, on a deck at sea the moon's; a faint rim, a dark suit lifted three times at most. By day,
// the room's own
const NIGHT_CAST = Object.freeze({ elevation: 55, azimuth: 200, gain: 0.7, rim: Object.freeze({ strength: 0.12, power: 4 }), moon: '#b4bce0' });
// (in a building, its hall's light: its high-bays' cool white from nearly overhead, at their strength, a faint rim; the
// bay kits' lamps, era/style/bay-axes.js `highbay`)
const HALL_CAST = Object.freeze({ color: '#e6edff', elevation: 78, azimuth: 200, gain: 1.05, rim: Object.freeze({ strength: 0.1, power: 4 }) });
function castLightOf(P, room) {
  // (on a site the cube lights its cast as it lights its land: the form page's own rig, worlds/world-scene.js)
  if (P.site) return undefined;
  // (in a building, under its roof: its lamps light its cast, night or day outside)
  if (P.building) return { cube: { from: 'city-night', light: { reference: 'city-night', moon: { color: HALL_CAST.color, elevation: HALL_CAST.elevation, azimuth: HALL_CAST.azimuth, gain: HALL_CAST.gain }, rim: { ...HALL_CAST.rim } } } };
  if (!P.night) return room;
  const color = P.pen ? SEA_PEN.light.color : NIGHT_CAST.moon;
  return { cube: { from: 'city-night', light: { reference: 'city-night', moon: { color, elevation: NIGHT_CAST.elevation, azimuth: NIGHT_CAST.azimuth, gain: NIGHT_CAST.gain }, rim: { ...NIGHT_CAST.rim } } } };
}

// THE TARGET'S HIGHLIGHT (gameworld/foes.js targetRimOf, drawn additive: channels/controllable/index.js the TARGET
// RIM): a stealth level's quieter than a fight's, so the guard the aim is on is marked, never lit up
const TARGET_RIM = Object.freeze({ night: 0.35, day: 0.6 });
function targetRimIn(P, rim) {
  if (!Array.isArray(rim)) return null;
  const k = P.night ? TARGET_RIM.night : TARGET_RIM.day;
  const c = P.night ? [1, 3, 5].map((i) => parseInt((P.pen ? SEA_PEN.light.color : NIGHT_CAST.moon).slice(i, i + 2), 16) / 255) : rim;
  return c.map((v) => Math.round(v * k * 1000) / 1000);
}

// THE NIGHT'S SKY: the dome's colours and stars; out in the open (not under a sea pen's roof) a low moon and thin cloud
// painted round it, the moon's light on the clouds' tops (cloudBand, cached by its spec)
function nightSky(P) {
  if (P.pen) return { ...NIGHT.sky };
  const M = NIGHT.moon, el = Math.max(0.25, Math.min(0.95, M.h)) * (Math.PI / 2), az = -Math.PI / 2 + (M.u - 0.5) * Math.PI;
  const toMoon = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)].map((v) => Math.round(v * 1e4) / 1e4);
  const band = cloudBand({ clouds: { ...NIGHT.clouds }, sun: toMoon, key: NIGHT_CAST.moon, zenith: NIGHT.sky.zenith, horizon: NIGHT.sky.horizon, night: 1 });
  return { ...NIGHT.sky, moon: { ...M }, clouds: { src: band.src, top: band.top } };
}

/** The cast: the yard's operative at the level's start, each guard the yard's guard on its own round, the backup
 *  asleep where it comes from (see the header). */
/** THE REFLEX's moment on the world clock (world-clock.js; fired by the alarm, alarm.js `reflex`, never by the clock
 *  itself, so it is no preset a game names): the world near still for its window, cold and drained, the edges closing in
 *  and the channels split, the camera and the hands on real time to put the watcher down. */
export const REFLEX_MOMENT = Object.freeze({ on: 'spotted', scale: 0.15, hold: 3, ramp: 0.15, look: Object.freeze({ saturation: 0.3, contrast: 1.15, vignette: 0.5, aberration: 2.5, warmth: -0.2 }) });
/** A level whose alarm has `reflex` lays REFLEX_MOMENT as its tempo, its hold the level's window; none, null. */
export function reflexMoment(P) {
  const R = P?.alarm?.reflex;
  if (!R) return null;
  return { ...REFLEX_MOMENT, look: { ...REFLEX_MOMENT.look }, ...(Number.isFinite(R.hold) ? { hold: R.hold } : {}) };
}
// the hero's own moves a level may name (infiltration-room.js): a clip each, the crouch's and the crawl's a pair
// (and `stunt`: true where it was made with the ledge's own poses, hang, shimmy, pullUp and slide: playscape/player.js
// STUNT_CLIPS, stuntStates)
const MOVE_KEYS = Object.freeze(['movement', 'vault', 'roll', 'climb', 'crouch', 'prone', 'toss', 'stunt']);
export function infiltrationCast(G, P0, { refs = {}, stunt = false, moves = null } = {}) {
  if (G?.player) {
    refs = {...refs, guards:{...G.player.guards,...refs.guards}};
    moves = {...G.player.clips,...moves};
  }
  const P = onLand(P0), fl = P.floor ?? 0;
  // (its kit, where the level names one: carried as a quick kit is, loadout.js, in place of the world's)
  if (moves) for (const k of Object.keys(moves)) if (!MOVE_KEYS.includes(k)) throw new Error(`infiltration: moves.${k} is not one of the hero's own moves (${MOVE_KEYS.join(', ')})`);
  const { stunt: ledgePoses = false, ...own } = moves && typeof refs.hero === 'string' ? Object.fromEntries(MOVE_KEYS.filter((k) => moves[k]).map((k) => [k, moves[k]])) : {};
  if (ledgePoses !== false && ledgePoses !== true) throw new Error("infiltration: moves.stunt is true, where the hero was made with the ledge's poses (hang, shimmy, pullUp, slide)");
  const room = infiltrationRoom(P.kit ? { ...G, quick: { ...(G.quick ?? {}), arms: P.kit } } : G, { refs, stunt: stunt || ledgePoses, ...own });
  const M = room.manifest, hero0 = M.entities.find((e) => e.id === 'hero'), guard0 = M.entities.find((e) => e.id === room.guards[0]);
  const hero = { ...hero0, transform: { pos: [P.start[0], P.start[1], r2(fl + INFILTRATION.eye)], heading: P.heading } };
  const backupIds = Array.from({ length: P.backup?.count ?? 0 }, (_, k) => `backup-${k + 1}`);
  const from = P.backup ? [P.backup.from[0], P.backup.from[1], r2(fl + INFILTRATION.eye)] : null;
  const alarm = { ...(guard0.rule.alarm ?? {}), ...(P.alarm ?? {}), ...(backupIds.length ? { backup: backupIds, from } : {}) };
  // (the GARRISON, `refs.guards`: a made guard by the name a guard `wears`, each its own figure, the yard guard's take on
  // a made body; a name with no made guard, and a guard that wears none, the yard's guard)
  const made = refs.guards && typeof refs.guards === 'object' ? refs.guards : {}, worn = {};
  const wearing = (name) => {
    if (!name || typeof made[name] !== 'string') return {};
    const key = `guard-${name}`;
    if (!worn[key]) worn[key] = { ...M.figures[guard0.body.figure], hero: undefined, heroRef: made[name] };
    return { body: { ...guard0.body, figure: key } };
  };
  const guards = P.guards.map((w) => {
    const to = w.kind === 'patrol' ? w.to : w.facing, heading = r2(Math.atan2(to[1] - w.at[1], to[0] - w.at[0]));
    const stretch = w.kind === 'patrol' ? r2(Math.hypot(to[0] - w.at[0], to[1] - w.at[1])) : 10;
    // (a guard stood on a raised place, `z`: a gantry's deck, a control room's block)
    return { ...guard0, id: w.id, ...wearing(w.wears), transform: { pos: [w.at[0], w.at[1], r2(fl + (w.z ?? 0) + INFILTRATION.eye)], heading },
      rule: { ...guard0.rule, alarm, speed: w.kind === 'patrol' ? (w.speed ?? INFILTRATION.speed) : 0, sightCone: w.cone ?? INFILTRATION.cone, sightRange: w.range ?? INFILTRATION.range,
        foe: { ...guard0.rule.foe, stretch, ...(w.kind === 'patrol' ? { ends: [[w.at[0], w.at[1], r2(fl + INFILTRATION.eye)], [to[0], to[1], r2(fl + INFILTRATION.eye)]] } : {}), ...(w.look ? { patrol: { ...(guard0.rule.foe?.patrol ?? {}), look: w.look } } : {}) } } };
  });
  // (the bodies LYING from the start, the room's downed soldiers: a guard's figure, still, down from the first step and
  // inert (worlds/controllable/knockout.js `lies`), got up only by a scene's `rise`; no mind, no round, not the radar's)
  // (and its target's highlight dark: an aim that falls on one in a scene lights nothing; with none the page's rim keeps
  // the colour it last had)
  const lying = (P.lying ?? []).map((b) => ({ id: b.id, body: { ...guard0.body, ...wearing(b.wears).body, targetRim: [0, 0, 0] }, transform: { pos: [b.at[0], b.at[1], r2(fl + INFILTRATION.eye)], heading: r2((b.heading * Math.PI) / 180) },
    rule: { type: 'static', lies: true, ...Object.fromEntries(['eye', 'collideHeight', 'collideRadius', 'stride'].filter((k) => guard0.rule[k] !== undefined).map((k) => [k, guard0.rule[k]])) } }));
  const backup = backupIds.map((id) => ({ ...guard0, id, ...wearing(P.backup?.wears), dormant: true, transform: { pos: from.slice(), heading: -Math.PI / 2 }, rule: { ...guard0.rule, alarm } }));
  // (the guards' figure is the yard's guard's, one figure every guard shares; the yard's targets left out)
  // (the TARGET's highlight, the page's rim round the guard the aim is on: an additive shell, so a dimmer colour is a
  // quieter wash and a thinner edge; at night in the night's own light at a third, by day the world's at 0.6)
  const tr = targetRimIn(P, guard0.body.targetRim);
  if (tr) for (const e of [...guards, ...backup]) e.body = { ...e.body, targetRim: tr };
  // (a weapon in a worn guard's hands drawn on its own figure: a loadout's slot names the figure that holds it, so drawn
  // on the yard guard's it would put the yard guard back)
  for (const e of [...guards, ...backup]) if (e.body.figure !== guard0.body.figure && Array.isArray(e.rule.loadout)) e.rule = { ...e.rule, loadout: e.rule.loadout.map((x) => (x && x.figure === guard0.body.figure ? { ...x, figure: e.body.figure } : x)) };
  const figures = { ...Object.fromEntries(Object.entries(M.figures).filter(([k]) => !/^target/.test(k))), ...Object.fromEntries(Object.entries(worn).map(([k, f]) => [k, Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined))])) };
  // (a SHIP under the level: its figure as the shelf draws it, a body that stands still with its deck at the floor)
  const S = P.ship ? shipOf(P) : P.pen ? penOf(P).ship : P.site || P.building ? siteShip(P) : null;
  if (S) figures.ship = S.figure;
  const ship = S ? [{ id: 'ship', rule: { type: 'static' }, body: { type: 'figure-rig', figure: 'ship' }, transform: { pos: S.at.slice(), heading: S.heading } }] : [];
  // (the THINGS a scene moves: a box of their size and colour, unlit, its middle `z` over the floor; hidden till spawned)
  const things = (P.things ?? []).map((b) => ({ id: b.id, rule: { type: 'static' }, body: { type: 'mesh', shape: 'box', size: b.size.slice(), color: b.colour, marker: false, ...(b.detail ? { propDetail: b.detail } : {}) }, transform: { pos: [b.at[0], b.at[1], r2(fl + b.z + b.size[2] / 2)], heading: 0 }, ...(b.hidden ? { dormant: true } : {}) }));
  // (the MACHINES a scene moves: the shelf's figure, a mecha frame in its stance or a craft, still; hidden till spawned)
  const machines = (P.machines ?? []).map((b) => {
    if (b.mecha && !MECHA_ARCHETYPES[b.mecha]) throw new Error(`infiltration.machines: '${b.mecha}' is no mecha frame (${Object.keys(MECHA_ARCHETYPES).join(', ')})`);
    if (b.craft && !CRAFT_ARCHETYPES[b.craft]) throw new Error(`infiltration.machines: '${b.craft}' is no craft (${Object.keys(CRAFT_ARCHETYPES).join(', ')})`);
    if (b.palette && !MECHA_PALETTES[b.palette]) throw new Error(`infiltration.machines: '${b.palette}' is no mecha paint (${Object.keys(MECHA_PALETTES).join(', ')})`);
    const fig = `machine-${b.id}`;
    // (rigged: the frame as the range rigs it, by its library word: its bodies on bones, its walk, its tank form and the fold)
    const rig = b.rig ? (() => { const word = rowOfHandle('mecha', b.mecha); if (!word) throw new Error(`infiltration.machines: '${b.mecha}' is no frame of the vehicle library, so it is not rigged`); return { word, roll: !!MECHA_ARCHETYPES[b.mecha].stances?.roll && !!MECHA_ARCHETYPES[b.mecha].wheels }; })() : null;
    figures[fig] = rig ? { frame: { frame: rig.word, ...(b.pose ? { stance: b.pose } : {}), ...(b.palette ? { palette: b.palette } : {}) } }
      : b.mecha ? { mecha: { archetype: b.mecha, ...(b.pose ? { pose: b.pose } : {}), ...(b.palette ? { palette: b.palette } : {}) } } : { craft: { archetype: b.craft } };
    // (its size the shelf's, so a shot frames it as the machine it is: room round it by its reach (MACHINE.reach at most,
    // a shot inside a hall), looked at at half its height)
    const F = b.mecha ? mechaFootprint({ archetype: b.mecha, ...(b.pose ? { pose: b.pose } : {}) }) : (() => { const q = craftFootprint(b.craft); return { L: q.max[1] - q.min[1], W: q.max[0] - q.min[0], H: q.max[2] - q.min[2] }; })();
    const radius = r2(Math.min(MACHINE.reach, Math.max(F.L, F.W) / 2)), aimH = r2(F.H * MACHINE.aim);
    // (a rigged frame walks its gait's stride a cycle; one with a tank form carries both forms, the fold its beat)
    const walks = rig ? { stride: gaitOf(b.mecha).stride } : {}, forms = rig && rig.roll ? { forms: { walker: { rule: { type: 'static' } }, tank: { rule: { type: 'static' } } }, form: b.pose === 'roll' ? 'tank' : 'walker', transformDur: MACHINE.fold } : {};
    return { id: b.id, rule: { type: 'static' }, body: { type: 'figure-rig', figure: fig, radius, aimH, hittable: false, ...walks }, ...forms, transform: { pos: [b.at[0], b.at[1], r2(fl + b.z)], heading: r2((b.heading * Math.PI) / 180) }, ...(b.hidden ? { dormant: true } : {}) };
  });
  return { figures, entities: [hero, ...guards, ...lying, ...things, ...machines, ...backup, ...ship], camera: M.camera, events: M.events, fxStyle: M.fxStyle, figureGrade: M.figureGrade, castLight: castLightOf(P, M.castLight), legend: INFILTRATION_LEGEND, guards: [...guards.map((g) => g.id), ...backupIds] };
}
