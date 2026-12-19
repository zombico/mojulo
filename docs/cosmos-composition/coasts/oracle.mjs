// The examiner alone imports the pre-distillation implementation.
// Re-enter the stride sampler for each isolated contact. Do not advance the
// weather clock while doing so. Exercise walking separately in the viewer.
import { makeSoil } from '../../../control/scripts/webgpu-geocube/soil.mjs';
import assert from 'node:assert/strict';

const sand = { soft: 0.68, clay: 0.28 },
  clay = { soft: 0.68, clay: 1 };
const stone = { soft: 0, clay: 0 };
const step = (g, wet = false) => ({ ...g, water: wet, covered: false });
const rain = (dt) => [dt, 'rain'],
  dry = (dt) => [dt, 'clear'];
const cases = [
  ['dry sand', [step(sand)]],
  ['one second of rain', [rain(1), step(sand), step(stone), step(clay)]],
  [
    'retention and softness',
    [rain(2), ...[0, 0.25, 0.5, 1].flatMap((soft) => [0, 0.5, 1].map((clay) => step({ soft, clay })))],
  ],
  ['low strength cutoff', [rain(1), step({ soft: 0.17, clay: 1 }), step({ soft: 0.19, clay: 1 })]],
  ['water to stone', [step(sand, true), step(stone), step(stone), dry(1.25), step(stone), dry(9.1)]],
  [
    'transfer competes with pressure',
    [rain(1.5), step(stone, true), step(sand), step(clay), step({ soft: 1, clay: 1 }), step(stone)],
  ],
  ['drying and rewetting', [rain(3), step(clay), step(sand), dry(19), step(sand), dry(6), rain(2)]],
  ['marks in sustained rain', [rain(2), step(sand), rain(8), step(clay), rain(8.1)]],
  [
    'bounded history',
    [rain(2), ...Array.from({ length: 40 }, (_, i) => step({ soft: 0.35 + i * 0.01, clay: 0.5 }))],
  ],
  [
    'short ticks',
    [
      ...Array.from({ length: 25 }, (_, i) => [
        i % 4 ? rain(0.05) : dry(0.1),
        step(i % 2 ? sand : clay),
      ]).flat(),
    ],
  ],
];
function measure([name, actions]) {
  const s = makeSoil();
  const expected = actions.map((action) => {
    if (Array.isArray(action)) {
      s.weather(action[1]);
      s.tick(action[0]);
    } else {
      const sample = () => action;
      s.walk(null, 0, sample);
      s.walk([0, 0, 0], 0.2, sample);
      s.walk([0.6, 0, 0], 0.2, sample);
    }
    return [s.wet, s.marks.map((m) => [m.strength, Boolean(m.transfer), m.left])];
  });
  return { name, actions, expected };
}
const reference = cases.map(measure);
assert.deepEqual(reference, cases.map(measure));
assert.equal(reference[8].expected.at(-1)[1].length, 32);
console.log(JSON.stringify(reference));
