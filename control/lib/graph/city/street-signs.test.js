import { describe, expect, it } from 'vitest';
import { planSignCrossings, placeStreetSigns, readStreetSigns, streetSignFaces } from './street-signs.js';
import { designCity } from './plan/design.js';
import { assembleCityScene } from './plan/scene.js';
import { assembleFractalCityScene, planFractalCity } from './fractal-city.js';
import { SIGN_GLYPHS } from './street-sign-outlines.js';
import { signedArea, triangulateRings } from '../polygonizer/triangulate.js';

const signFaces = ({ faces }) => faces.filter(f => f.group === 'city:street-sign');
const layout = [
  ...[10, 30].map(x => ({ pts: [[x, 0], [x, 40]], road: 6, walk: 2 })),
  ...[10, 30].map(y => ({ pts: [[0, y], [40, y]], road: 6, walk: 2 })),
];
const frame = { W: 40, D: 40 };
const opts = { at: [10, 10], radius: 50, limit: 4 };

describe('street-name blades', () => {
  it('is opt-in and validates mode, focus and budget', () => {
    expect(readStreetSigns(false)).toBeNull();
    expect(readStreetSigns({ at: [0, 0], radius: 1 })).toMatchObject({ mode: 'generated', limit: 6 });
    for (const x of [null, true, {}, { ...opts, at: [NaN, 5] }, { ...opts, mode: 'auto' }, { ...opts, limit: 13 }, { ...opts, radius: 0 }]) {
      expect(() => readStreetSigns(x)).toThrow(/streetSigns/);
    }
  });
  it('names the road consistently from the full grid, not the selected corners', () => {
    const crosses = planSignCrossings(layout, frame);
    expect(crosses).toHaveLength(4);
    const all = placeStreetSigns(crosses, readStreetSigns({ ...opts, mode: 'numeric' }));
    expect(all.map(s => [s.xRoad, s.yRoad])).toEqual([['1 ST','1 AVE'], ['2 ST','1 AVE'], ['1 ST','2 AVE'], ['2 ST','2 AVE']]);
    const spec = readStreetSigns({ ...opts, at: [30, 30], radius: 1 });
    const whole = placeStreetSigns(crosses, readStreetSigns(opts), { seed: 91 });
    expect(placeStreetSigns(crosses, spec, { seed: 91 })).toEqual([whole.at(-1)]);
    expect(placeStreetSigns([...crosses].reverse(), readStreetSigns(opts), { seed: 91 })).toEqual(whole);
    expect(whole[0].xRoad).toMatch(/^[A-Z]+ ST$/);
    expect(placeStreetSigns(crosses, readStreetSigns(opts), { seed: 92 })).not.toEqual(whole);
  });
  it('skips unsupported, cropped, narrow or occupied corners and clipped T arms', () => {
    const clipped = [{ ...layout[0], pts: [[10, 0], [10, 10]] }, layout[2]];
    expect(planSignCrossings(clipped, frame)).toEqual([]);
    const crosses = planSignCrossings(layout, frame);
    const spec = readStreetSigns({ ...opts, radius: 1, limit: 1 });
    const boxes = [{ x: 13.5, y: 13.5, w: 0.5, d: 0.5, z0: 0, z1: 2 }];
    const signs = placeStreetSigns(crosses, spec, { boxes, support: (x) => x > 10 ? 0.2 : undefined });
    expect(signs).toHaveLength(1);
    expect(signs[0].y).toBeCloseTo(6.44);
    expect(signs[0].z).toBe(0.2);
    expect(placeStreetSigns(crosses, spec, { crop: { x0: 0, x1: 10, y0: 0, y1: 40 }, support: x => x > 10 ? 0.2 : undefined })).toEqual([]);
    expect(placeStreetSigns([{ ...crosses[0], walkX: 0.5 }], spec)).toEqual([]);
  });
  it('builds real, outward-facing text on both sides of each blade', () => {
    const one = [{ x: 0, y: 0, z: 0, xRoad: '1 ST', yRoad: '1 AVE' }];
    const faces = streetSignFaces(one);
    const ink = faces.filter(f => f.fill === '#f2ecda');
    for (const axis of [0, 1]) for (const sign of [-1, 1]) {
      const side = ink.filter(f => f.corners.every(p => Math.abs(p[axis] - sign * 0.026) < 1e-8));
      expect(side.length).toBeGreaterThan(0);
      for (const { corners } of side) {
        expect(corners).toHaveLength(3);
        const [a, b, c] = corners;
        const area = (b[1 - axis] - a[1 - axis]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1 - axis] - a[1 - axis]);
        expect(Math.sign(area)).toBe(axis === 0 ? sign : -sign);
        expect(a[2]).toBeGreaterThan(2.19);
      }
    }
    expect(faces.length).toBeLessThan(560);
  });
  it('keeps curved letters and counters intact with bounded mesh cost', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
      const [, rings] = SIGN_GLYPHS[ch];
      const triangles = triangulateRings(rings);
      const area = Math.abs(rings.reduce((sum, r) => sum + signedArea(r), 0));
      expect(triangles.length).toBeGreaterThan(0);
      expect(triangles.length).toBeLessThan(150);
      expect(triangles.reduce((sum, t) => sum + signedArea(t), 0)).toBeCloseTo(area, 8);
    }
    expect(SIGN_GLYPHS.O[1]).toHaveLength(2);
    expect(SIGN_GLYPHS['8'][1]).toHaveLength(3);
    const curved = streetSignFaces([{ x: 0, y: 0, z: 0, xRoad: 'SHORE ST', yRoad: 'JUNIPER AVE' }]);
    expect(curved.length).toBeLessThan(1600);
    expect(curved).toEqual(streetSignFaces([{ x: 0, y: 0, z: 0, xRoad: 'SHORE ST', yRoad: 'JUNIPER AVE' }]));
  });
  it('rides the native city plan without re-rolling the streets or changing existing scene faces', () => {
    const base = { seed: 3, cars: false, people: 0, green: 0, board: { cell: 50, cols: 5, rows: 5 } };
    const on = { ...base, streetSigns: { mode: 'numeric', at: [125, 125], radius: 175, limit: 3 } };
    expect(designCity(on).streets).toEqual(designCity(base).streets);
    const a = assembleCityScene(base), b = assembleCityScene(on);
    expect(signFaces(b).length).toBeGreaterThan(0);
    expect(b.faces.filter(f => f.group !== 'city:street-sign')).toEqual(a.faces);
    expect(b.walk).toEqual(a.walk);
    expect(signFaces(assembleCityScene({ ...on, fidelity: 'massing' }))).toEqual([]);
  });
  it('replaces Harbor blank kits in assembly, while leaving the legacy plan and cameras intact', () => {
    const base = { seed: 91, region: { x: 0, y: 0, w: 105, d: 105 }, profile: 'metro', anchor: 'tower',
      elements: { roundKit: true, frontage: true }, people: false, traffic: false, unshaded: true };
    const on = { ...base, streetSigns: { at: [55.66, 64.26], radius: 32, limit: 4 } };
    const a = assembleFractalCityScene(base), b = assembleFractalCityScene(on);
    expect(signFaces(b).length).toBeGreaterThan(400);
    expect(b.cameras).toEqual(a.cameras);
    expect(b.faces.length - signFaces(b).length).toBeLessThan(a.faces.length);
    expect(planFractalCity(on)).toEqual(planFractalCity(base));
    expect(assembleFractalCityScene({ ...base, streetSigns: false })).toEqual(a);
  });
});
