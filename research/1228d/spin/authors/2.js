function act({targets,lead,gas,log}) {
  const d = lead - 4, steps = Math.ceil(Math.abs(d)/4);
  if (!d || !targets.length || gas <= 1 || steps > gas + log.length - 1) return "ship";
  const moves = (kind,i,amount) => {
    const out = [];
    while (amount) {
      const v = Math.max(-4,Math.min(4,amount));
      out.push(kind+" "+i+" "+v);
      amount -= v;
    }
    return out;
  };
  const trims = (ids,v) => ids.flatMap(i => moves("trim",i,v));
  let left = targets.slice(), blanks = 9-left.length, queue = [];
  for (const {cmd,result} of log) {
    if (queue.length) {
      queue.shift();
      continue;
    }
    const [kind,i,v] = cmd.split(" ");
    if (kind === "trim") {
      queue = trims(left,d).slice(1);
      left = [];
      continue;
    }
    if (kind !== "push" && kind !== "trace") continue;
    const hit = result.filter(j => left.includes(j));
    const miss = result.filter(j => !left.includes(j));
    left = left.filter(j => !result.includes(j));
    blanks -= miss.length;
    const applied = kind === "push" ? Number(v) : 0;
    const shared = moves("push",i,d-applied).concat(trims(miss,-d));
    const personal = moves("push",i,-applied).concat(trims(hit,d));
    queue = shared.length <= personal.length ? shared : personal;
  }
  if (queue.length) return queue[0];
  if (!left.length || gas <= steps) return "ship";
  const n = left.length, spare = gas-1-n*steps;
  const score = i => left.reduce((s,j) =>
    s + Number(Math.floor(i/3) === Math.floor(j/3)) + Number(i%3 === j%3),0);
  const first = left.reduce((a,b) => score(b) > score(a) ? b : a);
  if (n === 1) return trims(left,d)[0];
  const risk = Math.min(2,blanks*steps);
  if (spare < 0 || spare >= risk) return moves("push",first,d)[0];
  if (spare >= 1 && (n-1)*steps > 1) return "trace "+first;
  return trims(left,d)[0];
}
