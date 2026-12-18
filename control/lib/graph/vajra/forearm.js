// Right-handed coordinates. Local forward is elbow to wrist, radial points to thumb.
// Reference swing is the shortest rotation from the bind pose. No playback history.
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const plus = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
const unit = (a) => {
  let l = Math.hypot(...a);
  if (!(l > 1e-9)) throw RangeError('Degenerate arm basis');
  return a.map((x) => x / l);
};
const orthogonal = (x, f) => unit(plus(x, f, -dot(x, f)));
export function swingAxis(a, b, t) {
  const n = cross(a, b),
    d = 1 + dot(a, b);
  if (d < 1e-7) throw RangeError('Antipodal forearm directions require an intermediate reference');
  const v = cross(n, t);
  return orthogonal(plus(plus(t, v), cross(n, v), 1 / d), b);
}
export function forearmFrame({ bindForward, bindThumb, elbow, wrist, rollDegrees, limits }) {
  const from = unit(bindForward),
    forward = unit(plus(wrist, elbow, -1));
  const ref = swingAxis(from, forward, orthogonal(bindThumb, from));
  if (!Number.isFinite(rollDegrees) || !limits.every(Number.isFinite) || limits[0] > limits[1])
    throw RangeError('Invalid roll channel');
  const roll = Math.min(limits[1], Math.max(limits[0], rollDegrees)),
    r = (roll * Math.PI) / 180;
  const thumb = plus(
    ref.map((x) => x * Math.cos(r)),
    cross(forward, ref),
    Math.sin(r),
  );
  return { forward, thumb, normal: unit(cross(forward, thumb)), roll };
}
export function axialDegrees(a, b) {
  const v = swingAxis(a.forward, b.forward, a.thumb);
  return (Math.atan2(dot(b.forward, cross(v, b.thumb)), dot(v, b.thumb)) * 180) / Math.PI;
}
