/** Intent for one wall. The native stage, not the author, owns the available spans and doors. */
import { hash3 } from './dirt.js';
import { onWall, P, panel, quad, r5, wallBox } from './geom.js';
import { roundArch, archUnder, archRing } from './arches.js';

const SIDES = Object.freeze({ west: [1, 0], east: [-1, 0], south: [0, 1], north: [0, -1] });
const FEATURES = ['burial', 'flooded', 'sealed'];
const isObject = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export const isDirectedSide = (F, direction) => !!direction && SIDES[direction.side][0] === F.N[0] && SIDES[direction.side][1] === F.N[1];

export function readBayDirection(d, at) {
  if (!isObject(d) || !Object.hasOwn(SIDES, d.side) || !FEATURES.includes(d.feature) ||
      Object.keys(d).some((k) => !['side', 'feature', 'seed', 'waterline', 'bay', 'asset', 'depth'].includes(k)) ||
      (d.asset !== undefined && (d.asset !== 'burial-wall' || d.feature !== 'burial')) ||
      (d.depth !== undefined && (d.asset !== 'burial-wall' || !Number.isFinite(d.depth) || d.depth < 0.70 || d.depth > 1.02)) ||
      (d.seed !== undefined && !Number.isSafeInteger(d.seed)) ||
      (d.bay !== undefined && (!Number.isInteger(d.bay) || d.bay < 1)) ||
      (d.waterline !== undefined && (d.feature !== 'flooded' || !Number.isFinite(d.waterline) || d.waterline < 0.65 || d.waterline > 1.3))) {
    throw new Error(`stage: ${at} is { side: north | south | east | west, feature: burial | flooded | sealed, seed?: integer, bay?: positive integer, asset?: 'burial-wall' (burial only), depth?: 0.70–1.02 m (asset only), waterline?: 0.65–1.3 m (flooded only) }`);
  }
}

/** One feature at the nearest usable bay to the wall's axis; clear door bays
 * are never candidates. The next usable bay at a door may become a threshold. */
export function directBays(w, runs, pw, nearDoor, bay) {
  const candidates = runs.map((i) => ({ i, u0: w.ps[i].u + pw / 2, u1: w.ps[i + 1].u - pw / 2 }));
  const centre = w.F.len / 2, dist = (q) => Math.abs((q.u0 + q.u1) / 2 - centre);
  const clear = candidates.filter((q) => q.u1 - q.u0 >= 1.65);
  const feature = bay === undefined ? clear.slice().sort((a, b) => dist(a) - dist(b) || a.i - b.i)[0] : clear[bay - 1];
  if (!feature) return null;
  return new Map(candidates.map((q) => [q.i, q === feature ? 'feature' : nearDoor(q.u0, q.u1) ? 'threshold' : 'quiet']));
}

const Z = [0, 0, 1];
const rock = (tint, group) => ({ key: null, scale: 1, tint, group });

export function featureRecess(out, holes, F, span, floor, ceiling, maxDepth, direction, trim) {
  const [a, b] = span, u = (a + b) / 2;
  const seed = direction.seed ?? 0, w = Math.min((b - a) * 0.77, 2.15 + hash3(seed, 1, 641) * 0.28);
  const depth = r5(Math.min(maxDepth, 0.30 + hash3(seed, 2, 643) * 0.12)), u0 = u - w / 2, u1 = u + w / 2;
  const z0 = floor + 0.13, rise = w * 0.32, spring = Math.min(ceiling - rise - 0.16, z0 + w * 0.68);
  if (spring - z0 < 0.42) return null;
  const seg = 16, arch = roundArch(u0, u1, spring, rise, seg);
  const p = (u, off, z) => onWall(F, u, off, z);
  const stone = { ...trim, group: 'stage:directed-jamb' }, back = rock([0.33, 0.33, 0.34], 'stage:directed-back');
  const damp = rock([0.20, 0.28, 0.27], 'stage:directed-tide');
  const high = direction.feature === 'flooded' ? direction.waterline ?? 1.02 : z0;
  if (high >= spring) return null;
  let c = out.length;
  holes.push({ F, poly: [[u0, z0], [u1, z0], ...arch.slice().reverse().map((p) => [p.u, p.z])] });
  panel(out, p(u0, -depth, z0), F.U, w, Z, high - z0, F.N, damp, 0.46);
  panel(out, p(u0, -depth, high), F.U, w, Z, spring - high, F.N, back, 0.46);
  archUnder(out, F, arch, spring, back, -depth);
  panel(out, p(u0, -depth, z0), F.U, w, F.N, depth, Z, high > z0 ? damp : stone, 0.46);
  for (const [x, sign] of [[u0, 1], [u1, -1]]) {
    const n = F.U.map((d) => d * sign);
    panel(out, p(x, -depth, z0), F.N, depth, Z, high - z0, n, damp, 0.46);
    panel(out, p(x, -depth, high), F.N, depth, Z, spring - high, n, stone, 0.46);
  }
  for (let i = 0; i < seg; i++) {
    const a = arch[i], b = arch[i + 1], [nu, nz] = a.n;
    quad(out, [p(a.u, -depth, a.z), p(b.u, -depth, b.z), p(b.u, 0, b.z), p(a.u, 0, a.z)],
      [F.U[0] * nu, F.U[1] * nu, nz], stone, F.U, F.N);
  }
  for (; c < out.length; c++) out[c].doubleSided = true;
  archRing(out, F, u0, u1, spring, rise, seg, 0.085, 0.08, stone);
  wallBox(out, F, u0 - 0.08, u0, z0, spring, 0.08, stone, 0.5);
  wallBox(out, F, u1, u1 + 0.08, z0, spring, 0.08, stone, 0.5);
  wallBox(out, F, u0 - 0.1, u1 + 0.1, z0 - 0.10, z0, 0.09, stone, 0.5);

  if (direction.feature === 'sealed') {
    const iron = rock([0.41, 0.30, 0.18], 'stage:directed-grille'), backF = { ...F, o: p(0, -depth * 0.72, 0) };
    for (let j = 1; j <= 7; j++) {
      const x = u0 + w * j / 8, i = j * 2;
      wallBox(out, backF, x - 0.018, x + 0.018, z0, arch[i].z - 0.025, 0.047, iron, 4);
    }
    for (const h of [z0 + 0.18, spring - 0.09]) wallBox(out, backF, u0 + 0.015, u1 - 0.015, h - 0.025, h + 0.025, 0.062, iron, 4);
  }
  if (direction.feature === 'burial') {
    const baseF = { ...F, o: p(0, -depth + 0.035, 0) };
    wallBox(out, baseF, u - w * 0.33, u + w * 0.33, z0, z0 + 0.22, depth - 0.09, stone, 0.5);
    wallBox(out, baseF, u - w * 0.37, u + w * 0.37, z0 + 0.22, z0 + 0.27, depth - 0.075, stone, 0.5);
  }
  return { at: P(p(u, 0, z0)), depth, width: r5(w), height: r5(spring + rise - z0),
    ...(direction.feature === 'burial' ? { candle: P(p(u + w * 0.25, -0.10, z0 + 0.27)) } : {}),
    ...(high > z0 ? { waterline: high } : {}) };
}

/** Tint below one world-space waterline, subdividing the real wall face while
 * retaining its UVs. No decal, raised water edge, or change to walk geometry. */
export function tideStain(faces, walls) {
  if (!walls.length) return faces;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const rel = (p, F) => [p[0] - F.o[0], p[1] - F.o[1]];
  return faces.flatMap((f) => {
    if (!f.tint || !f.normal || !['stage:wall', 'stage:accent'].includes(f.group)) return [f];
    const hit = walls.find(({ F }) => dot(F.N, f.normal) > 0.999 && f.corners.every((p) => {
      const d = rel(p, F), u = dot(d, F.U);
      return Math.abs(dot(d, F.N)) < 0.001 && u >= -0.001 && u <= F.len + 0.001;
    }));
    if (!hit || f.corners.every((p) => p[2] >= hit.height - 1e-5)) return [f];
    const tint = f.tint.map((v, i) => r5(v * [0.71, 0.84, 0.81][i]));
    if (f.corners.every((p) => p[2] <= hit.height + 1e-5)) return [{ ...f, tint, tide: hit.height }];
    const clip = (lower) => {
      const out = [], side = (v) => (v[2] - hit.height) * (lower ? -1 : 1);
      for (let i = 0; i < f.corners.length; i++) {
        const j = (i + 1) % f.corners.length, a = f.corners[i], b = f.corners[j], da = side(a), db = side(b);
        if (da >= 0) out.push({ p: a, uv: f.uv?.[i] });
        if (da * db < 0) {
          const t = da / (da - db), lerp = (x, y) => x.map((v, k) => r5(v + (y[k] - v) * t));
          out.push({ p: lerp(a, b), uv: f.uv ? lerp(f.uv[i], f.uv[j]) : undefined });
        }
      }
      const chunks = out.length <= 4 ? [out] : [[out[0], out[1], out[2]], [out[0], ...out.slice(2)]];
      return chunks.filter((a) => a.length >= 3).map((a) => ({ ...f, corners: a.map((v) => v.p),
        ...(f.uv ? { uv: a.map((v) => v.uv) } : {}), ...(lower ? { tint, tide: hit.height } : {}) }));
    };
    return [...clip(true), ...clip(false)];
  });
}
