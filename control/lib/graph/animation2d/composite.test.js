import { it, expect } from 'vitest';
import { composite, overhead, formStage, shadePass, frameLayers } from './composite.js';
import { plan2D } from './studio.js';
import westwind from './westwind.json' with { type: 'json' };

it('projects and unprojects a rolled shot on multiple depth planes', () => {
  const cam = overhead({ width: 1280, height: 540, span: 12, altitude: 10, roll: 0.45, center: [3, 4] });
  for (const z of [0, 1.7, 5]) {
    const xy = cam.project([2, 6, z]),
      p = cam.plane(...xy, z);
    expect(p[0]).toBeCloseTo(2);
    expect(p[1]).toBeCloseTo(6);
  }
  expect(cam.scale(5)).toBeCloseTo(2 * cam.scale(0));
  expect(() => cam.project([1, 1, 10])).toThrow();
});
it('keeps alpha and tests the same sun at the ground and above a canopy', () => {
  const stage = formStage(
    [
      {
        corners: [
          [0, 0, 1],
          [1, 0, 1],
          [1, 1, 1],
          [0, 1, 1],
        ],
      },
    ],
    { dir: [0, 0, 1], ambient: [0.2, 0.25, 0.3], sun: [1, 1, 1] },
  );
  const data = new Uint8ClampedArray([128, 128, 128, 200, 128, 128, 128, 200, 12, 23, 34, 0]);
  shadePass(stage)({ width: 3, height: 1, data }, (x, y) => [0.5, y, x < 1 ? 0 : 2]);
  expect(data[0]).toBeLessThan(data[4]);
  expect(data[0]).toBeLessThan(data[2]);
  expect(data[3]).toEqual(200);
  expect([...data.slice(7)]).toEqual([200, 12, 23, 34, 0]);
  expect(stage.ground([1, 2, 3])).toEqual([1, 2, 0]);
});
it('draws in stable depth order and restores state on exceptions', () => {
  const stack = [],
    log = [],
    ctx = {
      globalAlpha: 1,
      save() {
        stack.push(this.globalAlpha);
      },
      restore() {
        this.globalAlpha = stack.pop();
      },
    };
  const draw = (c) => log.push(c.globalAlpha);
  composite(
    ctx,
    [
      { depth: 1, draw, opacity: 0.5 },
      { depth: 0, draw },
      { depth: 1, draw, opacity: 0.3 },
      { depth: 2, draw, end: 3 },
    ],
    { frame: 3 },
  );
  expect(log).toEqual([1, 0.5, 0.3]);
  expect(() =>
    composite(
      ctx,
      [
        {
          depth: 1,
          opacity: 0.1,
          draw() {
            throw Error('bad cel');
          },
        },
      ],
      { frame: 4 },
    ),
  ).toThrow();
  expect(ctx.globalAlpha).toBe(1);
});
it('resolves the plate and independent drawings on the requested take', () => {
  const plan = plan2D(westwind),
    a = frameLayers(plan, 'relief', 134);
  expect(a.plates[0].ref).toBe('valley.png');
  expect(a.cast[0].drawings.map((d) => d.ref)).toEqual(['portrait-02.png', 'shut.png', 'open.png']);
  expect(frameLayers(plan, 'hesitation', 134).cast[0].drawings).toHaveLength(1);
  // an event without shots ends where its order says, as one with shots does
  const last = westwind.order.events[0].frames - 1;
  expect(frameLayers(plan, 'relief', last).plates).toHaveLength(1);
  expect(() => frameLayers(plan, 'relief', last + 1)).toThrow(/outside coverage/);
});
