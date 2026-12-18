import { surfaceResponse, display, linear } from '../polygonizer/house-light.js';
import { houseFrame } from '../scene/house-frame.js';
import { rigRegister } from './rig-track.js';

// Orthographic alpha pass. Coordinates are in metres, with +z up, +y toward camera.
// Shared depth and normals keep the two registers in exact registration.
export function rigPass(
  mesh,
  palette,
  {
    width,
    height,
    x = width / 2,
    y = height,
    scale = height / 1.8,
    yaw = 0,
    house = houseFrame(),
    register = 'cel',
    ink = 1,
    surface,
  },
) {
  const key = house.toLight;
  const cel = rigRegister(register) === 'cel',
    w = width,
    h = height;
  if (
    ![w, h].every((n) => Number.isSafeInteger(n) && n > 0) ||
    ![x, y, scale, yaw, ink, ...key].every(Number.isFinite) ||
    scale <= 0 ||
    key.length !== 3 ||
    !Math.hypot(...key) ||
    ink < 0
  )
    throw Error('Invalid rig projection');
  const n = w * h,
    z = new Float32Array(n).fill(-Infinity),
    data = new Uint8ClampedArray(n * 4);
  const c = Math.cos((yaw * Math.PI) / 180),
    s = Math.sin((yaw * Math.PI) / 180);
  const v = mesh.vertices.map(([a, b, d]) => [
    x - scale * (c * a + s * b),
    y - scale * d,
    scale * (c * b - s * a),
  ]);
  const normals = v.map(() => [0, 0, 0]);
  for (const f of mesh.faces) {
    const [a, b, d] = f.map((i) => v[i]);
    const u = b[0] - a[0],
      r = b[1] - a[1],
      k = b[2] - a[2],
      l = d[0] - a[0],
      m = d[1] - a[1],
      p = d[2] - a[2];
    const nx = r * p - k * m,
      ny = k * l - u * p,
      nz = u * m - r * l;
    for (const i of f) {
      const t = normals[i];
      t[0] += nx;
      t[1] += ny;
      t[2] += nz;
    }
  }
  const len = Math.hypot(...key);
  const light = normals.map(([a, b, d]) => {
    const t = (d < 0 ? -1 : 1) / (Math.hypot(a, b, d) || 1);
    const out = [((a * key[0] - d * key[1] - b * key[2]) * t) / len, d * t];
    if (!cel) {
      const { direct, indirect } = surfaceResponse(a || b || d ? [a * t, -d * t, -b * t] : [0, -1, 0], house);
      for (let i = 0; i < 3; i++) out.push(direct[i] + indirect[i]);
    }
    return out;
  });
  const colours = new Map();
  for (let j = 0; j < mesh.faces.length; j++) {
    const [i0, i1, i2] = mesh.faces[j],
      a = v[i0],
      b = v[i1],
      d = v[i2];
    const l = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))),
      r = Math.min(w - 1, Math.max(a[0], b[0], d[0])),
      top = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]))),
      bot = Math.min(h - 1, Math.max(a[1], b[1], d[1]));
    if (l > r || top > bot) continue;
    const bx = b[0] - a[0],
      by = b[1] - a[1],
      dx = d[0] - a[0],
      dy = d[1] - a[1],
      det = bx * dy - by * dx;
    if (Math.abs(det) < 1e-9) continue;
    const group = mesh.groups[j],
      part = mesh.provenance[i0].part;
    const hex = palette[group] ?? mesh.parts[part]?.tint ?? '#888888';
    if (!colours.has(hex)) {
      const col = parseInt(hex.slice(1), 16);
      colours.set(hex, [col >> 16, (col >> 8) & 255, col & 255]);
    }
    const [R, G, B] = colours.get(hex),
      skin = group === 'Skin',
      face = skin && part === 'face',
      hair = group === 'Hair',
      flat = /^(Ink|Pupil|Mouth|Sclera)$/.test(group) || part.startsWith('catch');
    const albedo = cel ? null : [R, G, B].map((v) => linear(v / 255));
    const A = light[i0],
      D = light[i1],
      E = light[i2];
    for (let py = top; py <= bot; py++)
      for (let px = l; px <= r; px++) {
        const u = ((px - a[0]) * dy - (py - a[1]) * dx) / det,
          t = ((py - a[1]) * bx - (px - a[0]) * by) / det,
          q = 1 - u - t;
        if (u < 0 || t < 0 || q < 0) continue;
        const k = py * w + px,
          depth = q * a[2] + u * b[2] + t * d[2];
        if (depth <= z[k]) continue;
        z[k] = depth;
        const L = q * A[0] + u * D[0] + t * E[0],
          front = q * A[1] + u * D[1] + t * E[1];

        const shade = flat ? 0 : L < (face ? -0.32 : 0.15) ? 1 : 0;
        const edge = flat ? 0 : cel ? (front < 0.31 && L > 0.38 ? 1 : 0) : Math.pow(1 - front, 3) * Math.max(0, L);
        const shine = hair ? (cel ? (L > 0.81 ? 0.42 : 0) : Math.pow(Math.max(L, 0), 5) * 0.75) : 0;
        const o = 4 * k;
        if (!cel && !flat) {
          for (let i = 0; i < 3; i++) {
            const gain = q * A[i + 2] + u * D[i + 2] + t * E[i + 2];
            data[o + i] = 255 * display(albedo[i] * gain) + edge * [95, 57, 23][i] + shine * [56, 48, 76][i];
          }
        } else {
          data[o] = R * (1 - shade * (skin ? 0.16 : 0.38)) + edge * 95 + shine * 56;
          data[o + 1] = G * (1 - shade * (skin ? 0.36 : 0.4)) + edge * 57 + shine * 48;
          data[o + 2] = B * (1 - shade * (skin ? 0.31 : 0.19)) + edge * 23 + shine * 76;
        }
        // Allow material details in stable triangle coordinates, before inking.
        if (surface) surface(data, o, j, q, u, t);
        data[o + 3] = 255;
      }
  }
  if (cel && ink > 0) {
    const radius = Math.ceil(ink);
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(z[i])) continue;
      const px = i % w,
        py = Math.floor(i / w);
      if (
        (px >= radius && z[i] - z[i - radius] > 0.043 * scale) ||
        (px + radius < w && z[i] - z[i + radius] > 0.043 * scale) ||
        (py >= radius && z[i] - z[i - w * radius] > 0.043 * scale) ||
        (py + radius < h && z[i] - z[i + w * radius] > 0.043 * scale)
      ) {
        data[4 * i] = 29;
        data[4 * i + 1] = 16;
        data[4 * i + 2] = 34;
      }
    }
  }
  return { width, height, data };
}

// Return ordinary compositor layers so a painted foreground can occlude a rig.
export function rigLayers(view, resolve, createCanvas) {
  return (view.rigs ?? []).map((track) => ({
    depth: track.depth,
    draw(ctx) {
      const { player, palette, projection, left = 0, top = 0 } = resolve(track, view);
      const pass = rigPass(player(track), palette, { ...projection, register: track.register });
      const surface = createCanvas(pass.width, pass.height),
        g = surface.getContext('2d');
      const image = g.createImageData(pass.width, pass.height);
      image.data.set(pass.data);
      g.putImageData(image, 0, 0);
      ctx.drawImage(surface, left, top, projection.width, projection.height);
    },
  }));
}
