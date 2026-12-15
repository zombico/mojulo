// On the fused mesh the throat occupies the same chart as the chin. Find the
// narrowest section below the jaw on each meridian, in head-space millimetres.
// A separate curve per side keeps asymmetric heads and necks independent.
const ramp = t => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

export function jawFadeOf(vertices, marks) {
  const { cy, r0, length, points: M } = marks;
  const steps = 16;
  const curve = (sign, go, ear) => {
    const span = Math.abs(go.X);
    const radii = Array(steps + 1).fill(Infinity), edge = [];
    for (const [x, y, z] of vertices) {
      const height = 1000 * z;
      if (x * sign < 0 || height < M.me.Z || height > go.Z) continue;
      const u = Math.atan2(Math.abs(x), y - cy) * r0 / span;
      const i = Math.round(u * steps);
      if (i > steps) continue;
      const radius = Math.hypot(x, y - cy);
      if (radius >= radii[i]) continue;
      radii[i] = radius;
      edge[i] = (0.5 + Math.atan2(height - ear.Z, 1000 * radius) / Math.PI) * length * 1000;
    }
    // Clamp sparse samples to the anatomical range and blend adjacent bins.
    const line = radii.map((_, i) => {
      const border = M.me.Y + (go.Y - M.me.Y) * i / steps;
      return Math.max(border - 26, Math.min(border - 12, edge[i] ?? border - 18));
    });
    const smooth = line.map((v, i) => ((line[i - 1] ?? v) + 2 * v + (line[i + 1] ?? v)) / 4);
    return { span, smooth, ear: Math.abs(ear.X) };
  };
  const left = curve(-1, M.goL, M.porionL), right = curve(1, M.goR, M.porionR);
  left.smooth[0] = right.smooth[0] = (left.smooth[0] + right.smooth[0]) / 2;
  return (X, Y) => {
    const { span, smooth, ear } = X < 0 ? left : right;
    const x = Math.abs(X), t = Math.min(steps, x / span * steps), i = Math.min(steps - 1, Math.floor(t));
    const throat = smooth[i] + (t - i) * (smooth[i + 1] - smooth[i]);
    const back = Math.min(span, ear - 16);
    return ramp((Y - throat - 2) / 12) * (1 - ramp((x - back + 5) / 15));
  };
}
