// Double-edged sword. Measure the slicing component of the blade's world
// velocity, excluding thrust along the shaft. Source axes stay attached to grip.
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const blend = (a, b, k) => a.map((x, i) => x * (1 - k) + b[i] * k);
const { sin, cos, PI, atan2, hypot } = Math;
export function edgePose(sample, moves, enabled = true) {
  const point = (t) => {
    const f = sample(t);
    return blend(f.p.fistR, f.tip, 0.72);
  };
  function angle(t, f) {
    const a = point(t - 0.002),
      b = point(t + 0.002),
      v = b.map((x, i) => x - a[i]);
    const g = dot(v, f.guardAxis),
      n = dot(v, f.normal);
    return hypot(g, n) < 1e-7 ? null : atan2(n, g);
  }
  // Pick the nearest equivalent edge at every knot. Never reverse the grip
  // when a return cut reverses velocity. Interpolate across slow chambers.
  const keys = [[0, 0]];
  for (const m of moves) {
    const [a, b] = m.window.map((u) => m.start + u * m.frames);
    const count = Math.ceil((b - a) * 32);
    for (let i = 0; i <= count; i++) {
      const t = a + ((b - a) * i) / count,
        raw = angle(t, sample(t)),
        prev = keys.at(-1)[1];
      const next = raw === null ? prev : raw + PI * Math.round((prev - raw) / PI);
      keys.push([t, next]);
      // Filter subframe noise while preserving the 120 Hz animation samples.
      if (i > 1 && i % 16 === 0) {
        const start = keys.length - 17,
          values = keys.slice(start).map((k) => k[1]);
        for (let j = 1; j < 16; j++)
          keys[start + j][1] = 0.44 * values[j - 1] + 0.12 * values[j] + 0.44 * values[j + 1];
      }
    }
  }
  keys.push([moves.at(-1).start + moves.at(-1).end, 0]);
  return (t) => {
    const f = sample(t);
    let l = 0,
      h = keys.length - 1;
    while (h - l > 1) {
      const i = (l + h) >> 1;
      if (keys[i][0] <= t) l = i;
      else h = i;
    }
    const [a, x] = keys[l],
      [b, y] = keys[h],
      u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    const roll = enabled ? x + (y - x) * (b - a > 0.13 ? u * u * (3 - 2 * u) : u) : 0;
    const g = f.guardAxis,
      n = f.normal;
    const rotate = (r) => g.map((v, i) => cos(r) * v + sin(r) * n[i]);
    const travel = f.active ? angle(t, f) : null;
    const diff = travel === null ? null : travel - roll;
    return {
      ...f,
      guardAxis: rotate(roll),
      normal: rotate(roll + PI / 2),
      roll,
      leading: diff === null ? 0 : cos(diff) >= 0 ? 1 : -1,
      errorDeg: diff === null ? null : (Math.acos(Math.min(1, Math.abs(cos(diff)))) * 180) / PI,
    };
  };
}
