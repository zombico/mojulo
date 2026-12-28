export function choose({goal,claims,open,path,left,links,moves}) {
  const viable = moves.filter(m => m.safe);
  const pool = viable.length ? viable : moves;
  const last = path.slice(-1);
  const known = new Set(links.filter(([a,b]) => path.includes(a+b)).map(l => l[2]));
  const pending = links.filter(([a,b,r]) => !known.has(r) && !path.includes(b)
    && (a === last || !path.includes(a)));
  const supply = open.map((_,i) => pool.reduce((s,m) => s+m.delta[i],0));
  let pick = pool[0], best = -Infinity;
  for (const m of pool) {
    const bonus = pending.find(([a,b]) => a === last && b === m.id);
    const future = pending.filter(([a,b,r]) => a === m.id && r !== bonus?.[2]);
    const options = new Set(future.map(l => l[2])).size;
    const next = moves.filter(n => future.some(l => l[1] === n.id));
    const follow = next.reduce((v,n) => Math.max(v, n.delta.reduce((s,d,i) =>
      s + d*(1-m.delta[i]), 0)), 0);
    const rare = m.delta.reduce((s,d,i) => s+d/(0.5+supply[i]),0);
    const extra = (bonus ? 0.19 : 0) + 0.24*options/(1+options)
      + 0.1*Math.min(follow,2) + 0.13*rare;
    const score = m.gain + (left > 1 ? extra : 0);
    if (score > best || (score === best && m.id < pick.id)) {
      pick = m;
      best = score;
    }
  }
  return pick.id;
}
