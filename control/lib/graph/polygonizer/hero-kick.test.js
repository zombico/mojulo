// hero-kick — the front kick's laws on real hero rigs: the sole lands at the opponent's middle, well ahead of the standing
// foot, the leg near straight at contact; the standing foot holds where it stands and the body's weight stays over it
// while the other foot is up; the clip plays out of the guard's held pose and back into it, and the left kick is the
// right one's exact mirror.
import { describe, expect, it } from 'vitest';
import { validateRig, rigNodesAt } from './station-loft-rig.js';
import { heroKick, KICKS } from './hero-kick.js';
import { heroStance } from './hero-stance.js';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';

const rigOf = (hero) => validateRig(expandLayeredManifest({ kind: 'layered', title: 't', hero: heroRecord(hero) }).recipe.rig);
const HEROES = { female: rigOf({ cast: 'female', head: 'anime' }), male: rigOf({ cast: 'male', head: 'anime' }) };

describe('hero-kick', () => {
  for (const [rig, R] of Object.entries(HEROES)) {
    it(`${rig} kick: lands at the middle, ahead, extended, planted, balanced`, () => {
      const c = heroKick('kick', R).checks;
      expect(c.height, 'the sole at the aim\'s height').toBeLessThan(0.07);
      expect(c.reach, 'well ahead of the standing foot').toBeGreaterThan(0.5);
      expect(c.knee, 'near straight at contact').toBeLessThan(20);
      expect(c.plant, 'the standing foot holds').toBeLessThan(0.002);
      expect(c.balance, 'the weight over the standing foot while the other is up').toBeGreaterThan(0);
      expect(c.ends).toBeLessThan(1e-6);
    }, 30000);
  }
  it('plays out of the guard and back, its foot off the floor between the load and the plant', () => {
    const R = HEROES.female, K = heroKick('kick', R), S = heroStance('guard', R), tm = KICKS.kick.timing;
    const a = rigNodesAt(R, K.clip.fn(0)).nodes, b = rigNodesAt(R, S.hold).nodes;
    for (const k of Object.keys(b)) expect(Math.hypot(...[0, 1, 2].map((i) => a[k][i] - b[k][i])), k).toBeLessThan(2e-3);
    const toe = (t) => rigNodesAt(R, K.clip.fn(t)).nodes[R.legs.L.toeBase][2] - R.joints[R.legs.L.toeBase][2];
    expect(toe(tm.chamber)).toBeGreaterThan(0.25);
    expect(toe(tm.contact)).toBeGreaterThan(0.5);
    expect(K.leg).toBe('L');
    expect(K.contact.t).toBeCloseTo(tm.contact * K.seconds, 4);
  }, 30000);
  it('the left kick is the right one mirrored', () => {
    const R = HEROES.male, A = heroKick('kick', R), B = heroKick('kickLeft', R);
    expect(B.leg).toBe('R');
    expect(B.contact.at).toEqual([-A.contact.at[0], A.contact.at[1], A.contact.at[2]]);
    expect(B.checks).toEqual(A.checks);
    expect(() => heroKick('roundhouse', R)).toThrow(/no kick/);
  }, 30000);
});
