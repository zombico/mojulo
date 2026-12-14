// node scripts/scout-examples.mjs [output directory]
// A small procedural pier. Keep the set and lens choices separate so the
// same geometry can expose regressions across all five direction presets.
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
const dir = process.argv[2] || 'data/scout-examples';
mkdirSync(dir, { recursive: true });
const faces = [];
let group = 'set';
function block(x, y, z, w, d, h, col) {
  const ring = (z) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => [x + (w * a) / 2, y + (d * b) / 2, z]);
  const a = ring(z),
    b = ring(z + h);
  const add = (corners, k) =>
    faces.push({
      group,
      corners,
      fill:
        '#' +
        col
          .match(/../g)
          .map((n) =>
            Math.round(parseInt(n, 16) * k)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
    });
  add(b, 1);
  add(a, 0.5);
  a.forEach((p, i) => {
    let j = (i + 1) % 4;
    add([p, a[j], b[j], b[i]], [0.67, 0.95, 0.8, 0.56][i]);
  });
}
block(0, 0, -0.4, 100, 100, 0.24, '418793');
for (let i = -20; i <= 20; i++) block(i * 0.28, 0, -0.15, 0.27, 3, 0.15, 'dbac74');
for (let i = -5; i <= 5; i++)
  for (const j of [-1, 1]) {
    block(i * 1.3, j * 1.46, -0.3, 0.13, 0.13, 0.65, '624a40');
    block(i * 1.3, j * 1.46, 0.35, 0.15, 0.15, 0.045, 'ffca77');
  }
for (let i = 0; i < 70; i++) {
  let a = i * 2.4,
    r = 11 + (i % 11);
  let x = r * Math.cos(a),
    y = r * Math.sin(a),
    h = 1 + ((i * 7) % 13) * 0.42;
  block(x, y, -0.2, 1.9, 1.9, h, '698293');
  block(x, y, h - 0.2, 1.4, 1.4, 0.4, '456176');
  for (let j = 0; j < h - 0.5; j += 0.5) block(x, y, j, 1.94, 1.94, 0.1, 'c8ede6');
}
for (let i = 1; i < 110; i++) {
  let x = ((i * 3.74) % 18) - 9,
    y = ((i * 7.31) % 16) - 8;
  if (Math.abs(y) > 1.7) block(x, y, -0.16, 0.55, 0.08, 0.01, '98d9d8');
}
group = 'pilot';
const dark = '203348',
  gold = 'ffa42f',
  cream = 'fff0c5',
  teal = '5affeb';
for (let s of [-1, 1]) {
  block(0.035, s * 0.125, 0, 0.32, 0.18, 0.105, dark);
  block(0, s * 0.125, 0.105, 0.16, 0.145, 0.31, cream);
  block(0, s * 0.125, 0.24, 0.19, 0.16, 0.09, gold);
  block(0, s * 0.295, 0.49, 0.14, 0.14, 0.35, dark);
  block(0, s * 0.295, 0.66, 0.19, 0.18, 0.22, gold);
  block(0, s * 0.295, 0.435, 0.17, 0.16, 0.15, cream);
}
block(0, 0, 0.395, 0.29, 0.36, 0.15, dark);
block(0, 0, 0.51, 0.32, 0.43, 0.39, gold);
block(0.17, 0, 0.59, 0.04, 0.285, 0.21, cream);
block(0.198, 0, 0.66, 0.02, 0.14, 0.065, dark);
block(0.212, 0, 0.677, 0.013, 0.1, 0.023, teal);
block(-0.21, 0, 0.54, 0.12, 0.42, 0.32, 'd8593d');
block(0, 0, 0.9, 0.21, 0.21, 0.125, dark);
block(0, 0, 1, 0.41, 0.55, 0.35, cream);
block(0.205, 0, 1.046, 0.045, 0.51, 0.245, dark);
for (let s of [-1, 1]) {
  block(0.23, s * 0.105, 1.117, 0.015, 0.054, 0.102, teal);
  block(0, s * 0.29, 1.08, 0.195, 0.06, 0.18, gold);
}
block(-0.12, 0.185, 1.35, 0.018, 0.018, 0.11, dark);
block(-0.12, 0.185, 1.46, 0.055, 0.055, 0.055, 'ff5a47');
const harbor = faces.filter((f) => f.group === 'set');
const pilot = faces.filter((f) => f.group === 'pilot');
group = 'terminal';
block(0, 0, 0, 6, 2, 0.24, 'd2c5ac');
block(0, 0, 0.24, 5.6, 1.72, 1.7, '345873');
for (const s of [-1, 1]) {
  for (let i = -4; i <= 4; i++) {
    block(s * 2.82, i * 0.19, 0.36, 0.04, 0.16, 1.42, i === 0 ? 'ea9147' : '86b9be');
  }
  for (let i = -5; i <= 5; i++) block(i * 0.52, s * 0.91, 0.24, 0.09, 0.15, 1.72, cream);
  block(0, s * 0.92, 1.65, 5.54, 0.18, 0.17, 'e67632');
}
block(0, 0, 1.94, 6.4, 2.42, 0.18, cream);
block(-1.8, 0, 2.12, 1.4, 1.4, 0.9, 'b95037');
block(-1.8, 0, 3.02, 1.24, 1.24, 0.58, '345873');
block(-1.8, 0, 3.6, 1.62, 1.62, 0.13, cream);
block(-1.8, 0, 3.73, 0.08, 0.08, 0.68, 'b95037');
const terminal = faces.filter((f) => f.group === 'terminal');
import { scoutShots, scoutPreview } from '../lib/graph/shoot/scout.js';
import { writeFileSync } from 'node:fs';
const ctx = { faces: [...harbor, ...pilot], subjects: new Map(), aspect: 16 / 9 };
for (const preset of ['product', 'architecture', 'discovery', 'confrontation', 'pursuit']) {
  const opts = preset === 'architecture' ? { group: 'terminal', heading: 90, preset } : { group: 'pilot', preset };
  ctx.faces = [...harbor, ...(preset === 'architecture' ? terminal : pilot)];
  const result = scoutShots(opts, ctx);
  console.log(
    preset,
    result.side,
    result.comparisons.map((c) => c.score),
  );
  const sheet = await scoutPreview(result, opts, ctx);
  writeFileSync(join(dir, preset + '.png'), sheet.png);
}
import { boardFrame } from '../lib/graph/shoot/scout-board.js';
import { cameraAt, compileCamera } from '../lib/graph/shoot/sample.js';
import { normalizeShoot } from '../lib/graph/shoot/plan.js';
import sharp from 'sharp';
const actor = {
  id: 'courier',
  kind: 'walker',
  box: { hgt: 1.515 },
  at: (t) => ({ pos: [-4 + t + Math.max(0, t - 1.65) * 0.55, 0, 0], heading: 0 }),
};
ctx.subjects.set(actor.id, actor);
ctx.faces = harbor;
const opts = { on: 'courier', preset: 'pursuit', gestures: [4.3] };
const result = scoutShots(opts, ctx);
console.log(result.side, result.decisions);
writeFileSync(join(dir, 'adaptive.png'), (await scoutPreview(result, opts, ctx)).png);
const { plan } = normalizeShoot(result.plan, ctx);
const frames = [];
for (const shot of plan.shots) {
  const t = (shot.span[0] + shot.span[1]) / 2;
  const track = compileCamera(
    plan.cameras.find((c) => c.id === shot.camera),
    ctx,
  );
  const cam = cameraAt(track, t);
  const offset = actor.at(t).pos[0];
  const model = pilot.map((f) => ({ ...f, corners: f.corners.map(([a, b, c]) => [a + offset, b, c]) }));
  const f = boardFrame(cam, t, { faces: [...harbor, ...model], subject: actor, group: 'pilot', aspect: 16 / 9 }, 960);
  frames.push({
    input: await sharp(f.rgb, { raw: { width: f.width, height: f.height, channels: 3 } })
      .resize(480)
      .png()
      .toBuffer(),
    top: 0,
    left: frames.length * 488,
  });
}
await sharp({ create: { width: 1456, height: 270, channels: 3, background: '#121b26' } })
  .composite(frames)
  .png()
  .toFile(join(dir, 'movement.png'));
