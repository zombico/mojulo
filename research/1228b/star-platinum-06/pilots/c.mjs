export function choose({kind, want, options, left, history = []}) {
  const pool = [...options, ...history.map(h => h.option).filter(o => !options.some(x => x.id === o.id))]
    .filter((o, i, a) => a.findIndex(x => x.id === o.id) === i);
  const compact = pool.length <= 4;
  let best = -Infinity, move;
  for (const o of options) {
    const p = [0, 1].map(s => {
      if (o.seen[s] !== null) return 1;
      if (kind === 'lift') {
        const result = o.kg <= o.solo ? 'solo' :
          o.kg > o.team || o.watch || s === 0 ? 'unfinished' : 'joint';
        return result === want[s] ? (result === 'joint' ? .9 : .99) : .01;
      }
      const margin = x => x.ticks - (s === 0 ? 60 * x.inspection : 0);
      const d = margin(o);
      const rank = pool.reduce((a, x) => a + (margin(x) < d ? 1 : margin(x) === d ? .5 : 0), 0) / pool.length;
      let safe = .5 + .78 * (.5 - rank) + (s ? .14 : -.14);
      let weight = 1;
      for (const h of history) {
        if (h.side !== s || h.outcome === 'blocked') continue;
        const delta = d - margin(h.option);
        const success = h.outcome === 'safe';
        const w = (success ? delta <= 0 : delta >= 0) ? 5 : .55 / (1 + Math.abs(delta) / 12);
        weight += w;
        safe += success ? w : 0;
      }
      safe = Math.max(.01, Math.min(.99, safe / weight));
      return want[s] === 'safe' ? safe : want[s] === 'exposed' ? 1 - safe : .01;
    });
    const partial = o.seen.some(v => v !== null);
    const side = partial ? o.seen.indexOf(null) : +(p[1] < p[0]);
    const score = compact ? (partial ? 2 : 1 - p[side]) :
      p[0] * p[1] / (partial ? 1 : 1 + p[side]) + (partial ? .02 : 0);
    if (score > best) {
      best = score;
      move = [o.id, side];
    }
  }
  return move;
}
