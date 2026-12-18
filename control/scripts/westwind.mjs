import { createRequire } from 'node:module';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
import { sunDir } from '../lib/graph/era/sun.js';
import { overhead, formStage, shadePass, composite, frameLayers } from '../lib/graph/animation2d/composite.js';
import { plan2D } from '../lib/graph/animation2d/studio.js';
import { writeFileSync } from 'node:fs';
import { once } from 'node:events';
const dir = process.argv[2],
  mode = process.argv[3] || 'proof';

import { readFileSync } from 'node:fs';
import { lightCel } from '../lib/graph/animation2d/lighting.js';
import { parallelCamera } from '../lib/graph/animation2d/composite.js';
import { profileShot } from './westwind-profile.mjs';

import { drawCel, platePainter } from '../lib/graph/animation2d/drawing.js';
const paintPlate = platePainter(createCanvas);
const W = 1920,
  H = 816;
function courtyard(camera, plan, sprites) {
  const classic = camera === 'classic',
    angled = camera === 'threeQuarter';
  const R = classic ? 0.43 : angled ? -0.56 : -0.34,
    span = classic ? 10.6 : angled ? 8.7 : 10.4;
  const cam = classic
    ? overhead({ width: W, height: H, span, altitude: 12, roll: R })
    : parallelCamera({ width: W, height: H, span, roll: R, elevation: angled ? 0.785 : Math.PI / 2, target: 0.7 });
  const k = W / span;
  function setupPlane(ctx, z = 0, dx = 0, dy = 0) {
    const [u, v] = cam.project([0, 0, z]),
      a = cam.project([1, 0, z]),
      b = cam.project([0, 1, z]);
    ctx.setTransform(a[0] - u, a[1] - v, b[0] - u, b[1] - v, u + dx, v + dy);
  }
  const light = { dir: sunDir(41, 116), sun: [1.98, 1.28, 0.67], ambient: [0.218, 0.305, 0.52] };
  const PI = Math.PI,
    T = PI * 2,
    C = Math.cos,
    S = Math.sin;
  let seed = 934;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (a) => a[Math.floor(rand() * a.length)];
  function surface() {
    return createCanvas(W, H);
  }
  let floor = surface(),
    back = surface(),
    front = surface(),
    out = surface(),
    g = floor.getContext('2d');
  function plane(z = 0) {
    if (!classic) return setupPlane(g, z);
    let k = cam.scale(z);
    g.setTransform(k * C(R), -k * S(R), -k * S(R), -k * C(R), W / 2, H / 2);
  }
  function ellipse(x, y, a, b, col, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, a, b, angle, 0, T);
    g.fillStyle = col;
    g.fill();
  }
  function line(pts, col, w) {
    g.beginPath();
    for (let p of pts) g.lineTo(...p);
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
  function poly(pts, col) {
    g.beginPath();
    for (let p of pts) g.lineTo(...p);
    g.closePath();
    g.fillStyle = col;
    g.fill();
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  plane();
  rect(-9, -7, 18, 14, '#25515a');
  for (let i = 0; i < 5300; i++) {
    let x = rand() * 14 - 7,
      y = rand() * 10 - 5;
    ellipse(
      x,
      y,
      rand() * 0.42,
      0.002 + rand() ** 5 * 0.038,
      pick(['#122c4150', '#8fcead41', '#86cdc04a', '#fff4bf75', '#10263c4a']),
      0.06,
    );
  }
  for (let i = 0; i < 165; i++) {
    let x = rand() * 13 - 6.5,
      y = pick([-1, 1]) * (2.12 + rand() * 1.65),
      r = 0.048 + rand() * 0.132;
    ellipse(x + 0.03, y - 0.055, r, r * 0.9, '#0c1b2c99');
    ellipse(x, y, r, r * 0.9, pick(['#577450', '#739254', '#92a75c', '#4d735d']));
    line(
      [
        [x, y],
        [x + r * 0.77, y + r * 0.4],
      ],
      '#324d40',
      0.009,
    );
    if (rand() < 0.17)
      for (let j = 0; j < 9; j++)
        ellipse(x + 0.05 * C(j * 0.7), y + 0.05 * S(j * 0.7), 0.05, 0.019, j % 2 ? '#fbc8ac' : '#fff2d0', j * 0.7);
  }
  rect(-8, -1.88, 16, 3.76, '#746456');
  for (let j = -4; j < 4; j++)
    for (let i = -10; i < 10; i++) {
      const x = i * 0.84 + (j % 2) * 0.42,
        y = j * 0.46;
      rect(x, y, 0.837, 0.457, pick(['#c1ad91', '#ceb594', '#d4c3a9', '#c6b297', '#cdbba4', '#bba994']));
      line(
        [
          [x + 0.004, y],
          [x + 0.004, y + 0.453],
          [x + 0.835, y + 0.453],
        ],
        '#fff0c48a',
        0.008,
      );
      for (let n = 0; n < 19; n++)
        ellipse(x + rand() * 0.82, y + rand() * 0.45, 0.004 + rand() * 0.038, rand() * 0.009, '#60423c20', rand());
    }
  for (let sign of [-1, 1]) {
    const y = sign * 1.43;
    rect(-8, y - 0.125, 16, 0.25, '#4b5551');
    for (let d of [-0.109, 0.109]) rect(-8, y + d, 16, 0.014, '#dfba73');
    for (let i = -22; i < 23; i++) {
      let x = i * 0.33;
      poly(
        [
          [x - 0.155, y],
          [x, y - 0.093],
          [x + 0.155, y],
          [x, y + 0.093],
        ],
        '#c39857',
      );
      poly(
        [
          [x - 0.101, y],
          [x, y - 0.063],
          [x + 0.101, y],
          [x, y + 0.063],
        ],
        '#37484a',
      );
      ellipse(x, y, 0.027, 0.027, '#ebd09b');
    }
    for (let i = -8; i < 9; i++) rect(i * 0.9, sign * 1.775 - 0.103, 0.89, 0.206, '#a7957a');
  }
  for (let x of [1.5]) {
    for (let [r, col] of [
      [1.01, '#665440'],
      [0.99, '#d8ab65'],
      [0.96, '#395453'],
      [0.87, '#cd994f'],
      [0.85, '#ba9e79'],
      [0.8, '#425556'],
    ])
      ellipse(x, 0, r, r, col);
    for (let j = 0; j < 32; j++) {
      let a = (j * T) / 32;
      ellipse(x + 0.913 * C(a), 0.913 * S(a), 0.032, 0.014, '#e2c483', a);
      if (j % 2) continue;
      let d = j % 4 ? 0.62 : 0.79;
      poly(
        [
          [x, 0],
          [x + 0.36 * C(a - 0.2), 0.36 * S(a - 0.2)],
          [x + d * C(a), d * S(a)],
          [x + 0.36 * C(a + 0.2), 0.36 * S(a + 0.2)],
        ],
        '#e2c48b',
      );
      poly(
        [
          [x, 0],
          [x + 0.36 * C(a - 0.2), 0.36 * S(a - 0.2)],
          [x + d * C(a), d * S(a)],
        ],
        '#aa7546',
      );
    }
    ellipse(x, 0, 0.23, 0.23, '#334b4b');
    ellipse(x, 0, 0.181, 0.181, '#d1a054');
  }
  const faces = [],
    blocks = [];
  function block(x, y, z, w, d, h, paint) {
    const ring = (u) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [x + (a * w) / 2, y + (b * d) / 2, u]);
    const a = ring(z),
      b = ring(z + h),
      sides = [];
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      sides.push({
        corners: [a[i], a[j], b[j], b[i]],
        normal: [
          [0, -1, 0],
          [1, 0, 0],
          [0, 1, 0],
          [-1, 0, 0],
        ][i],
      });
    }
    sides.push({ corners: b, normal: [0, 0, 1] });
    faces.push(...sides);
    blocks.push({ x, y, z, paint, sides });
  }
  for (let sign of [-1, 1]) {
    const y = sign * 1.88;
    block(0, y, 0, 16, 0.25, 0.22, '#b49d79');
    block(0, y, 0.22, 16, 0.29, 0.07, '#ead2a6');
    for (let i = -13; i <= 13; i++) {
      let x = i * 0.54;
      block(x, y, 0.29, 0.12, 0.12, 0.51, '#b08d66');
      for (let z of [0.3, 0.68]) block(x, y, z, 0.175, 0.175, 0.1, '#dbc498');
    }
    block(0, y, 0.78, 16, 0.21, 0.1, '#976848');
    block(0, y, 0.88, 16, 0.25, 0.06, '#e1c697');
    for (let i = -3; i <= 3; i++) {
      let x = classic ? 2.7 * i + 0.7 : 3.85 * i + 2.55;
      block(x, y, 0, 0.51, 0.51, 0.4, '#97775a');
      block(x, y, 0.4, 0.42, 0.42, 3.6, '#94412b');
      for (let z of [0.42, 0.55, 3.51, 3.69, 3.83]) block(x, y, z, 0.53, 0.53, 0.095, '#e4a447');
      block(x, y, 4, 0.68, 0.68, 0.12, '#543531');
      for (let j = 0; j < 8; j++) {
        let d = 0.65 - j * 0.069;
        block(x, y, 4.12 + j * 0.04, d, d, 0.041, j % 2 ? '#345154' : '#263641');
      }
      block(x, y, 4.45, 0.088, 0.088, 0.14, '#e3ae52');
    }
  }
  function leaf(x, y, r, a, colour) {
    for (let j = -2; j <= 2; j++) {
      let t = a + j * 0.64,
        l = r * (1 - 0.14 * Math.abs(j));
      ellipse(x + C(t) * l * 0.42, y + S(t) * l * 0.42, l * 0.58, l * 0.15, colour, t);
    }
  }
  for (let i = 0; i < 260; i++) {
    let x = rand() * 13 - 6.5,
      y = pick([-1, 1]) * rand() ** 0.33 * 1.73,
      r = 0.018 + rand() * 0.063,
      a = rand() * T;
    leaf(x + 0.014, y - 0.018, r, a, '#48272165');
    leaf(x, y, r, a, pick(['#b93e1d', '#d45518', '#88321d', '#ec9c28']));
  }
  g = front.getContext('2d');
  function branch(x, y, a, l, d, z) {
    let X = x + l * C(a),
      Y = y + l * S(a);
    plane(z);
    line(
      [
        [x, y],
        [X, Y],
      ],
      '#281d29',
      0.005 * d * d,
    );
    line(
      [
        [x, y + 0.015],
        [X, Y + 0.015],
      ],
      '#714131',
      0.0006 * d * d,
    );
    if (d > 1) {
      for (let i of [-1, 1]) branch(X, Y, a + i * (0.29 + rand() * 0.65), l * (0.59 + rand() * 0.26), d - 1, z + 0.03);
      return;
    }
    for (let i = 0; i < 38; i++) {
      let u = X + (rand() - 0.5) * 0.68,
        v = Y + (rand() - 0.5) * 0.64,
        r = 0.036 + rand() * 0.105;
      leaf(
        u,
        v,
        r,
        rand() * T,
        pick(i < 19 ? ['#421522', '#641626', '#8e1b1d'] : ['#bd2e13', '#a5260e', '#ed5414', '#f5981c']),
      );
      if (i % 4 === 0)
        faces.push({
          corners: Array.from({ length: 10 }, (_, j) => [u + r * C((j * T) / 10), v + r * S((j * T) / 10), z]),
        });
    }
  }
  if (classic) {
    branch(-4, 2.5, -0.88, 1.08, 5, 3.4);
    branch(3.45, -3.08, 2.06, 0.96, 5, 3.6);
    branch(4.55, 1.41, 3.53, 0.68, 4, 3.9);
  } else {
    branch(-4.75, -1.7, 0.54, 1.03, 5, 2.65);
    branch(5.42, -2.76, 2.06, 1.01, 5, 2.8);
    branch(4.3, 1.41, 3.53, 0.69, 4, 2.7);
  }
  // Above-frame foliage breaks the directional light across the walk.
  for (let i = 0; i < 24; i++) {
    let x = rand() * 13 - 7,
      y = rand() * 2.5 + 2.6;
    if (x > -2.1 && x < 0.25) continue;
    for (let n = 0; n < 30; n++) {
      let u = x + rand() * 0.82,
        v = y + rand() * 0.58,
        r = 0.045 + rand() * 0.16;
      faces.push({
        corners: Array.from({ length: 8 }, (_, j) => [u + r * C((j * T) / 8), v + r * 0.78 * S((j * T) / 8), 3.05]),
      });
    }
  }
  const stage = formStage(faces, light, { cell: 0.12 }),
    shade = shadePass(stage);
  g = floor.getContext('2d');
  g.resetTransform();
  const img = g.getImageData(0, 0, W, H);
  shade(img, cam.plane); // ground
  // Slight mineral variation and penumbra in the matte.
  for (let i = 0; i < img.data.length; i += 4) {
    const k = i / 4,
      x = k % W,
      y = Math.floor(k / W),
      grain = (rand() - 0.5) * 8 + 1.5 * S(x / 12 + y / 23) * C(y / 19);
    for (let j = 0; j < 3; j++) img.data[i + j] += grain;
  }
  g.putImageData(img, 0, 0);
  function soften(canvas, r) {
    let temp = surface(),
      tc = temp.getContext('2d');
    tc.filter = 'blur(' + r + 'px)';
    tc.drawImage(canvas, 0, 0);
    return temp;
  }
  floor = soften(floor, 1.1);
  front = soften(front, 4.2);
  const near = surface();
  for (let b of blocks.sort((a, b) => a.z - b.z || Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y))) {
    g = (!classic && b.y < 0 ? near : back).getContext('2d');
    for (let f of b.sides) {
      let n = f.normal;
      if (!n[2] && (classic ? n[0] * b.x + n[1] * b.y : angled ? n[0] * S(R) + n[1] * C(R) : 0) >= 0) continue;
      let pts = f.corners.map((p) => cam.project(p));
      let gain = stage
        .response(n)
        [stage.visible(f.corners[0].map((v, k) => (classic ? v : 0.5 * (v + f.corners[2][k])) + 0.015 * n[k]))].map(
          (m) => m * (!classic && n[0] ? 1.46 : 1),
        );
      let color =
        'rgb(' +
        gain
          .map((m, i) => Math.min(255, Math.round(parseInt(b.paint.slice(1 + i * 2, 3 + i * 2), 16) * m ** 0.46)))
          .join(',') +
        ')';
      poly(pts, color);
      line([...pts, pts[0]], '#40291c78', 1.4);
    }
  }
  const seeds = Array.from({ length: 45 }, () => [rand() * 15 - 8, rand() * 6 - 3, rand() * T, 0.028 + rand() * 0.052]);
  function drifting(ctx, { frame: f }) {
    g = ctx;
    plane(1.94);
    for (let [x, y, offset, size] of seeds) {
      let t = f / 24;
      leaf(
        x + t * 0.41 + 0.19 * C(offset + t * 2),
        y - t * 0.26 + 0.24 * S(offset + t * 1.2),
        size * (0.75 + 0.24 * S(t * 3 + offset)),
        offset + t * 2.3,
        offset > 3 ? '#dc5321' : '#ffb444',
      );
    }
  }
  let finish = surface();
  g = finish.getContext('2d');
  let vignette = g.createRadialGradient(950, 380, 140, 950, 380, 1060);
  vignette.addColorStop(0, '#47263a00');
  vignette.addColorStop(0.62, '#27132e24');
  vignette.addColorStop(1, '#100e25ac');
  rect(0, 0, W, H, vignette);
  let haze = g.createRadialGradient(1410, -160, 0, 1410, -160, 850);
  haze.addColorStop(0, '#ffdc8b78');
  haze.addColorStop(1, '#ffd47800');
  rect(0, 0, W, H, haze);
  const picture = surface();
  return function frame(f) {
    let x = classic ? (f - 90) * 0.052 : (f - 94) * 0.056,
      y = -0.12;
    let [u, v] = cam.project([x, y, 0]),
      sz = 1.58 * cam.scale(0),
      a = PI / 2 - R;
    const view = frameLayers(plan, 'cross', f),
      body = sprites[view.cast[0].drawings[0].key];
    const plate = (canvas, role = 'room') => (ctx) => ctx.drawImage(paintPlate(canvas, view, role), 0, 0);
    function actor(ctx) {
      if (angled) {
        const cel = createCanvas(384, 512),
          p = cel.getContext('2d'),
          m = 0.00365 * k,
          ox = 209,
          oy = 443 - 5 * C((f * PI) / 6);
        p.drawImage(body, 0, 0);
        const pixels = p.getImageData(0, 0, 384, 512);
        const point = (i, j) =>
          cam.plane(u + (i - ox) * m, v + (j - oy) * m, Math.min(1.8, Math.max(0.025, (440 - j) * 0.00425)));
        shade(pixels, point);
        lightCel(pixels, view.light, { visible: (i, j) => stage.visible(point(i, j)) });
        p.putImageData(drawCel(pixels, view), 0, 0);
        ctx.drawImage(cel, u - ox * m, v - oy * m, 384 * m, 512 * m);
        return;
      }
      const n = 310,
        cel = createCanvas(n, n),
        p = cel.getContext('2d');
      p.drawImage(body, 0, 0, n, n);
      let pixels = p.getImageData(0, 0, n, n);
      const point = (i, j) => [
        x + ((124 - j) * 1.58) / n,
        y + ((155 - i) * 1.58) / n,
        Math.max(0.08, 1.65 - Math.abs(j - 124) * 0.012 - Math.abs(i - 155) * 0.006),
      ];
      shade(pixels, point);
      lightCel(pixels, view.light, { visible: (i, j) => stage.visible(point(i, j)) });
      p.putImageData(drawCel(pixels, view), 0, 0);
      ctx.translate(u, v);
      ctx.rotate(a);
      ctx.drawImage(cel, -sz * 0.5, -sz * 0.4, sz, sz);
    }
    function shadow(ctx) {
      g = ctx;
      plane();
      ellipse(x + 0.03, y - 0.04, classic ? 0.48 : 0.36, classic ? 0.206 : 0.17, '#291c2944');
      const q = (dx, dy, z) => stage.ground([x + dx, y + dy, z]);
      const idx = Math.floor(f / 3) % 8,
        feet = [
          [269, 492, 148, 383],
          [218, 479, 147, 390],
          [189, 460, 168, 422],
          [176, 450, 211, 400],
          [148, 402, 313, 477],
          [156, 404, 237, 470],
          [182, 443, 216, 472],
          [160, 411, 229, 466],
        ][idx];
      const stride = (classic ? 0.48 : 0.33) * C((T * Math.floor(f / 3)) / 8);
      const shapes = createCanvas(660, 660),
        sc = shapes.getContext('2d');
      g = sc;
      plane();
      if (!classic) setupPlane(g, 0, 330 - u, 330 - v);
      else
        g.setTransform(
          cam.scale(0) * C(R),
          -cam.scale(0) * S(R),
          -cam.scale(0) * S(R),
          -cam.scale(0) * C(R),
          330 - u + W / 2,
          330 - v + H / 2,
        );
      sc.lineCap = 'round';
      for (let t of [-1, 1]) {
        line(
          [
            angled
              ? cam.plane(
                  u + (feet[t === 1 ? 0 : 2] - 209) * 0.00365 * k,
                  v + (feet[t === 1 ? 1 : 3] - 443 + 5 * C((f * PI) / 6)) * 0.00365 * k,
                )
              : q(t * stride, t * 0.105, 0),
            q(t * stride * 0.63 + 0.07, (angled ? -t : t) * 0.11, 0.45),
            q(0, (angled ? -t : t) * 0.1, 0.87),
          ],
          '#231933',
          0.159,
        );
        line(
          [q(-t * stride * 0.76, t * 0.3, 0.8), q(-0.1 - t * stride * 0.32, t * 0.235, 1.07), q(0, t * 0.18, 1.39)],
          '#231933',
          0.113,
        );
      }
      line([q(0, 0, 0.83), q(0, 0, 1.4)], '#231933', 0.42);
      let h = q(0, 0, 1.6);
      ellipse(h[0], h[1], 0.2, 0.21, '#231933');
      line([h, q(-0.39, -0.08, 1.45), q(-0.64, -0.08, 1.2)], '#231933', 0.135);
      const mask = sc.getImageData(0, 0, 660, 660);
      for (let i = 3; i < mask.data.length; i += 4) {
        if (!mask.data[i]) continue;
        const k = (i - 3) / 4;
        if (!stage.visible(cam.plane(u - 330 + (k % 660), v - 330 + Math.floor(k / 660)))) mask.data[i] = 0;
      }
      sc.putImageData(mask, 0, 0);
      ctx.resetTransform();
      ctx.globalAlpha = 0.62;
      ctx.drawImage(shapes, u - 330, v - 330);
    }
    const c = picture.getContext('2d');
    c.clearRect(0, 0, W, H);
    composite(
      c,
      [
        { depth: 0, draw: plate(floor) },
        { depth: 1, draw: shadow },
        { depth: 2, draw: actor },
        { depth: classic ? 3 : 0.5, draw: plate(back, 'vista') },
        ...(!classic ? [{ depth: 3, draw: plate(near, 'props') }] : []),
        { depth: 3.5, draw: drifting },
        { depth: 4, draw: plate(front, 'props') },
        { depth: 5, draw: (ctx) => ctx.drawImage(finish, 0, 0) },
      ],
      { frame: f, camera: cam },
    );
    const lens = out.getContext('2d'),
      zoom = 1.02 + (camera === 'top' ? 0.025 : 0.113) * (1 - C((PI * f) / 192)) * 0.5;
    lens.save();
    lens.translate(W * 0.38, H * 0.5);
    lens.scale(zoom, zoom);
    lens.drawImage(picture, -W * 0.38, -H * 0.5);
    lens.restore();
    return out;
  };
}
async function legacyWalk() {
  const views = {},
    inventory = {},
    tracks = [],
    sprites = {};
  for (let i = 1; i <= 8; i++) {
    let name = 'walk-0' + i,
      key = 'courier/v1/' + name;
    views[name] = { brief: 'Overhead walk ' + i };
    inventory[key] = { ref: name + '.png', status: 'approved' };
    sprites[key] = await loadImage(dir + '/' + inventory[key].ref);
  }
  const frames = 192;
  for (let f = 0; f < frames; f += 3) tracks.push([f, 'walk-0' + (1 + ((f / 3) % 8))]);
  const plan = plan2D({
    version: 1,
    order: {
      title: 'Crossing',
      fps: 24,
      events: [{ id: 'cross', notes: 'Cross the sunlit cloister.', frames, tracks: { courier: tracks } }],
    },
    bible: {
      cast: { courier: { identity: 'Westwind', revision: 'v1', views } },
      inventory,
      places: {},
      finish: 'Ink and cel',
    },
  });
  return { plan, sprites };
}
async function sequence() {
  const recipe = JSON.parse(readFileSync(process.argv[4], 'utf8')),
    plan = plan2D(recipe),
    sprites = {};
  if (
    recipe.order.fps !== 24 ||
    plan.events.length !== 1 ||
    plan.events[0].id !== 'cross' ||
    !plan.events[0].shots ||
    !plan.assetsReady
  )
    throw Error('Expected a covered Westwind cross order at 24 fps');
  const sheets = new Map();
  for (const asset of plan.assets) {
    if (asset.kind === 'pass') continue;
    const [file, index] = asset.ref.split('#');
    if (!file || file.startsWith('/') || file.includes('\\') || file.split('/').includes('..'))
      throw Error('Expected a relative artwork path');
    if (!sheets.has(file)) sheets.set(file, await loadImage(dir + '/' + file));
    let image = sheets.get(file);
    if (index !== undefined) {
      if (!/^[0-7]$/.test(index)) throw Error('Expected walk tile 0–7');
      const tile = createCanvas(384, 512);
      tile.getContext('2d').drawImage(image, 384 * (index % 4), 512 * Math.floor(index / 4), 384, 512, 0, 0, 384, 512);
      image = tile;
    }
    sprites[asset.key] = image;
  }
  return { plan, sprites, frames: recipe.order.events[0].frames };
}
const multi = mode === 'sequence',
  { plan, sprites, frames = 192 } = multi ? await sequence() : await legacyWalk();
const renderers = new Map();
function render(f) {
  const view = frameLayers(plan, 'cross', f),
    camera = multi ? view.camera : 'classic';
  if (!renderers.has(camera)) {
    if (!['classic', 'top', 'threeQuarter', 'profile'].includes(camera))
      throw Error('Unsupported Westwind camera ' + camera);
    renderers.set(
      camera,
      camera === 'profile'
        ? profileShot(createRequire(import.meta.url)('@napi-rs/canvas'), sprites)
        : courtyard(camera, plan, sprites),
    );
  }
  return renderers.get(camera)(f, view);
}
if (mode === 'proof') writeFileSync('Court.jpg', render(90).toBuffer('image/jpeg', 95));
else
  for (let f = 0; f < frames; f++) {
    const out = render(f);
    if (!process.stdout.write(out.toBuffer('image/jpeg', 96))) await once(process.stdout, 'drain');
  }
