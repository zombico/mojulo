import { describe, it, expect } from 'vitest';
import { infiltrationRoom } from './infiltration-room.js';
import { BASIC_ARSENAL } from './combos.js';

// THE FISTS IN THE INFILTRATION YARD: a blow knocks out by its stun (knockout.js `melee`, per point it would have hurt),
// and the yard's blows hurt the jab's 8 of a guard's 100 a point of a move's damage: one jab only staggers, a whole
// ground string knocks out
const G = { id: 'steel-serpents', name: 'Steel Serpents', feel: 'steel-serpents' };

describe('the infiltration yard: the fists', () => {
  it('a jab alone does not knock a guard out; the whole string does', () => {
    const hero = infiltrationRoom(G, {}).manifest.entities.find((e) => e.id === 'hero');
    const per = hero.rule.knockout.melee, fist = BASIC_ARSENAL.weapons.find((w) => w.id === 'fist');
    const hurt = (m) => 8 * fist.moves[m].damage;
    const string = fist.combos.find((c) => !c.air && c.moves.every((m) => !fist.moves[m].air && !fist.moves[m].launch));
    expect(per * hurt(string.moves[0])).toBeLessThan(100);
    expect(per * string.moves.reduce((s, m) => s + hurt(m), 0)).toBeGreaterThanOrEqual(100);
  });
});
