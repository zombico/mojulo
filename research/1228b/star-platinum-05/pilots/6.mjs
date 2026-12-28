export function choose({goal,claims,open,path,left,links,moves}) {
  const pool = moves.some(m => m.safe) ? moves.filter(m => m.safe) : moves;
  const available = new Map(moves.map(m => [m.id,m.gain]));
  const seen = new Set();
  for (const [a,b,r] of links) if (path.includes(a+b)) seen.add(r);
  const last = path[path.length-1];
  const remaining = open.filter(Boolean).length;
  function score(m) {
    const now = new Set(links.filter(([a,b]) => a===last && b===m.id).map(l=>l[2]));
    const next = new Set(), lost = new Set();
    let follow = 0;
    for (const [a,b,r] of links) {
      if (seen.has(r) || now.has(r)) continue;
      if (a===m.id && available.has(b) && left>1) {
        next.add(r);
        follow = Math.max(follow,available.get(b));
      }
      if (b===m.id && available.has(a) && left>1) lost.add(r);
    }
    const bonus = [...now].some(r => !seen.has(r)) ? 0.19 : 0;
    const setup = next.size ? 0.26 + 0.05*Math.min(next.size-1,2) + 0.06*Math.min(follow,2) : 0;
    const finish = m.delta.filter((d,i)=>open[i]).reduce((p,d)=>p*d,1);
    if (m.gain >= remaining-1e-9) return 100;
    return m.gain + setup + bonus - 0.11*Math.min(lost.size,2) + 0.2*finish;
  }
  let best = pool[0], high = score(best);
  for (const m of pool) {
    const s = score(m);
    if (s>high || (s===high && m.id<best.id)) { best=m; high=s; }
  }
  return best.id;
}
