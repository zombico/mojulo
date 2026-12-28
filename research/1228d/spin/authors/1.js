function act({targets,lead,gas,log}) {
  if (gas <= 1) return "ship";
  const ids = Array.from({length:9}, (_,i)=>i);
  const need = ids.map(i => targets.includes(i) ? lead-4 : 0);
  const seen = new Set(), feeds = [];
  for (const {cmd,result} of log) {
    const [op,,d] = cmd.split(" ");
    if (op === "push" || op === "trim")
      for (const i of result) need[i] -= Number(d);
    if ((op === "push" || op === "trace") && !seen.has(result[0])) {
      feeds.push(result);
      for (const i of result) seen.add(i);
    }
  }
  const cost = x => Math.ceil(Math.abs(x)/4);
  const step = x => Math.max(-4,Math.min(4,x));
  const trim = i => "trim "+i+" "+step(need[i]);
  const push = (i,x) => "push "+i+" "+step(x);
  let known = 0, next;
  for (const group of feeds) {
    const expense = x => group.reduce((s,i)=>s+cost(need[i]-x),cost(x));
    let shift = 0, best = expense(0);
    for (const base of [0,...group.map(i=>need[i])]) {
      for (let x=base-3; x<=base+3; x++) {
        const c = expense(x);
        if (c < best) { shift=x; best=c; }
      }
    }
    known += best;
    if (!next && best)
      next = shift ? push(group[0],shift) : trim(group.find(i=>need[i]));
  }
  const free = ids.filter(i=>!seen.has(i));
  const todo = free.filter(i=>need[i]);
  if (!todo.length) return next || "ship";
  const spare = gas-1-known-todo.reduce((s,i)=>s+cost(need[i]),0);
  const misses = free.length-todo.length;
  if (todo.length>1 && (spare<0 ||
      (spare>=Math.min(2,misses) && todo.length-1>misses))) {
    const score = i => todo.reduce((s,j) => s +
      (i%3===j%3 ? 1 : 0) + (Math.floor(i/3)===Math.floor(j/3) ? 1 : 0),0);
    const i = todo.reduce((a,b)=>score(b)>score(a) ? b : a);
    return push(i,need[i]);
  }
  return next || trim(todo[0]);
}
