import { describe, it, expect } from 'vitest';
import { readSideMap } from './zones.js';
import { sideMapPlaced } from './cast.js';
import { stationAt } from './encounters.js';
import { sideMapOf } from './scene.js';
import { openingSideMap, OPENING_FOES } from './opening.js';

describe('Side map guard stations', () => {
  const zone = { run: 'across', screens: 2, spawners: 1 };
  it('requires a valid role per hatch on a horizontal run', () => {
    for (const stations of [[], [0], ['unknown'], ['__proto__'], ['rush','rush']]) {
      expect(() => readSideMap({ zones: [{ ...zone, stations }] })).toThrow(/stations/);
    }
    expect(() => readSideMap({ zones: [{ ...zone, run: 'up', stations: ['rush'] }] })).toThrow(/stations/);
  });
  it('keeps authored hatches intact, avoids crates and falls back in narrow spaces', () => {
    const hatch = { at: [11, 2], station: 'rush', zone: 0 };
    const layout = { screen: { width: 20 }, solids: [{ role:'floor', zone:0, s0:10, s1:26, z1:2 }] };
    expect(stationAt(layout, hatch)).toEqual([18, 2]);
    expect(stationAt(layout, hatch, null, [23, 2])).toEqual(hatch.at);
    layout.crates = [{ zone:0, s0:15, s1:16 }];
    expect(stationAt(layout, hatch)).toEqual(hatch.at);
    expect(hatch.at).toEqual([11, 2]);
  });
  it('gives the opening chargers clear approach lanes without touching the map', () => {
    const { layout } = sideMapOf({ kind:'geocube', show:'sidemap', cube:'city-night', seed:1, stature:1.67, sidemap:openingSideMap() });
    const original = structuredClone(layout.spawners);
    const cast = sideMapPlaced(layout, OPENING_FOES);
    expect(sideMapPlaced(layout, OPENING_FOES)).toEqual(cast);
    expect(layout.spawners).toEqual(original);
    const rushers = cast.filter(p => ['rammer','bulldozer'].includes(p.eid));
    expect(rushers).toHaveLength(3);
    for (const { at:[,s,z], segment, eid } of rushers) {
      const start = s - (eid === 'rammer' ? 8 : 10);
      expect(layout.solids.some(f => f.zone === segment && f.role === 'floor' &&
        f.s0 <= start + .001 && f.s1 >= s + .999 && f.z1 === z)).toBe(true);
      expect(layout.crates.some(c => c.zone === segment && c.s0 < s && c.s1 > start)).toBe(false);
    }
  });
});
