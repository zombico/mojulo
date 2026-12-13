/**
 * A STEALTH LEVEL IN A BUILDING — an infiltration level's `ground: { building }` said in a building's own words and
 * built by its program (era/programs.js, era/program-core.js), as a building level's is (levels.js buildingStage): its
 * rooms on its bay kit in its look, stocked by their uses (era/stocking.js: a sea pen's quays its containers, barriers,
 * crates and drums), lit by its own lamps. Nothing here draws a face: it writes the stage's recipe and carries the
 * level's places into it.
 *
 *   { use, seed?, look?, scale?, basement?, in?, fight?, layouts?, clear?, shut?, parked?, cage?, line? }   the building (a use with a hall of its own, its `annex`: a hangar's, a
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
 * to mass, not walked across in the open. `cage: true` stands each parked vehicle behind a locked cage, the cage layout's
 * own mesh (era/room-layouts.js `cage`: its panels and its roof, no gate: shut), a stride off the machine and stood to its
 * height, a test console before it on the side toward the hall's middle, its screens lit with their readouts
 * (compose-dress.js `test-console`): the machine seen and read, never reached. `line: true` stands them in a line down
 * the hall's middle instead, along its length, each in its station, noses one way (an assembly line), the line's console
 * at its far end (its +y or +x end) facing back down it. `layouts` are the program's room layouts (era/room-layouts.js):
 * `{ line: { layout: 'rows', aisle } }` the benches in rows from each wall to the line. `clear: true` leaves the hall bare
 * of its stock (the program's `bare`: a sea pen's quays without their freight), its walls, doors and lamps kept.
 * `shut: true` walls the hall off from the building (the program's `shut`): no doorway into its corridor, the level
 * played in the hall alone.
 * `buildingOf(P)` carries them onto the plan.
 *
 *   buildingOf(P)     → { recipe, world([x, y]) → [x, y], floor, heading(rad) → rad, hall: { min, max }, opening?, wells? }
 *                       (opening: the first lift's rect through the hall's floor, a sea pen's basin; wells: the others)
 *
 * The plan is read once a building (its stage assembled dry to find its hall: the slow part).
 */
import { buildingStage } from './levels.js';
import { assembleStageScene, planStage } from '../era/stage.js';
import { PROGRAMS, withProgram } from '../era/programs.js';
import { footprintOf, PIECES } from '../era/compose-dress.js';
import { readBuildingParked, parkIn, parkedSize, parkable } from '../vehicle-registry/parked.js';

const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const HALLS = new Map();
// a cage round a parked vehicle: the gap between the machine and its mesh, the mesh's least height and its headroom over
// the machine; the console stood before it a hair off the mesh
export const CAGE = Object.freeze({ gap: 1.2, least: 2.4, head: 0.6, off: 0.08 });
// a line of machines down a hall: the room kept at each end, at its far end the console's and a body's at it, and the
// line's floor down its middle
export const LINE = Object.freeze({ end: 8, console: 6, aisle: 9 });
// (at night its bodies lit by its lamps, each throwing its shadow on the floor from the lamp that lights it most: the
// stage's `shade`, the share of the light a surface turned from every lamp keeps, era/stage.js)
export const HALL_SHADE = 0.25;

// the cage's mesh round a box (x0..x1, y0..y1) on the floor, `k` its panels scaled to stand the machine's height: each
// side tiled edge to edge (era/room-layouts.js cage's own tiling), its roof tiles over the whole at the panels' head
function cageOf(room, [x0, y0, x1, y1], k, tag) {
  const M = PIECES['mesh-panel'], R = PIECES['mesh-roof'], out = [];
  const tile = (a, b) => { const n = Math.max(1, Math.round((b - a) / (M.w * k))), w = (b - a) / n; return Array.from({ length: n }, (_, i) => ({ at: r3(a + (i + 0.5) * w), w: r3(w / k) })); };
  const add = (it) => out.push({ ...it, id: `${room}/cage/${tag}-${out.length + 1}`, room, scale: r3(k) });
  for (const t of tile(x0, x1)) { add({ kind: 'mesh-panel', at: [t.at, r3(y0)], facing: '+y', w: t.w }); add({ kind: 'mesh-panel', at: [t.at, r3(y1)], facing: '-y', w: t.w }); }
  for (const t of tile(y0 + M.d * k, y1 - M.d * k)) { add({ kind: 'mesh-panel', at: [r3(x0), t.at], facing: '+x', w: t.w }); add({ kind: 'mesh-panel', at: [r3(x1), t.at], facing: '-x', w: t.w }); }
  const rt = (a, b) => { const n = Math.max(1, Math.round((b - a) / (R.w * k))), w = (b - a) / n; return Array.from({ length: n }, (_, i) => ({ at: r3(a + (i + 0.5) * w), w: r3(w / k) })); };
  for (const a of rt(x0, x1)) for (const b of rt(y0, y1)) add({ kind: 'mesh-roof', at: [a.at, b.at], facing: '+y', w: a.w, d: r3(b.w * (R.d / R.w)), over: true });
  return out;
}

/** The building a level's words say (see the header). */
export function buildingOf(P) {
  const B = P.building, key = JSON.stringify([B, !!P.night]);
  if (!HALLS.has(key)) {
    const role = PROGRAMS[B.use]?.annex?.role, whole = B.in === 'building';
    if (!role && !whole) throw new Error(`infiltration.ground.building.use: '${B.use}' has no hall of its own to play in (a use with an annex: ${Object.keys(PROGRAMS).filter((u) => PROGRAMS[u].annex).join(', ')})`);
    const m0 = buildingStage({ use: B.use, seed: B.seed ?? 1, ...(B.look ? { look: B.look } : {}), ...(B.scale ? { scale: B.scale } : {}) });
    // (at night its windows dark and no day let in: a bay's night, era/bay.js)
    const recipe = { ...m0, program: { ...m0.program, ...(B.basement ? { basement: B.basement } : {}), ...(B.fight ? { fight: B.fight } : {}), ...(B.layouts ? { layouts: B.layouts } : {}), ...(B.clear ? { bare: [whole ? 'lobby' : role] } : {}), ...(B.shut ? { shut: true } : {}) }, ...(P.night ? { time: 'night', shade: B.shade ?? HALL_SHADE } : {}) };
    const dry = assembleStageScene(recipe), hall = dry.rooms.find((r) => r.id.replace(/@\d+$/, '') === (whole ? 'lobby' : role));
    if (!hall) throw new Error(`infiltration.ground.building: the ${B.use} laid no ${whole ? 'lobby' : role}`);
    const lift = (dry.anchors ?? []).find((a) => a.kind === 'lift' && String(a.id).endsWith(`-${role}`));
    // (its vehicles parked: on the wider of the hall's two ends past the opening, a stride off the walls, in the half away
    // from its doorway into the building; parkIn lays them noses across, as many as fit)
    let parked = [];
    if (B.parked !== undefined && B.line) {
      // (a LINE: down the hall's middle along its length, the stations evenly spaced between a margin at each end and the
      // console's room at the far end, noses across it, all one way)
      const W = readBuildingParked(B.parked, 'infiltration.ground.building.parked'), h = hall.box, alongY = h.max[1] - h.min[1] >= h.max[0] - h.min[0];
      const lo = (alongY ? h.min[1] : h.min[0]) + LINE.end, hi = (alongY ? h.max[1] : h.max[0]) - LINE.end - LINE.console, mid = alongY ? (h.min[0] + h.max[0]) / 2 : (h.min[1] + h.max[1]) / 2, n = W.vehicles.length, step = (hi - lo) / n;
      parked = W.vehicles.map((v, k) => { const s = lo + step * (k + 0.5); return { vehicle: parkable(v).vehicle, at: alongY ? [r3(mid), r3(s), h.min[2]] : [r3(s), r3(mid), h.min[2]], heading: alongY ? 0 : r3(Math.PI / 2), seed: (B.seed ?? 1) + k }; });
    } else if (B.parked !== undefined) {
      const W = readBuildingParked(B.parked, 'infiltration.ground.building.parked'), mid = (hall.box.min[0] + hall.box.max[0]) / 2;
      const door = (dry.anchors ?? []).find((a) => a.kind === 'doorway' && String(a.id).includes(`-${role}@`) && Math.abs(a.at[2] - hall.box.min[2]) < 1.5);
      const [x0, x1] = !door ? [hall.box.min[0], hall.box.max[0]] : door.at[0] < mid ? [mid, hall.box.max[0]] : [hall.box.min[0], mid];
      const o = lift?.rect, lo = o ? o[1] - hall.box.min[1] : 0, hi = o ? hall.box.max[1] - o[3] : 0, M = 3;
      const strip = !o ? { y0: hall.box.min[1] + M, y1: hall.box.max[1] - M } : lo >= hi ? { y0: hall.box.min[1] + M, y1: o[1] - 1.5 } : { y0: o[3] + 1.5, y1: hall.box.max[1] - M };
      parked = parkIn({ x: x0 + M, y: strip.y0, w: x1 - x0 - 2 * M, d: strip.y1 - strip.y0, z: hall.box.min[2] }, W.vehicles, { seed: B.seed ?? 1, wear: W.wear, ...(W.livery ? { livery: W.livery } : {}) });
    }
    // (nothing the building is dressed with stands over a parked vehicle: its stock and its cover laid as the stage lays
    // them, and those over a vehicle's floor and a stride round it left out; the stage given that list as its own)
    // (caged, the room kept round it is its cage's, its console's and a body's at the console)
    let props = null;
    if (parked.length) {
      const C = PIECES['test-console'], room = B.cage ? C.d + 1.6 : 0;
      const cages = parked.map((p) => { const v = parkedSize(p.vehicle), c = Math.abs(Math.cos(p.heading ?? 0)), s = Math.abs(Math.sin(p.heading ?? 0)), hx = (c * v.L + s * v.W) / 2, hy = (s * v.L + c * v.W) / 2; return { at: p.at, hx, hy, H: v.H }; });
      const boxes = cages.map((q) => { const m = 1.2 + (B.cage ? CAGE.gap : 0); return { min: [q.at[0] - q.hx - m, q.at[1] - q.hy - m - (q.at[1] > (hall.box.min[1] + hall.box.max[1]) / 2 ? room : 0)], max: [q.at[0] + q.hx + m, q.at[1] + q.hy + m + (q.at[1] <= (hall.box.min[1] + hall.box.max[1]) / 2 ? room : 0)] }; });
      const laid = planStage(withProgram(recipe)).props ?? [];
      const over = (it) => { if (it.wall) return false; const f = footprintOf(it); return boxes.some((b) => f.min[0] < b.max[0] && f.max[0] > b.min[0] && f.min[1] < b.max[1] && f.max[1] > b.min[1]); };
      if (laid.some(over) || B.cage) props = laid.filter((it) => !over(it));
      // (a line's console at its far end, its back to the end wall's side, facing back down the line)
      if (B.line) {
        const h = hall.box, alongY = h.max[1] - h.min[1] >= h.max[0] - h.min[0], end = (alongY ? h.max[1] : h.max[0]) - LINE.end - LINE.console / 2, mid = alongY ? (h.min[0] + h.max[0]) / 2 : (h.min[1] + h.max[1]) / 2;
        boxes.push(alongY ? { min: [mid - 3, end - 3], max: [mid + 3, end + 3] } : { min: [end - 3, mid - 3], max: [end + 3, mid + 3] });
        // (and the line's own floor, its stations and the aisle down it, kept clear its whole length: LINE.aisle wide)
        const a0 = (alongY ? h.min[1] : h.min[0]) + LINE.end - 2, a1 = end, half = LINE.aisle / 2;
        boxes.push(alongY ? { min: [mid - half, a0], max: [mid + half, a1] } : { min: [a0, mid - half], max: [a1, mid + half] });
        props = laid.filter((it) => !over(it));
        props.push({ id: `${hall.id}/line/console`, kind: 'test-console', room: hall.id, at: alongY ? [r3(mid), r3(end)] : [r3(end), r3(mid)], facing: alongY ? '-y' : '-x' });
      }
      if (B.cage) cages.forEach((q, n) => {
        const R = [q.at[0] - q.hx - CAGE.gap, q.at[1] - q.hy - CAGE.gap, q.at[0] + q.hx + CAGE.gap, q.at[1] + q.hy + CAGE.gap], k = Math.max(1, (q.H + CAGE.head) / CAGE.least);
        props.push(...cageOf(hall.id, R, k, `${n + 1}`));
        // (its console on the side toward the hall's middle, its back to the mesh, its screens to the hall)
        const north = q.at[1] <= (hall.box.min[1] + hall.box.max[1]) / 2, y = north ? R[3] + CAGE.off + C.d / 2 : R[1] - CAGE.off - C.d / 2;
        props.push({ id: `${hall.id}/cage/console-${n + 1}`, kind: 'test-console', room: hall.id, at: [r3(q.at[0]), r3(y)], facing: north ? '+y' : '-y' });
      });
    }
    // (and its other openings through the hall's floor, past the first: a platform's well, kept dry of the basin's water)
    const wells = (dry.anchors ?? []).filter((a) => a.kind === 'lift' && a !== lift && a.rect && String(a.id).includes(`-${role}`)).map((a) => a.rect);
    HALLS.set(key, { recipe: { ...recipe, ...(parked.length ? { parked } : {}), ...(props ? { props } : {}) }, hall: hall.box, whole, ...(lift ? { opening: lift.rect } : {}), ...(wells.length ? { wells } : {}) });
    if (HALLS.size > 4) HALLS.delete(HALLS.keys().next().value);
  }
  // (the frame's origin: the hall's middle, or the lobby's front doorway, its way in: the program's lobby opens on -y)
  const H = HALLS.get(key), c = H.whole ? [(H.hall.min[0] + H.hall.max[0]) / 2, H.hall.min[1]] : [(H.hall.min[0] + H.hall.max[0]) / 2, (H.hall.min[1] + H.hall.max[1]) / 2], floor = r3(H.hall.min[2]);
  const world = (p) => [r3(c[0] + p[0]), r3(c[1] + p[1])];
  return { recipe: H.recipe, world, floor, heading: (a) => a, hall: H.hall, ...(H.opening ? { opening: H.opening } : {}), ...(H.wells ? { wells: H.wells } : {}) };
}
