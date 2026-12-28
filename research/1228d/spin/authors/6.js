function act({targets,lead,gas,log}) {
  if (gas <= 1) return 'ship';
  const delta = lead - 4, want = new Set(targets);
  const rem = Array.from({length:9}, (_,i) => want.has(i) ? delta : 0);
  const known = new Set(), feeds = [];
  for (const {cmd,result} of log) {
    const [op,i,d] = cmd.split(' ');
    if (op === 'push' || op === 'trace') {
      if (!known.has(+i)) feeds.push(result);
      for (const j of result) known.add(j);
    }
    if (op === 'trim' || op === 'push')
      for (const j of result) rem[j] -= +d;
  }
  const cost = n => Math.ceil(Math.abs(n)/4);
  const step = n => Math.max(-4, Math.min(4,n));
  for (const group of feeds) {
    let best = 0, price = Infinity;
    for (const n of [0,...group.map(i => rem[i])]) {
      const c = group.reduce((s,i) => s + cost(rem[i]-n),cost(n));
      if (c < price) { price = c; best = n; }
    }
    if (best) return 'push '+group[0]+' '+step(best);
    const i = group.find(j => rem[j]);
    if (i !== undefined) return 'trim '+i+' '+step(rem[i]);
  }
  const left = targets.filter(i => rem[i]);
  if (!left.length) return 'ship';
  const direct = left.reduce((s,i) => s+cost(rem[i]),0);
  const score = i => left.reduce((s,j) =>
    s + Number(i%3 === j%3) + Number(Math.floor(i/3) === Math.floor(j/3)),0);
  const i = left.reduce((a,b) => score(b)>score(a) ? b : a);
  const spare = gas-1-direct;
  if (left.length === 1 || (left.length === 2 && spare >= 0 && cost(delta) === 1)
      || (spare === 0 && direct <= 4))
    return 'trim '+i+' '+step(rem[i]);
  if (spare === 1 && left.length < 5) return 'trace '+i;
  return 'push '+i+' '+step(rem[i]);
}
