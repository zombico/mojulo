/**
 * THE MATCH-3 STAGE — Philosopher's Stone lifted onto the World page: the pixelizer core is the referee (its reducer,
 * its seeded dice, its cascade frames: pixelizer/philosophers-stone-core.js, and the saga's levels round it:
 * philosophers-stone-saga.js), and the page only depicts what it says, as the holo arena depicts the tabletop kernel's
 * game (tabletop/holo-arena.js). Each reagent is a faceted MINERAL (match3/sets.js), shaded live by the crystal
 * response (scene/channels/crystal.js cryPatchSource: the glint, the fire, the colour by path), set in an upright slab
 * the player faces, so a cleared run falls under gravity down the board and the refill drops in from above.
 *
 *   readMatch3(spec) → M          { mode?, level?, saga?, reach?, seed?, set?, kit?, title?, menu? } checked:
 *                                 mode    'saga' (the default: a level of the saga, a few moves for its goal, three
 *                                         stars) | 'trial' (the Alchemist's Trial: a score target against a clock that
 *                                         shortens level by level) | 'free' (endless, score only)
 *                                 level   the saga's level played (1..the saga's levels; default 1)
 *                                 saga    the saga's map, { seed?, levels? } (philosophers-stone-saga.js readSaga)
 *                                 reach   the trial's level that wins it (2..20; default 3)
 *                                 seed    the free and trial boards' seed (a saga level has its own)
 *                                 set     the stones (sets.js: 'alchemy' | 'jeweller' | { stones, stone? })
 *                                 kit     the room round the slab (versus-arena.js ARENA_KITS)
 *                                 menu    true: standalone, a title menu of the three modes (the saga, free play, the
 *                                         trial as the cabinet plays it, to the clock's end); hosted, the shell's
 *   match3Board(M) → B            the slab: its cell size, where its top-left cell is, the plane it stands in, the room
 *   match3Manifest(spec) → a `kind: 'stage'` recipe: one room open to the camera, the slab at its back, the `match3` key
 *   match3Data(v) → the page's data: the level, the board, each stone's body (its polytope set as it stands, its gem
 *                                 key, its radius), the optics of every gem key, the light, the level wire's names
 *   match3ClientSource()          the page's client as a classic-script fragment (scene/channels/match3.js inlines it
 *                                 after the core and the saga)
 *   M3_PRODUCTS                   the products' names and the glow each is drawn with
 *
 * Stage coordinates are metres, z up; the room's open side is y = 0, where the camera stands. Pure and deterministic.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';
import { crystalPolytope } from '../polygonizer/crystal-optics.js';
import * as dmath from '../../util/dmath.js';
import { shineOptics } from '../polygonizer/crystal-shine.js';
import { readSaga, sagaLevel } from '../pixelizer/philosophers-stone-saga.js';
import { DEFAULT_W, DEFAULT_H, DEFAULT_REAGENTS } from '../pixelizer/philosophers-stone-core.js';
import { ARENA_KITS } from '../versus/versus-arena.js';
import { MSG_READY, MSG_INIT, MSG_OUTCOME, CONTRACT_VERSION } from '../game/level-contract.js';
import { readMatch3Set, MATCH3_REAGENTS, MATCH3_DEFAULT_SET } from './sets.js';

const SRC = moduleDir(import.meta.url, 'lib/graph/match3');
/** The board's client as a classic-script fragment (import lines and `export ` stripped). */
export const match3ClientSource = () => readFileSync(join(SRC, 'match3.client.js'), 'utf8').replace(/^import[^\n]*\n/gm, '').replace(/^export /gm, '');

export const M3_WIRE = Object.freeze({ ready: MSG_READY, init: MSG_INIT, outcome: MSG_OUTCOME, version: CONTRACT_VERSION });
export const M3_MODES = Object.freeze(['saga', 'trial', 'free']);
export const M3_DEFAULTS = Object.freeze({ mode: 'saga', level: 1, reach: 3, seed: 1, kit: 'gothic-stone' });
/** The products a bigger run mints (the core's kinds), their names, and the glow dial each stone is drawn at. */
export const M3_PRODUCTS = Object.freeze({
  line: Object.freeze({ name: 'Aqua Vitae', glow: 0.5 }),
  area: Object.freeze({ name: 'the Athanor', glow: 0.85 }),
  stone: Object.freeze({ name: 'the Philosopher\'s Stone', glow: 0 }),
});
/** A cell's side (m), a stone's longest extent in cells, the slab's foot over the floor, its depth from the room's back
 * wall, the floor beside it, the room's height, and the centimetres of path a stone is drawn as (colour by path). */
export const M3_CELL = 0.5, M3_STONE = 0.8, M3_FOOT = 0.9, M3_BACK = 2.5, M3_SIDE = 3, M3_H = 8, M3_STONE_CM = 1.2;
/** The key light the stones are lit by (toward it): high, from the player's left, a little in front of the slab. */
export const M3_SUN = Object.freeze([-0.36, -0.58, 0.73]);
// the stones' studio faces behind and above the slab (a jeweller's light box): seen face on, a stone looks through itself
// into the bright softbox and shows its colour, and the sun before it sets the glints
export const M3_UP = Object.freeze([0, 0.7071, 0.7071]);
const KEYS = ['mode', 'level', 'saga', 'reach', 'seed', 'set', 'kit', 'title', 'menu'];
const r3 = (v) => Math.round(v * 1000) / 1000;
const r5 = (v) => Math.round(v * 1e5) / 1e5;
const even = (v) => 2 * Math.ceil(v / 2);
const fail = (m) => { throw new Error(`match3: ${m}`); };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The board's words, checked. */
export function readMatch3(spec = {}) {
  if (!isObj(spec)) fail(`a match-3 board is { ${KEYS.map((k) => `${k}?`).join(', ')} }`);
  for (const k of Object.keys(spec)) if (!KEYS.includes(k)) fail(`a match-3 board has no '${k}' (${KEYS.join(', ')})`);
  const M = { ...M3_DEFAULTS, ...spec };
  if (!M3_MODES.includes(M.mode)) fail(`mode is ${M3_MODES.join(' | ')} (a saga level for its goal in its moves, the timed trial, or endless)`);
  const saga = (() => { try { return readSaga(M.saga, 'saga'); } catch (e) { return fail(e.message); } })();
  if (M.menu !== undefined && typeof M.menu !== 'boolean') fail('menu is true (a title menu of the three modes, standalone) or false');
  if (spec.saga !== undefined && M.mode !== 'saga' && !M.menu) fail('saga is the saga mode\'s map (or the menu\'s)');
  if (!(Number.isInteger(M.level) && M.level >= 1 && M.level <= saga.levels)) fail(`level is the saga's level played, 1 to ${saga.levels}`);
  if (spec.level !== undefined && M.mode !== 'saga') fail('level is the saga mode\'s (the trial climbs its own levels)');
  if (!(Number.isInteger(M.reach) && M.reach >= 2 && M.reach <= 20)) fail('reach is the trial\'s level that wins it, 2 to 20');
  if (spec.reach !== undefined && M.mode !== 'trial') fail('reach is the trial mode\'s');
  if (!(Number.isInteger(M.seed) && M.seed >= 0)) fail('seed is a whole number, 0 or more');
  if (!ARENA_KITS.includes(M.kit)) fail(`kit '${M.kit}' is one of ${ARENA_KITS.join(', ')}`);
  if (M.title !== undefined && typeof M.title !== 'string') fail('title is a string');
  let set;
  try { set = readMatch3Set(M.set ?? MATCH3_DEFAULT_SET); } catch (e) { fail(e.message.replace(/^match3\./, '')); }
  return {
    mode: M.mode, ...(M.mode === 'saga' ? { level: M.level, saga } : M.menu ? { saga } : {}), ...(M.mode === 'trial' ? { reach: M.reach } : {}),
    ...(M.mode !== 'saga' || M.menu ? { seed: M.seed } : {}), set: M.set ?? MATCH3_DEFAULT_SET, kit: M.kit, ...(M.title ? { title: M.title } : {}), ...(M.menu ? { menu: true } : {}),
  };
}

/** The level the board opens on: the saga's spec, or the core's board for the trial and free play. */
function levelOf(M) {
  if (M.mode === 'saga') { const L = sagaLevel(M.level, M.saga.seed); return { W: L.W, H: L.H, reagents: L.reagents, spec: L }; }
  return { W: DEFAULT_W, H: DEFAULT_H, reagents: DEFAULT_REAGENTS, spec: null };
}

/** The slab on the stage: its cells in the plane y = plane, row 0 at the top, and the room round it. */
export function match3Board(M) {
  const { W, H } = levelOf(M);
  const room = { w: even(W * M3_CELL + 2 * M3_SIDE), d: 12, h: M3_H };
  const plane = r3(room.d - M3_BACK);
  const top = r3(M3_FOOT + (H - 0.5) * M3_CELL);
  return { W, H, cell: M3_CELL, plane, origin: [r3(-(W - 1) * M3_CELL / 2), plane, top], centre: [0, plane, r3(M3_FOOT + H * M3_CELL / 2)], room };
}

/** The venue: a stage set with its camera side open, the slab at the room's back. */
export function match3Manifest(spec = {}) {
  const M = readMatch3(spec), B = match3Board(M);
  const title = M.title ?? 'Philosopher\'s Stone';
  const dist = B.H * B.cell * 1.9 + 1.2;
  const camera = { name: 'player', worldFraming: { cameraPosition: [0, r3(B.plane - dist), r3(B.centre[2] + 0.4)], lookAt: [0, B.plane, B.centre[2]], horizontalFov: 58, pictureCenter: [640, 360] } };
  return {
    kind: 'stage',
    kit: M.kit,
    title,
    dress: false,
    viewBox: { width: 1280, height: 720 },
    rooms: [{ id: 'cell', x: r3(-B.room.w / 2), y: 0, w: B.room.w, d: B.room.d, h: B.room.h, open: ['-y'] }],
    lights: 'auto',
    camera,
    match3: { ...M, ...(M.title ? {} : { title }) },
  };
}

// a stone's frame: its c axis toward the player (face: −y) or up the board (up: +z), spun about it
function poseFrame(pose, spin) {
  const c = pose === 'up' ? [0, 0, 1] : [0, -1, 0];
  const x0 = pose === 'up' ? [1, 0, 0] : [1, 0, 0];
  const y0 = [c[1] * x0[2] - c[2] * x0[1], c[2] * x0[0] - c[0] * x0[2], c[0] * x0[1] - c[1] * x0[0]];
  const a = (spin * Math.PI) / 180, ca = dmath.cos(a), sa = dmath.sin(a);   // dmath: the same bits on every CPU
  const x = [0, 1, 2].map((k) => x0[k] * ca + y0[k] * sa), y = [0, 1, 2].map((k) => y0[k] * ca - x0[k] * sa);
  return { x, y, c };
}
/** One stone's body as the page draws it: the polytope set in its pose, its faces, its radius and c axis. */
function stoneBody({ gem, cut, pose }, key, size) {
  const p = crystalPolytope(gem, { size, cut });
  const F = poseFrame(pose, pose === 'up' ? 30 : 0);
  const v = p.vertices.map((q) => [0, 1, 2].map((k) => r5(F.x[k] * q[0] + F.y[k] * q[1] + F.c[k] * q[2])));
  const r = Math.max(...p.vertices.map((q) => Math.hypot(q[0], q[1], q[2])));
  return { key, gem, cut: p.cut, pose, v, f: p.faces, r: r5(r), axis: unit(F.c).map(r5) };
}

/** The page's data: the level, the board on the stage, each stone's body, every gem key's optics, the light, the wire. */
export function match3Data(v = {}) {
  const M = readMatch3(v), B = match3Board(M), L = levelOf(M), set = readMatch3Set(M.set);
  const size = r3(M3_CELL * M3_STONE);
  const stones = {};
  // every reagent's stone, whatever the level opens on: a saga's later levels (and the menu's modes) deal all six
  set.stones.forEach((s, c) => {
    stones[`r${c}`] = stoneBody(s, s.glow ? `${s.gem}~${s.glow}` : s.gem, size);
    stones[`r${c}-line`] = stoneBody(s, `${s.gem}~${M3_PRODUCTS.line.glow}`, size);
    stones[`r${c}-area`] = stoneBody(s, `${s.gem}~${M3_PRODUCTS.area.glow}`, size);
  });
  stones.stone = stoneBody(set.stone, set.stone.gem, r3(size * 1.08));
  const keys = [...new Set(Object.values(stones).map((s) => s.key))].sort();
  return {
    ...M, title: M.title ?? 'Philosopher\'s Stone',
    W: L.W, H: L.H, reagents: L.reagents, ...(L.spec ? { spec: L.spec } : {}),
    board: { cell: B.cell, origin: B.origin, centre: B.centre, plane: B.plane, room: B.room },
    stones, gems: Object.fromEntries(keys.map((k) => [k, shineOptics(k)])),
    sun: unit(M3_SUN).map(r5), up: [...M3_UP], amb: 0.35, cmu: r3(M3_STONE_CM / size),
    names: { reagents: MATCH3_REAGENTS.slice(0, L.reagents), stones: set.stones.slice(0, L.reagents).map((s) => s.gem), products: Object.fromEntries(Object.entries(M3_PRODUCTS).map(([k, p]) => [k, p.name])) },
    wire: M3_WIRE,
  };
}
