/**
 * A BOSS'S LAIR — the level of its own a boss of the boss shelf is fought in (a bestiary entry that stands as one,
 * gameworld/foes.js isDirected: Artesia's hydra, a dragon). A world map whose climax beat calls such a boss has it taken off the
 * climax (the castle heights end on their keep's door) and laid one page more after its last: a CAVE CHAMBER (the
 * dungeon kind, architecture/dungeon-designer.js), its rock cold and mid-dark under one live fire so the beast stands off
 * it, the hero come in at its mouth and the boss coiled toward its back wall, the chase held low behind the hero on the
 * line from the boss (worlds/controllable/rules-basic.js follow `face`) so it looms; won by bringing it down.
 *
 *   LAIR                        the chamber, its rock, its light, where the two stand, the camera's words, and the light
 *                               its bodies are drawn under (`cast`: the lair's own, every body lit by the level as the
 *                               hero is: the manifest's castLight)
 *   lairBossOf(G, glyphs)       → { kind, beat } the climax beat's boss where it stands as a boss of the shelf, else null
 *   withoutLairBoss(glyphs, b)  → the glyphs with that beat's foes taken off it (the climax then holds nothing)
 *   lairStage(level, index, b, G, run?) → the lair's stage (levels.js gameStages); `run` its CAVE RUN (readLairRun)
 *   LAIR_RUN / readLairRun(v, at) → a lair reached through a short cave run (a glyph level's `lair`: { run, find? }):
 *                               chambers laid north of the lair along +y, the mouth she comes in at, a hall where a
 *                               band stands (`run` { <foe>: n }), a niche off it holding a find (`find`, an item), and
 *                               the lair; the boss kept to the lair (its room: no move till she comes in) and the chase
 *                               facing it only there (`camera.faceIn`). No `lair`, the lair as it was, byte for byte.
 *   lairRunWalls()              → the run's walls a body feels (the page's box colliders, worlds/controllable/core.js
 *                                 resolveBlocking): a cave's faces are a skin a foot finds the floor of, never a wall,
 *                                 so each chamber is ringed by boxes, broken where its tunnels come in, and each tunnel
 *                                 walled down both sides of its walked lane
 *   lairArena()                 → the arena words a boss's phase event reads (its floor's centre and reach: a dragon's
 *                                 rise sets its rim burning)
 *
 * Pure.
 */
import { bestiaryOf, isDirected } from './foes.js';
import { VEHICLES } from '../boss/vehicles.js';
import { DRAGONS } from '../boss/dragons.js';

export const LAIR = Object.freeze({
  chamber: Object.freeze({ id: 'lair', at: Object.freeze([0, 0]), radius: 28, height: 22 }),
  // (cold, mid-dark rock: a warm beast stands off it; the fire's light a little cooled with it)
  style: Object.freeze({ palette: Object.freeze({ floor: '#59606c', wall: '#666e7c', ceiling: '#474c56' }), texture: 'rock-cave' }),
  lighting: Object.freeze({ ambient: 0.34, fireIntensity: 3.2, tint: Object.freeze([0.92, 0.96, 1.08]) }),
  // (the boss coiled toward the back wall facing the mouth, the hero come in at the mouth facing it; dropped onto the
  // cave's floor from `drop` m, which undulates)
  boss: Object.freeze([-6, 0, 0]), hero: Object.freeze([6, 1.5]), drop: 3,
  // (the bodies' light, the cast rig's (color-theorist/cave-rig.js): the fire's warm key thrown high from one side of the
  // line the two face each other on (a three-quarter key: it models them both and never glares straight back down the
  // chase, as a key from behind the camera does off a wing's gloss); the rock's cold light, under a sky's, filling them;
  // the floor's bounce; the walls' rim faint)
  cast: Object.freeze({ fire: '#ffb070', key: 0.8, ambient: 0.3, tint: Object.freeze([0.92, 0.96, 1.08]), floor: '#59606c', wall: '#666e7c', toLight: Object.freeze([0.2, 0.6, 0.78]), rim: 0.18 }),
  // (the chase: low, close, off the shoulder, its look lifted toward the boss)
  camera: Object.freeze({ dist: 4.2, height: 0.9, shoulder: 1.1, lookH: 1.4, faceH: 7.5, faceMix: 0.6 }),
});

// (the run's chambers north of the lair along +y, so the lair is a span of y the boss's room and the chase's facing read;
// tunnels from the mouth to the hall, the hall to its niche and to the lair. The boss at the lair's south, facing the
// way in; the band round the hall's middle)
export const LAIR_RUN = Object.freeze({
  chambers: Object.freeze([
    Object.freeze({ id: 'mouth', at: Object.freeze([0, 98]), radius: 8, height: 8 }),
    Object.freeze({ id: 'hall', at: Object.freeze([0, 62]), radius: 13, height: 10 }),
    Object.freeze({ id: 'niche', at: Object.freeze([-25, 62]), radius: 6, height: 7 }),
  ]),
  tunnels: Object.freeze([
    Object.freeze({ from: 'mouth', to: 'hall', radius: 2.6 }), Object.freeze({ from: 'hall', to: 'niche', radius: 2.2 }),
    Object.freeze({ from: 'hall', to: 'lair', radius: 3.2 }),
  ]),
  hero: Object.freeze([0, 98]), boss: Object.freeze([0, -8, 0]), hall: Object.freeze([0, 62]), niche: Object.freeze([-25, 62]),
  // (the boss GUARDS its lair, worlds/controllable/mind.js `guard`: a target farther than this from where it stands is
  // not its business, so it holds its ground till she comes in, never walking out up the cave to her)
  guard: 30,
  // (the lair's span of y, its room: the boss still till she is in it, the chase facing it there; z its floor to its roof, the lair's height: a flight held under it)
  room: Object.freeze([-28, 28, -10, 22]),
});
// (a box ARC m along a chamber's ring, its inner side DEPTH m short of the rock; a tunnel's lane, LANE of its radius each
// side of its line, its walls run WALL m into the chambers it joins; every box from under the floor to the roof)
const WALLS = Object.freeze({ arc: 2, inset: 0.6, box: 2, lane: 0.7, into: 2, under: -2 });
const r2 = (v) => Math.round(v * 100) / 100;
export function lairRunWalls() {
  const all = [{ ...LAIR.chamber, elevation: 0 }, ...LAIR_RUN.chambers.map((c) => ({ ...c, elevation: 0 }))], byId = Object.fromEntries(all.map((c) => [c.id, c]));
  const box = (x0, y0, x1, y1, top) => ({ min: [r2(x0), r2(y0), WALLS.under], max: [r2(x1), r2(y1), top] });
  // (each tunnel's lane: its axis (the run's tunnels run along x or y), its line, its half-width, the span between its two rims)
  const lanes = LAIR_RUN.tunnels.map((t) => {
    const A = byId[t.from], B = byId[t.to], ax = Math.abs(B.at[0] - A.at[0]) > Math.abs(B.at[1] - A.at[1]) ? 0 : 1, sg = Math.sign(B.at[ax] - A.at[ax]);
    return { ax, line: A.at[1 - ax], half: t.radius * WALLS.lane, from: A.at[ax] + sg * (A.radius - WALLS.into), to: B.at[ax] - sg * (B.radius - WALLS.into), top: Math.max(A.height, B.height) };
  });
  const out = [];
  for (const C of all) {
    const R = C.radius + WALLS.inset, n = Math.ceil((2 * Math.PI * R) / WALLS.arc), h = WALLS.box / 2;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI, cx = C.at[0] + R * Math.cos(a), cy = C.at[1] + R * Math.sin(a);
      // (broken where a lane comes through it: a box whose span across the lane meets the lane, near the lane's ends)
      const open = lanes.some((L) => { const c = [cx, cy], lo = Math.min(L.from, L.to) - WALLS.into - WALLS.box, hi = Math.max(L.from, L.to) + WALLS.into + WALLS.box; return c[L.ax] > lo && c[L.ax] < hi && Math.abs(c[1 - L.ax] - L.line) < L.half + h; });
      if (!open) out.push(box(cx - h, cy - h, cx + h, cy + h, C.height));
    }
  }
  for (const L of lanes) {
    const lo = Math.min(L.from, L.to), hi = Math.max(L.from, L.to);
    for (const s of [-1, 1]) {
      const a0 = L.line + s * L.half, a1 = a0 + s * WALLS.box, [q0, q1] = [Math.min(a0, a1), Math.max(a0, a1)];
      out.push(L.ax === 1 ? box(q0, lo, q1, hi, L.top) : box(lo, q0, hi, q1, L.top));
    }
  }
  return out;
}

export function readLairRun(v, at) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(`gameworld: ${at} is { run: { <foe>: n }, find? }: the band in its cave's hall, and a find in its niche`);
  for (const k of Object.keys(v)) if (!['run', 'find'].includes(k)) throw new Error(`gameworld: ${at}.${k} is not a lair's word (run, find)`);
  const R = v.run;
  if (!R || typeof R !== 'object' || Array.isArray(R) || !Object.keys(R).length || !Object.entries(R).every(([k, n]) => typeof k === 'string' && Number.isInteger(n) && n >= 1 && n <= 6)) throw new Error(`gameworld: ${at}.run is the band in its cave's hall, { <foe>: 1..6 }`);
  if (v.find !== undefined && !(typeof v.find === 'string' && v.find.trim())) throw new Error(`gameworld: ${at}.find is the item lying in its cave's niche`);
  return { run: { ...R }, ...(v.find ? { find: v.find } : {}) };
}

const sketchOf = (glyphs) => glyphs?.grid?.sketch ?? glyphs?.sketch ?? null;

export function lairBossOf(G, glyphs) {
  const beats = sketchOf(glyphs)?.scenario?.beats ?? [], B = bestiaryOf(G);
  for (const b of beats) {
    if (b.kind !== 'climax' || !b.foes) continue;
    const kind = Object.keys(b.foes).find((k) => isDirected(B[k]));
    if (kind) return { kind, beat: b.id };
  }
  return null;
}

export function withoutLairBoss(glyphs, boss) {
  const strip = (sk) => ({ ...sk, scenario: { ...sk.scenario, beats: sk.scenario.beats.map((b) => (b.id === boss.beat ? (({ foes: _f, ...x }) => x)(b) : b)) } });
  if (glyphs.grid?.sketch) return { ...glyphs, grid: { ...glyphs.grid, sketch: strip(glyphs.grid.sketch) } };
  return { ...glyphs, sketch: strip(glyphs.sketch) };
}

export function lairStage(level, index, boss, G, run = null) {
  const E = bestiaryOf(G)[boss.kind], row = E.dragon ? DRAGONS[E.dragon] : VEHICLES[E.vehicle];
  const chambers = [{ ...LAIR.chamber, at: [...LAIR.chamber.at] }, ...(run ? LAIR_RUN.chambers.map((c) => ({ ...c, at: [...c.at] })) : [])];
  return { level, node: 'lair', section: 'lair', index, boss: boss.kind, label: `${row.name}'s lair`, ...(run ? { run: structuredClone(run) } : {}),
    manifest: { kind: 'dungeon', chambers, ...(run ? { tunnels: LAIR_RUN.tunnels.map((t) => ({ ...t })), colliders: lairRunWalls() } : {}), style: structuredClone(LAIR.style), lighting: structuredClone(LAIR.lighting), fire: true, castLight: { cave: structuredClone(LAIR.cast) } } };
}

export const lairArena = () => ({ center: [...LAIR.chamber.at], r: LAIR.chamber.radius, z: 0 });
