import { it, expect } from 'vitest';
import { plan2D } from './studio.js';
import { book2D } from './book.js';
import { frameLayers, composite } from './composite.js';
import { rigPass, rigLayers } from './rig-pass.js';
import crossing from './crossing.json' with { type: 'json' };
function example() {
  const w = structuredClone(crossing);
  w.bible.cast.mira = { identity: 'Mira', revision: 'v1', rig: { ref: 'hero_mira' } };
  const e = w.order.events[0];
  e.rigs = [{ who: 'mira', clip: 'listen', step: 2, start: 2, end: 99 }];
  e.shots[1].rigRegister = 'world';
  return w;
}
it('keeps approved artwork identical when a rig changes pass in the middle of a hold', () => {
  const w = example(),
    p = plan2D(w),
    base = plan2D(crossing);
  expect(p.assets).toEqual(base.assets);
  const at = (f) => frameLayers(p, 'cross', f);
  expect(at(1).rigs).toEqual([]);
  expect(at(50).rigs[0]).toMatchObject({ register: 'cel', sample: 48 });
  expect(at(51).rigs[0]).toMatchObject({ register: 'world', sample: 48 });
  expect(at(51).cast).toEqual(frameLayers(base, 'cross', 51).cast);
  expect(at(99).rigs).toEqual([]);
  expect(book2D(w)).toContain('hero_mira');
});
it('supports rig-only shots and a pinned register', () => {
  const w = example(),
    e = w.order.events[0];
  w.order.rigRegister = 'world';
  e.rigs[0].register = 'cel';
  delete e.tracks;
  delete e.acting;
  delete e.shots;
  delete e.camera;
  delete e.place;
  const p = plan2D(w);
  expect(p.events[0].waiting).toEqual([]);
  expect(frameLayers(p, 'cross', 5).rigs[0].register).toBe('cel');
});
it('rejects double bookings, unknown registers and missing sources', () => {
  const w = example(),
    e = w.order.events[0];
  e.rigs.push({ ...e.rigs[0] });
  expect(() => plan2D(w)).toThrow(/Overlapping/);
  e.rigs.pop();
  e.rigs[0].register = 'bad';
  expect(() => plan2D(w)).toThrow(/cel or world/);
  delete w.bible.cast.mira.rig;
  expect(() => plan2D(w)).toThrow(/Missing rig/);
});
const mesh = {
  vertices: [
    [-0.5, 0, 0.2],
    [0.5, 0, 0.2],
    [0, 0, 0.9],
  ],
  faces: [[0, 1, 2]],
  groups: ['Skin'],
  parts: {},
  provenance: [{ part: 'face' }],
};
const projection = { width: 32, height: 32, scale: 26 };
const palette = { Skin: '#ffcc99' };
it('keeps the same silhouette and transparent margins in both passes', () => {
  const draw = (register) => rigPass(mesh, palette, { ...projection, register }).data;
  const a = draw('cel'),
    b = draw('world'),
    alpha = (_, i) => i % 4 === 3;
  expect(a.filter(alpha)).toEqual(b.filter(alpha));
  expect(a).not.toEqual(b);
  expect(a[3]).toBe(0);
  expect(a[(16 * 32 + 16) * 4 + 3]).toBe(255);
});
it('composites the rig between two painted layers', () => {
  const order = [],
    ctx = {
      save() {},
      restore() {},
      drawImage() {
        order.push('rig');
      },
    };
  const layers = rigLayers(
    { rigs: [{ depth: 2, register: 'cel' }] },
    () => ({ player: () => mesh, projection, palette }),
    () => ({
      getContext: () => ({ createImageData: () => ({ data: new Uint8ClampedArray(4096) }), putImageData() {} }),
    }),
  );
  composite(
    ctx,
    [{ depth: 3, draw: () => order.push('veil') }, ...layers, { depth: 0, draw: () => order.push('sky') }],
    { frame: 0 },
  );
  expect(order).toEqual(['sky', 'rig', 'veil']);
});

it('uses the rig construction unless art direction overrides it and samples acting on the hold', () => {
  const w = example(),
    e = w.order.events[0];
  w.bible.cast.mira.rig.head = 'relational';
  e.acting = {
    ...e.acting,
    mira: [
      { frame: 0, mouth: 0.2 },
      { frame: 3, mouth: 1 },
    ],
  };
  const at = (f) => frameLayers(plan2D(w), 'cross', f).rigs[0];
  expect(at(3)).toMatchObject({ register: 'world', acting: { mouth: 0.2 } });
  expect(at(4).acting.mouth).toBe(1);
  w.order.rigRegister = 'cel';
  expect(at(4).register).toBe('cel');
  expect(at(51).register).toBe('world');
});
