// Opt-in study on the existing kit pass. Keep both slices, their end
// rings and the rotor. Roll the front of each cuff around the overlap.
import { facing } from './garment-finish.js';
const round = n => Math.round(n * 1e6) / 1e6;
const clamp = n => Math.min(1, Math.max(0, n));

function roll(piece, upper) {
  const rows = piece.stations;
  const end = upper ? rows.length - 1 : 1;
  const rim = rows[upper ? end : 0];
  const radius = (rim.points.front[1] - rim.points.back[1]) / 2;
  if (!(radius > 0)) return;
  const band = rows[end - 1].id + '-' + rows[end].id;
  const original = piece.bandGroups?.[band];
  facing(piece, end, 'knee', [[.25, 0], [.5, 0], [.75, 0]], Array(4).fill(piece.group), true);
  const section = rows.slice(end - 1, end + 4);
  if (original) section.slice(1).forEach((row, i) => {
    piece.bandGroups[section[i].id + '-' + row.id] = [...original];
  });
  if (upper) section.reverse();
  for (const [i, row] of section.entries()) {
    const mid = (row.points.front[1] + row.points.back[1]) / 2;
    const rise = [0, .13, .17, .14, .07][i] * radius;
    for (const p of Object.values(row.points)) {
      const front = clamp((p[1] - mid) / radius);
      p[1] = round(p[1] + front * front * rise);
    }
  }
}

export function fitGarmentTransitions(parts, { knees, waist } = {}) {
  if (knees) for (const side of ['R', 'L']) {
    const leg = parts['bottomLeg_thigh' + side], shin = parts['bottomShin_shank' + side];
    if (leg?.stations.at(-1).id !== 'st4' || shin?.stations[0].id !== 'st0') continue;
    if (leg.stations.some(r => r.id === 'st_knee0')) continue;
    roll(leg, true);
    roll(shin, false);
  }
  if (!waist || parts.outer_torso || !parts.skirt_skirt || !parts.top_torso) return;
  // Carry the tucked bodice under the waistband. Use the narrow row
  // directly above the seam as a guide so the button line stays put.
  const top = parts.top_torso.stations, lip = parts.skirt_skirt.stations[0];
  const guide = top.find(st => st.u === .5);
  if (!guide || top[0].u !== 0) return;
  for (const row of top) {
    if (row.u >= .5) break;
    for (const [slot, p] of Object.entries(row.points)) {
      const q = guide.points[slot];
      if (!q || q[2] === lip.points.front[2]) continue;
      const t = clamp((q[2] - p[2]) / (q[2] - lip.points.front[2]));
      const scale = 1 + .063 * t;
      p[0] = round(q[0] * scale);
      p[1] = round(q[1] * scale);
    }
  }
}
