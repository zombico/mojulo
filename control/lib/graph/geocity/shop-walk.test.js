import { describe, expect, it } from 'vitest';
import { readGeocity } from './metro.js';
import { collectShops, readShopWalk, shopWalkRepeats } from './shop-walk.js';
import { frontsOf } from './frontage.js';
import { assembleGeocityScene } from './scene.js';
import { FLAT_LIGHT } from '../polygonizer/vexar.js';

const focus = { path: [[413, 115], [413, 190], [388, 190]], destination: [409.68, 148.34] };
const palette = Object.fromEntries(['shop', 'frame', 'sign', 'rail', 'awning', 'door'].map(k => [k, ['#123456']]));
const block = { id: 'lot' }, wall = { facing: 's', a: [0, 0], L: 42, z0: 3 };

function row(path, limit = 10, open = false) {
  const entered = [{ id: 'lot:s:0,0:0', S: { card: 'diner' } }];
  const leases = collectShops(readShopWalk({ path, limit }), 2, entered);
  const stamps = frontsOf(wall, { storeys: 2, floorH: 4, use: 'mixed', ground: 'shops', palette, lived: true,
    ...(open ? { open: [0], sinks: { 0: 1.25 } } : {}),
    observeBay: (i, w, pieces) => leases.observe(block, 's', wall, i, w, pieces),
  }, () => 0.2);
  const result = leases.finish(() => 2.35);
  return { ...result, stamps, repeats: shopWalkRepeats(result, FLAT_LIGHT, null, { cone: 'kit' }) };
}

describe('a walk past the native shop bays', () => {
  it('bounds the shot and leaves old recipes alone', () => {
    expect(readGeocity({ shopWalk: false })).toEqual(readGeocity({}));
    const spec = readGeocity({ shopWalk: focus });
    expect(spec.shopWalk).toEqual({ ...focus, radius: 16, limit: 24 });
    expect(spec.metro.shopWalk).toBeUndefined();
    for (const bad of [{ limit: 33 }, { radius: 0 }, { path: [[0, 1], [0, 1]] }, { path: [[1, 0], [NaN, 1]] },
      { destination: [Infinity, 1] }, { destination: [] }, { typo: true }]) {
      expect(() => readGeocity({ shopWalk: { ...focus, ...bad } })).toThrow(/shopWalk/);
    }
  });
  it('keeps native XY, pose, tenancy and shutter across the two detail tiers and drops the back of the wall', () => {
    const a = row([[0, -3], [42, -3]]), b = row([[42, -13], [0, -13]], 2);
    expect(a.bays).toHaveLength(10);
    expect(b.bays).toHaveLength(2);
    expect(row([[0, 1], [42, 1]]).bays).toHaveLength(0);
    for (const [i, bay] of b.bays.entries()) {
      expect(bay.tier).toBe('middle');
      expect({ ...bay, tier: 'near' }).toEqual(a.bays[i]);
      expect(b.repeats[i].template.length).toBeLessThan(a.repeats[i].template.length);
      expect(a.repeats[i].cone).toBe('kit');
      expect(a.repeats[i].template.some(f => f.corners.length === 3)).toBe(true);
    }
    expect(a.stamps.map(p => [p.key, p.pos[0], p.pos[1]])).toEqual(b.stamps.map(p => [p.key, p.pos[0], p.pos[1]]));
    for (const bay of a.bays) {
      expect(bay.state === 'closed').toBe(a.stamps.some(p => p.key === 'shutter-shut:s' && p.pos[0] === bay.at[0]));
      expect(bay.at[2]).toBe(2.35);
    }
  });
  it('never covers or re-seats the portal of an entered store and uses the lease inside', () => {
    const r = row([[0, -1], [42, -1]], 1, true);
    expect(r.bays[0]).toMatchObject({ enterable: true, state: 'open', card: 'diner', label: 'DINER' });
    expect(r.bays[0].door[2]).toBe(1.75);
    expect(r.repeats[0].template.every(f => f.corners.every(p => p[2] > 3.3))).toBe(true);
  });
  it('grounds a graded Lakeshore street on its own drawn paving and leaves the route, masses and collisions alone', () => {
    const geocity = { metro: { from: 'lakeshore', rings: { core: 350, frame: 700 } }, extent: [1800, 1500],
      water: { sides: ['s'], depth: 200 }, core: [0.5, 0.2], evoke: 'neighbourhood', at: 'core', junctions: 'road' };
    const m = { kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, hour: 'noon', flow: false, geocity };
    const before = assembleGeocityScene(m), after = assembleGeocityScene({ ...m, geocity: { ...geocity, shopWalk: focus } });
    expect(before.geocity.shopWalk).toBeUndefined();
    expect(after.geocity.shopWalk.buildings).toBeUndefined();
    for (const key of ['route', 'colliders', 'walk', 'cameras']) expect(after[key]).toEqual(before[key]);
    const floors = after.faces.filter(f => f.group === 'geocity:paving');
    const { bays } = after.geocity.shopWalk;
    expect(bays.find(b => b.id === 'front-B1.0.0:e:410,148')).toMatchObject({ label: 'MARKET', state: 'open', awning: true });
    expect(bays.some(b => b.state === 'closed')).toBe(true);
    expect(new Set(bays.map(b => b.door[2])).size).toBeGreaterThan(1);
    for (const { at, door, N } of bays) {
      const [x, y] = door.map((v, i) => v + N[i] * 0.22);
      expect(floors.some(f => {
        const c = f.corners;
        return c.every(p => Math.abs(p[2] - door[2]) < 0.0001) && c[0][0] <= x && x <= c[2][0] && c[0][1] <= y && y <= c[2][1];
      })).toBe(true);
      expect(after.repeats.some(r => r.group === 'geocity:front-shop-frame' &&
        r.transforms.some(t => t.pos.every((v, i) => v === at[i])))).toBe(true);
    }
    const enabled = assembleGeocityScene({ ...m, geocity: { ...geocity, shopWalk: { ...focus, families: true } } });
    for (const key of ['route', 'colliders', 'walk', 'cameras']) expect(enabled[key]).toEqual(after[key]);
    const { buildings, ...retail } = enabled.geocity.shopWalk;
    expect(retail).toEqual(after.geocity.shopWalk);
    expect(new Set(buildings.map(b => b.family))).toEqual(new Set(['shop-flats', 'walk-up', 'corner']));
    const fronts = buildings.flatMap(b => b.fronts);
    expect(fronts.flatMap(f => f.bays).sort()).toEqual(bays.map(b => b.id).sort());
    for (const f of fronts) for (const id of f.bays) expect(f.at[2]).toBe(bays.find(b => b.id === id).door[2]);
    const parts = enabled.repeats.filter(r => r.group.startsWith('geocity:streetwall-'));
    expect(parts).toHaveLength(fronts.length);
    expect(parts.reduce((n, r) => n + r.template.length, 0)).toBeLessThan(5000);
  }, 90000);
});
