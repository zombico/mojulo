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

  // A diamond clasp straddles the junction of the two turned edges.
  const [, y, z] = bodice.stations[0].points.front;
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
}
