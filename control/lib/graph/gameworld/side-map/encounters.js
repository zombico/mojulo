// A hatch marks an entrance. A sentry can start on duty further along that floor.
// Values are metres of approach and retreat, then the preferred offset in screens.
export const STATIONS = Object.freeze({
  watch: [2, 2, 0], vault: [3, 3, -0.14], volley: [5, 1, 0],
  rush: [8, 1, 0], heavy: [10, 1, 0], swoop: [2, 2, -0.18],
  cover: [5, 2, -0.26],
});

const round = n => Math.round(n * 1000) / 1000;

// Stay within the hatch's neighbourhood. Never borrow a floor through a pit,
// a crate or a step. If the brief won't fit, retain the old hatch placement.
export function stationAt(layout, hatch, before, after) {
  const { zone, at: [s], station } = hatch;
  if (!station) return hatch.at;
  const [lead, tail, offset] = STATIONS[station];
  const width = layout.screen.width;
  const min = Math.max(s - width * .6, (before?.[0] ?? -Infinity) + width * .55);
  const max = Math.min(s + width * .6, (after?.[0] ?? Infinity) - width * .55);
  let best = Infinity, at = hatch.at;
  for (const f of layout.solids) {
    if (f.zone !== zone || f.role !== 'floor') continue;
    const cuts = (layout.crates ?? []).filter(c => c.zone === zone && c.s1 > f.s0 && c.s0 < f.s1).sort((a,b) => a.s0 - b.s0);
    let start = f.s0;
    for (const cut of [...cuts, { s0: f.s1 }]) {
      const lo = Math.max(min, start + lead), hi = Math.min(max, cut.s0 - tail);
      start = cut.s1;
      if (lo > hi) continue;
      const target = s + offset * width, x = Math.max(lo, Math.min(hi, target));
      const cost = Math.abs(x - target) + Math.abs(f.z1 - hatch.at[1]);
      if (cost < best) { best = cost; at = [round(x), f.z1]; }
    }
  }
  return at;
}
