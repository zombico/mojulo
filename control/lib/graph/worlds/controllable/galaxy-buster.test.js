// GALAXY GEAR's BUSTER (galaxy-gear.js `buster`, buster.js `count` and `pierce`, combat-ranged.js `pierced`): a press of the
// tap fires two rounds; the Galaxy Shot (the third charge) strikes every foe in its line once and flies on through them;
// a round without `pierce` (the second charge) stops at the first it meets.
import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { feelRule } from '../../gameworld/feel/lower.js';
import { galaxyGearRule, GEAR_PLAY } from '../../gameworld/galaxy-gear.js';

const E = composeLive(), DT = 1 / 60, HP = 1000;
const foe = (id, y) => ({ id, team: 'foes', transform: { pos: [0, y, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7], radius: 0.5, hittable: true, hp: HP } });
const world = () => E.createWorld({ entities: [{ id: 'hero', pilotable: true, rule: { ...galaxyGearRule(feelRule({ pole: 'galaxy-boy', takes: true }), ['buster']), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67 }, transform: { pos: [0, 0, 0], heading: Math.PI / 2 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7] } }, foe('a', 4), foe('b', 6), foe('c', 8)], pilot: 'hero' });
const step = (st, input, n) => { for (let i = 0; i < n; i++) E.stepWorld(st, input, DT, { ground: () => 0 }); };
const hold = (st, s) => { step(st, { fire: 1 }, Math.round(s / DT)); step(st, {}, 1); };
const hurt = (st) => ['a', 'b', 'c'].map((id) => HP - st.byId[id].body.hp);

describe('Galaxy Gear\'s buster', () => {
  it('a press of the tap fires two rounds', () => {
    const st = world(); step(st, {}, 3);
    step(st, { fire: 1 }, 1);
    expect((st.projectiles || []).filter((p) => p.owner === 'hero' && p.busterLv === 0).length).toBe(2);
  });
  it('the Galaxy Shot strikes every foe in its line once and flies on; the second charge stops at the first', () => {
    const st = world(); step(st, {}, 3);
    hold(st, GEAR_PLAY.buster.third.at + 0.1); step(st, {}, 60);
    // (the first foe takes the press's own taps too; the two behind it, the shot alone, once each)
    const [a, b, c] = hurt(st), third = GEAR_PLAY.buster.third.damage;
    expect(a).toBeGreaterThan(0); expect(b).toBeCloseTo(third, 6); expect(c).toBeCloseTo(third, 6);
    const s2 = world(); step(s2, {}, 3);
    hold(s2, 1.6); step(s2, {}, 60);
    const h2 = hurt(s2); expect(h2[0]).toBeGreaterThan(0); expect(h2[1]).toBe(0); expect(h2[2]).toBe(0);
  });
});
