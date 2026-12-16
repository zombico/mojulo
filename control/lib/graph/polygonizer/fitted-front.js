// One broad cloth envelope on the realistic second-skin bottom. The hip
// half-span supplies the scale. Keep the original topology and skin weights.
export function fittedFront(parts, rig, pouchVolume = 0) {
  const panel = parts.skinBottom_pelvis;
  const hip = rig.joints.hipR?.at;
  if (!panel?.garment || !panel.caps?.back || !hip || !(hip[0] > 0) || !(pouchVolume > 0)) return parts;
  const [span, y0, z0] = hip;
  const strength = Math.min(pouchVolume, 1);
  const fade = t => Math.max(0, 1 - t * t) ** 2;
  const stations = panel.stations.map((row, i) => {
    const points = { ...row.points };
    const front = points.front;
    if (!front) return row;
    const height = (front[2] - z0) / span;
    const gain = fade((height + .49) / 1.11);
    // Spread the short rows at the low edge into a rounded return.
    const edge = Math.max(0, 1 - i / 6) ** 2;
    if (!gain) return row;
    for (const [slot, p] of Object.entries(points)) {
      const across = fade(p[0] / (.99 * span));
      if (!across || p[1] <= y0) continue;
      // Bridge the valley between the thigh panels before adding ease.
      const dome = front[1] + span * (.34 - .14 * (p[0] / span) ** 2);
      const lift = Math.max(0, dome - p[1]) * across * gain * strength;
      const drop = Math.min(.30 * span, (front[2] - panel.caps.back[2]) * .55);
      points[slot] = [p[0], p[1] + lift * (1 - .24 * edge), p[2] - drop * strength * edge * across];
    }
    return { ...row, points };
  });
  return { ...parts, skinBottom_pelvis: { ...panel, stations } };
}

// The seat and leg panels tuck under each other at the hip. On lean
// builds that tuck can exceed the fabric's ease. Match by row ID because
// the fitted seat can start several rows above the bottom of the pelvis.
export function clearShortsHip(parts, body, rig) {
  const span = rig.joints.hipR?.at?.[0];
  if (!(span > 0)) return parts;
  const out = { ...parts };
  for (const name of ['pelvis', 'thighL', 'thighR']) {
    const key = 'skinBottom_' + name;
    const panel = parts[key], skin = body[name];
    if (!panel?.garment || !skin?.stations) continue;
    // Only deep thigh sections need extra room at the folds. On slim
    // cuts, extra fabric here would make a ridge above the leg opening.
    const depth = name === 'pelvis' ? 0 : Math.max(...panel.stations.map(row => -(row.points.back?.[1] ?? 0)));
    const fullness = Math.max(0, Math.min(1, (depth / span - .8) / .2));
    const rows = new Map(skin.stations.map(row => [row.id, row.points]));
    const stations = panel.stations.map(row => {
      const base = rows.get(row.id);
      if (!base) return row;
      const ring = Object.values(base);
      const cx = ring.reduce((sum,p) => sum + p[0], 0) / ring.length;
      const cy = ring.reduce((sum,p) => sum + p[1], 0) / ring.length;
      const points = { ...row.points };
      for (const [slot, point] of Object.entries(points)) {
        const p = base[slot];
        if (!p) continue;
        // Fade toward the inner thigh and leave the front panel alone.
        const side = Math.min(1, (Math.abs(p[0]) / span - .68) / .55);
        // Overlap the top of the thigh at the rear fold. The shared
        // hip bridge moves down and back as the leg flexes.
        const rear = name === 'pelvis' ? Math.min(1, Math.max(0, -point[1] / span * 1.7))
          * Math.max(0, 1 - ((row.u ?? 0) - (panel.stations[0].u ?? 0)) / 1.5) ** 2 : 0;
        // On deeper seats, the rear thigh rotates under the seat in a squat.
        // Give the fold room without expanding the hem or the inner seam.
        const fold = fullness * Math.min(1, Math.max(0, -point[1] / span * 4 - 2.5))
          * Math.max(0, 1 - (((row.u ?? 0) - 1.25) / .5) ** 2) ** 2;
        if (side <= 0 && !rear && !fold) continue;
        const x = p[0] - cx, y = p[1] - cy, radius = Math.hypot(x, y);
        if (!radius) continue;
        const gap = ((point[0]-p[0])*x + (point[1]-p[1])*y) / radius;
        const lift = Math.max(0, .04 * span - gap) * Math.max(0, side);
        // Ease the upper leg into the front fold. At deep flexion the
        // top of the thigh swings above the bottom edge of the seat.
        const crease = fullness * Math.max(0, 1 - (((row.u ?? 0) - 1) / .625) ** 2) ** 2
          * Math.max(0, side) * Math.min(1, Math.max(0, point[1] / span - .42));
        if (lift || rear || fold || crease) points[slot] = [point[0] + lift * x / radius,
          point[1] + lift * y / radius + span * (crease * .14 - rear * .095 - fold * .09),
          point[2] + span * (crease * .12 - rear * .125)];
      }
      return { ...row, points };
    });
    out[key] = { ...panel, stations, ...(name === 'pelvis' ? { joinedShorts: true } : {}) };
  }
  return out;
}

// The fitted top spans the torso's scapular and spinal relief. Restore
// shallow tension over the blades and taper toward the lower ribs.
export function fittedBack(parts, rig) {
  const panel = parts.top_body;
  const shoulder = rig.joints.shoulderR?.at, hip = rig.joints.hipR?.at;
  if (!panel?.garment || !(shoulder?.[0] > 0) || !(shoulder[2] > hip?.[2])) return parts;
  const width = shoulder[0], height = shoulder[2] - hip[2];
  const bell = t => Math.max(0, 1-t*t) ** 2;
  let stations = panel.stations.map((row, i) => {
    if (!i || i >= panel.stations.length-2) return row;
    const points = { ...row.points };
    for (const [slot, [x,y,z]] of Object.entries(points)) {
      if (y >= 0) continue;
      const h = (shoulder[2]-z)/height, u = Math.abs(x)/width;
      const blade = .077*bell((u-.46+h*.16)/.40)*bell((h-.17)/.29);
      const ribs = .037*bell((u-.46)/.32)*bell((h-.40)/.22);
      const spine = .024*bell(u/.27)*bell((h-.21)/.40) + .054*bell(u/.52)*bell((h+.115)/.16);
      // The rear axillary fold fans out just below the shoulder, then
      // travels inward toward the waist. Keep the armhole and hem clear.
      const lat = bell((h-.315)/.235)*bell((u-(1.02-.91*h))/.39);
      const sweep = width*lat*(1-bell(-y/(.44*width)));
      const depth = width*(spine-blade-ribs)*Math.min(1,-y/width*2);
      points[slot] = [x + Math.sign(x)*.077*sweep, y + depth - .056*sweep, z];
    }
    return { ...row, points };
  });
  // A folded row just below the collar can reverse vertical order.
  // Fair the rear rows along the fabric, leaving the neck binding pinned.
  for (let pass=0; pass<5; pass++) {
    stations = stations.map((row,i) => {
      if (!i || i >= stations.length-2) return row;
      const points = { ...row.points };
      for (const [slot,p] of Object.entries(points)) {
        const weight = .68*bell((p[2]-shoulder[2]-.10*height)/(.23*height))
          * bell(p[0]/(.75*width))*Math.min(1,-p[1]/width*2);
        if (weight <= 0) continue;
        const a = stations[i-1].points[slot], b = stations[i+1].points[slot];
        if (a && b) points[slot] = p.map((v,k) => v + weight*((a[k]+b[k])/2-v));
      }
      return { ...row, points };
    });
  }
  return { ...parts, top_body: { ...panel, stations } };
}
