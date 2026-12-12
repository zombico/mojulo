// A single accepted shop after dusk, using the same soft native decal channel as
// the kerb lamps. The rendered walk is draped and the block pad is terraced:
// neither the terrain sampler nor the shop's floor is the receiver everywhere.
const paving = new Set(['geocity:walk', 'geocity:paving', 'geocity:pad']);
const round = x => Math.round(x * 1e5) / 1e5;

// GeoCity walks and pads are convex, triangulated as a fan from corner zero.
function height(corners, x, y) {
  const [ax, ay, az] = corners[0];
  for (let i = 1; i + 1 < corners.length; i++) {
    const [bx, by, bz] = corners[i], [cx, cy, cz] = corners[i + 1];
    const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(det) < 1e-8) continue;
    const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / det;
    const v = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) return az + u * (bz - az) + v * (cz - az);
  }
  return -Infinity;
}

export function geoThresholdLight(bay, faces, { warm = true } = {}) {
  if (!bay || bay.state !== 'open' || bay.tier !== 'near') return [];
  const { at, door, N: [nx, ny], width, awning } = bay;
  const ground = faces.filter(f => paving.has(f.group) && f.normal?.[2] > 0.8 &&
    !f.corners.every(p => p[0] < at[0] - 4) && !f.corners.every(p => p[0] > at[0] + 4) &&
    !f.corners.every(p => p[1] < at[1] - 4) && !f.corners.every(p => p[1] > at[1] + 4));
  const surface = (x, y) => ground.reduce((z, f) => Math.max(z, height(f.corners, x, y)), -Infinity);
  const out = [];
  function pool(origin, halfWidth, depth, alpha, tint, rgb) {
    // No floating quads across retaining walls or out over missing pavement.
    // The renderer itself adds a 3 cm lift for these decals.
    const point = (u, v) => {
      const x = round(origin[0] + ny * u + nx * v), y = round(origin[1] - nx * u + ny * v);
      return [x, y, round(surface(x, y))];
    };
    const corners = [point(-halfWidth, 0.03), point(halfWidth, 0.03), point(halfWidth, depth), point(-halfWidth, depth)];
    const mid = point(0, (depth + 0.03) / 2)[2];
    if (!Number.isFinite(mid) || corners.some(p => !Number.isFinite(p[2]) || Math.abs(p[2] - mid) > 0.16)) return;
    if (Math.abs((corners[0][2] + corners[2][2]) / 2 - mid) > 0.025) return;
    out.push({ corners, normal: [0, 0, 1], group: 'geocity:threshold', fill: tint,
      decal: 'shadow', shadowProfile: 'pool', shadowAlpha: alpha, shadowColor: rgb });
  }
  const span = Math.min(2.35, width * 0.47);
  if (awning) pool(at, span, 1.5, 0.19, '#171523', [3, 2, 5]);
  pool(at, span, 0.43, 0.4, '#13101c', [2, 1, 3]);
  if (warm) {
    pool(door, 1.26, 1.93, 0.29, '#ffb86b', [255, 122, 38]);
    pool(door, 0.68, 0.84, 0.41, '#ffda98', [255, 171, 77]);
  }
  return out;
}
