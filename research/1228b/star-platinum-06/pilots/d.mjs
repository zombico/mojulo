export function choose({kind, want, options, left, history}) {
  const all = new Map(history.map(h => [h.option.id, h.option]));
  for (const o of options) all.set(o.id, o);
  const slate = [...all.values()], wide = slate.length > 4;
  let best = -Infinity, answer;
  for (const o of options) {
    const prob = [0,1].map(s => {
      if (o.seen[s] != null) return 1;
      if (kind === 'lift') {
        const single = o.kg <= o.solo;
        const help = s === 1 && !o.watch && o.kg <= o.team;
        const expected = single ? 'solo' : help ? 'joint' : 'unfinished';
        const spare = (o.team - o.kg) / Math.max(1, o.team);
        const confidence = single || !help ? .997 : .86 + .12 * spare;
        return want[s] === expected ? confidence : want[s] === 'unfinished' ? 1-confidence : .001;
      }
      const key = a => a.ticks - (s ? 0 : 60) * a.inspection;
      const x = key(o);
      const rank = slate.reduce((n,a) => n + (key(a)<x ? 1 : key(a)===x ? .5 : 0),0) / slate.length;
      let exposed = .06 + .88 * (s ? rank ** 1.65 : 1 - (1-rank) ** 1.65);
      let weight = 1;
      const data = history.filter(h => h.side === s).map(h => [h.option,h.outcome]);
      for (const a of options) if (a.seen[s] != null && !data.some(([b])=>b.id===a.id)) data.push([a,a.seen[s]]);
      for (const [a,y] of data) {
        if (y !== 'exposed' && y !== 'safe') continue;
        const positive = y === 'exposed', diff = x - key(a);
        const w = diff === 0 ? 12 : (diff > 0) === positive ? 4 : .11;
        weight += w;
        if (positive) exposed += w;
      }
      return want[s] === 'safe' ? 1-exposed/weight : want[s] === 'exposed' ? exposed/weight : .01;
    });
    const partial = o.seen.some(y=>y!=null);
    for (const s of [0,1]) {
      if (o.seen[s] != null) continue;
      const score = wide ? (left === 1 && !partial ? -1 : prob[0]*prob[1]/(partial ? 1 : 1+prob[s]))
                         : (partial ? 2 : 1-prob[s]);
      if (score > best) { best = score; answer = [o.id,s]; }
    }
  }
  return answer;
}
