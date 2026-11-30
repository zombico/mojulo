/**
 * THE STEALTH LEVEL'S DRESS — what an infiltration level is built of where it is built, not boxed: the facilities'
 * MILITARY construction (era/style/bay-axes.js, the bay kit's tiles: era/style/bay-kits.js), a surface by its role, and
 * the facility pieces (era/compose-dress.js PIECES: a shipping container, a crate, a drum, a barrier) a cover box stands
 * as. Every face textured and lit as the stage's are (`textureLit`, its `tint` the light's to bake: era/stage.js
 * bakeStageLight, the level's).
 *
 *   surf(role, group, { tint?, variant? }) → { key, scale, tint, group }   a kit surface ('concrete', 'wall', 'paint', …;
 *                                     'rock' the granite a sea pen's cliff is, 'asphalt' a yard's apron)
 *   post(out, cx, cy, r, z0, z1, surf, sides?)   a prism stood on the floor (a bollard), its sides and its top
 *   COVER_PIECES                      the pieces a cover box may stand as
 *   pieceFaces(piece, box, { colour?, group }) → faces   the piece laid in the box: turned along its long side, as many
 *                                     as fill it (crates abreast, drums in a block), stretched the rest of the way; a
 *                                     colour tints its body (a container's paint)
 *
 * Pure (the kit's tiles registered as the stage registers them).
 */
import { bayKit } from '../era/style/bay-kits.js';
import { tileFamilyOf } from '../era/tile-specs.js';
import { PIECES } from '../era/compose-dress.js';
import { box, r5, hexRgb } from '../era/geom.js';

// THE KIT: the military register's tiles (bay-kits.js), a surface by its role; the granite a rock tile of its own
let KIT = null, ROCK = null, ASPHALT = null;
const kit = () => { if (!KIT) { KIT = bayKit('military'); ROCK = tileFamilyOf({ gen: 'rock', style: 'granite', base: [92, 95, 100], seed: 17, scale: 4 }, 'sea-pen'); ASPHALT = tileFamilyOf({ gen: 'dressed', cut: 'asphalt', stone: [58, 60, 64], mortar: [40, 42, 46], scale: 4 }, 'yard'); } return KIT; };
const VAR = ['a', 'b', 'c', 'd'];
export function surf(role, group, { tint = [1, 1, 1], variant = 0 } = {}) {
  if (role === 'rock') { kit(); return { key: `${ROCK}-${VAR[variant % 4]}`, scale: 4, tint, group }; }
  if (role === 'asphalt') { kit(); return { key: `${ASPHALT}-${VAR[variant % 2]}`, scale: 4, tint, group }; }
  const t = kit().tiles[role];
  return { key: t.family ? `${t.family}-${VAR[variant % (t.variants ?? 4)]}` : t.key, scale: t.scale, tint, group };
}
// a prism stood on the floor: its sides and its top, textured
export function post(out, cx, cy, r, z0, z1, sf, sides = 8) {
  const pts = Array.from({ length: sides }, (_, i) => { const a = (2 * Math.PI * (i + 0.5)) / sides; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  for (let i = 0; i < sides; i++) {
    const p = pts[i], q = pts[(i + 1) % sides], m = (2 * Math.PI * (i + 1)) / sides, n = [r5(Math.cos(m)), r5(Math.sin(m)), 0];
    out.push({ corners: [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]].map((v) => v.map(r5)), normal: n, outNormal: n, texture: sf.key, textureLit: true, uv: [[i, z0], [i + 1, z0], [i + 1, z1], [i, z1]].map(([u, v]) => [r5((u * 2 * r) / sf.scale), r5(v / sf.scale)]), tint: sf.tint, group: sf.group });
  }
  out.push({ corners: pts.map((p) => [r5(p[0]), r5(p[1]), r5(z1)]), normal: [0, 0, 1], outNormal: [0, 0, 1], texture: sf.key, textureLit: true, uv: pts.map((p) => [r5(p[0] / sf.scale), r5(p[1] / sf.scale)]), tint: sf.tint, group: sf.group });
}

// the pieces a cover box stands as, and the surface its colour paints (a container's body; a crate's, a drum's)
export const COVER_PIECES = Object.freeze({ container: 'services', crate: 'cabinet', drum: 'services', barrier: 'paint', 'ammo-crate': 'paint', pipes: 'services' });

// a PIPE RACK (a cover box raised off the floor, `z`: a body crawls under it): pipes along its long side filling its
// height, stood on a support every few metres at each side; its colour the pipes' paint
function pipeRack(B, { colour, group }) {
  const out = [], lx = B.x1 - B.x0, ly = B.y1 - B.y0, alongX = lx >= ly, long = alongX ? lx : ly, short = alongX ? ly : lx;
  const c = colour ? hexRgb(colour) : null, m = c ? Math.max(...c, 1e-3) : 1, tint = c ? c.map((v) => r5(Math.min(1, (v / m) * 0.95))) : [1, 1, 1];
  const pipe = surf('services', group, { tint }), steel = surf('column', group);
  const n = Math.max(1, Math.round(short / 0.42)), r = Math.min(B.h / 2, short / (2 * n)) * 0.9, zc = B.z0 + B.h / 2;
  for (let i = 0; i < n; i++) {
    const v = (short * (i + 0.5)) / n, sides = 8;
    for (let k = 0; k < sides; k++) {
      const a0 = (2 * Math.PI * k) / sides, a1 = (2 * Math.PI * (k + 1)) / sides, P0 = [Math.cos(a0) * r, Math.sin(a0) * r], P1 = [Math.cos(a1) * r, Math.sin(a1) * r];
      const at = (u, p) => (alongX ? [B.x0 + u, B.y0 + v + p[0], zc + p[1]] : [B.x0 + v + p[0], B.y0 + u, zc + p[1]]);
      const nm = [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2)], n3 = alongX ? [0, nm[0], nm[1]] : [nm[0], 0, nm[1]];
      out.push({ corners: [at(0, P0), at(long, P0), at(long, P1), at(0, P1)].map((p) => p.map(r5)), normal: n3.map(r5), outNormal: n3.map(r5), texture: pipe.key, textureLit: true, uv: [[0, k * 0.2], [long / pipe.scale, k * 0.2], [long / pipe.scale, (k + 1) * 0.2], [0, (k + 1) * 0.2]].map((q) => q.map(r5)), tint: pipe.tint, group });
    }
  }
  for (let u = 0.3; u < long; u += 3) for (const v of [0.08, short - 0.08]) {
    const a = alongX ? [B.x0 + u - 0.06, B.y0 + v - 0.06] : [B.x0 + v - 0.06, B.y0 + u - 0.06];
    box(out, [r5(a[0]), r5(a[1]), 0], [r5(a[0] + 0.12), r5(a[1] + 0.12), r5(B.z0 + B.h)], steel, 2, ['-z']);
  }
  return out;
}

/** A cover box stood as a facility piece (see the header): `box` { x0, x1, y0, y1, z0, h }. */
export function pieceFaces(piece, B, { colour = null, group }) {
  if (piece === 'pipes') return pipeRack(B, { colour, group });
  const P = PIECES[piece];
  if (!P || !COVER_PIECES[piece]) throw new Error(`cover: piece '${piece}' is not one (${Object.keys(COVER_PIECES).join(', ')})`);
  const out = [], lx = B.x1 - B.x0, ly = B.y1 - B.y0, alongX = lx >= ly, long = alongX ? lx : ly, short = alongX ? ly : lx;
  const nu = Math.max(1, Math.floor(long / P.w + 0.25)), nv = Math.max(1, Math.floor(short / P.d + 0.25)), nz = Math.max(1, Math.min(P.stack ?? 1, Math.floor(B.h / P.h + 0.25)));
  const ku = long / (nu * P.w), kv = short / (nv * P.d), kz = B.h / (nz * P.h);
  // (a colour tints its body: the colour over its brightest channel, so the paint keeps the texture's own value)
  const body = COVER_PIECES[piece], c = colour ? hexRgb(colour) : null, m = c ? Math.max(...c, 1e-3) : 1, tint = c ? c.map((v) => r5(Math.min(1, (v / m) * 0.95))) : [1, 1, 1];
  const S = (s) => surf(s, group, s === body ? { tint } : {});
  const at = (u, v, z) => (alongX ? [B.x0 + u, B.y0 + v, z] : [B.x0 + v, B.y0 + u, z]);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (let l = 0; l < nz; l++) {
    const u0 = i * P.w * ku, v0 = j * P.d * kv, z0 = B.z0 + l * P.h * kz;
    for (const p of P.parts) {
      if (p[0] === 'prism') {
        const [, cu, cv, rad, pz0, pz1, sides, s] = p, q = at(u0 + cu * ku, v0 + cv * kv, 0);
        post(out, q[0], q[1], rad * Math.min(ku, kv), z0 + pz0 * kz, z0 + pz1 * kz, S(s), sides);
      } else {
        const [pu0, pu1, pv0, pv1, pz0, pz1, s] = p, a = at(u0 + pu0 * ku, v0 + pv0 * kv, z0 + pz0 * kz), b = at(u0 + pu1 * ku, v0 + pv1 * kv, z0 + pz1 * kz);
        box(out, [0, 1, 2].map((k) => r5(Math.min(a[k], b[k]))), [0, 1, 2].map((k) => r5(Math.max(a[k], b[k]))), S(s), 2);
      }
    }
  }
  return out;
}
