// The Gateway of India (Apollo Bunder, Mumbai): the yellow-basalt arch of 1924 on the harbour's edge, 26 m to its turrets'
// finials. Its central block carries one great pointed arch through its depth under a jali band and a crenellated
// parapet, a turret at each of its four corners under a little dome; its wings to either side are lower, each with an
// arch of its own and turrets at its outer corners; the low central dome over the hall shows over its parapet.
//
// One builder for every city (a new shape has no stored rows to keep), drawn with the refacade kit. It works along the
// footprint's long side L and across its short side s, at LANDMARK_HEIGHTS × s (H). No rng.
import { makeKit } from './refacade-kit.js';
import * as dmath from '../../util/dmath.js';
import { withMath } from '../../util/math-scope.js';

const PALETTE = {
  basalt: '#cdb489', basaltShade: '#b69d74', trim: '#ddc9a0', jali: '#e3d3ae', dark: '#43392c', dome: '#c3aa80',
  paving: '#a9a294', plinth: '#9f8f72',
};

/** gatewayOfIndiaBuilding on dmath: the shared helpers it reaches answer the same everywhere (util/math-scope.js). */
export function gatewayOfIndiaBuilding(b, o) { return withMath(dmath, () => gatewayOfIndiaBuildingIn(b, o)); }
function gatewayOfIndiaBuildingIn(b, { L: light, camHint }) {
  const pal = { ...PALETTE, ...(b.landmarkPalette || {}) };
  const faces = [];
  const K = makeKit({ faces, L: light, camHint });
  const alongX = b.w >= b.d, L = Math.max(b.w, b.d), s = Math.min(b.w, b.d), z0 = b.z0, H = b.z1 - b.z0;
  const cx = b.x + b.w / 2, cy = b.y + b.d / 2;
  // the local frame: u along its long side, v across it, both from its centre
  const P = (u, v, z) => (alongX ? [cx + u, cy + v, z0 + z] : [cx + v, cy + u, z0 + z]);
  const D = (du, dv, dz = 0) => (alongX ? [du, dv, dz] : [dv, du, dz]);
  const box = (u0, u1, v0, v1, za, zb, tint) => {
    const p = P(u0, v0, za), q = P(u1, v1, zb);
    K.box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), p[2], Math.max(p[0], q[0]), Math.max(p[1], q[1]), q[2], tint);
  };
  const quad = (pts, tint, dir) => K.quad(pts.map(([u, v, z]) => P(u, v, z)), tint, { dir: D(...dir) });

  // ── its plinth on the bunder ─────────────────────────────────────────────────────────────────────
  const zp = H * 0.03;
  box(-L / 2, L / 2, -s / 2, s / 2, 0, zp, { side: pal.plinth, top: pal.paving });
  // ── the central block: two piers, the arch between them through its depth ───────────────────────
  const W1 = L * 0.46, hw = W1 / 2, Hb = H * 0.74, wo = W1 * 0.44, zs = H * 0.36, d = s / 2;
  box(-hw, -wo / 2, -d, d, zp, Hb, { side: pal.basalt, top: pal.basaltShade });
  box(wo / 2, hw, -d, d, zp, Hb, { side: pal.basalt, top: pal.basaltShade });
  // (the pointed arch: two arcs meeting at its apex, the walls over it cut to their curve, its soffit through the depth)
  const R = wo * 0.78, uc = -wo / 2 + R, th1 = Math.acos(-uc / R), N = 10;
  const left = Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI + (th1 - Math.PI) * (i / N); return [uc + R * dmath.cos(t), zs + R * dmath.sin(t)]; });
  const arch = [...left.map(([u, z]) => [u, Math.max(zs, z)]), ...left.slice(0, N).reverse().map(([u, z]) => [-u, Math.max(zs, z)])];
  // (the arch's straight jambs below its springing)
  arch.unshift([-wo / 2, zp]); arch.push([wo / 2, zp]);
  for (let i = 0; i < arch.length - 1; i++) {
    const [ua, za] = arch[i], [ub, zb] = arch[i + 1];
    if (ua < -wo / 2 + 1e-9 && ub < -wo / 2 + 1e-9) continue;   // (the jambs are the piers' own faces)
    if (ua > wo / 2 - 1e-9 && ub > wo / 2 - 1e-9) continue;
    for (const v of [-d, d]) quad([[ua, v, za], [ub, v, zb], [ub, v, Hb], [ua, v, Hb]], pal.basalt, [0, Math.sign(v), 0]);
    quad([[ua, -d, za], [ub, -d, zb], [ub, d, zb], [ua, d, za]], pal.basaltShade, [0, 0, -1]);
  }
  quad([[-wo / 2, -d, Hb], [wo / 2, -d, Hb], [wo / 2, d, Hb], [-wo / 2, d, Hb]], pal.basaltShade, [0, 0, 1]);
  // (the arch's frame, a trim band proud of each face along its curve)
  for (const v of [-d, d]) {
    const e = Math.sign(v) * s * 0.012;
    for (let i = 1; i < arch.length - 2; i++) {
      const [ua, za] = arch[i], [ub, zb] = arch[i + 1], k = wo * 0.06;
      const ia = [ua * (1 + k / wo * 2), za + (za > zs + 1e-6 ? k * 0.8 : 0)], ib = [ub * (1 + k / wo * 2), zb + (zb > zs + 1e-6 ? k * 0.8 : 0)];
      quad([[ua, v + e, za], [ub, v + e, zb], [ib[0], v + e, ib[1]], [ia[0], v + e, ia[1]]], pal.trim, [0, Math.sign(v), 0]);
    }
    // the jali band over the arch, its lattice in panels; a cornice and the crenellated parapet over it
    const zj0 = Hb - H * 0.17, zj1 = Hb - H * 0.06, nP = 7;
    for (let k = 0; k < nP; k++) {
      const u0 = -hw * 0.86 + (hw * 1.72 * k) / nP + W1 * 0.008, u1 = -hw * 0.86 + (hw * 1.72 * (k + 1)) / nP - W1 * 0.008;
      quad([[u0, v + e, zj0], [u1, v + e, zj0], [u1, v + e, zj1], [u0, v + e, zj1]], k % 2 ? pal.jali : pal.trim, [0, Math.sign(v), 0]);
      const um = (u0 + u1) / 2, rw = (u1 - u0) * 0.18;
      quad([[um - rw, v + e * 1.5, zj0 + (zj1 - zj0) * 0.2], [um + rw, v + e * 1.5, zj0 + (zj1 - zj0) * 0.2], [um + rw, v + e * 1.5, zj1 - (zj1 - zj0) * 0.15], [um - rw, v + e * 1.5, zj1 - (zj1 - zj0) * 0.15]], pal.dark, [0, Math.sign(v), 0]);
    }
  }
  box(-hw - s * 0.01, hw + s * 0.01, -d - s * 0.01, d + s * 0.01, Hb - H * 0.025, Hb, { side: pal.trim, top: pal.basaltShade });
  const nM = 11, mh = H * 0.035;
  for (let k = 0; k < nM; k++) {
    const u0 = -hw + (W1 * k) / nM + W1 * 0.012, u1 = -hw + (W1 * (k + 1)) / nM - W1 * 0.012;
    for (const v of [-d, d - s * 0.05]) box(u0, u1, v, v + s * 0.05, Hb, Hb + mh, { side: pal.basalt, top: pal.trim });
  }
  // ── the low central dome over the hall, showing over the parapet ────────────────────────────────
  const rd = Math.min(W1, s) * 0.3, [dx, dy] = P(0, 0, 0);
  K.lathe(dx, dy, [[rd, z0 + Hb], [rd, z0 + Hb + H * 0.03], [rd * 0.92, z0 + Hb + H * 0.07], [rd * 0.62, z0 + Hb + H * 0.11], [rd * 0.12, z0 + Hb + H * 0.135], [0, z0 + Hb + H * 0.14]], 16, (i, k) => (k < 1 ? pal.basaltShade : pal.dome));
  // ── its four turrets, octagonal, banded, under their little domes and finials ──────────────────
  const rt = W1 * 0.065, zT = H * 0.86;
  const turret = (u, v, zb, zt, r) => {
    const [x, y] = P(u, v, 0);
    K.lathe(x, y, [[r * 1.15, z0 + zb], [r * 1.15, z0 + zb + (zt - zb) * 0.06], [r, z0 + zb + (zt - zb) * 0.06], [r, z0 + zt]], 8, (i, k) => (k === 1 ? pal.trim : i % 2 ? pal.basalt : pal.basaltShade));
    for (const f of [0.45, 0.8]) K.lathe(x, y, [[r * 1.18, z0 + zb + (zt - zb) * f], [r * 1.18, z0 + zb + (zt - zb) * f + r * 0.35]], 8, pal.trim, { capTop: pal.trim });
    const zc = z0 + zt;
    K.lathe(x, y, [[r * 1.3, zc], [r * 1.3, zc + r * 0.25], [r * 1.0, zc + r * 0.35], [r * 1.05, zc + r * 0.9], [r * 0.7, zc + r * 1.5], [r * 0.15, zc + r * 1.9], [0, zc + r * 2.05]], 8, (i, k) => (k < 2 ? pal.trim : pal.dome), { capBottom: pal.dark });
    return zc + r * 2.05;
  };
  const tip = H - (zT + rt * 2.05);
  for (const u of [-hw + rt * 1.2, hw - rt * 1.2]) for (const v of [-d + rt * 1.2, d - rt * 1.2]) {
    const zc = turret(u, v, Hb - H * 0.02, zT, rt), [x, y] = P(u, v, 0);
    if (tip > 0) K.lathe(x, y, [[rt * 0.12, zc], [rt * 0.05, zc + tip]], 6, pal.trim);
  }
  // ── its wings: lower halls to either side, an arch each under a parapet, turrets at their outer corners ──
  const Hw = H * 0.42, dw = d * 0.74;
  for (const sg of [-1, 1]) {
    const ua = sg * hw, ub = sg * (L / 2), u0 = Math.min(ua, ub), u1 = Math.max(ua, ub), um = (u0 + u1) / 2, ow = (u1 - u0) * 0.42;
    box(u0, u1, -dw, dw, zp, Hw, { side: pal.basalt, top: pal.basaltShade });
    box(u0 - s * 0.005, u1 + s * 0.005, -dw - s * 0.01, dw + s * 0.01, Hw - H * 0.02, Hw, { side: pal.trim, top: pal.basaltShade });
    for (const v of [-dw, dw]) {
      const e = Math.sign(v) * s * 0.01, za = zp, zsw = Hw * 0.6, zap = Hw * 0.8, n = Math.sign(v);
      // (its arch, a dark recess: the jambs, then the pointed head in two arcs)
      const pts = [[um - ow / 2, za], [um - ow / 2, zsw], [um - ow * 0.3, zsw + (zap - zsw) * 0.62], [um, zap], [um + ow * 0.3, zsw + (zap - zsw) * 0.62], [um + ow / 2, zsw], [um + ow / 2, za]];
      for (let i = 0; i < 2; i++) {
        const [pu, pz] = pts[i], [qu, qz] = pts[i + 1], [ru, rz] = pts[6 - i - 1], [su, sz] = pts[6 - i];
        quad([[pu, v + e, pz], [su, v + e, sz], [ru, v + e, rz], [qu, v + e, qz]], pal.dark, [0, n, 0]);
      }
      K.tri(P(pts[2][0], v + e, pts[2][1]), P(pts[4][0], v + e, pts[4][1]), P(pts[3][0], v + e, pts[3][1]), pal.dark, { dir: D(0, n, 0) });
    }
    const nm = 5;
    for (let k = 0; k < nm; k++) {
      const m0 = u0 + ((u1 - u0) * k) / nm + (u1 - u0) * 0.02, m1 = u0 + ((u1 - u0) * (k + 1)) / nm - (u1 - u0) * 0.02;
      for (const v of [-dw, dw - s * 0.05]) box(m0, m1, v, v + s * 0.05, Hw, Hw + mh * 0.8, { side: pal.basalt, top: pal.trim });
    }
    const ut = sg * (L / 2 - rt * 0.9);
    for (const v of [-dw + rt * 0.9, dw - rt * 0.9]) turret(ut, v, Hw - H * 0.02, Hw + H * 0.12, rt * 0.75);
  }
  return faces;
}
