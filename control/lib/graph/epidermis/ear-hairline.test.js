import { expect, it } from 'vitest';
import { headHairline, sideburnOf } from './dermal-map.js';

function sample(x, earRelief = true, sex = 'male', height = 32, sideburn = 0, templeFrame = false, earProfile = false) {
  const points = { porion: { X: 130, Y: 0 }, fz: { X: 70 }, g: { Y: 26 }, trichion: { Y: 80 }, earTop: { Y: height } };
  const marks = { points, earRelief, templeFrame, earProfile, r0: 90, length: 0.23 };
  return headHairline({ marks, around: x / (180 * Math.PI) + (x < 0 ? 1 : 0), along: 0.5 },
    { sex, hairline: 1, seed: 4, sideburn }).hl0;
}

it('follows the raised ear on both sides and retains the sideburn control', () => {
  for (const sign of [-1, 1]) {
    const y = (x) => sample(sign * x);
    expect(y(123)).toBeLessThan(y(141));
    expect(y(141)).toBeCloseTo(38);
    expect(y(160)).toBeLessThan(y(141));
    expect(sample(sign * 141, true, 'male', 36)).toBeCloseTo(42);
    expect(sample(sign * 114, true, 'male', 32, 5)).toBeCloseTo(-9);
  }
});

it('preserves earlier cuts and the female hairline', () => {
  for (const x of [123, 141, 160]) {
    expect(sample(x, false)).toBeCloseTo(44);
    expect(sample(x, true, 'female')).toBeCloseTo(44);
  }
});

it('advances the female temple independently of the forehead, ear and nape', () => {
  const line = (x, active, sex = 'female', drop = 0) => sample(x, true, sex, 32, drop, active);
  for (const sign of [-1, 1]) {
    const x = 106 * sign;
    expect(line(x, true)).toBeCloseTo(6);
    expect(line(x, true)).toBeLessThan(line(x, false));
    expect(line(x, true, 'female', 3)).toBeCloseTo(3);
    expect(line(x, true, 'male')).toBeCloseTo(line(x, false, 'male'));
    for (const u of [0, 60, 130, 160, 200]) expect(line(sign * u, true)).toBeCloseTo(line(sign * u, false));
  }
});

it('brings the scalp to the inclined rim without changing the forehead or nape', () => {
  for (const sex of ['male', 'female']) {
    for (const sign of [-1, 1]) {
      const line = (x, height, fitted) => sample(sign * x, true, sex, height, 0, true, fitted);
      for (const h of [26, 32, 40]) {
        expect(line(141, h, true)).toBeCloseTo(h - 1);
        expect(line(123, h, true)).toBeLessThan(line(141, h, true));
        expect(line(160, h, true)).toBeLessThan(line(141, h, true));
        for (const x of [0, 70, 106, 172, 200]) {
          expect(line(x, h, true)).toBeCloseTo(line(x, h, false));
        }
      }
    }
  }
});

it('anchors the trim and the clipper to the revised ear without joining detached styles', () => {
  for (const sign of [-1, 1]) {
    const side = sign > 0 ? 'R' : 'L';
    const points = { porion: { X: sign * 162, Y: 149 }, fz: { X: 61 }, g: { Y: 178 },
      trichion: { Y: 230 }, earTop: { Y: 178 }, ['tragion' + side]: { X: sign * 149, Y: 133 } };
    const marks = { points, earProfile: true, r0: 90, length: 0.28 };
    for (const sideburn of [-12, 0, 15]) {
      const A = { marks, around: sign * 138 / (180 * Math.PI) + (sign < 0 ? 1 : 0), along: (136 - sideburn) / 280 };
      const D = { sex: 'male', sideburn, beardStyle: 'short-boxed', hairline: 1, seed: 4 };
      expect(headHairline(A, D).hl0).toBeCloseTo(136 - sideburn);
      expect(sideburnOf(A, D).w).toBeCloseTo(1);
      expect(sideburnOf({ ...A, feature: 'ear' }, D)).toBeNull();
      expect(sideburnOf(A, { ...D, beardCut: 'detached' })).toBeNull();
      expect(sideburnOf(A, { ...D, beardStyle: 'goatee' })).toBeNull();
    }
  }
});
