export function choose({goal,claims,open,path,left,links,moves}) {
  const pool = moves.some(m => m.safe) ? moves.filter(m => m.safe) : moves;
  const prev = path.slice(-1);
  const fresh = links.filter(([a,b,r]) => !links.some(([x,y,t]) =>
    r === t && path.includes(x+y)));
  const edge = (a,b) => fresh.find(([x,y]) => x === a && y === b);
  const mass = open.map((_,i) => pool.reduce((s,m) => s + m.delta[i], 0));
  function value(m) {
    const now = edge(prev,m.id);
    const reach = m.delta.reduce((s,p,i) => s + p / (1 + mass[i] - p), 0);
    const spread = m.angle === null ? 0 : Math.cos(m.angle * Math.PI / 180);
    let follow = 0, branches = 0, lost = 0;
    if (left > 1) for (const n of moves) {
      if (m.id === n.id) continue;
      const out = edge(m.id,n.id), into = edge(n.id,m.id);
      if (out && out[2] !== now?.[2]) {
        branches++;
        const extra = n.delta.reduce((s,p,i) => s + p * (1 - m.delta[i]), 0);
        follow = Math.max(follow, 0.21 + 0.09 * Math.min(extra,2) + 0.03 * n.safe);
      }
      if (into && into[2] !== now?.[2]) lost++;
    }
    return m.gain + 0.12 * reach + 0.045 * spread + (now ? 0.24 : 0)
      + follow + 0.045 * Math.min(branches,3) - 0.05 * Math.min(lost,3);
  }
  return pool.reduce((a,b) => value(b) > value(a) ? b : a).id;
}
