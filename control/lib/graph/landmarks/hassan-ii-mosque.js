// The Hassan II Mosque (Casablanca, 1993): on its platform over the Atlantic, its prayer hall some 200 m long behind
// two tiers of horseshoe arches on their marble columns, under roofs of green tile (the great central one over its
// middle nave, lower ones over its sides); its minaret of 210 m at the hall's landward corner, square, each face carved
// in tall panels of green zellij over arched windows, a band of bronze under its merlons, its lantern under a little
// green dome and its three golden balls (the jamour).
//
// One builder for every city (a new shape has no stored rows to keep), drawn with the refacade kit. It works along the
// footprint's long side L and across its short side s, at LANDMARK_HEIGHTS × s (H). No rng.
import { makeKit } from './refacade-kit.js';
import * as dmath from '../../util/dmath.js';
import { withMath } from '../../util/math-scope.js';

const PALETTE = {
  stone: '#e8dcc4', stoneShade: '#d6c8ae', marble: '#e6d6c0', dark: '#3a3028', tile: '#2e7d5b', tileDark: '#256a4c',
  zellij: '#3a8a6a', zellijDark: '#2a6a52', bronze: '#8a6a3a', gold: '#d2a63c', paving: '#d8d0bf', plinth: '#bfb39c',
};

/** hassanIIMosqueBuilding on dmath: the shared helpers it reaches answer the same everywhere (util/math-scope.js). */
export function hassanIIMosqueBuilding(b, o) { return withMath(dmath, () => hassanIIMosqueBuildingIn(b, o)); }
function hassanIIMosqueBuildingIn(b, { L: light, camHint }) {
  const pal = { ...PALETTE, ...(b.landmarkPalette || {}) };
  const faces = [];
  const K = makeKit({ faces, L: light, camHint });
  const alongX = b.w >= b.d, L = Math.max(b.w, b.d), s = Math.min(b.w, b.d), z0 = b.z0, H = b.z1 - b.z0;
  const cx = b.x + b.w / 2, cy = b.y + b.d / 2;
  // the local frame: u along its long side, v across it (its front, the esplanade's side, at −v), both from its centre
  const P = (u, v, z) => (alongX ? [cx + u, cy + v, z0 + z] : [cx + v, cy + u, z0 + z]);
  const D = (du, dv, dz = 0) => (alongX ? [du, dv, dz] : [dv, du, dz]);
  const box = (u0, u1, v0, v1, za, zb, tint) => {
    const p = P(u0, v0, za), q = P(u1, v1, zb);
    K.box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), p[2], Math.max(p[0], q[0]), Math.max(p[1], q[1]), q[2], tint);
  };
  const quad = (pts, tint, inside) => K.quad(pts.map(([u, v, z]) => P(u, v, z)), tint, P(...inside));
  const tri = (A, B, T, tint, inside) => K.tri(P(...A), P(...B), P(...T), tint, P(...inside));
  // a wall frame at (u, v, z): s along the local direction `du`, its outward normal `n` (local)
  const wallAt = (u, v, z, du, n) => K.wall(P(u, v, z), D(...du), [0, 0, 1], D(...n));
  const lathe = (u, v, profile, n, tint) => { const [x, y] = P(u, v, 0); K.lathe(x, y, profile.map(([r, z]) => [r, z0 + z]), n, tint); };
  /** A hip roof over [u0, u1] × [v0, v1] from its eaves at zE to its ridge at zR, its ridge along the longer side. */
  const hip = (u0, u1, v0, v1, zE, zR, tint) => {
    const lu = u1 - u0, lv = v1 - v0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, inside = [cu, cv, zE - 1];
    const ru = lu >= lv ? (lu - lv) / 2 : 0, rv = lv > lu ? (lv - lu) / 2 : 0, r0 = [cu - ru, cv - rv, zR], r1 = [cu + ru, cv + rv, zR];
    const C4 = [[u0, v0, zE], [u1, v0, zE], [u1, v1, zE], [u0, v1, zE]];
    if (ru > 0) { quad([C4[0], C4[1], r1, r0], tint, inside); quad([C4[2], C4[3], r0, r1], tint, inside); tri(C4[1], C4[2], r1, tint, inside); tri(C4[3], C4[0], r0, tint, inside); }
    else { quad([C4[1], C4[2], r1, r0], tint, inside); quad([C4[3], C4[0], r0, r1], tint, inside); tri(C4[0], C4[1], r0, tint, inside); tri(C4[2], C4[3], r1, tint, inside); }
  };

  // ── its platform ─────────────────────────────────────────────────────────────────────────────────
  const zp = H * 0.012;
  box(-L / 2, L / 2, -s / 2, s / 2, 0, zp, { side: pal.plinth, top: pal.paving });
  // ── the prayer hall: its gallery of arches on its front, its walls, its roofs of green tile ─────────
  const mw = s * 0.24, ua = -L / 2, ub = L / 2 - mw - s * 0.04, gv = s * 0.1, va = -s / 2 + gv, vb = s / 2, hh = H * 0.12;
  box(ua, ub, va, vb, zp, hh, { side: pal.stone, top: pal.stoneShade });
  // (its front gallery: two tiers of horseshoe arches on marble columns before its wall, a slab over each tier)
  const gal = (u0, u1, z1, z2) => {
    const n = Math.max(6, Math.round((u1 - u0) / (s * 0.07))), bay = (u1 - u0) / n;
    for (let i = 0; i <= n; i++) { const u = u0 + i * bay; box(u - bay * 0.07, u + bay * 0.07, -s / 2, -s / 2 + bay * 0.14, z1, z2 - (z2 - z1) * 0.06, pal.marble); }
    box(u0, u1, -s / 2, va, z2 - (z2 - z1) * 0.06, z2, { side: pal.stoneShade, top: pal.stone });
    const w = wallAt(u0, va, 0, [1, 0], [0, -1]);
    for (let i = 0; i < n; i++) w.arch(i * bay + bay * 0.14, (i + 1) * bay - bay * 0.14, z1 + (z2 - z1) * 0.05, z1 + (z2 - z1) * 0.55, bay * 0.06, pal.dark, null, { seg: 6, rise: bay * 0.42 });
  };
  gal(ua, ub, zp, hh * 0.55);
  gal(ua, ub, hh * 0.55, hh);
  // (its side walls: tall arched windows in their bays)
  for (const [u, du, n] of [[ua, [0, 1], [-1, 0]], [ub, [0, -1], [1, 0]]]) {
    const w = wallAt(u, du[1] > 0 ? va : vb, zp, du, n), len = vb - va, k = Math.max(3, Math.round(len / (s * 0.12)));
    for (let i = 0; i < k; i++) w.arch((i + 0.3) * (len / k), (i + 0.7) * (len / k), hh * 0.25, hh * 0.65, len / k * 0.05, pal.dark, null, { seg: 6 });
  }
  // (its roofs: a band of green tile round its eaves, the great central hip over its middle nave, lower hips at its sides)
  const zE = hh, mid = (ua + ub) / 2, cw = (ub - ua) * 0.34;
  hip(ua - s * 0.01, mid - cw / 2, va - s * 0.01, vb + s * 0.01, zE, zE + (vb - va) * 0.22, pal.tileDark);
  hip(mid + cw / 2, ub + s * 0.01, va - s * 0.01, vb + s * 0.01, zE, zE + (vb - va) * 0.22, pal.tileDark);
  box(mid - cw / 2, mid + cw / 2, va + s * 0.04, vb - s * 0.04, zE, zE + hh * 0.22, { side: pal.stone, top: pal.stoneShade });
  hip(mid - cw / 2 - s * 0.01, mid + cw / 2 + s * 0.01, va + s * 0.03, vb - s * 0.03, zE + hh * 0.22, zE + hh * 0.22 + (vb - va) * 0.3, pal.tile);
  // ── the minaret at the hall's landward corner ─────────────────────────────────────────────────────
  const mu0 = L / 2 - mw, mv0 = -s / 2, mu = mu0 + mw / 2, mv = mv0 + mw / 2, zs = H * 0.84, h = zs - zp;
  box(mu0, mu0 + mw, mv0, mv0 + mw, zp, zs, { side: pal.stone, top: pal.stoneShade });
  for (const [u, v, du, n] of [[mu0, mv0, [1, 0], [0, -1]], [mu0 + mw, mv0, [0, 1], [1, 0]], [mu0 + mw, mv0 + mw, [-1, 0], [0, 1]], [mu0, mv0 + mw, [0, -1], [-1, 0]]]) {
    const w = wallAt(u, v, zp, du, n);
    // (its panels of green zellij, a lattice carved over each, its arched windows under them, its band of bronze)
    for (const [t0, t1] of [[h * 0.12, h * 0.42], [h * 0.48, h * 0.86]]) {
      w.proud(mw * 0.12, t0, mw * 0.88, t1, mw * 0.015, pal.zellij);
      for (let k = 1; k < 6; k++) { const t = t0 + ((t1 - t0) * k) / 6; w.rect(mw * 0.16, t, mw * 0.84, t + (t1 - t0) * 0.012, pal.zellijDark, mw * 0.022); }
      for (const sc of [0.33, 0.5, 0.67]) w.rect(mw * sc - mw * 0.006, t0, mw * sc + mw * 0.006, t1, pal.zellijDark, mw * 0.022);
    }
    w.arch(mw * 0.38, mw * 0.62, h * 0.02, h * 0.08, mw * 0.04, pal.dark, null, { seg: 6, rise: mw * 0.14 });
    w.arch(mw * 0.42, mw * 0.58, h * 0.43, h * 0.46, mw * 0.03, pal.dark, null, { seg: 6 });
    w.proud(0, h * 0.9, mw, h * 0.93, mw * 0.012, pal.bronze);
  }
  // (its merlons along each face's top)
  const md = mw * 0.08, mh = mw * 0.14, q = mw * 0.045;
  for (let i = 0; i < 5; i++) {
    const t = mw * (i + 0.5) / 5;
    box(mu0, mu0 + md, mv0 + t - q, mv0 + t + q, zs, zs + mh, pal.stone); box(mu0 + mw - md, mu0 + mw, mv0 + t - q, mv0 + t + q, zs, zs + mh, pal.stone);
    box(mu0 + t - q, mu0 + t + q, mv0, mv0 + md, zs, zs + mh, pal.stone); box(mu0 + t - q, mu0 + t + q, mv0 + mw - md, mv0 + mw, zs, zs + mh, pal.stone);
  }
  // (its lantern, its collar of green tile, its dome, its jamour on its rod)
  const lw = mw * 0.4, lh = H * 0.07;
  box(mu - lw / 2, mu + lw / 2, mv - lw / 2, mv + lw / 2, zs, zs + lh, { side: pal.stone, top: pal.stoneShade });
  for (const [u, v, du, n] of [[mu - lw / 2, mv - lw / 2, [1, 0], [0, -1]], [mu + lw / 2, mv - lw / 2, [0, 1], [1, 0]], [mu + lw / 2, mv + lw / 2, [-1, 0], [0, 1]], [mu - lw / 2, mv + lw / 2, [0, -1], [-1, 0]]]) {
    const w = wallAt(u, v, zs, du, n);
    w.proud(lw * 0.1, lh * 0.15, lw * 0.9, lh * 0.8, lw * 0.015, pal.zellij);
    w.arch(lw * 0.35, lw * 0.65, lh * 0.2, lh * 0.55, lw * 0.04, pal.dark, null, { seg: 6 });
  }
  box(mu - lw * 0.56, mu + lw * 0.56, mv - lw * 0.56, mv + lw * 0.56, zs + lh, zs + lh + lw * 0.1, pal.tile);
  const zd = zs + lh + lw * 0.1, dr = lw * 0.46;
  lathe(mu, mv, [[dr, zd], [dr * 0.95, zd + dr * 0.35], [dr * 0.7, zd + dr * 0.75], [dr * 0.3, zd + dr * 0.98], [0, zd + dr * 1.05]], 12, pal.tile);
  const zr = zd + dr, rod = H - zr, br = Math.max(rod * 0.08, 0.05);
  lathe(mu, mv, [[br * 0.16, zr], [br * 0.16, H - br * 0.2], [0, H]], 6, pal.gold);
  for (const [f, sc] of [[0.2, 1], [0.46, 0.8], [0.68, 0.62]]) { const r = br * sc, z = zr + rod * f; lathe(mu, mv, [[0.001, z - r], [r * 0.8, z - r * 0.6], [r, z], [r * 0.8, z + r * 0.6], [0, z + r]], 8, pal.gold); }
  return faces;
}
