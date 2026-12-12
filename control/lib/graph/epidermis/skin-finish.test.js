import { expect, it } from 'vitest';
import { relationalHead } from '../polygonizer/head-relational.js';
import { headMarks } from './dermal-head.js';
import { dermisAt, readDermis } from './dermal-map.js';
import { skinRoughness } from './dermal-relief.js';

const marks = headMarks(relationalHead({ sex: 'female' }));
function sample(key, finish, opts = {}) {
  const { X, Y } = marks.points[key];
  const a = { key: 'head', part: 'head', marks: { ...marks, skinFinish: finish },
    around: X / (2 * Math.PI * marks.r0), along: Y / (marks.length * 1000), length: marks.length, girth: 0.55 };
  return dermisAt(a, readDermis({ from: 'female', ...opts }), { detail: false });
}

it('warms the cheek across swatches, respects the flush dial and preserves determinism', () => {
  for (const tone of [1, 5, 10]) {
    const at = (on, flush = 1) => sample('malarR', on, { tone, flush });
    const warmth = ({ albedo: [r, g] }) => r / g;
    expect(warmth(at(true))).toBeGreaterThan(warmth(at(false)));
    expect(warmth(at(true))).toBeGreaterThan(warmth(at(true, 0)));
    expect(at(true)).toEqual(at(true));
  }
});

it('keeps the cheek more matte than the nose and responds to oil', () => {
  expect(sample('malarR', true).roughness).toBeGreaterThan(sample('prn', true).roughness);
  expect(sample('prn', true, { oil: 0 }).roughness).toBeGreaterThan(sample('prn', true, { oil: 1 }).roughness);
});

it('only writes head roughness into the green channel, leaving cloth, body and padding intact', () => {
  const map = skinRoughness(new Uint8Array([110, 120, 130, 140]), { W: 3, TH: 4, HW: 2, HH: 2, BH: 1 });
  const rgb = new Uint8Array(36).fill(17);
  map.write(rgb, 3, 4);
  expect([...rgb].filter(x => x !== 17)).toEqual([110, 120, 130, 140]);
  expect(rgb[10]).toBe(110);
  expect(rgb[22]).toBe(140);
  expect(map.texture().url).toMatch(/^data:image\/png;base64,/);
});
