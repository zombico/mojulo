// node scripts/drama-preview.mjs output [--still]
// Compare native film camera tracks against one fixed, hand-keyed dummy performance.
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';
import { filmOfOrder } from '../lib/graph/film/order.js';
import { composeDrama } from '../lib/graph/film/dramaturgy.js';
import { actScene } from '../lib/graph/actor/scene.js';
import { coverScene } from '../lib/graph/actor/coverage.js';
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
const { nativeShots } = await import('../lib/graph/film/native.js');
import { tweenUpperBody, dummyFaces, joints } from '../lib/graph/shoot/action-pose.js';
import { boardFrame } from '../lib/graph/shoot/scout-board.js';
import { cinemaPNG } from '../lib/motion/cinema-pass.js';
const out = process.argv[2] ?? 'drama-study';
await mkdir(out, { recursive: true });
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
const arcs = ['explosive', 'suspense', 'heroic', 'comedy', 'sakuga'];
const colors = ['#ff9766', '#7ddada', '#ffda79', '#ff96ae', '#b6aaff'];
const names = ['intent', 'anticipation', 'release', 'contact', 'reaction'];
const events = names.map((id, i) => ({
  id,
  notes: id,
  moment: [{ opens: 'catch' }, { delays: 'catch' }, {}, { resolves: 'catch', importance: 0.85 }, {}][i],
}));
const plans = arcs.map((arc, i) => {
  const F = filmOfOrder({ cast: { ana: {}, ben: {} }, events, dramaturgy: { arc, seed: (i + 1) * 11, duration: 15 } });
  const plan = composeDrama(F.order.dramaturgy, F.order.events);
  return F.scenes.map((s, j) => {
    const S = actScene(s),
      C = coverScene(S, s),
      N = nativeShots(S, C);
    return { ...plan.beats[j], C, N };
  });
});
await writeFile(out + '/data.json', JSON.stringify(plans.map((p) => p.map(({ N, C, ...b }) => ({ ...b, shots: C.shots })))));
const svg = (w, h, s) =>
  Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="DejaVu Sans" fill="#f7f6ee">${s}</svg>`,
  );
const label = (x, y, s, size, c = '#f7f6ee') =>
  `<text x="${x}" y="${y}" font-weight="bold" fill="${c}" font-size="${size}">${s}</text>`;
const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const poses = [
  ['ready', 'ready'],
  ['ready', 'cover'],
  ['anticipation', 'cover'],
  ['reach', 'cover'],
  ['reach', 'recoil'],
  ['return', 'ready'],
].map((a) => a.map((x) => joints(x)));
async function frame(p, i, t) {
  const j = p.findLastIndex((b) => b.at <= t),
    b = p[j],
    N = b.N,
    f = Math.min(N.frames - 1, Math.floor((t - b.at) * 24)),
    s = N.specs[f],
    time = N.times[f],
    ed = N.editorial?.[f];
  const u =
    j === 3
      ? smooth((time - (b.C.shots[1].span[0] + b.C.shots[1].span[1]) / 2) / 0.36)
      : smooth((time / b.seconds - 0.09) / 0.7);
  const model = [0, 1].flatMap((k) =>
    dummyFaces(
      tweenUpperBody(poses[j][k], poses[j + 1][k], u),
      { pos: [k ? 0.64 : -0.64, 0, 0], heading: k ? Math.PI : 0 },
      1.75,
      k ? '#61c4db' : '#ff933c',
    ),
  );
  const shadow = model.map(({ corners }) => ({
    corners: corners.map(([x, y, z]) => [x - z * 0.42, y + z * 0.31, 0.004]),
    fill: '#45596a',
  }));
  const cam = {
    pos: s.pos,
    look: s.target,
    hfov: (Math.atan((Math.tan((s.vfov * Math.PI) / 360) * 16) / 9) * 360) / Math.PI,
    roll: 0,
  };
  const { rgb, width, height } = boardFrame(
    cam,
    time,
    { subject: { at: () => ({ pos: [0, 0, 0] }) }, faces: [...set, ...shadow], cast: model, aspect: 16 / 9 },
    480,
  );
  let png = await sharp(rgb, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
  if (ed) png = await cinemaPNG(png, b.C.cinema, cam, time, ed.sakuga);
  return png;
}
const stills = process.argv.includes('--still');
for (let tick = 0; tick < (stills ? 1 : 360); tick++) {
  const t = tick / 24;
  let words =
    label(24, 58, 'MOJULO   /   FILM STUDIO', 16, '#7ddada') +
    label(24, 116, 'One exchange', 42) +
    label(24, 163, 'Five edits', 42) +
    label(24, 212, 'SAME POSES    /    15 SECONDS', 17, '#b2bed2') +
    label(24, 273, stills ? 'CONTACT   /   CENTER FRAME' : t.toFixed(2) + ' s', 22);
  const layers = [];
  for (const [i, p] of plans.entries()) {
    const x = ((i + 1) % 3) * 496 + 8,
      y = Math.floor((i + 1) / 3) * 330 + 8;
    const time = stills ? p[3].at + (p[3].C.shots[1].span[0] + p[3].C.shots[1].span[1]) / 2 : t;
    layers.push({ left: x, top: y, input: await frame(p, i, time) });
    const b = p.findLast((b) => b.at <= time);
    words +=
      label(x + 3, y + 298, arcs[i].toUpperCase() + '   /   ' + 11 * (i + 1), 17, colors[i]) +
      label(x + 298, y + 298, b.type.toUpperCase(), 16);
    for (const a of p) words += rect(x + a.at * 32, y + 309, a.seconds * 32 - 2, 5, a === b ? colors[i] : '#343d51');
    words += rect(x + time * 32, y + 306, 2, 11, '#fff');
  }
  layers.push({ left: 0, top: 0, input: svg(1488, 660, words) });
  await sharp({ create: { width: 1488, height: 660, channels: 3, background: '#101624' } })
    .composite(layers)
    .png()
    .toFile(out + '/' + (stills ? 'still' : String(tick).padStart(3, '0')) + '.png');
}
