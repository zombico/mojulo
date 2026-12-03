/**
 * THE HORIZON COMPOSED BY BEARING — what one zone of a megaworld sees of the rest: each other zone at its bearing from
 * here, seen where it clears the land between and is tall enough at its distance to paint, in its own far signature
 * (gameworld/far-signature.js); the gaps between them the home zone's own land, the world's edge. Where the full map is
 * real (a megaworld's layout, megaworld.js worldPlaces) whether a far zone is seen is geography: its rise, its distance
 * and what stands between, never a rule (a high core is seen from everywhere, a low one behind a ridge is not; a hub's
 * far spokes the same). The painted backdrop (matte-paint/backdrop.js planHorizon) paints the slots.
 *
 *   horizonOf(world, stages, zone, { field?, signatures? }) → { zone, ahead, slots, hidden } | null (no megaworld)
 *     ahead    the world bearing a page looks along (radians from +x, counter-clockwise): the way on (the first way out of
 *              the zone), else the way it is come by, carried on
 *     slots    [{ zone, role, bearing, turn, distance, rise, angle, arc, by?, shut?, signature }], at most HORIZON.slots,
 *              by role (core, neighbour, crossing, beyond, edge) then the taller in the sky first:
 *                role      core (the world's end), neighbour (a way joins it here), crossing (a way aboard: water or sky
 *                          between), beyond (no way joins it here), edge (no zone stands there: the home zone's own land)
 *                turn      the bearing from `ahead`, radians, + to the left
 *                angle     how high it stands in the sky from here (radians: its rise over its distance); `arc` how wide
 *                          (a zone's breadth, HORIZON.half steps each side, at its distance)
 *                shut      the way to it is gated (a key or a story flag): a tower stands for it where it has no landmark
 *                signature its far look: { look, green, silhouette, landmark, snow, water, trees }
 *     hidden   [{ zone, role, by }]: a zone not seen, and the zone whose land hides it (by null: too small at its distance)
 *   `field` the half-angle a page looks over round `ahead` (π: all round)
 *
 *   horizonLaws(world, stages, { signatures?, horizons? }) → [{ law, zone, ok, says }]: the machine gate over every
 *     zone's horizon (each advises, none refuses; levels.js stamps a page's own on its stage). `horizons` the zones'
 *     horizons as composed (horizonOf's, by zone), else composed here:
 *       horizon-reciprocal  a zone seen from here sees here back at the reverse bearing. One way only is geography
 *                           where here stands lower (looked down on, under that zone's skyline), that zone's sky is
 *                           full, or a land stands before here from there (a hill beside it); between zones a way
 *                           joins it does not hold (the player walks from one with the other on the sky, and looks
 *                           back for it), naming what stands before it
 *       horizon-depth       where two slots share a bearing, the nearer zone is painted in front of every piece of the
 *                           farther (its landmark, the water before it)
 *       horizon-feet        every landmark drawn behind its land's card, its foot under that land's crest (or on its
 *                           ground, or the water): no far card's foot against the sky, never a sticker that floats
 *       horizon-overlap     no two slots share more than HORIZON.overlap of the narrower's arc, unless the farther
 *                           stands over the nearer in the sky (the core's keep over a ring's ridge)
 *       core-seen           whether the core stands on this sky, and if not what hides it: a background is sometimes
 *                           just a background, and a designer who wants it seen says its rise (megaworld.far) with why
 *
 * Pure: the world's seed turns its layout, nothing else is rolled.
 */
import { worldPlaces, worldBearing, megaworldLinks, WORLD_STEP } from './megaworld.js';
import { farSignatures } from './far-signature.js';
import { planHorizon } from '../matte-paint/backdrop.js';

/** The horizon's words: at most `slots` a page; a zone seen only over `floor` degrees, and only where it clears the
 *  land between by `clear` degrees (less, a sliver: a slot spent on land barely seen); the land between is any zone
 *  within `between` steps of the line of sight; a zone `half` steps broad each side; an edge laid in a gap of `gap`
 *  radians or more, `edge` radians wide, standing `edgeAt` steps out as tall as a neighbour's ridge reads (`ref`, a
 *  ridge's rise over its distance one step out: 40 m at 640). */
export const HORIZON = Object.freeze({ slots: 6, floor: 0.75, between: 0.5, half: 0.45, gap: 0.6, edge: 0.7, edgeAt: 2.5, ref: 0.0625, overlap: 0.5, clear: 0.5 });
const ROLES = ['core', 'neighbour', 'crossing', 'beyond', 'edge'];
const r4 = (v) => Math.round(v * 1e4) / 1e4 + 0, r1 = (v) => Math.round(v * 10) / 10 + 0;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const far = (S) => ({ look: S.look, green: S.green, silhouette: S.silhouette, landmark: S.landmark, snow: S.snow, water: S.water, trees: S.trees });

/** The horizon a zone sees (the header). */
export function horizonOf(world, stages, zone, { field = Math.PI, signatures = null } = {}) {
  const M = world?.megaworld;
  if (!M) return null;
  const P = worldPlaces(M, { seed: world.seed ?? 0 });
  if (!P[zone]) return null;
  const F = signatures ?? farSignatures(world, stages), links = megaworldLinks(M);
  const core = M.shape === 'mandala' || M.shape === 'chain' ? M.rings.at(-1)[0] : M.end ?? null;
  const joined = (a, b) => links.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
  // (ahead: the way on, else the way it is come by carried on)
  const on = links.find((l) => l.from === zone && !l.by), come = links.find((l) => l.to === zone && !l.by);
  const ahead = on ? worldBearing(P, zone, on.to).bearing : come ? worldBearing(P, come.from, zone).bearing : 0;
  const seen = [], hidden = [];
  for (const z of Object.keys(P)) {
    if (z === zone || !F[z]) continue;
    const { bearing, distance: d } = worldBearing(P, zone, z), turn = wrap(bearing - ahead);
    if (Math.abs(turn) > field) continue;
    const S = F[z], e = Math.atan2(S.rise, d), l = joined(zone, z);
    const role = z === core ? 'core' : l?.by ? 'crossing' : l ? 'neighbour' : 'beyond';
    // (the land between: every zone near the line of sight, short of it, standing as high in the sky as it does here)
    let by = null, top = 0;
    for (const y of Object.keys(P)) {
      if (y === zone || y === z || !F[y]) continue;
      const dx = P[y].x - P[zone].x, dy = P[y].y - P[zone].y, along = dx * Math.cos(bearing) + dy * Math.sin(bearing), off = Math.abs(dy * Math.cos(bearing) - dx * Math.sin(bearing));
      if (along <= 0.05 * d || along >= 0.95 * d || off > HORIZON.between * WORLD_STEP) continue;
      const ey = Math.atan2(F[y].rise, along);
      if (ey > top) { top = ey; by = y; }
    }
    if (by && e - top < (HORIZON.clear * Math.PI) / 180) { hidden.push({ zone: z, role, by }); continue; }
    if ((e * 180) / Math.PI < HORIZON.floor) { hidden.push({ zone: z, role, by: null }); continue; }
    seen.push({ zone: z, role, bearing: r4(bearing), turn: r4(turn), distance: r1(d), rise: S.rise, angle: r4(e), arc: r4(2 * Math.atan((HORIZON.half * WORLD_STEP) / d)), ...(l?.by ? { by: l.by } : {}), ...(l && (l.key || l.needs) ? { shut: true } : {}), signature: far(S) });
  }
  seen.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || b.angle - a.angle || (a.zone < b.zone ? -1 : 1));
  const slots = seen.slice(0, HORIZON.slots);
  for (const s of seen.slice(HORIZON.slots)) hidden.push({ zone: s.zone, role: s.role, by: null, over: true });
  // (the world's edge: the gaps no slot covers, the home zone's own land, nearest ahead first, while the budget lasts)
  const H = F[zone], free = (t) => slots.every((s) => Math.abs(wrap(t - s.turn)) > s.arc / 2 + HORIZON.edge / 2);
  const n = Math.max(1, Math.round((2 * field) / HORIZON.edge)), turns = Array.from({ length: n }, (_, i) => r4(-field + ((i + 0.5) * 2 * field) / n));
  if (H) {
    const d = HORIZON.edgeAt * WORLD_STEP, own = H.silhouette === 'trees' ? (H.green ? 'peak' : 'mesa') : H.silhouette;
    for (const t of turns.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b)) {
      if (slots.length >= HORIZON.slots) break;
      if (!free(t) || (slots.some((s) => s.role === 'edge' && Math.abs(wrap(t - s.turn)) < HORIZON.gap))) continue;
      slots.push({ zone, role: 'edge', bearing: r4(wrap(ahead + t)), turn: t, distance: r1(d), rise: r1(HORIZON.ref * d), angle: r4(Math.atan(HORIZON.ref)), arc: HORIZON.edge, signature: { ...far(H), silhouette: own, landmark: null } });
    }
  }
  return { zone, ahead: r4(ahead), slots, hidden };
}

const deg = (a) => Math.round((a * 180) / Math.PI);
const across = (a, b) => (a.arc + b.arc) / 2 - Math.abs(wrap(a.turn - b.turn));

/** The machine gate over every zone's horizon (the header). */
export function horizonLaws(world, stages, { signatures = null, horizons = null } = {}) {
  const M = world?.megaworld;
  if (!M) return [];
  const F = signatures ?? farSignatures(world, stages), P = worldPlaces(M, { seed: world.seed ?? 0 });
  const zones = Object.keys(P).filter((z) => F[z]), H = horizons ?? Object.fromEntries(zones.map((z) => [z, horizonOf(world, stages, z, { signatures: F })]));
  const core = M.shape === 'mandala' || M.shape === 'chain' ? M.rings.at(-1)[0] : M.end ?? null, laws = [];
  for (const z of zones) {
    if (!H[z]) continue;
    const { slots, hidden } = H[z], seen = slots.filter((s) => s.role !== 'edge');
    // (reciprocal: each zone seen from here sees here back at the reverse bearing. One way only is geography where here
    // stands lower, its sky is full or a land stands before it; between zones a way joins it is not: walked from here
    // with the other on the sky, the player looks back for here)
    const one = [], ways = [];
    for (const s of seen) {
      const back = H[s.zone]?.slots.find((t) => t.zone === z);
      if (back) { if (Math.cos(back.bearing - s.bearing) > -0.9999) one.push(`${s.zone} sees ${z} at ${deg(back.bearing)}°, not at the reverse of ${deg(s.bearing)}°`); continue; }
      const h = H[s.zone]?.hidden.find((t) => t.zone === z);
      if (!h || h.over || F[z].rise < F[s.zone].rise) continue;
      const why = `${s.zone} does not see ${z} back (${h.by ? `${h.by} stands before it` : 'too small at its distance'})`;
      if (s.role === 'neighbour' || s.role === 'crossing') one.push(`${why}, though a way joins them and ${z} stands as high`);
      else ways.push(why);
    }
    laws.push({ law: 'horizon-reciprocal', zone: z, ok: !one.length, says: one.length ? one.join('; ') : `every zone ${z} sees sees it back at the reverse bearing${ways.length ? `, or the land between says not (${ways.join('; ')})` : ''}` });
    // (depth: where two slots share a bearing, the nearer painted in front of every piece of the farther)
    const span = new Map(seen.map((s) => { const d = planHorizon([s]).map((p) => p.distance); return [s, { front: Math.min(...d), back: Math.max(...d) }]; }));
    const crossed = [];
    for (const a of seen) for (const b of seen) if (a.distance < b.distance && across(a, b) > 0 && span.get(a).back >= span.get(b).front) crossed.push(`${b.zone} (${r1(b.distance)} m) is painted at ${span.get(b).front} m, not behind ${a.zone} (${r1(a.distance)} m) at ${span.get(a).back} m`);
    laws.push({ law: 'horizon-depth', zone: z, ok: !crossed.length, says: crossed.length ? crossed.join('; ') : 'each zone painted behind every nearer zone it shares a bearing with' });
    // (feet: every landmark's foot under the crest of its land's card before it, or on the ground or the water; never a
    // card's foot against the sky, the sticker that floats)
    const bare = [];
    for (const sl of seen) {
      const P = planHorizon([sl]), mk = P.find((p) => p.kind === 'landmark');
      if (!mk || !mk.perch) continue;
      const front = P.find((p) => p !== mk && p.angle !== undefined && p.distance < mk.distance);
      if (!front || front.angle < mk.perch - 1e-9) bare.push(`${sl.zone}'s ${mk.what} stands ${Math.round((mk.perch * 180) / Math.PI * 10) / 10}° up with ${front ? `its land's crest at ${Math.round((front.angle * 180) / Math.PI * 10) / 10}°` : 'nothing'} before its foot`);
    }
    laws.push({ law: 'horizon-feet', zone: z, ok: !bare.length, says: bare.length ? `${bare.join('; ')}: a card whose foot shows floats` : 'every landmark drawn behind its land, its foot under that land\'s crest' });
    // (overlap: no two slots share much of their arcs, unless the farther stands over the nearer)
    const piled = [];
    for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
      const [a, b] = slots[i].distance <= slots[j].distance ? [slots[i], slots[j]] : [slots[j], slots[i]];
      const share = Math.min(1, across(a, b) / Math.min(a.arc, b.arc));
      if (share > HORIZON.overlap && b.angle <= a.angle) piled.push(`${b.zone} hides ${Math.round(share * 100)}% behind ${a.zone}${b.zone === z ? ' (its edge)' : ''}`);
    }
    laws.push({ law: 'horizon-overlap', zone: z, ok: !piled.length, says: piled.length ? `${piled.join('; ')}: a slot spent on land barely seen` : `no two slots share more than ${HORIZON.overlap * 100}% of their arcs, but where the farther stands over the nearer` });
    // (the core: seen where it clears, and if not, what hides it)
    if (!core || z === core || !F[core]) continue;
    const c = seen.find((s) => s.zone === core), h = hidden.find((s) => s.zone === core);
    laws.push({ law: 'core-seen', zone: z, ok: !!c, says: c ? `the core, ${core}, stands on ${z}'s sky ${deg(c.turn)}° from the way on, ${Math.round((c.angle * 1800) / Math.PI) / 10}° high`
      : !h ? `the core, ${core}, lies outside ${z}'s field`
      : `the core, ${core}, is not seen from ${z}: ${h.over ? 'the sky is full (the budget)' : h.by ? `${h.by} stands before it (the core's rise ${F[core].rise} m)` : `too small at its distance (its rise ${F[core].rise} m)`}. A background is sometimes just a background; to stand it on this sky say its rise on megaworld.far.${core}, with why` });
  }
  return laws;
}

