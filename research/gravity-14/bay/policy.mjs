// Count a miss as conclusive evidence. In its absence, the log odds
// (base two) for reed being reliable are the difference in hit counts.
export function choose(s) {
  const {print: p, card, credit} = s;
  if (p.quay < 2 || credit < 2) return [];
  const other = card.lead === "tower" ? "ferry" : "tower";
  const fixes = [];
  if (p.wash !== card.mood) fixes.push("wash");
  if (!p.rig) fixes.push("rig");
  if (!p.wick) fixes.push("wick");

  let odds = 0;
  function observe(code, result) {
    if (code !== "reed" && code !== "kite") return;
    const sign = code === "reed" ? 1 : -1;
    if (result === "miss") odds = -sign * Infinity;
    else odds += sign;
  }
  for (const slip of s.book) observe(slip.code, slip.result);
  for (const r of s.receipts)
    r.orders.forEach((code, i) => observe(code, r.results[i]));

  const stop = {win: 0, spend: 0, orders: []};
  const memo = new Map();
  function plan(l, a, b, cash, evidence, pending) {
    const key = [l,a,b,cash,evidence,pending.length].join();
    if (memo.has(key)) return memo.get(key);
    let best = stop;
    function consider(win, spend, orders) {
      const diff = win - best.win;
      if (diff > 1e-12 || (Math.abs(diff) <= 1e-12 && spend < best.spend))
        best = {win, spend, orders};
    }
    // With a trusted press, enumerate final brightnesses. All fields
    // can advance in parallel, so the longest sequence sets delivery fees.
    const known = !Number.isFinite(evidence);
    const press = evidence >= 0 ? "reed" : "kite";
    for (let n = 0; n <= Math.ceil((10-l)/3); n++) {
      const target = Math.min(10, l + 3*n);
      if (target < 6) continue;
      const dims = x => Math.max(0, Math.ceil((x + 2 - target)/2));
      const x = dims(a), y = dims(b);
      const cost = n+x+y+pending.length+Math.max(n,x,y,Number(!!pending.length));
      if (cost > cash || (n && !known)) continue;
      const orders = [...pending];
      if (n) orders.push(press);
      if (x) orders.push(other);
      if (y) orders.push("quay");
      consider(1, cost, orders);
    }
    if (known || !best.spend && best.win) return best;

    // With no known miss, model a faulty press as hitting half the time.
    // Delay-free fixes and an early lift allow the most time for recovery.
    const raised = Math.min(10,l+3);
    if (raised > l && cash >= pending.length+2) {
      const trust = 1/(1+2**(-Math.abs(evidence)));
      const alt = press === "reed" ? "kite" : "reed";
      const sign = press === "reed" ? 1 : -1;
      for (const x of a > 4 ? [0,1] : [0])
      for (const y of b > 4 ? [0,1] : [0])
      for (const pair of [false,true]) {
        const orders = [...pending,press];
        if (pair) orders.push(alt);
        if (x) orders.push(other);
        if (y) orders.push("quay");
        const fee = orders.length+1;
        if (fee > cash || (best.win === 1 && fee >= best.spend)) continue;
        const next = (level, e) => plan(level,a-2*x,b-2*y,cash-fee,e,[]);
        // Paired orders always lift once. A miss from either reveals
        // the trusted press. Both hits leave relative odds unchanged.
        const hit = next(raised, pair ? evidence : evidence+sign);
        const miss = next(pair ? raised : l, -sign*Infinity);
        const prob = pair ? 0.5 : (1+trust)/2;
        consider(prob*hit.win+(1-prob)*miss.win,
                 fee+prob*hit.spend+(1-prob)*miss.spend, orders);
      }
    }
    memo.set(key,best);
    return best;
  }
  return plan(p[card.lead],p[other],p.quay,credit,odds,fixes).orders;
}
