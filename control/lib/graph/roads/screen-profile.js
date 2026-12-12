/** Monotone cubic (Fritsch–Carlson) through [[x, y]…], x increasing: no overshoot, so a peak stays the peak. */
export function monotone(P) {
  const n = P.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
    const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > P[i + 1][0]) i++;
    const t = Math.min(1, Math.max(0, (x - P[i][0]) / h[i])), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

// Stations run from the nose (0) to the tail (1). Meet the belt at the cowl,
// then give the glass its own shallow bow (18 mm at mid-span).
export function screenProfile(roof, { nose, drop, hood, zHood, cowl, header }) {
  const bonnet = monotone([[0, zHood - drop], [nose, zHood], [hood, cowl]]);
  const rise = roof(header) - cowl;
  return (f) => {
    if (f <= hood) return bonnet(f);
    if (f >= header) return roof(f);
    const t = (f - hood) / (header - hood);
    return cowl + rise * t + 0.018 * 4 * t * (1 - t);
  };
}

// Preserve both ends of the glass when thinning the regular sampling grid.
export function snapScreen(stations, hood, header) {
  for (const edge of [hood, header]) {
    for (const f of stations) if (Math.abs(f - edge) < 0.0032) stations.delete(f);
    stations.add(edge);
  }
}
