// GALAXY CRUSH (crush.js): the hits he takes fill it; full, the transform press sets it off. He is held where he floats
// and invincible through it; at its beat every foe on the screen (here: within its reach, no side map's camera) is struck
// for its damage, a foe off it is not; then he drops back into play and it fills again from nothing. A rule without it
// has none of it. Galaxy Boy's chest armor halves the damage he takes (combat-hit.js comboDamage, `rule.armor`).
import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { feelRule } from '../../gameworld/feel/lower.js';
import { galaxyGearRule, GEAR_PLAY } from '../../gameworld/galaxy-gear.js';

const E = composeLive(), DT = 1 / 60, CR = GEAR_PLAY.chest.crush;
const foe = (id, y) => ({ id, team: 'foes', transform: { pos: [0, y, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 0 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.4], hittable: true, hp: 300 } });
const world = (parts = ['chest']) => E.createWorld({ entities: [{ id: 'hero', pilotable: true, rule: { ...galaxyGearRule(feelRule({ pole: 'galaxy-boy', takes: true }), parts), type: 'platform', eye: 0, collideRadius: 0.3, collideHeight: 1.67 }, transform: { pos: [0, 0, 0], heading: Math.PI / 2 }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7], hp: 100 } }, foe('near', 5), foe('far', 40)], pilot: 'hero' });
const step = (st, input, n) => { for (let i = 0; i < n; i++) E.stepWorld(st, input, DT, { ground: () => 0 }); };

describe('Galaxy Crush', () => {
  it('fills by the hits he takes; not full, the press does nothing', () => {
    const st = world(), h = st.byId.hero;
    step(st, {}, 5);
    h.hits = (h.hits || 0) + CR.hits - 1; step(st, {}, 1);
    expect(h.crush.fill).toBeCloseTo((CR.hits - 1) / CR.hits, 6);
    step(st, { transform: 1 }, 1); step(st, {}, 1);
    expect(h.crush.on).toBe(false);
    h.hits += 1; step(st, {}, 1);
    expect(h.crush.fill).toBe(1);
  });
  it('full, the press sets it off: held, invincible, the foes on the screen struck at its beat, one off it spared; then it ends and fills from nothing', () => {
    const st = world(), h = st.byId.hero, near = st.byId.near, far = st.byId.far;
    step(st, {}, 5); h.hits = (h.hits || 0) + CR.hits; step(st, {}, 1);
    step(st, { transform: 1 }, 1);
    expect(h.crush.on).toBe(true);
    const at = h.transform.pos.slice(), hp0 = near.body.hp;
    step(st, { transform: 1, strafe: 1, jump: 1, jumpHeld: 1 }, Math.floor(CR.beat * CR.seconds / DT) - 4);
    expect(h.transform.pos).toEqual(at);
    expect(h.invincible).toBe(true);
    expect(near.body.hp).toBe(hp0);
    step(st, {}, 8);
    expect(near.body.hp).toBe(hp0 - CR.damage);
    expect(far.body.hp).toBe(300);
    // (a hit taken while it plays fills nothing)
    h.hits += 3; step(st, {}, 1); expect(h.crush.fill).toBe(0);
    step(st, {}, Math.ceil(CR.seconds / DT));
    expect(h.crush.on).toBe(false);
    expect(h.invincible).toBe(false);
  });
  it('the bus hears it: ready, on, burst (what it struck), off', () => {
    const st = world(), h = st.byId.hero, seen = [];
    let prev = null; const facts = () => { const f = E.castFacts(st, prev); prev = f.prev; for (const ev of f.events) if (/^crush:/.test(ev.type)) seen.push(ev); };
    step(st, {}, 2); facts();
    h.hits = (h.hits || 0) + CR.hits; step(st, {}, 1); facts();
    step(st, { transform: 1 }, 1); facts();
    for (let i = 0; i < Math.ceil(CR.seconds / DT) + 2; i++) { step(st, {}, 1); facts(); }
    expect(seen.map((e) => e.type)).toEqual(['crush:ready', 'crush:on', 'crush:burst', 'crush:off']);
    expect(seen[2].struck).toBe(1);
  });
  it('a rule without the chest has none of it, and takes its damage whole; the chest\'s armor halves it', () => {
    const st = world(['boots']), h = st.byId.hero;
    step(st, { transform: 1 }, 3);
    expect(h.crush).toBeUndefined();
    expect(E.comboDamage(h, 10)).toBe(10);
    expect(E.comboDamage(world().byId.hero, 10)).toBe(10 * GEAR_PLAY.chest.armor);
  });
});
