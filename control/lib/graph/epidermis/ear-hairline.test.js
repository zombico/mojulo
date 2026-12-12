import { expect, it } from 'vitest';
import { headHairline } from './dermal-map.js';

function sample(x, earRelief = true, sex = 'male', height = 32, sideburn = 0, templeFrame = false) {
  const points = { porion: { X: 130, Y: 0 }, fz: { X: 70 }, g: { Y: 26 }, trichion: { Y: 80 }, earTop: { Y: height } };
  const marks = { points, earRelief, templeFrame, r0: 90, length: 0.23 };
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
