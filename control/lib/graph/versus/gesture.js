import { knee } from './groundfall.js';
import { gripPose } from './grip.js';
import { slashPlan } from './slash.js';
const { sin, cos, sqrt, hypot, min, max, PI } = Math;
const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  mul = (a, t) => a.map((x) => x * t),
  mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  unit = (a) => mul(a, 1 / hypot(...a));
const clamp = (x) => min(1, max(0, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const turn = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
const axis = (a, w) => [sin(a) * sin(w), cos(a), sin(a) * cos(w)];
function measure(p, tip) {
  // A weighted segment estimate for pose review. Includes the shield and sword.
  let mass = 0,
    c = [0, 0, 0];
  function point(q, w) {
    mass += w;
    c = add(c, mul(q, w));
  }
  point(mix(p.pelvisHub, p.neckHub, 0.46), 48);
  point(mix(p.headBase, p.headTop, 0.5), 8);
  for (const s of ['L', 'R']) {
    for (const [a, b, w] of [
      ['hip', 'knee', 10],
      ['knee', 'ankle', 5],
      ['ankle', 'toe', 1],
      ['shoulder', 'elbow', 3],
      ['elbow', 'fist', 2],
    ])
      point(mix(p[a + s], p[b + s], 0.45), w);
  }
  point(p.fistL, 3);
  point(mix(p.fistR, tip, 0.32), 2);
  c = mul(c, 1 / mass);
  const front = mix(p.toeL, p.heelL, 0.42),
    rear = mix(p.toeR, p.heelR, 0.42);
  let load = clamp((c[1] - rear[1]) / (front[1] - rear[1]));
  if (p.toeL[2] > 1) load = 0;
  if (p.toeR[2] > 1) load = 1;
  return { p, tip, c, load };
}
export function slashStudy(pair, steps = 156) {
  // Out-of-range defender leaves the original swing uninterrupted.
  const source = slashPlan(pair, { art: 'freestyle', range: 2000 })[0]
    .states.slice(0, 40)
    .map((row) => row[0]);
  const origin = [0, 1775, 0];
  function original(t) {
    const l = source[Math.floor(t)],
      r = source[Math.ceil(t)];
    const p = Object.fromEntries(Object.keys(l.p).map((k) => [k, add(origin, mix(l.p[k], r.p[k], t % 1))]));
    const blade = unit(sub(add(origin, mix(l.tip, r.tip, t % 1)), p.fistR));
    return measure(p, add(p.fistR, mul(blade, 830)));
  }
  const rest = original(0),
    base = rest.p;
  function sample(t, level) {
    const ref = original(t);
    function finishPose(q) {
      const grip = gripPose(q, t, level);
      return { ...measure(q, grip.tip), ...grip };
    }
    if (!level) {
      // If support changes inside a source interval, land before lifting the other foot.
      if (ref.p.toeL[2] > 0 && ref.p.toeR[2] > 0) {
        const l = source[Math.floor(t)].p,
          r = source[Math.ceil(t)].p;
        for (const s of ['L', 'R']) {
          const w = clamp(2 * (t % 1) - (l['toe' + s][2] === 0 ? 1 : 0));
          for (const name of ['toe', 'heel']) ref.p[name + s] = add(origin, mix(l[name + s], r[name + s], w));
        }
      }
      for (const s of ['L', 'R']) {
        const q = ref.p,
          toe = q['toe' + s],
          heel = (q['ankle' + s] = q['heel' + s] = add(toe, mul(unit(sub(q['heel' + s], toe)), 135)));
      }
      const q = ref.p,
        drop = max(
          0,
          ...['L', 'R'].map((s) => {
            const [x, y, z] = sub(q['hip' + s], q['heel' + s]);
            return z - sqrt(944 ** 2 - x * x - y * y);
          }),
        );
      for (const k in q) if (!/^(ankle|toe|heel)/.test(k)) q[k][2] -= drop;
      for (const s of ['L', 'R']) {
        const heel = q['heel' + s];
        q['knee' + s] = knee(q['hip' + s], heel, [s === 'R' ? 0.55 : -0.26, 1, 0], 441, 504);
      }
      return finishPose(ref.p);
    }
    const ex = level === 3 ? 1 : 0,
      p = {},
      ramp = (a, b) => ease((t - a) / (b - a)),
      pulse = (a, b, c, d) => ramp(a, b) - ramp(c, d);
    const gather = pulse(0, 10, 11, 19),
      drive = pulse(11, 22, 25, 33),
      step = pulse(11, 17, 33, 37.5);
    const hip = pulse(10, 18, 25, 36),
      chest = pulse(13, 20, 26, 37),
      reach = pulse(16, 20, 22, 32);
    const yaw = -0.24 - (0.21 + 0.19 * ex) * gather + (0.58 + 0.24 * ex) * hip;
    const settle = pulse(28, 33, 35, 39);
    const offset = [
      38 * gather - 51 * drive + 33 * settle,
      -(126 + 46 * ex) * gather + (192 + 62 * ex) * drive - 124 * settle,
      0,
    ];
    const lift = sin(PI * step) ** 2;
    let z = 924 - 88 * settle - (108 + 57 * ex) * gather - (62 + 44 * ex) * drive - 45 * pulse(21, 25, 26, 33);
    for (const s of ['L', 'R']) {
      const sign = s === 'R' ? 1 : -1;
      const toe = s === 'L' ? add(base.toeL, [-26 * step, (154 + 52 * ex) * step, 79 * lift]) : base.toeR;
      const pivot = s === 'R' ? hip : 0,
        foot = turn(sub(base.heelL, base.toeL), s === 'R' ? -0.43 + 0.63 * pivot : 0.1 * step);
      const heel = s === 'R' ? add(toe, turn(sub(base.heelR, base.toeR), 0.66 * pivot)) : add(toe, foot);
      if (s === 'R') {
        heel[2] += 46 * pivot;
        const scale = sqrt((135 ** 2 - heel[2] ** 2) / ((heel[0] - toe[0]) ** 2 + (heel[1] - toe[1]) ** 2));
        for (let j = 0; j < 2; j++) heel[j] = toe[j] + (heel[j] - toe[j]) * scale;
      }
      p['toe' + s] = toe;
      p['heel' + s] = heel;
      p['ankle' + s] = heel;
      const h = add(offset, turn([sign * 91.67, 0, 0], yaw));
      z = min(z, heel[2] + sqrt(941 ** 2 - (h[0] - heel[0]) ** 2 - (h[1] - heel[1]) ** 2));
      p['hip' + s] = h;
    }
    p.pelvisHub = [offset[0], offset[1], z];
    for (const s of ['L', 'R']) {
      p['hip' + s][2] = z;
      p['knee' + s] = knee(p['hip' + s], p['ankle' + s], [s === 'R' ? 0.55 : -0.26, 1, 0], 441, 504);
    }
    if (level === 1) {
      const delta = sub(p.pelvisHub, ref.p.pelvisHub);
      for (const k in ref.p) if (!p[k]) p[k] = add(ref.p[k], delta);
      return finishPose(p);
    }
    const coil = pulse(1, 12, 13, 20),
      finish = pulse(18, 24, 26, 37);
    const twist = -0.29 - (0.57 + 0.32 * ex) * coil + (0.99 + 0.29 * ex) * chest;
    const lean = 0.27 - (0.32 + 0.24 * ex) * coil + (0.25 + 0.28 * ex) * finish + 0.1 * reach;
    const bend = (39 + 38 * ex) * coil - (42 + 40 * ex) * finish;
    p.navel = add(p.pelvisHub, mul(unit([bend * 0.25, 243 * sin(lean * 0.65), 243 * cos(lean * 0.65)]), 243));
    p.neckHub = add(p.navel, mul(unit([bend * 0.75, 302 * sin(lean), 302 * cos(lean)]), 302));
    p.headBase = add(p.neckHub, [0, 14, 52]);
    p.headTop = add(p.headBase, mul(unit([0, 47 + 28 * finish, 227]), 232));
    const center = mix(p.navel, p.neckHub, 0.75),
      roll = 0.06 + 0.32 * coil - 0.32 * finish;
    for (const [s, sign] of [
      ['L', -1],
      ['R', 1],
    ])
      p['shoulder' + s] = add(center, turn(mul([182 * cos(roll), 0, 182 * sin(roll)], sign), twist));
    return finishPose(p);
  }
  return [0, 1, 2, 3].map((k) => Array.from({ length: steps + 1 }, (_, i) => sample((i * 39) / steps, k)));
}
