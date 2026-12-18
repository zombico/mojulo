import { resistance, negotiate } from './pressure.js';
// Millimetres. Capsules for solid contact are independent of the wider combat scoring zones.
export const hull = [
  ['headBase', 'headTop', 104],
  ['neckHub', 'headBase', 62],
  ['pelvisHub', 'navel', 116],
  ['navel', 'neckHub', 125],
  ['shoulderL', 'shoulderR', 65],
  ['hipL', 'hipR', 75],
  ...['L', 'R'].flatMap((s) =>
    [
      ['shoulder', 'elbow', 49],
      ['elbow', 'wrist', 42],
      ['wrist', 'fist', 58],
      ['hip', 'knee', 66],
      ['knee', 'ankle', 47],
      ['ankle', 'toe', 38],
    ].map(([a, b, r]) => [a + s, b + s, r]),
  ),
];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sat = (x) => Math.min(1, Math.max(0, x)),
  at = (a, v, t) => [a[0] + v[0] * t, a[1] + v[1] * t, a[2] + v[2] * t];
export function overlap(a, b, c, d, r) {
  for (let j = 0; j < 3; j++)
    if (Math.max(a[j], b[j]) + r < Math.min(c[j], d[j]) || Math.max(c[j], d[j]) + r < Math.min(a[j], b[j])) return;
  const u = sub(b, a),
    v = sub(d, c),
    w = sub(a, c),
    A = dot(u, u),
    B = dot(u, v),
    C = dot(v, v),
    D = dot(u, w),
    E = dot(v, w),
    det = A * C - B * B;
  let s = det > 1e-6 ? sat((B * E - C * D) / det) : 0,
    t = C ? (B * s + E) / C : 0;
  if (t < 0 || t > 1 || !C) {
    t = sat(t);
    s = A ? sat((B * t - D) / A) : 0;
  }
  const x = at(a, u, s),
    y = at(c, v, t),
    n = sub(x, y),
    l = Math.sqrt(dot(n, n));
  if (l < r) return { s, t, x, y, n: l ? n.map((z) => z / l) : [1, 0, 0], depth: r - l };
}
export function collisions(p, q, cb, pad = 0) {
  let worst = 0;
  for (const [a, b, r] of hull)
    for (const [c, d, h] of hull) {
      const hit = overlap(p[a], p[b], q[c], q[d], r + h + pad);
      if (hit) {
        worst = Math.max(worst, hit.depth);
        cb?.(a, b, c, d, hit);
      }
    }
  return worst;
}
const length = (a) => Math.sqrt(dot(a, a)),
  unit = (a) => a.map((v) => v / (length(a) || 1));
const ramp = (x) => sat(x) * sat(x) * (3 - 2 * sat(x));
// Draw a crowded glove up and back around its own elbow. Preserve the active blow.
function guard(p, axis, scale) {
  const q = { ...p };
  for (const s of ['L', 'R']) {
    const e = p['elbow' + s],
      w = p['wrist' + s],
      f = p['fist' + s];
    const v = sub(f, e),
      forward = dot(v, axis);
    const turn = 0.96 * scale * ramp((dot(sub(f, p.pelvisHub), axis) - 270) / 230) * ramp(forward / 155);
    for (const key of ['wrist' + s, 'fist' + s]) {
      const r = sub(p[key], e),
        a = dot(r, axis),
        z = r[2];
      const t = at(p[key], axis, a * (Math.cos(turn) - 1) - z * Math.sin(turn));
      t[2] = e[2] + z * Math.cos(turn) + a * Math.sin(turn);
      q[key] = t;
    }
  }
  return q;
}
// Move the body into its support and refit knees without changing planted toes.
export function yieldBody(p, dir, amount, contacts) {
  if (!amount) return p;
  const legs = [],
    offset = dir.map((x) => -x * amount);
  for (const s of ['L', 'R']) {
    if (!contacts[s] && Math.min(p['toe' + s][2], p['ankle' + s][2]) > 105) continue;
    const h = p['hip' + s],
      k = p['knee' + s],
      a = p['ankle' + s];
    const l = length(sub(k, h)),
      m = length(sub(k, a)),
      d = sub(at(h, offset, 1), a);
    const cap = (l + m) ** 2 - d[0] ** 2 - d[1] ** 2;
    if (cap <= 0) return null;
    offset[2] -= Math.max(0, d[2] - Math.sqrt(cap));
    legs.push({ s, h, k, a, l, m });
  }
  const q = {};
  for (const key in p) q[key] = at(p[key], offset, 1);
  for (const { s, h, k, a, l, m } of legs) {
    const hip = q['hip' + s],
      v = sub(a, hip),
      n = unit(v),
      d = length(v);
    const x = (l * l - m * m + d * d) / (2 * d);
    const ref = sub(k, h),
      old = unit(sub(a, h)),
      pole = at(ref, old, -dot(ref, old));
    const normal = unit(at(pole, n, -dot(pole, n)));
    q['knee' + s] = at(at(hip, n, x), normal, Math.sqrt(Math.max(0, l * l - x * x)));
    for (const key of ['ankle', 'toe', 'heel']) q[key + s] = p[key + s];
  }
  return q;
}
export function separate(plan, loads) {
  const all = [];
  for (const d of plan)
    for (const [u, state] of d.states.entries()) {
      const gap = sub(state[1].p.pelvisHub, state[0].p.pelvisHub);
      gap[2] = 0;
      const dir = unit(gap),
        axes = [dir, dir.map((x) => -x)];
      const before = collisions(state[0].p, state[1].p);
      const poses = state.map(({ p }, j) =>
        guard(
          p,
          axes[j],
          ramp((1440 - length(gap)) / 470) * (d.lead === j ? 1 - ramp((19 - Math.abs(u - 27)) / 11) : 1),
        ),
      );
      const power = loads
        ? state.map((a, j) => {
            const prev = d.states[Math.max(0, u - 2)][j].p;
            const velocity = dot(sub(a.p.navel, prev.navel), axes[j]) * 0.015;
            const support = (Number(a.contacts.L) + Number(a.contacts.R)) * 0.5;
            return resistance(loads[j], support, velocity);
          })
        : [1, 1];
      const shares = negotiate(...power);
      const fit = (m) => poses.map((p, j) => yieldBody(p, axes[j], m * shares[j], state[j].contacts));
      const depth = (m) => {
        const [a, b] = fit(m);
        return a && b ? collisions(a, b, null, 1) : Infinity;
      };
      let low = 0,
        high = 0,
        over = depth(0);
      for (let t = 0; t < 18 && over > 0; t++) {
        low = high;
        high += Math.max(8, over);
        over = depth(high);
      }
      if (over > 0) high = 0;
      else if (high)
        for (let t = 0; t < 8; t++) {
          const mid = (low + high) / 2;
          if (depth(mid) > 0) low = mid;
          else high = mid;
        }
      all.push({ state, fit, high, before, d, u, shares });
    }
  // Offline anticipation/release envelope. Never reduce the measured clearance request.
  for (const [i, { state, fit, high, before, d, u, shares }] of all.entries()) {
    let amount = high;
    for (let j = -6; j <= 6; j++)
      amount = Math.max(amount, all[(i + j + all.length) % all.length].high * ramp(1 - Math.abs(j) / 7));
    let result = fit(amount);
    if (!result.every(Boolean) || collisions(...result) > 0) {
      result = fit(high);
      amount = high;
    }
    state.forEach((actor, j) => (actor.p = result[j]));
    state.contact = { shares, yieldMM: shares.map((x) => x * amount), before, after: collisions(...result), amount };
  }
}
