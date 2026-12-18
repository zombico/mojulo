// Shared with the offline GeoCube packer. Coverage-premultiplied RGB.
export function reduceLight(src, [w, h, d], dst = new Uint8Array((w * h * d) / 2)) {
  let i = 0;
  for (let z = 0; z < d; z += 2)
    for (let y = 0; y < h; y += 2)
      for (let x = 0; x < w; x += 2) {
        let r = 0,
          g = 0,
          b = 0,
          a = 0;
        for (let j = 0; j < 8; j++) {
          const k = 4 * (x + (j & 1) + w * (y + ((j >> 1) & 1) + h * (z + (j >> 2))));
          r += src[k];
          g += src[k + 1];
          b += src[k + 2];
          a += src[k + 3];
        }
        // Four occupied children form a sheet spanning a whole parent cell.
        const opacity = Math.min(255, a / 4),
          scale = a ? opacity / a : 0;
        dst[i++] = Math.round(r * scale);
        dst[i++] = Math.round(g * scale);
        dst[i++] = Math.round(b * scale);
        dst[i++] = Math.round(opacity);
      }
  return dst;
}

// Live variant. Cache diffuse reflectance instead of baked radiance so
// moving the key only changes shader uniforms. Y-up coordinates in metres.
export function liveRoomGrid(
  vertices,
  count,
  grains,
  {
    size = [128, 64, 96],
    cell = 0.065,
    origin = [-4.16, -0.36, -3.12],
    offset = [0, 0, 0],
    diffuseTints = {},
  } = {},
) {
  const [w, h, d] = size;
  if (size.some((n) => !Number.isInteger(n) || n <= 0 || n % 16) || !(cell > 0)) throw Error('Invalid room grid');
  const levels = Array.from({ length: 5 }, (_, i) => new Uint8Array((4 * w * h * d) / 8 ** i));
  const fixed = new Uint8Array(levels[0].length);
  function store(dst, x, y, z, c) {
    const a = Math.floor((x - origin[0]) / cell),
      b = Math.floor((y - origin[1]) / cell),
      e = Math.floor((z - origin[2]) / cell);
    if (a < 0 || a >= w || b < 0 || b >= h || e < 0 || e >= d) return;
    const i = 4 * (a + w * (b + h * e));
    if (dst[i + 3]) return;
    dst[i] = c[0];
    dst[i + 1] = c[1];
    dst[i + 2] = c[2];
    dst[i + 3] = 255;
  }
  for (let k = 0; k < count * 16; k += 48) {
    const p = vertices.subarray(k, k + 3),
      u = p.map((x, j) => vertices[k + 16 + j] - x),
      v = p.map((x, j) => vertices[k + 32 + j] - x);
    const steps = Math.max(
      1,
      Math.ceil(
        Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...u.map((x, j) => x - v[j]))) / (cell * 0.48),
      ),
    );
    const color =
      diffuseTints[vertices[k + 15]] ??
      [8, 9, 10].map((j) => Math.round(vertices[k + j] * 255 * (1 - vertices[k + 11])));
    for (let a = 0; a <= steps; a++)
      for (let b = 0; b <= steps - a; b++)
        store(
          fixed,
          p[0] + (u[0] * a + v[0] * b) / steps,
          p[1] + (u[1] * a + v[1] * b) / steps,
          p[2] + (u[2] * a + v[2] * b) / steps,
          color,
        );
  }
  let previous;
  function update(rows) {
    if (previous && rows.every((v, i) => previous[i] === v)) return false;
    previous = rows.slice();
    levels[0].set(fixed);
    const c = [0, 0, 0];
    for (let i = 0; i < grains.length; i += 16) {
      const j = grains[i + 3] * 12,
        x = grains[i],
        y = grains[i + 1],
        z = grains[i + 2];
      for (let t = 0; t < 3; t++) c[t] = Math.round(grains[i + 8 + t] * 255 * (1 - grains[i + 11]));
      store(
        levels[0],
        rows[j] * x + rows[j + 1] * y + rows[j + 2] * z + rows[j + 3] + offset[0],
        rows[j + 4] * x + rows[j + 5] * y + rows[j + 6] * z + rows[j + 7] + offset[1],
        rows[j + 8] * x + rows[j + 9] * y + rows[j + 10] * z + rows[j + 11] + offset[2],
        c,
      );
    }
    for (let l = 1; l < 5; l++)
      reduceLight(
        levels[l - 1],
        size.map((x) => x >> (l - 1)),
        levels[l],
      );
    return true;
  }
  return { update, levels, size, origin, cell };
}
