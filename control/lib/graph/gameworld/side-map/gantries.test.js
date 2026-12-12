import { it, expect } from 'vitest';
import { readGantry, layGantry } from './gantries.js';

const span = { start: 2, end: 5, rise: 2 };
const lay = (p) => layGantry([p], 1, 10, -6, [10, 20, -8, 1],
  [{ zone: 1, role: 'floor', s0: 10, s1: 16, z1: -6 }], 1.67, { run: { height: 2.4, long: 4 } });

it('validates ordered local spans and projects them into the zone', () => {
  expect(lay(readGantry([span], 'test')[0])).toEqual([{ s0: 12, s1: 15, top: -4 }]);
  for (const bad of [[], [span, span], [{ ...span, fragile: 1 }], [{ ...span, rise: NaN }]]) {
    expect(() => readGantry(bad, 'test')).toThrow(/ordered/);
  }
});

it('guards takeoff, clearance, reach, camera bounds and the floor below a breakaway', () => {
  for (const [change, reason] of [[{ start: 0 }, /takeoff/], [{ rise: 1 }, /headroom/],
    [{ rise: 3 }, /reach/], [{ end: 11 }, /frame/], [{ end: 7, fragile: true }, /safety/]]) {
    expect(() => lay({ ...span, ...change })).toThrow(reason);
  }
});
