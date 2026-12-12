import { describe, expect, it } from 'vitest';
import { readStreetDetail, closeShops, shopFaces } from './street-detail.js';
import { assembleBoxCityScene } from '../scene/scene-css3d.js';
import { FLAT_LIGHT } from '../polygonizer/vexar.js';
import { faceFrame } from '../architecture/building-facade.js';
import { clearUnits } from '../era/headroom.js';
import { inferCity, readCityPlan } from './plan/card.js';
import { designCity } from './plan/design.js';
import { assembleCityScene } from './plan/scene.js';

const mass = (x, front = '-y') => ({ kind: 'building', x, y: 0, w: 3, d: 2, z0: 0, z1: 4, shape: 'box', front, roadFaces: [front] });
const focus = { at: [1.5, 0], radius: 6, limit: 1 };
const shopsOf = scene => scene.faces.filter(f => f.group === 'city:shop');

describe('the close street is a facade pass, never a plan edit', () => {
  it('checks settings before drawing and caps the budget', () => {
    for (const bad of [true, null, { at: [0, Infinity] }, { radius: 0 }, { limit: 25 }, { limit: 0.5 }, { extra: true }]) {
      expect(() => readCityPlan({ streetDetail: bad && typeof bad === 'object' ? { ...focus, ...bad } : bad })).toThrow(/streetDetail/);
    }
    expect(readStreetDetail({ at: focus.at, radius: 1 }).limit).toBe(8);
    expect(readCityPlan({ streetDetail: false })).toEqual(readCityPlan({}));
  });
  it('uses road front centres, honours entrances, and keeps a shop stable when its neighbours change', () => {
    const one = mass(0), two = mass(4), far = mass(9);
    const boxes = [far, two, one, ...[
      { entrance: { face: '-y' } }, { shape: 'cylinder' }, { z0: 1 }, { lod: 'mass' },
      { lot: 'reserved', skin: { storefront: true } }, { lot: 'home', skin: { storefront: false } }, { roadFaces: [] },
    ].map(fields => ({ ...one, ...fields }))];
    const opts = { entries: [{ lot: 'reserved' }] };
    const a = closeShops(boxes, focus, opts), b = closeShops(boxes, { ...focus, limit: 24 }, opts);
    expect([...a.keys()]).toEqual([one]);
    expect([...b.keys()]).toEqual([one, two]);
    expect(a.get(one)).toEqual(b.get(one));
    const base = assembleBoxCityScene({ boxes: [one, two] });
    expect(assembleBoxCityScene({ boxes: [one, two], shops: new Map() })).toEqual(base);
    expect(shopsOf(base)).toHaveLength(0);
    expect(shopsOf(assembleBoxCityScene({ boxes: [one, two], shops: a }))).toEqual(shopFaces(one, a.get(one), base.light));
  });
  it('fits all four orientations and scaled narrow or long walls without obstructing the walk', () => {
    for (const front of ['+x', '-x', '+y', '-y']) for (const key of [0, 17, 42, 63]) {
      const scale = key % 2 ? 0.6 : 1, size = (key % 2 ? 1.45 : 9) * scale;
      const b = { ...mass(1, front), w: size, d: size }, F = faceFrame(b, front);
      const [x, y] = F.pt(0, 0), [nx, ny] = F.normal;
      const faces = shopFaces(b, { key, scale }, FLAT_LIGHT);
      expect(faces.length).toBeLessThan(270);
      expect(faces.flatMap(f => f.corners).every(([a, c, z]) => {
        const projection = ((a - x) * nx + (c - y) * ny) / scale;
        const along = Math.abs((a - x) * ny - (c - y) * nx);
        return along <= size && z >= 0 && projection >= -1e-8 && projection < 0.41 &&
          (projection < 0.154 || z / scale >= clearUnits(3.66) || (projection < 0.321 && z / scale < 0.025));
      })).toBe(true);
    }
  });
  it('takes a native board recipe in metres without rerolling streets, entries or lots', () => {
    const base = inferCity({ seed: 3, green: 0, board: { cell: 50, cols: 4, rows: 3 } }).recipe;
    const rec = { ...base, streetDetail: { at: [100, 75], radius: 110, limit: 2 } };
    const a = designCity(base), b = designCity(rec);
    for (const field of ['lots', 'streets', 'entries', 'walk']) expect(b[field]).toEqual(a[field]);
    const faces = shopsOf(assembleCityScene(rec));
    expect(faces.length).toBeGreaterThan(0);
    expect(faces.length).toBeLessThan(540);
    expect(shopsOf(assembleCityScene({ ...rec, fidelity: 'massing' }))).toHaveLength(0);
  });
});
