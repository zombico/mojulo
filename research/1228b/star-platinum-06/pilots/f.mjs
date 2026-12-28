export function choose({kind, want, options, left, history}) {
  const slate = [...new Map([...history.map(h => h.option), ...options].map(o => [o.id, o])).values()];
  const wide = slate.length > 4;
  let best = -Infinity, pick;
  for (const o of options) {
    const p = want.map((goal, s) => {
      if (o.seen[s] !== null) return 1;
      if (kind === "lift") {
        const single = o.kg <= o.solo;
        const help = s === 1 && !o.watch && o.kg <= o.team;
        const solo = single ? .985 : 0;
        const joint = !single && help ? .91 : 0;
        return goal === "solo" ? solo : goal === "joint" ? joint : 1 - solo - joint;
      }
      // Average possible relighting thresholds, allowing inspection to affect the first departure.
      let mass = 0, match = 0;
      for (const effect of s ? [0, 0, 0, -.25, .25] : [0, 0, -.25, -.75, -1.5]) {
        const duration = x => x.ticks + effect * (60 * x.inspection - 18);
        const levels = [...new Set(slate.map(duration))].sort((a, b) => a - b);
        for (let i = 0; i <= levels.length; ++i) {
          const safe = x => duration(x) < (levels[i] ?? Infinity);
          const t = i / levels.length;
          let weight = (.1 + (s ? t : 1 - t)) / (levels.length + 1);
          for (const h of history) {
            if (h.side !== s || h.outcome === "blocked") continue;
            if (safe(h.option) !== (h.outcome === "safe")) weight *= .035;
          }
          mass += weight;
          if (safe(o) === (goal === "safe")) match += weight;
        }
      }
      return match / mass;
    });
    const side = o.seen[0] !== null ? 1 : o.seen[1] !== null || p[0] <= p[1] ? 0 : 1;
    const partial = o.seen[1 - side] !== null;
    const cost = partial ? 1 : 1 + p[side];
    const score = wide ? p[0] * p[1] / cost : -cost;
    if (score > best) { best = score; pick = [o.id, side]; }
  }
  return pick;
}
