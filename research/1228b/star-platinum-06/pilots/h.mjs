export function choose({kind, want, options, left, history}) {
  const pool = new Map(history.map(h => [h.option.id, h.option]));
  for (const o of options) pool.set(o.id, o);
  const wide = pool.size > 4 || left < options.length;
  function chance(o, s) {
    const goal = want[s];
    if (kind === 'lift') {
      if (o.kg <= o.solo) return goal === 'solo' ? .98 : .01;
      if (goal === 'solo') return 0;
      const help = o.watch || o.kg > o.team ? 0 : s ? .82 : .06;
      return goal === 'joint' ? help : 1 - help;
    }
    if (goal === 'blocked') return 0;
    let sum = 0, total = 0;
    for (const a of [0, -1, 1]) {
      const time = x => x.ticks + a * 60 * x.inspection;
      const cuts = new Set([-Infinity, ...Array.from(pool.values(), time)]);
      for (const cut of cuts) {
        let w = (a === 0 ? 4 : 1) / cuts.size;
        const predict = x => time(x) <= cut ? 'safe' : 'exposed';
        for (const h of history) {
          if (h.side === s && h.outcome !== 'blocked' && predict(h.option) !== h.outcome) w *= .04;
        }
        if (predict(o) === goal) sum += w;
        total += w;
      }
    }
    return .01 + .98 * sum / total;
  }
  let best = -Infinity, pick;
  for (const o of options) {
    for (const s of [0, 1]) {
      if (o.seen[s] !== null) continue;
      const partial = o.seen[1-s] !== null, p = chance(o, s);
      const score = wide
        ? partial ? p : left === 1 ? -1 : p * chance(o, 1-s) / (1+p)
        : partial ? -2 : -p;
      if (score > best) {
        best = score;
        pick = [o.id, s];
      }
    }
  }
  return pick;
}
