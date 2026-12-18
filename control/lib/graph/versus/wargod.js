import { solveFighter } from './versus-solver.js';
import { compileFighter } from './versus-compile.js';
import { figurePose, figureBase } from './versus-figure.js';
import { lerpPose, rigJoints } from './versus-rig.js';
const cache = new Map();
function school(tradition) {
  if (!cache.has(tradition))
    cache.set(
      tradition,
      compileFighter(solveFighter({ id: 'avatar', tradition, archetype: 'all-rounder', cast: 'heroic' }).recipe),
    );
  return cache.get(tradition);
}
export function mold(w, { spatial = false } = {}) {
  const [a, b] = w.traditions.map(school),
    base = figureBase(a.body);
  const mix = (x, y) => x + (y - x) * w.blend;
  const stance = Object.fromEntries(Object.keys(a.stance).map((k) => [k, mix(a.stance[k], b.stance[k])]));
  // In a free arena the fighting line replaces the side camera.
  if (spatial) {
    stance.open *= 0.38;
    stance.hips *= 0.5;
    stance.tilt *= 0.08;
  }
  const guard = lerpPose(a.poses.guard, b.poses.guard, w.blend);
  const moves = w.pattern.map(([src, key]) => (src === 'A' ? a : b).moves['stand.' + key]);
  const smooth = (x) => x * x * (3 - 2 * x);
  // Keep the completed turn through recovery when the source passes through a zero-spin landing.
  const tracks = moves.map((m) => {
    const frames = m.frames.filter(Boolean).map((x) => ({ ...x.pose }));
    const hit = m.startup - 1,
      end = frames.length - 1;
    if (frames[hit].spin === 360)
      for (let i = hit + 1; i <= end; i++) frames[i].spin = Math.max(360, frames[i].spin || 0);
    // Distribute rehearsal time by joint travel on each side of first contact.
    const path = frames.map((p) => figurePose(base, rigJoints(a.body, p), { ...p, stance }));
    const cost = [0];
    for (let i = 1; i <= end; i++)
      cost.push(
        cost[i - 1] +
          0.1 +
          Math.max(...Object.keys(path[i]).map((k) => Math.hypot(...path[i][k].map((v, j) => v - path[i - 1][k][j])))),
      );
    const pre = Math.min(0.87, (0.32 + cost[hit] * 0.06) * w.windup);
    const post = Math.min(1.04, (0.38 + (cost[end] - cost[hit]) * 0.048) * w.recovery);
    return { frames, hit, end, cost, pre, post };
  });
  function sample(t) {
    const k = Math.floor(t / 2) % 4,
      u = t % 2,
      m = moves[k];
    const phase = t * Math.PI * [3, 2, 1, 2][['Sentinel', 'Duelist', 'Conqueror', 'Dancer'].indexOf(w.style)];
    const sway = Math.sin(phase) * mix(a.rhythm.rock, b.rhythm.rock);
    const rest = {
      ...guard,
      hip: [guard.hip[0] + sway * 85, guard.hip[1] + Math.sin(phase * 2) * 24 * mix(a.rhythm.bounce, b.rhythm.bounce)],
      torso: guard.torso + sway * 7,
      twist: (guard.twist || 0) + sway * 10,
    };
    const { frames, hit, end, cost, pre, post } = tracks[k];
    const dt = u - 0.9;
    const q = dt < 0 ? dt / pre : dt / post;
    let pose = rest;
    if (q >= -1 && q <= 1) {
      const pos = cost[hit] + q * (q < 0 ? cost[hit] : cost[end] - cost[hit]);
      const i = Math.max(
        0,
        Math.min(
          end - 1,
          cost.findLastIndex((c) => c <= pos),
        ),
      );
      const p = lerpPose(frames[i], frames[i + 1], (pos - cost[i]) / (cost[i + 1] - cost[i]));
      const weight = smooth(Math.min(1, (1 - Math.abs(q)) * 3.6));
      const home = { ...rest, spin: q > 0 ? Math.round((frames[end].spin || 0) / 360) * 360 : 0 };
      pose = lerpPose(home, p, weight);
      const telegraph = w.excess * Math.sin(Math.PI * Math.abs(q)) * weight;
      pose.torso += (q < 0 ? -9 : 6) * telegraph;
      pose.armB[1] -= 18 * telegraph;
    }
    const J = rigJoints(a.body, pose);
    const P = figurePose(base, J, { ...pose, stance });
    return P;
  }
  return { sample, moves: moves.map((m) => m.id), stance };
}
