// Same geometry in each pair. Compare the classic full-body pursuit camera
// with the action search at the same instant on the same side.
import sharp from 'sharp';
import { poses, joints, dummyFaces } from '../lib/graph/shoot/action-pose.js';
import { boardFrame } from '../lib/graph/shoot/scout-board.js';
import { scoutShots } from '../lib/graph/shoot/scout.js';
import { normalizeShoot } from '../lib/graph/shoot/plan.js';
import { cameraAt, compileCamera } from '../lib/graph/shoot/sample.js';

const subject = { id: 'walker:0', kind: 'walker', box: { hgt: 1.75 }, at: () => ({ pos: [0, 0, 0], heading: 0 }) };
const ctx = { subjects: new Map([[subject.id, subject]]), aspect: 16 / 9 };
const options = { on: subject.id, preset: 'pursuit', side: 'right' };
const baseline = scoutShots(options, ctx);
const base = normalizeShoot(baseline.plan, ctx).plan.cameras[1];
const set = [];
function tile(x, y, w, d, z, fill) {
  set.push({
    corners: [
      [x, y, z],
      [x + w, y, z],
      [x + w, y + d, z],
      [x, y + d, z],
    ],
    fill,
  });
}
tile(-30, -30, 60, 60, -0.01, '#658295');
for (let i = -12; i <= 12; i++) {
  tile(i, -12, 0.009, 24, 0, '#94afba');
  tile(-12, i, 24, 0.009, 0, '#94afba');
}
const W = 1240,
  H = 2330,
  layers = [],
  words = [];
const label = (x, y, size, str, color = '#eef2f5') =>
  words.push(
    '<text font-family="DejaVu Sans" font-weight="bold" fill="' +
      color +
      '" x="' +
      x +
      '" y="' +
      y +
      '" font-size="' +
      size +
      '">' +
      str +
      '</text>',
  );
label(24, 43, 24, 'MOJULO    /    ACTION STUDIES');
label(595, 43, 16, 'LEFT   /   FULL BODY', '#9db4be');
label(925, 43, 16, 'RIGHT   /   POSE AWARE', '#ffae47');
for (const [i, pose] of poses.entries()) {
  const style = ['kinetic', 'athletic', 'heroic', 'acrobatic', 'impact', 'intimate'][i];
  const points = joints(pose),
    model = dummyFaces(points, subject.at(), 1.75);
  const shadow = model.map(({ corners }) => ({
    corners: corners.map(([x, y, z]) => [x - z * 0.48, y + z * 0.23, 0.004]),
    fill: '#435e73',
  }));
  const faces = [...set, ...shadow, ...model.map((f) => ({ ...f, group: 'actor' }))];
  const result = scoutShots({ ...options, preset: 'classic', action: { poses: [pose, pose, pose], style } }, ctx);
  const read = result.comparisons[0].poses[0];
  const next = normalizeShoot(result.plan, ctx).plan.cameras[0];
  const left = 20,
    top = 86 + i * 375;
  label(left, top + 15, 18, pose.toUpperCase());
  label(left + 608, top + 15, 15, style.toUpperCase() + '   /   ' + read.az + '°', '#ffae47');
  for (const [j, cam] of [base, next].entries()) {
    const f = boardFrame(
      cameraAt(compileCamera(cam, ctx), 3),
      3,
      { subject, faces, group: 'actor', aspect: ctx.aspect },
      1184,
    );
    layers.push({
      input: await sharp(f.rgb, { raw: { width: f.width, height: f.height, channels: 3 } })
        .resize(592, 333)
        .png()
        .toBuffer(),
      left: left + j * 608,
      top: top + 32,
    });
  }
}
layers.push({
  input: Buffer.from('<svg width="' + W + '" height="' + H + '">' + words.join('') + '</svg>'),
  top: 0,
  left: 0,
});
await sharp({ create: { width: W, height: H, channels: 3, background: '#15212c' } })
  .composite(layers)
  .png()
  .toFile(process.argv[2] || 'action-studies.png');
