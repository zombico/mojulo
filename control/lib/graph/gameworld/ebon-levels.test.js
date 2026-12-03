// THE KNIGHT'S LEVEL PLANS (ebon-levels.js): the Ebon Spirits rail's places, by name or by the pitch's words; a plan's
// level (a shrine the rest before the boss), its fights by role, its light. One plan picked in code (one on a program of
// its own): the concept. Every plan laid and assembled: ebon-levels.deep.test.js.
import { describe, it, expect } from 'vitest';
import { EBON_LEVELS, EBON_LEVEL_IDS, EBON_FIGHTS, ebonLevelPlan, ebonPlanOfWords, praetorOfLevel } from './ebon-levels.js';
import { LIGHT_MOODS } from './action-first-level.js';
import { ACTION_LEVELS } from './action-levels.js';
import { PROGRAMS, planProgram } from '../era/programs.js';

const id = EBON_LEVEL_IDS.find((k) => !Object.values(ACTION_LEVELS).some((A) => A.use === EBON_LEVELS[k].use));

describe('a knight\'s level plan', () => {
  it('walked, lays its building on its own program, its fights in order, a shrine the rest before the boss, its mood\'s light', () => {
    const P = ebonLevelPlan(id, { walk: true }), R = EBON_LEVELS[id];
    expect(PROGRAMS[R.use]).toBeTruthy();
    expect(P.level.building).toMatchObject({ use: R.use, geocube: { from: R.cube.from, inside: R.cube.inside } });
    const T = P.level.goal.tasks;
    expect(T.at(-2)).toEqual({ rest: true, at: expect.any(String) });
    expect(P.fights[T.at(-1).fight].kind).toBe('boss');
    // (its fights by role, the cast's to fill; its boss the Praetor whose arena it is, where one is)
    for (const t of T.filter((x) => x.fight)) {
      const F = P.fights[t.fight], own = F.kind === 'boss' ? praetorOfLevel(id) : null;
      expect(F.waves).toEqual(own ? [{ [own]: 1 }] : EBON_FIGHTS[F.kind]);
    }
    expect(Object.keys(P.level.building.plot)).toEqual(T.map((t) => t.at));
    expect(P.level.building.geocube.light.shade).toBe(LIGHT_MOODS[R.mood].shade);
    // (the shrine's flame lit in its mood, the way on from it lit)
    expect(P.level.building.plot.shrine.torches).toBeGreaterThan(0);
    const other = Object.keys(LIGHT_MOODS).find((m) => m !== R.mood), Q = ebonLevelPlan(id, { mood: other, walk: true });
    expect(Q.grade).toEqual(LIGHT_MOODS[other].grade); expect(Q.level.goal).toEqual(P.level.goal);
    expect(() => ebonLevelPlan('no-such')).toThrow(/Ebon Spirits level plan/);
  });
  it('is the room and the battle: the boss\'s room laid alone, the Praetor\'s duel its one task', () => {
    const P = ebonLevelPlan(id), W = ebonLevelPlan(id, { walk: true }), arena = W.level.goal.tasks.at(-1).at;
    expect(P.level.goal.tasks).toEqual([{ fight: arena, at: arena }]);
    expect(Object.keys(P.fights)).toEqual([arena]); expect(P.fights[arena]).toEqual(W.fights[arena]);
    expect(P.level.building.rooms[arena]).toMatchObject({ ...(EBON_LEVELS[id].rooms[arena] ?? {}), only: true });
    expect(P.level.building.plot).toEqual({ [arena]: W.level.building.plot[arena] });
    const Pl = planProgram({ use: P.level.building.use, rooms: P.level.building.rooms });
    expect([Pl.rooms.map((r) => r.id), Pl.entry, Pl.goal, Pl.links]).toEqual([[arena], arena, arena, []]);
  });
  it('is named by the words a pitch says, the first plan that owns them; none, none', () => {
    expect(ebonPlanOfWords(`The ${EBON_LEVELS[id].words[0].toUpperCase()} of the Praetor`)).toBe(id);
    expect(ebonPlanOfWords('a game about nothing in particular')).toBeNull();
  });
  it('lights the knight\'s world darker than the stylish game\'s high light, the shrine kept lit', () => {
    const mine = [...new Set(Object.values(EBON_LEVELS).map((R) => R.mood))];
    expect(mine.length).toBeGreaterThan(1);
    for (const m of mine) expect(LIGHT_MOODS[m].shade).toBeLessThan(LIGHT_MOODS.cathedral.shade);
  });
});

// THE ARENA'S AIR (a mood's `air`: ebon plans carry it on their building), and its foes on its own floor (a fight up a
// stair stands them there: fights.js). The plan picked in code: one whose boss room is a storey up
import { MEADOWMARK_HERO, readGameworld } from './index.js';
import { gameStages, buildingStage, stageLevelOrder } from './levels.js';
import { layTasks, tasksCast } from './tasks.js';
import { PRAETORS } from './praetors.js';
import { PRIMITIVES } from '../gameroom/primitives.js';
import { EBON_CAST } from './ebon-levels.js';
const BLADE = { id: 'blade', slot: 'right', build: { item: 'sword' }, serves: ['strike'] };
const worldOf = (P) => { const H = MEADOWMARK_HERO.characters.hero; return readGameworld(Object.fromEntries(Object.entries({ ...MEADOWMARK_HERO, id: 'ebon-air', feel: 'ebon-spirits', arsenal: 'auto', foes: { ...EBON_CAST }, fights: P.fights,
  levels: { lv: P.level }, start: undefined, links: undefined, characters: { ...MEADOWMARK_HERO.characters, hero: { ...H, adornment: { items: [BLADE] } } } }).filter(([, v]) => v !== undefined))); };
describe('a knight\'s arena', () => {
  it('hangs in its mood\'s air: its haze, its dust, its torches burning live, its fog gate\'s colour, its own grade', () => {
    const P = ebonLevelPlan(id), M = LIGHT_MOODS[EBON_LEVELS[id].mood], B = P.level.building;
    expect(B).toMatchObject({ atmosphere: M.air.atmosphere, fire: M.air.fire, gate: M.air.gate, grade: M.grade });
    const S = buildingStage(B);
    expect(S).toMatchObject({ atmosphere: M.air.atmosphere, fire: M.air.fire, grade: expect.any(Object) });
    expect(S).not.toHaveProperty('gate');
    const G = worldOf(P), L = layTasks(G, 'lv', gameStages(G).find((s) => s.level === 'lv'));
    expect(L.mechanic.arenas.every((A) => A.gate?.color === M.air.gate)).toBe(true);
    // (a building that says none of it lays none of it)
    const { atmosphere: _a, fire: _f, gate: _g, grade: _r, ...plain } = B;
    expect(Object.keys(buildingStage(plain))).not.toEqual(expect.arrayContaining(['atmosphere']));
  });
  it('a Praetor is solid and so is the knight against it; a blow the knight takes shakes the camera and lights him', () => {
    const G = worldOf(ebonLevelPlan(id)), S = gameStages(G).find((s) => s.level === 'lv'), C = tasksCast(G, 'lv', S), L = layTasks(G, 'lv', S);
    const boss = C.entities.find((e) => e.rule?.boss?.praetor);
    expect(boss.body.collide).toEqual({ a: expect.any(Number), c: expect.any(Number), cz: expect.any(Number) });
    expect(C.pilot.body).toMatchObject({ collide: { a: expect.any(Number), c: expect.any(Number) }, hitTint: expect.any(String) });
    expect(L.mechanic.struck).toEqual({ shake: expect.any(Number) });
    // (a world on a feel that says none of it: no shake, no tint)
    const plain = { ...G, feel: 'fable-of-artesia' };
    expect(layTasks(plain, 'lv', S).mechanic.struck).toBeUndefined();
  });
  it('opens in its pit on the sand, at the duel\'s way in, not up the tiers; a plan with no pit starts where it did', () => {
    const pitOf = (k) => { const P = ebonLevelPlan(k), arena = P.level.goal.tasks[0].at; return P.level.building.plot[arena]?.pit ? P : null; };
    const pit = EBON_LEVEL_IDS.find((k) => pitOf(k)), plain = EBON_LEVEL_IDS.find((k) => !pitOf(k));
    if (!pit) return;
    const G = worldOf(pitOf(pit)), S = gameStages(G).find((s) => s.level === 'lv'), L = layTasks(G, 'lv', S), box = L.laid[0].fight.box;
    expect(L.start[0]).toBeGreaterThanOrEqual(box.x); expect(L.start[0]).toBeLessThanOrEqual(box.x + box.w);
    expect(L.start[1]).toBeGreaterThanOrEqual(box.y); expect(L.start[1]).toBeLessThanOrEqual(box.y + box.d);
    expect(L.mechanic.arenas[0].start).toEqual(L.start);   // (and a death there puts the hero back on it)
    // (at the ring's edge, outside it: the duel woken by the first step in, the camera clear of the tiers behind)
    const ring = L.laid[0].fight.anchors.ring, d = Math.hypot(L.start[0] - ring.at[0], L.start[1] - ring.at[1]);
    expect(d).toBeGreaterThan(ring.r); expect(d).toBeLessThan(ring.r + 1);
    // (its Praetor kept to the sand: its field the fight's ground, a body's width in)
    const boss = tasksCast(G, 'lv', S).entities.find((e) => e.rule?.boss?.praetor), Fd = boss.rule.boss.field;
    expect(Fd[0]).toBeGreaterThan(box.x); expect(Fd[1]).toBeGreaterThan(box.y); expect(Fd[2]).toBeLessThan(box.x + box.w); expect(Fd[3]).toBeLessThan(box.y + box.d);
    // (a shielded Praetor flashes its steel when it blocks; a thrown blow of its keeps its mark on the floor)
    const P = PRAETORS[boss.rule.boss.praetor];
    if (P.shield) expect(boss.body.blockTint).toEqual(expect.any(String));
    for (const m of boss.rule.boss.marked ?? []) expect(['rain', 'barrage', 'lock', 'strafe', 'grid', 'toss', 'venom', 'boulder', 'lances', 'volley']).toContain(P.moves[m].pattern);
    const m = stageLevelOrder(G, S, { ref: 'lv', heroRef: 'hero', start: L.start }).args.manifest;
    expect(m.entities.find((e) => e.pilotable).transform.pos).toEqual(L.start);
    const Gp = worldOf(ebonLevelPlan(plain));
    expect(layTasks(Gp, 'lv', gameStages(Gp).find((s) => s.level === 'lv')).start).toBeUndefined();
  });
  it('stands a fight up a stair on its own floor: its foes on it or its perches, never under it, its boss on it', () => {
    const up = EBON_LEVEL_IDS.find((k) => { const G = worldOf(ebonLevelPlan(k, { walk: true })); return layTasks(G, 'lv', gameStages(G).find((s) => s.level === 'lv')).laid.some((t) => t.kind === 'boss' && t.fight.box.z > 0); });
    if (!up) return;
    const G = worldOf(ebonLevelPlan(up, { walk: true })), L = layTasks(G, 'lv', gameStages(G).find((s) => s.level === 'lv'));
    // (each on its room's floor or up on a perch of it, never on the floor under it; the boss on it)
    for (const t of L.laid) for (const p of t.placed.flat()) expect([t.room, p.at[2] >= t.fight.box.z - 1e-6]).toEqual([t.room, true]);
    const boss = L.laid.find((t) => t.kind === 'boss');
    // (on its floor, or on its dais where the fight's dressing could lay one: gameroom/fight.js, a low step to be seen on)
    for (const p of boss.placed.flat()) expect([0, PRIMITIVES.dais.h]).toContain(Math.round((p.at[2] - boss.fight.box.z) * 1000) / 1000);
  }, 120_000);
});

describe('the knight\'s places scored', () => {
  it('each level\'s exploring piece by its plan\'s light, a mood the orchestra plays, every plan\'s light named', async () => {
    const { EBON_SCORE, ebonScoreCues } = await import('./ebon-levels.js');
    const { SCORE_MOODS } = await import('../beats/field-score.js');
    for (const id of Object.keys(EBON_LEVELS)) expect(SCORE_MOODS).toHaveProperty(EBON_SCORE[EBON_LEVELS[id].mood]);
    const id = Object.keys(EBON_LEVELS)[0];
    expect(ebonScoreCues({ one: id })).toEqual({ 'level:one': EBON_SCORE[EBON_LEVELS[id].mood] });
  });
});
