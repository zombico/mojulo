function act({targets,lead,gas,log}) {
  const all = Array.from({length:9},(_,i)=>i);
  const diff = all.map(i=>targets.includes(i)?lead-4:0);
  const groups = [], known = new Set();
  const clip = d=>Math.max(-4,Math.min(4,d));
  const cost = d=>Math.ceil(Math.abs(d)/4);
  for (const {cmd,result} of log) {
    const [op,i,d] = cmd.split(" ");
    if (op==="ship") return "ship";
    if (op==="push" || op==="trace") {
      if (!known.has(+i)) groups.push(result);
      for (const j of result) known.add(j);
    }
    if (op==="push" || op==="trim") for (const j of result) diff[j]-=+d;
  }
  if (gas<=1 || diff.every(d=>!d)) return "ship";
  let fixed=0, next="";
  for (const g of groups) {
    const price = x=>g.reduce((s,i)=>s+cost(diff[i]-x),cost(x));
    let delta=0;
    for (const i of g) {
      const x=diff[i];
      if (price(x)<price(delta)) delta=x;
    }
    fixed+=price(delta);
    const j=g.find(i=>diff[i]);
    if (!next && j!==undefined) next=delta ?
      "push "+g[0]+" "+clip(delta) : "trim "+j+" "+clip(diff[j]);
  }
  const unseen=all.filter(i=>!known.has(i));
  const todo=unseen.filter(i=>diff[i]);
  if (!todo.length) return next || "ship";
  const score=i=>todo.reduce((s,j)=>s+Number(i%3===j%3)+Number((i/3|0)===(j/3|0)),0);
  const i=todo.reduce((a,b)=>score(b)>score(a)?b:a);
  const direct=todo.reduce((s,j)=>s+cost(diff[j]),0);
  const spare=gas-1-fixed-direct;
  const extra=Math.min(2,unseen.length-todo.length);
  if (todo.length>1 && (spare<0 || spare>=extra))
    return "push "+i+" "+clip(diff[i]);
  return next || "trim "+i+" "+clip(diff[i]);
}
