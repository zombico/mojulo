/**
 * A panel, lid or casing in the scene face format. Like the field box, size is the FULL outer extent; the radius
 * comes out of the stock. Keep at least a tenth of the smallest dimension flat, even on a very thin panel.
 * The six planes stay quads. Only the rim gets tessellated: 12 quarter cylinders and 8 spherical octants.
 * At n segments per quarter this costs 12 + 24n + 8n² triangles (12 alone for radius 0).
 *
 * Pass paint/group/material metadata through face. Build separate parts independently: no proximity smoothing
 * across a reveal or a material seam. The outline and the normals come from the same surface, not a lighting trick.
 */
const signs = [-1, 1];
const axes = [0, 1, 2];
const unit = ([x, y, z]) => {
  const l = Math.sqrt(x * x + y * y + z * z);
  if (!(l > 0 && Number.isFinite(l))) throw new RangeError('bevelBoxFaces: unrepresentable face at this scale');
  return [x / l, y / l, z / l];
};
const vec3 = (v) => Array.isArray(v) && v.length === 3 && axes.every((i) => Number.isFinite(v[i]));

export function bevelBoxFaces({ center = [0, 0, 0], size, radius = 0, segments = 3, face = {} } = {}) {
  if (!vec3(center) || !vec3(size) || size.some((x) => x <= 0)) throw new RangeError('bevelBoxFaces: finite center and positive size triples required');
  if (!Number.isFinite(radius) || radius < 0) throw new RangeError('bevelBoxFaces: radius must be finite and nonnegative');
  if (!Number.isInteger(segments) || segments < 1 || segments > 8) throw new RangeError('bevelBoxFaces: segments must be an integer from 1 to 8');
  const r = Math.min(radius, 0.45 * Math.min(...size)), n = segments, faces = [];
  // Integer rays on an octant triangle. Its boundary rays are EXACTLY those on the cylinders, including the
  // end points touching the panels. Use one evaluation order everywhere so the joins survive exact welding.
  function sample(octant, ray) {
    const normal = unit(ray).map((v, i) => v === 0 ? 0 : octant[i] * v);
    const point = axes.map((i) => center[i] + octant[i] * (size[i] / 2 - r * (1 - Math.abs(normal[i]))));
    return { point, normal };
  }
  function emit(...vertices) {
    const corners = vertices.map((v) => v.point), cornerNormals = vertices.map((v) => v.normal);
    const [a, b, c] = corners;
    const [u, v, w] = b.map((x, i) => x - a[i]), [x, y, z] = c.map((q, i) => q - a[i]);
    let outNormal = unit([v * z - w * y, w * x - u * z, u * y - v * x]);
    if (outNormal.reduce((s, q, i) => s + q * cornerNormals[0][i], 0) < 0) {
      corners.reverse(); cornerNormals.reverse(); outNormal = outNormal.map((q) => -q);
    }
    faces.push({ ...face, corners, outNormal, cornerNormals });
  }
  for (const axis of axes) {
    const j = (axis + 1) % 3, k = (axis + 2) % 3;
    const xyz = (a, b, c) => { const p = []; p[axis] = a; p[j] = b; p[k] = c; return p; };
    for (const side of signs) {
      const panel = (b, c) => sample(xyz(side, b, c), xyz(1, 0, 0));
      emit(panel(-1, -1), panel(1, -1), panel(1, 1), panel(-1, 1));
    }
    if (r > 0) for (const b of signs) for (const c of signs) {
      const rim = (a, t) => sample(xyz(a, b, c), xyz(0, n - t, t));
      for (let t = 0; t < n; t++) emit(rim(-1, t), rim(1, t), rim(1, t + 1), rim(-1, t + 1));
    }
  }
  if (r > 0) for (const x of signs) for (const y of signs) for (const z of signs) {
    const cap = (i, j) => sample([x, y, z], [i, j, n - i - j]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      emit(cap(i, j), cap(i + 1, j), cap(i, j + 1));
      if (i + j + 1 < n) emit(cap(i + 1, j), cap(i + 1, j + 1), cap(i, j + 1));
    }
  }
  return faces;
}
