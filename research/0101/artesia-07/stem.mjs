// Mojulo 3.3 (33bfcca6), Apache 2.0. Excerpts from mechanics.js and wind.js adapted to use native Math at build time.
export function elastica({ B, theta0 = 0, n = 200 }) {
  const run = (k0) => {
    let th = theta0, k = k0; const pts = [[0, 0]]; let x = 0, y = 0; const h = 1 / n;
    for (let i = 0; i < n; i++) {          // RK4 on (θ, θ')
      const s = i * h;
      const f = (s, th, k) => [k, B * (1 - s) * Math.cos(th)];
      const [a1, b1] = f(s, th, k), [a2, b2] = f(s + h / 2, th + a1 * h / 2, k + b1 * h / 2);
      const [a3, b3] = f(s + h / 2, th + a2 * h / 2, k + b2 * h / 2), [a4, b4] = f(s + h, th + a3 * h, k + b3 * h);
      const thN = th + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4); k += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
      x += h * Math.cos((th + thN) / 2); y += h * Math.sin((th + thN) / 2); th = thN; pts.push([x, y]);
    }
    return { kEnd: k, th, pts };
  };
  // bracket the root of k(1) in k0: the root moment is between zero and the whole weight on a horizontal arm
  let lo = -B / 2 - 1e-9, hi = 1e-9;          // the weight only ever bends it down: θ'(0) ∈ [−B/2, 0]
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (run(lo).kEnd * run(m).kEnd <= 0) hi = m; else lo = m; }
  const r = run((lo + hi) / 2);
  const tip = r.pts[r.pts.length - 1];
  return { pts: r.pts, tip, tipAngle: r.th, drop: Math.sin(theta0) - tip[1] };
}
export const BEND = Object.freeze({ NR: 16, NS: 9, NB: 14, R_MAX: 12, B_MAX: 7 });
let bendMemo = null;
export function bendTable() {
  if (bendMemo) return bendMemo;
  const { NR, NS, NB, R_MAX, B_MAX } = BEND, n = 64, data = new Float32Array(NR * NS * NB * 2);
  for (let b = 0; b < NB; b++) {
    const B = Math.expm1((b / (NB - 1)) * Math.log1p(B_MAX));
    let still = null;
    for (let i = 0; i < NR; i++) {
      const R = Math.expm1((i / (NR - 1)) * Math.log1p(R_MAX)), m = Math.sqrt(1 + R * R);
      // a vertical stem under the load (R, −1): θ0 = asin(1/m) above the plane normal to it; (x, y) → world (h, v)
      const { pts } = elastica({ B: B * m, theta0: Math.asin(1 / m), n });
      const hv = [...Array(NS)].map((_, k) => { const [x, y] = pts[Math.round((n * k) / (NS - 1))]; return [(x - y * R) / m, (x * R + y) / m]; });
      if (!still) still = hv;
      for (let k = 0; k < NS; k++) { const o = ((b * NS + k) * NR + i) * 2; data[o] = hv[k][0] - still[k][0]; data[o + 1] = hv[k][1] - still[k][1]; }   // x fastest: r, then s, then B
    }
  }
  return (bendMemo = { ...BEND, data });
}
