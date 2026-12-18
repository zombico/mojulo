// Law 89. Resolve the overlap between the lower trunk and the pelvic
// shell, then shape the abdomen across both sets of stations.
import { r6 } from './body-relational-vec.js';

const bell = x => Math.max(0, 1 - x * x) ** 3;
const ease = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

export function fitWaist(recipe, weight, join = false) {
  const { torso, pelvis } = recipe.parts;
  if ((!join && !(weight > 0)) || torso?.sharedWaist || !pelvis?.sharedHip || !torso?.stations) return recipe;
  const J = recipe.rig.joints, origin = J.navel.at[2], span = origin - J.hipR.at[2];
  const slots = torso.slots;
  if (span <= 0 || slots.length !== pelvis.slots.length || slots.some((s, i) => s !== pelvis.slots[i])) return recipe;
  const first = torso.stations[1], floor = Math.min(...slots.map(s => first.points[s][2]));
  const cut = pelvis.stations.findLastIndex(row => slots.every(s => row.points[s][2] < floor - 0.023 * span));
  if (cut < 1) return recipe;
  const rows = [...pelvis.stations.slice(0, cut + 1), ...torso.stations.slice(1)]
    .map(row => ({ ...row, points: { ...row.points } }));
  const end = rows.findIndex(row => row.points.front[2] > origin + span * 0.24);
  if (end <= cut + 2) return recipe;
  for (const slot of slots) {
    // Rays aimed under the bust can reverse order at a full waist.
    // Redistribute only crowded columns, between two fixed endpoints.
    const column = rows.slice(cut, end + 1).map(row => row.points[slot]);
    const dz = (column.at(-1)[2] - column[0][2]) / (column.length - 1);
    const min = Math.min(...column.slice(1).map((p, i) => p[2] - column[i][2]));
    if (min < 0.42 * dz && dz > 0) {
      const blend = (0.42 * dz - min) / (dz - min);
      for (let i = 1; i < column.length - 1; i++) {
        const [x, y, z] = column[i];
        rows[cut + i].points[slot] = [x, y, z + blend * (column[0][2] + i * dz - z)];
      }
    }
    // Keep the centre of the navel recessed as the two shells become one.
    const [x0,y0] = rows[cut].points[slot];
    const preserve = join && y0 > 0 ? .88 * bell(x0 / (.12 * span)) : 0;
    // Relax the narrow handover from both directions without rounding
    // the seat or pulling on the thigh attachment.
    for (let pass = 0; pass < 4; pass++) {
      const points = rows.map(row => row.points[slot]);
      for (let i = 1; i < end; i++) {
        const w = 0.55 * bell((i - cut) / 7) * (1 - preserve * bell((i - cut) / 2.4));
        if (w) rows[i].points[slot] = points[i].map((v, k) => v + w * ((points[i - 1][k] + points[i + 1][k]) / 2 - v));
      }
    }
    for (const row of rows) {
      const [x, y, z] = row.points[slot], t = (z - origin) / span;
      if (t <= -0.82 || t >= 0.48) continue;
      const front = ease(y / (span * 0.56)), side = ease(Math.abs(x) / (span * 0.64));
      const belly = front * bell((t + 0.17) / 0.65);
      const flank = side * bell((t + 0.08) / 0.56);
      const gain = span * (weight > 0 ? weight : 0);
      row.points[slot] = [
        r6(x + Math.sign(x) * gain * 0.072 * flank),
        r6(y + gain * (0.098 * belly + 0.018 * flank * Math.sign(y) * ease(Math.abs(y) / (0.3 * span)))),
        r6(z - gain * (0.048 * belly + 0.012 * flank)),
      ];
    }
  }
  // The loft infers winding from its first band. Put the original
  // first ring on the new pelvic edge before lofting, including pins.
  const base = { ...torso.stations[0], points: { ...rows[cut].points } };
  return { ...recipe, parts: { ...recipe.parts,
    pelvis: { ...pelvis, stations: [...rows.slice(0, cut + 1), ...pelvis.stations.slice(cut + 1)] },
    torso: { ...torso, stations: [base, ...rows.slice(cut + 1)], sharedWaist: cut },
  } };
}

// Both lofts use the same slot order. Keep the original addresses for
// bindings and pins, but drop hidden caps and join the visible rings.
export function stitchWaist(mesh, { torso, pelvis }) {
  const cut = torso.sharedWaist;
  const index = new Map(mesh.pointIds.map((id, i) => [id, i]));
  const loop = (part, row) => torso.slots.map(s => index.get(part + '/' + row.id + '.' + s));
  const lower = loop('pelvis', pelvis.stations[cut]);
  const aliases = new Map(loop('torso', torso.stations[0]).map((v, i) => [v, lower[i]]));
  const remove = new Set([index.get('torso/back'), index.get('pelvis/tip')]);
  for (const row of pelvis.stations.slice(cut + 1)) for (const v of loop('pelvis', row)) remove.add(v);
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((f, i) => {
    if (f.some(v => remove.has(v))) return;
    faces.push(f.some(v => aliases.has(v)) ? f.map(v => aliases.get(v) ?? v) : f);
    faceIds.push(mesh.faceIds[i]);
    groups.push(mesh.groups[i]);
  });
  return { ...mesh, faces, faceIds, groups };
}
