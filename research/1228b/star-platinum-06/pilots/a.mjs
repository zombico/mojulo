export function choose({kind, want, options, left, history}) {
  const pool = new Map(options.map(o => [o.id, o]));
  for (const h of history) pool.set(h.option.id, h.option);
  const wide = pool.size > 4 || options.length + 6 - left - options.filter(o => o.seen.some(Boolean)).length > 4;
  function chance(o, s) {
    const goal = want[s];
    if (o.seen[s] !== null) return 1;
    if (kind === "lift") {
      if (o.kg <= o.solo) return goal === "solo" ? .995 : .005;
      if (o.watch || o.kg > o.team) return goal === "unfinished" ? .995 : .005;
      const load = (o.kg - o.solo) / (o.team - o.solo);
      const joint = (s ? .94 : .055) * (1 - .32 * load);
      return goal === "joint" ? joint : goal === "unfinished" ? 1 - joint : .001;
    }
    let total = 0;
    for (const k of (s ? [0,0,.25,-.25] : [0,0,-1,-.5,.5])) {
      const x = a => a.ticks + k * 60 * a.inspection;
      const rank = a => [...pool.values()].reduce((n,b) => n + (x(b)<x(a) ? 1 : x(b)===x(a) ? .5 : 0), 0) / pool.size;
      let lo = 0, hi = 1;
      for (const h of history) if (h.side === s) {
        if (h.outcome === "safe") lo = Math.max(lo,rank(h.option));
        if (h.outcome === "exposed") hi = Math.min(hi,rank(h.option));
      }
      const r = rank(o);
      const prior = .05 + .66*r + (s ? 0 : .24);
      const fit = Math.min(1,Math.max(0,(r-lo)/Math.max(.01,hi-lo)));
      total += lo === 0 && hi === 1 ? prior : .3*prior + .7*fit;
    }
    const exposed = total / (s ? 4 : 5);
    return goal === "exposed" ? exposed : 1 - exposed;
  }
  let best = -Infinity, pick;
  for (const o of options) {
    const p = [chance(o,0), chance(o,1)];
    const s = o.seen[0] !== null ? 1 : o.seen[1] !== null ? 0 : +(p[1] < p[0]);
    const partial = o.seen[1-s] !== null;
    const value = wide ? (partial ? 2 : p[0]*p[1]/(1+p[s])) : (partial ? -1 : 1-p[s]);
    if (value > best) { best = value; pick = [o.id,s]; }
  }
  return pick;
}
