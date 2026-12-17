import { clothChart, patternOf } from './cloth-relief.js';

// The lit export also needs plain cloth for roughness and normals. For colour
// alone, keep unpatterned figures on their existing skin-only page.
export function figureCloth(mesh, recipe, language, lit) {
  if (!lit && !['Top', 'Bottom', 'Outer', 'Waistcoat'].some(group => patternOf(group, language))) return null;
  const chart = clothChart(mesh, recipe, { language });
  if (lit) return chart;
  // Do not allocate blank atlas rows for trousers, hardware and other
  // solid-colour layers. Keep the same metric coordinates as the full bake.
  const indexes = new Map(), islands = [], faces = new Map();
  chart.islands.forEach((island, i) => {
    if (!island.pattern) return;
    indexes.set(i, islands.length);
    islands.push(island);
  });
  if (!islands.length) return null;
  for (const [fi, entry] of chart.faces) {
    if (indexes.has(entry.island)) faces.set(fi, { island: indexes.get(entry.island), uv: entry.uv });
  }
  return faces.size ? { islands, faces, swatches: [], faceOf: fi => faces.get(fi) ?? null } : null;
}

// Static faces read a paint cursor, while the rig reads clothUV separately.
// Keep the rig's skin classifier unchanged. A weave modulates the lit palette
// colour, whereas skin texels already carry their own base colour.
export function dressedPagePaint(mesh, paint) {
  if (!paint?.clothUV) return paint;
  let face = -1, uv = null;
  return {
    key: paint.key, url: paint.url,
    painted(fi) {
      face = fi;
      uv = null;
      if (paint.painted(fi)) return true;
      uv = paint.clothUV(fi);
      return !!uv;
    },
    uvAt(ref) {
      return uv ? uv[mesh.faces[face].indexOf(ref.vi)] : paint.uvAt(ref);
    },
    light(fill) { return uv ? fill : paint.light(fill); },
  };
}
