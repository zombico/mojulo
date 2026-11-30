/**
 * A STEALTH LEVEL IN A BUILDING — an infiltration level's `ground: { building }` said in a building's own words and
 * built by its program (era/programs.js, era/program-core.js), as a building level's is (levels.js buildingStage): its
 * rooms on its bay kit in its look, stocked by their uses (era/stocking.js: a sea pen's quays its containers, barriers,
 * crates and drums), lit by its own lamps. Nothing here draws a face: it writes the stage's recipe and carries the
 * level's places into it.
 *
 *   { use, seed?, look?, basement? }   the building (a use with a hall of its own, its `annex`: a hangar's, a sea pen's)
 *                                      and its program's basement (`{ hall, lift? }`: the undercroft under its hall and
 *                                      the opening through its floor, a sea pen's basin)
 *
 * Every place the level names (its start, its guards, its tasks, its marks, a moored ship) is said from the middle of
 * the building's HALL on its floor: x across the plan, y along it, metres. `buildingOf(P)` carries them onto the plan.
 *
 *   buildingOf(P)     → { recipe, world([x, y]) → [x, y], floor, heading(rad) → rad, hall: { min, max }, opening? }
 *
 * The plan is read once a building (its stage assembled dry to find its hall: the slow part).
 */
import { buildingStage } from './levels.js';
import { assembleStageScene } from '../era/stage.js';
import { PROGRAMS } from '../era/programs.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const HALLS = new Map();

/** The building a level's words say (see the header). */
export function buildingOf(P) {
  const B = P.building, key = JSON.stringify(B);
  if (!HALLS.has(key)) {
    const role = PROGRAMS[B.use]?.annex?.role;
    if (!role) throw new Error(`infiltration.ground.building.use: '${B.use}' has no hall of its own to play in (a use with an annex: ${Object.keys(PROGRAMS).filter((u) => PROGRAMS[u].annex).join(', ')})`);
    const m0 = buildingStage({ use: B.use, seed: B.seed ?? 1, ...(B.look ? { look: B.look } : {}) });
    const recipe = { ...m0, program: { ...m0.program, ...(B.basement ? { basement: B.basement } : {}) } };
    const dry = assembleStageScene(recipe), hall = dry.rooms.find((r) => r.id.replace(/@\d+$/, '') === role);
    if (!hall) throw new Error(`infiltration.ground.building: the ${B.use} laid no ${role}`);
    const lift = (dry.anchors ?? []).find((a) => a.kind === 'lift' && String(a.id).endsWith(`-${role}`));
    HALLS.set(key, { recipe, hall: hall.box, ...(lift ? { opening: lift.rect } : {}) });
    if (HALLS.size > 4) HALLS.delete(HALLS.keys().next().value);
  }
  const H = HALLS.get(key), c = [(H.hall.min[0] + H.hall.max[0]) / 2, (H.hall.min[1] + H.hall.max[1]) / 2], floor = r3(H.hall.min[2]);
  const world = (p) => [r3(c[0] + p[0]), r3(c[1] + p[1])];
  return { recipe: H.recipe, world, floor, heading: (a) => a, hall: H.hall, ...(H.opening ? { opening: H.opening } : {}) };
}
