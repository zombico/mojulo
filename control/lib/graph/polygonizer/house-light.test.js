import { it, expect } from 'vitest';
import { houseLight, shadeHex, shadeHexMat, FLAT_LIGHT, DEFAULT_LIGHT } from './vexar.js';
import { linear, display, worldToSand, sandToWorld, surfaceResponse } from './house-light.js';
import { pageLight, shadowToLight, lightAgrees, SHADOW_SUN } from '../scene/page-light.js';
import { MATERIALS } from './materials.js';
import { geocubeCastLight } from '../era/cast-light.js';
import { readGeocube } from '../era/geocube.js';
it('uses one direction in house mode and preserves explicit and legacy shadows', () => {
  const p = pageLight({ houseLighting: true });
  expect(lightAgrees([p.toLight, shadowToLight(p), houseLight().toLight])).toBe(true);
  expect(shadowToLight(pageLight())).toEqual(SHADOW_SUN);
  expect(shadowToLight(p, { toLight: [0, 0, 1] })).toEqual([0, 0, 1]);
});
it('carries moon colour through the matte shelf on either side', () => {
  const night = geocubeCastLight(readGeocube('gothic-night'));
  const light = houseLight(night);
  for (const n of [light.toLight, light.dir]) {
    const c = shadeHexMat('#cccccc', n, MATERIALS.matte, { light });
    expect(parseInt(c.slice(5), 16)).toBeGreaterThan(parseInt(c.slice(1, 3), 16));
    expect(shadeHexMat('#cccccc', n, {}, { light })).toBe(shadeHex('#cccccc', n, light));
  }
  expect(shadeHexMat('#cccccc', night.toLight, MATERIALS.matte, { light: night })).toBe('#d4d4d4');
});
it('separates key visibility and indirect occlusion', () => {
  const l = houseLight();
  expect(surfaceResponse(l.toLight, l, {}, 0).direct).toEqual([0, 0, 0]);
  expect(surfaceResponse(l.toLight, l, {}, 0).indirect[0]).toBeGreaterThan(0);
  expect(surfaceResponse(l.toLight, l, {}, 1, 0).indirect).toEqual([0, 0, 0]);
});
it('maps axes and preserves flat exports', () => {
  expect(sandToWorld(worldToSand(DEFAULT_LIGHT.dir))).toEqual(DEFAULT_LIGHT.dir);
  expect(worldToSand([0, 0, 1])[1]).toBe(1);
  expect(shadeHexMat('#eeeeee', [0, 0, 1], MATERIALS.matte, { light: houseLight(FLAT_LIGHT) })).toBe('#eeeeee');
  for (const x of [0, 0.01, 0.5, 1]) expect(display(linear(x))).toBeCloseTo(x, 8);
  expect(() => houseLight(undefined, { toLight: [0, 0, 0] })).toThrow();
});
it('keeps painted tone independent from cast shadows and source correction', async () => {
  const { shadeSurface, sandPigment } = await import('./house-light.js');
  const light = houseLight(),
    albedo = sandPigment([0.5, 0.5, 0.5], 0.15, 0);
  expect(albedo[0]).toBeCloseTo(linear(0.5));
  const surface = { albedo, normal: light.toLight, visibility: 0 };
  expect(shadeSurface({ ...surface, authoredShade: 0.5 }, light).rgb[0]).toBeCloseTo(
    shadeSurface(surface, light).rgb[0] / 2,
  );
});
