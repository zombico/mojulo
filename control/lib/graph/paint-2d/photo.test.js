import { describe, it, expect } from 'vitest';
import { newScene } from './form.js';
import { resolveLight } from './light.js';
import { paintPicture } from './painter.js';
import { readPhoto, skyline, cutOut, fitLight, fitMatter, particulars, bear, emboss, readRelief, relight } from './photo.js';

// A plate with one block of rock, its right side turned to the right.
function plate(width, albedo = '#a05a40') {
  const s = width / 160, S = newScene({ w: width, h: 100 * s, horizon: 50 * s, eye: 2, focal: width, scale: 1 });
  S.ground({ albedo: '#b0704c' });
  const rock = S.stand([[50, 16], [110, 16], [110, 72], [50, 72]].map(([x, y]) => [x * s, y * s]), { albedo, facing: 'left', name: 'rock' });
  S.face(rock, [[80, 16], [110, 16], [110, 72], [80, 72]].map(([x, y]) => [x * s, y * s]), { facing: 'right' });
  return S;
}
// A photograph made by lighting a plate: the truth is known, so a fit can be checked against it.
const shot = (S, light) => { const p = resolveLight(S, light, { key: .18, bloom: 0 }); return readPhoto(Uint8Array.from(p.rgb), p.w, p.h); };

describe('a photograph beside a form plate', () => {
  it('gives the plate its outlines: the skyline where the sky ends, a near thing cut out by how it differs', () => {
    const w = 40, h = 30, rgb = new Uint8Array(3 * w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sky = y < 10 + (x >> 2), bush = x >= 10 && x < 20 && y >= 22 && y < 28, lone = x === 30 && y === 25;
      rgb.set(sky ? [60, 120, 190] : bush || lone ? [90, 120, 50] : [170, 110, 80], 3 * (y * w + x));
    }
    const photo = readPhoto(rgb, w, h), line = skyline(photo);
    expect(Array.from(line.filter((_, x) => x % 8 === 0))).toEqual([10, 12, 14, 16, 18]);
    const mask = cutOut(photo, [0, 15, w, h], { greener: 1 });
    expect(mask[25 * w + 15]).toBe(1);
    expect(mask[25 * w + 30]).toBe(0);
    expect(mask[18 * w + 15]).toBe(0);
    expect(() => cutOut(photo, [0, 0, w, h])).toThrow(/photo/);
    expect(() => readPhoto(rgb, w + 1, h)).toThrow(/photo/);
  });

  it('finds the side the light came from, and the matter that makes the masses agree', () => {
    const truth = plate(160, '#70402c'), photo = shot(truth, { az: 90, el: 40 });
    const found = fitLight(width => plate(width), photo, { by: 2 });
    expect(found.light.az).toBeGreaterThan(30);
    expect(found.light.az).toBeLessThan(150);
    expect(found.tried.length).toBeGreaterThan(20);
    // From the other side the masses stand further apart than from the side found.
    const other = found.tried.filter(t => t.az < -30 && t.az > -150);
    expect(Math.min(...other.map(t => t.apart))).toBeGreaterThan(found.apart * 1.2);
    // The guess at the rock was too light: the fit darkens it and leaves its outline alone.
    const guess = plate(160), before = guess.albedo[3 * (40 * 160 + 65)];
    fitMatter(guess, resolveLight(guess, found.light, { ...found.eye, bloom: 0 }), photo);
    expect(guess.albedo[3 * (40 * 160 + 65)]).toBeLessThan(before * .8);
  });

  it('takes only particulars from the photograph: a crack against its own rock, nothing at an edge, in the sky or in a box left out', () => {
    const S = plate(160), lit = resolveLight(S, { az: 180, el: 50 }, { key: .18, bloom: 0 }), rgb = Uint8Array.from(lit.rgb), at = (x, y) => 3 * (y * 160 + x);
    for (let y = 22; y < 66; y++) for (const x of [64, 65, 95, 96]) for (let c = 0; c < 3; c++) rgb[at(x, y) + c] *= .45;
    for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) rgb.set([10, 10, 10], at(x, y));
    const photo = readPhoto(rgb, 160, 100), ratio = particulars(photo, lit.seen.owner, { leave: [[90, 20, 100, 70]] });
    expect(ratio[at(64, 40)]).toBeLessThan(.7);
    expect(Math.abs(ratio[at(72, 40)] - 1)).toBeLessThan(.12);
    expect(ratio[at(95, 40)]).toBe(1);
    expect(ratio[at(3, 3)]).toBe(1);
    expect(Math.abs(ratio[at(51, 40)] - 1)).toBeLessThan(.05);
    const target = new Float32Array(3 * 160 * 100), borne = (target.forEach((_, i) => { if (i % 3 === 0) target[i] = .5; }), bear(target, ratio));
    expect(borne[at(64, 40)]).toBeLessThan(borne[at(72, 40)] - .05);
    expect(borne[at(3, 3)]).toBeCloseTo(.5, 3);
    // Scored against it, the sand's pool goes to the crack the plate never had.
    const plain = paintPicture(S, lit, { seed: 3, sand: { n: 600 } }), fed = paintPicture(S, lit, { seed: 3, sand: { n: 600, particulars: ratio } });
    const on = p => p.rgb[at(64, 40)] + p.rgb[at(65, 44)] + p.rgb[at(64, 50)];
    expect(fed.sand.laid).toBeGreaterThan(plain.sand.laid);
    expect(on(fed)).toBeLessThan(on(plain) - 30);
  });

  it('reads particulars for what made them, so another sun lights the relief from its own side and leaves a hollow dark', () => {
    // The truth: a wall with one upright rib raised on it and one narrow joint, lit from the left.
    const w = 160, h = 100, at = (x, y) => 3 * (y * w + x);
    const wall = () => { const S = newScene({ w, h, horizon: 50, eye: 2, focal: w, scale: 1 }); S.ground({ albedo: '#b0704c' }); S.stand([[30, 10], [130, 10], [130, 80], [30, 80]], { albedo: '#a05a40', name: 'wall' }); return S; };
    const truth = wall(), rib = Float32Array.from({ length: w * h }, (_, k) => 3 * Math.exp(-(((k % w - 70) / 4) ** 2)));
    emboss(truth, rib);
    const left = { az: -120, el: 35 }, right = { az: 120, el: 35 }, eye = { key: .18, bloom: 0 }, rgb = Uint8Array.from(resolveLight(truth, left, eye).rgb);
    for (let y = 20; y < 70; y++) for (const x of [110, 111]) for (let c = 0; c < 3; c++) rgb[at(x, y) + c] *= .45;
    const S = wall(), before = Float32Array.from(S.normal), lit = resolveLight(S, left, eye), ratio = particulars(readPhoto(rgb, w, h), lit.seen.owner);
    const relief = readRelief(S, lit, ratio, left, { eye });
    expect(Array.from(S.normal)).toEqual(Array.from(before));
    // The joint is a hollow, the rib is height, and the wall's relief gives its particulars back.
    expect(relief.cavity[40 * w + 110]).toBeLessThan(.75);
    expect(relief.cavity[40 * w + 70]).toBeGreaterThan(.95);
    expect(relief.height[40 * w + 70]).toBeGreaterThan(relief.height[40 * w + 60] + .3);
    expect(relief.height[40 * w + 70]).toBeGreaterThan(relief.height[40 * w + 80] + .3);
    const thing = relief.things.get(lit.seen.owner[40 * w + 70]);
    expect(thing.agrees).toBeGreaterThan(.5);
    expect(thing.depth).toBeGreaterThan(0);
    // Lit again by the same sun the parts are the particulars; by the other, the rib's flanks change places.
    const same = relight(S, relief, left, eye).particulars, other = relight(S, relief, right, eye).particulars;
    let off = 0;
    for (let k = 0; k < same.length; k++) off += Math.abs(same[k] - ratio[k]);
    expect(off / same.length).toBeLessThan(.01);
    const flank = (p, x) => (p[at(x, 36)] + p[at(x, 40)] + p[at(x, 44)]) / 3;
    expect(flank(same, 66)).toBeGreaterThan(flank(same, 74) + .2);
    expect(flank(other, 74)).toBeGreaterThan(flank(other, 66) + .2);
    expect(other[at(110, 40)]).toBeLessThan(.8);
    expect(same[at(110, 40)]).toBeLessThan(.8);
    expect(Array.from(S.normal)).toEqual(Array.from(before));
    expect(() => readRelief(S, lit, ratio.subarray(3), left)).toThrow(/photo/);
    expect(() => emboss(S, rib.subarray(1))).toThrow(/photo/);
  });
});
