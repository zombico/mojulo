import { cutTimes } from '../shoot/director.js';
import { boardFrame } from '../shoot/scout-board.js';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// u is edit time. The film ends on the same solver sample as Observe.
export function swingFrame(run, direction, u, size = 960, cuts) {
  const t = run.event * (1 - (1 - u) ** 1.45),
    a = run.frames[Math.floor(t)],
    b = run.frames[Math.ceil(t)];
  const L = run.anchor[1],
    mix = (k) => (a[k] + (b[k] - a[k]) * (t % 1)) / L;
  const angle = Math.atan2(mix(0), 1 - mix(1)),
    x = Math.sin(angle),
    z = 1 - Math.cos(angle);
  const faces = [],
    cast = [];
  const quad = (corners, fill, target = faces) => target.push({ corners, fill });
  function panel(x, y, z, w, h, c) {
    quad(
      [
        [x - w, y, z - h],
        [x + w, y, z - h],
        [x + w, y, z + h],
        [x - w, y, z + h],
      ],
      c,
    );
  }
  function radial(theta, r, y, w, h, c, target) {
    const point = (p, q) => [Math.sin(theta) * p + Math.cos(theta) * q, y, 1 - Math.cos(theta) * p + Math.sin(theta) * q];
    quad([point(r - h, -w), point(r + h, -w), point(r + h, w), point(r - h, w)], c, target);
  }
  const brass = '#e7ac55',
    light = '#ffe5a5';
  panel(0, 0.56, 0.5, 10, 6, '#071528');
  for (let i = -14; i <= 14; i++) {
    panel(i * 0.26, 0.49, 0.5, 0.114, 3, '#102b3b');
    panel(i * 0.26 - 0.11, 0.48, 0.5, 0.002, 3, '#38606a');
  }
  for (let i = 0; i < 240; i++) {
    const theta = (i * Math.PI) / 120;
    for (const [r, w, c] of [
      [1.22, 0.15, '#0a1a28'],
      [1.07, 0.007, brass],
      [1.37, 0.004, brass],
      [0.89, 0.002, '#568c91'],
    ])
      radial(theta, r, w === 0.15 ? 0.24 : 0.19, 0.022, w, c);
    radial(theta, 1.18, 0.15, i % 10 ? 0.003 : 0.009, i % 10 ? 0.036 : 0.085, i % 10 ? '#639da2' : light);
  }
  radial(0, 1.04, 0.11, 0.004, 0.14, '#8ffaff');
  radial(angle, 0.5, 0, 0.013, 0.5, brass, cast);
  radial(angle, 0.5, -0.002, 0.004, 0.5, light, cast);
  function ball(cx, cz, r) {
    const point = (i, j) => {
      const p = (i * Math.PI) / 32,
        q = (j * Math.PI) / 24;
      return [Math.cos(p) * Math.sin(q), Math.sin(p) * Math.sin(q), Math.cos(q)];
    };
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 24; j++) {
        const [nx, ny, nz] = point(i + 0.5, j + 0.5);
        const k = Math.max(0, -0.48 * nx - 0.54 * ny + 0.69 * nz),
          rim = Math.max(0, 0.8 * nx + 0.6 * nz) ** 6;
        const color = [
          27 + 190 * k + 128 * k ** 18,
          16 + 119 * k + 176 * k ** 18 + 105 * rim,
          15 + 38 * k + 175 * k ** 18 + 130 * rim,
        ]
          .map((v) => Math.min(255, Math.round(v)).toString(16).padStart(2, '0'))
          .join('');
        quad(
          [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ].map(([p, q]) => point(p, q).map((v, k) => [cx, 0, cz][k] + v * r)),
          '#' + color,
          cast,
        );
      }
  }
  ball(0, 1, 0.052);
  ball(x, z, 0.108);
  const side = (direction - 0.5) * 0.9;
  const [first, second] = cuts ? cuts.map(t=>t*1000) : cutTimes('product', 1, direction, 'swing').slice(1);
  const camera =
    u * 1000 < first
      ? { pos: [0.4 + side + u * 0.25, -2.45 + u * 0.7, 0.68], look: [0.38, 0, 0.51], hfov: 58 }
      : u * 1000 < second
        ? { pos: [x + 0.54 + side * 0.35, -0.81, 0.14 + z * 0.7], look: [x - 0.065, 0, z + 0.035], hfov: 46 }
        : { pos: [side, -1.65, 0.46], look: [0, 0, 0.21], hfov: 53 };
  return boardFrame(
    { ...camera, roll: 0 },
    t,
    { subject: { at: () => ({ pos: [x, 0, z] }) }, faces, cast, aspect: 16 / 9 },
    size,
  );
}

export async function captureFilm(frame) {
  const { resolveFfmpeg, runFfmpeg } = await import('../../motion/ffmpeg.js');
  const bin = await resolveFfmpeg({ allowFetch: false });
  const dir = await mkdtemp(join(tmpdir(), 'study-film-'));
  try {
    const raw = join(dir, 'frames.rgb'),
      out = join(dir, 'film.mp4');
    for (let i = 0; i < 120; i++) await writeFile(raw, frame(i / 119).rgb, { flag: 'a' });
    await runFfmpeg(bin, [
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-s',
      '960x540',
      '-r',
      '24',
      '-i',
      raw,
      '-vf',
      'scale=768:432:flags=lanczos',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      out,
    ]);
    return await readFile(out);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
