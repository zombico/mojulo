import { describe, it, expect } from 'vitest';
import { readGameworld } from './world.js';
import { gameStages, stageEnds } from './levels.js';
import { layTasks } from './tasks.js';
import { townPlan, TOWN_PLACES } from './town-places.js';
import { actionTown } from './action-first-level.js';

// a TOWN's fights (town-places.js): a geotown walked down its main street holds its kept fights at its places, as a
// building's rooms hold them; the action rail's town (action-first-level.js actionTown) the case
const T = actionTown();
const WORLD = { id: 'town-fights', name: 'Town fights', seed: 3, feel: 'fallen-angel', arsenal: { from: 'fallen-angel' }, camera: 'orbit', foes: T.foes, fights: T.fights, levels: { town: T.level } };

describe('a town\'s places', () => {
  it('reads: tasks only where the town is walked down its main street, each at one of its places', () => {
    expect(() => readGameworld(WORLD)).not.toThrow();
    const { route: _r, ...round } = T.level.geotown;
    expect(() => readGameworld({ ...WORLD, levels: { town: { ...T.level, geotown: round } } })).toThrow(/route: 'main'/);
    expect(() => readGameworld({ ...WORLD, levels: { town: { ...T.level, goal: { tasks: [{ fight: 'lane', at: 'nave' }] } } } })).toThrow(/head, street, square/);
    expect(() => readGameworld({ ...WORLD, levels: { town: { ...T.level, geotown: { ...T.level.geotown, neighbourhood: undefined, evoke: undefined, segment: 'houses' } } } })).toThrow(/main street/);
  });

  it('lays each fight in its place, every law holding, along the walk in order, its ends sealed across the street', () => {
    const S = gameStages(WORLD), stage = S.find((s) => s.section === 'geotown');
    expect(stage.label).toBe(T.level.name);
    const P = townPlan(stage.manifest);
    expect(P.findings).toEqual([]);
    expect(P.rooms.map((r) => r.id)).toEqual(Object.keys(TOWN_PLACES));
    const L = layTasks(readGameworld(WORLD), 'town', stage);
    expect(L.findings).toEqual([]);
    expect(L.laid.map((l) => [l.name, l.room, l.kind])).toEqual([['lane', 'head', 'duel'], ['market', 'street', 'melee'], ['warden', 'square', 'boss']]);
    for (const l of L.laid) expect(l.laws.filter((x) => !x.holds).map((x) => x.law), l.name).toEqual([]);
    // (walked in order: each ring farther along the walk than the last, the last before the church door)
    const E = stageEnds(stage.manifest), from = (p) => Math.hypot(p[0] - E.spawn[0], p[1] - E.spawn[1]);
    const rings = L.laid.map((l) => l.fight.anchors.ring.at);
    for (let i = 1; i < rings.length; i++) expect(from(rings[i])).toBeGreaterThan(from(rings[i - 1]));
    // (a street's place sealed at both ends from wall to wall, the square on every open edge)
    const [head, , square] = L.mechanic.arenas, box = P.rooms[0];
    expect(head.seals.length).toBeGreaterThan(2 * Math.floor(box.d / 2.4));
    expect(square.seals.length).toBeGreaterThan(head.seals.length);
    expect(L.mechanic).toMatchObject({ kind: 'wave-gauntlet', arenas: [{}, {}, {}] });
  }, 120_000);

  it('a town not walked down its main street has no places, said', () => {
    expect(townPlan({ kind: 'geocube', show: 'geotown', geotown: { pattern: 'gothic-town' } }).findings[0]).toMatch(/main street/);
  });
});
