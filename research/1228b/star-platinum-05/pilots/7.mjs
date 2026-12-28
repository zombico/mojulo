export function choose({goal,claims,open,path,left,links,moves}) {
  const pool = moves.some(m => m.safe) ? moves.filter(m => m.safe) : moves;
  const fresh = links.filter(([a,b,r]) =>
    !links.some(([x,y,s]) => s === r && path.includes(x+y)));
  function score(m) {
    const hit = fresh.find(([a,b]) => a === path[path.length-1] && b === m.id);
    let follow = 0, options = 0;
    if (left > 1) for (const [a,b,r] of fresh) {
      if (a !== m.id || (hit && hit[2] === r)) continue;
      const n = moves.find(v => v.id === b);
      if (!n) continue;
      options++;
      const chain = left > 2 && fresh.some(([x,y,s]) =>
        x === b && y !== a && !path.includes(y) && s !== r && (!hit || s !== hit[2]));
      follow = Math.max(follow, 0.22 + 0.08*Math.min(n.gain,2) + 0.09*Number(chain));
    }
    const spread = m.angle === null ? 0 : (90-m.angle)/90;
    return m.gain + 0.14*Number(!!hit) + follow + 0.025*Math.min(options,3) + 0.04*spread;
  }
  let best = pool[0], value = -Infinity;
  for (const m of pool) {
    const v = score(m);
    if (v > value || (v === value && m.id < best.id)) {
      best = m;
      value = v;
    }
  }
  return best.id;
}
