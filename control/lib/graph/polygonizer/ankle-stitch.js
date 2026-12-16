// Join the unequal shin and foot loops on the compiled surface. Retain
// point addresses for pins and binding, just as the shared hip does.
import { bridge } from './hip-stitch.js';
import { r6 } from './body-relational-vec.js';

export function stitchAnkles(mesh, parts) {
  const index = new Map(mesh.pointIds.map((id, i) => [id, i]));
  const remove = new Set(), strips = [];
  for (const side of ['R', 'L']) {
    const upper = 'shank' + side, lower = 'foot' + side;
    const shin = parts[upper], foot = parts[lower];
    if (!foot?.sharedAnkle || !shin?.stations || !foot.stations) continue;
    const loop = (name, row) => parts[name].slots.map(k => index.get(name + '/' + row.id + '.' + k));
    const level = row => {
      const points = Object.values(row.points);
      return r6(points.reduce((z, p) => z + p[2], 0) / points.length);
    };
    // Keep the last shin ring above the tucked foot, and the first
    // exposed foot ring below the crossover. Both loops start in front.
    const start = level(foot.stations[0]);
    const i = shin.stations.findLastIndex(row => level(row) >= start);
    const j = foot.stations.findIndex(row => level(row) <= foot.sharedAnkle.level);
    if (i < 1 || i >= shin.stations.length - 1 || j < 1 || j >= foot.stations.length - 1) continue;
    const top = loop(upper, shin.stations[i]), bottom = loop(lower, foot.stations[j]);
    if (top.includes(undefined) || bottom.includes(undefined)) continue;
    for (const row of shin.stations.slice(i + 1)) for (const v of loop(upper, row)) remove.add(v);
    for (const row of foot.stations.slice(0, j)) for (const v of loop(lower, row)) remove.add(v);
    remove.add(index.get(upper + '/tip'));
    remove.add(index.get(lower + '/back'));
    strips.push({ upper, group: shin.group ?? 'Body', triangles: bridge(mesh.vertices, top, bottom) });
  }
  if (!strips.length) return mesh;
  const faces = [], faceIds = [], groups = [];
  mesh.faces.forEach((f, i) => {
    if (f.some(v => remove.has(v))) return;
    faces.push(f);
    faceIds.push(mesh.faceIds[i]);
    groups.push(mesh.groups[i]);
  });
  for (const { upper, group, triangles } of strips) triangles.forEach((tri, i) => {
    faces.push(tri);
    faceIds.push(upper + '/ankle.' + i);
    groups.push(group);
  });
  return { ...mesh, faces, faceIds, groups };
}
