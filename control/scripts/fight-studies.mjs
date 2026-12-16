import sharp from 'sharp';
import { scoutShots, scoutPreview } from '../lib/graph/shoot/scout.js';
const subjects = new Map(
  ['A', 'B'].map((id, i) => [
    id,
    { id, kind: 'figure', box: { hgt: 1.75 }, at: () => ({ pos: [i ? 0.64 : -0.64, 0, 0], heading: i ? Math.PI : 0 }) },
  ]),
);
const faces = [];
function tile(x, y, w, d, z, fill) {
  faces.push({
    corners: [
      [x, y, z],
      [x + w, y, z],
      [x + w, y + d, z],
      [x, y + d, z],
    ],
    fill,
  });
}
tile(-30, -30, 60, 60, -0.01, '#617883');
for (let i = -12; i <= 12; i++) {
  tile(i, -12, 0.012, 24, 0, '#8da4ac');
  tile(-12, i, 24, 0.012, 0, '#8da4ac');
}
const ctx = { subjects, faces, aspect: 16 / 9 };
const layers = [];
for (const [i, seed] of [91, 92, 93].entries()) {
  const opts = { preset: 'fight', on: 'A', against: 'B', seed };
  const result = scoutShots(opts, ctx);
  console.log(
    seed,
    result.side,
    result.comparisons[0].readings.map((r) => [r.az, r.el, r.mm]),
  );
  const { png } = await scoutPreview(result, opts, ctx);
  layers.push({ input: png, left: 440 * i, top: 48 });
}
const svg =
  '<svg width="1320" height="48">' +
  [91, 92, 93]
    .map(
      (seed, i) =>
        '<text font-family="DejaVu Sans" font-size="22" font-weight="bold" x="' +
        (440 * i + 10) +
        '" y="33" fill="#ffb24b">SEED ' +
        seed +
        '</text>',
    )
    .join('') +
  '</svg>';
layers.push({ input: Buffer.from(svg), left: 0, top: 0 });
await sharp({ create: { width: 1320, height: 934, channels: 3, background: '#14161a' } })
  .composite(layers)
  .png()
  .toFile(process.argv[2] || 'fight-studies.png');
