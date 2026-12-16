// Upper-storey window cuts in a rectangular wall, with a solid lining and
// a glass face behind the masonry rather than a mark laid over it.
import { geometry as G } from './out-structures.js';

const { face, wallQuad, r3 } = G;
export const wallKey = (side, storey) => `${side}:${storey}`;

export function windowReveal(out, W, [a, b, z0, z1], depth, material) {
  const shell = [[a, z0], [b, z0], [b, z1], [a, z1]], p = (u, z) => W.at(u, z);
  const t = p(1, 0).map((x, i) => x - p(0, 0)[i]);
  const towardOpening = [[0, 0, 1], t.map((v) => -v), [0, 0, -1], t];
  for (let i = 0; i < shell.length; i++) {
    const [a, b] = [shell[i], shell[(i + 1) % shell.length]];
    face(out, [p(...a), p(...b), W.at(...b, -depth), W.at(...a, -depth)], towardOpening[i], 'reveal', r3(material.value * (i === 0 ? 0.98 : 0.89)), { group: material.group });
  }
}

export function cutWindowWall(W, { z0, z1, material }, openings) {
  const out = [], add = (a, b, za, zb) => {
    if (b - a > 0.001 && zb - za > 0.001) wallQuad(out, W, a, b, za, zb, 0, 'wall', material.value, { group: material.group, mass: 'main' });
  };
  let at = 0;
  // The openings sit inside distinct bays, sorted from one jamb to the next.
  for (const [a, b, za, zb] of openings.slice().sort((p, q) => p[0] - q[0])) {
    add(at, a, z0, z1); add(a, b, z0, za); add(a, b, zb, z1); at = b;
  }
  add(at, W.len, z0, z1);
  return out;
}

// Two raked profiles with a bevel at the exposed corner. The front and
// return strips share the same section and actually meet, with no overlap.
export function streetBelt(out, width, depth, z, proud, turns, material) {
  const h = 0.18, len = Math.min(4.8, depth - 0.2), left = turns.includes('left'), right = turns.includes('right');
  const line = (p) => [
    ...(left ? [[-p, len], [-p, 0]] : [[0.09, -p]]),
    ...(left ? [[0, -p]] : []),
    ...(right ? [[width, -p], [width + p, 0], [width + p, len]] : [[width - 0.09, -p]]),
  ];
  const rims = [[0, z], [proud * 0.48, z], [proud, z + 0.07], [proud, z + h], [0, z + h]];
  const section = rims.map(([p, zz]) => line(p).map(([x, y]) => [x, y, zz]));
  const toward = (a, b, dz = 0) => [b[1] - a[1], -(b[0] - a[0]), dz];
  const emit = (corners, normal) => {
    const C = corners.filter((p, i) => p.some((v, k) => v !== corners[(i + corners.length - 1) % corners.length][k]));
    if (C.length >= 3) face(out, C, normal, 'street-belt', material.value, { group: material.group, mass: 'main' });
  };
  for (let j = 0; j < section.length - 1; j++) {
    const A = section[j], B = section[j + 1];
    for (let i = 0; i < A.length - 1; i++) emit([A[i], A[i + 1], B[i + 1], B[i]], toward(B[i], B[i + 1], j <= 1 ? -1 : j === 3 ? 1 : 0));
  }
  const last = section[0].length - 1;
  for (const [i, n] of [[0, left ? [0, 1, 0] : [-1, 0, 0]], [last, right ? [0, 1, 0] : [1, 0, 0]]]) {
    emit(section.map((row) => row[i]), n);
  }
}

// The mortar marks are actual small faces in an evocation. Trim them to the
// same cut so no line can draw across the recessed glass.
export function cutBond(W, marks, cuts) {
  const origin = W.at(0, 0), along = W.at(1, 0).map((v, i) => v - origin[i]);
  const out = [];
  for (const f of marks) {
    const u = f.corners.map((p) => (p[0] - origin[0]) * along[0] + (p[1] - origin[1]) * along[1]);
    const z = f.corners.map((p) => p[2]);
    let pieces = [[Math.min(...u), Math.max(...u), Math.min(...z), Math.max(...z)]];
    for (const [a, b, za, zb] of cuts) pieces = pieces.flatMap(([lo, hi, z0, z1]) => {
      if (a >= hi || b <= lo || za >= z1 || zb <= z0) return [[lo, hi, z0, z1]];
      const x0 = Math.max(lo, a), x1 = Math.min(hi, b);
      return [[lo, x0, z0, z1], [x1, hi, z0, z1], [x0, x1, z0, za], [x0, x1, zb, z1]];
    });
    for (const [a, b, z0, z1] of pieces) if (b - a > 0.001 && z1 - z0 > 0.001) {
      wallQuad(out, W, a, b, z0, z1, 0.006, 'bond', f.value, { group: f.group, tile: true });
    }
  }
  return out;
}
