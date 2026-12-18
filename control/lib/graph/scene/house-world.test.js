import { expect, it } from 'vitest';
import { readGeocube } from '../era/geocube.js';
import { cubeLight } from '../era/cube-light.js';
import { houseWorld } from './house-world.js';
import { packWorld } from './house-world-wgsl.js';
it('keeps the inverse-solved material bases fixed across hours', () => {
  const noon = houseWorld('island-noon', { hour: 12 }),
    night = houseWorld('island-noon', { hour: 22 });
  expect(noon.bases).toEqual(night.bases);
  expect(noon.light.house.key).not.toEqual(night.light.house.key);
  expect(noon.air.horizon).not.toEqual(night.air.horizon);
  expect(noon.night).toBeLessThan(night.night);
});
it('inherits the cube solver, palette and register without modifying the source', () => {
  const cube = readGeocube({ from: 'gothic-night', register: 'cel' });
  const saved = structuredClone(cube);
  const world = houseWorld(cube);
  const solve = cubeLight(cube);
  expect(world.light.house.key).toEqual(solve.sun.linear);
  expect(world.light.house.ambient).toEqual(solve.ambient.linear);
  expect(world.bases).toEqual(solve.linearBases);
  expect(world.register.steps).toBe(3);
  expect(cube).toEqual(saved);
});
it('keeps the optional drawing independent of physical lighting', () => {
  const a = houseWorld('bright-meadow'),
    b = houseWorld('bright-meadow', { register: 'ink-wash' });
  expect(a.light).toEqual(b.light);
  expect(b.register.brush).toBe(true);
});
it('packs air and rim independently for all four worlds', () => {
  for (const id of ['island-noon', 'gothic-night', 'bright-meadow', 'jungle-haze']) {
    const world = houseWorld(id);
    const data = packWorld(world);
    expect(data.byteLength).toBe(80);
    expect(data.every(Number.isFinite)).toBe(true);
    expect(data[7]).toBeCloseTo(world.air.density);
    expect(packWorld(world, false)[7]).toBe(0);
    expect(packWorld(world, true, false)[15]).toBe(0);
    expect(data[15]).toBeGreaterThan(0);
  }
});
import { worldHouseLight } from './house-world.js';
import { resolveWorldScene } from '../worlds/world-scene.js';
it('inherits the same GeoCube through each World manifest route', () => {
  const id = 'island-noon';
  const at = houseWorld(id, { hour: 17 }).light;
  for (const manifest of [
    { kind: 'geocube', cube: id },
    { kind: 'city', paint: { geocube: id } },
    { kind: 'stage', geocube: id },
    { kind: 'map', level: { grid: true, geocube: id } },
    { kind: 'layered', hero: { geocube: id } },
  ]) {
    const light = worldHouseLight({ ...manifest, hour: 17 }, { houseLighting: true });
    expect(light.house).toEqual(at.house);
    light.toLight.forEach((v, i) => expect(v).toBeCloseTo(at.toLight[i], 10));
  }
  expect(() => houseWorld(id, { hour: 24 })).toThrow(/hour/);
});
it('uses the world solve in a workbench bake and honours an explicit light', async () => {
  const manifest = {
    kind: 'workbench',
    lathes: [
      {
        axisFrom: { x: 0, y: 0, z: 0 },
        axisTo: { x: 0, y: 0, z: 1 },
        profile: [
          { t: 0, radius: 0.4 },
          { t: 1, radius: 0.5 },
        ],
        tint: '#cccccc',
      },
    ],
  };
  const opts = { houseLighting: { geocube: 'island-noon', hour: 17 } };
  const { payload } = await resolveWorldScene({ manifest }, opts);
  expect(payload.light.house).toEqual(houseWorld('island-noon', { hour: 17 }).light.house);
  const light = houseWorld('gothic-night').light;
  expect(worldHouseLight(manifest, { ...opts, light }).house).toEqual(light.house);
});
