// Optional motion study: node scripts/fight-motion.mjs | ffmpeg -f rawvideo
// -pix_fmt rgb24 -s 1280x360 -r 20 -i - -pix_fmt yuv420p study.mp4
import { once } from 'node:events';
import { scoutShots } from '../lib/graph/shoot/scout.js';
import { pairAt } from '../lib/graph/shoot/fight.js';
import { chains, dummyFaces } from '../lib/graph/shoot/action-pose.js';
import { boardFrame } from '../lib/graph/shoot/scout-board.js';
import { normalizeShoot } from '../lib/graph/shoot/plan.js';
import { compileCamera, cameraAt } from '../lib/graph/shoot/sample.js';

const subjects = new Map(
  ['A', 'B'].map((id, i) => [
    id,
    { id, kind: 'figure', box: { hgt: 1.75 }, at: () => ({ pos: [i ? 0.64 : -0.64, 0, 0], heading: i ? Math.PI : 0 }) },
  ]),
);
const ctx = { subjects, faces: [], aspect: 16 / 9 };
const opts = { preset: 'fight', on: 'A', against: 'B' };
const takes = [91, 93].map((seed) => {
  const { plan } = normalizeShoot(scoutShots({ ...opts, seed }, ctx).plan, ctx);
  return plan.shots.map((shot, i) => ({ end: shot.span[1], track: compileCamera(plan.cameras[i], ctx) }));
});
const cast = [0, 1, 2].map((i) => pairAt(opts, ctx, i, 0).actors);
// Rotate segment directions between staging marks and preserve lengths.
// The two performers change pose at offset times. Feet remain planted.
function tween(a, b, u) {
  const mix = (p, q) => p.map((x, i) => x * (1 - u) + q[i] * u);
  const out = { ...a };
  const sub = (p, q) => p.map((x, i) => x - q[i]);
  for (const chain of [chains[0], ...chains.filter((c) => c[0].endsWith('Arm')).map((c) => ['chest', ...c])]) {
    for (let i = 1; i < chain.length; i++) {
      const p = chain[i - 1],
        q = chain[i],
        v = sub(a[q], a[p]),
        w = sub(b[q], b[p]);
      const d = mix(v, w),
        scale = Math.hypot(...v) / Math.hypot(...d);
      out[q] = out[p].map((x, i) => x + d[i] * scale);
    }
  }
  return out;
}
const smooth = (u) => {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
};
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
tile(-40, -40, 80, 80, -0.01, '#617883');
for (let i = -12; i <= 12; i++) {
  tile(i, -12, 0.012, 24, 0, '#8da4ac');
  tile(-12, i, 24, 0.012, 0, '#8da4ac');
}
for (let f = 0; f < 120; f++) {
  const t = f / 20;
  const model = cast[0].flatMap(({ state, height, fill }, i) => {
    const [a, b, c] = cast.map((actors) => actors[i].points);
    const s = tween(a, b, smooth((t - 1.8 - i * 0.13) / 0.57));
    const back = tween(s, a, smooth((t - 2.66) / 0.68));
    const r = tween(back, c, smooth((t - 3.58 - (i ? 0 : 0.33)) / 0.59));
    const points = tween(r, a, smooth((t - 4.74 - i * 0.1) / 0.95));
    return dummyFaces(points, state, height, fill);
  });
  const shadow = model.map(({ corners }) => ({
    corners: corners.map(([x, y, z]) => [x - z * 0.42, y + z * 0.31, 0.004]),
    fill: '#465964',
  }));
  const faces = [...set, ...shadow];
  const frame = Buffer.alloc(1280 * 360 * 3);
  takes.forEach((take, i) => {
    const camera = cameraAt(take.find((s) => s.end > t).track, t);
    const { rgb } = boardFrame(camera, t, { faces, cast: model, aspect: ctx.aspect, subject: subjects.get('A') }, 640);
    for (let y = 0; y < 360; y++) rgb.copy(frame, (y * 1280 + i * 640) * 3, y * 1920, (y + 1) * 1920);
  });
  if (!process.stdout.write(frame)) await once(process.stdout, 'drain');
}
