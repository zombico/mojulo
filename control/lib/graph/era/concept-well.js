/** A clipped octagonal well house, fitted INSIDE an aligned stage room. The floor remains intact:
 * the basin is raised. This vault replaces the lid; plot.oculus supplies the luminous sky disk.
 * The four diagonal bays take their depth from the unused corners, leaving ±Y links untouched. */
import { P, add, sub, mul, dot, onWall, panel, quad, lathe } from './geom.js';
import { roundArch, archInfill, archUnder, archSoffit, archRing } from './arches.js';

const Z = [0, 0, 1], down = [0, 0, -1], cut = 2 - Math.SQRT2;
const between = (a, b, t) => add(a, mul(sub(b, a), t));
const unit = (v) => mul(v, 1 / Math.hypot(...v));
const tone = (s, f) => ({ ...s, tint: s.tint.map((k) => k * f) });

// Local wall coordinates: u runs counterclockwise and a positive offset enters the room.
function niche(out, F, top, wall, trim) {
  const w = Math.min(0.8, F.len * 0.205), m = F.len / 2, a = m - w, b = m + w;
  const sill = 0.7, spring = top - w - 0.69, depth = 0.4, back = tone(wall, 0.69);
  const pt = (u, d, z) => onWall(F, u, -d, z);
  const front = (u, v, lo, hi, s = wall, d = 0) =>
    panel(out, pt(u, d, lo), F.U, v - u, Z, hi - lo, F.N, s, s.cell || 0.65);
  front(0, a, 0, top);
  front(b, F.len, 0, top);
  front(a, b, 0, sill);
  front(a, b, sill, spring, back, depth);
  const arc = roundArch(a, b, spring, w, 12);
  archInfill(out, F, arc, top, wall);
  archUnder(out, F, arc, spring, back, -depth);
  archSoffit(out, pt, arc, depth, trim, ([u, z]) => P(add(mul(F.U, u), mul(Z, z))), F.U);
  archRing(out, F, a, b, spring, w, 12, 0.19, 0.105, trim);
  for (const [u, sign] of [[a, 1], [b, -1]]) {
    panel(out, pt(u, depth, sill), F.N, depth, Z, spring - sill, mul(F.U, sign), trim, 0.54);
    const c = onWall(F, u - sign * 0.09, 0.072, 0);
    lathe(out, c, [[0.148, sill], [0.148, sill + 0.115], [0.099, sill + 0.17],
      [0.092, spring - 0.23], [0.12, spring - 0.21], [0.11, spring - 0.17],
      [0.162, spring - 0.094], [0.162, spring - 0.04], [0.18, spring - 0.04], [0.18, spring]],
    10, trim, 'stage:well-jamb');
  }
  const l = a - 0.28, r = b + 0.28, lip = 0.246;
  panel(out, pt(a, depth, sill), F.U, b - a, F.N, depth, Z, trim, 0.56);
  panel(out, pt(l, 0, sill), F.U, r - l, F.N, lip, Z, trim, 0.56);
  front(l, r, sill - 0.14, sill, trim, -lip);
  panel(out, pt(l, 0, sill - 0.14), F.U, r - l, F.N, lip, down, trim, 0.56);
  for (const u of [l, r]) panel(out, pt(u, 0, sill - 0.14), F.N, lip, Z, 0.14, mul(F.U, u === l ? -1 : 1), trim, 1);
}

export function buildConceptWell(r, surf) {
  const faces = [], colliders = [], cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  const hx = (r.x1 - r.x0) / 2, hy = (r.y1 - r.y0) / 2, half = Math.min(hx, hy);
  const wall = surf('wall'), trim = surf('trim'), ceiling = surf('ceiling');
  // A common clip length, even if a bay is a little longer than wide: all eight
  // corresponding edges stay parallel, so each sloping panel is a plane.
  const oct = (x, y, z, c = Math.min(x, y) * cut) => [
    [-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c],
    [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c],
  ].map(([dx, dy]) => [cx + dx, cy + dy, z]);
  const rim = (a, z) => oct(a, a, z);
  const perimeter = (d, z) => oct(hx - d, hy - d, z);
  const eaves = Math.max(3.52, 0.705 * r.h), throat = r.h - 0.38;
  const foot = perimeter(0, 0);
  for (let i = 1; i < 8; i += 2) {
    const o = foot[i], delta = sub(foot[(i + 1) % 8], o), U = unit(delta);
    niche(faces, { o, U, N: [-U[1], U[0], 0], len: Math.hypot(...delta) }, eaves, wall, trim);
  }

  // Join two courses in eight strips. Reuse a common planar UV basis per facet,
  // including across subdivisions for vertex lighting. Sign -1 faces into the shaft.
  function course(A, B, s, sign = 1, rows = 1, cols = 1) {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, U = unit(sub(A[j], A[i]));
      const delta = sub(B[i], A[i]), V = unit(sub(delta, mul(U, dot(delta, U))));
      const n = mul([U[1] * V[2], -U[0] * V[2], U[0] * V[1] - U[1] * V[0]], sign);
      const draw = (lo, hi, s0) => {
        const at = (u, t) => between(between(A[i], A[j], u), between(B[i], B[j], u), t / rows);
        for (let y = 0; y < rows; y++) {
          const pts = [at(lo, y), at(hi, y), at(hi, y + 1), at(lo, y + 1)];
          quad(faces, sign < 0 ? pts.reverse() : pts, n, s0, U, V);
        }
      };
      if (s.group === 'stage:well-coping') {
        // Three wedge blocks to each side, the mortar raked across the chamfers
        // as well as the flat. No coincident decal on the wearing surface.
        for (let k = 0; k < 3; k++) {
          const u = k / 3, v = (k + 1) / 3;
          draw(u, u + 0.009, tone(s, 0.46));
          draw(u + 0.009, v, tone(s, [0.91, 1, 0.96, 1.04, 0.93][(3 * i + k) % 5]));
        }
      } else for (let x = 0; x < cols; x++) draw(x / cols, (x + 1) / cols, s);
    }
  }
  const sweep = (ring, profile, s, sign) => {
    for (let i = 1; i < profile.length; i++) course(ring(...profile[i - 1]), ring(...profile[i]), s, sign);
  };
  sweep(perimeter, [[0, eaves - 0.27], [0.1, eaves - 0.23], [0.1, eaves - 0.16],
    [0.21, eaves - 0.11], [0.21, eaves], [0, eaves]], trim, -1);

  const base = perimeter(0, eaves), high = rim(1.05, throat);
  course(base, high, { ...ceiling, group: 'stage:well-vault' }, -1, 6, 4);
  // Ribs along the hips, standing below the stone soffit.
  for (let i = 0; i < 8; i++) {
    const dir = unit(sub(high[i], base[i])), across = unit([-dir[1], dir[0], 0]);
    const width = 0.18, depth = 0.145, start = between(base[i], high[i], 0.039);
    const len = Math.hypot(...sub(high[i], start)), p = add(add(start, mul(across, -width / 2)), mul(down, depth));
    panel(faces, p, across, width, dir, len, P([dir[0] * dir[2] / Math.hypot(dir[0], dir[1]),
      dir[1] * dir[2] / Math.hypot(dir[0], dir[1]), -Math.hypot(dir[0], dir[1])]), trim, 0.72);
    for (const side of [-1, 1]) panel(faces, add(p, mul(across, side < 0 ? 0 : width)),
      Z, depth, dir, len, P(mul(across, side)), trim, 0.72);
  }
  sweep(rim, [[1.1, throat + 0.04], [1.1, throat - 0.13], [1.04, throat - 0.19],
    [0.85, throat - 0.19], [0.82, throat - 0.15], [0.82, r.h - 0.055]], trim, -1);
  // The 20-sided bevel meets plot.oculus at its exact 74 cm radius. Its outside edge
  // overlaps the octagonal reveals, so there are no light leaks at the eight vertices.
  lathe(faces, [cx, cy], [[0.74, r.h - 0.04], [0.92, r.h - 0.185]], 20, trim, 'stage:well-throat');
  const seats = [{ at: P([cx + 1.82, r.y1 - 0.28, 2.21]), n: [0, -1, 0],
    color: '#ffb668', intensity: 1.6, radius: 6.2, fixture: 'torch' }];

  const radius = Math.min(1.78, half * 0.325), inner = radius - 0.37;
  sweep(rim, [[radius, 0], [radius, 0.09], [radius - 0.06, 0.13], [radius - 0.06, 0.62]], wall, 1);
  sweep(rim, [[radius - 0.06, 0.62], [radius, 0.64], [radius, 0.79], [radius - 0.035, 0.825],
    [inner + 0.035, 0.825], [inner, 0.79], [inner, 0.64]], { ...trim, group: 'stage:well-coping' }, 1);
  course(rim(inner, 0.64), rim(inner, 0.475), tone(wall, 0.48));
  // Static still water: darker beside the liner, with small broken glints under the lantern.
  faces.push({ corners: rim(inner, 0.475).map(P), normal: Z, outNormal: Z, fill: '#1c3033', group: 'stage:well-water' });
  for (let i = 0; i < 23; i++) {
    const x = cx + 0.093 * Math.sin(i * 7.8), y = cy + (i - 10) * 0.068;
    const w = 0.035 + 0.12 * Math.sin(i * 1.9) ** 2;
    faces.push({ corners: [[-w, 0], [w, -0.008], [w * 0.56, 0.006], [-w * 0.7, 0.01]].map(([u, v]) => P([x + u, y + v, 0.477])),
      normal: Z, outNormal: Z, fill: i % 4 ? '#385257' : '#948464', group: 'stage:well-water' });
  }

  // Inscribed AABB steps; never close off the playable ring or either doorway.
  const block = (x0, y0, x1, y1, h, of) => colliders.push({ min: P([Math.min(x0, x1), Math.min(y0, y1), 0]),
    max: P([Math.max(x0, x1), Math.max(y0, y1), h]), of });
  const step = radius * cut / 5;
  block(cx - radius, cy - radius * (1 - cut), cx + radius, cy + radius * (1 - cut), 0.825, 'well:basin');
  for (let i = 1; i <= 5; i++) {
    const w = radius - i * step, d = radius * (1 - cut) + i * step;
    block(cx - w, cy - d, cx + w, cy + d, 0.825, 'well:basin');
  }
  const slice = half * cut / 14;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = cx + sx * hx, y = cy + sy * hy;
    for (let i = 1; i < 14; i++) block(x - sx * i * slice, y, x - sx * (i - 1) * slice, y - sy * (14 - i) * slice, eaves, 'well:corner');
  }
  return { faces, seats, colliders };
}
