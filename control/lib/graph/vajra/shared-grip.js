import { knee } from '../versus/groundfall.js';
const { cos, sin, hypot, PI } = Math;
const sub = (a, b) => a.map((x, i) => x - b[i]),
  add = (a, b) => a.map((x, i) => x + b[i]),
  mul = (v, t) => v.map((x) => x * t),
  unit = (a) => {
    const d = hypot(...a);
    if (!Number.isFinite(d) || d < 1e-8) throw RangeError('Degenerate grip frame');
    return mul(a, 1 / d);
  };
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
// The target is the centre between palms, not the centre of the mesh.
// Stage changes until both arms reach their anchors. Failure leaves the rig intact.
export function bindPair(p, center, z, poles, swivel, weapon, { upper = 306, fore = 270, handLength = 81 } = {}) {
  if (![upper, fore, handLength].every((x) => Number.isFinite(x) && x > 0)) throw RangeError('Invalid arm lengths');
  if (!Number.isFinite(weapon.spacing) || weapon.spacing <= 0 || Math.abs(hypot(...z) - 1) > 1e-6)
    throw RangeError('Invalid shared grip');
  const grip = {},
    solved = {};
  for (const s of ['R', 'L']) {
    const side = s === 'R' ? 1 : -1,
      shoulder = p['shoulder' + s],
      hand = add(center, mul(z, side * weapon.spacing * 0.5));
    const d = unit(sub(hand, shoulder)),
      guide = perp(poles[s], d),
      phi = (swivel[s] * PI) / 180;
    const e = knee(shoulder, hand, add(mul(guide, cos(phi)), mul(cross(d, guide), sin(phi))), upper, fore + handLength);
    solved['elbow' + s] = e;
    solved['wrist' + s] = mix(e, hand, fore / (fore + handLength));
    solved['fist' + s] = hand;
    const forward = unit(sub(hand, e)),
      thumb = perp(z, forward);
    grip[s] = { forward, thumb, normal: cross(forward, thumb) };
  }
  Object.assign(p, solved);
  return grip;
}
export function sharedPose(f, t, weapon, keys, target) {
  const p = { ...f.p };
  let [x, y, h, angle, bank, R, L] = curve(keys, t),
    a = (angle * PI) / 180,
    b = (bank * PI) / 180;
  let z = [sin(a) * sin(b), cos(a), sin(a) * cos(b)],
    normal = [cos(b), 0, -sin(b)];
  const mid = mix(p.shoulderL, p.shoulderR, 0.5);
  let center = add(mid, [x, y, h]);
  if (target) ({ center, z, normal, R, L } = target(t, center, z, normal, mid, p));
  const guardAxis = cross(normal, z);
  const grips = bindPair(p, center, z, { R: [0.92, -0.2, -0.85], L: [-0.92, -0.2, -0.85] }, { R, L }, weapon);
  const tip = add(p.fistR, mul(z, weapon.reach)),
    butt = add(p.fistR, mul(z, -weapon.pommel));
  return { p, grips, tip, butt, normal, guardAxis, thumb: grips.R.thumb };
}
