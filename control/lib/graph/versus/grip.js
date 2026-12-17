import { forearmFrame } from '../vajra/forearm.js';
// Sword and shield, millimetres, +Y forward. Grip pose samples are unit directions,
// not joint positions. Each limb is rebuilt at its rest length after interpolation.
import { RIG_LIMITS } from './versus-rig.js';
import { FIG_LIMITS } from './versus-figure.js';
const { sin, cos, acos, atan2, hypot, min, max, PI } = Math,
  rad = PI / 180;
const sub = (a, b) => a.map((x, i) => x - b[i]),
  add = (a, b) => a.map((x, i) => x + b[i]),
  mul = (v, t) => v.map((x) => x * t),
  unit = (a) => mul(a, 1 / hypot(...a));
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const perp = (a, n) => unit(sub(a, mul(n, dot(n, a))));
function curve(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[Math.max(i - 1, 0)],
    b = keys[i],
    c = keys[i + 1],
    d = keys[Math.min(i + 2, keys.length - 1)];
  const span = c[0] - b[0],
    u = (t - b[0]) / span;
  return b.slice(1).map((x, j) => {
    j++;
    const v = ((c[j] - a[j]) * span) / (c[0] - a[0]),
      w = ((d[j] - b[j]) * span) / (d[0] - b[0]);
    return x + u * (1 - u) ** 2 * v + u * u * ((3 - 2 * u) * (c[j] - x) - (1 - u) * w);
  });
}
// Time, upper arm, forearm, axial roll (degrees), shaft angle off the forearm.
// The thumb carries the guard through the cut. The pommel stays on the little finger side.
const guard = [0.62, -0.45, -0.7, -0.1, 0.98, -0.1, 0, 71];
const sword = [
  [0, ...guard],
  [3, ...guard],
  [8, 0.72, -0.47, -0.7, 0.24, 0.76, 0.61, 4, 57],
  [13, 0.92, -0.23, -0.35, 0.21, 0.03, 0.98, 12, 56],
  [16, 0.94, 0.13, -0.38, 0.28, 0.21, 0.94, 12, 58],
  [18, 0.65, 0.68, -0.32, 0.04, 0.91, 0.45, 5, 52],
  [19.5, 0.22, 0.85, -0.5, -0.25, 0.9, -0.23, 12, 43],
  [20.5, 0.04, 0.9, -0.41, -0.45, 0.77, -0.52, 24, 42],
  [22, 0.12, 0.86, -0.52, -0.57, 0.42, -0.75, 42, 43],
  [25, -0.14, 0.89, -0.39, -0.78, 0.29, -0.71, 53, 47],
  [28, 0.28, 0.74, -0.56, -0.72, 0.31, -0.68, 51, 48],
  [32, 0.76, -0.19, -0.71, -0.39, 0.74, -0.49, 32, 52],
  [35, 0.72, -0.37, -0.76, -0.14, 0.98, -0.16, 12, 60],
  [39, ...guard],
  [42, ...guard],
];
const off = [-0.66, -0.38, -0.76, -0.22, 0.94, 0.18];
const shield = [
  [0, ...off],
  [4, ...off],
  [12, -0.82, 0.18, -0.64, -0.24, 0.94, 0.22],
  [16, -0.86, 0.25, -0.52, -0.34, 0.92, 0.18],
  [19, -0.89, -0.15, -0.62, -0.56, 0.8, 0.3],
  [24, -0.85, -0.42, -0.62, -0.57, 0.79, 0.24],
  [29, -0.85, -0.42, -0.62, -0.5, 0.83, 0.18],
  [35, ...off],
  [39, ...off],
];
function arm(p, s, v) {
  const spine = sub(p.neckHub, p.pelvisHub),
    lean = atan2(spine[1], spine[2]);
  let u = unit(v.slice(0, 3)),
    f = unit(v.slice(3, 6));
  const minPitch = (RIG_LIMITS.shoulder + 1) * rad - lean;
  if (atan2(u[1], -u[2]) < minPitch) {
    const r = hypot(u[1], u[2]);
    u = [u[0], r * sin(minPitch), -r * cos(minPitch)];
  }
  const cap = FIG_LIMITS.elbow * rad;
  if (dot(u, f) < cos(cap)) f = add(mul(u, cos(cap)), mul(perp(f, u), sin(cap)));
  const e = (p['elbow' + s] = add(p['shoulder' + s], mul(u, 306)));
  p['wrist' + s] = add(e, mul(f, 270));
  p['fist' + s] = add(e, mul(f, 351));
  return f;
}
export function gripPose(p, t, level, tuning = null) {
  const time = level < 2 ? t + 1.2 * sin((PI * t) / 39) : t;
  const v = curve(sword, time);
  if (level === 3) v[4] -= 0.33 * Math.max(0, 1 - ((t - 13) / 6) ** 2) ** 2;
  if (tuning) {
    for (let i = 0; i < 7; i++) v[i] = guard[i] + (v[i] - guard[i]) * tuning.arc;
    v[7] += tuning.pitch;
  }
  const f = arm(p, 'R', v),
    l = arm(p, 'L', curve(shield, time));
  const frame = forearmFrame({
    bindForward: guard.slice(3, 6),
    bindThumb: [0.4, 0.1, 0.91],
    elbow: p.elbowR,
    wrist: p.wristR,
    rollDegrees: v[6],
    limits: [-35, 58],
  });
  const palm = frame.thumb,
    angle = max(tuning ? 45 : 42, min(75, v[7])) * rad;
  const axis = add(mul(f, cos(angle)), mul(palm, sin(angle)));
  const normal = frame.normal;
  const tip = add(p.fistR, mul(axis, 830)),
    butt = add(p.fistR, mul(axis, -115));
  const guardAxis = cross(normal, axis);
  const shieldAxis = unit(add(l, [-0.25, 0.45, 0]));
  return { tip, butt, normal, guardAxis, shieldAxis, thumb: palm, roll: frame.roll };
}
