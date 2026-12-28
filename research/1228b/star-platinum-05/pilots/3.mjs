export function choose({goal,claims,open,path,left,links,moves}) {
  const safe = moves.filter(m => m.safe);
  const pool = safe.length ? safe : moves;
  const prev = path.slice(-1);
  const known = new Set();
  for (let i = 1; i < path.length; i++)
    for (const [s,t,r] of links)
      if (s === path[i-1] && t === path[i]) known.add(r);
  const unseen = links.filter(([s,t,r]) => !known.has(r) && !path.includes(t));
  const supply = open.map((_,i) => pool.reduce((a,m) => a+m.delta[i],0));
  function value(m) {
    if (left === 1) return m.gain;
    const now = unseen.find(([s,t]) => s === prev && t === m.id);
    const future = unseen.filter(([s,t,r]) => !path.includes(s) && t !== m.id && (!now || r !== now[2]));
    let chain = 0;
    for (const [s,t,r] of future) {
      if (s !== m.id) continue;
      const extend = left > 2 && future.some(([a,b,c]) => a === t && c !== r);
      const next = moves.find(n => n.id === t);
      chain = Math.max(chain, 1 + .45*extend + .2*Number(next?.safe || false) + .1*(next?.gain || 0));
    }
    const lost = unseen.filter(([s,t,r]) => t === m.id && !path.includes(s) &&
      (!now || r !== now[2]) && !future.some(e => e[2] === r)).length;
    const rare = m.delta.reduce((a,p,i) => a + p/(1+supply[i]-p),0);
    return m.gain + .095*chain + .07*Boolean(now) - .04*Math.min(lost,2) + .025*rare;
  }
  let best = pool[0], score = value(best);
  for (const m of pool.slice(1)) {
    const v = value(m);
    if (v > score || (v === score && m.id < best.id)) { best = m; score = v; }
  }
  return best.id;
}
