import { describe, it, expect } from 'vitest';
import { linToOklab } from '../color-theorist/oklab.js';
import { newScene, SKY } from './form.js';
import { resolveLight } from './light.js';
import { standSolid } from './solid.js';
import { drawLines, numberPicture, insideDepth } from './numbers.js';
import { STYLES, paintByNumbers } from './styles.js';

function yard() {
  const s = newScene({ w: 160, h: 100, horizon: 50, eye: 1.6, scale: 1 });
  s.ground({ albedo: '#a08060' });
  standSolid(s, [{ id: 'body', op: 'add', shape: { kind: 'box', center: [0, 0, 1.2], size: [2.4, 2.4, 2.4] } }], { at: [-1.2, 9], turn: 35, albedo: '#c8a880', name: 'house' });
  standSolid(s, [{ id: 'ball', op: 'add', shape: { kind: 'sphere', center: [0, 0, .8], radius: .8 } }], { at: [2.2, 7], albedo: '#a05030', name: 'ball' });
  return s;
}
const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const lab = (rgb, k) => linToOklab([0, 1, 2].map(c => toLinear(rgb[3 * k + c])));
const same = (a, b) => Buffer.from(a.buffer).equals(Buffer.from(b.buffer));

describe('styles of painting by numbers', () => {
  const s = yard(), picture = resolveLight(s, { az: -120, el: 32 }, { bloom: 0 }), lines = drawLines(s);

  it('fills one numbered drawing in every hand, each keeping the order of the values', () => {
    const made = {};
    // Every row is its own procedure, so each is run once, on the smallest plate that has a light and a shade.
    for (const style of Object.keys(STYLES)) {
      const p = paintByNumbers(s, picture, { style, seed: 3, lines });
      made[style] = p;
      expect(p.rgb.length).toBe(3 * 160 * 100);
      expect(p.numbers.paints.length).toBeLessThanOrEqual(STYLES[style].paints);
      // Among the things that stand in the light, a lighter pot stays lighter on the sheet than a darker one.
      const { number, paints } = p.numbers, sums = paints.map(() => [0, 0]);
      for (let k = 0; k < 16000; k++) if (picture.seen.owner[k] !== SKY) { sums[number[k]][0] += lab(p.rgb, k)[0]; sums[number[k]][1]++; }
      const used = sums.map((v, i) => [i, v[0] / v[1], v[1]]).filter(v => v[2] > 150);
      expect(used.length).toBeGreaterThan(2);
      expect(used[0][1]).toBeGreaterThan(used[used.length - 1][1] + .1);
      // The same seed paints the same sheet; another seed is another hand.
      expect(same(paintByNumbers(s, picture, { style, seed: 3, lines }).rgb, p.rgb)).toBe(true);
      expect(same(paintByNumbers(s, picture, { style, seed: 4, lines }).rgb, p.rgb)).toBe(false);
    }
    for (const a of Object.keys(made)) for (const b of Object.keys(made)) if (a < b) expect(same(made[a].rgb, made[b].rgb)).toBe(false);
  });

  it('gives each medium its own behaviour at an edge and on the sheet', () => {
    const chroma = rgb => { let sum = 0; for (let k = 0; k < 16000; k += 7) { const c = lab(rgb, k); sum += Math.hypot(c[1], c[2]); } return sum; };
    // Pen has one ink: far less colour than a wash of the same drawing.
    const ink = paintByNumbers(s, picture, { style: 'ink', seed: 3, lines }), wash = paintByNumbers(s, picture, { style: 'wash', seed: 3, lines });
    expect(chroma(ink.rgb)).toBeLessThan(chroma(wash.rgb) * .5);
    // A wash dries darker at the edge of its passage than inside it: read on the ground.
    const passage = new Int32Array(16000);
    for (let k = 0; k < 16000; k++) passage[k] = picture.seen.owner[k] * 2 + picture.seen.lit[k];
    const depth = insideDepth(passage, 160, 100), rim = [0, 0], inside = [0, 0];
    for (let k = 0; k < 16000; k++) if (picture.seen.owner[k] === 1 && picture.seen.lit[k]) {
      const at = depth[k] < 1.5 ? rim : depth[k] > 6 ? inside : null;
      if (at) { at[0] += lab(wash.rgb, k)[0]; at[1]++; }
    }
    expect(rim[0] / rim[1]).toBeLessThan(inside[0] / inside[1] - .02);
    // A woodblock allows itself fewer pots than the kit, and wipes its sky: paler at the horizon than at the top.
    const block = paintByNumbers(s, picture, { style: 'block', seed: 3, lines }), row = y => { let sum = 0; for (let x = 0; x < 20; x++) sum += lab(block.rgb, y * 160 + x)[0]; return sum / 20; };
    expect(STYLES.block.paints).toBeLessThan(STYLES.kit.paints);
    expect(row(44)).toBeGreaterThan(row(3) + .05);
  });

  it('takes a style of its own, a kit already numbered, and refuses a style it does not know', () => {
    const kit = numberPicture(s, picture, { paints: 5, least: 30, lines });
    const mine = paintByNumbers(s, picture, { numbers: kit, style: { lay: c => new Uint8ClampedArray(3 * c.n).fill(c.numbers.paints.length) } });
    expect(mine.numbers).toBe(kit);
    expect(mine.rgb[0]).toBe(kit.paints.length);
    expect(() => paintByNumbers(s, picture, { style: 'fresco' })).toThrow(/a style is kit/);
    expect(() => paintByNumbers(s, picture, { seed: -1 })).toThrow(/seed/);
  });
});
