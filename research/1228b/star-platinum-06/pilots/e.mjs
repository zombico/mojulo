export function choose({kind, want, options, left, history = []}) {
  const pool = [...new Map([...history.map(h => h.option), ...options].map(o => [o.id,o])).values()];
  const wide = pool.length > 4 || (left < 2*options.length && options.length === 4 && left < 5);
  const lift = (o,s) => o.kg <= o.solo ? "solo" :
    s && !o.watch && o.kg <= o.team ? "joint" : "unfinished";
  function chance(o,s) {
    if (o.seen[s] != null) return 1;
    const known = new Map(history.filter(h => h.side === s).map(h => [h.option.id,h.outcome]));
    for (const a of pool) if (a.seen[s] != null) known.set(a.id,a.seen[s]);
    if (kind === "lift") {
      const guess = lift(o,s);
      let hits = guess === want[s] ? 2.94 : .03, weight = 3;
      for (const a of pool) if (known.has(a.id) && lift(a,s) === guess) {
        const w = a.kg === o.kg && a.watch === o.watch ? 10 : 1;
        hits += w * (known.get(a.id) === want[s]); weight += w;
      }
      return hits / weight;
    }
    let hits = 0, mass = 0;
    for (const delay of (s ? [0] : [0, 0, 30, 60])) {
      const x = a => a.ticks - delay * a.inspection;
      const cuts = [...new Set(pool.map(x))].sort((a,b) => a-b).concat(Infinity);
      for (const [i,c] of cuts.entries()) {
        const result = a => x(a) >= c ? "exposed" : "safe";
        let w = 1 + (s ? 1 : -1) * (i / (cuts.length-1) - .5);
        for (const a of pool) if (known.has(a.id) && known.get(a.id) !== result(a)) w *= .045;
        hits += w * (result(o) === want[s]); mass += w;
      }
    }
    return .01 + .98 * hits/mass;
  }
  let best = -Infinity, pick;
  for (const o of options) {
    const p = [chance(o,0), chance(o,1)];
    for (const s of [0,1]) if (o.seen[s] == null) {
      const partial = o.seen[1-s] != null;
      if (wide && left === 1 && !partial && options.some(a => a.seen.some(v => v != null))) continue;
      const score = wide ? p[0]*p[1]/(partial ? 1 : 1+p[s]) : partial ? -2 : -p[s];
      if (score > best) { best = score; pick = [o.id,s]; }
    }
  }
  return pick;
}
