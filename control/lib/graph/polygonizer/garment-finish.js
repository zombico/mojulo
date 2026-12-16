// Outfit cloth words share the motion law's nearest material. Fold depth
// and flare are fractions of the back drop. Bias curves the folds on the grain.
const fabrics = {
  silk:   { folds: 13, depth: .037, flare: .006, bias: 1.8, edge: .013, motion: { material: 'silk', sail: 1.8, share: .53 } },
  cotton: { folds: 9, depth: .045, flare: .012, bias: .65, edge: .008, motion: { material: 'linen', share: .53 } },
  canvas: { folds: 5, depth: .021, flare: .084, bias: 0, edge: 0, motion: { material: 'linen', rigidity: .81, share: .35 } },
  wool:   { folds: 6, depth: .062, flare: 0, bias: .35, edge: .004, motion: { material: 'wool', share: .46 } },
};
export const fabricOf = cloth => Object.hasOwn(fabrics, cloth) ? fabrics[cloth] : null;

const mix = (a, b, t) => a + (b - a) * t;
const round = n => Math.round(n * 1e6) / 1e6;

const weightsOf = bind => (row, slot) => bind.blend[row.id + '.' + slot] ?? bind.blend[row.id] ?? { [bind.bone]: 1 };
const blend = (a, b, t) => Object.fromEntries(Object.keys({ ...a, ...b })
  .map(k => [k, mix(a[k] ?? 0, b[k] ?? 0, t)]));
const offset = (p, amount, cx = 0, cy = 0) => {
  const scale = 1 + amount / (Math.hypot(p[0] - cx, p[1] - cy) || 1);
  return [round(cx + (p[0] - cx) * scale), round(cy + (p[1] - cy) * scale), p[2]];
};

// Split the panels along the existing front and back shaping lines. Retain
// their addresses, laying a narrow raised seam between two new meridians.
export function panelSeams(piece, lines, colour, relief, fraction = .05) {
  // The garment initially shares the body's slot list.
  piece.slots = [...piece.slots];
  piece.slotT ??= Object.fromEntries(piece.slots.slice(0, piece.slots.length / 2 + 1).map((s, k) => [s, k]));
  piece.bandGroups ??= {};
  const { stations, slots, bind, slotT, bandGroups } = piece;
  const weights = weightsOf(bind);
  for (const line of lines) {
    const i = slots.indexOf(line + 'R');
    if (i < 1) continue;
    for (const side of ['R', 'L']) {
      const slot = line + side, j = slots.indexOf(slot);
      const edges = [line + 'Fold' + side, line + 'Join' + side];
      if (side === 'L') edges.reverse();
      for (const [k, name] of edges.entries()) {
        const neighbour = slots[(j + (k ? 1 : -1)) % slots.length];
        const f = fraction;
        if (side === 'R') slotT[name] = mix(slotT[slot], slotT[neighbour], f);
        for (const row of stations) {
          const p = row.points[slot], q = row.points[neighbour];
          row.points[name] = p.map((x, d) => round(mix(x, q[d], f)));
          bind.blend[row.id + '.' + name] = blend(weights(row, slot), weights(row, neighbour), f);
        }
      }
      slots.splice(j, 1, edges[0], slot, edges[1]);
      for (const row of stations.slice(1)) row.points[slot] = offset(row.points[slot], typeof relief === 'function' ? relief(row) : relief);
    }
    for (let k = 1; k < stations.length; k++) {
      const key = stations[k - 1].id + '-' + stations[k].id;
      const colours = bandGroups[key] ??= Array(slots.length / 2 - 2).fill(piece.group);
      colours.splice(i, 0, piece.group, colour);
    }
  }

}

// Add a turned facing inside an existing interval, preserving both end rings.
export function facing(piece, end, name, profile, groups, local = false) {
  const { slots, stations, bind } = piece, weights = weightsOf(bind);
  const bandGroups = piece.bandGroups ??= {};
  const a = stations[end - 1], b = stations[end];
  const rows = profile.map(([t, lift], i) => {
    const id = 'st_' + name + i, points = {};
    const centre = !local ? [0, 0] : [0, 1].map(d => slots.reduce((sum, sl) => sum + mix(a.points[sl][d], b.points[sl][d], t), 0) / slots.length);
    for (const slot of slots) {
      const p = a.points[slot].map((v, d) => round(mix(v, b.points[slot][d], t)));
      points[slot] = offset(p, lift, ...centre);
      bind.blend[id + '.' + slot] = blend(weights(a, slot), weights(b, slot), t);
    }
    return { id, u: mix(a.u, b.u, t), points };
  });
  stations.splice(end, 0, ...rows);
  delete bandGroups[a.id + '-' + b.id];
  const chain = [a, ...rows, b];
  groups.forEach((group, i) => {
    bandGroups[chain[i].id + '-' + chain[i + 1].id] = Array(slots.length / 2).fill(group);
  });
}

// Work on the visible arc only. An opened jacket returns along the inside
// before reaching the zip. A closed coat and a blouse start at centre front.
export function finishOutfit(parts, { cloth, tuck }) {
  const outer = parts.outer_torso, piece = outer ?? parts.top_torso;
  if (!piece?.bind?.blend) return;
  const { stations, slots } = piece;
  const half = slots.length / 2;
  const start = stations[0].id.endsWith('_in') ? (half + 1) / 2 : 0;
  const span = half - start;
  if (!Number.isInteger(start) || span < 4) return;
  const height = stations.at(-1).points.back[2] - stations[0].points.back[2];
  if (height <= 0) return;
  const fabric = fabricOf(cloth) ?? fabrics.cotton;
  const coat = outer && parts.outerSkirt_skirt;
  const lines = [start + Math.round(span * (coat ? .29 : .21)), half - Math.round(span * .2)]
    .map(i => slots[i].replace(/R$/, ''));
  const relief = row => {
    const t = (row.points.back[2] - stations[0].points.back[2]) / height;
    const gather = !outer && tuck ? fabric.depth * .5 * Math.sin(Math.PI * Math.min(1, t * 3)) : 0;
    return height * ((outer ? .0055 : .002) + gather) * Math.min(1, Math.max(0, (1 - t) * 6));
  };
  panelSeams(piece, lines, 'PanelSeam', relief, Math.min(.18, span * .01));
  // Turn the wrist edge in its own frame. A coat takes a fine line of
  // metal trim, a shirt takes a softer self-coloured welt.
  for (const side of ['R', 'L']) {
    const cuff = parts[(outer ? 'outer' : 'top') + 'Cuff_foreArm' + side];
    if (!cuff?.bind?.blend || cuff.stations.length < 3) continue;
    const lift = height * (outer ? .009 : .006);
    facing(cuff, cuff.stations.length - 2, 'cuff', [[.12, lift], [.32, lift], [.8, lift * .65]],
      ['PanelSeam', outer ? 'Buckle' : 'Trim', cuff.group, 'PanelSeam'], true);
  }
  if (coat) {
    // Let the two back pleats open with the drop. Move both faces of
    // the turned cloth together and keep the centre front undisturbed.
    const rows = coat.stations, end = rows.findIndex((s, i) => i && s.points.front[2] > rows[i - 1].points.front[2]) - 1;
    if (end < 1) return;
    const drop = rows[0].points.back[2] - rows[end].points.back[2];
    if (drop <= 0) return;
    // Sample by height, since the lining can stop short of the waist.
    // Blend out the first hip corner without compressing the trouser seat.
    const waist = rows[0].points.back[2];
    for (const [i, slot] of coat.slots.entries()) {
      const angle = Math.abs(2 * Math.PI * i / coat.slots.length - Math.PI);
      const fold = Math.exp(-(((angle - .64) / .32) ** 2));
      const side = Math.sin(angle) ** 4;
      const r = row => Math.hypot(...row.points[slot].slice(0, 2));
      const radii = rows.slice(0, end + 1).map(r);
      const shifts = radii.map((v, j) => {
        if (!j || j === end) return 0;
        const average = (radii[j - 1] + radii[j + 1]) / 2;
        return side * Math.max(-.013 * drop, .7 * (average - v));
      });
      for (const row of rows) {
        const p = row.points[slot], t = Math.min(1, Math.max(0, (waist - p[2]) / drop));
        const j = Math.min(end - 1, Math.floor(t * end));
        const d = mix(shifts[j], shifts[j + 1], t * end - j) + drop * t * t * (fabric.depth * fold + fabric.flare * .3);
        if (d) row.points[slot] = offset(p, d);
      }
    }
  }
}
