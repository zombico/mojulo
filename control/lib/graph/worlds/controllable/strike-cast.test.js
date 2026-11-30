// A STAGED MOVE (staged.js: the cast's `strike`, pressed for the pilot): a scene names one of the hero's kit's moves and
// the hero plays it on its next step as the press that opens it would (combat-melee.js stepMoveset takes it), the weapon
// that holds it taken up, turned to its target first; its own blow lands, its hurt and its knockback with it. A move no
// beat opens is dropped and said.
import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { FALLEN_ANGEL_ARSENAL, lowerArsenal } from '../../gameworld/combos.js';

const CW = composeLive();
const world = (at = [-1.1, 0.2, 0]) => {
  const W = lowerArsenal(FALLEN_ANGEL_ARSENAL);
  const w = CW.createWorld({ entities: [
    { id: 'hero', pilotable: true, rule: { type: 'platform', eye: 0, speed: 5, jumpSpeed: 8.17, gravity: 22, strike: 'melee', strikeReach: 1.6, strikeDamage: 10, strikeContact: [0.44, 0.52], weapons: W, moveset: W[0].moveset },
      body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, poise: 10, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } },
    { id: 'stalker', team: 'foes', body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, poise: 2, radius: 0.35, egg: { a: 0.35, c: 0.94, cz: 0.94 } },
      rule: { type: 'static' }, transform: { pos: at, heading: 0 } },
  ] });
  const p = w.byId.hero, f = w.byId.stalker, hooks = { ground: () => 0 };
  const run = (n) => { for (let i = 0; i < n; i++) CW.stepWorld(w, {}, 1 / 60, hooks); };
  run(3);
  return { w, p, f, run };
};

describe('a staged move', () => {
  it('takes the kit\'s kick by name, the fist taken up, turned to the one behind, and its blow lands', () => {
    const { w, p, f, run } = world();
    expect(p.weaponIdx || 0).toBe(0);
    CW.castOps(w, [{ op: 'strike', who: 'hero', move: 'kick', at: 'stalker' }]);
    run(1);
    expect(p.mvMove).toBe('kick');
    expect(lowerArsenal(FALLEN_ANGEL_ARSENAL)[p.weaponIdx].id).toBe('fist');
    expect(Math.cos(p.transform.heading - Math.atan2(0.2, -1.1))).toBeGreaterThan(0.99);
    expect(p.stagedSaid).toMatchObject({ move: 'kick', verdict: 'pressed', beat: 'mH' });
    expect(p.mvPress).toMatchObject({ beat: 'mH', verdict: 'taken' });
    const hp0 = f.body.hp;
    run(60);
    expect(f.body.hp).toBeLessThan(hp0);
    expect(p.mvMove).toBeNull();
  });
  it('a move no beat opens is dropped and said; a point turns it there', () => {
    const { w, p, run } = world([3, 0, 0]);
    CW.castOps(w, [{ op: 'strike', who: 'hero', move: 'roundhouse' }]);
    run(1);
    expect(p.stagedSaid).toMatchObject({ move: 'roundhouse', verdict: 'dropped' });
    expect(p.mvMove).toBeNull();
    CW.castOps(w, [{ op: 'strike', who: 'hero', move: 'kick', at: [0, 5, 0] }]);
    run(1);
    expect(Math.cos(p.transform.heading - Math.PI / 2)).toBeGreaterThan(0.99);
  });
});
