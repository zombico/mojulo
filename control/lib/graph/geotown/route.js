/**
 * THE WAY A TOWN IS WALKED — a geotown level's walk (scene.js `route`, read.js GEOTOWN_ROUTES): round its first block
 * (absent, as it always was, scene.js), or 'main': down its first main street.
 *
 *   lineOf(d, B, side)   → { id, S }: the street a block's row fronts, its line's id and its section
 *   mainRoute(d, wk)     → [[x, y, z]] the main street's walk on the road's crown from its west (or south) end, and where
 *                          a square fronts that street, into the square (round its fountain, where it has one) to its
 *                          church's door; else to the street's far end. A step apart; null where the town has no main
 *                          street. `wk(x, y)` the walk's ground
 *   mainStreet(d)        → { id, ew, at, half, a0, a1, s1, dir, square, door, turn } | null: the same street as measures:
 *                          its line, its half-width wall to wall, where the walk starts (a0) and ends along it (a1), where
 *                          it turns into its square (s1, its along-coordinate; a1 where none), the square's block and its
 *                          church's door (the fight layer's places, gameworld/town-places.js)
 *   mainClosures(d)      → { bars: [{ a, b }], rails: [{ a, b }] } | null: what shuts the walk in, so the level is the
 *                          walk and nothing beside it: a barricade across the main street behind the walk's start and
 *                          past the square, and across every street that opens off it between; a railing along the
 *                          square's every edge but the one it opens to the street by (scene.js draws them, `route: 'main'`)
 *
 * Metres, the design's frame (x east, y north). Pure.
 */
const r5 = (v) => Math.round(v * 1e5) / 1e5 + 0;
const P3 = (p) => p.map(r5);

/** The street a block's row fronts: its line's id and its section. */
export const lineOf = (d, B, side) => (side === 'w' ? { id: `ns-${B.i}`, S: d.sections.x[B.i] } : side === 'e' ? { id: `ns-${B.i1 + 1}`, S: d.sections.x[B.i1 + 1] } : side === 's' ? { id: `ew-${B.j}`, S: d.sections.y[B.j] } : { id: `ew-${B.j1 + 1}`, S: d.sections.y[B.j1 + 1] });

// (how far in from a crossing the walk starts, and from the square's corner it turns into it, metres; a step of the walk)
const MAIN_IN = 2, SQUARE_IN = 6, ROUTE_STEP = 2;

export function mainStreet(d) {
  const id = (d.spec.mains ?? [])[0];
  if (!id) return null;
  const k = Number(id.split('-')[1]), ew = id.startsWith('ew-'), at = ew ? d.Y[k] : d.X[k], ends = ew ? d.X : d.Y, cross = ew ? d.sections.x : d.sections.y;
  const half = (ew ? d.sections.y : d.sections.x)[k].half, P = (a, b) => (ew ? [a, b] : [b, a]);
  const a0 = ends[0] + cross[0].half + MAIN_IN, a1 = ends[ends.length - 1] - cross[ends.length - 1].half - MAIN_IN;
  // (the square that fronts it: its site's front on this line)
  const sq = d.blocks.find((B) => B.site?.type === 'square' && lineOf(d, B, B.site.front).id === id) ?? null;
  if (!sq) return { id, ew, at, half, a0, a1, s1: a1, dir: 1, square: null, door: null, turn: null, P };
  const S = sq.site, W = (u, v) => [S.A[0] + S.ex[0] * u + S.ey[0] * v, S.A[1] + S.ex[1] * u + S.ey[1] * v];
  // (it turns in at the square's corner nearer the way it came: SQUARE_IN along its front, then SQUARE_IN into it)
  const start = P(a0, at), dist = (q) => Math.hypot(q[0] - start[0], q[1] - start[1]);
  const near = dist(W(SQUARE_IN, 0)) <= dist(W(S.L - SQUARE_IN, 0)), u0 = near ? SQUARE_IN : S.L - SQUARE_IN, turn = W(u0, 0);
  const church = d.plots.find((pl) => pl.block === sq.id && pl.kind === 'church');
  const door = church ? [church.A[0] + church.ex[0] * church.path.u + church.ey[0] * (church.setback - 1.5), church.A[1] + church.ex[1] * church.path.u + church.ey[1] * (church.setback - 1.5)] : W(S.L / 2, S.D - SQUARE_IN);
  return { id, ew, at, half, a0, a1, s1: ew ? turn[0] : turn[1], dir: 1, square: sq, near, u0, door, turn, W, P };
}

export function mainRoute(d, wk) {
  const M = mainStreet(d);
  if (!M) return null;
  const { P, at } = M, way = [P(M.a0, at)];
  if (!M.square) way.push(P(M.a1, at));
  else {
    const S = M.square.site;
    way.push(P(M.s1, at), M.W(M.u0, SQUARE_IN));
    // (round the fountain on the side the walk came from, clear of its basin)
    const F = S.what?.fountain, r = d.pattern.sites?.square?.fountain?.r ?? 3;
    if (F) way.push(M.W(F[0] + (M.near ? -1 : 1) * (r + 3), F[1]));
    way.push(M.door);
  }
  const out = [];
  for (let i = 0; i + 1 < way.length; i++) {
    const p = way[i], q = way[i + 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / ROUTE_STEP));
    for (let j = 0; j < n; j++) { const x = p[0] + ((q[0] - p[0]) * j) / n, y = p[1] + ((q[1] - p[1]) * j) / n; out.push(P3([x, y, wk(x, y)])); }
  }
  const z = way[way.length - 1];
  out.push(P3([z[0], z[1], wk(z[0], z[1])]));
  return out;
}

export function mainClosures(d) {
  const M = mainStreet(d);
  if (!M) return null;
  const { ew, at, half, P } = M, ends = ew ? d.X : d.Y, cross = ew ? d.sections.x : d.sections.y;
  // (a block's range along the street and across it)
  const along = (B) => (ew ? [B.rect[0], B.rect[2]] : [B.rect[1], B.rect[3]]), off = (B) => (ew ? [B.rect[1], B.rect[3]] : [B.rect[0], B.rect[2]]);
  const sideOf = (B) => { const [o0, o1] = off(B); return o0 >= at ? 1 : o1 <= at ? -1 : 0; };
  const nearEdge = (B) => { const [o0, o1] = off(B); return sideOf(B) > 0 ? o0 : o1; };
  const fronting = d.blocks.filter((B) => sideOf(B) !== 0 && Math.abs(nearEdge(B) - at) < half + 3);
  // the walk's back (the first crossing's far side) and its far end (the square's far corner, else the last crossing)
  const s0 = ends[0] + cross[0].half, s1 = M.square ? along(M.square)[1] : ends[ends.length - 1] - cross[ends.length - 1].half;
  const bar = (s) => ({ a: P3(P(s, at - half)), b: P3(P(s, at + half)) });
  const bars = [bar(s0 - 0.4), bar(s1 + 0.4)];
  // (each street's mouth off it, between two blocks' corners on either side, on their fronts' line)
  for (const sg of [-1, 1]) {
    const row = fronting.filter((B) => sideOf(B) === sg).sort((p, q) => along(p)[0] - along(q)[0]);
    for (let i = 0; i + 1 < row.length; i++) {
      const g0 = along(row[i])[1], g1 = along(row[i + 1])[0], o = (nearEdge(row[i]) + nearEdge(row[i + 1])) / 2;
      if (g1 - g0 > 0.5 && g0 >= s0 - 1 && g1 <= s1 + 1) bars.push({ a: P3(P(g0, o)), b: P3(P(g1, o)) });
    }
  }
  // the square's edges but its front on the street
  const rails = [];
  if (M.square) {
    const [x0, y0, x1, y1] = M.square.rect, sg = sideOf(M.square);
    const edges = { s: [[x0, y0], [x1, y0]], e: [[x1, y0], [x1, y1]], n: [[x1, y1], [x0, y1]], w: [[x0, y1], [x0, y0]] };
    const front = ew ? (sg > 0 ? 's' : 'n') : sg > 0 ? 'w' : 'e';
    for (const k of ['s', 'e', 'n', 'w']) if (k !== front) rails.push({ a: P3(edges[k][0]), b: P3(edges[k][1]) });
  }
  return { bars, rails };
}
