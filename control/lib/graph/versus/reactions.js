import { bodyStrike, receive } from './hit.js';
import { knee } from './groundfall.js';
const { sin, cos, PI, max, min } = Math;
const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]);
const sat = (x) => max(0, min(1, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const pitch = ([x, y, z], a) => [x, y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)];
const yaw = ([x, y, z], a) => [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), z];
export const reactions = {
  light: { stop: 0.025, label: 'Light' },
  medium: { stop: 0.05, label: 'Medium' },
  heavy: { stop: 0.075, label: 'Heavy' },
  launcher: { stop: 0.09, label: 'Launcher' },
  knockdown: { stop: 0.1, label: 'Knockdown' },
  finisher: { stop: 0.15, label: 'Finisher' },
};
// All distances are in mm. Feet use independent trajectories so the pelvis can
// drop into a landing or roll onto the floor without scaling the skeleton.
export function channels(t, id) {
  const rise = (a, d) => ease((t - a) / d),
    pulse = (a, d, h, r) => rise(a, d) * (1 - rise(h, r));
  let lift = 0,
    travel = 0,
    lean = 0,
    turn = 0,
    head = 0,
    arm = 0,
    fore = 0,
    fall = 0,
    open = 0;
  let feet = { L: [0, 0], R: [0, 0] };
  if (id === 'light' || id === 'medium') {
    const light = id === 'light',
      k = light ? 0.53 : 1;
    const snap = pulse(0, light ? 0.055 : 0.09, light ? 0.08 : 0.14, light ? 0.15 : 0.26);
    const sink = pulse(0.03, 0.11, 0.16, 0.26);
    lean = k * (0.36 * snap - 0.11 * pulse(0.16, 0.15, 0.32, 0.18));
    turn = -0.54 * snap * k;
    head = k * 0.27 * (pulse(0.03, 0.086, 0.16, 0.19) - snap);
    arm = -0.21 * k * snap;
    fore = 0.3 * k * snap;
    travel = 57 * k * sink;
    lift = -62 * k * k * sink;
  } else if (id === 'launcher') {
    const u = sat((t - 0.04) / 0.67),
      arc = 4 * u * (1 - u),
      land = pulse(0.67, 0.14, 0.84, 0.41);
    travel = 532 * ease(u) + 57 * land;
    lift = 705 * arc - 208 * land;
    lean = 0.79 * pulse(0, 0.12, 0.28, 0.47) - 0.57 * land;
    turn = -0.43 * arc;
    head = -0.25 * arc - 0.12 * land;
    arm = 0.68 * arc;
    fore = 0.37 * arc;
    feet = { L: [travel - 57 * land - 239 * arc, 948 * arc], R: [travel - 57 * land + 99 * arc, 790 * arc] };
  } else if (id === 'knockdown') {
    fall = pulse(0.095, 0.44, 0.91, 0.53);
    const drop = pulse(0.125, 0.4, 1.12, 0.61),
      sit = pulse(0.93, 0.34, 1.3, 0.36);
    const skid = rise(0.03, 0.48);
    travel = 817 * skid - 325 * rise(1.02, 0.38);
    lift = -804 * drop + 82 * pulse(0.525, 0.078, 0.608, 0.13) + 135 * sit;
    lean = 1.735 * fall + 0.38 * pulse(0, 0.095, 0.1, 0.24) - 0.57 * sit;
    turn = -0.21 * pulse(0, 0.105, 0.12, 0.23);
    head = -0.21 * fall;
    arm = 0.93 * fall;
    fore = -0.45 * fall + 0.1 * sit;
    open = -0.83 * sit;
    for (const s of ['L', 'R']) {
      const d = s === 'L' ? 174 : -339;
      const slide = rise(0.08, 0.43);
      feet[s] = [
        d * slide + (492 - d) * rise(s === 'R' ? 1.14 : 0.96, 0.4),
        49 * fall + (s === 'L' ? 205 : 303) * pulse(0.08, 0.22, 0.31, 0.23) + 65 * sit,
      ];
    }
  } else {
    const snap = pulse(0, 0.115, 0.33, 0.33),
      sink = rise(0.43, 0.31),
      bow = rise(0.74, 0.38);
    travel = 88 * snap + 118 * sink;
    lift = -65 * snap - 412 * sink;
    lean = 0.59 * snap - 0.18 * sink - 0.58 * bow;
    head = -0.21 * bow;
    turn = -0.54 * snap + 0.13 * bow;
    arm = -0.17 * snap + 0.58 * bow;
    fore = -0.3 * bow;
    feet.R = [302 * rise(0.22, 0.49), 87 * pulse(0.22, 0.22, 0.44, 0.3)];
  }
  return { lift, travel, lean, turn, head, arm, fore, fall, open, feet };
}
function response(f, t, id) {
  if (t <= 0) return f;
  if (id === 'heavy') return receive(f, t);
  return articulate(f, channels(t, id));
}
export function articulate(f, { lift, travel, lean, turn, head, arm, fore, fall, open, feet }) {
  const p = { ...f.p },
    o = f.p.pelvisHub,
    root = add(o, [0, travel, lift]);
  const rotate = (x) => pitch(yaw(x, turn), lean);
  for (const k in p) {
    const v = sub(f.p[k], o);
    p[k] = add(root, k.startsWith('hip') ? yaw(v, 0.32 * turn) : rotate(v));
  }
  p.headTop = add(p.headBase, pitch(sub(p.headTop, p.headBase), head));
  for (const s of ['L', 'R']) {
    const [y, z] = feet[s];
    for (const k of ['heel', 'toe', 'ankle']) p[k + s] = add(f.p[k + s], [0, y, z]);
    p['knee' + s] = knee(p['hip' + s], p['ankle' + s], [s === 'L' ? 0.26 : -0.55, -1, fall * 0.28], 441, 504);
    const e = add(p['shoulder' + s], pitch(sub(p['elbow' + s], p['shoulder' + s]), arm));
    for (const k of ['wrist', 'fist'])
      p[k + s] = add(e, yaw(pitch(sub(p[k + s], p['elbow' + s]), fore), s === 'R' ? open : -open));
    p['elbow' + s] = e;
  }
  const vec = (v) => yaw(pitch(rotate(v), fore), open),
    place = (x) => add(p.fistR, vec(sub(x, f.p.fistR)));
  return { p, tip: place(f.tip), butt: place(f.butt), normal: vec(f.normal), guardAxis: vec(f.guardAxis) };
}
// Readable beats relative to release from hit stop. These are animation
// markers. Combat cancel windows can be authored independently.
const beats = {
  light: [
    [0.1, 'Flinch'],
    [0.42, 'Settle'],
  ],
  medium: [
    [0.16, 'Stagger'],
    [0.5, 'Recover'],
  ],
  heavy: [
    [0.18, 'Recoil'],
    [0.42, 'Catch step'],
    [0.735, 'Recover'],
  ],
  launcher: [
    [0.04, 'Lift'],
    [0.71, 'Airborne'],
    [0.84, 'Landing'],
    [1.25, 'Recover'],
  ],
  knockdown: [
    [0.525, 'Fall'],
    [0.91, 'Down'],
    [1.73, 'Get up'],
  ],
  finisher: [
    [0.43, 'Recoil'],
    [0.74, 'Buckle'],
    [1.12, 'Bow'],
    [Infinity, 'Defeated'],
  ],
};
export function reactionStudy(clips) {
  const source = bodyStrike(clips, { stop: 0 }),
    target = source.pose(0).b;
  function pose(id, t) {
    if (!Object.hasOwn(reactions, id) || !Number.isFinite(t) || t < -1) throw RangeError('Invalid reaction or time');
    const u = t - reactions[id].stop,
      r = source.pose(t < 0 ? t : max(0, u));
    const b = response(target, u, id);
    const state = t < 0 ? r.state : u < 0 ? 'Hit stop' : (beats[id].find(([end]) => u < end)?.[1] ?? 'Ready');
    return { ...r, b, state };
  }
  return { pose, hit: source.hit };
}
