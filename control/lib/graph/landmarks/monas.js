// Monas (Monumen Nasional, Medan Merdeka, Jakarta): the white marble obelisk of Indonesia's independence,
// 132 m to the tip of its gilded flame. It stands on the cawan, a square cup flaring out above its terrace (the yoni,
// 17 m tall on a 45 m square), and carries a smaller cup at its top (the observation deck) under the bronze flame
// of independence, leafed in gold.
//
// One builder for every city (a new shape has no stored rows to keep), drawn with the refacade kit. It works in
// the square of the footprint's short side s: the cawan fills the square, the shaft rises to the deck at 2.56 s and
// the flame to 2.9 s, at LANDMARK_HEIGHTS × s. No rng.
import { makeKit } from './refacade-kit.js';
import * as dmath from '../../util/dmath.js';
import { withMath } from '../../util/math-scope.js';

const PALETTE = {
  marble: '#ece8de', marbleShade: '#cfc9bc', cup: '#e3ddcf', terrace: '#c9c2b2', paving: '#b5ae9f',
  bronze: '#5e4b30', gold: '#d6a32c', goldLight: '#efc65a',
};

/** monasBuilding on dmath: the shared helpers it reaches answer the same everywhere (util/math-scope.js). */
export function monasBuilding(b, o) { return withMath(dmath, () => monasBuildingIn(b, o)); }
function monasBuildingIn(b, { L, camHint }) {
  const pal = { ...PALETTE, ...(b.landmarkPalette || {}) };
  const faces = [];
  const K = makeKit({ faces, L, camHint });
  const s = Math.min(b.w, b.d), cx = b.x + b.w / 2, cy = b.y + b.d / 2, z0 = b.z0;

  // a square frustum about the centre: half-width h0 at za to h1 at zb (× s), its sides and its top
  const frustum = (h0, za, h1, zb, side, top = null) => {
    const P = (h, z, sx, sy) => [cx + sx * h * s, cy + sy * h * s, z0 + z * s];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const inside = [cx, cy, z0 + ((za + zb) / 2) * s];
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % 4];
      K.quad([P(h0, za, ax, ay), P(h0, za, bx, by), P(h1, zb, bx, by), P(h1, zb, ax, ay)], typeof side === 'function' ? side(i) : side, inside);
    }
    if (top) K.quad(ring.map(([sx, sy]) => P(h1, zb, sx, sy)), top, { dir: [0, 0, 1] });
  };
  const lit = (i) => (i % 2 ? pal.marbleShade : pal.marble);

  // ── the ground, the terrace and the cawan: a square cup flaring out above its stem ──────────────
  K.box(cx - s / 2, cy - s / 2, z0, cx + s / 2, cy + s / 2, z0 + s * 0.01, { side: pal.terrace, top: pal.paving });
  frustum(0.47, 0.01, 0.47, 0.05, pal.terrace, pal.paving);              // the terrace the museum lies under
  frustum(0.3, 0.05, 0.3, 0.12, lit, pal.cup);                            // the cup's stem
  frustum(0.3, 0.12, 0.46, 0.36, lit);                                    // the cup flaring out
  frustum(0.46, 0.36, 0.46, 0.38, pal.marble, pal.cup);                   // its rim, its floor open to the sky
  // ── the obelisk: a square shaft tapering to the deck ────────────────────────────────────────────
  frustum(0.1, 0.38, 0.1, 0.42, pal.marbleShade, null);                   // its plinth on the cup's floor
  frustum(0.09, 0.42, 0.068, 2.5, lit);
  // ── the deck: a small cup at the top, the flame's pedestal and the flame ───────────────────────
  frustum(0.068, 2.5, 0.125, 2.6, lit);
  frustum(0.125, 2.6, 0.125, 2.62, pal.marble, pal.cup);
  K.lathe(cx, cy, [[0.05 * s, 2.62 * s + z0], [0.042 * s, 2.67 * s + z0], [0.03 * s, 2.69 * s + z0]], 12, pal.bronze, { capTop: pal.bronze });
  // (the flame: a gold teardrop, its tongues in two shades round it)
  const flame = [[0.03, 2.69], [0.052, 2.73], [0.05, 2.78], [0.034, 2.83], [0.014, 2.875], [0, 2.9]].map(([r, z]) => [r * s, z0 + z * s]);
  K.lathe(cx, cy, flame, 12, (i, k) => ((i + k) % 2 ? pal.gold : pal.goldLight));
  return faces;
}
