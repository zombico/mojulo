/**
 * A STEALTH LEVEL ON A SITE — an infiltration level's `ground: { site }` said in the geocube's own words and built by
 * it, as an industrial level is (mission-industrial.js): the land, the sky and the night the cube's, in the seventh
 * generation's form render; the buildings from their programs, seated on their aprons (era/stage-buildings.js); the main
 * building's YARD its own pieces (stacked containers, concrete barriers, floodlights on masts, a tower's deck on its
 * stairs, chain-link round it); vehicles parked from the registry; tall grass where it hides a body (form/tall-grass.js).
 * Nothing here draws a face: it writes the recipe and carries the level's places onto the land. Its `ground` is the
 * trail's ground (era/out-ground.js: the far cliff at its back, `cliff`; the coast its open side falls to, `water.coast`;
 * the land shaped by hand, `edits`; its ends broken off to the sea, `water.ends`), its `run` how long the land is (the
 * trail's seconds at a runner's six metres a second, era/out-trail.js), its `rocks` the trail's boulders
 * (era/out-trail-board.js), its `weather`, `clouds` and `wet` the cube's sky and its ground's. The buildings grade their aprons level and ease the land back over a bank
 * (era/stage-buildings.js): a cliff or a rise said too near one is levelled into it.
 *
 * Every place the level names (its start, its guards, its tasks, its marks, the yard's pieces, the other buildings, the
 * parked vehicles, the grass) is said in the main building's frame: metres from its DOOR, x along its front, y out of
 * it (negative: into its yard). `siteOf(P)` carries them: to the builder's plan metres for its yard, onto the land for
 * the rest, at the apron's floor.
 *
 *   SITE              the cube it is built on where it names none, where the main building is seated, the clearing kept
 *   siteOf(P)         → { recipe, world([x, y]) → [x, y], floor, heading(rad) → rad }
 *
 * Pure but for the builder's own seat (its program read once).
 */
import { buildingSeat } from '../era/stage-buildings.js';

export const SITE = Object.freeze({ cube: 'limestone-crags', at: Object.freeze({ x: 30, y: 46, facing: '-x', floor: 1.5 }), room: 40, hour: 'night' });
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;

const SEATS = new Map();
/** The site a level's words say (see the header). */
export function siteOf(P) {
  const S = P.site, main = S.buildings[0], at = { ...SITE.at, ...(S.at ?? {}) }, key = JSON.stringify([main.use, main.look ?? null, at]);
  if (!SEATS.has(key)) SEATS.set(key, buildingSeat({ use: main.use, at, ...(main.look ? { look: main.look } : {}), apron: 'slab' }, [at.x, at.y], at.facing));
  const seat = SEATS.get(key), D = seat.doorPlan, floor = at.floor;
  // (from the door's frame: to the builder's plan metres, and onto the land)
  const plan = (p) => [r3(D[0] + p[0]), r3(D[1] + p[1])];
  const world = (p) => seat.toWorld(plan(p)).map(r3);
  // (a heading in the door's frame, onto the land: the plan's x turned as the land turns it)
  const o = seat.toWorld([0, 0]), ux = seat.toWorld([1, 0]), turn = Math.atan2(ux[1] - o[1], ux[0] - o[0]);
  const heading = (a) => r3(a + turn);
  const faceOf = (f) => { if (!f) return at.facing; const v = { '+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1] }[f], w = world([v[0], v[1]]), w0 = world([0, 0]), d = [w[0] - w0[0], w[1] - w0[1]]; return Math.abs(d[0]) > Math.abs(d[1]) ? (d[0] > 0 ? '+x' : '-x') : (d[1] > 0 ? '+y' : '-y'); };
  const Y = main.yard ?? {};
  const yard = {
    ...(Y.depth !== undefined ? { depth: Y.depth } : {}), ...(Y.fence !== undefined ? { fence: Y.fence } : {}),
    ...(Y.stacks ? { stacks: Y.stacks.map((s) => ({ ...s, at: plan(s.at) })) } : {}),
    ...(Y.barriers ? { barriers: Y.barriers.map((b) => ({ ...b, at: plan(b.at) })) } : {}),
    ...(Y.masts ? { masts: Y.masts.map(plan) } : {}),
    ...(Y.towers ? { towers: Y.towers.map((t) => ({ ...t, at: plan(t.at) })) } : {}),
  };
  // (the other buildings, each seated where the door's frame puts it, facing as that frame turns its word)
  // (one with no place of its own is seated by the builder beside the trail, where the land takes it)
  const others = S.buildings.slice(1).map(({ facing: f, at: p, ...b }) => { if (!p) return b; const w = world(p); return { ...b, at: { x: w[0], y: w[1], facing: faceOf(f), floor } }; });
  const recipe = {
    kind: 'geocube', cube: { from: S.cube ?? SITE.cube, era: 'gen-7', ...(S.light ? { light: S.light } : {}) }, show: 'path', trail: { ...(S.run ? { run: S.run } : {}), ground: { room: SITE.room, ...(S.ground ?? {}) }, ...(S.rocks ? { rocks: S.rocks } : {}) },
    hour: S.hour ?? SITE.hour, ...(S.weather ? { weather: S.weather } : {}), ...(S.clouds ? { clouds: S.clouds } : {}), ...(S.wet ? { wet: S.wet } : {}), shadows: { actors: true, hour: true }, solid: true,
    buildings: [{ use: main.use, at, ...(main.look ? { look: main.look } : {}), apron: 'slab', ...(Object.keys(yard).length ? { yard } : {}) }, ...others],
    ...(S.parked ? { parked: S.parked.map((v) => { const w = world(v.at); return { vehicle: v.vehicle, at: [w[0], w[1], floor], heading: heading(v.heading ?? 0) }; }) } : {}),
    ...(S.tallGrass ? { tallGrass: { patches: S.tallGrass.map((g) => ({ ...g, at: world(g.at) })) } } : {}),
  };
  return { recipe, world, floor, heading };
}
