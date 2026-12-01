/**
 * A STEALTH LEVEL IN A BUILDING — an infiltration level's `ground: { building }` said in a building's own words and
 * built by its program (era/programs.js, era/program-core.js), as a building level's is (levels.js buildingStage): its
 * rooms on its bay kit in its look, stocked by their uses (era/stocking.js: a sea pen's quays its containers, barriers,
 * crates and drums), lit by its own lamps. Nothing here draws a face: it writes the stage's recipe and carries the
 * level's places into it.
 *
 *   { use, seed?, look?, scale?, basement?, in?, fight?, parked? }   the building (a use with a hall of its own, its `annex`: a hangar's, a
 *                                      sea pen's), its program's basement (`{ hall, lift? }`: the undercroft under its
 *                                      hall and the opening through its floor, a sea pen's basin), and the vehicles parked
 *                                      in its hall (vehicle-registry/parked.js: `true`, a truck and a carrier, or a list),
 *                                      side by side on the wider of the floor's two ends past the opening, in the half
 *                                      away from its doorway into the building (the way in kept clear)
 *
 * Every place the level names (its start, its guards, its tasks, its marks, a moored ship) is said from the middle of
 * the building's HALL on its floor: x across the plan, y along it, metres; or, `in: 'building'` (the whole of it played,
 * its corridors and rooms: a lab wing walked through), from its WAY IN, the middle of its lobby's front doorway, on the
 * lobby's floor, y going in. `scale` lays it larger (era/program-core.js, 1 to 2: a third-person camera's room).
 * `fight` lays it as a fighting map, the program's own dials (era/programs.js FIGHT): `{ cover: true }` its halls broken
 * by their own stock (stocking.js HALL_COVER) on a seeded lattice, a baffle off each doorway: a floor crossed from mass
 * to mass, not walked across in the open.
 * `buildingOf(P)` carries them onto the plan.
 *
 *   buildingOf(P)     → { recipe, world([x, y]) → [x, y], floor, heading(rad) → rad, hall: { min, max }, opening? }
 *
 * The plan is read once a building (its stage assembled dry to find its hall: the slow part).
 */
import { buildingStage } from './levels.js';
import { assembleStageScene, planStage } from '../era/stage.js';
import { PROGRAMS, withProgram } from '../era/programs.js';
import { footprintOf } from '../era/compose-dress.js';
import { readBuildingParked, parkIn, parkedSize } from '../vehicle-registry/parked.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const HALLS = new Map();

/** The building a level's words say (see the header). */
export function buildingOf(P) {
  const B = P.building, key = JSON.stringify(B);
  if (!HALLS.has(key)) {
    const role = PROGRAMS[B.use]?.annex?.role, whole = B.in === 'building';
    if (!role && !whole) throw new Error(`infiltration.ground.building.use: '${B.use}' has no hall of its own to play in (a use with an annex: ${Object.keys(PROGRAMS).filter((u) => PROGRAMS[u].annex).join(', ')})`);
    const m0 = buildingStage({ use: B.use, seed: B.seed ?? 1, ...(B.look ? { look: B.look } : {}), ...(B.scale ? { scale: B.scale } : {}) });
    // (at night its windows dark and no day let in: a bay's night, era/bay.js)
    const recipe = { ...m0, program: { ...m0.program, ...(B.basement ? { basement: B.basement } : {}), ...(B.fight ? { fight: B.fight } : {}) }, ...(P.night ? { time: 'night' } : {}) };
    const dry = assembleStageScene(recipe), hall = dry.rooms.find((r) => r.id.replace(/@\d+$/, '') === (whole ? 'lobby' : role));
    if (!hall) throw new Error(`infiltration.ground.building: the ${B.use} laid no ${whole ? 'lobby' : role}`);
    const lift = (dry.anchors ?? []).find((a) => a.kind === 'lift' && String(a.id).endsWith(`-${role}`));
    // (its vehicles parked: on the wider of the hall's two ends past the opening, a stride off the walls, in the half away
    // from its doorway into the building; parkIn lays them noses across, as many as fit)
    let parked = [];
    if (B.parked !== undefined) {
      const W = readBuildingParked(B.parked, 'infiltration.ground.building.parked'), mid = (hall.box.min[0] + hall.box.max[0]) / 2;
      const door = (dry.anchors ?? []).find((a) => a.kind === 'doorway' && String(a.id).includes(`-${role}@`) && Math.abs(a.at[2] - hall.box.min[2]) < 1.5);
      const [x0, x1] = !door ? [hall.box.min[0], hall.box.max[0]] : door.at[0] < mid ? [mid, hall.box.max[0]] : [hall.box.min[0], mid];
      const o = lift?.rect, lo = o ? o[1] - hall.box.min[1] : 0, hi = o ? hall.box.max[1] - o[3] : 0, M = 3;
      const strip = !o ? { y0: hall.box.min[1] + M, y1: hall.box.max[1] - M } : lo >= hi ? { y0: hall.box.min[1] + M, y1: o[1] - 1.5 } : { y0: o[3] + 1.5, y1: hall.box.max[1] - M };
      parked = parkIn({ x: x0 + M, y: strip.y0, w: x1 - x0 - 2 * M, d: strip.y1 - strip.y0, z: hall.box.min[2] }, W.vehicles, { seed: B.seed ?? 1, wear: W.wear, ...(W.livery ? { livery: W.livery } : {}) });
    }
    // (nothing the building is dressed with stands over a parked vehicle: its stock and its cover laid as the stage lays
    // them, and those over a vehicle's floor and a stride round it left out; the stage given that list as its own)
    let props = null;
    if (parked.length) {
      const boxes = parked.map((p) => { const v = parkedSize(p.vehicle), c = Math.abs(Math.cos(p.heading ?? 0)), s = Math.abs(Math.sin(p.heading ?? 0)), hx = (c * v.L + s * v.W) / 2 + 1.2, hy = (s * v.L + c * v.W) / 2 + 1.2; return { min: [p.at[0] - hx, p.at[1] - hy], max: [p.at[0] + hx, p.at[1] + hy] }; });
      const laid = planStage(withProgram(recipe)).props ?? [];
      const over = (it) => { if (it.wall) return false; const f = footprintOf(it); return boxes.some((b) => f.min[0] < b.max[0] && f.max[0] > b.min[0] && f.min[1] < b.max[1] && f.max[1] > b.min[1]); };
      if (laid.some(over)) props = laid.filter((it) => !over(it));
    }
    HALLS.set(key, { recipe: { ...recipe, ...(parked.length ? { parked } : {}), ...(props ? { props } : {}) }, hall: hall.box, whole, ...(lift ? { opening: lift.rect } : {}) });
    if (HALLS.size > 4) HALLS.delete(HALLS.keys().next().value);
  }
  // (the frame's origin: the hall's middle, or the lobby's front doorway, its way in: the program's lobby opens on -y)
  const H = HALLS.get(key), c = H.whole ? [(H.hall.min[0] + H.hall.max[0]) / 2, H.hall.min[1]] : [(H.hall.min[0] + H.hall.max[0]) / 2, (H.hall.min[1] + H.hall.max[1]) / 2], floor = r3(H.hall.min[2]);
  const world = (p) => [r3(c[0] + p[0]), r3(c[1] + p[1])];
  return { recipe: H.recipe, world, floor, heading: (a) => a, hall: H.hall, ...(H.opening ? { opening: H.opening } : {}) };
}
