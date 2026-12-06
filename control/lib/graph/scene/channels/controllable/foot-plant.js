/**
 * foot-plant.js — a figure's feet set on the ground under them (the page's FEET ON THE GROUND in controllable/index.js,
 * which inlines these functions by their source, so they close over nothing). The view only: the rule stands the body
 * on the ground under its middle (rules-platform.js), and a clip's feet are drawn for level ground; on a slope or a step
 * one foot would sink and the other hang. Here each foot is lifted or lowered to the ground under it, the hips let down
 * by as much as the lower foot needs, and each leg bent to reach (a two-bone reach, its knee kept in the plane the clip
 * bent it in). Nothing it does reaches the rule, the recipe or a pin of a body that does not ask it.
 *
 *   plantOf(dL, dR, max) → { drop, t: [tL, tR] }: from each foot's ground, metres above (+) or below (−) the ground under
 *                          the body's middle, the hips' drop (the lower foot's, never a rise, never past `max`) and each
 *                          foot's lift over where the clip put it once the hips have dropped (each held within `max`)
 *   legReach(H, K, A, T) → { knee, ankle }: a leg hip H, knee K, ankle A (each [x, y, z]) bent so its ankle reaches T,
 *                          the thigh and shin their own lengths, the knee in the plane of H, T and the clip's knee; a T
 *                          out of reach is reached toward as far as the leg goes
 */
export function plantOf(dL, dR, max) {
  const c = (v) => Math.max(-max, Math.min(max, Number.isFinite(v) ? v : 0));
  const a = c(dL), b = c(dR), drop = Math.min(0, a, b);
  return { drop, t: [a - drop, b - drop] };
}

export function legReach(H, K, A, T) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const len = (p) => Math.sqrt(dot(p, p));
  const l1 = len(sub(K, H)), l2 = len(sub(A, K)), HT = sub(T, H), dT = len(HT);
  if (!(l1 > 1e-9) || !(l2 > 1e-9) || !(dT > 1e-9)) return { knee: K.slice(), ankle: A.slice() };
  // (held a hair inside full stretch, and outside full fold, so the knee is always somewhere)
  const d = Math.max(Math.abs(l1 - l2) + 1e-6, Math.min(l1 + l2 - 1e-6, dT));
  const u = [HT[0] / dT, HT[1] / dT, HT[2] / dT];
  // the bend: the clip's knee off the hip-to-target line (a straight clip leg bends its knee forward, +y)
  const HK = sub(K, H), along = dot(HK, u);
  let b = [HK[0] - u[0] * along, HK[1] - u[1] * along, HK[2] - u[2] * along], bl = len(b);
  if (bl < 1e-6) { const f = [0, 1, 0], fa = dot(f, u); b = [f[0] - u[0] * fa, f[1] - u[1] * fa, f[2] - u[2] * fa]; bl = len(b) || 1; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const knee = [0, 1, 2].map((i) => H[i] + u[i] * a + (b[i] / bl) * h);
  const ankle = [0, 1, 2].map((i) => H[i] + u[i] * d);
  return { knee, ankle };
}
