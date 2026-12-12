// A bay is the interval between two shell supports. The kit owns the
// proportions and materials; this builder only adds a blind lining on the
// room side of the existing wall. It never punches a hole in the shell.
import { add, mul, onWall, panel, wallBox } from './geom.js';
import { archInfill, archRing, archSoffit, archUnder, roundArch } from './arches.js';

export const ROOM_BAYS = Object.freeze({
  'barrel-cistern': Object.freeze({ head: 'round', depth: 0.43, inset: 0.20, sill: 0.42, tide: 1.06 }),
  'guard-hall': Object.freeze({ head: 'lintel', depth: 0.23, inset: 0.24, sill: 0.69 }),
});

export function readRoomBays(value, at) {
  const focus = value?.focus;
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      !Object.hasOwn(ROOM_BAYS, value.profile) || Object.keys(value).some((k) => !['profile', 'focus'].includes(k)) ||
      !(focus === undefined || focus === false || (typeof focus === 'number' && focus >= 0 && focus <= 1)))
    throw new Error(`stage: ${at} is { profile: barrel-cistern | guard-hall, focus?: false | 0–1 }`);
}

const Z = [0, 0, 1];

// Keep the shell's station grid even when a door interrupts it. In
// particular, do not redistribute the piers or move their overhead ribs.
export function bayStations(len, spacing, cuts, margin, focus = 0.5) {
  const n = Math.max(1, Math.round(len / spacing)), each = len / n;
  const clear = [];
  for (let i = 0; i < n; i++) {
    const lo = each * i, hi = each * (i + 1);
    if (hi - lo < 2 || cuts.some(([a, b]) => hi > a - margin && lo < b + margin)) continue;
    clear.push({ i, lo, hi });
  }
  // Prefer a quiet beat at the ends; don't fill every opening with a feature.
  const candidates = focus === 0.5 ? clear.filter(({ i }) => i > 0 && i < n - 1) : clear;
  const score = ({ i }) => Math.abs((i + 0.5) / n - focus);
  const featured = focus === false ? -1 : candidates.slice().sort((a, b) => score(a) - score(b))[0]?.i;
  return clear.map((q) => ({ ...q, role: q.i === featured ? 'feature' : 'quiet' }));
}

export function lineRoomBays(out, F, kit, h, cuts, { profile, focus }, surf) {
  const { head, depth, inset, sill, tide } = ROOM_BAYS[profile];
  // Opposing frames run in opposite directions. A recipe's focus still
  // measures from the same world end on both walls.
  const along = F.U[0] + F.U[1];
  const localFocus = focus === false ? false : along < 0 ? 1 - (focus ?? 0.49) : focus ?? 0.49;
  const bays = bayStations(F.len, kit.bay, cuts, kit.door.frame + kit.pilaster.w / 2, localFocus);
  const face = { ...surf.wall, group: 'stage:bay-lining' };
  const trim = { ...surf.trim, group: 'stage:bay-trim' };
  const dim = (s, rgb, group = s.group) => ({ ...s, group, tint: s.tint.map((c, i) => c * rgb[i]) });
  const damp = dim(face, [0.56, 0.71, 0.64], 'stage:bay-tide');
  const recess = dim(face, [0.58, 0.64, 0.65], 'stage:bay-back');
  const wetBack = dim(damp, [0.71, 0.75, 0.76], 'stage:bay-tide');
  const at = (u, d, z) => onWall(F, u, d, z);
  const rect = (a, b, d, z, top, S) => {
    if (b - a > 1e-5 && top - z > 1e-5)
      panel(out, at(a, d, z), F.U, b - a, Z, top - z, F.N, S, S.cell);
  };
  // Every wet surface reads the same height in room coordinates, not in UV.
  const wall = (a, b, d, z, top, dry, wet) => {
    if (tide === undefined) return rect(a, b, d, z, top, dry);
    rect(a, b, d, z, Math.min(tide, top), wet);
    rect(a, b, d, Math.max(tide, z), top, dry);
  };
  const returnAt = (u, d0, d1, z, top, normal, S) => {
    panel(out, at(u, d0, z), F.N, d1 - d0, Z, top - z, normal, S, S.cell);
  };
  const shelf = (a, b, d0, d1, z, normal, S) => {
    panel(out, at(a, d0, z), F.U, b - a, F.N, d1 - d0, normal, S, S.cell);
  };
  const low = kit.plinth.h, high = h - kit.cornice.h;
  for (const { lo, hi, role } of bays) {
    const left = lo + kit.pilaster.w / 2, right = hi - kit.pilaster.w / 2;
    const a = left + inset, b = right - inset;
    if (b - a < 0.9 || high - sill < 1.55 || sill <= low) continue;
    const back = role === 'feature' ? 0.025 : depth * 0.42;
    const spring = low + (high - low) * (head === 'round' ? 0.51 : 0.73);
    const ring = head === 'round' ? 0.115 : 0.095;
    const front = depth + 0.035;
    const rise = Math.min((b - a) * 0.43, high - spring - 0.26);
    if (head === 'round' && rise < 0.24) continue;

    wall(left, right, depth, low, sill, face, damp);
    wall(left, a, depth, sill, high, face, damp);
    wall(b, right, depth, sill, high, face, damp);
    for (const [u, sign] of [[a, 1], [b, -1]]) {
      const n = mul(F.U, sign);
      if (tide !== undefined && tide > sill && tide < spring) {
        returnAt(u, back, front, sill, tide, n, wetBack);
        returnAt(u, back, front, tide, spring, n, trim);
      } else returnAt(u, back, front, sill, spring, n, trim);
      wallBox(out, F, sign > 0 ? a - ring : b, sign > 0 ? a : b + ring,
        sill, spring, front, trim, trim.cell, true);
    }
    wall(a, b, back, sill, spring, recess, wetBack);
    shelf(a, b, back, front, sill, Z, tide === undefined ? trim : wetBack);
    shelf(left, right, kit.plinth.out, depth, low, [0, 0, -1], trim);
    for (const [u, sign] of [[left, -1], [right, 1]]) {
      returnAt(u, 0, depth, low, high, mul(F.U, sign), face);
    }

    if (head === 'round') {
      const pts = roundArch(a, b, spring, rise, 18);
      archInfill(out, F, pts, high, face, depth);
      archUnder(out, F, pts, spring, recess, back);
      archSoffit(out, (u, d, z) => at(u, back + d, z), pts, front - back,
        trim, ([u, z]) => add(mul(F.U, u), mul(Z, z)), F.U);
      archRing(out, F, a, b, spring, rise, 18, ring, front, trim);
    } else {
      rect(a, b, depth, spring, high, face);
      shelf(a, b, back, front, spring, [0, 0, -1], trim);
      wallBox(out, F, a - ring, b + ring, spring, spring + 0.17, front + 0.025, trim, trim.cell);
      if (role === 'feature') {
        // Bars in the blind stores niche, never over a traversable threshold.
        const iron = { key: null, scale: 1, tint: [0.27, 0.29, 0.30], group: 'stage:bay-grille' };
        const count = Math.max(3, Math.floor((b - a) / 0.25));
        for (let j = 1; j < count; j++) {
          const u = a + (b - a) * j / count;
          wallBox(out, F, u - 0.018, u + 0.018, sill, spring, depth - 0.045, iron, 0.8);
        }
        rect(a, b, depth - 0.038, sill + 0.38, sill + 0.43, iron);
      }
    }
  }
}
