import { describe, expect, it } from 'vitest';
import { designGeotown } from './design.js';
import { readGeotown } from './read.js';
import { assembleGeotownScene } from './scene.js';

const M = { kind: 'geocube', show: 'geotown', cube: 'valley-morning', seed: 4,
  geotown: { segment: 'main-street', hills: { height: 4 }, shops: { cards: ['electronics'] } } };
const build = (architecture, spec = {}) => assembleGeotownScene({ ...M, geotown: { ...M.geotown, ...spec, architecture } });
const x0 = (f, axis) => Math.min(...f.corners.map((p) => p[axis]));
const x1 = (f, axis) => Math.max(...f.corners.map((p) => p[axis]));
const recessed = (s) => s.faces.filter((f) => f.group === 'town:recess-glass');

describe('town-scale facade architecture', () => {
  const original = build(undefined), town = build(true), again = build({ seed: 4 }), changed = build({ seed: 8 });
  it('opts in strictly; false and omitted preserve the original', () => {
    expect(readGeotown({ architecture: true }).architecture).toEqual({});
    expect(readGeotown({ architecture: { seed: 0 } }).architecture).toEqual({ seed: 0 });
    expect(readGeotown({ architecture: false }).architecture).toBeUndefined();
    expect(build(false)).toEqual(original);
    for (const val of [null, [], 'on', { seed: 0.2 }, { wrong: 3 }]) expect(() => readGeotown({ architecture: val })).toThrow(/architecture is/);
    expect(() => readGeotown({ evoke: 'metro', architecture: true })).toThrow(/not the metro/);
  });
  it('holds ground, colliders, anchors, tenancies, shopfronts, roofs and route through facade seeds', () => {
    for (const s of [town, changed]) {
      for (const k of ['route', 'colliders', 'anchors', 'walk', 'cameras']) expect(s[k]).toEqual(original[k]);
      for (const k of ['ledger', 'ports', 'stores', 'shopfronts']) expect(s.geotown[k]).toEqual(original.geotown[k]);
      expect(s.faces.filter((f) => f.group === 'town:roof')).toEqual(original.faces.filter((f) => f.group === 'town:roof'));
      expect(s.geotown.laws.filter(({ ok }) => !ok)).toEqual([]);
    }
    expect(recessed(town)).toEqual(recessed(again));
    expect(recessed(town)).not.toEqual(recessed(changed));
    expect(Object.keys(town.geotown.architecture.buildings)).toEqual(Object.keys(changed.geotown.architecture.buildings));
  });
  it('cuts an actual opening, not a sticker or a layer hidden by masonry', () => {
    const a = town.anchors.find((a) => a.id === 'house-A1-s3'), d = town.geotown.architecture.buildings['A1-s3'];
    const glass = recessed(town).filter((f) => f.normal[1] < -0.95 && x0(f, 0) > a.box.min[0] && x1(f, 0) < a.box.max[0] && Math.abs(x0(f, 1) - a.at[1] - d.depth) < 0.001);
    expect(glass).toHaveLength(d.windows);
    expect(d.family).toBe('shop-house');
    for (const f of glass) {
      const x = (x0(f, 0) + x1(f, 0)) / 2, z = (x0(f, 2) + x1(f, 2)) / 2;
      const blocked = town.faces.some((g) => ['town:wall', 'town:bond'].includes(g.group) && Math.abs(x0(g, 1) - a.at[1]) < 0.012
        && g.normal[1] < -0.95 && x0(g, 0) < x && x1(g, 0) > x && x0(g, 2) < z && x1(g, 2) > z);
      expect(blocked).toBe(false);
      const lining = town.faces.filter((g) => g.group === 'town:reveal' && x0(g, 0) >= x0(f, 0) - 0.001 && x1(g, 0) <= x1(f, 0) + 0.001
        && Math.abs(x0(g, 1) - a.at[1]) < 0.001 && Math.abs(x1(g, 1) - x0(f, 1)) < 0.001
        && x0(g, 2) >= x0(f, 2) - 0.001 && x1(g, 2) <= x1(f, 2) + 0.001);
      expect(lining).toHaveLength(4);
    }
  });
  it('respects each exposed flank, with a bevel joining front and side', () => {
    const shots = [['A1-s1', -1], ['A1-s9', 1]], map = designGeotown(M.geotown, { seed: M.seed });
    for (const [id, sign] of shots) {
      const a = town.anchors.find((a) => a.id === `house-${id}`), d = town.geotown.architecture.buildings[id], plot = map.plots.find((p) => p.id === id);
      const x = plot.A[0] + plot.house.env[0] + (sign > 0 ? d.width : 0);
      const belt = town.faces.filter((f) => f.group === 'town:street-belt' && x0(f, 0) <= x + 0.3 && x1(f, 0) >= x - 0.3 && x0(f, 2) > a.floor + 2);
      expect(d).toMatchObject({ family: 'corner-shop', turns: [sign < 0 ? 'left' : 'right'] });
      expect(belt.some((f) => f.normal[0] * sign > 0.6 && f.normal[1] < -0.6)).toBe(true);
      expect(belt.some((f) => f.normal[0] * sign > 0.95 && x1(f, 1) > a.at[1] + 4)).toBe(true);
      expect(recessed(town).some((f) => f.normal[0] * sign > 0.95 && Math.abs(x0(f, 0) - (x - sign * d.depth)) < 0.001)).toBe(true);
    }
  });
  it('fits a walk-up and a distinct town pattern without exceeding their face budgets', () => {
    const hill = build(true, { pattern: 'old-town', fronts: 'broken', shops: false });
    const apt = build(true, { segment: 'apartments', shops: false });
    expect(Object.values(hill.geotown.architecture.buildings).some((b) => b.family === 'corner-shop' && b.storeys >= 3)).toBe(true);
    expect(Object.values(apt.geotown.architecture.buildings).some((b) => b.family === 'walk-up' && b.width > 15)).toBe(true);
    for (const s of [apt, hill]) expect(s.geotown.laws.filter(({ ok }) => !ok)).toEqual([]);
  });
});
