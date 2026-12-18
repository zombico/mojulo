import { it, expect } from 'vitest';
import { automaticHouse, finishBakedFaces } from './house-defaults.js';
import { composeDepiction, houseFrame } from './house-frame.js';
import { decodeHouseSand } from './house-sand.js';
import { readOcclusion, readLiveShadows } from './live-light.js';
import { worldToSand } from '../polygonizer/house-light.js';
const face = {
  corners: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ],
  fill: '#6a654f',
};
const p = { faces: [face] },
  live = { live: true };
it.each(['interior', 'store', 'vehicle-instance', 'layered'])(
  'lights %s only on the ordinary live read',
  (kind) => {
    const m = { kind };
    const a = automaticHouse(m, live, p);
    expect(readLiveShadows(a.shadows).hour).toBe(true);
    expect(a.shadows.toLight).toEqual(a.light.toLight);
    expect(a.faces[0].corners).toBe(face.corners);
    expect(a.faces[0].fill).not.toBe(face.fill);
    expect(readOcclusion(a.occlusion)).toBeTruthy();
    expect(automaticHouse(m, {}, p)).toBeNull();
    expect(automaticHouse(m, live, a)).toBeNull();
  },
);
it('keeps authoritative and budgeted pathways untouched, including explicit false', () => {
  const m = { kind: 'store' };
  for (const v of [
    { light: {} },
    { occlusion: false },
    { shadows: false },
    { scene: { shadows: { hour: false } } },
    { house: { light: {} } },
    { ao: false },
    { hour: 11 },
    { hero: { geocube: 'island-noon' } },
    { kind: 'controllable' },
  ])
    expect(automaticHouse({ ...m, ...v }, live, p)).toBeNull();
  for (const v of [
    { houseLighting: false },
    { houseLighting: true },
    { era: 'gen-7' },
    { unshaded: true },
    { handoff: true },
    { paint: true },
    { light: {} },
  ])
    expect(automaticHouse(m, { ...live, ...v }, p)).toBeNull();
  for (const v of [{ form: {} }, { lightTier: {} }, { occlusion: {} }, { shadows: {} }, { light: { flat: true } }])
    expect(automaticHouse(m, live, { ...p, ...v })).toBeNull();
});
it('respects an existing AO bake and lets the ceiling receive the room fill', () => {
  const a = automaticHouse({ kind: 'interior' }, live, { ...p, ao: {} });
  expect(a.occlusion).toBeUndefined();
  expect(a.shadows.noCastGroups).toContain('shell:ceiling');
});
it('inherits a daytime GeoTown sky without inventing a night key', () => {
  const m = { kind: 'geocube', show: 'geotown', cube: 'valley-morning' };
  const solve = (dir) => automaticHouse(m, live, { ...p, sky: { sun: { dir } } });
  expect(solve([0, 3, 4]).light.toLight).toEqual([0, 0.6, 0.8]);
  expect(solve([0, 1, -1])).toBeNull();
});
it('leaves light carriers, glow, blending and raw colour data alone', () => {
  const faces = [
    { cornerLight: [1, 1, 1] },
    { glow: true },
    { blend: true },
    { emissive: 1 },
    { water: true },
    { sunShare: [1, 1, 1] },
    { alpha: 0.5 },
  ].map((v) => ({ ...face, ...v }));
  expect(finishBakedFaces(faces, { toLight: [0, 0, 1] })).toEqual(faces);
  expect(face.fill).toBe('#6a654f');
});
it('preserves a historic caption and register separately from per-role depiction', () => {
  const desc = { period: { name: 'example' }, depiction: { era: 'sixth-gen', look: { style: 'thebes' } } };
  const r = composeDepiction(desc, { register: { name: 'cel' } }, { cast: 'cels' });
  expect(r).toMatchObject({
    ...desc.depiction,
    register: { name: 'cel' },
    roles: { cast: 'cels', room: [0, 0, 0, 0] },
  });
});
it('a studio frame needs no lights or world', () => {
  const f = houseFrame();
  expect(worldToSand(f.toLight)[1]).toBeGreaterThan(0);
  expect(f.house.bounce.every((v) => v > 0)).toBe(true);
});
it('shares a Sand sample decoder and keeps the rig mount opt-in', () => {
  const b = new ArrayBuffer(16),
    d = new DataView(b);
  d.setInt16(0, 16000, true);
  d.setUint8(15, 5);
  expect(decodeHouseSand(b)[0]).toBe(0.5);
  expect(decodeHouseSand(b)[3]).toBe(0);
  expect(decodeHouseSand(b, { mounted: true })[3]).toBe(5);
  expect(() => decodeHouseSand(new ArrayBuffer(5))).toThrow();
});
it.each(['tiered', 'realistic', 'classic'])('distinguishes the minted %s body from scene form lighting', (form) => {
  const hero = { cast: 'female', look: 'heroine', form };
  const m = { kind: 'layered', hero };
  expect(automaticHouse(m, live, p)?.houseLighting).toBe(true);
  expect(automaticHouse({ ...m, form: {} }, live, p)).toBeNull();
  expect(automaticHouse({ ...m, hero: { ...hero, light: {} } }, live, p)).toBeNull();
  expect(automaticHouse({ ...m, hero: { ...hero, geocube: 'island-noon' } }, live, p)).toBeNull();
});
