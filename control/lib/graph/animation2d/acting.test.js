import { it, expect } from 'vitest';
import { gazeAt } from './acting.js';
import { inkRegions, paintInk } from './ink.js';
import { direct2D, directions } from './direction.js';
import { frameLayers } from './composite.js';
import { plan2D } from './studio.js';
import recipe from './crossing.json' with { type: 'json' };
it('resolves three independent directions without changing the ink', () => {
  for (const { id: drawing } of directions)
    for (const { id: paint } of directions)
      for (const { id: timing } of directions) {
        const v = direct2D({ drawing, paint, timing });
        expect(v.ink).toBe(direct2D({ drawing }).ink);
        expect(v.cue).toEqual(direct2D({ drawing: timing }).cue);
        expect(v.colors).toEqual(direct2D({ drawing: paint }).colors);
      }
  expect(() => direct2D({ paint: 'unknown' })).toThrow();
});
it('holds gaze through a blink across the camera cut without a new drawing', () => {
  const r = structuredClone(recipe),
    e = r.order.events[0];
  e.acting = {
    courier: [
      { frame: 0, target: [3, 7] },
      { frame: 49, blink: 1 },
      { frame: 52, blink: 0, mouth: 0.4, brow: -0.2 },
    ],
  };
  const p = plan2D(r);
  expect(p.assets).toEqual(plan2D(recipe).assets);
  expect(frameLayers(p, e.id, 51).cast[0].acting).toMatchObject({ target: [3, 7], blink: 1 });
  expect(frameLayers(p, e.id, 52).cast[0].acting).toEqual({ target: [3, 7], blink: 0, mouth: 0.4, brow: -0.2 });
  e.acting.courier[1].mouth = 2;
  expect(() => plan2D(r)).toThrow();
});
it('constrains iris travel and omits closed eyes', () => {
  expect(gazeAt([], [3, 7])).toEqual([]);
  const [eye] = gazeAt([['M0 0Z', 0, 0, 8, 8, 3, 4, 0]], [1e6, -1e6]);
  expect(eye.center[0]).toBeLessThan(3);
  expect(eye.center[1]).toBeGreaterThan(-4);
});
it('keeps edge paper clear, ink black and matte invariant under recolouring', () => {
  const page = {
    width: 5,
    height: 5,
    data: Uint8ClampedArray.from([...'1111110001101011000111111'].flatMap((n) => [255 * n, 255 * n, 255 * n, 255])),
  };
  const m = inkRegions(page);
  const render = (color) => paintInk(page, m, { 2: 0 }, [[color, color]]);
  const a = render([11, 22, 33]),
    b = render([99, 88, 77]);
  expect(a.data.slice(48, 52)).toEqual(new Uint8ClampedArray([11, 22, 33, 255]));
  expect(a.data.filter((_, i) => i % 4 === 3)).toEqual(b.data.filter((_, i) => i % 4 === 3));
  expect(a.data[3]).toBe(0);
  expect(a.data[24]).toBe(0);
  expect(() => paintInk(page, m, {}, [])).toThrow();
});
