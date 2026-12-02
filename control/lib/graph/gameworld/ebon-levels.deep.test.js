// THE KNIGHT'S LEVEL PLANS, every one (ebon-levels.js): laid on a world on the Ebon Spirits feel and kit, each of its
// fights stands in its room by the room's laws (nothing left out but a cover piece before a doorway), its shrine is the
// gauntlet's rest before the boss's arena, and its building assembles in its kit and cube with its rooms' light.
import { describe, it, expect } from 'vitest';
import { MEADOWMARK_HERO, readGameworld } from './index.js';
import { gameStages } from './levels.js';
import { layTasks } from './tasks.js';
import { EBON_CAST, EBON_LEVELS, EBON_LEVEL_IDS, ebonLevelPlan } from './ebon-levels.js';
import { assembleStageScene } from '../era/stage.js';
import { withProgram } from '../era/programs.js';

const BLADE = { id: 'blade', slot: 'right', build: { item: 'sword' }, serves: ['strike'] };
const H = MEADOWMARK_HERO.characters.hero;
const worldOf = (P) => readGameworld(Object.fromEntries(Object.entries({ ...MEADOWMARK_HERO, id: 'ebon-plan-test', feel: 'ebon-spirits', arsenal: 'auto', foes: { ...EBON_CAST }, fights: P.fights,
  levels: { lv: P.level }, start: undefined, links: undefined, characters: { ...MEADOWMARK_HERO.characters, hero: { ...H, adornment: { items: [BLADE] } } } }).filter(([, v]) => v !== undefined)));

describe('every Ebon Spirits level plan', () => {
  for (const id of EBON_LEVEL_IDS) it(`${id}, walked: its fights stand in their rooms by the laws, its shrine before the boss, and it assembles lit`, () => {
    const G = worldOf(ebonLevelPlan(id, { walk: true })), stage = gameStages(G).find((s) => s.level === 'lv'), L = layTasks(G, 'lv', stage);
    expect(L.findings.filter((f) => !/left out before a doorway/.test(f)), id).toEqual([]);
    const fought = EBON_LEVELS[id].tasks.filter(([, k]) => k !== 'rest');
    expect(L.laid.map((t) => [t.room, t.kind]), id).toEqual(fought);
    for (const t of L.laid) for (const l of t.laws) if (l) expect(l.ok, `${id}/${t.room} ${l.law ?? l.id}`).not.toBe(false);
    expect(L.rests, id).toEqual([{ at: expect.any(Array), arena: fought.length - 1, ...(L.rests[0].at[2] > 0 ? { planar: false } : {}) }]);
    // (a room up the stair is fought, and rested in, on its own floor)
    const up = new Set(withProgram(stage.manifest).rooms.filter((r) => r.storey > 0).map((r) => r.id));
    for (const t of L.laid) expect([t.room, t.fight.box.z > 0], id).toEqual([t.room, up.has(t.room)]);
    const X = assembleStageScene(stage.manifest, { formLit: true });
    expect(X.faces.length, id).toBeGreaterThan(1000); expect(X.lights.length, id).toBeGreaterThan(0);
  }, 240_000);
  for (const id of EBON_LEVEL_IDS) it(`${id}: the room and the battle, the Praetor's duel by its room's laws on the ground, and it assembles lit`, () => {
    const G = worldOf(ebonLevelPlan(id)), stage = gameStages(G).find((s) => s.level === 'lv'), L = layTasks(G, 'lv', stage);
    expect(L.findings.filter((f) => !/left out before a doorway/.test(f)), id).toEqual([]);
    const arena = EBON_LEVELS[id].tasks.find(([, k]) => k === 'boss')[0];
    expect(withProgram(stage.manifest).rooms.map((r) => [r.id, r.storey ?? 0]), id).toEqual([[arena, 0]]);
    expect(L.laid.map((t) => [t.room, t.kind, t.fight.box.z]), id).toEqual([[arena, 'boss', 0]]);
    for (const l of L.laid[0].laws) if (l) expect(l.ok, `${id} ${l.law ?? l.id}`).not.toBe(false);
    expect(L.rests ?? [], id).toEqual([]);
    const X = assembleStageScene(stage.manifest, { formLit: true });
    // (lit by its lamps or by its fires: the pit's braziers its only light)
    expect(X.faces.length, id).toBeGreaterThan(500); expect(X.lights.length + (X.fireSources?.length ?? 0), id).toBeGreaterThan(0);
  }, 240_000);
});
