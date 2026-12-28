export function choose({kind, want, options, left, history}) {
  const all = new Map(history.map(h => [h.option.id, h.option]));
  for (const o of options) all.set(o.id, o);
  const compact = all.size <= 4;
  let best = -Infinity, pick;
  for (const o of options) {
    const p = [0,1].map(s => {
      if (o.seen[s] !== null) return 1;
      if (kind === "lift") {
        const easy = o.kg <= o.solo, hard = o.kg > o.team || o.watch;
        const joint = easy ? .002 : hard ? .001 : s ? .91 : .025;
        const solo = easy ? .989 : .001;
        return want[s] === "solo" ? solo : want[s] === "joint" ? joint : 1-solo-joint;
      }
      const readings = history.filter(h => h.side === s).map(h => [h.option,h.outcome]);
      for (const a of options) if (a.seen[s] !== null) readings.push([a,a.seen[s]]);
      if (want[s] === "blocked") return .02;
      let mass = 0, win = 0;
      for (const rate of s ? [0] : [0,0,30,60]) {
        const time = a => a.ticks - rate*a.inspection;
        const vals = [...new Set([...all.values()].map(time))].sort((a,b)=>a-b);
        for (let k=0; k<=vals.length; k++) {
          const result = a => vals.indexOf(time(a)) < k ? "safe" : "exposed";
          let weight = (1 + (s ? .6 : -.6)*(2*k/vals.length-1))/(vals.length+1);
          for (const [a,r] of readings) if (r !== "blocked" && result(a)!==r) weight *= .008;
          mass += weight;
          if (result(o) === want[s]) win += weight;
        }
      }
      return win/mass;
    });
    const partial = o.seen.some(x => x !== null);
    const side = o.seen[0] !== null ? 1 : o.seen[1] !== null ? 0 : +(p[1]<p[0]);
    const score = compact ? (partial ? 2 : 1-p[side]+.04*p[1-side]) :
      partial ? (left === 1 ? 2 : 1.7*p[1-side]) : p[0]*p[1]/(1+.45*p[side]);
    if (score > best) { best = score; pick = [o.id,side]; }
  }
  return pick;
}
