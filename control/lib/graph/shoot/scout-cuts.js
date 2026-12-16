// Times are fractions of the requested span. Positive angles all stay on the
// same side of the heading, mirrored as a unit by the scout.
export const sequences = {
  classic: [
    [0.3, 0.7],
    ['establish', 'ws', 'high', 40],
    ['track', 'ms', 'eye', 85],
    ['resolve', 'cu', 'eye', 25],
  ],
  pursuit: [
    [0.24, 0.68],
    ['chase', 'ws', 'low', 145],
    ['pace', 'fs', 'eye', 80],
    ['intercept', 'ms', 'low', 32],
  ],
  discovery: [
    [0.35, 0.64],
    ['approach', 'ws', 'eye', 135],
    ['notice', 'mcu', 'eye', 48],
    ['reveal', 'fs', 'high', 12],
  ],
  architecture: [
    [0.32, 0.62],
    ['site', 'ws', 'high', 48],
    ['facade', 'fs', 'low', 8],
    ['corner', 'fs', 'eye', 38],
  ],
  product: [
    [0.35, 0.68],
    ['hero', 'fs', 'eye', 32],
    ['detail', 'ms', 'eye', 60],
    ['signature', 'fs', 'low', 10],
  ],
  confrontation: [
    [0.26, 0.74],
    ['tension', 'mls', 'high', 55],
    ['challenge', 'ms', 'low', 18],
    ['reaction', 'cu', 'eye', 42],
  ],
};

// Estimate action beats from velocity changes. Explicit gesture marks win
// over inferred events, but neither can collapse a shot or reorder the cut.
export function timeCuts(subject, start, seconds, fractions, marks = [], motion = true) {
  if (!Array.isArray(marks) || marks.length > 64 || marks.some((t) => !Number.isFinite(t)))
    throw new Error('scout.gestures takes up to 64 world times in seconds');
  const events = marks.map((t) => ({ t, reason: 'gesture', weight: 3 }));
  if (motion && !subject.live) {
    const steps = Math.min(240, Math.ceil(seconds * 12)),
      dt = seconds / steps;
    const states = Array.from({ length: steps + 1 }, (_, i) => subject.at(start + i * dt));
    const speed = (a, b) => Math.hypot(...a.pos.map((v, k) => v - b.pos[k])) / dt;
    for (let i = 1; i < steps; i++) {
      const [a, b, c] = states.slice(i - 1, i + 2);
      const before = speed(a, b),
        after = speed(b, c);
      const change = Math.abs(before - after) / Math.max(0.01, before, after);
      const turn = Math.acos(Math.cos(c.heading - a.heading));
      if (change > 0.18 || turn > 0.16)
        events.push({
          t: start + i * dt,
          reason: turn > 0.16 ? 'turn' : 'speed change',
          weight: 1 + Math.max(change, turn / Math.PI),
        });
    }
  }
  const decisions = fractions.map((f) => {
    const ideal = start + f * seconds,
      window = seconds * 0.11;
    const score = (e) => e.weight - (0.5 * Math.abs(e.t - ideal)) / window;
    const best = events.filter((e) => Math.abs(e.t - ideal) <= window).sort((a, b) => score(b) - score(a))[0];
    return { ideal, t: best?.t ?? ideal, reason: best?.reason ?? 'rhythm' };
  });
  return { decisions, cuts: [start, ...decisions.map((d) => d.t), start + seconds] };
}
