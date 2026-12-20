import { describe, it, expect } from 'vitest';
import { newScene, GROUND } from './form.js';
import { resolveLight } from './light.js';
import { mulberry32 } from '../city/plan/dice.js';
import { readPhoto, readHollows, relight } from './photo.js';
import { newScore, learn, packScore, readScore, imagine } from './score.js';

// Two made-up matters, each a photograph of one thing: stripes that run across, stripes that run down.
function striped(w, h, way, seed) {
  const rnd = mulberry32(seed), rgb = new Uint8Array(3 * w * h), lean = Array.from({ length: w + h }, () => 0);
  for (let i = 1; i < lean.length; i++) lean[i] = Math.max(-3, Math.min(3, lean[i - 1] + (rnd() < .5 ? -1 : 1)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const along = way === 'across' ? y + lean[x] : x + lean[y], v = 110 + 60 * Math.sin(along * Math.PI / 6) + 4 * (rnd() - .5);
    rgb.set([v, v * .8, v * .6], 3 * (y * w + x));
  }
  return readPhoto(rgb, w, h);
}
// How much a field changes a quarter of a stripe away, down the picture and across it, over a box.
function grain(ratio, w, [x0, y0, x1, y1]) {
  let down = 0, across = 0;
  for (let y = y0; y < y1 - 3; y++) for (let x = x0; x < x1 - 3; x++) { const k = 3 * (y * w + x) + 1; down += Math.abs(ratio[k + 9 * w] - ratio[k]); across += Math.abs(ratio[k + 9] - ratio[k]); }
  return { down, across };
}
function plate() {
  const S = newScene({ w: 160, h: 120, horizon: 60, eye: 2, focal: 160, scale: 1 });
  S.ground({ albedo: '#b0704c' });
  const wall = S.stand([[20, 10], [140, 10], [140, 70], [20, 70]], { albedo: '#a05a40', distance: 16, name: 'wall' });
  return { S, wall };
}
const lessons = () => {
  const score = newScore();
  learn(score, striped(128, 128, 'across', 3), { word: 'banded', scale: .1, take: 200, source: 'made up' });
  learn(score, striped(128, 128, 'down', 4), { word: 'ribbed', scale: .1, take: 200 });
  return score;
};

describe('a score learned from photographs', () => {
  it('gives a plate nobody photographed the particulars of the word it is told, and nothing where it is told nothing', () => {
    const { S, wall } = plate(), lit = resolveLight(S, { az: 180, el: 50 }, { bloom: 0 }), score = lessons(), box = [40, 20, 120, 60];
    const words = word => imagine(score, S, lit, { kinds: own => own === wall.id ? word : null, seed: 2 });
    const banded = words('banded'), ribbed = words('ribbed');
    // The lessons' own grain comes through: a different word, a different matter, on the same plate.
    const a = grain(banded.particulars, 160, box), b = grain(ribbed.particulars, 160, box);
    expect(a.down).toBeGreaterThan(a.across * 1.5);
    expect(b.across).toBeGreaterThan(b.down * 1.5);
    expect(banded.laid.get('banded')).toBeGreaterThan(50);
    // The ground was given no word, the sky has none, and an outline is the plate's.
    const at = (x, y) => 3 * (y * 160 + x);
    expect(banded.particulars[at(80, 100)]).toBe(1);
    expect(banded.particulars[at(5, 5)]).toBe(1);
    expect(Math.abs(banded.particulars[at(21, 40) + 1] - 1)).toBeLessThan(Math.abs(banded.particulars[at(80, 39) + 1] - 1) + .2);
    let far = 0;
    for (let x = 40; x < 120; x++) far = Math.max(far, Math.abs(banded.particulars[at(x, 40) + 1] - 1));
    expect(far).toBeGreaterThan(.1);
    // One seed repeats; another imagines the same matter differently.
    expect(Array.from(words('banded').particulars)).toEqual(Array.from(banded.particulars));
    expect(Array.from(imagine(score, S, lit, { kinds: own => own === wall.id ? 'banded' : null, seed: 9 }).particulars)).not.toEqual(Array.from(banded.particulars));
  });

  it('files what it learns by size in the world, so a thing too far or too near for its lessons is left plain', () => {
    const score = lessons(), sizes = [...score.buckets.values()].filter(b => b.word === 'banded').map(b => 2 ** b.sigma);
    // A lesson at a tenth of a metre a sample teaches that scale and the coarser ones above it, not finer.
    expect(Math.min(...sizes)).toBeCloseTo(.125, 3);
    expect(Math.max(...sizes)).toBeGreaterThan(.4);
    const near = plate(), lit = resolveLight(near.S, { az: 180, el: 50 }, { bloom: 0 });
    expect(imagine(score, near.S, lit, { kinds: own => own === near.wall.id ? 'banded' : null }).laid.get('banded')).toBeGreaterThan(0);
    // The same wall a hundred times as far spans tens of metres a sample: nothing was taught there.
    const S = newScene({ w: 160, h: 120, horizon: 60, eye: 2, focal: 160, scale: 1 });
    S.ground({ albedo: '#b0704c' });
    const wall = S.stand([[20, 10], [140, 10], [140, 70], [20, 70]], { albedo: '#a05a40', distance: 16000 }), farLit = resolveLight(S, { az: 180, el: 50 }, { bloom: 0 });
    const none = imagine(score, S, farLit, { kinds: own => own === wall.id ? 'banded' : null });
    expect(none.laid.size).toBe(0);
    expect(none.particulars.every(v => v === 1)).toBe(true);
    // On the ground the size changes with every row: lessons apply where the ground is near enough.
    const onGround = imagine(score, near.S, lit, { kinds: own => own === GROUND ? 'banded' : null, stretch: 0 }), at = (x, y) => 3 * (y * 160 + x) + 1;
    let nearRows = 0, farRows = 0;
    for (let x = 30; x < 130; x++) { nearRows += Math.abs(onGround.particulars[at(x, 84)] - 1); farRows += Math.abs(onGround.particulars[at(x, 62)] - 1); }
    expect(nearRows).toBeGreaterThan(1);
    expect(farRows).toBe(0);
  });

  it('packs to bytes and reads back the same score, and what it imagines can be lit from either side', () => {
    const score = lessons(), bytes = packScore(score), back = readScore(bytes), { S, wall } = plate(), lit = resolveLight(S, { az: 180, el: 50 }, { bloom: 0 }), kinds = own => own === wall.id ? 'ribbed' : null;
    expect(Array.from(packScore(back))).toEqual(Array.from(bytes));
    expect(back.sources[0]).toEqual({ source: 'made up', word: 'banded', kept: score.sources[0].kept });
    const dreamt = imagine(back, S, lit, { kinds, seed: 2 }).particulars;
    expect(Array.from(dreamt)).toEqual(Array.from(imagine(score, S, lit, { kinds, seed: 2 }).particulars));
    // Read for hollows and height, the same ribs take the light on one flank or the other.
    const hollows = readHollows(lit, dreamt), eye = { key: .18, bloom: 0 };
    const left = relight(S, hollows, { az: -115, el: 20 }, eye, { through: true }).particulars, right = relight(S, hollows, { az: 115, el: 20 }, eye, { through: true }).particulars;
    let apart = 0, count = 0;
    for (let y = 20; y < 60; y++) for (let x = 40; x < 120; x++) { apart += Math.abs(left[3 * (y * 160 + x) + 1] - right[3 * (y * 160 + x) + 1]); count++; }
    expect(apart / count).toBeGreaterThan(.03);
    expect(() => learn(score, striped(64, 64, 'down', 1), { scale: .1 })).toThrow(/score/);
    expect(() => imagine(score, S, lit, {})).toThrow(/score/);
    expect(() => readScore(new Uint8Array([0, 0, 0, 2, 123, 125]))).toThrow(/score/);
  });
});
