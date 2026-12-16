/** how what rides the face is carried by it: each point that is not the face's moves by the face's points near it,
 * weighed by a Gaussian of their distance (`sigma`), their sum's weight held to at most 1, so a point on the skin moves
 * as the skin does and one a few centimetres off (a long lock's tip) hardly at all. → per point [index, weight, …] */
export const CARRY = Object.freeze({ sigma: 0.005, reach: 0.02 });
export function carriedBy(V, face) {
  const cell = CARRY.reach, grid = new Map(), keyOf = (p) => `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`;
  V.forEach((p, i) => { if (face[i]) { const k = keyOf(p); (grid.get(k) || grid.set(k, []).get(k)).push(i); } });
  // Only candidates are shared. Distances and normalized weights belong to each point.
  const neighbours = new Map();
  return V.map((p, i) => {
    if (face[i]) return null;
    const gx = Math.floor(p[0] / cell), gy = Math.floor(p[1] / cell), gz = Math.floor(p[2] / cell), out = [];
    let sum = 0;
    const key = `${gx},${gy},${gz}`;
    let buckets = neighbours.get(key);
    if (!buckets) {
      buckets = [];
      // Keep the original cell and insertion order for exact floating-point sums.
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const bucket = grid.get(`${gx + a},${gy + b},${gz + c}`);
        if (bucket) buckets.push(bucket);
      }
      neighbours.set(key, buckets);
    }
    for (const bucket of buckets) for (const j of bucket) {
      const q = V[j], d2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
      if (d2 > CARRY.reach ** 2) continue;
      const w = Math.exp(-d2 / CARRY.sigma ** 2); if (w < 1e-4) continue;
      out.push(j, w); sum += w;
    }
    const k = sum > 1 ? 1 / sum : 1;
    for (let j = 1; j < out.length; j += 2) out[j] *= k;
    return out;
  });
}
