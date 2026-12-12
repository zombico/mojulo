// node scripts/sakuga-study.mjs <output-directory> [seed] [style]
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { scoutShots } from '../lib/graph/shoot/scout.js';
import { pairAt } from '../lib/graph/shoot/fight.js';
import { chains, dummyFaces, placed } from '../lib/graph/shoot/action-pose.js';
import { boardFrame } from '../lib/graph/shoot/scout-board.js';
import { normalizeShoot } from '../lib/graph/shoot/plan.js';
import { sampleProgram } from '../lib/graph/shoot/sample.js';
import { skeletalSmear } from '../lib/graph/shoot/sakuga.js';
import { cinemaPNG } from '../lib/motion/cinema-pass.js';
const [out = 'study', seed = '42', style = 'anime'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const subjects = new Map(
  ['A', 'B'].map((id, i) => [
    id,
    { id, kind: 'figure', box: { hgt: 1.75 }, at: () => ({ pos: [i ? 0.64 : -0.64, 0, 0], heading: i ? Math.PI : 0 }) },
  ]),
);
const ctx = { subjects, faces: [], aspect: 16 / 9 };
const opts = { preset: 'fight', on: 'A', against: 'B' };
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
function poses(t) {
  return cast[0].map((_, i) => {
    const [a, b, c] = cast.map((actors) => actors[i].points);
    const reach = tween(a, b, smooth((t - 0.83 - i * 0.04) / (0.42 - i * 0.04)));
    const recover = tween(reach, a, smooth((t - 1.25) / 0.44));
    const respond = tween(recover, c, smooth((t - 1.75) / 0.5));
    return tween(respond, a, smooth((t - 2.33) / 0.64));
  });
}
function event(at, point) {
  const posesAt = (t) =>
    poses(t).map((pose, i) => Object.fromEntries(Object.entries(pose).map(([k, p]) => [k, placed(p, cast[0][i].state)])));
  const before = posesAt(at - 0.26),
    after = posesAt(at);
  const sweeps = before.flatMap((p, i) =>
    skeletalSmear(
      p,
      after[i],
      chains.filter((c) => c[0].endsWith('Arm')),
    ).map((f) => f.corners),
  );
  return { at, point, sweeps };
}
const cinema = {
  seed: +seed,
  style,
  sakuga: true,
  events: [event(1.25, [0.27, 0.15, 1.51]), event(2.25, [-0.18, 0.15, 1.5])],
};
const raw = scoutShots({ ...opts, seconds: 3, seed: +seed, cinema }, ctx).plan;
const { plan } = normalizeShoot({ ...raw, fps: 24 }, ctx);
const frames = sampleProgram(plan, ctx);
await writeFile(out + '/frames.json', JSON.stringify(frames));
for (const [index, f] of frames.entries()) {
  const t = f.world_t,
    points = poses(t);
  const model = cast[0].flatMap(({ state, height, fill }, i) => dummyFaces(points[i], state, height, fill));
  const shadow = model.map(({ corners }) => ({
    corners: corners.map(([x, y, z]) => [x - z * 0.42, y + z * 0.31, 0.004]),
    fill: '#465964',
  }));
  const w = f.worldFraming,
    cam = { pos: w.cameraPosition, look: w.lookAt, hfov: w.horizontalFov, roll: f.roll };
  const { rgb, width, height } = boardFrame(
    cam,
    t,
    { faces: [...set, ...shadow], cast: model, aspect: ctx.aspect, subject: subjects.get('A') },
    960,
  );
  const png = await sharp(rgb, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
  await writeFile(out + '/' + String(index).padStart(3, '0') + '.png', await cinemaPNG(png, plan.cinema, cam, t, f.sakuga));
}
