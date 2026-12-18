// Opt-in study on the existing kit pass. Keep both slices, their end
// rings and the rotor. Roll the front of each cuff around the overlap.
import { frameBuckle } from './body-relational-kit.js';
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
  if (bodice && !parts.outer_torso && parts.top_torso && parts.bustR) shapeBodice(parts.top_torso.stations, parts.top_torso.slots, parts);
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

// A close-fitting front spans both sides. Follow the high point on each
// side, easing back into the rib cage at the armhole and below the bust.
export function shapeBodice(rows, slots, { bustR, torso }, shoulderRoll = false) {
  if (!bustR?.stations?.length || !torso || slots.length !== 12) return;
  if (!['front', 'frontR', 'frontSideR', 'sideR', 'sideL', 'frontSideL', 'frontL'].every(slot => slots.includes(slot))) return;
  const apex = bustR.stations.map(row => row.points.front).reduce((a, b) => a[1] > b[1] ? a : b);
  const rib = torso.stations.find(row => row.id === 'st1_st2_50')?.points;
  if (!rib) return;
  const rise = apex[1] - rib.front[1];
  if (rise <= 0) return;
  // Centre and princess line depth from the rib plane, then lateral
  // position and depth on the turn toward the side seam.
  // From above, a deep outer panel projects a second ledge below the
  // shoulder. Return it sooner toward the ribs while keeping the high
  // point forward. The centre still spans both sides without a cleft.
  const section = shoulderRoll ? [
    [.45, .48, .52, .83, -.48, .96],
    [.90, 1.06, .44, .83, -.10, 1.05],
    [1.115, 1.34, .42, .81, .22, 1.16],
    [.99, 1.14, .46, .82, .10, 1.29],
    [.72, .74, .53, .87, -.17, 1.38],
  ] : [
    [.40, .46, .52, .83, -.34, .96],
    [.81, 1.04, .44, .84, .02, 1.05],
    [.97, 1.44, .42, .82, .46, 1.16],
    [.94, 1.26, .46, .83, .59, 1.29],
    [.72, .81, .53, .88, .27, 1.38],
  ];
  // Sample by torso coordinate, including the extra rows at a cropped
  // hem or binding. Leave the original waist and upper yoke in place.
  for (const { u, points: p } of rows) {
    // Fade the forward turn across the yoke, reaching zero at the
    // shoulder seam. Keep each cut's own neckline and sleeve attachment.
    if (shoulderRoll && u >= 2.5 && u < 3) {
      const fade = (3 - u) * 2;
      for (const side of ['R', 'L']) {
        const front = p['front' + side], outer = p['frontSide' + side];
        front[0] = round(front[0] * (1 - .035 * fade));
        front[1] = round(front[1] + rise * .22 * fade);
        outer[1] = round(outer[1] + rise * .15 * Math.min(1, 2 * fade));
      }
    }
    if (!(u > 1 && u < 2.5)) continue;
    const index = clamp(u - 1.25) * 4;
    const i = Math.floor(index), next = section[Math.min(i + 1, section.length - 1)];
    const [centre, depth, panel, turn, flank, width] = section[i].map((a, k) => a + (next[k] - a) * (index - i));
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

// Put the outer panel breaks over the inner ones. Otherwise a long
// triangle from sternum to armpit cuts across the shirt between samples.
export function clearBodice(rows, inner, easeAt) {
  for (const [i, { u, points }] of rows.entries()) {
    if (!(u > 1 && u < 2.5)) continue;
    const j = inner.stations.findIndex(row => row.u >= u);
    if (j < 0) continue;
    const b = inner.stations[j], a = inner.stations[j - 1] ?? b;
    if (u < a.u) continue;
    const t = a === b ? 1 : (u - a.u) / (b.u - a.u);
    const gap = Math.max(.0075, easeAt(i));
    for (const slot of ['front', 'frontR', 'frontL', 'frontSideR', 'frontSideL']) {
      const p = points[slot], q = a.points[slot], r = b.points[slot];
      if (!p || !q || !r) continue;
      const x = q[0] + (r[0] - q[0]) * t, y = q[1] + (r[1] - q[1]) * t;
      const side = slot.startsWith('frontSide');
      p[0] = round(x + Math.sign(x) * gap * (side ? .82 : .25));
      p[1] = round(Math.max(p[1], y + gap));
    }
  }
}

// Optional construction pass on a fresh, tucked outfit before compilation.
// Keep underlayers inside the waistband and the turned skirt lining inside
// the outer wall as it approaches the seat. Leave the hem and its fold alone.
export function fitLumbarLayers(parts) {
  const { top_torso: shirt, belt_pelvis: belt, skirt_skirt: skirt } = parts;
  // Muscle resampling treats blocks on the pelvis as cloth. Reconstruct the
  // metal frame from the final band when the original blocks were densified.
  const buckle = parts.beltBuckleTop_pelvis;
  if (belt && buckle?.stations[0].id === 'c0' && belt.stations.length >= 6) {
    const rebuilt = frameBuckle(belt, 'beltBuckle', { group: buckle.group });
    for (const [id, piece] of Object.entries(rebuilt)) {
      const key = id + '_pelvis';
      if (parts[key]) parts[key] = { ...piece, bind: { bone: belt.bind.bone }, group: parts[key].group };
    }
  }
  if (belt && shirt) {
    const rim = belt.stations.at(-1).points;
    // The shirt and band have different angular resolutions. Intersect
    // each shirt ray with the actual rim rather than matching slot names.
    const ring = Object.values(rim).sort((a,b) => Math.atan2(a[1],a[0]) - Math.atan2(b[1],b[0]));
    const rise = rim.front[2] - belt.stations[0].points.front[2];
    if (rise > 0) for (const row of shirt.stations) {
      for (const p of Object.values(row.points)) {
        if (p[2] < rim.front[2] - 1.5 * rise || p[2] >= rim.front[2] + rise) continue;
        const t = clamp((p[2] - rim.front[2]) / rise);
        let scale = 1;
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i + 1) % ring.length];
          const u = a[0]*p[1] - a[1]*p[0], v = p[0]*b[1] - p[1]*b[0];
          if (u < 0 || v < 0 || u + v < 1e-10) continue;
          scale = Math.min(1, (a[0]*b[1] - a[1]*b[0]) / (u + v));
          break;
        }
        const gain = scale + (1 - scale) * t * t * (3 - 2 * t);
        p[0] = round(p[0] * gain);
        p[1] = round(p[1] * gain);
      }
    }
  }
  if (skirt) fitSkirtSeat(skirt);
}

// Work on the original turned walls, before any decorative hem resampling.
export function fitSkirtSeat(skirt) {
  const rows = skirt.stations;
  const hem = rows.findIndex((r, i) => i && r.points.front[2] > rows[i - 1].points.front[2]);
  if (hem < 3 || rows.length <= hem + 1) return;
  // Reserve a little rear ease over the seat at the top of the lining.
  // Fade to zero at the waistband and well before the hem.
  const seat = 2 * hem - rows.length;
  // At sprint extension the moving thigh pulls the high seat through
  // the pelvis. Carry both walls together until the skirt clears it.
  if (seat > 0 && skirt.bind?.blend && skirt.bind.bone) {
    const { bone, blend } = skirt.bind;
    rows.forEach((row, i) => {
      const outer = i < hem ? i : 2 * hem - 1 - i;
      const release = clamp((outer - seat) / 3);
      if (release === 1) return;
      const free = release * release * (3 - 2 * release);
      for (const slot of Object.keys(row.points)) {
        const key = row.id + '.' + slot;
        if (!blend[key]) continue;
        const weights = {};
        let total = 0;
        for (const [id, w] of Object.entries(blend[key])) {
          if (id === bone || !free) continue;
          weights[id] = round(free * w);
          total += weights[id];
        }
        blend[key] = { ...weights, [bone]: round(1 - total) };
      }
    });
  }
  if (seat > 0) for (let i = 1; i < hem - 1; i++) {
    const ease = .011 * Math.max(0, 1 - Math.abs(i - seat) / 2);
    for (const p of Object.values(rows[i].points)) {
      const rear = clamp(-p[1] / Math.max(.001, Math.hypot(p[0], p[1])));
      p[1] = round(p[1] - ease * rear);
    }
  }
  for (let i = hem + 1; i < rows.length; i++) {
    const outer = rows[2 * hem - 1 - i];
    if (!outer) continue;
    const t = clamp((i - hem) / (rows.length - 1 - hem));
    for (const [slot, p] of Object.entries(rows[i].points)) {
      const q = outer.points[slot];
      if (!q || Math.abs(q[2] - p[2]) > .001) continue;
      const inset = .008 * t * t / Math.max(.001, Math.hypot(q[0], q[1]));
      for (const k of [0, 1]) p[k] = round(q[k] * (1 - inset) + (p[k] - q[k]) * (1 - t * t));
    }
  }
}
