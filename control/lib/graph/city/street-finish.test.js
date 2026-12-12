import { expect, it } from 'vitest';
import { FLAT_LIGHT } from '../polygonizer/vexar.js';
import { polishStreetKit, roundKitFaces, roundStreetKit } from './round-kit.js';
import { closeShops, readStreetDetail, shopFaces } from './street-detail.js';
import { streetSignFaces } from './street-signs.js';

it('turns a tapered shaft inside its hardware bounds, but leaves the ink plane intact', () => {
  const faces = streetSignFaces([{ x: 0, y: 0, z: 0, xRoad: 'IVY ST', yRoad: 'QUAY AVE' }]);
  const shaft = faces.filter(f => f.corners.some(p => p[2] === 0.085) && f.corners.some(p => p[2] === 2.148));
  expect(shaft).toHaveLength(16);
  for (const f of shaft) {
    expect(f.smoothSpec).toBe(true);
    expect(f.cornerNormals[1]).toEqual(shaft[(shaft.indexOf(f) + 1) % 16].cornerNormals[0]);
    expect(f.cornerFills).toHaveLength(4);
    expect(Math.hypot(...f.corners[0].slice(0, 2))).toBeCloseTo(0.043, 6);
    expect(Math.hypot(...f.corners[2].slice(0, 2))).toBeCloseTo(0.034, 6);
  }
  const ink = faces.filter(f => f.fill === '#f2ecda');
  expect(ink.length).toBeGreaterThan(100);
  expect(ink.every(f => f.corners.every(p => Math.abs(p[0]) === 0.026 || Math.abs(p[1]) === 0.026))).toBe(true);
});

it('polishes only selected fixture parts within a bounded focus without moving planner boxes', () => {
  const stock = { kind: 'street-lamp', x: 0, y: 0, w: 0.10, d: 0.10, z0: 0, z1: 2, tint: '#555b62' };
  const head = { ...stock, z0: 1.9, tint: '#f0d982' }, lens = { ...head, kind: 'street-signal', tint: '#46c06a' };
  const housing = { ...head, kind: 'street-signal', tint: '#26282b' };
  const base = roundStreetKit([stock, head, lens, housing, { ...stock, x: 60 }, { ...stock, kind: 'building' }], { profile: 'metro' });
  const off = { at: [0, 0], radius: 12 };
  expect(polishStreetKit(base, off, 'metro')).toBe(base);
  const [p, h, l, c, far, tower] = polishStreetKit(base, { ...off, polish: true }, 'metro');
  expect([h,l,far,tower]).toEqual([base[1],base[2],base[4],base[5]]);
  expect(base[0].streetPolish).toBeUndefined();
  expect(p).toMatchObject({ ...base[0], streetPolish: true });
  expect(c).toMatchObject({ ...housing, shape: 'kit-bevel' });
  expect(roundKitFaces(p, FLAT_LIGHT).filter(f => f.smoothSpec).length).toBeGreaterThan(24);
  const bevel = roundKitFaces(c, FLAT_LIGHT);
  expect(bevel.filter(f => f.cornerNormals.every(n => n.every((v, i) => v === f.cornerNormals[0][i])))).toHaveLength(6);
  expect(bevel.every(f => f.corners.every(([x,y,z]) => x >= -1e-9 && x <= c.w + 1e-9 && y >= -1e-9 && y <= c.d + 1e-9 && z >= c.z0 - 1e-9 && z <= c.z1 + 1e-9))).toBe(true);
  expect(polishStreetKit(Array.from({ length: 40 }, () => ({ ...stock })), { ...off, polish: true }).filter(b => b.streetPolish)).toHaveLength(32);
});

it('keeps bevels on close hardware, leaving the shop glass, thresholds and signage alone', () => {
  const mass = { kind: 'building', x: 0, y: 0, w: 3, d: 2, z0: 0, z1: 4, front: '-y', roadFaces: ['-y'] };
  const opts = { at: [1.5, 0], radius: 4 };
  expect(() => readStreetDetail({ ...opts, polish: 'yes' })).toThrow(/polish/);
  const entry = closeShops([mass], readStreetDetail({ ...opts, polish: true })).get(mass);
  const basic = shopFaces(mass, { ...entry, polish: false }, FLAT_LIGHT), smooth = shopFaces(mass, entry, FLAT_LIGHT);
  expect(smooth.filter(f => f.smoothSpec).length).toBeGreaterThan(70);
  expect(smooth.length).toBeLessThan(basic.length + 320);
  expect(smooth.filter(f => ['#ffe9b6', '#986e49', '#345260'].includes(f.fill))).toEqual(basic.filter(f => ['#ffe9b6', '#986e49', '#345260'].includes(f.fill)));
});
