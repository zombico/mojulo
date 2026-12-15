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

export function fitGarmentTransitions(parts, { knees, waist, bodice } = {}) {
  if (knees) for (const side of ['R', 'L']) {
    const leg = parts['bottomLeg_thigh' + side], shin = parts['bottomShin_shank' + side];
    if (leg?.stations.at(-1).id !== 'st4' || shin?.stations[0].id !== 'st0') continue;
    if (leg.stations.some(r => r.id === 'st_knee0')) continue;
    roll(leg, true);
    roll(shin, false);
  }
  if (bodice && !parts.outer_torso && parts.top_torso && parts.bustR) shapeBodice(parts);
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

// A fitted woven front spans both sides. Follow the high point on each
// side, easing back into the rib cage at the armhole and below the bust.
function shapeBodice({ top_torso: top, bustR, torso }) {
  const rows = top.stations, start = rows.findIndex(row => row.id === 'st1');
  if (start < 0 || rows[start + 6]?.id !== 'st2_st3_50' || top.slots.length !== 12) return;
  if (!['front', 'frontR', 'frontSideR', 'sideR', 'sideL', 'frontSideL', 'frontL'].every(slot => top.slots.includes(slot))) return;
  const apex = bustR.stations.map(row => row.points.front).reduce((a, b) => a[1] > b[1] ? a : b);
  const rib = torso.stations.find(row => row.id === 'st1_st2_50')?.points;
  if (!rib) return;
  const rise = apex[1] - rib.front[1];
  if (rise <= 0) return;
  // Centre and princess line depth from the rib plane, then lateral
  // position and depth on the turn toward the side seam.
  const section = [
    [.40, .46, .52, .83, -.34, .96],
    [.81, 1.04, .44, .84, .02, 1.05],
    [.97, 1.44, .42, .82, .46, 1.16],
    [.94, 1.26, .46, .83, .59, 1.29],
    [.72, .81, .53, .88, .27, 1.38],
  ];
  for (const [i, [centre, depth, panel, turn, flank, width]] of section.entries()) {
    const p = rows[start + i + 1].points;
    const span = rib.sideR[0] * width;
    p.front[1] = round(rib.front[1] + centre * rise);
    for (const side of ['R', 'L']) {
      const x = side === 'R' ? span : -span;
      const front = p['front' + side], outer = p['frontSide' + side];
      front[0] = round(x * panel);
      front[1] = round(rib.front[1] + depth * rise);
      outer[0] = round(x * turn);
      outer[1] = round(rib.front[1] + flank * rise);
      p['side' + side][0] = round(x);
    }
  }
}
