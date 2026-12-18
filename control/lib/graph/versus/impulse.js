import { exchange, contact } from './crossing.js';
import { resistance } from './pressure.js';
import { knee } from './groundfall.js';
const { hypot, cos, sin, exp, min, max, PI } = Math;
const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  mul = (a, s) => a.map((x) => x * s);
const mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  sat = (x) => min(1, max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const yaw = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
const pitch = ([x, y, z], a) => [x, y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)];
// Motion tuning uses millimetres, radians and seconds. A guard opening has its
// own silhouette budget so a body strike can carry the larger displacement.
const standard = { cap: 1.65, settle: 0.79, back: 95, drop: 115, lean: 0.26, upper: -0.14, lower: 0.13 };
const previous = {
  brace: 0.12,
  turn: 0.42,
  step: 490,
  hold: 0.46,
  motion: { ...standard, settle: 1.14, drop: 180, lean: 0.43, upper: 0.18, lower: -0.45 },
};
export const responses = {
  baseline: { brace: 0.8, turn: 0, step: 0, hold: 1.03 },
  absorb: { brace: 0.88, turn: 0.18, step: 0, hold: 1.03 },
  rotate: { brace: 0.68, turn: 0.84, step: 0, hold: 0.38 },
  step: { brace: 0.43, turn: 0.22, step: 365, hold: 0.64 },
  break: {
    brace: 0.12,
    turn: 0.31,
    step: 146,
    hold: 0.28,
    motion: { cap: 1.06, settle: 0.57, back: 51, drop: 62, lean: 0.21, upper: 0.14, lower: -0.21 },
  },
};
// Segment mass fractions for a gameplay balance cue. Excludes equipment.
export function balance(p) {
  let c = [0, 0, 0];
  for (const [a, b, w] of [
    ['pelvisHub', 'neckHub', 0.5],
    ['headBase', 'headTop', 0.08],
    ...['L', 'R'].flatMap((s) => [
      ['hip' + s, 'knee' + s, 0.1],
      ['knee' + s, 'ankle' + s, 0.06],
      ['shoulder' + s, 'fist' + s, 0.05],
    ]),
  ])
    c = add(c, mul(mix(p[a], p[b], 0.5), w));
  const mid = (s) => mix(p['toe' + s], p['heel' + s], 0.5);
  const rear = p.toeR[2] > 1 ? 0 : p.toeL[2] > 1 ? 1 : sat((c[1] - mid('L')[1]) / (mid('R')[1] - mid('L')[1]));
  return { c, rear };
}
export function transmission(clips, { effectiveMass = 3.2, mass = 77, legacyBreak = false } = {}) {
  if (![effectiveMass, mass].every((x) => Number.isFinite(x) && x > 0)) throw RangeError('Invalid mass');
  const d = exchange(clips, 'bind'),
    hit = d.pose(0),
    at = (f) => mix(f.p.fistR, f.tip, 0.13 + 0.87 * hit.A);
  const velocity = mul(sub(at(hit.a), at(d.pose(-1 / 480).a)), 0.48);
  const incoming = hypot(...velocity) * effectiveMass;
  function pose(id, t) {
    const cfg = id === 'break' && legacyBreak ? previous : responses[id];
    const motion = cfg.motion ?? standard,
      original = id === 'baseline';
    const J = original ? 0 : incoming * (id === 'rotate' ? 0.36 : 0.92);
    const gain = min(motion.cap, (J / resistance({ mass, brace: cfg.brace })) * 3.9);
    const clock = t <= 0.08 ? t : t < cfg.hold ? 0.08 + (0.95 * (t - 0.08)) / (cfg.hold - 0.08) : 1.03 + t - cfg.hold;
    const r = d.pose(min(clock, d.duration));
    const residual = t < 0 ? 0 : J * exp(-t * (3 + cfg.brace * 4));
    const out = (b) => ({
      a: r.a,
      b,
      ...contact(r.a, b),
      ...balance(b.p),
      residual,
      state: !original && t > 0 && t < cfg.hold ? id : r.state,
    });
    if (t <= 0 || original) return out(r.b);
    const p = { ...r.b.p },
      base = p.pelvisHub;
    const pulse = (lag, rise) => ease((t - lag) / rise) * (1 - ease((t - cfg.hold - 0.06) / motion.settle));
    const hip = pulse(0.055, 0.27),
      body = pulse(0.022, 0.21),
      arm = pulse(0, 0.14);
    const travel = cfg.step * min(1, gain);
    const rear = ease((t - 0.065) / 0.23),
      front = ease((t - 0.4) / 0.31);
    const shift = [0, travel * (0.5 * rear + 0.5 * front) + gain * motion.back * hip, -gain * motion.drop * hip];
    const lean = motion.lean * gain * body,
      twist = cfg.turn * body * min(1, gain * 2.3);
    const rot = (x) => pitch(yaw(x, twist + 0.1 * arm * gain), lean);
    for (const k in p)
      if (!/^(toe|heel|ankle|knee)/.test(k)) {
        const q = sub(p[k], base);
        p[k] = add(add(base, shift), /^hip/.test(k) ? yaw(q, twist * 0.32) : rot(q));
      }
    for (const s of ['L', 'R']) {
      const u = s === 'R' ? rear : front;
      for (const k of ['heel', 'toe', 'ankle']) p[k + s] = add(p[k + s], [0, travel * u, travel * 0.23 * sin(PI * u)]);
      p['knee' + s] = knee(p['hip' + s], p['ankle' + s], [s === 'L' ? 0.26 : -0.55, -1, 0], 441, 504);
    }
    // Compress the upper arm around its shoulder. The forearm carries the entire grip.
    const upper = motion.upper * gain * arm,
      lower = motion.lower * gain * arm;
    const elbow = add(p.shoulderR, pitch(sub(p.elbowR, p.shoulderR), upper));
    const map = (x) => add(elbow, pitch(sub(x, p.elbowR), lower));
    const b = { p };
    for (const k of ['tip', 'butt']) b[k] = map(add(add(base, shift), rot(sub(r.b[k], base))));
    for (const k of ['normal', 'guardAxis']) b[k] = pitch(rot(r.b[k]), lower);
    p.wristR = map(p.wristR);
    p.fistR = map(p.fistR);
    p.elbowR = elbow;
    return out(b);
  }
  return { pose, incoming, velocity };
}
