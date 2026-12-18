import { separate } from './contact.js';
import { groundfall, knee } from './groundfall.js';
const add = (a, b) => a.map((x, j) => x + b[j]),
  sub = (a, b) => a.map((x, j) => x - b[j]),
  mul = (a, t) => a.map((x) => x * t);
const mag = (a) => Math.hypot(...a),
  dot = (a, b) => a.reduce((v, x, j) => v + x * b[j], 0);
const blend = (a, b, t) => add(a, mul(sub(b, a), t)),
  clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const rotate = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + x * Math.sin(a), z];
const transform = (p, f) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, f(v, k)]));
const sides = ['L', 'R'];
const strike = {
  jab: 'fistL',
  cross: 'fistR',
  'peek-jab': 'fistL',
  'lead-hook': 'fistL',
  'kizami-zuki': 'fistL',
  chasse: 'toeL',
  'gyaku-zuki': 'fistR',
  'mawashi-geri': 'toeL',
  teep: 'toeL',
  'body-blow': 'fistR',
  elbow: 'elbowL',
  haymaker: 'fistR',
  'palm-strike': 'fistL',
  martelo: 'toeL',
  'crane-kick': 'toeL',
  'meia-lua': 'toeR',
};
const arc = { 'lead-hook': 1, haymaker: -1, 'mawashi-geri': 1, martelo: 1 };
function swing(p, id, u) {
  const factor = arc[id];
  if (!factor) return p;
  const key = strike[id],
    side = key.at(-1),
    arm = key.startsWith('fist');
  const base = p[(arm ? 'shoulder' : 'hip') + side],
    a = factor * 0.88 * Math.sin((27 - u) * 0.19) * ease((14 - Math.abs(27 - u)) / 8);
  return transform(p, (v, k) =>
    k.endsWith(side) && (arm ? /^(elbow|wrist|fist)/ : /^(ankle|toe|heel|knee)/).test(k)
      ? add(base, rotate(sub(v, base), a))
      : v,
  );
}
// Two separate world-space steps. A foot remains at its old anchor until its own toe-off.
export function transfer(a, b, t, first) {
  const w = ease(t),
    p = transform(a, (v, k) => blend(v, b[k], w)),
    contacts = {},
    legs = {};
  let down = 0;
  for (const s of sides) {
    const q = clamp(2 * t - (s === first ? 0 : 1)),
      f = ease(q);
    contacts[s] = q === 0 || q === 1;
    const ankle = blend(a['ankle' + s], b['ankle' + s], f);
    ankle[2] += 86 * Math.sin(Math.PI * q) ** 2;
    const vec = blend(sub(a['toe' + s], a['ankle' + s]), sub(b['toe' + s], b['ankle' + s]), f);
    const toe = add(ankle, mul(vec, 135 / mag(vec)));
    ankle[2] -= Math.min(0, toe[2]);
    toe[2] = Math.max(0, toe[2]);
    const hip = p['hip' + s],
      upper = mag(sub(a['hip' + s], a['knee' + s])),
      lower = mag(sub(a['ankle' + s], a['knee' + s]));
    const horizontal = Math.hypot(hip[0] - ankle[0], hip[1] - ankle[1]);
    if (horizontal >= upper + lower) throw Error('Shorten step');
    down = Math.max(down, hip[2] - ankle[2] - Math.sqrt((upper + lower) ** 2 - horizontal ** 2));
    legs[s] = { ankle, toe, upper, lower };
  }
  for (const v of Object.values(p)) v[2] -= down;
  for (const s of sides) {
    const { ankle, toe, upper, lower } = legs[s],
      h = p['hip' + s];
    const pole = sub(toe, ankle);
    pole[2] = 0;
    p['knee' + s] = knee(h, ankle, pole, upper, lower);
    p['ankle' + s] = p['heel' + s] = ankle;
    p['toe' + s] = toe;
  }
  return { p, contacts };
}
const zones = [
  ['headBase', 'headTop', 120, 'head'],
  ['navel', 'neckHub', 159, 'body'],
  ['pelvisHub', 'navel', 137, 'body'],
  ...sides.flatMap((s) => [
    ['elbow' + s, 'fist' + s, 75, 'guard'],
    ['hip' + s, 'knee' + s, 84, 'leg'],
  ]),
];
export function sweep(a, b, prev, next) {
  // Moving sphere against moving capsule segments, sampled at <= 18 mm relative travel.
  const n = Math.max(
    1,
    Math.ceil((mag(sub(b, a)) + Math.max(...Object.keys(next).map((k) => mag(sub(next[k], prev[k]))))) / 18),
  );
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      v = blend(a, b, t);
    for (const [lo, hi, r, kind] of zones) {
      const x = blend(prev[lo], next[lo], t),
        d = sub(blend(prev[hi], next[hi], t), x);
      const near = add(x, mul(d, clamp(dot(sub(v, x), d) / (dot(d, d) || 1))));
      if (mag(sub(v, near)) <= r + 63) return { kind, point: near };
    }
  }
  return null;
}
export const period = 80;
export function spar(pair, { sidestep = 390, range = 0, spacing, solid = false, loads, pass = 0 } = {}) {
  if (pair.length !== 2 || !(sidestep >= 0 && sidestep <= 450 && range >= -60 && range <= 240))
    throw RangeError('Unsupported drill');
  const clips = pair.map((d) => groundfall(d.frames, { travel: 0, spatial: d.spatial }));
  const plan = Array.from({ length: 8 }, (_, b) => {
    const lead = b % 2,
      slot = Math.floor(b / 2),
      move = pair[lead].moves[slot],
      key = strike[move];
    if (!key) throw Error('Unmapped strike ' + move);
    const reach = clips[lead][slot * 60 + 27].target[key][1];
    const angle = ([0, 31, 82, 123, 153, 117, 72, 35][b] * Math.PI) / 180;
    const gap = (spacing?.[b] ?? Math.max(845, reach + 126)) + range;
    const center = [
      [0, 0],
      [145, 40],
      [210, 135],
      [120, 180],
      [-40, 230],
      [-120, 80],
      [-170, -80],
      [-70, -110],
    ][b];
    const origin = [...center, 0],
      evade = [0, 1, 0, 0, -1, 0, 1, 0][b] * sidestep;
    const stage = (j, p, side = 0) =>
      transform(p, (v) => add(origin, rotate(add(rotate(v, j * Math.PI), [side, ((j ? 1 : -1) * gap) / 2, 0]), angle)));
    const states = Array.from({ length: 60 }, (_, u) =>
      clips.map((clip, j) => {
        if (j === lead) {
          const d = clip[slot * 60 + u];
          return { p: stage(j, swing(d.target, move, u)), contacts: d.contacts };
        }
        const idle = clip[0].target;
        const a = stage(j, idle),
          z = stage(j, idle, evade);
        if (evade && u >= 3 && u < 23) return transfer(a, z, (u - 3) / 20, evade * (j ? -1 : 1) > 0 ? 'R' : 'L');
        const p = u >= 23 ? z : a;
        return { p, contacts: { L: true, R: true } };
      }),
    );
    // Anticipate the blow with a small torso turn and lean, independent of foot placement.
    for (let u = 1; u < 59; u++) {
      const q = states[u][1 - lead].p,
        base = q.pelvisHub;
      const weight = Math.sin((Math.PI * u) / 59) ** 2;
      const lean = (lead ? -1 : 1) * 0.065 * weight,
        turn = pair[1 - lead].spatial ? 0 : weight * 0.18 * (b % 3 === 0 ? 1 : -1);
      for (const k in q)
        if (!/^(hip|pelvis|ankle|toe|heel|knee)/.test(k)) {
          const [x, y, z] = rotate(sub(q[k], base), -angle + turn);
          q[k] = add(
            base,
            rotate([x, y * Math.cos(lean) - z * Math.sin(lean), z * Math.cos(lean) + y * Math.sin(lean)], angle),
          );
        }
    }
    // Follow the opponent with the guarding upper body. The attacking limb is committed.
    if (pair[1 - lead].spatial) for (const state of states) faceGuard(state, 1 - lead, angle + (1 - lead) * Math.PI);
    if (pair[lead].spatial && evade)
      for (let u = 33; u < 60; u++) faceGuard(states[u], lead, angle + lead * Math.PI, ease((u - 33) / 22));
    let event = null;
    for (let u = 23; u <= 32 && !event; u++) {
      const A = states[u - 1],
        B = states[u];
      const h = sweep(A[lead].p[key], B[lead].p[key], A[1 - lead].p, B[1 - lead].p);
      if (h) event = { ...h, u };
    }
    if (event && !solid) {
      // Visual recoil follows the adjudicated contact. Legs and feet remain fixed.
      for (let u = event.u + 1; u < 55; u++) {
        const q = states[u][1 - lead].p,
          base = q.pelvisHub;
        const lean =
          (event.kind === 'guard' ? 0.085 : 0.23) * Math.sin((Math.PI * (u - event.u)) / (55 - event.u)) ** 2;
        for (const k in q)
          if (!/^(hip|pelvis|ankle|toe|heel|knee)/.test(k)) {
            const [x, y, z] = rotate(sub(q[k], base), -angle);
            const a = lead ? lean : -lean;
            q[k] = add(base, rotate([x, y * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) + y * Math.sin(a)], angle));
          }
      }
    }
    return { lead, move, key, gap, angle, evade, states, event };
  });
  for (const [b, d] of plan.entries()) {
    const a = d.states[59],
      z = plan[(b + 1) % 8].states[0];
    for (let u = 1; u <= 20; u++)
      d.states.push(
        a.map(({ p }, j) => {
          const dir = rotate(sub(z[j].p.pelvisHub, p.pelvisHub), -d.angle - j * Math.PI);
          return transfer(p, z[j].p, u / 21, dir[0] > 0 ? 'R' : 'L');
        }),
      );
  }
  if (solid) {
    separate(plan, loads);
    // An impossible plant must be changed before landing. Re-plan just the crowded beats.
    const extra = plan.map((d) =>
      Math.max(...d.states.map((s) => (s.contact.after > 1 ? 65 : Math.max(0, s.contact.amount - 360)))),
    );
    if (pass < 4 && extra.some((x) => x > 1)) {
      const revised = plan.map((d, i) => d.gap - range + Math.min(155, extra[i]));
      return spar(pair, { sidestep, range, spacing: revised, solid, loads, pass: pass + 1 });
    }
    for (const d of plan) {
      d.event = null;
      for (let u = 23; u <= 32 && !d.event; u++) {
        const a = d.states[u - 1],
          b = d.states[u],
          j = d.lead;
        const h = sweep(a[j].p[d.key], b[j].p[d.key], a[1 - j].p, b[1 - j].p);
        if (h) d.event = { ...h, u };
      }
    }
  }
  for (const d of plan)
    for (const state of d.states)
      for (const [j, actor] of state.entries()) {
        const p = actor.p,
          axis = sub(p.shoulderR, p.shoulderL);
        actor.chest = Math.atan2(axis[1], axis[0]);
        const target = sub(state[1 - j].p.headBase, p.headBase);
        const desired = Math.atan2(-target[0], target[1]);
        // Limit neck turn during a spin.
        const err = Math.atan2(Math.sin(desired - actor.chest), Math.cos(desired - actor.chest));
        actor.gaze = pair[j].spatial ? actor.chest + Math.max(-1.24, Math.min(1.24, err)) : d.angle + j * Math.PI;
      }
  return plan;
}

function faceGuard(state, j, heading, weight = 1) {
  const p = state[j].p,
    base = p.pelvisHub;
  const local = rotate(sub(state[1 - j].p.pelvisHub, base), -heading);
  const yaw = weight * Math.max(-0.65, Math.min(0.65, Math.atan2(-local[0], local[1])));
  for (const k in p) if (!/^(hip|pelvis|ankle|toe|heel|knee)/.test(k)) p[k] = add(base, rotate(sub(p[k], base), yaw));
}
