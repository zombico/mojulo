function act({targets,lead,gas,log}) {
  if (gas <= 1 || lead === 4) return 'ship';
  const need = Array.from({length:9},(_,i) => targets.includes(i) ? lead-4 : 0);
  const known = new Set(), groups = [];
  for (const {cmd,result} of log) {
    const [op,i,d] = cmd.split(' ');
    if ((op === 'push' || op === 'trace') && !known.has(+i)) {
      groups.push(result);
      for (const j of result) known.add(j);
    }
    if (op === 'push' || op === 'trim')
      for (const j of result) need[j] -= +d;
  }
  const cost = d => Math.ceil(Math.abs(d)/4);
  const step = d => Math.max(-4,Math.min(4,d));
  for (const group of groups) {
    const price = x => cost(x) + group.reduce((s,j) => s + cost(need[j]-x),0);
    let best = 0;
    for (const j of group) {
      for (let r=-3;r<=3;r++) {
        const x = need[j]+r;
        if (price(x) < price(best)) best = x;
      }
    }
    if (best) return 'push '+group[0]+' '+step(best);
    const j = group.find(i => need[i]);
    if (j !== undefined) return 'trim '+j+' '+step(need[j]);
  }
  const todo = targets.filter(i => need[i]);
  if (!todo.length) return 'ship';
  const related = i => todo.filter(j => i%3 === j%3 || (i/3|0) === (j/3|0)).length;
  const i = todo.reduce((a,b) => related(b)>related(a) ? b : a);
  const total = todo.reduce((s,j) => s+cost(need[j]),0);
  const slack = gas-1-total;
  if (todo.length > 1) {
    if (slack >= 2 || slack < 0) return 'push '+i+' '+step(need[i]);
    if (slack === 1 && total-cost(need[i]) > 1) return 'trace '+i;
  }
  return 'trim '+i+' '+step(need[i]);
}
