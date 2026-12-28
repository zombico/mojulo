export function choose({kind, want, options, left, history}) {
  const pool = new Map(history.map(h => [h.option.id, h.option]));
  for (const o of options) pool.set(o.id, o);
  const compact = options.length <= 4 && pool.size <= 4;
  const rank = (o, key) => [...pool.values()].reduce((r, p) =>
    r + Math.sign(o[key] - p[key]), 0) / pool.size;
  function probability(o, s) {
    const w = want[s];
    if (kind === 'lift') {
      if (o.kg <= o.solo) return w === 'solo' ? .995 : .005;
      if (o.watch || o.kg > o.team) return w === 'unfinished' ? .995 : .005;
      const joint = s ? .89 : .06;
      return w === 'joint' ? joint : w === 'unfinished' ? 1 - joint : .002;
    }
    const direction = w === 'safe' ? -1 : 1;
    const feature = p => direction * (rank(p, 'ticks') - (s ? 0 : .85) * rank(p, 'inspection'));
    const x = feature(o);
    let logit = 1.8 * x + direction * (s ? -.5 : .5);
    for (const h of history) {
      if (h.side !== s || h.outcome === 'blocked') continue;
      const sign = h.outcome === w ? 1 : -1;
      const delta = sign * (x - feature(h.option));
      logit += sign * 1.7 / (1 + 3 * Math.max(0, -delta));
    }
    return .015 + .97 / (1 + Math.exp(-logit));
  }
  let best = -Infinity, answer;
  for (const o of options) {
    const p = o.seen.map((v, s) => v === null ? probability(o, s) : 1);
    for (const s of [0, 1]) {
      if (o.seen[s] !== null) continue;
      const partial = o.seen[1-s] !== null;
      const score = compact ? (partial ? -1 : 1 - p[s])
        : partial ? 2 + p[s] : p[0] * p[1] / (1 + p[s]);
      if (score > best) { best = score; answer = [o.id, s]; }
    }
  }
  return answer;
}
