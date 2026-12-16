import { expect, it } from 'vitest';
import { bodyFinishAt, finishPages } from './dermal-texture.js';
import { relationalHead } from '../polygonizer/head-relational.js';
import { headMarks } from './dermal-head.js';
import { dermisAt, readDermis } from './dermal-map.js';
import { skinRoughness } from './dermal-relief.js';

const marks = headMarks(relationalHead({ sex: 'female' }));
function sample(key, finish, opts = {}, gameSkin = false, skinScatter = false) {
  const { X, Y } = marks.points[key];
  const a = { key: 'head', part: 'head', marks: { ...marks, skinFinish: finish, gameSkin, skinScatter },
    around: X / (2 * Math.PI * marks.r0), along: Y / (marks.length * 1000), length: marks.length, girth: 0.55 };
  return dermisAt(a, readDermis({ from: 'female', ...opts }), { detail: false });
}

it('warms the cheek across swatches, respects the flush dial and preserves determinism', () => {
  for (const tone of [1, 5, 10]) {
    const at = (on, flush = 1) => sample('malarR', on, { tone, flush });
    const warmth = ({ albedo: [r, g] }) => r / g;
    expect(warmth(at(true))).toBeGreaterThan(warmth(at(false)));
    expect(warmth(at(true))).toBeGreaterThan(warmth(at(true, 0)));
    expect(at(true)).toEqual(at(true));
  }
});

it('keeps the cheek more matte than the nose and responds to oil', () => {
  expect(sample('malarR', true).roughness).toBeGreaterThan(sample('prn', true).roughness);
  expect(sample('prn', true, { oil: 0 }).roughness).toBeGreaterThan(sample('prn', true, { oil: 1 }).roughness);
});

it('only writes head roughness into the green channel, leaving cloth, body and padding intact', () => {
  const map = skinRoughness(new Uint8Array([110, 120, 130, 140]), { W: 3, TH: 4, HW: 2, HH: 2, BH: 1 });
  const rgb = new Uint8Array(36).fill(17);
  map.write(rgb, 3, 4);
  expect([...rgb].filter(x => x !== 17)).toEqual([110, 120, 130, 140]);
  expect(rgb[10]).toBe(110);
  expect(rgb[22]).toBe(140);
  expect(map.texture().url).toMatch(/^data:image\/png;base64,/);
});

it('varies game skin highlights with the region and oil level across swatches', () => {
  for (const tone of [1, 5, 10]) {
    const at = (key, oil = 0.5) => sample(key, true, { tone, oil }, true).roughness;
    expect(at('prn')).toBeLessThan(at('malarR'));
    expect(at('prn', 1)).toBeLessThan(at('prn', 0));
    expect(at('malarR')).toBeLessThan(sample('malarR', true, { tone }).roughness);
    expect(at('prn')).toBeGreaterThan(0.25);
  }
});

it('packs ambient visibility and roughness only on head texels and preserves metalness', () => {
  const map = skinRoughness([110, 140], { W: 3, TH: 3, HW: 2, HH: 1, BH: 1 }, [82, 255]);
  const rgb = new Uint8Array(27).fill(17);
  map.write(rgb, 3, 3);
  expect([...rgb.slice(9, 15)]).toEqual([82, 110, 17, 255, 140, 17]);
  expect([...rgb].filter(x => x !== 17)).toHaveLength(4);
});

it('bakes cavity visibility only for opted-in heads without an authored shade', () => {
  const bake = (gameSkin, shade, z = 0.1) => finishPages({ N: 8, NH: 8, albedo: new Uint8Array(256) },
    { parts: { head: { marks: { gameSkin } } }, vertices: Array(3).fill([0, 0, z]), faces: [[0, 1, 2]], samples: [{}, {}, {}],
      occlusionAt: () => [0, 0, 0] }, () => [[0, 1], [1, 1], [0, 0]], { shade }, {});
  expect(bake(false).ambient).toBeUndefined();
  expect(bake(true, 0).ambient).toBeUndefined();
  expect(bake(true, 0.5).ambient).toBeUndefined();
  expect(bake(true).ambient[0]).toBe(122);
  expect(bake(true).ambient[63]).toBe(255);
  expect(bake(true, undefined, -0.01).ambient[0]).toBe(255);
});

it('keeps a tunable cheek flush without stacking the old contour colours', () => {
  const redness = s => s.albedo[0] / s.albedo[1];
  for (let tone = 1; tone <= 10; tone++) {
    const cheek = (game, flush) => sample('malarR', true, { tone, flush }, game);
    expect(redness(cheek(true, 1))).toBeLessThan(redness(cheek(false, 1)));
    expect(redness(cheek(true, 1))).toBeGreaterThan(redness(cheek(true, 0)));
    const lips = lipstick => sample('sto', true, { tone, lipstick }, true);
    expect(redness(lips('#a02030'))).toBeGreaterThan(redness(lips(undefined)));
  }
});

it('softens occlusion selectively in thin tissue without brightening exposed surfaces', () => {
  const bake = (skinScatter, thin, visibility) => {
    const page = { N: 16, NH: 16, albedo: new Uint8Array(1024).fill(160), trans: new Uint8Array(256).fill(thin) };
    const chart = { parts: { head: { marks: { skinScatter } } }, faces: [[0, 1, 2]], samples: [{}, {}, {}],
      ao: Array(3).fill(visibility) };
    const out = finishPages(page, chart, () => [[0, 1], [1, 1], [0, 0]], { dirt: 0 }, {});
    return [...out.albedo.slice(4 * (5 * 16 + 5), 4 * (5 * 16 + 5) + 3)];
  };
  expect(bake(true, 230, 1)).toEqual(bake(false, 230, 1));
  expect(bake(true, 38, 0.3)).toEqual(bake(false, 38, 0.3));
  const [r, g, b] = bake(true, 230, 0.3);
  expect(r).toBeGreaterThan(g);
  expect(g).toBeGreaterThan(b);
  expect(b).toBeGreaterThan(bake(false, 230, 0.3)[2]);
  expect(r).toBeLessThan(160);
});

it('bounds scattered skin colour variation across ten tones and honours the flush control', () => {
  for (let tone = 1; tone <= 10; tone++) {
    const at = (enabled, flush = 1) => sample('malarR', true, { tone, flush, seed: 93 }, true, enabled);
    expect(at(true, 0)).toEqual(at(false, 0));
    const result = at(true), base = at(false);
    expect(result).toEqual(at(true));
    expect(result.roughness).toBe(base.roughness);
    expect(result.albedo).not.toEqual(base.albedo);
    result.albedo.forEach((v, i) => expect(Math.abs(v - base.albedo[i])).toBeLessThan(0.11 * base.albedo[i]));
  }
});

it('copies only covered body roughness, keeping the head, empty tile and adjacent pages separate', () => {
  const body = { page: 2, translucency: [0, 35, 25, 0], roughness: [140, 155, 170, 140] };
  const map = skinRoughness([111], { W: 3, TH: 4, HW: 1, HH: 1, BH: 2 }, [210], body);
  const rgb = new Uint8Array(36).fill(17);
  map.write(rgb, 3, 4);
  expect([...rgb].filter(x => x !== 17)).toEqual([155, 170, 210, 111]);
  expect(rgb[4]).toBe(155);
  expect(rgb[10]).toBe(170);
  const small = new Uint8Array(2 * 3).fill(17);
  map.write(small, 1, 2);
  expect([...small]).toEqual([17,17,17,17,17,17]);
});

it('filters body grain and keeps joint highlights broader than the shoulder', () => {
  const d = readDermis({from:'male', seed:15});
  const at = (around, regions = {}, scale = 1) => bodyFinishAt(
    {part:'upperArm', along:.5, around, girth:.3, length:.32}, d, f => f({regions}), scale);
  expect(at(0)).toEqual(at(1));
  expect(at(.25)).toEqual(at(.25));
  expect(at(.25, {shoulder:1}).rough).toBeLessThan(at(.25, {elbow:1}).rough);
  expect(at(.25, {}, 4)).toEqual(at(.25, {}, 6));
  expect(at(.25, {}, 4)).not.toEqual(at(.25));
});
