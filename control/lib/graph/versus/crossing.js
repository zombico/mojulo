import { knee } from './groundfall.js';
import { overlap } from './contact.js';
const { sin, cos, PI, max, min, hypot } = Math;
const sub = (a, b) => a.map((v, i) => v - b[i]),
  add = (a, b) => a.map((v, i) => v + b[i]),
  mul = (a, t) => a.map((v) => v * t);
const mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  unit = (a) => mul(a, 1 / hypot(...a));
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0),
  cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const ramp = (x) => min(1, max(0, x)),
  ease = (x) => ramp(x) ** 2 * (3 - 2 * ramp(x));
const turn = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
export function sample(clip, t) {
  const n = ramp(t / 156) * (clip.length - 1),
    l = clip[Math.floor(n)],
    h = clip[Math.ceil(n)],
    u = n % 1;
  const v = (k) => mix(l[k], h[k], u),
    p = Object.fromEntries(Object.keys(l.p).map((k) => [k, mix(l.p[k], h.p[k], u)]));
  const strike =
    l.strike && h.strike
      ? {
          ...l.strike,
          point: mix(l.strike.point, h.strike.point, u),
          direction: unit(mix(l.strike.direction, h.strike.direction, u)),
          eligible: l.strike.side === h.strike.side && l.strike.eligible && h.strike.eligible,
        }
      : undefined;
  return {
    ...(strike ? { strike } : {}),
    p,
    tip: v('tip'),
    butt: v('butt'),
    normal: v('normal'),
    guardAxis: v('guardAxis'),
  };
}
export function world(f, offset, angle) {
  const place = (x) => add(turn(x, angle), offset);
  const strike = f.strike
    ? { ...f.strike, point: place(f.strike.point), direction: turn(f.strike.direction, angle) }
    : undefined;
  return {
    ...(strike ? { strike } : {}),
    p: Object.fromEntries(Object.entries(f.p).map(([k, v]) => [k, place(v)])),
    tip: place(f.tip),
    butt: place(f.butt),
    normal: turn(f.normal, angle),
    guardAxis: turn(f.guardAxis, angle),
  };
}
export function guard(clip, u, s = 0, yielding = 0) {
  const f = sample(clip, 0),
    p = f.p;
  const twist = u * (0.36 + 0.2 * s),
    rot = (x) => add(p.pelvisHub, turn(sub(x, p.pelvisHub), twist));
  for (const k of ['navel', 'neckHub', 'headBase', 'headTop', 'shoulderL', 'shoulderR', 'elbowL', 'wristL', 'fistL'])
    if (p[k]) p[k] = rot(p[k]);
  const shift = [0, 38 * u - 66 * u * yielding, -u * (64 + 32 * yielding)];
  for (const key in p) if (!/^(toe|ankle|heel|knee)/.test(key)) p[key] = add(p[key], shift);
  for (const side of ['L', 'R'])
    p['knee' + side] = knee(p['hip' + side], p['ankle' + side], [side === 'L' ? -0.26 : 0.55, 1, 0], 441, 504);
  const a = p.shoulderR,
    target = mix(p.fistR, [140 + 158 * s, 534 - 65 * s - 95 * yielding, 1080 + 154 * s - 72 * yielding], u);
  const ray = sub(target, a),
    b = (p.fistR = add(a, mul(unit(ray), min(646, hypot(...ray)))));
  const e = (p.elbowR = knee(a, b, [0.88, -0.23, -1], 306, 351));
  p.wristR = mix(e, b, 270 / 351);
  const axis = unit(mix(unit(sub(f.tip, clip[0].p.fistR)), [-0.52 + 0.28 * s, 0.36 - 0.1 * s, 0.83], u));
  const normal = unit(cross(sub(b, e), axis));
  return { p, normal, guardAxis: cross(normal, axis), tip: add(b, mul(axis, 830)), butt: add(b, mul(axis, -115)) };
}
export function contact(a, b) {
  const seg = (f) => [mix(f.p.fistR, f.tip, 0.13), f.tip];
  const hit = overlap(...seg(a), ...seg(b), Infinity);
  return { gap: hypot(...sub(hit.x, hit.y)), point: mix(hit.x, hit.y, 0.5), A: hit.s, B: hit.t };
}
// On a parry, lead the return with the elbow instead of replaying the wind-up.
function withdraw(clip, at, elapsed) {
  const recoil = ease(elapsed / 0.21),
    home = ease((elapsed - 0.19) / 0.94);
  const frame = sample(clip, (at - 3.4 * recoil) * (1 - home)),
    p = frame.p;
  const from = sample(clip, at - 3.4 * recoil),
    rest = clip[0];
  const aim = (g, a, b) => unit(sub(g.p[b], g.p[a]));
  const upper = unit(
    mix(aim(from, 'shoulderR', 'elbowR'), aim(rest, 'shoulderR', 'elbowR'), ease((elapsed - 0.15) / 0.57)),
  );
  const fore = unit(mix(aim(from, 'elbowR', 'fistR'), aim(rest, 'elbowR', 'fistR'), ease((elapsed - 0.23) / 0.65)));
  const e = (p.elbowR = add(p.shoulderR, mul(upper, 306)));
  p.wristR = add(e, mul(fore, 270));
  const fist = (p.fistR = add(e, mul(fore, 351)));
  const z = unit(
    mix(unit(sub(from.tip, from.p.fistR)), unit(sub(rest.tip, rest.p.fistR)), ease((elapsed - 0.28) / 0.69)),
  );
  const normal = unit(cross(fore, z));
  return { p, tip: add(fist, mul(z, 830)), butt: add(fist, mul(z, -115)), normal, guardAxis: cross(normal, z) };
}
export const drills = {
  parry: { weapon: 'sword', line: -0.62, stop: 0.065 },
  deflect: { weapon: 'katana', line: -0.2, stop: 0.033 },
  bind: { weapon: 'greatsword', line: -0.12, stop: 0.08 },
};
const thickness = 32;
function steer(f, angle) {
  const o = f.p.pelvisHub,
    place = (p) => add(o, turn(sub(p, o), angle));
  const p = { ...f.p };
  for (const k in p) if (!/^(pelvis|toe|heel|knee|hip|ankle)/.test(k)) p[k] = place(p[k]);
  return {
    p,
    guardAxis: turn(f.guardAxis, angle),
    normal: turn(f.normal, angle),
    butt: place(f.butt),
    tip: place(f.tip),
  };
}
function impact(path) {
  let t = 0,
    last = path(0);
  while (t < 1) {
    const next = path(min(1, t + 0.01)),
      step = max(
        1,
        Math.ceil(
          max(
            ...['a', 'b'].flatMap((k) => [
              hypot(...sub(last[k].tip, next[k].tip)),
              hypot(...sub(last[k].p.fistR, next[k].p.fistR)),
            ]),
          ) / 6,
        ),
      );
    for (let i = 1; i <= step; i++) {
      let hi = min(1, t + (0.01 * i) / step),
        lo = t + (0.01 * (i - 1)) / step;
      const row = path(hi);
      if (contact(row.a, row.b).gap > thickness) continue;
      for (let k = 0; k < 18; k++) {
        const m = (lo + hi) * 0.5,
          v = path(m);
        if (contact(v.a, v.b).gap > thickness) lo = m;
        else hi = m;
      }
      return path(hi);
    }
    last = next;
    t += 0.01;
  }
  return null;
}
export function exchange(clips, kind, { gap = kind === 'bind' ? 2460 : 2200 } = {}) {
  if (!Object.hasOwn(drills, kind) || !Number.isFinite(gap) || gap <= 0)
    throw new RangeError('Invalid drill or spacing');
  const cfg = drills[kind],
    clip = clips[cfg.weapon];
  const def = (u, s, y = 0) => world(guard(clips.sword, u, s, y), [0, gap, 0], PI);
  const advance = (u) => {
    const phase = 86 * u;
    return { phase, a: sample(clip, phase), b: def(ease((phase - 38) / 36), cfg.line) };
  };
  const hit = impact(advance);
  if (!hit) return null;
  // Contact is the time origin. All other times are seconds and lengths are mm.
  const at = hit.phase,
    first = contact(hit.a, hit.b);
  const make = (a, b, state) => ({ a, b, state, ...contact(a, b) });
  // The constraint moves along both edges. Search a local branch of the contact surface.
  function lock(u) {
    const pressure = ease(u) * 0.72 + 0.13 * sin(2 * PI * u) ** 2;
    const a = sample(clip, at + 1.62 * pressure);
    let lo = -0.44,
      hi = -0.065;
    for (let j = 0; j < 18; j++) {
      const m = (lo + hi) / 2,
        b = def(1, m, 0.58 * pressure);
      const h = contact(a, b);
      if (h.gap > thickness) lo = m;
      else hi = m;
    }
    const s = (lo + hi) * 0.5;
    if (Math.abs(contact(a, def(1, s, 0.58 * pressure)).gap - thickness) > 0.01)
      throw new RangeError('Bind outside guard reach');
    return { ...make(a, def(1, s, 0.58 * pressure), 'Bind'), s, t: at + 1.62 * pressure };
  }
  const end = kind === 'bind' ? lock(1) : null;
  const hold = cfg.stop,
    release = hold + (end ? 0.95 : 0),
    duration = release + 1.2;
  function pose(t) {
    if (t < 0) {
      const f = advance(((1 + t) * at) / 86);
      return make(f.a, f.b, t < -0.38 ? 'Load' : 'Cut');
    }
    if (t < hold) return make(hit.a, hit.b, kind === 'parry' ? 'Parry' : kind === 'bind' ? 'Catch' : 'Glance');
    if (t < release) return lock((t - hold) / 0.95);
    const elapsed = t - release;
    let a, b;
    if (kind === 'parry') {
      const q = ease(elapsed / 0.24);
      a = withdraw(clip, at, elapsed);
      b = def(1 - ease((elapsed - 0.28) / 0.73), cfg.line - 0.055 * q, 0.12 * q);
    } else {
      const start = end?.t ?? at,
        base = end?.s ?? cfg.line;
      const push = ease(elapsed / 0.21),
        reset = ease((elapsed - 0.45) / 0.65);
      const angle = (end ? 0.21 : -0.32) * push * (1 - reset);
      const phase = start + (156 - start) * (0.21 * ease(elapsed / 0.41) + 0.79 * ease((elapsed - 0.26) / 0.9));
      a = steer(sample(clip, phase), angle);
      b = def(1 - ease((elapsed - 0.42) / 0.68), base + (end ? -0.29 : 0.4) * push, (end ? 0.4176 : 0) + 0.45 * push);
    }
    return make(
      a,
      b,
      elapsed < 0.31
        ? end
          ? 'Break'
          : kind === 'parry'
            ? 'Rebound'
            : 'Deflect'
        : elapsed < 1.13
          ? 'Recovery'
          : 'Guard',
    );
  }
  return { pose, duration, first, at, release, weapon: cfg.weapon };
}
