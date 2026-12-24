// For a given number of successful lifts, only the minimum dimming
// of each other shape can help. Distinct fields can all start together.
function plan(card, p) {
  if (p.quay < 2) return null;
  const other = card.lead === "ferry" ? "tower" : "ferry";
  const extras = [];
  if (p.wash !== card.mood) extras.push("wash");
  if (!p.rig) extras.push("rig");
  if (!p.wick) extras.push("wick");

  let best = null;
  for (let lifts = 0; lifts <= 4; lifts++) {
    const level = Math.min(10, p[card.lead] + 3 * lifts);
    if (level < 6) continue;
    const lower = x => Math.max(0, Math.ceil((x + 2 - level) / 2));
    const rival = lower(p[other]);
    const quay = lower(p.quay);
    const rounds = Math.max(lifts, rival, quay, Number(extras.length > 0));
    const cost = lifts + rival + quay + extras.length + rounds;
    if (!best || cost < best.cost) {
      const orders = extras.slice();
      if (rival) orders.push(other);
      if (quay) orders.push("quay");
      best = {cost, lifts, orders};
    }
    if (level === 10) break;
  }
  return best;
}

export function choose(s) {
  const next = plan(s.card, s.print);
  if (!next || next.cost > s.credit) return [];
  const {orders, lifts} = next;
  if (!lifts) return orders;

  const hits = {reed: 0, kite: 0};
  let reliable;
  function record(code, result) {
    if (code !== "reed" && code !== "kite") return;
    if (result === "miss") reliable = code === "reed" ? "kite" : "reed";
    else hits[code]++;
  }
  for (const slip of s.book) record(slip.code, slip.result);
  for (const receipt of s.receipts) {
    receipt.orders.forEach((code, i) => record(code, receipt.results[i]));
  }
  if (reliable) return [...orders, reliable];

  // A miss identifies the good press. Check whether the resulting
  // print would still be affordable before buying insurance.
  const preferred = hits.reed >= hits.kite ? "reed" : "kite";
  if (next.cost < s.credit) {
    const after = {...s.print};
    for (const code of orders) {
      if (code === "wash") after.wash = s.card.mood;
      else if (code === "rig" || code === "wick") after[code] = true;
      else after[code] = Math.max(0, after[code] - 2);
    }
    if (orders.length + 2 + plan(s.card, after).cost > s.credit) {
      return [...orders, "reed", "kite"];
    }
  }
  return [...orders, preferred];
}
