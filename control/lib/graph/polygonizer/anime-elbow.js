// Coincident rims on the existing elbow fold. No new vertices or rig channels.
// The two lofts remain individually closed for the mesh audit and exporters.
export function joinAnimeElbows(recipe) {
  const parts = { ...recipe.parts };
  for (const side of ['R', 'L']) {
    const arm = 'upperArm' + side, fore = 'foreArm' + side, fold = 'elbowFold' + side;
    const a = parts[arm], b = parts[fore];
    const end = a?.stations.at(-1), start = b?.stations[0];
    if (!end || !start || a.bind?.blend?.[end.id]?.[fold] !== 1 ||
        b.bind?.blend?.[start.id]?.[fold] !== 1 || a.slots.length !== b.slots.length ||
        !a.slots.every(slot => start.points[slot])) continue;

    const joint = recipe.rig.joints['elbow' + side].at;
    const centre = row => joint.map((_, i) =>
      a.slots.reduce((sum, slot) => sum + row.points[slot][i], 0) / a.slots.length);
    const upper = centre(end), lower = centre(start);
    const round = x => Math.round(x * 1e6) / 1e6;
    const rim = Object.fromEntries(a.slots.map(slot => [slot, joint.map((x, i) =>
      round(x + (end.points[slot][i] - upper[i] + start.points[slot][i] - lower[i]) / 2))]));

    // Keep each shallow cap just inside the other tube. The old tips rode
    // opposite limb bones and could emerge through the outside of the bend.
    function fit(part, row, cap, toward) {
      const stations = part.stations.map(s => s === row ? { ...s, points: structuredClone(rim) } : s);
      const caps = { ...part.caps, [cap]: joint.map((x, i) => round(x + .25 * (toward[i] - x))) };
      const bind = { ...part.bind, blend: { ...part.bind.blend, [cap]: { [fold]: 1 } } };
      return { ...part, stations, caps, bind };
    }
    parts[arm] = fit(a, end, 'tip', upper);
    parts[fore] = fit(b, start, 'back', lower);
  }
  return { ...recipe, parts };
}

// Optional local rotor for exposed elbows. Sample the bend in radius units,
// fading from the half-angle fold to each rigid limb before the muscle belly.
// Keep existing joints, attachment faces and the original wrist stations.
export function rotorAnimeElbows(recipe) {
  const joined = joinAnimeElbows(recipe);
  const { parts } = joined;
  const folds = { ...recipe.rig.folds };
  const pins = Object.values(parts).map(p => p.pin?.face).filter(Boolean);
  const round = x => Math.round(x * 1e6) / 1e6;
  const lerp = (x, y, t) => x + (y - x) * t;
  for (const side of ['L', 'R']) {
    const id = 'elbowFold' + side, joint = recipe.rig.joints['elbow' + side]?.at;
    const upper = 'upperArm' + side, lower = 'foreArm' + side;
    if (!joint || !folds[id] || parts[upper] === recipe.parts[upper]) continue;
    const radius = Math.hypot(...parts[upper].stations.at(-1).points.front.map((x,i) => x - joint[i]));
    if (!(radius > 0)) continue;
    const spans = [upper, lower].map((name, index) => {
      const part = parts[name], rows = part.stations;
      const [a, b] = index ? rows.slice(0, 2) : rows.slice(-2);
      return { name, part, a, b, band: a.id + '-' + b.id, fore: !!index };
    });
    // Never split an existing barycentric attachment.
    if (spans.some(s => pins.some(p => p.startsWith(s.name + '/' + s.band + '.')))) continue;
    folds[id] = { ...folds[id], push: round(.24 * radius) };
    parts[lower].sharedElbow = true;
    for (const { name, part, a, b, band, fore } of spans) {
      const near = fore ? a : b, far = fore ? b : a;
      const centre = joint.map((_,i) => part.slots.reduce((n,s) => n + far.points[s][i], 0) / part.slots.length);
      const length = Math.hypot(...centre.map((x,i) => x - joint[i]));
      const blend = { ...part.bind.blend }, rows = [];
      for (const [j, distance] of [.45, .9, 1.45, 2.1, 2.8, 3.6].entries()) {
        const t = distance * radius / length;
        if (t >= .95) break;
        const key = 'stElbowArc' + j;
        const points = {};
        for (const slot of part.slots) {
          const p = near.points[slot], q = far.points[slot];
          const fullness = (fore ? [1.02, 1.04, 1.035, 1.015, 1, 1] : [1.02, 1.06, 1.065, 1, .95, .92])[j];
          points[slot] = p.map((v,i) => round(lerp(joint[i], centre[i], t) +
            fullness * lerp(v - joint[i], q[i] - centre[i], t)));
        }
        const weight = [.68, .36, .15, .045, 0, 0][j];
        if (weight) blend[key] = { [id]: weight, [name]: round(1 - weight) };
        rows.push({ id: key, u: lerp(near.u, far.u, t), points });
      }
      if (!fore) rows.reverse();
      const stations = part.stations.slice();
      stations.splice(stations.indexOf(b), 0, ...rows);
      const bandGroups = { ...part.bandGroups };
      if (bandGroups[band]) {
        const span = [a, ...rows, b];
        for (let i = 1; i < span.length; i++) bandGroups[span[i-1].id + '-' + span[i].id] = bandGroups[band];
        delete bandGroups[band];
      }
      parts[name] = { ...part, stations, bandGroups, bind: { ...part.bind, blend } };
    }
  }
  return { ...joined, rig: { ...recipe.rig, folds } };
}

// Source lofts stay closed for pins and independent editing. Assemble one
// indexed skin before subdivision so ink and normals see only the outside.
export function stitchElbows(mesh, parts) {
  const remap = new Map(), caps = new Set();
  const index = new Map(mesh.pointIds.map((id,i) => [id,i]));
  for (const s of ['R','L']) {
    const upper = 'upperArm'+s, lower = 'foreArm'+s;
    const a = parts[upper], b = parts[lower];
    if (!b?.sharedElbow || !a?.stations || a.slots.length !== b.slots.length) continue;
    const top = a.stations.at(-1).id, bottom = b.stations[0].id;
    const pairs = a.slots.map(slot => [
      index.get(upper+'/'+top+'.'+slot), index.get(lower+'/'+bottom+'.'+slot),
    ]);
    // A later tailoring pass may have moved one rim. Never open an unmatched pair.
    if (!pairs.every(([i,j]) => i !== undefined && j !== undefined &&
        mesh.vertices[i].every((x,k) => x === mesh.vertices[j][k]))) continue;
    for (const [i,j] of pairs) remap.set(j,i);
    caps.add(index.get(upper+'/tip'));
    caps.add(index.get(lower+'/back'));
  }
  if (!remap.size) return mesh;
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((tri,i) => {
    if (tri.some(v => caps.has(v))) return;
    faces.push(tri.some(v => remap.has(v)) ? tri.map(v => remap.get(v) ?? v) : tri);
    faceIds.push(mesh.faceIds[i]);
    groups.push(mesh.groups[i]);
  });
  return { ...mesh, faces, faceIds, groups };
}
