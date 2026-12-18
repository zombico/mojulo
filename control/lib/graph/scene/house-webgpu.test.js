import { expect, it } from 'vitest';
import { houseLight } from '../polygonizer/vexar.js';
import { packHouseFrame } from './house-webgpu.js';
import { sandToWorld } from '../polygonizer/house-light.js';

it('packs the common key and sky in the WGSL uniform layout', () => {
  const matrix = Array.from({ length: 16 }, (_, i) => i);
  const light = houseLight(undefined, {
    toLight: [-3, -4, 0],
    key: [1, 0.5, 0.25],
    ambient: [0.25, 0.25, 0.25],
    bounce: [0.125, 0, 0],
  });
  const frame = packHouseFrame(matrix, [0, 1, 6], light, 3);
  expect(frame.byteLength).toBe(144);
  expect([...frame.slice(0, 16)]).toEqual(matrix);
  expect([...frame.slice(16, 20)]).toEqual([0, 1, 6, 3]);
  const key = sandToWorld([...frame.slice(20, 23)]);
  light.toLight.forEach((x, i) => expect(key[i]).toBeCloseTo(x));
  expect([...frame.slice(24)]).toEqual([1, 0.5, 0.25, 0, 0.25, 0.25, 0.25, 0, 0.125, 0, 0, 0]);
});
