/**
 * THE METRO'S HIGHWAYS — its expressways, elevated on piers over its arterials and along its shore, so its far
 * neighbourhoods and the towns it composes are joined to its core and to the country beyond its edge (a lakeshore
 * expressway over the water's edge, a crosstown over its far arterial, cross highways over its outermost arterials the
 * other way, flying over the crosstown where they meet and joining the shore's where they reach it).
 *
 *   highwaysOf(d) → [{ id, role, along, axis, at, lo, hi, w, lanes, H, stations: [u, z, …], piers: [{ u, cols: [off] }],
 *                    corridor: [x0, y0, x1, y1], joins: [id], over: [id] }]: `axis` 'x' (it runs east-west, `at` its y) or 'y'; `lo`…`hi` its run;
 *                    `stations` its deck's top every STATION metres along it (u the axis coordinate ascending); its
 *                    piers, each its columns' offsets across it (a pair in its arterial's kerb lanes, or one under its
 *                    middle over the water); `corridor` the ground its deck and its clearance stand over
 *   highwayPlan(M, { lines, water, seat, frame }) → [{ role, along }]: the lines they run on, chosen before the blocks
 *                  are cut, so an arterial that carries one is laid to its corridor
 *   corridorHalf(lanes)   a highway's corridor's half-width: its deck's half and HIGHWAY.side's clearance each side
 *   deckAt(h, u)   its deck's top at u
 *   HIGHWAY        its numbers: a lane, a shoulder, the median, the deck's depth, a pier's stride, the clearance and the
 *                  rise it flies over another by, the steepest it climbs, the clearance kept each side of its deck
 *   RAMP           a ramp's numbers: its width, the room the corridor keeps for it each side, its grade, how far short of
 *                  a crossing it lands, the barrier left open where it meets the deck
 *   rampsOf(d)     → [{ id, highway, axis, at: [across], side, u0, u1, z0, z1, w, port? }]: a district with a dock's ramps
 *                  (design.js `dock`): at each arterial a land highway crosses, one each side, beside its deck, from the
 *                  deck's top (u0, z0) down to the street (u1, z1) short of the crossing, the way its traffic runs on
 *                  that side; and one from the shore's highway down into the port, on its water side. Driven both ways
 *   DIAMOND        a diamond's numbers: the slip road's lead to its crossing, the longest ramp laid, the clearance over a mouth
 *   diamondsOf(d, { dock? }) → { ramps, slips, refused }: `ramps: 'diamond'`'s ramps (see it below): an off ramp and an
 *                  on ramp each side of each crossing, each foot on a slip road to the crossing street's kerb; those that
 *                  would not fit left out and said why
 *   rampsLaw(d, { ramps, refused }) → { law: 'ramps', ok, value }: each foot on its slip road, none over another
 *   highwayLaws(d, hs) → [{ law, ok, value }]: each no steeper than it climbs, clear of the ground under it, a flyover
 *                  clear of the deck it crosses, its corridor clear of every block (no neighbourhood within its deck and
 *                  its clearance)
 *
 * Metres, the design's frame. Pure; no dice (where it runs is the metro's lines).
 */
const r2 = (v) => Math.round(v * 100) / 100 + 0, r3 = (v) => Math.round(v * 1000) / 1000 + 0;
export const HIGHWAY = Object.freeze({ lane: 3.6, shoulder: 1.2, median: 1, depth: 1.8, pier: 32, station: 16, clear: 5.2, fly: 8, grade: 0.045, offshore: 22, smooth: 60, side: 3 });

/** Its deck's width: its lanes each way, a shoulder each side of them, the median between. */
export const deckWidth = (lanes) => r2(2 * (lanes * HIGHWAY.lane + 2 * HIGHWAY.shoulder) + HIGHWAY.median);

/** Its deck's top at u along it. */
export function deckAt(h, u) {
  const g = h.stations, n = g.length / 2;
  if (u <= g[0]) return g[1];
  if (u >= g[2 * n - 2]) return g[2 * n - 1];
  let a = 0, b = n - 1;
  while (b - a > 1) { const k = (a + b) >> 1; if (g[2 * k] <= u) a = k; else b = k; }
  return g[2 * a + 1] + ((g[2 * b + 1] - g[2 * a + 1]) * (u - g[2 * a])) / (g[2 * b] - g[2 * a] || 1e-6);
}

/** The lines a metro's highways run on, chosen before its blocks are cut (so an arterial that carries one is laid
 *  wide enough for its corridor): by its `highways` setting (count, along), the shore first, the crosstown, the cross
 *  highways. → [{ role, along }] ('shore' or an arterial's id). */
export function highwayPlan(M, { lines, water, seat, frame }) {
  const H0 = M.highways;
  if (!H0 || !(H0.count > 0)) return [];
  // the shore it runs along: the side its land falls toward, else the first of its water
  const sides = water.map((x) => x.side), shore = sides.includes(M.fall?.toward) ? M.fall.toward : sides[0];
  const along = (side) => (side === 's' || side === 'n' ? 'x' : 'y');
  const plan = [];
  if (H0.along) for (const a of H0.along) plan.push(a === 'shore' ? { role: 'shore', along: 'shore' } : { role: 'arterial', along: a });
  else {
    if (shore) plan.push({ role: 'shore', along: 'shore' });
    // (the crosstown: the arterial along the shore farthest from it; the cross highways: the outermost arterials the
    // other way, either side of the seat; without a shore, the metro's long way)
    const ax = shore ? along(shore) : frame.W >= frame.D ? 'x' : 'y', lineAxis = (a) => (a === 'x' ? 'ew' : 'ns');
    const par = lines.filter((l) => l.axis === lineAxis(ax) && l.rank !== 'spine'), crs = lines.filter((l) => l.axis !== lineAxis(ax) && l.rank !== 'spine');
    const fromShore = (l) => (shore === 's' || shore === 'w' ? l.at : -l.at);
    const far = par.slice().sort((p, q) => fromShore(q) - fromShore(p))[0];
    if (far) plan.push({ role: 'crosstown', along: far.id });
    const mid = ax === 'x' ? seat[0] : seat[1], lo = crs.filter((l) => l.at < mid).sort((p, q) => p.at - q.at)[0], hi = crs.filter((l) => l.at > mid).sort((p, q) => q.at - p.at)[0];
    for (const l of [lo, hi]) if (l) plan.push({ role: 'cross', along: l.id });
    if (!shore && !far) plan.splice(0);
  }
  return plan.slice(0, H0.count);
}

/** A highway's CORRIDOR's half-width: its deck's half and the clearance kept each side of it (m), the right-of-way an
 *  arterial that carries one is laid to, so no block, and nothing built on one, stands under or against its deck. */
export const corridorHalf = (lanes) => r2(deckWidth(lanes) / 2 + HIGHWAY.side);

/** The highways a metro runs: by its `highways` setting (count, lanes, height, along), each on its line. */
export function highwaysOf(d) {
  const H0 = d.metro.highways;
  if (!H0 || !(H0.count > 0)) return [];
  const S = d.land.S, [lx0, ly0, lx1, ly1] = d.land.rect, w = deckWidth(H0.lanes);
  const sides = d.water.map((x) => x.side), shore = sides.includes(d.metro.fall?.toward) ? d.metro.fall.toward : sides[0];
  const along = (side) => (side === 's' || side === 'n' ? 'x' : 'y');
  const chosen = highwayPlan(d.metro, d);
  // each laid at grade-plus-its-height along its line, smoothed and held to its grade
  const out = chosen.map((p, k) => {
    const id = `hw-${k}`;
    if (p.along === 'shore') {
      const axis = along(shore), at = r3(shore === 's' ? ly0 - HIGHWAY.offshore : shore === 'n' ? ly1 + HIGHWAY.offshore : shore === 'w' ? lx0 - HIGHWAY.offshore : lx1 + HIGHWAY.offshore);
      const edge = shore === 's' ? ly0 : shore === 'n' ? ly1 : shore === 'w' ? lx0 : lx1;
      const [lo, hi] = axis === 'x' ? [lx0, lx1] : [ly0, ly1];
      // (over the waterfront's boulevard where its shore is reclaimed, waterfront.js: on its median, on its ground)
      const bv = d.waterfront?.find((W) => W.side === shore)?.boulevard;
      if (bv) { const tc = (bv.t0 + bv.t1) / 2, at2 = r3(shore === 's' ? edge - tc : shore === 'n' ? edge + tc : shore === 'w' ? edge - tc : edge + tc); return { id, role: 'shore', along: 'shore', axis, at: at2, lo, hi, w, lanes: H0.lanes, H: H0.height, ground: (u) => (axis === 'x' ? S(u, edge) : S(edge, u)), boulevard: true }; }
      return { id, role: 'shore', along: 'shore', axis, at, lo, hi, w, lanes: H0.lanes, H: H0.height, ground: (u) => (axis === 'x' ? S(u, edge) : S(edge, u)), water: true };
    }
    const l = d.lines.find((x) => x.id === p.along);
    if (!l) throw new Error(`geocity: highways.along '${p.along}' is not an arterial or 'shore' (${d.lines.map((x) => x.id).join(', ')})`);
    const axis = l.axis === 'ew' ? 'x' : 'y', [lo, hi] = axis === 'x' ? [lx0, lx1] : [ly0, ly1];
    return { id, role: p.role, along: l.id, axis, at: l.at, lo, hi, w, lanes: H0.lanes, H: H0.height, line: l, ground: (u) => (axis === 'x' ? S(u, l.at) : S(l.at, u)) };
  });
  // (a highway the other way from the shore's ends at the shore's deck: joined, its end on the shore's level)
  const shoreHw = out.find((h) => h.role === 'shore');
  for (const h of out) if (shoreHw && h !== shoreHw && h.axis !== shoreHw.axis) {
    const toLo = shoreHw.at < h.lo + (h.hi - h.lo) / 2;
    if (toLo) h.lo = shoreHw.at + shoreHw.w / 2; else h.hi = shoreHw.at - shoreHw.w / 2;
    h.joins = [shoreHw.id];
  }
  // the deck's top: the ground smoothed along it, its height over it, held to the grade between stations
  for (const h of out) {
    const n = Math.max(2, Math.ceil((h.hi - h.lo) / HIGHWAY.station)), us = Array.from({ length: n + 1 }, (_, i) => h.lo + ((h.hi - h.lo) * i) / n);
    const g = us.map((u) => { let s = 0, c = 0; for (let o = -HIGHWAY.smooth; o <= HIGHWAY.smooth; o += 10) { const v = Math.min(h.hi, Math.max(h.lo, u + o)); s += h.ground(v); c++; } return s / c; });
    h.z = us.map((u, i) => Math.max(g[i], h.ground(u)) + h.H);
    h.us = us;
  }
  // Only raise a deck. Finish grading the lower road before measuring a flyover.
  function grade(h) {
    const most = HIGHWAY.grade * (h.hi - h.lo) / (h.us.length - 1);
    for (let i = 1; i < h.z.length; i++) h.z[i] = Math.max(h.z[i], h.z[i - 1] - most);
    for (let i = h.z.length - 2; i >= 0; i--) h.z[i] = Math.max(h.z[i], h.z[i + 1] - most);
  }
  for (const h of out) grade(h);
  for (const h of out.filter(x => x.role === 'cross')) {
    for (const o of out) {
      if (o.axis === h.axis || o.role === 'shore' || o.role === 'cross') continue;
      if (o.at < h.lo || o.at > h.hi || h.at < o.lo || h.at > o.hi) continue;
      const top = deckProfile(o, h.at) + HIGHWAY.fly;
      h.us.forEach((u, i) => {
        if (Math.abs(u - o.at) <= o.w / 2 + HIGHWAY.station) h.z[i] = Math.max(h.z[i], top);
      });
      (h.over ??= []).push(o.id);
    }
    grade(h);
  }
  // A join constrains the entire width of the mouth. Share the higher elevation
  // and propagate it along both decks until neither grade pass moves a joint.
  const joins = out.filter(h => h.joins).map(h => {
    const end = Math.abs(h.lo - shoreHw.at) < Math.abs(h.hi - shoreHw.at) ? 0 : h.us.length - 1;
    const mouth = shoreHw.us.flatMap((u, i) => Math.abs(u - h.at) <= h.w / 2 + HIGHWAY.station ? [i] : []);
    return { h, end, mouth };
  });
  for (let pass = 0; pass <= joins.length && joins.length; pass++) {
    for (const { h, end, mouth } of joins) {
      const z = Math.max(h.z[end], ...mouth.map(i => shoreHw.z[i]));
      h.z[end] = z;
      for (const i of mouth) shoreHw.z[i] = z;
      grade(h);
    }
    grade(shoreHw);
  }
  return out.map((h) => {
    const piers = [], crossings = (h.line ? d.lines.filter((l) => l.axis !== h.line.axis) : []).map((l) => [l.at - l.half - 2, l.at + l.half + 2]);
    // its piers every stride, none in a crossing (moved on past it); a pair in its arterial's kerb lanes, one under its
    // middle over the water
    const cols = h.boulevard ? [0] : h.line ? (() => { const pk = h.line.bands.filter((b) => b.kind === 'parking'); return pk.length === 2 ? pk.map((b) => r2((b.from + b.to) / 2)) : [r2(-h.line.road / 2 - 0.6), r2(h.line.road / 2 + 0.6)]; })() : [0];
    for (let u = h.lo + HIGHWAY.pier / 2; u <= h.hi - 4; u += HIGHWAY.pier) {
      let v = u;
      const hit = crossings.find(([a, b]) => v > a && v < b);
      if (hit) v = hit[1] + 1;
      if (v > h.hi - 4 || piers.some((p) => Math.abs(p.u - v) < HIGHWAY.pier * 0.6)) continue;
      piers.push({ u: r2(v), cols });
    }
    const stations = h.us.flatMap((u, i) => [r2(u), r2(h.z[i])]);
    // (its corridor: the ground its deck and its clearance stand over, kept clear of blocks and of what stands taller
    // than its underside)
    const c = h.w / 2 + HIGHWAY.side + (d.spec?.dock ? RAMP.room : 0), corridor = (h.axis === 'x' ? [h.lo, h.at - c, h.hi, h.at + c] : [h.at - c, h.lo, h.at + c, h.hi]).map(r2);
    return { id: h.id, role: h.role, along: h.along, axis: h.axis, at: r3(h.at), lo: r2(h.lo), hi: r2(h.hi), w: h.w, lanes: h.lanes, H: h.H, stations, piers, corridor, ...(h.water ? { water: true } : {}), ...(h.boulevard ? { boulevard: true } : {}), ...(h.joins ? { joins: h.joins } : {}), ...(h.over ? { over: h.over } : {}) };
  });
  // (a deck's profile before it is held: the deck being laid's z at u)
  function deckProfile(h, u) { const i = Math.max(0, Math.min(h.us.length - 1, Math.round(((u - h.lo) / (h.hi - h.lo)) * (h.us.length - 1)))); return h.z[i]; }
}

/** The highways' laws: each no steeper than its grade, its underside clear of the ground under it, a flyover clear of
 *  the deck under it. */
export function highwayLaws(d, hs) {
  if (!hs.length) return [];
  const S = d.land.S, [lx0, ly0, lx1, ly1] = d.land.rect;
  let joinGap = 0;
  let steep = 0, low = Infinity, fly = Infinity;
  for (const h of hs) {
    const g = h.stations;
    for (const id of h.joins ?? []) {
      const shore = hs.find(o => o.id === id);
      const end = Math.abs(h.lo - shore.at) < Math.abs(h.hi - shore.at) ? h.lo : h.hi;
      for (const u of [h.at - h.w / 2, h.at, h.at + h.w / 2])
        joinGap = Math.max(joinGap, Math.abs(deckAt(h, end) - deckAt(shore, u)));
    }
    for (let i = 2; i < g.length; i += 2) steep = Math.max(steep, Math.abs(g[i + 1] - g[i - 1]) / (g[i] - g[i - 2]));
    for (let i = 0; i < g.length; i += 2) {
      const [x, y] = h.axis === 'x' ? [g[i], h.at] : [h.at, g[i]];
      if (x < lx0 || x > lx1 || y < ly0 || y > ly1) continue;
      low = Math.min(low, g[i + 1] - HIGHWAY.depth - S(x, y));
    }
    for (const o of hs.filter((x) => (h.over ?? []).includes(x.id))) fly = Math.min(fly, deckAt(h, o.at) - HIGHWAY.depth - deckAt(o, h.at));
  }
  // (its corridor: no neighbourhood's ground within its deck's half and its clearance, along the land it runs over)
  let worst = Infinity, hit = null;
  for (const h of hs) {
    if (h.water || h.boulevard) continue;
    const R = h.corridor;
    for (const r of d.regions) {
      const ox = Math.min(R[2], r.rect[2]) - Math.max(R[0], r.rect[0]), oy = Math.min(R[3], r.rect[3]) - Math.max(R[1], r.rect[1]);
      if (ox > 0.01 && oy > 0.01) { const into = Math.min(ox, oy); if (-into < worst) { worst = -into; hit = `${r.id} under ${h.id}`; } }
    }
  }
  return [
    { law: 'highway-corridor', ok: hit === null, value: hit ? `${hit}, ${(-worst).toFixed(1)} m into its corridor` : `${hs.filter((h) => !h.water && !h.boulevard).length} corridors clear by ${HIGHWAY.side} m each side`, want: 'no neighbourhood within a deck and its clearance' },
    { law: 'highway-joins', ok: joinGap <= 0.02, value: `${r3(joinGap)} m largest step`, want: 'adjoining decks meet across the mouth' },
    { law: 'highway-grade', ok: steep <= HIGHWAY.grade + 1e-3, value: `${hs.length} highways, the steepest ${(steep * 100).toFixed(1)}%`, want: `≤ ${HIGHWAY.grade * 100}%` },
    { law: 'highway-clear', ok: low >= HIGHWAY.clear - 1e-3 && (fly === Infinity || fly >= HIGHWAY.clear - 1e-3), value: `${Number.isFinite(low) ? low.toFixed(1) : '—'} m under its decks at the least${fly < Infinity ? `, ${fly.toFixed(1)} m under a flyover` : ''}`, want: `≥ ${HIGHWAY.clear} m` },
  ];
}


// The same signed transform maps travel direction to deck side and back.
export function highwayDirection(axis, side, traffic) {
  return (axis === 'x' ? -side : side) * (traffic === 'left' ? -1 : 1);
}

// A RAMP between a deck and the ground beside it (m): its width, the room the corridor keeps for it each side of the
// deck, its grade, how far short of a crossing it lands, and how much of the deck's barrier is left open where it meets
export const RAMP = Object.freeze({ w: 7.5, room: 8, grade: 0.075, short: 14, open: 28 });

// A DIAMOND's numbers (m, `ramps: 'diamond'`): the slip road's lead from a ramp's foot to the crossing street's kerb, the
// longest ramp laid (a deck too high for it there is left without one), and the clearance kept over a side street's mouth
export const DIAMOND = Object.freeze({ lead: 24, maxLead: 120, most: 260, clear: HIGHWAY.clear });

/** Where a neighbourhood's streets and alleys meet an arterial, on its side (+1 its +across side): [{ lo, hi }] along it. */
function mouthsOn(d, lineId, side) {
  const out = [];
  for (const r of d.regions ?? []) {
    if (r.park) continue;
    for (const st of r.streets ?? []) for (const [a, b] of st.runs ?? []) for (const [end, s] of [[a, st.axis === 'ns' ? 's' : 'w'], [b, st.axis === 'ns' ? 'n' : 'e']]) {
      const sd = r.sides?.[s], edge = st.axis === 'ns' ? (s === 's' ? r.rect[1] : r.rect[3]) : (s === 'w' ? r.rect[0] : r.rect[2]);
      if (sd?.kind !== 'arterial' || sd.street !== lineId || Math.abs(end - edge) > 0.5 || (s === 's' || s === 'w' ? 1 : -1) !== side) continue;
      out.push({ lo: st.at - st.w / 2, hi: st.at + st.w / 2 });
    }
    for (const al of r.alleys ?? []) al.ends.forEach((k, e) => {
      const s = al.axis === 'ew' ? (e ? 'e' : 'w') : (e ? 'n' : 's'), sd = r.sides?.[s];
      if (k === 'arterial' && sd?.kind === 'arterial' && sd.street === lineId && (s === 's' || s === 'w' ? 1 : -1) === side) out.push({ lo: al.at - al.w / 2, hi: al.at + al.w / 2 });
    });
  }
  return out;
}

/** A highway's ramps as a DIAMOND at each arterial it crosses (`ramps: 'diamond'`): each side an off ramp landing before
 *  the crossing and an on ramp rising after it, the way its traffic runs on that side, each foot on a SLIP ROAD paved from
 *  it to the crossing street's kerb (so a ramp meets a road, never a walk); its length its rise over its grade. One is left
 *  out (said, `refused`) where it would be longer than DIAMOND.most, leave the deck's run, cross another arterial or
 *  another deck, overlap a ramp or a slip already laid on its side, or stand lower than the clearance over a side street's
 *  mouth. The shore's highway keeps its port's ramp alone (`dock`). → { ramps, slips: [{ id, line, rect }], refused } */
export function diamondsOf(d, { dock = false } = {}) {
  const ramps = [], slips = [], refused = [], hws = d.highways ?? [], ground = (x, y) => (typeof d.land?.S === 'function' ? d.land.S(x, y) : 0) ?? 0;
  const taken = new Map(), clash = (key, a, b) => (taken.get(key) ?? []).some(([p, q]) => b > p - 2 && a < q + 2), take = (key, a, b) => taken.set(key, [...(taken.get(key) ?? []), [a, b]]);
  // (the port's first: the dock's way down, the old ramp kept)
  const port = dock ? rampsOf(d).filter((r) => r.port) : [];
  for (const r of port) { ramps.push(r); take(`${r.highway}:${r.side}`, Math.min(r.u0, r.u1), Math.max(r.u0, r.u1)); }
  for (const h of hws) {
    if (h.water || h.role === 'shore' || h.boulevard) continue;
    const line = (d.lines ?? []).find((l) => l.id === h.along), half = h.w / 2, off = half + RAMP.room / 2, P = (u, o) => (h.axis === 'x' ? [u, h.at + o] : [h.at + o, u]);
    const perp = (d.lines ?? []).filter((l) => (h.axis === 'x' ? l.axis === 'ns' : l.axis === 'ew'));
    const decks = hws.filter((x) => x !== h && x.axis !== h.axis && !x.water);
    // Reserve downstream exits first, then work back from the earliest entrance.
    const mouths = new Map([1, -1].map(side => [side, line ? mouthsOn(d, line.id, side) : []]));
    const crossings = perp.filter(l => l.at > h.lo + 40 && l.at < h.hi - 40);
    for (const sg of [1, -1]) for (const kind of ['off', 'on', 'extra']) {
      const extra = kind === 'extra';
      const role = extra ? 'off' : kind;
      const dir = highwayDirection(h.axis, sg, d.grammar?.traffic), away = role === 'off' ? -dir : dir;
      for (const c of crossings.sort((a, b) => away * (a.at - b.at))) {
        const kerb = c.at + away * c.road / 2;
        if (extra && ramps.some(r => r.highway === h.id && r.side === sg && r.crossing === c.id && r.kind === role)) continue;
        // Extend the level slip past a local street when the descent would block it.
        for (let lead = DIAMOND.lead; lead <= DIAMOND.maxLead; lead += 12) {
          const foot = kerb + away * lead;
          const [xf, yf] = P(foot, sg * off), zg = ground(xf, yf);
          let len = Math.max(40, (deckAt(h, foot + away * 40) - zg) / RAMP.grade);
          for (let k = 0; k < 24; k++) len = Math.max(40, (deckAt(h, foot + away * len) - zg) / RAMP.grade);
          const top = foot + away * len, tip = top + away * RAMP.open, lo = Math.min(kerb, tip), hi = Math.max(kerb, tip), id = `ramp-${h.id}-${Math.round(c.at)}-${sg > 0 ? 'p' : 'n'}-${role}`;
          const zr = (u) => deckAt(h, top) + ((zg - deckAt(h, top)) * (u - top)) / (foot - top), under = (u) => zr(u) - HIGHWAY.depth / 2 - ground(...P(u, sg * off));
          const why = len > DIAMOND.most ? 'longer than a ramp is laid'
            : tip < h.lo + 5 || tip > h.hi - 5 ? 'off the deck\'s run'
            // (over another arterial only clear of its traffic; another deck crossed only clear above or below it)
            : perp.some((l) => l !== c && l.at + l.half > lo && l.at - l.half < hi && (l.at + l.half > Math.min(kerb, foot) && l.at - l.half < Math.max(kerb, foot) || under(l.at) < DIAMOND.clear)) ? 'across another arterial'
            : decks.some((x) => x.at + x.w / 2 + HIGHWAY.side > lo && x.at - x.w / 2 - HIGHWAY.side < hi && !(zr(x.at) + DIAMOND.clear <= deckAt(x, h.at) - HIGHWAY.depth || zr(x.at) - HIGHWAY.depth >= deckAt(x, h.at) + DIAMOND.clear)) ? 'through another deck'
            : clash(`${h.id}:${sg}`, lo, hi) ? 'over a ramp already laid'
            : mouths.get(sg).some((m) => { const u = Math.min(Math.max((m.lo + m.hi) / 2, Math.min(foot, top)), Math.max(foot, top)); return m.hi > Math.min(foot, top) && m.lo < Math.max(foot, top) && under(u) < DIAMOND.clear; }) ? 'low over a side street'
            : null;
          if (why) { if (lead === DIAMOND.maxLead && kind !== 'off') refused.push({ id, why }); continue; }
          take(`${h.id}:${sg}`, lo, hi);
          ramps.push({ id, highway: h.id, axis: h.axis, at: r3(h.at + sg * off), side: sg, u0: r2(top), u1: r2(foot), z0: r2(deckAt(h, top)), z1: r2(zg), w: RAMP.w, kind: role, crossing: c.id, slip: [r2(Math.min(kerb, foot)), r2(Math.max(kerb, foot))] });
          // (its slip road: the ramp's own width, from its foot to the crossing street's kerb, in the highway's frame)
          const [a, b] = [P(Math.min(kerb, foot), sg * off - RAMP.w / 2), P(Math.max(kerb, foot), sg * off + RAMP.w / 2)];
          slips.push({ id, line: line?.id ?? null, rect: [r2(Math.min(a[0], b[0])), r2(Math.min(a[1], b[1])), r2(Math.max(a[0], b[0])), r2(Math.max(a[1], b[1]))] });
          break;
        }
        if (kind === 'off' && ramps.some(r => r.highway === h.id && r.side === sg)) break;
      }
    }
  }
  const kept = [];
  for (const r of ramps) {
    if (r.kind === 'on') {
      const direct = nextExit(d, ramps, r, false);
      const exit = direct ?? nextExit(d, ramps, r);
      if (!direct) r.turnBack = true;
      if (!exit) { refused.push({ id: r.id, why: 'no downstream exit' }); continue; }
      r.exit = exit.id;
    }
    kept.push(r);
  }
  const ids = new Set(kept.map(r => r.id));
  return { ramps: kept, slips: slips.filter(s => ids.has(s.id)), refused };
}

// At a cut map edge drivers can turn back through the open median.
// The shore junction already provides a turn at the joined end.
export function returnsAt(d, h) {
  if (d.spec?.ramps !== 'diamond') return [];
  return [-1, 1].filter(dir => !d.highways.some(o => h.joins?.includes(o.id) &&
    Math.sign(o.at - (h.lo + h.hi) / 2) === dir));
}

// Follow the signed carriageway. Only a declared shore junction permits a
// turn. A flyover is never an edge. Search by road distance, including turns.
export function nextExit(d, ramps, start, allowReturns = true) {
  const roads = d.highways, queue = [], seen = new Set();
  const enter = (h, dir, u, distance) => queue.push({ h, dir, u, distance });
  enter(roads.find(h => h.id === start.highway), Math.sign(start.u0 - start.u1), start.u0, 0);
  let best = Infinity, exit;
  while (queue.length) {
    queue.sort((a, b) => b.distance - a.distance);
    const { h, dir, u, distance } = queue.pop(), key = [h.id, dir, u].join('/');
    if (seen.has(key) || distance >= best) continue;
    seen.add(key);
    const ahead = at => (at - u) * dir;
    for (const r of ramps) {
      if (r.highway !== h.id || !(r.port || r.kind === 'off') || Math.sign(r.u1 - r.u0) !== dir) continue;
      // A slip returning to the very street we left is not a destination.
      if (start.crossing && r.crossing === start.crossing) continue;
      const delta = ahead(r.u0);
      if (delta > 0 && distance + delta < best) { best = distance + delta; exit = r; }
    }
    if (allowReturns && returnsAt(d, h).includes(dir)) {
      const edge = dir > 0 ? h.hi : h.lo;
      enter(h, -dir, edge, distance + ahead(edge) + 24);
    }
    for (const other of roads) {
      if (ahead(other.at) <= 0) continue;
      const cost = distance + ahead(other.at);
      if (h.joins?.includes(other.id)) for (const turn of [-1, 1]) enter(other, turn, h.at, cost);
      if (other.joins?.includes(h.id)) enter(other, Math.sign((other.lo + other.hi) / 2 - h.at), h.at, cost);
    }
  }
  return exit;
}

/** THE RAMPS LAW (`ramps: 'diamond'`): every ramp's foot on its slip road, no two ramps on a side of a deck overlapping,
 *  each clear over the side streets under it; its value how many were laid and why the rest were not. */
export function rampsLaw(d, { ramps, refused }) {
  const bad = [];
  const land = ramps.filter((r) => !r.port);
  for (const r of land) {
    const dir = highwayDirection(r.axis, r.side, d.grammar?.traffic);
    if (Math.sign(r.u1 - r.u0) !== (r.kind === 'off' ? dir : -dir)) bad.push(r.id + ' against traffic');
    if (r.kind === 'on' && (!r.exit || nextExit(d, ramps, r, !!r.turnBack)?.id !== r.exit)) bad.push(r.id + ' no route');
    if (!r.slip || r.u1 < r.slip[0] - 1e-6 || r.u1 > r.slip[1] + 1e-6) bad.push(`${r.id} off its slip road`);
    const lo = Math.min(r.u0, r.u1), hi = Math.max(r.u0, r.u1);
    if (land.some((q) => q !== r && q.highway === r.highway && q.side === r.side && Math.min(q.u0, q.u1) < hi && Math.max(q.u0, q.u1) > lo)) bad.push(`${r.id} over another ramp`);
  }
  const why = {};
  for (const x of refused) why[x.why] = (why[x.why] ?? 0) + 1;
  const said = Object.entries(why).map(([k, n]) => `${n} ${k}`).join(', ');
  return { law: 'ramps', ok: !bad.length, value: bad.length ? bad.slice(0, 3).join('; ') : `${land.length} ramps, each on a slip road to its crossing${said ? `; left out: ${said}` : ''}`, want: 'each ramp\'s foot on a road, none over another' };
}

export function rampsOf(d) {
  const out = [], hws = d.highways ?? [], ground = (x, y) => (typeof d.land?.S === 'function' ? d.land.S(x, y) : 0) ?? 0;
  for (const h of hws) {
    if (h.water) continue;
    const half = h.w / 2, off = half + RAMP.room / 2, P = (u, o) => (h.axis === 'x' ? [u, h.at + o] : [h.at + o, u]);
    // (the arterials it crosses: across its axis, within its run)
    const cross = (d.lines ?? []).filter((l) => (h.axis === 'x' ? l.axis === 'ns' : l.axis === 'ew') && l.at > h.lo + 40 && l.at < h.hi - 40).map((l) => l.at).sort((a, b) => a - b);
    for (const uc of cross) for (const sg of [1, -1]) {
      // (its length its rise over its grade, the deck's top read where it leaves it: found again till it holds)
      const dir = highwayDirection(h.axis, sg, d.grammar?.traffic), u1 = uc - dir * RAMP.short, [x1, y1] = P(u1, sg * off), zg = ground(x1, y1);
      let u0 = u1 - dir * Math.max(40, (deckAt(h, u1) - zg) / RAMP.grade);
      for (let k = 0; k < 10; k++) u0 = u1 - dir * Math.max(40, (deckAt(h, u0) - zg) / RAMP.grade);
      if (u0 < h.lo + 10 || u0 > h.hi - 10) continue;
      out.push({ id: `ramp-${h.id}-${Math.round(uc)}-${sg > 0 ? 'p' : 'n'}`, highway: h.id, axis: h.axis, at: r3(h.at + sg * off), side: sg, u0: r2(u0), u1: r2(u1), z0: r2(deckAt(h, u0)), z1: r2(zg), w: RAMP.w });
    }
  }
  // (the port's: from the shore's highway down into it, on its water side, along its middle)
  const Wm = d.waterfront?.find((w) => w.main), port = Wm?.segments.find((g) => g.kind === 'port'), shore = hws.find((h) => h.role === 'shore' || h.boulevard);
  if (port && shore && Wm) {
    const toWater = Wm.side === 's' || Wm.side === 'w' ? -1 : 1, off = shore.w / 2 + RAMP.room / 2, mid = (port.a0 + port.a1) / 2, P = (u, o) => (shore.axis === 'x' ? [u, shore.at + o] : [shore.at + o, u]);
    // (its foot in the port's yard, its top back along the deck at its grade, found again till it holds)
    const u1 = Math.min(port.a1 - 20, mid + 30), [xf, yf] = P(u1, toWater * off), zg = ground(xf, yf) + 0.15;
    const dir = highwayDirection(shore.axis, toWater, d.grammar?.traffic);
    let top = u1;
    for (let k = 0; k < 24; k++) top = Math.min(shore.hi - 10, Math.max(shore.lo + 10, u1 - dir * (deckAt(shore, top) - zg) / RAMP.grade));
    const zd = deckAt(shore, top);
    out.push({ id: `ramp-${shore.id}-port`, highway: shore.id, axis: shore.axis, at: r3(shore.at + toWater * off), side: toWater, u0: r2(top), u1: r2(u1), z0: r2(zd), z1: r2(zg), w: RAMP.w, port: true });
  }
  return out;
}
