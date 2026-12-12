import { describe, it, expect } from 'vitest';
import { planStreetwalls, streetwallRepeats } from './streetwalls.js';
import { shopBays, FACINGS, wallsOf } from './frontage.js';
import { FLAT_LIGHT } from '../polygonizer/vexar.js';
import { readShopWalk } from './shop-walk.js';

function fixture(seed, step = false, entered = false, familySeed) {
  const lot = { z0: 0, storeys: 10, floorH: 3.92 }, walls = wallsOf([0, 0, 34, 34]), detail = [];
  for (const facing of ['e', 'n']) {
    const wall = walls[facing], N = [...FACINGS[facing], 0];
    for (const [i, { u, w }] of shopBays(wall.L, 'lobby').bays.entries()) {
      const at = [wall.a[0] - N[1] * u + N[0] * 0.35, wall.a[1] + N[0] * u + N[1] * 0.35, step && facing === 'n' ? 1 : 0];
      detail.push({ lot, wall, i, facing, bay: { id: facing + i, at, door: at, N, width: w, state: 'open', enterable: entered } });
    }
  }
  const stamps = new Map([['band-band:e', [{ pos: [34.35, 0, 3.74], scale: [1, 34, 0.5] }]]]);
  const plans = planStreetwalls(detail, seed, stamps, 0.35, familySeed);
  return { plans, stamps, parts: streetwallRepeats(plans, FLAT_LIGHT, null, {}) };
}
describe('shop walk streetwall sections', () => {
  it('is explicit and leaves an entered row and its belt alone', () => {
    const path = [[0, 0], [1, 0]];
    expect(readShopWalk({ path, families: false })).toEqual(readShopWalk({ path }));
    expect(() => readShopWalk({ path, families: 1 })).toThrow(/families/);
    expect(() => readShopWalk({ path, familySeed: 8 })).toThrow(/familySeed/);
    expect(() => readShopWalk({ path, families: true, familySeed: 0.5 })).toThrow(/familySeed/);
    expect(readShopWalk({ path, families: true, familySeed: 0 }).familySeed).toBe(0);
    const { parts, stamps } = fixture(2, false, true);
    expect(parts).toEqual([]);
    expect(stamps.get('band-band:e')[0].scale[1]).toBe(34);
  });
  it('only turns a level street corner and keeps the lobby clear', () => {
    const { plans, stamps } = fixture(2);
    const corner = plans.find(p => p.family === 'corner');
    expect(corner.fronts.map(f => f.bays)).toEqual([['e4','e5'],['n0','n1']]);
    expect(stamps.get('band-band:e')[0].scale[1]).toBeCloseTo(6.6);
    expect(fixture(2, true).plans.some(p => p.family === 'corner')).toBe(false);
  });
  it('varies a fixed plot with the seed, with consistent height, finite geometry and a bounded detail cost', () => {
    const { parts, plans } = fixture(3);
    expect(fixture(3).plans).toEqual(plans);
    expect(fixture(3, false, false, 3).plans).toEqual(plans);
    const varied = fixture(3, false, false, 4).plans;
    const layout = ps => ps.map(p => [p.id, p.family, p.fronts, p.portal]);
    expect(layout(varied)).toEqual(layout(plans));
    const a = plans[0], b = varied[0];
    expect(a.fronts).toEqual(b.fronts);
    expect(a.opening).not.toEqual(b.opening);
    expect(a.floorH).not.toEqual(b.floorH);
    for (const p of plans) {
      const part = parts.find(r => r.group === 'geocity:streetwall-' + p.id + '-0');
      expect(part.template.length).toBeLessThan(800);
      const z = part.template.flatMap(f => f.corners.map(c => c[2]));
      expect(Math.max(...z) + p.fronts[0].at[2]).toBeCloseTo(p.top);
      expect(Math.min(...z)).toBeGreaterThanOrEqual(0);
    }
    for (const r of parts) expect(r.template.every(f => f.corners.flat().every(Number.isFinite))).toBe(true);
  });
});
