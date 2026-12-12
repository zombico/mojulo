import { expect, it } from 'vitest';
import { relationalHead } from '../polygonizer/head-relational.js';
import { headMarks } from './dermal-head.js';
import { dermalRegions, headHairline, readDermis } from './dermal-map.js';

it('softens the nape while keeping the temple, ear clearance and full hair above the fade', () => {
  const D = readDermis({ from: 'male', seed: 4, bald: 0 });
  const marks = headMarks(relationalHead({ sex: 'male', relations: { earTop: 1, cropFlow: 1 } }));
  expect(marks.cropFlow).toBe(true);
  function weight(around, mm, cropFlow) {
    const a = { part: 'head', around, along: 0.5, marks: { ...marks, cropFlow } };
    const { hl, wander } = headHairline(a, D);
    a.along = (hl + wander + mm) / (marks.length * 1000);
    return dermalRegions(a, D).scalp ?? 0;
  }
  for (const side of [0.48, 0.52]) {
    expect(weight(side, 4, true)).toBeLessThan(weight(side, 4, false));
    expect(weight(side, 19, true)).toBeCloseTo(1);
    expect(weight(side, -9, true)).toBe(0);
  }
  for (const side of [0.1, 0.9, Math.abs(marks.points.porionR.X) / (2 * Math.PI * marks.r0)]) {
    expect(weight(side, 0, true)).toBeCloseTo(weight(side, 0, false));
  }
});
