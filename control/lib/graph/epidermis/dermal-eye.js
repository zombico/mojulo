import { GLOBE } from '../polygonizer/head-relational-eye.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const spot = (x, y, r) => Math.exp(-(x * x + y * y) / (r * r));

// Laws 31. Project each front hemisphere along its gaze. The same axes
// sample the rig's iris fibres and address the existing globe vertices.
export function eyeTile(g, V, palette) {
  const d = g.gaze, c = g.centre, length = Math.hypot(d.x, d.y);
  const right = { x: d.y / length, y: -d.x / length };
  const up = { x: right.y * d.z, y: -right.x * d.z, z: length };
  const radius = V * GLOBE.r, iris = rgb(palette.Iris ?? '#426479');
  const white = rgb(palette.Sclera ?? '#f5eee2'), pupil = rgb(palette.Pupil ?? '#152532');
  const project = (p) => {
    const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z;
    return [(x * right.x + y * right.y) / radius, (x * up.x + y * up.y + z * up.z) / radius, x * d.x + y * d.y + z * d.z];
  };
  const sample = (x, y) => {
    const r = Math.hypot(x, y), a = r * GLOBE.r, u = a / GLOBE.iris;
    const depth = Math.max(Math.sqrt(Math.max(0, GLOBE.r ** 2 - a * a)),
      GLOBE.back - GLOBE.cornea + Math.sqrt(Math.max(0, GLOBE.cornea ** 2 - a * a)));
    const p = { x: c.x + radius * (x * right.x + y * up.x) + V * depth * d.x,
      y: c.y + radius * (x * right.y + y * up.y) + V * depth * d.y,
      z: c.z + radius * y * up.z + V * depth * d.z };
    // Cooler shadow below the upper lid, warm at the corners.
    const shadow = clamp(0.32 + 1.35 * y), corner = clamp((Math.abs(x) - 0.46) * 2);
    const kind = u < 1 ? g.paint(p) : 'sclera';
    const tone = kind === 'iris' ? g.tone(p) * (1.32 - 0.42 * y - 0.28 * shadow) : 1;
    // A soft window and small secondary glint baked in gaze space.
    const shine = clamp(1.25 * spot(x + 0.158, y - 0.143, 0.057) + 0.16 * spot(x + 0.16, y - 0.14, 0.14)
      + 0.60 * spot(x - 0.19, y + 0.145, 0.028));
    return white.map((w, i) => {
      const base = kind === 'pupil' ? pupil[i] * 0.55 : kind === 'iris' ? iris[i] * tone
        : w * (1 - 0.14 * r * r - shadow * [0.29, 0.26, 0.21][i] - corner * [0, 0.10, 0.09][i]);
      return Math.round(Math.min(255, base * (1 - shine) + 255 * shine));
    });
  };
  return { sample, project };
}

export function paintEyes(mesh, head, palette, px, W, H, size, row, left = 0) {
  const faces = new Map(), span = size - 6;
  for (const [i, g] of head.H.globes.entries()) {
    const tile = eyeTile(g, head.H.relational.V, palette), x0 = left + (i + 0.5) * size;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const colour = tile.sample((2 * x + 1 - size) / span, (size - 2 * y - 1) / span);
      px.set(colour, 4 * ((row + y) * W + left + i * size + x));
    }
    const part = 'globe' + g.side, points = new Map();
    mesh.faces.forEach((tri, fi) => {
      if (mesh.provenance[tri[0]].part !== part) return;
      const projected = tri.map((vi) => {
        if (!points.has(vi)) points.set(vi, tile.project(head.stand(mesh.vertices[vi])));
        return points.get(vi);
      });
      if (projected.every((p) => p[2] < 0)) return;
      faces.set(fi, projected.map(([x, y]) => [(x0 + x * span / 2) / W, 1 - (row + (size - y * span) / 2) / H]));
    });
  }
  return faces;
}
