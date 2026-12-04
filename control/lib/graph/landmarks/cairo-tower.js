// The Cairo Tower (Burj al-Qahira, Gezira Island): the concrete tower of 1961 over the Nile, 187 m to its mast's tip.
// Its shaft is a cylinder wrapped in a lattice of concrete (a woven reed, or a lotus stem: the lattice is its skin, the
// shadows between its diamonds its windows), on a granite base and its entrance pavilion; at its top the shaft opens
// into a lotus crown, its petals turned out round the observation deck and the revolving restaurant, a mast over them.
//
// One builder for every city (a new shape has no stored rows to keep), drawn with the refacade kit. It works in the
// square of the footprint's short side s: the base fills the square, the shaft rises to the crown at 4.45 s, the deck
// to 5.3 s and the mast to 6.2 s, at LANDMARK_HEIGHTS × s. No rng.
import { makeKit } from './refacade-kit.js';
import * as dmath from '../../util/dmath.js';
import { withMath } from '../../util/math-scope.js';

const PALETTE = {
  lattice: '#cfc4b0', gap: '#4e4c48', crown: '#ddd4c2', glass: '#2e3a44', deck: '#e6dfd0',
  granite: '#8a7a6a', paving: '#b8ad98', pavilion: '#d6cdbb', mast: '#bcbcb6', red: '#b83a2a',
};

/** cairoTowerBuilding on dmath: the shared helpers it reaches answer the same everywhere (util/math-scope.js). */
export function cairoTowerBuilding(b, o) { return withMath(dmath, () => cairoTowerBuildingIn(b, o)); }
function cairoTowerBuildingIn(b, { L, camHint }) {
  const pal = { ...PALETTE, ...(b.landmarkPalette || {}) };
  const faces = [];
  const K = makeKit({ faces, L, camHint });
  const s = Math.min(b.w, b.d), cx = b.x + b.w / 2, cy = b.y + b.d / 2, z0 = b.z0;
  const P = (pts) => pts.map(([r, z]) => [r * s, z0 + z * s]);

  // ── its ground: a granite base, its paving, its entrance pavilion round the shaft's foot ────────
  K.box(cx - s / 2, cy - s / 2, z0, cx + s / 2, cy + s / 2, z0 + s * 0.02, { side: pal.granite, top: pal.paving });
  K.lathe(cx, cy, P([[0.36, 0.02], [0.36, 0.1], [0.34, 0.115]]), 24, (i) => (i % 3 === 1 ? pal.glass : pal.pavilion), { capTop: pal.pavilion });
  // ── its shaft: the lattice round it, diamonds of concrete and the shadow between them ───────────
  const rings = 56, z1 = 0.115, z2 = 4.45, prof = [];
  for (let j = 0; j <= rings; j++) { const t = j / rings, z = z1 + (z2 - z1) * t; prof.push([0.2 - 0.025 * dmath.sin(Math.PI * t * 0.9), z]); }
  K.lathe(cx, cy, P(prof), 28, (i, k) => ((i + k) % 2 ? pal.lattice : pal.gap));
  // ── its lotus crown: its petals turned out round the deck ───────────────────────────────────────
  K.lathe(cx, cy, P([[0.2, 4.45], [0.23, 4.62], [0.29, 4.82], [0.31, 4.9]]), 20, (i) => (i % 2 ? pal.crown : pal.lattice));
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, da = Math.PI / 16, at = (r, aa, z) => [cx + dmath.cos(aa) * r * s, cy + dmath.sin(aa) * r * s, z0 + z * s];
    K.tri(at(0.215, a - da, 4.5), at(0.215, a + da, 4.5), at(0.335, a, 4.98), pal.crown, [cx, cy, z0 + 4.7 * s]);
  }
  // ── the deck and the restaurant: its glass bands under their rims, the cap, the mast ────────────
  K.lathe(cx, cy, P([[0.31, 4.9], [0.31, 4.93], [0.3, 4.93], [0.3, 5.03], [0.315, 5.04], [0.315, 5.07], [0.3, 5.07], [0.3, 5.16], [0.31, 5.17], [0.28, 5.24], [0.2, 5.3], [0.14, 5.33]]), 24,
    (i, k) => ([2, 6].includes(k) ? pal.glass : pal.deck), { capTop: pal.deck });
  K.lathe(cx, cy, P([[0.06, 5.33], [0.055, 5.5], [0.035, 5.52]]), 12, pal.deck, { capTop: pal.deck });
  K.lathe(cx, cy, P([[0.022, 5.52], [0.016, 5.9], [0.01, 6.2]]), 8, (i, k) => (k % 2 ? pal.mast : pal.red));
  return faces;
}
