import { strikeContact } from './strike-surface.js';
import { guard, sample, world } from './crossing.js';
import { hull, overlap } from './contact.js';
import { knee } from './groundfall.js';
const { sin, cos, min, max, PI } = Math;
const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (a, s) => a.map((v) => v * s);
const ease = (u) => {
  u = min(1, max(0, u));
  return u * u * (3 - 2 * u);
};
const yaw = ([x, y, z], a) => [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), z];
const pitch = ([x, y, z], a) => [x, y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)];
const around = (a, f) => (p) => add(a, f(sub(p, a)));
// First body capsule along the incoming arc. Guarded exchanges are handled separately.
export function bodyContact(a, b, previous) {
  // Tagged frames require a directional sweep. Never fall back to shaft damage.
  if (a.strike) {
    if (!previous || !a.strike.eligible) return;
    let first;
    for (const [l, h, r] of hull) {
      const hit = strikeContact(previous, a, b.p[l], b.p[h], r);
      if (hit && (!first || hit.s < first.s)) first = { ...hit, l, h };
    }
    return first;
  }
  // Untagged legacy poses keep the capsule used for solid clearance.
  for (const [l, h, r] of hull) {
    const hit = overlap(a.p.fistR, a.tip, b.p[l], b.p[h], r + 16);
    if (hit) return { ...hit, l, h };
  }
}
export function receive(b, t) {
  if (t <= 0) return b;
  const p = { ...b.p },
    root = p.pelvisHub;
  const beat = (start, rise, hold, fall) => ease((t - start) / rise) * (1 - ease((t - hold) / fall));
  const strike = beat(0, 0.105, 0.135, 0.205),
    catching = beat(0.155, 0.2, 0.405, 0.33);
  const head = beat(0.032, 0.104, 0.172, 0.2),
    legs = beat(0.05, 0.16, 0.35, 0.35);
  const reach = beat(0.018, 0.124, 0.19, 0.36);
  const step = ease((t - 0.074) / 0.195),
    follow = ease((t - 0.317) / 0.225);
  const shift = [-38 * legs, 155 * step + 155 * follow + 92 * legs + 52 * strike, -115 * legs];
  const turn = -0.52 * strike - 0.16 * catching,
    lean = 0.54 * strike - 0.31 * catching;
  const rotate = (q) => pitch(yaw(q, turn), lean);
  for (const k in p)
    if (!/^(knee|toe|heel|ankle)/.test(k)) {
      const v = sub(p[k], root);
      p[k] = add(add(root, shift), k.startsWith('hip') ? yaw(v, 0.32 * turn) : rotate(v));
    }
  p.headTop = around(p.headBase, (v) => pitch(v, 0.38 * (head - strike) - 0.17 * catching))(p.headTop);
  for (const s of ['L', 'R']) {
    const u = s === 'R' ? step : follow;
    for (const k of ['heel', 'toe', 'ankle']) p[k + s] = add(p[k + s], [0, 310 * u, 65 * sin(PI * u)]);
    p['knee' + s] = knee(p['hip' + s], p['ankle' + s], [s === 'L' ? 0.26 : -0.55, -1, 0], 441, 504);
    const move = around(p['shoulder' + s], (q) => pitch(q, (s === 'R' ? -0.18 : -0.1) * reach + 0.25 * catching));
    for (const k of ['elbow', 'wrist', 'fist']) p[k + s] = move(p[k + s]);
  }
  const arm = (q) => pitch(q, -0.18 * reach + 0.25 * catching);
  const vector = (q) => arm(rotate(q));
  const place = (x) => add(p.fistR, vector(sub(x, b.p.fistR)));
  return { p, tip: place(b.tip), butt: place(b.butt), normal: vector(b.normal), guardAxis: vector(b.guardAxis) };
}
export function bodyStrike(clips, { distance = 2350, stop = 0.075 } = {}) {
  if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(stop) || stop < 0)
    throw RangeError('Expected positive spacing and nonnegative hit stop');
  const target = world(guard(clips.sword, 0), [0, distance, 0], PI);
  const cut = (u) => sample(clips.greatsword, u);
  let at = 0;
  while (at <= 96 && !bodyContact(cut(at), target)) at += 0.025;
  if (at > 96) return null;
  let lo = max(0, at - 0.025);
  for (let i = 0; i < 20; i++) {
    const u = (lo + at) / 2;
    if (bodyContact(cut(u), target)) at = u;
    else lo = u;
  }
  const hit = bodyContact(cut(at), target);
  function pose(t) {
    const u = max(0, t - stop);
    const phase = t < 0 ? at * (1 + t) : at + (156 - at) * (0.23 * ease(u / 0.3) + 0.77 * ease((u - 0.18) / 0.88));
    return {
      a: cut(phase),
      b: receive(target, u),
      point: hit.x,
      state:
        t < -0.28
          ? 'Wind-up'
          : t < 0
            ? 'Cut'
            : t < stop
              ? 'Hit stop'
              : u < 0.18
                ? 'Recoil'
                : u < 0.42
                  ? 'Catch step'
                  : u < 1.06
                    ? 'Recover'
                    : 'Ready',
    };
  }
  return { at, hit, pose };
}

// One event per swing and target. Supply samples in chronological order in a
// common world frame. An explicit swing id also supports uninterrupted attacks.
export function resolveSwings(frames, target, swing = (f) => f.index ?? 0) {
  const events = [],
    seen = new Set();
  for (let i = 1; i < frames.length; i++) {
    const f = frames[i],
      id = swing(f, i);
    if (!f.strike?.eligible || seen.has(id)) continue;
    const b = typeof target === 'function' ? target(i) : target;
    const hit = bodyContact(f, b, frames[i - 1]);
    if (hit) {
      seen.add(id);
      events.push({ swing: id, frame: i, body: hit.l, point: hit.x, kind: hit.kind });
    }
  }
  return events;
}
