import { describe, it, expect } from 'vitest';
import { linToOklab } from '../color-theorist/oklab.js';
import { newScene, SKY } from './form.js';
import { resolveLight } from './light.js';
import { standSolid } from './solid.js';
import { drawLines, numberPicture, numberSheet, flatPicture, insideDepth } from './numbers.js';

// A turned box of two named parts beside a ball, on the ground, with a flat hill far off.
function yard() {
  const s = newScene({ w: 160, h: 100, horizon: 50, eye: 1.6, scale: 2 });
  s.ground({ albedo: '#a08060' });
  s.stand([[0, 50], [0, 44], [60, 40], [110, 46], [160, 43], [160, 50]], { albedo: '#806070', distance: 900, base: 50, shadow: false });
  const house = standSolid(s, [
    { id: 'body', op: 'add', shape: { kind: 'box', center: [0, 0, 1.2], size: [2.4, 2.4, 2.4] } },
    { id: 'loft', op: 'add', shape: { kind: 'box', center: [0, 0, 2.9], size: [1.2, 1.2, 1] } },
  ], { at: [-1.2, 9], turn: 35, albedo: '#c8a880', name: 'house' });
  const ball = standSolid(s, [{ id: 'ball', op: 'add', shape: { kind: 'sphere', center: [0, 0, .8], radius: .8 } }], { at: [2.2, 7], albedo: '#a05030', name: 'ball' });
  return { s, house, ball };
}
const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;

describe('painting by numbers', () => {
  it('draws the plate where it breaks: outlines round things, features where a face turns or a part ends', () => {
    const { s, house, ball } = yard(), lines = drawLines(s), own = (x, y) => s.owner[y * 2 * s.W + x * 2];
    let onRim = 0, rim = 0, inBall = 0, ballFeature = 0, houseFeature = 0;
    for (let y = 1; y < 99; y++) for (let x = 1; x < 159; x++) {
      const k = y * 160 + x, o = own(x, y), edge = [own(x - 1, y), own(x + 1, y), own(x, y - 1), own(x, y + 1)].some(q => q !== o);
      if (edge && (o === house.id || o === ball.id)) { rim++; if (lines.outline[k] > 0 || lines.outline[k - 1] > 0 || lines.outline[k - 160] > 0) onRim++; }
      if (o === ball.id && !edge) { inBall++; ballFeature += lines.feature[k] > 0; }
      if (o === house.id && !edge) houseFeature += lines.feature[k] > 0;
    }
    expect(onRim / rim).toBeGreaterThan(.95);
    // A ball turns smoothly: no line inside it. A box has a corner, and this one a part standing on another.
    expect(inBall).toBeGreaterThan(100); expect(ballFeature).toBe(0);
    expect(houseFeature).toBeGreaterThan(20);
    // The drawing is the plate's alone: it does not ask about the light.
    expect(Buffer.from(drawLines(s).outline.buffer).equals(Buffer.from(lines.outline.buffer))).toBe(true);
    expect(() => drawLines(s, { crease: 0 })).toThrow(/crease/);
  });

  it('masses the light into a few pots and numbers every shape', () => {
    const { s, house } = yard(), picture = resolveLight(s, { az: -120, el: 32 }, { bloom: 0 });
    const kit = numberPicture(s, picture, { paints: 12, least: 20 });
    expect(kit.paints.length).toBeLessThanOrEqual(12);
    expect(kit.paints.length).toBeGreaterThan(4);
    // Pot 1 is the lightest, and the pots run down from it.
    for (let p = 1; p < kit.paints.length; p++) expect(kit.paints[p].lab[0]).toBeLessThanOrEqual(kit.paints[p - 1].lab[0]);
    // Each sample's pot stands near what the light made of it, and no shape is too small to paint.
    let off = 0;
    for (let k = 0; k < 160 * 100; k++) {
      const c = linToOklab([0, 1, 2].map(ch => toLinear(picture.rgb[3 * k + ch]))), p = kit.paints[kit.number[k]].lab;
      off += Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]);
    }
    expect(off / 16000).toBeLessThan(.035);
    expect(Math.min(...kit.regions.map(r => r.area))).toBeGreaterThanOrEqual(20);
    expect(kit.regions.reduce((a, r) => a + r.area, 0)).toBe(16000);
    // The house's lit side and its shadow side are different pots.
    const pots = lit => new Set([...kit.number].filter((_, k) => picture.seen.owner[k] === house.id && picture.seen.lit[k] === lit));
    expect([...pots(1)].some(p => !pots(0).has(p))).toBe(true);
    const mean = lit => { let sum = 0, count = 0; for (let k = 0; k < 16000; k++) if (picture.seen.owner[k] === house.id && picture.seen.lit[k] === lit) { sum += kit.number[k]; count++; } return sum / count; };
    expect(mean(1)).toBeLessThan(mean(0) - 1);
    // The same plate and light number the same way; another light numbers it another way.
    expect(Buffer.from(numberPicture(s, picture, { paints: 12, least: 20 }).number.buffer).equals(Buffer.from(kit.number.buffer))).toBe(true);
    const other = numberPicture(s, resolveLight(s, { az: 110, el: 12 }, { bloom: 0 }), { paints: 12, least: 20 });
    expect(Buffer.from(other.number.buffer).equals(Buffer.from(kit.number.buffer))).toBe(false);
    expect(Buffer.from(other.lines.outline.buffer).equals(Buffer.from(kit.lines.outline.buffer))).toBe(true);
    expect(() => numberPicture(s, picture, { paints: 1 })).toThrow(/kit takes/);
  });

  it('prints a sheet and fills it flat', () => {
    const { s } = yard(), picture = resolveLight(s, { az: -120, el: 32 }, { bloom: 0 }), kit = numberPicture(s, picture, { paints: 10, least: 20 });
    const sheet = numberSheet(kit), bare = numberSheet(kit, { key: false });
    expect(sheet.w).toBe(160); expect(sheet.h).toBeGreaterThan(100); expect(bare.h).toBe(100);
    // Mostly paper, with a drawing on it: the sky keeps the paper's colour, an outline does not.
    const paper = [253, 251, 244], is = (rgb, k) => paper.every((v, c) => rgb[3 * k + c] === v);
    let blank = 0, drawn = 0;
    for (let k = 0; k < 16000; k++) { blank += is(bare.rgb, k); drawn += kit.lines.outline[k] >= 1 && !is(bare.rgb, k); }
    expect(blank / 16000).toBeGreaterThan(.6); expect(drawn).toBeGreaterThan(100);
    // The flat fill uses the kit's colours and no others.
    const flat = flatPicture(kit), used = new Set();
    for (let k = 0; k < 16000; k++) used.add(flat[3 * k] << 16 | flat[3 * k + 1] << 8 | flat[3 * k + 2]);
    expect(used.size).toBeLessThanOrEqual(kit.paints.length);
    expect(picture.seen.owner[0]).toBe(SKY);
    // Depth inside a shape: nothing at its border, most at its middle.
    const plane = new Uint8Array(81); for (let y = 2; y < 7; y++) for (let x = 2; x < 7; x++) plane[y * 9 + x] = 1;
    const depth = insideDepth(plane, 9, 9);
    expect(depth[2 * 9 + 2]).toBe(0); expect(depth[4 * 9 + 4]).toBe(2);
  });
});
