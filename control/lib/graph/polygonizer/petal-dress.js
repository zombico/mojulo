// Outfit cloth words share the motion law's nearest material. Fold depth
// and flare are fractions of the back drop. Bias curves the folds on the grain.
const fabrics = {
  silk:   { folds: 13, depth: .037, flare: .006, bias: 1.8, edge: .013, motion: { material: 'silk', sail: 1.8, share: .53 } },
  cotton: { folds: 9, depth: .045, flare: .012, bias: .65, edge: .008, motion: { material: 'linen', share: .53 } },
  canvas: { folds: 5, depth: .021, flare: .084, bias: 0, edge: 0, motion: { material: 'linen', rigidity: .81, share: .35 } },
  wool:   { folds: 6, depth: .062, flare: 0, bias: .35, edge: .004, motion: { material: 'wool', share: .46 } },
};
export const petalFabric = cloth => Object.hasOwn(fabrics, cloth) ? fabrics[cloth] : null;

// Gather at paired waist darts and fan out below the clasp. Use the
// actual hip line for release, leaving the side seam smooth over the hip.
function foldPetals({ stations, slots }, fabric, hipDepth) {
  const end = stations.length / 2 - 1, waist = stations[0].points.back[2];
  const drop = waist - stations[end].points.back[2];
  if (drop <= 0) return;
  const clasp = waist - stations[end].points.front[2];
  const ramp = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  const ridge = (x, width) => Math.exp(-((x / width) ** 2));
  const spread = Math.sqrt(9 / fabric.folds);
  for (let j = 1; j <= end; j++) {
    slots.forEach((slot, k) => {
      if (slot === 'front') return; // The clasp pins the meeting edges.
      const p = stations[j].points[slot], q = stations.at(-1 - j).points[slot];
      const r = Math.hypot(p[0], p[1]), h = waist - p[2];
      if (!r || h <= 0) return;
      const a = 2 * Math.PI * Math.min(k, slots.length - k) / slots.length;
      const hip = h / hipDepth, t = h / drop;
      const release = ramp((hip - .65) / 1.35);
      const side = 1 - ridge(a - Math.PI / 2, .38);
      const width = (.105 + .065 * release) * spread;
      // The two sides of a back dart diverge as its intake is released.
      const dart = Math.PI - a - .56;
      const split = .12 + .24 * ramp(hip / 1.8);
      const back = ridge(dart - split, width) + .8 * ridge(dart + split, width);
      const fan = (h - clasp) / hipDepth;
      const front = ramp(fan * 2) * ridge(a - .2 - .52 * fan, width * 1.55)
        + .8 * ridge(a - .69 - .23 * hip, width);
      const gather = (back + front) * side * ramp(hip / .65) * (1 - release);
      const phase = a * fabric.folds + .48 * Math.sin(3 * a) + fabric.bias * t * Math.sin(2 * a);
      const wave = .5 + .5 * Math.cos(phase);
      const fall = t * release * wave;
      const lift = fabric.depth * (hipDepth * 1.85 * gather + drop * fall)
        + drop * fabric.flare * t * ramp(hip / 1.7);
      // Move both faces together above the slip clearance envelope.
      const dx = lift * p[0] / r, dy = lift * p[1] / r, dz = drop * fabric.edge * t * fall;
      for (const v of [p, q]) {
        v[0] = round(v[0] + dx);
        v[1] = round(v[1] + dy);
        v[2] = round(v[2] + dz);
      }
    });
  }
}

// Resample the fitted skirts in polar coordinates. Each meridian follows the
// original leg envelope down to its own hem and returns up the inside.
const mix = (a, b, t) => a + (b - a) * t;
const round = n => Math.round(n * 1e6) / 1e6;
function cutSkirt(part, petal) {
  const { stations, slots, bind } = part;
  const last = stations.findIndex((s, i) => i && s.points.front[2] > stations[i - 1].points.front[2]) - 1;
  if (last < 1) throw new Error('Petal dress needs a turned skirt hem');
  const count = 80, cy = part.caps.back[1], fall = stations[0].points.front[2] - stations[last].points.front[2];
  const names = Array.from({ length: count }, (_, k) => k === 0 ? 'front' : k === count / 2 ? 'back' : k < count / 2 ? 'p' + k + 'R' : 'p' + (count - k) + 'L');
  const blend = { back: bind.blend.back, tip: bind.blend.back };
  const rows = [];
  for (let j = 0; j <= 2 * last + 1; j++) {
    const inner = j > last, t = (inner ? 2 * last + 1 - j : j) / last;
    const id = 'st' + j, points = {};
    names.forEach((name, k) => {
      const a = 2 * Math.PI * k / count;
      const opening = Math.min(1, Math.min(a, Math.PI * 2 - a) / 2.15);
      const u = t * (petal ? 0.117 + 0.883 * Math.sin(opening * Math.PI / 2) : 1);
      const row = u * last, i = Math.min(last - 1, Math.floor(row));
      const col = k * slots.length / count, c = Math.floor(col);
      const radius = s => {
        const r = n => { const [x, y] = s.points[slots[n % slots.length]]; return Math.hypot(x, y - cy); };
        return mix(r(c), r(c + 1), col - c);
      };
      const base = mix(radius(stations[i]), radius(stations[i + 1]), row - i);
      const fold = [0, 1, 1, 0][Math.min(k, count - k) % 4];
      const lift = petal ? 0.19 * u + 0.006 * Math.sin(4 * a) ** 2 * Math.sin(Math.PI * t) : u * (0.084 + fold * 0.032);
      const envelope = petal ? mix(base, mix(radius(stations[0]), radius(stations[last]), u), 0.82) : base;
      const r = envelope + fall * lift - (inner ? 0.004 : 0);
      const z = stations[0].points.front[2] - fall * u + (inner && t === 1 ? 0.002 : 0);
      points[name] = [r * Math.sin(a), cy + r * Math.cos(a), z].map(round);
      blend[id + '.' + name] = bind.blend[stations[Math.round(row)].id + '.' + slots[Math.round(col) % slots.length]];
    });
    rows.push({ id, u: j, points });
  }
  part.slots = names;
  part.stations = rows;
  part.bind = { ...bind, blend };
  part.caps.tip = [0, cy, stations[0].points.front[2] - 0.005];
  part.bandGroups = {};
  if (!petal) for (let j = 0; j < last; j++) {
    part.bandGroups['st' + j + '-st' + (j + 1)] = names.slice(0, count / 2).map((_, k) => k % 4 === 3 ? 'TopFold' : part.group);
  }
}

// The overlapping waist rings inherit the widest point of the hip. Grade
// their ease from the fitted torso, preserving the front dart. Fade the correction before the full skirt flare.
export function gradePetalWaist(parts, trim, cloth) {
  const { top_torso: slip, outer_torso: bodice, skirt_skirt: skirt, outerSkirt_skirt: petals } = parts;
  if (!bodice || !slip || !petals || !skirt || !parts.pelvis?.stations) return;
  const width = s => Math.max(...Object.values(s.points).map(p => Math.abs(p[0])));
  const waist = petals.stations[0], above = bodice.stations[1];
  const waistZ = waist.points.front[2], span = above.points.front[2] - waistZ;
  if (span <= 0) return;
  const target = width(above) + 0.42 * span;
  const takeIn = Math.max(0, 1 - target / width(waist));
  const hip = parts.pelvis.stations.reduce((a, b) => width(a) > width(b) ? a : b);
  const depth = waistZ - hip.points.front[2];
  if (depth <= 0) return;
  const belt = Object.entries(parts).filter(([id]) => /^belt.*_skirt$/.test(id)).map(([, p]) => p);
  const inner = new Set([parts.topTail_pelvis, ...belt]);
  for (const piece of [bodice, slip, parts.outerTail_pelvis, petals, skirt, ...inner]) {
    if (!piece?.stations) continue;
    for (const [i, station] of piece.stations.entries()) {
      if ((piece === bodice || piece === slip) && i > 0) break;
      for (const p of Object.values(station.points)) {
        const t = Math.max(0, (waistZ - p[2]) / depth);
        const reduction = piece === skirt ? Math.min(0.116, takeIn) * Math.max(0, 1 - t) :
          takeIn * Math.max(0, 1 - t / 1.45) ** 2;
        const scale = (1 - reduction) * (inner.has(piece) ? 0.91 : 1);
        p[0] = round(p[0] * scale);
        // Keep the front point over the slip. Retain extra room
        // at the back for pleats over the seat.
        if (piece === skirt) {
          p[1] = round(p[1] * (1 - reduction * 0.75 - (p[1] < 0 ? 0.045 * Math.max(0, 1 - t / 1.6) : 0)));
        } else {
          const taper = p[1] < 0 ? 0.32 + 0.39 * Math.max(0, 1 - 3 * t) : 0.51;
          p[1] = round(p[1] * (1 - taper * reduction) * (inner.has(piece) ? 0.9 : 1));
        }
      }
    }
  }
  clearPleats(skirt, petals, depth);
  const fabric = petalFabric(cloth);
  if (fabric) foldPetals(petals, fabric, depth);
  // A diamond clasp straddles the junction of the two turned edges.
  const hem = petals.stations[(petals.stations.length / 2) - 1].points.front;
  const y = hem[1], z = hem[2];
  const size = (bodice.stations.at(-1).points.front[2] - z) * 0.075;
  const slots = ['front', 'sideR', 'back', 'sideL'];
  const stations = [-1, 0, 1].map((level, i) => {
    const w = size * (level ? 0.09 : 1);
    return { id: 'st' + i, u: i, points: Object.fromEntries(slots.map((name, k) =>
      [name, [w * Math.sin(k * Math.PI / 2), y + size * 0.25 + w * 0.55 * Math.cos(k * Math.PI / 2), z + level * size * 1.45].map(round)])) };
  });
  parts.petalClasp = { layer: 1, closure: 'closed', group: 'Buckle', slots, stations,
    caps: { back: [0, y + size * 0.25, z - size * 1.55], tip: [0, y + size * 0.25, z + size * 1.55] },
    bind: { bone: skirt.bind.bone } };
  if (trim === 'diamond') {
    finishBodice(bodice);
    parts.petalWaist = petalWaist(petals, depth);
    finishHem(skirt, true);
    finishHem(petals, false);
    parts.petalClasp.bandGroups = { 'st0-st1': ['Buckle', 'Buckle'], 'st1-st2': ['Iris', 'Buckle'] };
  }
}

export function shapePetalDress(parts) {
  const { top_torso: slip, outer_torso: bodice, skirt_skirt: skirt, outerSkirt_skirt: petals } = parts;
  if (!slip || !bodice || !skirt || !petals) return;
  cutSkirt(skirt, false);
  cutSkirt(petals, true);
  for (const piece of [slip, bodice]) {
    const height = piece.stations.at(-1).points.front[2] - piece.stations[0].points.front[2];
    piece.stations.forEach(({ points }, i) => {
      const t = i / (piece.stations.length - 1);
      for (const [name, p] of Object.entries(points)) {
        const crown = name === 'front' ? -0.072 : /^front[RL]$/.test(name) ? 0.06 : 0;
        p[2] = round(p[2] + height * crown * t ** 3);
        if (piece === bodice && name.startsWith('front')) {
          p[1] = round(p[1] + height * (0.027 + 0.026 * t ** 4));
          if (!i && name === 'front') {
            p[2] = round(p[2] - height * 0.26);
            p[1] = round(p[1] + height * 0.118);
          }
        }
      }
    });
  }
}

// Split the panels along the existing front and back shaping lines. Retain
// their addresses, laying a narrow raised seam between two new meridians.
function finishBodice(piece) {
  // The garment initially shares the body's slot list.
  piece.slots = [...piece.slots];
  piece.slotT ??= Object.fromEntries(piece.slots.slice(0, piece.slots.length / 2 + 1).map((s, k) => [s, k]));
  piece.bandGroups ??= {};
  const { stations, slots, bind, slotT, bandGroups } = piece;
  const weights = (row, slot) => bind.blend[row.id + '.' + slot] ?? bind.blend[row.id] ?? { [bind.bone]: 1 };
  const blend = (a, b, t) => Object.fromEntries(Object.keys({ ...a, ...b })
    .map(k => [k, mix(a[k] ?? 0, b[k] ?? 0, t)]));
  const offset = (p, amount) => {
    const scale = 1 + amount / Math.hypot(p[0], p[1]);
    return [round(p[0] * scale), round(p[1] * scale), p[2]];
  };
  const height = stations.at(-1).points.back[2] - stations[0].points.back[2];
  for (const line of ['front', 'back']) {
    const i = slots.indexOf(line + 'R');
    if (i < 1) continue;
    for (const side of ['R', 'L']) {
      const slot = line + side, j = slots.indexOf(slot);
      const edges = [line + 'Fold' + side, line + 'Join' + side];
      if (side === 'L') edges.reverse();
      for (const [k, name] of edges.entries()) {
        const neighbour = slots[(j + (k ? 1 : -1)) % slots.length];
        const f = .05;
        if (side === 'R') slotT[name] = mix(slotT[slot], slotT[neighbour], f);
        for (const row of stations) {
          const p = row.points[slot], q = row.points[neighbour];
          row.points[name] = p.map((x, d) => round(mix(x, q[d], f)));
          bind.blend[row.id + '.' + name] = blend(weights(row, slot), weights(row, neighbour), f);
        }
      }
      slots.splice(j, 1, edges[0], slot, edges[1]);
      for (const row of stations.slice(1)) row.points[slot] = offset(row.points[slot], height * .007);
    }
    for (let k = 1; k < stations.length; k++) {
      const key = stations[k - 1].id + '-' + stations[k].id;
      const colours = bandGroups[key] ??= Array(slots.length / 2 - 2).fill(piece.group);
      colours.splice(i, 0, piece.group, 'OuterBinding');
    }
  }

  // Turn the top edge back over the panels. Both the piping and the
  // facing inherit the local armhole blends at each side of the chest.
  const [a, b] = stations.slice(-2);
  // The V drops faster than the slip. Limit its inward turn to the
  // thickness of the facing and keep the last two rows rising at centre.
  const front = b.points.front, base = a.points.front;
  front[1] = round(Math.max(front[1], base[1] - height * .012));
  base[2] = round(Math.max(base[2], stations.at(-3).points.front[2] + height * .009));
  front[2] = round(Math.max(front[2], base[2] + height * .032));
  // Close inside the neckline so the cap cannot show through the slip.
  piece.caps.tip[2] = Math.min(piece.caps.tip[2], round(front[2] - height * .025));
  const rows = [[.22, .012], [.4, .017], [.82, .014]].map(([t, lift], i) => {
    const id = 'st_neck' + i, points = {};
    for (const slot of slots) {
      const p = a.points[slot].map((v, d) => round(mix(v, b.points[slot][d], t)));
      points[slot] = offset(p, height * lift);
      bind.blend[id + '.' + slot] = blend(weights(a, slot), weights(b, slot), t);
    }
    return { id, u: mix(a.u, b.u, t), points };
  });
  stations.splice(stations.length - 1, 0, ...rows);
  delete bandGroups[a.id + '-' + b.id];
  const chain = [a, ...rows, b];
  ['OuterBinding', 'Buckle', 'Outer', 'OuterBinding'].forEach((group, i) => {
    bandGroups[chain[i].id + '-' + chain[i + 1].id] = Array(slots.length / 2).fill(group);
  });
}

// Cut the band on the finished waist, following the front point down
// to the clasp. Each edge samples its own meridian and skin weights.
function petalWaist({ slots, stations, bind }, depth) {
  const end = stations.length / 2 - 1, z = stations[0].points.front[2];
  const drop = z - stations[end].points.front[2];
  const width = Math.min(.22 * depth, .56 * drop);
  const blend = {}, bandGroups = {};
  // Position across the band, relief in band widths, colour below the row.
  const profile = [
    [0, .055, 'Top'], [.07, .175, 'Top'], [.16, .14, 'Top'],
    [.80, .14, 'Buckle'], [.88, .18, 'Top'], [.96, .14, 'Top'], [1, .045],
  ];
  const rows = profile.map(([t, relief, group], i) => {
    const id = 'st' + i, points = {};
    if (group) bandGroups[id + '-st' + (i + 1)] = Array(slots.length / 2).fill(group);
    slots.forEach((slot, k) => {
      const angle = 2 * Math.PI * Math.min(k, slots.length - k) / slots.length;
      const dip = Math.max(0, 1 - angle / 1.4) ** 2;
      const h = width * t + (.91 * drop - width) * dip * (.5 + .5 * t);
      const row = Math.min(end, h * end / (z - stations[end].points[slot][2]));
      const j = Math.min(end - 1, Math.floor(row)), f = row - j;
      const a = stations[j], b = stations[j + 1];
      const [x, y, height] = a.points[slot].map((v, d) => mix(v, b.points[slot][d], f));
      // Clear the tucked bodice at the back and ease down to the clasp.
      const ease = (1 - dip) * (.09 + .08 * Math.max(0, -Math.cos(angle)) ** 8);
      const scale = 1 + (relief + ease) * width / Math.hypot(x, y);
      points[slot] = [x * scale, y * scale, height].map(round);
      const A = bind.blend[a.id + '.' + slot], B = bind.blend[b.id + '.' + slot];
      blend[id + '.' + slot] = Object.fromEntries(Object.keys({ ...A, ...B })
        .map(bone => [bone, mix(A[bone] ?? 0, B[bone] ?? 0, f)]));
    });
    return { id, u: i, points };
  });
  return { layer: 1, closure: 'closed', group: 'Top', slots, stations: rows, bandGroups,
    caps: { back: [0, 0, z], tip: [0, 0, z - width] }, bind: { bone: bind.bone, blend } };
}

// Work directly into the last interval of the fitted cloth. The hem
// retains its vertex addresses and skin weights. No floating trim mesh.
function finishHem(piece, pleated) {
  const { stations, slots, bind, bandGroups } = piece;
  const end = stations.length / 2 - 1, hem = stations[end], above = stations[end - 1];
  const seam = above.id + '-' + hem.id, original = bandGroups[seam];
  const half = slots.length / 2;
  const rows = pleated ? [
    ['motifTop', k => 0.58 - (k % 8 === 4 ? 0.32 : 0)],
    ['motifBase', k => 0.62 + (k % 8 === 4 ? 0.26 : 0)],
    ['welt', () => 0.93],
  ] : [['piping', () => 0.86], ['edge', () => 0.95]];
  const added = rows.map(([label, fraction]) => {
    // The rig resolves station weights by the st prefix.
    const id = 'st_' + label;
    const points = {};
    slots.forEach((name, k) => {
      const t = fraction(k);
      points[name] = above.points[name].map((v, j) => round(mix(v, hem.points[name][j], t)));
      // Roll the facing out into the piping, then back to the original hem.
      if (!pleated) {
        const [x, y] = points[name];
        const lip = Math.min(.0018, .055 * (above.points[name][2] - hem.points[name][2]));
        const scale = 1 + lip * (label === 'piping' ? 1 : .65) / Math.hypot(x, y);
        points[name][0] = round(x * scale);
        points[name][1] = round(y * scale);
      }
      const a = bind.blend[above.id + '.' + name], b = bind.blend[hem.id + '.' + name];
      bind.blend[id + '.' + name] = Object.fromEntries(Object.keys({ ...a, ...b })
        .map(bone => [bone, mix(a[bone] ?? 0, b[bone] ?? 0, t)]));
    });
    return { id, u: mix(above.u, hem.u, fraction(0)), points };
  });
  stations.splice(end, 0, ...added);
  delete bandGroups[seam];
  const chain = [above, ...added, hem];
  for (let i = 0; i < chain.length - 1; i++) {
    const band = chain[i].id + '-' + chain[i + 1].id;
    bandGroups[band] = Array.from({ length: half }, (_, k) => {
      if (i === 1 || (pleated && i === 3)) return 'Buckle';
      if (!pleated && i === 2) return 'Top';
      return original?.[k] ?? piece.group;
    });
  }
}


// Fit the lining to the pleat crests at the same height. The petal hem
// rises towards the front, so corresponding row numbers do not match.
// Move both faces together to preserve the turned edge and wall thickness.
function clearPleats(skirt, petals, depth) {
  const rows = skirt.stations.slice(0, skirt.stations.length / 2);
  const waist = rows[0].points.front[2], count = skirt.slots.length;
  const radius = (row, k) => Math.hypot(...row.points[skirt.slots[(k + count) % count]].slice(0, 2));
  const crest = (row, k) => Math.max(radius(row, k), radius(row, k - 1), radius(row, k + 1));
  for (let j = 1; j < petals.stations.length / 2; j++) {
    const outer = petals.stations[j].points, lining = petals.stations.at(-1 - j).points;
    const ease = petals.slots.map((slot, k) => {
      const [x, y, z] = lining[slot], r = Math.hypot(x, y);
      const i = rows.findIndex(row => row.points.front[2] <= z);
      if (i <= 0 || r < 1e-6) return 0;
      const a = rows[i - 1], b = rows[i];
      const t = (a.points.front[2] - z) / (a.points.front[2] - b.points.front[2]);
      const room = .065 * depth * Math.min(1, (waist - z) / (.6 * depth));
      return Math.max(0, mix(crest(a, k), crest(b, k), t) + room - r);
    });
    petals.slots.forEach((slot, k) => {
      const [x, y] = lining[slot], r = Math.hypot(x, y);
      const d = Math.max(ease[k], .75 * ease[(k + count - 1) % count], .75 * ease[(k + 1) % count]);
      if (!d || !r) return;
      for (const p of [outer[slot], lining[slot]]) {
        p[0] = round(p[0] + d * x / r);
        p[1] = round(p[1] + d * y / r);
      }
    });
  }
}
