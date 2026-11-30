// THE KNIGHT'S LEVEL PLANS (ebon-levels.js): the Ebon Spirits rail's places, by name or by the pitch's words; a plan's
// level (a shrine the rest before the boss), its fights by role, its light. One plan picked in code (one on a program of
// its own): the concept. Every plan laid and assembled: ebon-levels.deep.test.js.
import { describe, it, expect } from 'vitest';
import { EBON_LEVELS, EBON_LEVEL_IDS, EBON_FIGHTS, ebonLevelPlan, ebonPlanOfWords, praetorOfLevel } from './ebon-levels.js';
import { LIGHT_MOODS } from './action-first-level.js';
import { ACTION_LEVELS } from './action-levels.js';
import { PROGRAMS } from '../era/programs.js';

const id = EBON_LEVEL_IDS.find((k) => !Object.values(ACTION_LEVELS).some((A) => A.use === EBON_LEVELS[k].use));

describe('a knight\'s level plan', () => {
  it('lays its building on its own program, its fights in order, a shrine the rest before the boss, its mood\'s light', () => {
    const P = ebonLevelPlan(id), R = EBON_LEVELS[id];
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
    const other = Object.keys(LIGHT_MOODS).find((m) => m !== R.mood), Q = ebonLevelPlan(id, { mood: other });
    expect(Q.grade).toEqual(LIGHT_MOODS[other].grade); expect(Q.level.goal).toEqual(P.level.goal);
    expect(() => ebonLevelPlan('no-such')).toThrow(/Ebon Spirits level plan/);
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
