// A fixed theatrical light-blade tableau. Only the seed varies between takes.
// node scripts/clash-studies.mjs [directory] [--movie]
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scoutShots } from '../lib/graph/shoot/scout.js';
import { dummyFaces, joints, placed } from '../lib/graph/shoot/action-pose.js';
import { normalizeShoot } from '../lib/graph/shoot/plan.js';
import { sampleProgram } from '../lib/graph/shoot/sample.js';
import { boardFrame } from '../lib/graph/shoot/scout-board.js';
import { cinemaPNG } from '../lib/motion/cinema-pass.js';
const dir = process.argv[2] || 'data/clash-studies';
mkdirSync(dir, { recursive: true });
const at = 1.425,
  point = [0, 0, 1.56];
const actors = ['A', 'B'].map((id, i) => ({
  id,
  kind: 'figure',
  box: { hgt: 1.75 },
  at: () => ({ pos: [i ? 0.89 : -0.89, 0, 0], heading: i ? Math.PI : 0 }),
}));
const ctx = { subjects: new Map(actors.map((a) => [a.id, a])), aspect: 16 / 9, faces: [] };
const set = [];
function box(x, y, z, w, d, h, color) {
  const layer = (z) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => [x + (w * a) / 2, y + (d * b) / 2, z]);
  const bottom = layer(z),
    top = layer(z + h);
  set.push({ corners: top, fill: color });
  if(z<0)return;
  top.forEach((p, i) => {
    const j = (i + 1) % 4;
    set.push({ corners: [bottom[i], bottom[j], top[j], p], fill: color });
  });
}
box(0, 0, -0.11, 40, 40, 0.1, '#455974');
for (let i = -12; i <= 12; i++) {
  box(i * 0.5, 0, -0.01, 0.006, 15, 0.004, '#85949e');
  box(0, i * 0.5, -0.01, 15, 0.006, 0.004, '#85949e');
}
for (let i = 0; i < 40; i++) {
  const a = (i * Math.PI) / 20,
    x = 13 * Math.cos(a),
    y = 13 * Math.sin(a);
  box(x, y, 0, 0.38, 0.38, 7.7, '#192537');
  box(x, y, 0.1, 0.28, 0.28, 0.2, '#a4835a');
  box(x, y, 2.5, 0.66, 0.66, 0.64, '#ffb95c');
  box(x, y, 3.14, 0.78, 0.78, 0.08, '#302740');
  box(15 * Math.cos(a), 15 * Math.sin(a), 0, 3.6, 3.6, 7 + 0.6 * Math.sin(i * 1.9), '#29354c');
}
function tableau(t) {
  const phase = Math.min(1, Math.abs(t - at) / 0.64);
  const open = phase * phase * (3 - 2 * phase);
  const model = [];
  for (const [i, actor] of actors.entries()) {
    const state = actor.at(),
      p = joints('ready');
    const lean = 0.095 * open * (t > at ? 1.45 : 1);
    for (const key of [
      'head',
      'chest',
      'leftUpperArm',
      'leftLowerArm',
      'leftHand',
      'rightUpperArm',
      'rightLowerArm',
      'rightHand',
    ]) {
      p[key][0] -= lean;
      p[key][2] -= 0.025 * open;
    }
    const theta = 0.2 * open;
    for (const key of ['leftLowerArm', 'leftHand']) {
      const pivot = p.leftUpperArm,
        [x, y, z] = p[key].map((v, k) => v - pivot[k]);
      p[key] = [
        pivot[0] + x * Math.cos(theta) - z * Math.sin(theta),
        pivot[1] + y,
        pivot[2] + z * Math.cos(theta) + x * Math.sin(theta),
      ];
    }
    model.push(...dummyFaces(p, state, 1.75, i ? '#2ae7dc' : '#ff8f3d'));
    const origin = placed(p.leftHand, state),
      v = point.map((x, k) => x - origin[k]);
    const angle = Math.atan2(v[2], Math.hypot(v[0], v[1])) + open * .78;
    const az = Math.atan2(v[1], v[0]);
    const axis = [Math.cos(az) * Math.cos(angle), Math.sin(az) * Math.cos(angle), Math.sin(angle)];
    const end = origin.map((x, k) => x + axis[k] * 0.87);
    const ring = (p, r) =>
      Array.from({ length: 6 }, (_, j) => {
        const a = (j * Math.PI) / 3;
        return [
          p[0] - Math.sin(az) * r * Math.cos(a) - Math.cos(az) * Math.sin(angle) * r * Math.sin(a),
          p[1] + Math.cos(az) * r * Math.cos(a) - Math.sin(az) * Math.sin(angle) * r * Math.sin(a),
          p[2] + r * Math.cos(angle) * Math.sin(a),
        ];
      });
    const a = ring(origin, 0.033),
      b = ring(end, 0.021);
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6;
      model.push({ corners: [a[j], a[k], b[k], b[j]], fill: j % 2 ? '#ffffff' : i ? '#48deff' : '#ffbc46' });
    }
  }
  const shadow = model.map(({ corners }) => ({
    corners: corners.map(([x, y, z]) => [x - 0.55 * z, y + 0.32 * z, 0]),
    fill: '#23314a',
  }));
  return { cast: model, faces: [...set, ...shadow] };
}
ctx.faces=set;
const seeds = [100, 93, 92, 95, 91];
let n = 0;
for (const seed of seeds) {
  const options = {
    preset: 'fight',
    on: 'A',
    against: 'B',
    seed,
    seconds: 3,
    pairs: Array.from({ length: 3 }, () => ['ready', 'ready']),
    cinema: {
      events: [
        {
          at,
          point,
          trails: [
            [-0.54, 0, 2.24],
            [0.54, 0, 2.24],
          ],
        },
      ],
    },
  };
  const draft = scoutShots(options, ctx);
  // Reserve screen space above the standing pose for the prop silhouettes.
  for(const [i,c] of draft.plan.cameras.entries())for(const key of c.keys){
    key.poi[2]+=.24;
    key.focal_mm*=i===1?.79:.84;
  }
  const { plan } = normalizeShoot(draft.plan, ctx);
  const frames = sampleProgram(plan, { fps: 20, subjects: ctx.subjects });
  if(frames.some(f=>Math.hypot(...f.worldFraming.cameraPosition.slice(0,2))>12))throw Error('outside stage');
  const style = plan.cinema.style;
  console.log(seed, style, frames.length);
  const nearest = frames.reduce((a, b) => (Math.abs(a.world_t - at - 0.036) < Math.abs(b.world_t - at - 0.036) ? a : b));
  for (const frame of frames) {
    if (!process.argv.includes('--movie') && frame !== nearest) continue;
    const { worldFraming: w, world_t: t } = frame;
    const cam = { pos: w.cameraPosition, look: w.lookAt, hfov: w.horizontalFov, roll: frame.roll };
    const f = boardFrame(cam, t, { ...tableau(t), subject: actors[0], aspect: ctx.aspect }, 768);
    const png = await cinemaPNG(
      await sharp(f.rgb, { raw: { width: f.width, height: f.height, channels: 3 } })
        .png()
        .toBuffer(),
      plan.cinema,
      cam,
      t,
    );
    const title = Buffer.from(
      `<svg width="768" height="48"><text x="20" y="31" fill="#faf3db" font-family="DejaVu Sans" font-weight="bold" font-size="19">${style.toUpperCase()}</text><text x="745" y="31" text-anchor="end" fill="#ffc780" font-family="DejaVu Sans" font-size="17">SEED ${seed}</text></svg>`,
    );
    const out = await sharp(png)
      .extend({ top: 48, background: '#121824' })
      .composite([{ input: title, left: 0, top: 0 }])
      .png()
      .toBuffer();
    if (frame === nearest) writeFileSync(join(dir, style + '.png'), out);
    if (process.argv.includes('--movie')) writeFileSync(join(dir, String(n++).padStart(4, '0') + '.png'), out);
  }
}
