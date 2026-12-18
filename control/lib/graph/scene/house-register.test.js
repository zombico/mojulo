import { expect, it } from 'vitest';
import { readGeocube } from '../era/geocube.js';
import { houseRegister } from './house-register.js';
import { packRegister } from './house-register-wgsl.js';
const night = readGeocube('gothic-night');
it('inherits the world register and keeps the world key on overrides', () => {
  const before = structuredClone(night.register);
  expect(houseRegister(night).steps).toBe(before.steps);
  expect(houseRegister(night, 'cel')).toMatchObject({ steps: 3, key: before.key, width: 1.5, brush: false });
  expect(houseRegister(night, 'ink-wash')).toMatchObject({ steps: 0, width: 1, brush: true });
  expect(night.register).toEqual(before);
});
it('honours per-term changes and reports invalid input', () => {
  expect(houseRegister(night, { from: 'cel', steps: 4, outline: { color: '#00ff00', width: 2 } })).toMatchObject({
    steps: 4,
    outline: [0, 1, 0],
    width: 2,
  });
  expect(houseRegister(night, { from: 'cel', outline: false, creases: false })).toMatchObject({
    width: 0,
    line: 0,
    wash: 0,
  });
  expect(() => houseRegister(night, { from: 'cel', steps: 9 })).toThrow(/steps/);
});
it('packs the resolved palette and camera in four aligned vectors', () => {
  const r = houseRegister(night, 'ink-wash');
  const data = packRegister(r, 0.05, 60, 241);
  expect(data.byteLength).toBe(64);
  expect(data[3]).toBe(1);
  expect(data[4]).toBeCloseTo(r.outline[0]);
  expect(data[11]).toBeCloseTo(r.wash);
  expect(data[12]).toBeCloseTo(0.05);
  expect(data[14]).toBe(241);
});
