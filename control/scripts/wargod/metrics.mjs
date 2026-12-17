import { axialDegrees } from '../../lib/graph/vajra/forearm.js';
export function report(row) {
  const frames = row.map(({ p, thumb }) => {
    const d = p.wristR.map((x, j) => x - p.elbowR[j]);
    return { forward: d.map((x) => x / Math.hypot(...d)), thumb };
  });
  const delta = frames.map((f, i) => (i ? axialDegrees(frames[i - 1], f) : 0)),
    s = (frames.length - 1) / 156;
  const sum = (a, b) => delta.slice(a * s + 1, b * s + 1).reduce((v, x) => v + x, 0);
  row.forEach((f, i) => (f.phaseRoll = i < 80 * s ? 0 : i <= 112 * s ? sum(80, i / s) : sum(112, i / s)));
  return {
    release: sum(80, 100),
    carry: sum(100, 112),
    recovery: sum(112, 156),
    peakDegSec: Math.max(...delta.map(Math.abs)) * 120 * s,
    lowest: Math.min(...row.map((f) => f.tip[2])),
  };
}
