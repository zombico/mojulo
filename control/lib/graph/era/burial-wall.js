/** The ashlar burial wall is one piece: three bays, tenoned into the same
 *  structural grid. Local u runs along the wall, n positive into the room. */
import { archUnder } from './arches.js';
import { carveFaces } from './carve.js';
import { onWall, P, panel, quad, r5, wallBox } from './geom.js';
import { tileFamilyOf } from './tile-specs.js';

const Z = [0, 0, 1];
const neg = (v) => v.map((x) => -x);
const tones = Object.freeze({
  stone: [145, 142, 135], mortar: [119, 116, 109],
  trim: [155, 151, 142],
});

function stone(cut, stone, mortar, extra = {}) {
  return `${tileFamilyOf({ gen: 'dressed', cut, stone, mortar, ...extra }, 'burial wall')}-a`;
}

function surfaces() {
  const ashlar = stone('ashlar', tones.stone, tones.mortar, { rows: 6, cols: 2, joint: 0.012,
    recess: 0.008, chamfer: 0.008, tool: 'none', vary: 5, spall: 0.08, grit: 0.18 });
  const shaft = stone('shaft', tones.trim, tones.trim, { vary: 4, grit: 0.18 });
  return {
    ashlar: { key: ashlar, scale: 2.4, tint: [0.85, 0.84, 0.83], group: 'stage:burial-wall' },
    trim: { key: shaft, scale: 1.7, tint: [0.88, 0.87, 0.85], group: 'stage:burial-trim' },
    back: { key: ashlar, scale: 2.4, tint: [0.69, 0.67, 0.63], group: 'stage:burial-back' },
    return: { key: ashlar, scale: 2.4, tint: [0.83, 0.81, 0.78], group: 'stage:burial-return' },
    ledger: { key: shaft, scale: 1.7, tint: [0.75, 0.73, 0.69], group: 'stage:burial-ledger' },
    iron: { key: null, scale: 1, tint: [0.29, 0.20, 0.125], group: 'stage:burial-sconce' },
  };
}

// Copy points onto a frame at a new depth, not a new room/world position.
const setBack = (F, off) => ({ ...F, o: onWall(F, 0, off, 0) });

// The reference arch is not a circular cap. Each half springs vertically,
// then meets its mirror with a finite slope at the crown.
export function burialArch(a, b, spring, rise, t) {
  const right = t > 0.5, q = (right ? 1 - t : t) * 2, k = 1 - q;
  const h = (b - a) / 2;
  const across = h * (3 * k * q * q * 0.59 + q ** 3);
  const up = rise * (3 * k * k * q * 0.56 + 3 * k * q * q * 0.80 + q ** 3);
  const du = h * (6 * k * q * 0.59 + 3 * q * q * 0.41);
  const dz = (right ? -1 : 1) * rise * (3 * k * k * 0.56 + 6 * k * q * 0.24 + 3 * q * q * 0.20);
  const L = Math.hypot(du, dz);
  return { u: right ? b - across : a + across, z: spring + up, n: [dz / L, -du / L] };
}

// Voussoirs follow the pointed silhouette all the way through the two
// mouldings. The apex is a joint, not a flat span across the crown.
export function pointedRing(out, F, { a, b, spring, rise, frame, proud }, material) {
  const p = (q, d) => onWall(F, q.u, d, q.z);
  const n = (q, sign = 1) => [F.U[0] * q.n[0] * sign, F.U[1] * q.n[0] * sign, q.n[1] * sign];
  const stones = Math.max(8, 2 * Math.round((b - a) / 0.66)), gap = 0.006 / (b - a);
  const inner = (t) => burialArch(a, b, spring, rise, t);
  const outer = (t) => burialArch(a - frame, b + frame, spring, rise + frame * 1.10, t);
  for (let j = 0; j < stones; j++) {
    const from = j / stones + (j ? gap : 0), to = (j + 1) / stones - (j < stones - 1 ? gap : 0);
    for (let k = 0; k < 2; k++) {
      const t0 = from + (to - from) * k / 2, t1 = from + (to - from) * (k + 1) / 2;
      const x = inner(t0), y = inner(t1), A = outer(t0), B = outer(t1);
      quad(out, [p(x, proud), p(y, proud), p(B, proud), p(A, proud)], F.N, material, F.U, Z);
      quad(out, [p(x, 0), p(y, 0), p(y, proud), p(x, proud)], n(inner((t0 + t1) / 2)), material, F.U, Z);
      quad(out, [p(B, 0), p(A, 0), p(A, proud), p(B, proud)], n(outer((t0 + t1) / 2), -1), material, F.U, Z);
    }
  }
}

function opening(out, holes, F, { u, width, foot, spring, rise, depth, heavy }, S) {
  const a = u - width / 2, b = u + width / 2;
  const arch = Array.from({ length: 25 }, (_, i) => burialArch(a, b, spring, rise, i / 24));
  const w = (u, n, z) => onWall(F, u, n, z);
  holes.push({ F, poly: [[a, foot], [b, foot], ...arch.slice().reverse().map((p) => [p.u, p.z])] });
  panel(out, w(a, -depth, foot), F.U, width, Z, spring - foot, F.N, S.back, 0.37);
  archUnder(out, F, arch, spring, S.back, -depth);
  panel(out, w(a, -depth, foot), F.U, width, F.N, depth, Z, S.return, 0.43);
  for (const [x, N] of [[a, F.U], [b, neg(F.U)]]) {
    panel(out, w(x, -depth, foot), F.N, depth, Z, spring - foot, N, S.return, 0.36);
  }
  for (let i = 1; i < arch.length; i++) {
    const p = arch[i - 1], q = arch[i], [nu, nz] = burialArch(a, b, spring, rise, (i - 0.5) / 24).n;
    quad(out, [w(p.u, -depth, p.z), w(q.u, -depth, q.z), w(q.u, 0, q.z), w(p.u, 0, p.z)],
      [F.U[0] * nu, F.U[1] * nu, nz], S.return, F.U, F.N);
  }
  const frame = heavy ? 0.12 : 0.093, drop = heavy ? 0.16 : 0.09;
  const band = (u0, u1, r, thickness, depth) => {
    pointedRing(out, F, { a: u0, b: u1, spring, rise: r, frame: thickness, proud: depth }, S.trim);
    for (const [p, q] of [[u0 - thickness, u0], [u1, u1 + thickness]])
      wallBox(out, F, p, q, foot, spring, depth, S.trim, 0.42);
  };
  band(a, b, rise, frame, drop);
  if (heavy) {
    // A broad outer order carries the narrower, prouder inner order; both
    // their stone courses and spring blocks meet the original centerline.
    band(a - frame, b + frame, rise + frame * 1.10, 0.082, 0.098);
    for (const x of [a - frame * 0.7, b + frame * 0.7])
      wallBox(out, F, x - 0.158, x + 0.158, spring - 0.11, spring + 0.06, 0.195, S.trim, 0.4);
  }
  wallBox(out, F, a - frame, b + frame, foot - 0.10, foot, drop + 0.01, S.trim, 0.45);
}

/** Three consecutive existing spans, plain side bays from the same geometry
 *  as the center, and a clerestory of shallow blind arches. */
export function buildBurialWall(F, lines, height, { archDepth = 0.86 } = {}) {
  if (lines.length !== 4 || height < 5.45 || archDepth < 0.7 || lines.some((u, i) => i && u - lines[i - 1] < 3)) return null;
  const a = lines[0], d = lines[3], focus = (lines[1] + lines[2]) / 2, wall = [], detail = [], holes = [], S = surfaces();
  // The outer socket can be wide without forcing a squat facade. Keep its
  // central axis, fit the concept's narrower architectural grid, and leave
  // plain shoulders rather than stretching the arches to the old bay lines.
  const fit = Math.min(1, height * 1.12 / (d - a));
  const axes = lines.map((u) => focus + (u - focus) * fit);
  const [fa, b, c, fd] = axes;
  // Ratios read in elevation from the supplied burial panel. Keep the
  // outer posts, centerlines and mounting plane registered to the host.
  const divided = r5(height * 0.60), foot = r5(height * 0.063), width = d - a;
  const lowerWidth = (c - b) * 0.80;
  panel(wall, onWall(F, a, 0, 0), F.U, width, Z, height, F.N, S.ashlar, 0.45);
  for (let i = 0; i < 3; i++) {
    const w = axes[i + 1] - axes[i], u = (axes[i] + axes[i + 1]) / 2;
    const isCenter = i === 1, lower = isCenter ? lowerWidth : w * 0.76;
    const crown = height * (isCenter ? 0.553 : 0.545), rise = Math.min(lower * 0.50, crown - foot - 0.70);
    opening(detail, holes, F, { u, width: lower, foot, spring: crown - rise, rise,
      depth: isCenter ? archDepth : 0.14, heavy: isCenter }, S);
    const up = w * 0.79, upperFoot = divided + height * 0.020, upperCrown = height * 0.934;
    const upperRise = Math.min(up * 0.53, upperCrown - upperFoot - 0.42);
    opening(detail, holes, F, { u, width: up, foot: upperFoot, spring: upperCrown - upperRise,
      rise: upperRise, depth: 0.105, heavy: false }, S);
  }
  // A cap with returns and a long shadow, then restrained base and pilasters.
  for (const [lo, hi, depth] of [[0, 0.18, 0.12], [0.18, 0.30, 0.085],
    [divided - 0.045, divided + 0.052, 0.09], [divided + 0.052, divided + 0.13, 0.16],
    [height - 0.18, height - 0.08, 0.085], [height - 0.08, height, 0.12]]) {
    wallBox(detail, F, a, d, lo, hi, depth, S.trim, 0.45, true);
  }
  for (const u of axes) for (const [start, end] of [[0.30, divided - 0.045], [divided + 0.13, height - 0.18]]) {
    wallBox(detail, F, u - 0.205, u + 0.205, start, end, 0.138, S.trim, 0.42);
    wallBox(detail, F, u - 0.135, u + 0.135, start + 0.16, end - 0.14, 0.178, S.trim, 0.42);
    wallBox(detail, F, u - 0.275, u + 0.275, start, start + 0.16, 0.185, S.trim, 0.42);
    wallBox(detail, F, u - 0.29, u + 0.29, end - 0.14, end, 0.19, S.trim, 0.42);
  }
  // The memorial, actually inside the reveal. The fire has a small iron
  // mount; neither ledge nor lamp occupies the corridor.
  const pl = setBack(F, -archDepth + 0.06);
  for (const [span, low, high, proud] of [[0.41, foot, foot + height * 0.016, archDepth - 0.12],
    [0.36, foot + height * 0.016, foot + height * 0.108, archDepth - 0.18],
    [0.43, foot + height * 0.108, foot + height * 0.128, archDepth - 0.14]]) {
    wallBox(detail, pl, focus - lowerWidth * span, focus + lowerWidth * span, low, high, proud, S.ledger, 0.42);
  }
  const socket = focus - lowerWidth * 0.32, shelf = setBack(F, -archDepth + 0.10), z = height * 0.306;
  wallBox(detail, shelf, socket - 0.13, socket + 0.13, z - 0.08, z, 0.47, S.iron, 0.3);
  wallBox(detail, shelf, socket - 0.038, socket + 0.038, z - 0.30, z - 0.08, 0.25, S.iron, 0.3);
  return {
    faces: [...carveFaces(wall, holes, { groups: [S.ashlar.group] }), ...detail],
    cut: { F, poly: [[a, 0], [d, 0], [d, height], [a, height]] },
    lightAt: P(onWall(F, socket, -archDepth + 0.49, z)),
    at: P(onWall(F, focus, 0, foot)), archDepth, width: r5(width), height: r5(height),
    elevation: { width: r5(fd - fa), course: divided, openingWidth: r5(lowerWidth), crown: r5(height * 0.553) },
    range: [a, d],
  };
}

/** Does the deep part have somewhere to go? Reject backing onto any room,
 *  not only a linked neighbor. Intervals are from the actual wall frame. */
export function externalWallSpace(F, range, plan, room) {
  const [a, b] = range, A = onWall(F, a, 0, 0), B = onWall(F, b, 0, 0);
  const tight = 1.12, C = onWall(F, a, -tight, 0), D = onWall(F, b, -tight, 0);
  const xs = [A[0], B[0], C[0], D[0]], ys = [A[1], B[1], C[1], D[1]];
  return !plan.rooms.some((r) => r.id !== room && r.box[0] < Math.max(...xs) - 0.001 && r.box[2] > Math.min(...xs) + 0.001 &&
    r.box[1] < Math.max(...ys) - 0.001 && r.box[3] > Math.min(...ys) + 0.001);
}

export function burialContains(R, p, depth = 0.32) {
  const F = R.cut.F, x = p[0] - F.o[0], y = p[1] - F.o[1], u = x * F.U[0] + y * F.U[1], n = x * F.N[0] + y * F.N[1];
  return u > R.range[0] + 0.07 && u < R.range[1] - 0.07 && n >= -0.002 && n <= depth && p[2] >= -0.001 && p[2] <= R.height + 0.002;
}
