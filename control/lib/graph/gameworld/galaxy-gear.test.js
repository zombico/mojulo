// GALAXY GEAR as play (galaxy-gear.js): each part held changes the galaxy-boy rule as its row says and nothing else; the
// base (no parts) has no air dash; an unknown part is refused.
import { describe, it, expect } from 'vitest';
import { galaxyGearRule, GEAR_PARTS, GEAR_PLAY } from './galaxy-gear.js';
import { feelRule } from './feel/lower.js';

const R = feelRule({ pole: 'galaxy-boy', takes: true });

describe('Galaxy Gear as play', () => {
  it('the base hero has no air dash; the boots give the card\'s back, and nothing else changes', () => {
    const base = galaxyGearRule(R, []), boots = galaxyGearRule(R, ['boots']);
    expect(R.dash.air).toBeTruthy();
    expect(base.dash.air).toBeUndefined();
    expect(boots).toEqual(R);
    expect({ ...base, dash: R.dash }).toEqual(R);
  });
  it('the buster adds a third charge level past the full charge; the chest its armor and Galaxy Crush; the head the ceiling break', () => {
    const all = galaxyGearRule(R, [...GEAR_PARTS]);
    expect(all.buster.levels.length).toBe(R.buster.levels.length + 1);
    expect(all.buster.levels.at(-1).at).toBeGreaterThan(R.buster.levels.at(-1).at);
    expect(all.buster.levels.at(-1).damage).toBeGreaterThan(R.buster.levels.at(-1).damage);
    expect(all.buster.levels.at(-1)).toMatchObject({ pierce: true, look: 'galaxy' });
    expect(all.buster.levels[1].damage).toBe(GEAR_PLAY.buster.second); expect(GEAR_PLAY.buster.second).toBeGreaterThan(R.buster.levels[1].damage);
    expect(all.buster.tap.count).toBe(2); expect(R.buster.tap.count).toBeUndefined();
    expect(all.armor).toBe(GEAR_PLAY.chest.armor);
    expect(all.crush).toEqual(GEAR_PLAY.chest.crush);
    expect(all.ceilingBreak).toBe(true);
    expect(galaxyGearRule(R, ['boots']).crush).toBeUndefined();
  });
  it('an unknown part is refused', () => {
    expect(() => galaxyGearRule(R, ['cape'])).toThrow(/parts/);
  });
});
