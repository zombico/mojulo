import { describe, it, expect } from 'vitest';
import { suburbsOf, SUBURBS } from './suburbs.js';
import { assembleGeocityScene } from './scene.js';
import { PATTERNS } from '../geotown/pattern.js';
import { readGeocube } from '../era/geocube.js';
import { coloursOf } from '../geotown/scene.js';

const cube = readGeocube('valley-morning'), shade = (hex) => hex;
// (one typed pattern, chosen from the catalog: the adapter is one procedure whatever its types)
const typed = Object.values(PATTERNS).find((P) => P.types && Object.keys(P.types).length > 2);

describe('the geotown adapter: a suburb\'s houses in its town\'s words', () => {
  it('speaks each type at each width and facing once, its front to its street, its depth into its lot', () => {
    const A = suburbsOf({ pattern: typed, cube, seed: 3, colours: coloursOf(cube), shade });
    const type = A.pick(() => 0.5, null), w = A.fit(15);
    expect(w).toBeGreaterThanOrEqual(SUBURBS.least);
    expect(w % SUBURBS.step).toBe(0);
    expect(A.fit(SUBURBS.least)).toBe(0);
    expect(A.design(type, w, 's')).toBe(A.design(type, w, 's'));
    const box = (D) => [0, 1].map((i) => [Math.min(...D.faces.flatMap((f) => f.corners.map((c) => c[i]))), Math.max(...D.faces.flatMap((f) => f.corners.map((c) => c[i])))]);
    // (south: its front at the origin facing -y, its lot +y; east: facing +x, its lot -x)
    const [sx, sy] = box(A.design(type, w, 's')), [ex, ey] = box(A.design(type, w, 'e'));
    expect(sy[1]).toBeGreaterThan(SUBURBS.depth - 0.5);
    expect(sy[0]).toBeLessThan(0.5);
    expect(Math.abs(sx[0] + sx[1])).toBeLessThan(0.5);
    expect(ex[0]).toBeLessThan(-(SUBURBS.depth - 0.5));
    expect(ey[1] - ey[0]).toBeCloseTo(sx[1] - sx[0], 3);
    // (no two neighbours alike)
    let prev = null; const R = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(7);
    for (let k = 0; k < 20; k++) { const t = A.pick(R, prev); expect(t).not.toBe(prev); prev = t; }
    // (a pattern with no types: none, the metro's own houses stand)
    expect(suburbsOf({ pattern: { ...typed, types: undefined }, cube, seed: 3, colours: coloursOf(cube), shade })).toBeNull();
  });

  it('stands a played outskirts\' houses as shared repeats, each held, in place of the metro\'s pairs; unsaid, nothing changes', () => {
    const geocity = { metro: { from: 'lakeshore', rings: { core: 350, frame: 700 } }, extent: [1800, 1500], water: { sides: ['s'], depth: 200 }, core: [0.5, 0.2], evoke: 'neighbourhood', at: 'outskirts' };
    const M = { kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, hour: 'noon', geocity };
    const P = assembleGeocityScene(M), Q = assembleGeocityScene({ ...M, geocity: { ...geocity, suburbs: 'geotown' } });
    const sub = (S) => (S.repeats ?? []).filter((r) => r.group.startsWith('geocity:suburb-'));
    expect(sub(P)).toEqual([]);
    expect(P.geocity.counts.suburbs).toBeUndefined();
    const n = Q.geocity.counts.suburbs;
    expect(n).toBeGreaterThan(10);
    expect(sub(Q).reduce((a, r) => a + r.transforms.length, 0)).toBe(n);
    expect(sub(Q).length).toBeLessThan(n / 2);
    // (seen at any distance, as a house is; each house its box)
    expect(sub(Q).every((r) => r.near === undefined)).toBe(true);
    expect(Q.colliders.filter((c) => c.of.endsWith(':house')).length).toBeGreaterThanOrEqual(n);
    expect(() => assembleGeocityScene({ ...M, geocity: { ...geocity, suburbs: 'yes' } })).toThrow(/suburbs is 'geotown'/);
    // (three city assemblies, some 26-30 s on a CI runner against the 30 s default: given 90 s, as foot.test.js's two stage reads)
  }, 90_000);
});
