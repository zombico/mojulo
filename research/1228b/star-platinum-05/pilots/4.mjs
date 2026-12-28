export function choose({goal,claims,open,path,left,links,moves}) {
  const safe = moves.filter(m => m.safe);
  const choices = safe.length ? safe : moves;
  const fresh = links.filter(([a,b,r]) =>
    !links.some(([x,y,s]) => s === r && path.includes(x+y)));
  const edge = (a,b) => fresh.find(([x,y]) => a === x && b === y);
  const prev = path[path.length-1];
  let best = choices[0], high = -Infinity;
  for (const m of choices) {
    const now = edge(prev,m.id);
    let next = 0, out = 0, lost = 0;
    if (left > 1) for (const n of moves) {
      if (m.id === n.id) continue;
      const forward = edge(m.id,n.id), back = edge(n.id,m.id);
      const bonus = forward && (!now || forward[2] !== now[2]);
      if (bonus) out++;
      if (back && (!now || back[2] !== now[2]) && !bonus) lost++;
      const overlap = n.delta.reduce((s,p,i) => s + p*m.delta[i],0);
      const value = n.gain - 0.65*overlap + (bonus ? 0.44 : 0);
      next = Math.max(next, value * (n.safe ? 1 : 0.85));
    }
    const score = m.gain + (left > 1 ? 0.45*next + (now ? 0.18 : 0)
      + 0.055*Math.sqrt(out) - 0.035*Math.sqrt(lost) : 0);
    if (score > high) { high = score; best = m; }
  }
  return best.id;
}
