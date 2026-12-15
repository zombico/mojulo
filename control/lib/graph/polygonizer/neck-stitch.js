// Law 85. Keep the fitted jaw ring and use the lower neck stations to
// turn the shoulder slope into the neck. The two loops have different
// resolutions but share a front slot and winding.
import { bridge } from './hip-stitch.js';
import { r6 } from './body-relational-vec.js';
import { four, mixW } from './body-relational-resample.js';

const weights = (part, row, slot) => part.bind.blend?.[row.id + '.' + slot]
  ?? part.bind.blend?.[row.id] ?? { [part.bind.bone]: 1 };

export function fitNeckBase(recipe, definition = 0) {
  const { torso, neck } = recipe.parts;
  if (!torso?.stations || !neck?.stations || neck.stations.length < 3) return recipe;
  const rim = neck.stations.at(-1), edge = Object.values(rim.points);
  const radius = Math.max(...edge.map(p => Math.abs(p[0])));
  const limit = Math.min(...edge.map(p => p[2])) - 0.32 * radius;
  // On short, thick necks the torso cap can reach above the nape.
  // Cut below it, on the shoulder slope, before either skin folds back.
  const cut = torso.stations.findLastIndex(row => {
    const pts = Object.values(row.points);
    return Math.max(...pts.map(p => p[2])) < limit && Math.max(...pts.map(p => Math.abs(p[0]))) >= 1.94 * radius;
  });
  if (cut < 1 || cut >= torso.stations.length - 1) return recipe;
  const base = torso.stations[cut], blend = { ...neck.bind.blend };
  const stations = neck.stations.map((row, i) => {
    if (row === rim) return row;
    const t = (i + 1) / neck.stations.length, points = {};
    neck.slots.forEach((slot, j) => {
      const u = j * torso.slots.length / neck.slots.length, k = Math.floor(u), f = u - k;
      const a = torso.slots[k], b = torso.slots[(k + 1) % torso.slots.length];
      const start = base.points[a].map((v, axis) => v + f * (base.points[b][axis] - v));
      const end = rim.points[slot];
      // The traps taper more rapidly across the shoulders than the
      // throat recedes toward the fixed upper ring.
      const side = Math.min(1, Math.abs(end[0]) / radius);
      const reach = t + (0.58 + 0.36 * side) * t * (1 - t);
      const rise = t - 0.37 * side * t * (1 - t);
      points[slot] = start.map((v, axis) => r6(v + (end[axis] - v) * (axis === 2 ? rise : reach)));
      const root = mixW(weights(torso, base, a), weights(torso, base, b), f);
      blend[row.id + '.' + slot] = four(mixW(root, weights(neck, rim, slot), t * t * (3 - 2 * t)));
    });
    return { ...row, points };
  });
  const fitted = { ...neck, stations, bind: { ...neck.bind, blend }, sharedBase: base.id };
  const parts = { ...recipe.parts, neck: fitted };
  if (definition && parts.headSkin?.mesh.boundary) sculptColumn(parts, base, radius, definition);
  return { ...recipe, parts };
}

// Keep the station addresses for pinned details. Discard only faces on
// the hidden ends, and reuse the existing vertices on both sides.
export function stitchNeck(mesh, { torso, neck, headSkin }) {
  const cut = torso.stations.findIndex(row => row.id === neck.sharedBase);
  if (cut < 1) return mesh;
  const index = new Map(mesh.pointIds.map((id, i) => [id, i]));
  const loop = (name, part, row) => part.slots.map(k => index.get(name + '/' + row.id + '.' + k));
  const top = loop('neck', neck, neck.stations[0]), bottom = loop('torso', torso, torso.stations[cut]);
  const remove = new Set([index.get('neck/back'), index.get('torso/tip')]);
  for (const row of torso.stations.slice(cut + 1)) for (const v of loop('torso', torso, row)) remove.add(v);
  const upper = neck.sharedRim && headSkin ? neck.sharedRim.map(id => index.get('headSkin/st0.' + id)) : null;
  if (upper) {
    remove.add(index.get('neck/tip'));
    for (const v of loop('neck', neck, neck.stations.at(-1))) remove.add(v);
  }
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((f, i) => {
    if (f.some(v => remove.has(v))) return;
    faces.push(f);
    faceIds.push(mesh.faceIds[i]);
    groups.push(mesh.groups[i]);
  });
  bridge(mesh.vertices, top, bottom).forEach((f, i) => {
    faces.push(f);
    faceIds.push('neck/base.' + i);
    groups.push(neck.group ?? 'Skin');
  });
  if (upper) bridge(mesh.vertices, upper, loop('neck', neck, neck.stations.at(-2))).forEach((f, i) => {
    faces.push(f);
    faceIds.push('neck/upper.' + i);
    groups.push(neck.group ?? 'Skin');
  });
  return { ...mesh, faces, faceIds, groups };
}

// Law 86. Follow the actual open head edge from the front toward +X.
// The mouth is a separate boundary. Preserve every intermediate sample
// on the throat so the last neck strip and the head use identical indices.
function throatLoop(mesh, front) {
  const links = new Map();
  for (const [a, b] of mesh.boundary) {
    for (const [u, v] of [[a, b], [b, a]]) {
      if (!links.has(u)) links.set(u, []);
      links.get(u).push(v);
    }
  }
  const first = [...links.keys()].find(id => mesh.points[id].every((x, i) => Math.abs(x - front[i]) < 1e-6));
  if (!first) return null;
  const loop = [first];
  let last = first;
  while (loop.length <= links.size) {
    const pair = links.get(last);
    if (pair.length !== 2) return null;
    const [a, b] = pair;
    const next = loop.length === 1 ? (mesh.points[a][0] > mesh.points[b][0] ? a : b) : a === loop.at(-2) ? b : a;
    if (next === first) return loop;
    loop.push(next);
    last = next;
  }
  return null;
}

function sculptColumn(parts, base, radius, definition) {
  const { neck, headSkin } = parts, { mesh } = headSkin;
  const rim = neck.stations.at(-1).points;
  const loop = throatLoop(mesh, rim.front);
  if (!loop) return;
  const edge = Object.values(rim);
  const centre = edge.reduce((s, p) => s + p[1], 0) / edge.length;
  const low = Math.max(...Object.values(base.points).map(p => p[2]));
  const high = Math.max(...edge.map(p => p[2])) + radius;
  // Paired sternocleidomastoids sweep from the collar to behind each ear.
  // A smooth radial falloff leaves the chin and the nape alone.
  const bell = x => Math.max(0, 1 - x * x) ** 3;
  const shape = p => {
    const [x, y, z] = p;
    if (z <= low || z >= high) return p;
    const t = (z - low) / (high - low), dy = y - centre;
    const r = Math.sqrt(x * x + dy * dy);
    if (!r) return p;
    const path = 0.32 + 1.72 * t;
    const lift = radius * 0.065 * definition * bell((t - 0.5) / 0.5)
      * bell((Math.atan2(Math.abs(x), dy) - path) / 0.72) * bell((r / radius - 1.05) / 0.56);
    if (!lift) return p;
    return [r6(x + x * lift / r), r6(y + dy * lift / r), z];
  };
  const sculpt = points => Object.fromEntries(Object.entries(points).map(([id, p]) => [id, shape(p)]));
  neck.sharedRim = loop;
  neck.stations = neck.stations.map(row => ({ ...row, points: sculpt(row.points) }));
  parts.headSkin = { ...headSkin, mesh: { ...mesh, points: sculpt(mesh.points) } };
}

// A knit crew has a separate rib and yoke. Take their common edge off
// the neck and let the sides rise with the corresponding clavicle.
// Leave standing collars and any authored layers on their own bindings.
export function anchorCrew(parts, rig) {
  const rib = parts.topRib_neck, body = parts.top_body;
  if (!rig?.segmentedNeck || !rib?.garment || !body?.garment ||
      !rib.bind?.blend || !body.bind?.blend) return parts;
  const shoulder = rig.joints.girdleR?.at?.[0];
  if (!(shoulder > 0) || !['torso','clavicleL','clavicleR'].every(id => rig.bones.some(b => b.id === id))) return parts;

  function anchor(part) {
    const blend = { ...part.bind.blend };
    for (const row of part.stations) for (const slot of part.slots) {
      const key = row.id + '.' + slot;
      const weights = blend[key] ?? blend[row.id];
      if (!weights?.neck) continue;
      const x = row.points[slot][0], side = x > 0 ? 'clavicleR' : 'clavicleL';
      const t = Math.min(1, Math.abs(x) / (0.53 * shoulder));
      const carry = 0.18 * t * t * (3 - 2 * t);
      const { neck, ...rest } = weights;
      const share = Math.min(neck, Math.max(0, carry - (rest[side] || 0)));
      if (share) rest[side] = (rest[side] || 0) + share;
      rest.torso = (rest.torso || 0) + neck - share;
      blend[key] = four(rest);
    }
    for (const cap of ['back', 'tip']) if (blend[cap]?.neck) blend[cap] = { torso: 1 };
    return { ...part, bind: { ...part.bind, blend } };
  }
  return { ...parts, top_body: anchor(body), topRib_neck: anchor(rib) };
}
