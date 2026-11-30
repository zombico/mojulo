// COMBAT LESSONS (combat-lessons.js): a fight's lessons say the input map's keys, a special named as the weapon in hand
// names it (the fist's push kick, the sword's drive after a switch), the sidearm by its name; the first waits on the
// fight under way; a word it does not teach, or one taught twice, is refused.
import { describe, it, expect } from 'vitest';
import { combatLessons, readTeach } from './combat-lessons.js';
import { inputMap } from './input-map.js';
import { FALLEN_ANGEL_ARSENAL, lowerArsenal } from './combos.js';

const weapons = lowerArsenal(FALLEN_ANGEL_ARSENAL);
const keyOf = (id) => inputMap({ moveset: true, sprint: true, dodge: true, lock: true }).find((r) => r.id === id).keys;

describe('combat lessons', () => {
  it('say the input map\'s keys and the kit\'s own names, the special as the weapon in hand names it', () => {
    const L = combatLessons(['light', 'special-heavy', 'switch', 'special-heavy', 'guns'], { weapons, holding: 'fist', sidearm: 'Pistols', when: { var: 'v', gte: 1 } });
    expect(L.map((l) => l.fact)).toEqual(['light', 'mH', 'switch', 'mH', 'guns']);
    expect(L[0].keys.split('  ')[0].toLowerCase()).toBe(keyOf('light'));
    expect(L[1].keys).toMatch(/  Push kick$/);
    expect(L[2].keys).toMatch(/  Switch to the sword$/);
    expect(L[3].keys).toMatch(/  Drive$/);
    expect(L[4].keys).toMatch(/  Pistols: hold$/);
    // (a key a cap: two words closed up)
    expect(combatLessons(['heavy'])[0].keys.split('  ')[0]).not.toContain(' ');
    expect(L[0].when).toEqual({ var: 'v', gte: 1 });
    expect(L.slice(1).every((l) => l.when === undefined)).toBe(true);
  });
  it('refuses a word it does not teach, or one twice with no switch between', () => {
    expect(() => readTeach(['light', 'fly'])).toThrow(/light, string/);
    expect(() => readTeach(['light', 'light'])).toThrow(/once/);
    expect(() => readTeach(['light', 'switch', 'light'])).not.toThrow();
    expect(() => readTeach([])).toThrow();
  });
});
