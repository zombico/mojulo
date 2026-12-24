// A miss identifies the faulty workshop. Until then, prefer the longer
// record of successes, including any new evidence from our own orders.
function workshop({book, receipts}) {
  const hits = {reed: 0, kite: 0};
  const misses = new Set();
  function observe(code, result) {
    if (code !== 'reed' && code !== 'kite') return;
    if (result === 'miss') misses.add(code);
    else if (result === 'hit') hits[code]++;
  }
  for (const slip of book) observe(slip.code, slip.result);
  for (const {orders, results} of receipts)
    orders.forEach((code, i) => observe(code, results[i]));
  if (misses.has('reed')) return ['kite'];
  if (misses.has('kite')) return ['reed'];
  return hits.kite > hits.reed ? ['kite', 'reed'] : ['reed', 'kite'];
}

export function choose(s) {
  const {credit, card, print: p} = s;
  if (credit < 2) return [];
  const lead = card.lead;
  const other = lead === 'ferry' ? 'tower' : 'ferry';
  const extras = [];
  if (p.wash !== card.mood) extras.push('wash');
  if (!p.rig) extras.push('rig');
  if (!p.wick) extras.push('wick');

  // Every useful field can advance once per delivery. For a given
  // final lead, only the minimum required reductions are useful.
  let best;
  const maxLifts = Math.ceil((10 - p[lead]) / 3);
  for (let lifts = 0; lifts <= maxLifts; lifts++) {
    const top = Math.min(10, p[lead] + 3 * lifts);
    if (top < 6) continue;
    const cuts = value => Math.max(0, Math.ceil((value - top + 2) / 2));
    const side = cuts(p[other]);
    const quay = cuts(p.quay);
    const rounds = Math.max(lifts, side, quay, Number(extras.length > 0));
    const cost = rounds + lifts + side + quay + extras.length;
    if (!best || cost < best.cost) best = {lifts, side, quay, rounds, cost};
  }
  if (best.cost > credit || p.quay < 2) return [];
  const orders = [...extras];
  if (best.side) orders.push(other);
  if (best.quay) orders.push('quay');
  if (best.lifts) {
    const [first, backup] = workshop(s);
    orders.push(first);
    // A miss costs just one extra credit if the retry can share a
    // later delivery. Otherwise insure the lift when only one is spare.
    if (backup && credit === best.cost + 1 && best.lifts === best.rounds)
      orders.push(backup);
  }
  return orders;
}
