export function choose({goal,claims,open,path,left,links,moves}) {
  const options = moves.some(m => m.safe) ? moves.filter(m => m.safe) : moves;
  const read = new Set(links.filter(([a,b]) => path.includes(a+b)).map(l => l[2]));
  const pending = links.filter(([,b,r]) => !path.includes(b) && !read.has(r));
  const supply = open.map((_,i) => options.reduce((s,m) => s + m.delta[i], 0));
  function score(m) {
    const bonus = pending.find(([a,b]) => a === path.at(-1) && b === m.id);
    const next = new Set(pending.filter(([a,,r]) => a === m.id && r !== bonus?.[2]).map(l => l[2]));
    const rare = m.delta.reduce((s,p,i) => s + p / (1 + supply[i]), 0);
    const flexibility = left > 1 ? next.size / (1 + next.size) : 0;
    return m.gain + 0.08 * rare + 0.12 * Number(!!bonus) + 0.18 * flexibility;
  }
  return options.reduce((a,b) => {
    const d = score(b) - score(a);
    if (Math.abs(d) > 1e-10) return d > 0 ? b : a;
    const angle = (b.angle ?? 180) - (a.angle ?? 180);
    return angle < 0 || (angle === 0 && b.id < a.id) ? b : a;
  }).id;
}
