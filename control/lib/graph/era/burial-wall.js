/** The ashlar burial wall is one piece: three bays, tenoned into the same
 *  structural grid. Local u runs along the wall, n positive into the room. */
import { archRing, archUnder, roundArch } from './arches.js';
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

function opening(out, holes, F, { u, width, foot, spring, rise, depth, heavy }, S) {
  const a = u - width / 2, b = u + width / 2, arch = roundArch(a, b, spring, rise, 20);
  const w = (u, n, z) => onWall(F, u, n, z);
  holes.push({ F, poly: [[a, foot], [b, foot], ...arch.slice().reverse().map((p) => [p.u, p.z])] });
  panel(out, w(a, -depth, foot), F.U, width, Z, spring - foot, F.N, S.back, 0.37);
  archUnder(out, F, arch, spring, S.back, -depth);
  panel(out, w(a, -depth, foot), F.U, width, F.N, depth, Z, S.return, 0.43);
  for (const [x, N] of [[a, F.U], [b, neg(F.U)]]) {
    panel(out, w(x, -depth, foot), F.N, depth, Z, spring - foot, N, S.return, 0.36);
  }
  for (let i = 1; i < arch.length; i++) {
    const [p, q] = arch.slice(i - 1, i + 1), [nu, nz] = p.n;
    quad(out, [w(p.u, -depth, p.z), w(q.u, -depth, q.z), w(q.u, 0, q.z), w(p.u, 0, p.z)],
      [F.U[0] * nu, F.U[1] * nu, nz], S.return, F.U, F.N);
  }
  const frame = heavy ? 0.16 : 0.105, drop = heavy ? 0.16 : 0.09;
  const band = (u0, u1, r, thickness, depth) => {
    archRing(out, F, u0, u1, spring, r, 20, thickness, depth, S.trim);
    for (const [p, q] of [[u0 - thickness, u0], [u1, u1 + thickness]])
      wallBox(out, F, p, q, foot, spring, depth, S.trim, 0.42);
  };
  band(a, b, rise, frame, drop);
  if (heavy) {
    // A broad outer order carries the narrower, prouder inner order; both
    // their stone courses and spring blocks meet the original centerline.
    band(a - frame, b + frame, rise + frame, 0.115, 0.098);
    for (const x of [a - frame * 0.7, b + frame * 0.7])
      wallBox(out, F, x - 0.158, x + 0.158, spring - 0.11, spring + 0.06, 0.195, S.trim, 0.4);
  }
  wallBox(out, F, a - frame, b + frame, foot - 0.10, foot, drop + 0.01, S.trim, 0.45);
}

/** Three consecutive existing spans, plain side bays from the same geometry
 *  as the center, and a clerestory of shallow blind arches. */
export function buildBurialWall(F, lines, height, { archDepth = 0.86 } = {}) {
  if (lines.length !== 4 || height < 5.45 || archDepth < 0.7 || lines.some((u, i) => i && u - lines[i - 1] < 3)) return null;
  const [a, b, c, d] = lines, focus = (b + c) / 2, wall = [], detail = [], holes = [], S = surfaces();
  const divided = r5(height * 0.545), foot = 0.61;
  const lowerWidth = (c - b) * 0.665, centerSpring = divided - lowerWidth * 0.33 - 0.43;
  const width = d - a;
  // Align the stock cut and the insert on exactly the same perimeter.
  panel(wall, onWall(F, a, 0, 0), F.U, width, Z, height, F.N, S.ashlar, 0.45);
  for (let i = 0; i < 3; i++) {
    const w = lines[i + 1] - lines[i], u = (lines[i] + lines[i + 1]) / 2;
    const isCenter = i === 1, lower = isCenter ? lowerWidth : w * 0.60;
    opening(detail, holes, F, { u, width: lower, foot,
      spring: isCenter ? centerSpring : divided - lower * 0.31 - 0.49,
      rise: lower * (isCenter ? 0.33 : 0.31), depth: isCenter ? archDepth : 0.14, heavy: isCenter }, S);
    const up = w * 0.57, rise = up * 0.28;
    opening(detail, holes, F, { u, width: up, foot: divided + 0.42,
      spring: height - rise - 0.48, rise, depth: 0.105, heavy: false }, S);
  }
  // A cap with returns and a long shadow, then restrained base and pilasters.
  for (const [lo, hi, depth] of [[0, 0.18, 0.12], [0.18, 0.30, 0.085],
    [divided - 0.045, divided + 0.08, 0.09], [divided + 0.08, divided + 0.19, 0.16],
    [height - 0.18, height - 0.08, 0.085], [height - 0.08, height, 0.12]]) {
    wallBox(detail, F, a, d, lo, hi, depth, S.trim, 0.45, true);
  }
  for (const u of lines.slice(1, -1)) for (const [start, end] of [[0.30, divided - 0.045], [divided + 0.19, height - 0.18]]) {
    wallBox(detail, F, u - 0.205, u + 0.205, start, end, 0.138, S.trim, 0.42);
    wallBox(detail, F, u - 0.135, u + 0.135, start + 0.16, end - 0.14, 0.178, S.trim, 0.42);
    wallBox(detail, F, u - 0.275, u + 0.275, start, start + 0.16, 0.185, S.trim, 0.42);
    wallBox(detail, F, u - 0.29, u + 0.29, end - 0.14, end, 0.19, S.trim, 0.42);
  }
  // The memorial, actually inside the reveal. The fire has a small iron
  // mount; neither ledge nor lamp occupies the corridor.
  const pl = setBack(F, -archDepth + 0.06);
  for (const [span, low, high, proud] of [[0.41, 0.61, 0.70, archDepth - 0.12],
    [0.36, 0.70, 1.11, archDepth - 0.18], [0.43, 1.11, 1.20, archDepth - 0.14]]) {
    wallBox(detail, pl, focus - lowerWidth * span, focus + lowerWidth * span, low, high, proud, S.ledger, 0.42);
  }
  const socket = focus + lowerWidth * 0.33, shelf = setBack(F, -archDepth + 0.10), z = 1.54;
  wallBox(detail, shelf, socket - 0.13, socket + 0.13, z - 0.08, z, 0.47, S.iron, 0.3);
  wallBox(detail, shelf, socket - 0.038, socket + 0.038, z - 0.30, z - 0.08, 0.25, S.iron, 0.3);
  return {
    faces: [...carveFaces(wall, holes, { groups: [S.ashlar.group] }), ...detail],
    cut: { F, poly: [[a, 0], [d, 0], [d, height], [a, height]] },
    lightAt: P(onWall(F, socket, -archDepth + 0.49, z)),
    at: P(onWall(F, focus, 0, foot)), archDepth, width: r5(width), height: r5(height),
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
