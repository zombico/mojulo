/**
 * THE MEGAWORLD — how a game's maps join: not a line of next levels but a topology the player travels, the loaded map the
 * CURRENT map (the game's state: game/store-kernel.js flags, the shell's atlas), not the next level.
 *
 * A level plans its tiles into segments and joins them by gates (level/plan.js); the megaworld is the same at the next
 * scale up: zones (the world's levels) in RINGS, joined by ways, written once and lowered into the `links` a map world
 * already walks, so the shell's travel, keys and story flags work as they are.
 *
 *   megaworld: {
 *     shape: 'mandala' | 'chain' | 'hub' | 'open',   // gmn.js WORLD_SHAPES
 *     rings: [['town'], ['woods', 'meadows'], ['citadel']],   // the first ring where it sets out; a mandala's last its core
 *     gates?: { <zone>: { key, keyAt } | { needs } },         // what opens the way INTO a zone
 *     crossings?: [{ from, to, by: 'ship' | 'airship', needs? }],   // ways taken ABOARD beside the rings' own (joining
 *                             // the world further: an isle, another mandala); the trip shown while the next map is built
 *                             // (game/play-shell.js), shut until its story flag where it names one
 *     saves?: [<zone>, …],    // the zones that keep a SAVE POINT where the party comes in: saving there steps out, a
 *                             // way to the same map (the store written as at any crossing), arriving beside it
 *     end?: <zone>,           // a hub's or an open world's END: the zone whose first win completes the game (a mandala's
 *                             // is its core, a chain's its last zone)
 *     slice?: [<zone>, …],    // the zones BUILT and played (a vertical slice): the first ring's zone among them, each
 *                             // joined to it through the others; the rest stand in the rings for the world's layout
 *                             // and are seen on its horizons only (their far looks read from their levels' words),
 *                             // never built: a way to one is no way on its page (levels.js mapPlan), though the key
 *                             // that opens it is still found. The game ends at the slice's deepest zone
 *     far?: { <zone>: { silhouette?, landmark?, rise?, look?, why } },   // a zone's FAR LOOK said where what is read from
 *                             // its level (gameworld/far-signature.js) is the wrong choice or makes no sense; never
 *                             // a shortcut: `why` says what it is better for, and an override that only restates what
 *                             // is read is said to (farLaws)
 *   }
 *
 *   MANDALA  each zone joins the next ring's by its sector (the zone at the same share round its ring); the core is the
 *            last ring, one zone, and a way in is gated. WCD's geometry at the world's scale: deeper inward, keys inside
 *   CHAIN    one zone a ring, each the next; HUB the first ring's zone joined to every other; OPEN one ring, each joined
 *            to its neighbours round it, so none is the only way on
 *
 *   readMegaworld(v, levels, at?)  → v, read; throws, teaching
 *   megaworldLinks(M)              → the links it lowers to: [{ from, to, kind, key?, keyAt?, needs? }]
 *   megaworldLaws(M)               → [{ law, ok, says }]: it advises, as WCD's own laws do
 *   stampMegaworld(world)          → the world with its links, topology, start and hub laid; a world without one, itself
 *   sliceOf(M)                     → the zones a slice builds (a Set), or null where every zone is built
 *   atlasOf(M, stages, refs)       → the game manifest's `atlas`: { slice, rings: [[level ref]] }
 *   coreOf(M, stages, refs)        → the game's end as a level ref, the level whose first win completes it: a mandala's
 *                                    core, a chain's last zone, a hub's or an open world's `end`, a slice's deepest
 *                                    zone where that is not in it; else null. Its goal's page: a boss's lair, a zoned
 *                                    map's page holding its route's end, else its first
 *   worldPlaces(M, { seed? })      → { <zone>: { x, y, ring, by? } }: where each zone stands on one world plane, metres
 *                                    (below), so a page reads the others' bearings and distances from its own
 *   worldBearing(P, from, to)      → { bearing, distance }: radians from +x, counter-clockwise; metres
 *
 * THE WORLD'S LAYOUT (worldPlaces), solved from the rings, a joined pair about a WORLD_STEP apart:
 *   MANDALA  the rings concentric round the core, the first outermost, ring i at (rings − 1 − i) steps; the first ring's
 *            zones evenly round, each inner zone beside the outer one it joins (megaworldLinks' share), its siblings a
 *            step apart either side of it, within their parent's sector. The core at the middle
 *   CHAIN    a gently bending line, one zone a step, each leg turning a little from the last
 *   HUB      the home at the middle, the rest round it on one ring, a step out and at least a step apart
 *   OPEN     one ring, each zone a step from its neighbours
 *   a zone reached only ABOARD (a crossing's end in no ring: an isle) stands two steps out from where it is boarded,
 *   away from the world's middle, the sea or the sky between (`by`); a crossing between ringed zones moves neither.
 *   The seed turns the whole (a ring's start, a chain's bends); nothing else is rolled.
 * Pure.
 */
import { streamOf } from '../city/plan/dice.js';
import { LANDMARK_KINDS } from '../matte-paint/far-things.js';
import { readGrid } from '../level/grid.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const fail = (m) => new Error(`gameworld: megaworld${m}`);
export const MEGAWORLD_SHAPES = Object.freeze(['mandala', 'chain', 'hub', 'open']);
export const ATLAS_SLICE = 'atlas';
/** How a zone's land stands against another's sky (gameworld/far-signature.js reads it from the level). */
export const FAR_SILHOUETTES = Object.freeze(['mesa', 'sea', 'trees', 'massif', 'crag', 'peak']);
const FAR_KEYS = ['silhouette', 'landmark', 'rise', 'look', 'why'];

export function readMegaworld(v, levels = {}, at = '') {
  if (v === undefined) return null;
  if (!isObj(v)) throw fail(`${at} is { shape, rings, gates? }: the world's zones in rings, the ways between them`);
  for (const k of Object.keys(v)) if (!['shape', 'rings', 'gates', 'saves', 'crossings', 'end', 'far', 'slice'].includes(k)) throw fail(`.${k} is not part of it (shape, rings, gates, saves, crossings, end, far, slice)`);
  if (!MEGAWORLD_SHAPES.includes(v.shape)) throw fail(`.shape is ${MEGAWORLD_SHAPES.join(', ')}`);
  if (!Array.isArray(v.rings) || !v.rings.length || v.rings.some((r) => !Array.isArray(r) || !r.length)) throw fail('.rings is a list of rings, each a list of zones (levels), the first where it sets out');
  const zones = v.rings.flat(), seen = new Set();
  for (const z of zones) {
    if (!isObj(levels[z])) throw fail(`.rings: '${z}' is no level of this world (${Object.keys(levels).join(', ') || 'none'})`);
    if (seen.has(z)) throw fail(`.rings: '${z}' stands in two places`);
    seen.add(z);
  }
  if (zones.length < 2) throw fail('.rings joins two zones or more (one map needs no megaworld)');
  if (v.shape === 'mandala' && v.rings.at(-1).length !== 1) throw fail('.rings: a mandala\'s last ring is its core, one zone');
  if (v.shape === 'chain' && v.rings.some((r) => r.length !== 1)) throw fail('.rings: a chain is one zone a ring');
  if (v.shape === 'hub' && (v.rings.length !== 2 || v.rings[0].length !== 1)) throw fail('.rings: a hub is two rings, the home alone in the first');
  if (v.shape === 'open' && v.rings.length !== 1) throw fail('.rings: an open world is one ring, each zone joined to its neighbours');
  if (v.end !== undefined && (!['hub', 'open'].includes(v.shape) || !seen.has(v.end) || v.end === v.rings[0][0])) throw fail(`.end is a hub's or an open world's last zone, the one whose first win ends the game (a mandala's is its core, a chain's its last zone; never where it sets out)`);
  // (its crossings: ways taken aboard, beside the rings' own, each its trip shown while the next map is built)
  if (v.crossings !== undefined) {
    if (!Array.isArray(v.crossings)) throw fail('.crossings is a list of { from, to, by: ship | airship, needs? }: ways taken aboard');
    v.crossings.forEach((c, i) => {
      const at = `.crossings[${i}]`;
      if (!isObj(c)) throw fail(`${at} is { from, to, by: ship | airship, needs? }`);
      for (const k of Object.keys(c)) if (!['from', 'to', 'by', 'needs'].includes(k)) throw fail(`${at}.${k} is not part of a crossing (from, to, by, needs)`);
      for (const k of ['from', 'to']) if (!isObj(levels[c[k]])) throw fail(`${at}.${k}: '${c[k]}' is no level of this world`);
      if (c.from === c.to) throw fail(`${at} crosses from '${c.from}' to itself`);
      if (!['ship', 'airship'].includes(c.by)) throw fail(`${at}.by is ship or airship: what carries the party`);
      if (c.needs !== undefined && !(typeof c.needs === 'string' && /^[a-z][a-z0-9-]*$/.test(c.needs))) throw fail(`${at}.needs is the story flag that opens it (the ship mended, the airship won)`);
    });
  }
  // (its save points: the zones that keep one where the party comes in, levels.js stageWays `savePoint`)
  if (v.saves !== undefined && !(Array.isArray(v.saves) && v.saves.every((z) => typeof z === 'string'))) throw fail('.saves is a list of zones, each keeping a save point where the party comes in');
  for (const z of v.saves ?? []) if (!isObj(levels[z])) throw fail(`.saves: '${z}' is no level of this world`);
  // (a zone's far look said, each with why: what is read from its level is the wrong choice or makes no sense there)
  if (v.far !== undefined) {
    if (!isObj(v.far)) throw fail('.far is { <zone>: { silhouette?, landmark?, rise?, look?, why } }: a zone\'s far look where what is read from its level is the wrong choice');
    const known = new Set([...zones, ...(v.crossings ?? []).flatMap((c) => [c.from, c.to])]);
    for (const [z, f] of Object.entries(v.far)) {
      const at = `.far.${z}`;
      if (!known.has(z)) throw fail(`${at}: no such zone`);
      if (!isObj(f)) throw fail(`${at} is { silhouette?, landmark?, rise?, look?, why }`);
      for (const k of Object.keys(f)) if (!FAR_KEYS.includes(k)) throw fail(`${at}.${k} is not part of a far look (${FAR_KEYS.join(', ')})`);
      if (!(typeof f.why === 'string' && f.why.trim().split(/\s+/).length >= 3)) throw fail(`${at}.why says why what is read from the level is the wrong choice here, in a sentence (the citadel stands on a mountain the map does not show): a far look is said for a better choice, never to save reading`);
      if (Object.keys(f).length === 1) throw fail(`${at} says why but changes nothing: name the silhouette, landmark, rise or look it sets`);
      if (f.silhouette !== undefined && !FAR_SILHOUETTES.includes(f.silhouette)) throw fail(`${at}.silhouette is ${FAR_SILHOUETTES.join(', ')}`);
      if (f.landmark !== undefined && f.landmark !== null && !LANDMARK_KINDS.includes(f.landmark)) throw fail(`${at}.landmark is ${LANDMARK_KINDS.join(', ')} or null (none)`);
      if (f.rise !== undefined && !(typeof f.rise === 'number' && f.rise >= 0 && f.rise <= 2000)) throw fail(`${at}.rise is how high the zone stands over the world's plane, 0 to 2000 metres`);
      if (f.look !== undefined && !(typeof f.look === 'string' && f.look.length)) throw fail(`${at}.look is a kit or a geocube preset whose colours the zone is seen in`);
    }
  }
  if (v.gates !== undefined) {
    if (!isObj(v.gates)) throw fail('.gates is { <zone>: { key, keyAt } | { needs } }: what opens the way into a zone');
    for (const [z, g] of Object.entries(v.gates)) {
      if (!seen.has(z)) throw fail(`.gates.${z}: no such zone`);
      if (z === v.rings[0][0]) throw fail(`.gates.${z}: where the world sets out is never shut`);
      if (!isObj(g) || (g.needs === undefined) === (g.key === undefined)) throw fail(`.gates.${z} is { key, keyAt } or { needs }, one or the other`);
      if (g.key !== undefined && !seen.has(g.keyAt)) throw fail(`.gates.${z}.keyAt is the zone its key is found in`);
    }
  }
  // (its slice: the zones built, the way from where it sets out to each through built zones only, a key found in it)
  if (v.slice !== undefined) {
    if (!Array.isArray(v.slice) || !v.slice.length || v.slice.some((z) => typeof z !== 'string')) throw fail('.slice is a list of zones, the ones built and played (a vertical slice); the rest stand on the horizon only');
    const cut = new Set(v.slice);
    for (const z of v.slice) if (!seen.has(z)) throw fail(`.slice: '${z}' is no zone of its rings`);
    if (cut.size !== v.slice.length) throw fail('.slice names a zone twice');
    if (!cut.has(v.rings[0][0])) throw fail(`.slice holds '${v.rings[0][0]}', where the world sets out`);
    const ways = megaworldLinks(v).filter((l) => cut.has(l.from) && cut.has(l.to)), got = new Set([v.rings[0][0]]);
    for (let moved = true; moved;) { moved = false; for (const l of ways) for (const [a, b] of [[l.from, l.to], [l.to, l.from]]) if (got.has(a) && !got.has(b)) { got.add(b); moved = true; } }
    const cutOff = v.slice.filter((z) => !got.has(z));
    if (cutOff.length) throw fail(`.slice: ${cutOff.join(', ')} not reached through the slice's own zones: a slice is joined`);
    for (const z of v.slice) { const g = v.gates?.[z]; if (g?.key !== undefined && !cut.has(g.keyAt)) throw fail(`.slice: the way into '${z}' opens with a key found in '${g.keyAt}', outside the slice`); }
  }
  return v;
}

/** The zones a slice builds, or null where every zone is built. */
export const sliceOf = (M) => (Array.isArray(M?.slice) ? new Set(M.slice) : null);

/** The links it lowers to, in ring order. */
export function megaworldLinks(M) {
  const R = M.rings, out = [], gate = (to) => {
    const g = M.gates?.[to];
    return g ? (g.key !== undefined ? { key: g.key, keyAt: g.keyAt } : { needs: g.needs }) : {};
  };
  const link = (from, to) => out.push({ from, to, kind: gate(to).key || gate(to).needs ? 'gate' : 'road', ...gate(to) });
  // (a crossing: a way taken aboard, after the rings' own; shut until its flag where it names one)
  const crossings = () => { for (const c of M.crossings ?? []) out.push({ from: c.from, to: c.to, kind: 'gate', by: c.by, ...(c.needs ? { needs: c.needs } : {}) }); return out; };
  if (M.shape === 'open') { const [ring] = R; ring.forEach((z, i) => { if (ring.length > 2 || i === 0) link(z, ring[(i + 1) % ring.length]); }); return crossings(); }
  for (let i = 0; i + 1 < R.length; i++) {
    const inner = R[i + 1];
    // (a zone joins out to the next ring by its share of the way round its own)
    inner.forEach((to, j) => link(R[i][Math.min(R[i].length - 1, Math.floor((j * R[i].length) / inner.length))], to));
  }
  return crossings();
}

/** The distance between joined zones on the world plane, metres: a zone's page and the land round it. */
export const WORLD_STEP = 640;
const CHAIN_BEND = 0.25, ISLE_FAN = 0.6;
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;   // (+ 0: never a signed zero)

/** Where each zone stands on one world plane (the header's table). */
export function worldPlaces(M, { seed = 0 } = {}) {
  const R = M.rings, S = WORLD_STEP, dice = streamOf(seed, 'megaworld', 'turn'), turn = dice() * 2 * Math.PI, P = {};
  const put = (z, x, y, ring, extra) => { P[z] = { x: r3(x), y: r3(y), ring, ...extra }; };
  const polar = (z, r, a, ring) => put(z, r * Math.cos(a), r * Math.sin(a), ring);
  if (M.shape === 'mandala') {
    // (outermost first: each zone's bearing and the arc it may spread its inner zones over)
    let arcs = R[0].map((_, j) => ({ a: turn + (2 * Math.PI * (j + 0.5)) / R[0].length, span: (2 * Math.PI) / R[0].length }));
    R[0].forEach((z, j) => polar(z, (R.length - 1) * S, arcs[j].a, 0));
    for (let i = 1; i < R.length; i++) {
      const outer = R[i - 1].length, inner = R[i], r = (R.length - 1 - i) * S;
      const parent = inner.map((_, j) => Math.min(outer - 1, Math.floor((j * outer) / inner.length)));
      const next = inner.map((_, j) => {
        const kin = parent.map((p, q) => (p === parent[j] ? q : -1)).filter((q) => q >= 0), k = kin.length, q = kin.indexOf(j);
        const step = r > 0 ? Math.min(arcs[parent[j]].span / k, S / r) : 0;
        return { a: arcs[parent[j]].a + (q - (k - 1) / 2) * step, span: step || arcs[parent[j]].span };
      });
      inner.forEach((z, j) => polar(z, r, next[j].a, i));
      arcs = next;
    }
  } else if (M.shape === 'chain') {
    let x = 0, y = 0, h = turn;
    R.forEach(([z], i) => {
      if (i) { h += (dice() - 0.5) * 2 * CHAIN_BEND; x += S * Math.cos(h); y += S * Math.sin(h); }
      put(z, x, y, i);
    });
  } else {
    // (a hub's spokes or an open world's ring: neighbours a step apart, a hub's never nearer its home than a step)
    const ring = M.shape === 'hub' ? R[1] : R[0], c = ring.length, chord = c > 1 ? S / (2 * Math.sin(Math.PI / c)) : S;
    const r = M.shape === 'hub' ? Math.max(S, chord) : chord;
    if (M.shape === 'hub') put(R[0][0], 0, 0, 0);
    ring.forEach((z, j) => polar(z, r, turn + (2 * Math.PI * j) / c, M.shape === 'hub' ? 1 : 0));
  }
  // (a zone reached only aboard: two steps out from where it is boarded, away from the world's middle)
  const ringed = Object.values(P), mid = [ringed.reduce((t, p) => t + p.x, 0) / ringed.length, ringed.reduce((t, p) => t + p.y, 0) / ringed.length];
  const hung = new Map();
  for (let moved = true; moved;) {
    moved = false;
    for (const c of M.crossings ?? []) {
      const [from, to] = P[c.from] && !P[c.to] ? [c.from, c.to] : P[c.to] && !P[c.from] ? [c.to, c.from] : [];
      if (!from) continue;
      const A = P[from], dx = A.x - mid[0], dy = A.y - mid[1], k = hung.get(from) ?? 0;
      const a = (Math.hypot(dx, dy) > 1e-6 ? Math.atan2(dy, dx) : turn) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * ISLE_FAN;
      put(to, A.x + 2 * S * Math.cos(a), A.y + 2 * S * Math.sin(a), null, { by: c.by });
      hung.set(from, k + 1);
      moved = true;
    }
  }
  return P;
}

/** The bearing (radians from +x, counter-clockwise) and the distance (metres) from one placed zone to another. */
export function worldBearing(P, from, to) {
  const a = P[from], b = P[to];
  return { bearing: Math.atan2(b.y - a.y, b.x - a.x), distance: Math.hypot(b.x - a.x, b.y - a.y) };
}

/** WCD's laws at the world's scale. They advise. */
export function megaworldLaws(M) {
  const links = megaworldLinks(M), laws = [], R = M.rings, depth = new Map(R.flatMap((r, i) => r.map((z) => [z, i])));
  // REACHED, walking only what a key found on the way (or a story flag) lets through
  const seen = new Set([R[0][0]]);
  const opens = (l) => !l.key || seen.has(l.keyAt);
  for (let moved = true; moved;) { moved = false; for (const l of links) for (const [a, b] of [[l.from, l.to], [l.to, l.from]]) if (seen.has(a) && !seen.has(b) && opens(l)) { seen.add(b); moved = true; } }
  const lost = [...depth.keys()].filter((z) => !seen.has(z));
  laws.push({ law: 'reached', ok: !lost.length, says: lost.length ? `never reached: ${lost.join(', ')} (a key found behind its own gate?)` : 'every zone is reached, each key before its gate' });
  if (M.shape === 'mandala') {
    const core = R.at(-1)[0], gated = links.some((l) => l.to === core && (l.key || l.needs));
    laws.push({ law: 'gated', ok: gated, says: gated ? `the way into ${core} is gated` : `nothing shuts the way into the core, ${core}: a key or a story flag makes it the climb's end` });
    const inside = Object.values(M.gates ?? {}).filter((g) => g.key).every((g) => depth.get(g.keyAt) < R.length - 1);
    laws.push({ law: 'keys-inside', ok: inside, says: inside ? 'every key is found on the way in, none past the core' : 'a key lies in the core, past what it opens' });
  }
  // (a slice: what is built and what stands on the horizon only)
  const cut = sliceOf(M);
  if (cut) { const rest = R.flat().filter((z) => !cut.has(z)); laws.push({ law: 'slice', ok: true, says: `a slice: ${M.slice.join(', ')} built and played${rest.length ? `; ${rest.join(', ')} on the horizon only` : ''}` }); }
  return laws;
}

/** The world with its links, topology, start and hub laid from its megaworld (read at authoring, the recipe's own words
 * thereafter). A hand-written link goes with it: the rings are what is said. */
export function stampMegaworld(world) {
  const M = world?.megaworld;
  if (M === undefined) return world;
  readMegaworld(M, world.levels);
  const home = M.rings[0][0];
  return { ...world, topology: 'interconnected', start: home, links: megaworldLinks(M), ...(M.shape === 'hub' ? { hub: home } : {}) };
}

/** The game manifest's atlas: each ring's zones as the level refs the shell knows, each its first stage. */
export function atlasOf(M, stages, refs) {
  const first = (level) => { const i = stages.findIndex((s) => s.level === level && s.section !== 'interior'); return i < 0 ? null : refs[i]; };
  return { slice: ATLAS_SLICE, shape: M.shape, rings: M.rings.map((r) => r.map(first).filter(Boolean)).filter((r) => r.length) };
}

/** The game's final level, its first win completing the game: a mandala's core, a chain's last zone, a hub's or an open
 * world's `end`; none said, none. */
export function coreOf(M, stages, refs) {
  const cut = sliceOf(M), whole = M?.shape === 'mandala' || M?.shape === 'chain' ? M.rings.at(-1)[0] : M?.end ?? null;
  // (a slice that stops short of the world's end ends at its deepest zone: the last in ring order)
  const end = cut && !cut.has(whole) ? M.rings.flat().filter((z) => cut.has(z)).at(-1) : whole;
  if (!end) return null;
  // (its GOAL's page, where its win is had: a boss's lair; on a zoned map the page holding its route's last segment, a
  // page's win at a gate being travel; else its first)
  const own = stages.map((s, i) => (s.level === end && s.section !== 'interior' ? i : -1)).filter((i) => i >= 0);
  if (!own.length) return null;
  const lair = own.find((i) => stages[i].section === 'lair');
  if (lair !== undefined) return refs[lair];
  const zoned = own.filter((i) => stages[i].zone !== undefined);
  if (zoned.length) {
    const last = readGrid(stages[zoned[0]].manifest.level.grid, 'glyphs').plan.route.at(-1), at = zoned.find((i) => [stages[i].zone].flat().includes(last));
    if (at !== undefined) return refs[at];
  }
  return refs[own[0]];
}
