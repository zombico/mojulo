export function windField(W) {
  let a = W.seed | 0; const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = 64, noise = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { noise[4 * i] = Math.floor(rnd() * 256); noise[4 * i + 1] = Math.floor(rnd() * 256); noise[4 * i + 2] = Math.floor(rnd() * 256); noise[4 * i + 3] = 255; }
  const tex = (u, v, ch) => {
    const x = u - 0.5, y = v - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const g = (i, j) => noise[((((y0 + j) % N) + N) % N * N + ((((x0 + i) % N) + N) % N)) * 4 + ch] / 255 * 2 - 1;
    return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy;
  };
  const dx = Math.cos(W.dir), dy = Math.sin(W.dir), L2 = Math.log((2 + W.z0) / W.z0);
  function at(x, y, z, t) {
    if (!(W.speed > 0)) return [0, 0, 0];
    const e = t / W.evolve, qa = (x * dx + y * dy - W.speed * t) / (2 * W.scale), qb = (dx * y - dy * x) / W.scale;
    const ua = qa + 0.37 * e, va = qb - 0.23 * e, ub = qa * 2.03 - 0.51 * e + 0.5, vb = qb * 2.03 + 0.61 * e + 0.5;
    const n = (ch) => 0.7 * tex(ua, va, ch) + 0.3 * tex(ub, vb, ch);
    const prof = Math.log((Math.max(z, 0) + W.z0) / W.z0) / L2, s = W.speed * prof * Math.max(0, 1 + 2 * W.gust * n(0)), th = W.veer * W.gust * n(1);
    const c = Math.cos(th), si = Math.sin(th);
    // the updraught: turbulence reaches the ground (half of it at the surface), so a gust can loft a leaf
    return [s * (dx * c - dy * si), s * (dx * si + dy * c), 0.35 * W.speed * W.gust * (0.5 + 0.5 * Math.min(1, prof)) * n(2)];
  }
  return { N, noise, at };
}


