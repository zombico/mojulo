export function choose({goal,claims,open,path,left,links,moves}) {
  const seen = new Set();
  for (const [a,b,r] of links)
    if (path.includes(a+b)) seen.add(r);
  const remaining = new Map(moves.map(m => [m.id,m]));
  function value(m) {
    const now = new Set(seen);
    for (const [a,b,r] of links)
      if (a === path.at(-1) && b === m.id) now.add(r);
    const options = new Set(), lost = new Set();
    let follow = 0;
    for (const [a,b,r] of links) {
      if (now.has(r) || !remaining.has(a) || !remaining.has(b)) continue;
      if (b === m.id) lost.add(r);
      if (a !== m.id || left < 2) continue;
      options.add(r);
      const next = remaining.get(b);
      const chain = left > 2 && links.some(([x,y,z]) =>
        x === b && y !== m.id && remaining.has(y) && z !== r && !now.has(z));
      follow = Math.max(follow, 0.16 + 0.06 * Number(chain) + 0.03 * next.gain);
    }
    return 100 * Number(m.safe) + m.gain + 0.24 * (now.size - seen.size)
      + follow + 0.018 * options.size - 0.045 * lost.size
      - 0.0001 * (m.angle ?? 90);
  }
  let best = moves[0], score = -Infinity;
  for (const m of moves) {
    const v = value(m);
    if (v > score || (v === score && m.id < best.id)) {
      best = m;
      score = v;
    }
  }
  return best.id;
}
