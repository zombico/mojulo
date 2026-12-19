/**
 * DERMAL HERO — the realistic hero's whole skin for an export: the body's (dermal-body.js: its grids unrolled into
 * islands, painted by the head's painter) and the head's (the relational grid head the door mints, hero-relational-head.js,
 * read back into the head's own frame by the fit its recipe keeps, `recipe.headFit`, and charted on the head's sphere
 * with its marks, dermal-head.js `headChartOf`: the surface net's addresses, so its lips, lids, brows and beard land
 * where the dermis map lays them), the neck toned toward the head's lowest skin. Two pages: the body's and the head's.
 *
 *   heroDermis(mesh, recipe, { sex, dermis, page, headPage }) → { pages: { body, head? }, faceOf(fi) → { page, uv } | null }
 *   heroSkinPaint(mesh, recipe, opts)  → the PAINT a figure's pack carries (station-loft-rig.js packLayeredRig `paint`, as
 *                                        skin-paint.js's): the two pages' albedo on one atlas (the body's over the head's),
 *                                        each skin face's corners on it, the rest on its white texel; the GLB's base colour,
 *                                        and the World page's (its static faces lit by `light`, layeredFaces `paint`)
 *
 * A face is the skin's when its part is the body's or the head's and its group is `Skin` (a painted band, a garment, an
 * eye's globe or the mouth keep their colours: null). The head's points let down inside another part's skin (the
 * cranium under the visage, a rim tucked under its neighbour) are painted too but cast and take no occlusion.
 * `mesh` the compiled hero (station-loft.js `compileLayered`), `recipe` its recipe. Pure and deterministic.
 */
import { paintEyes } from './dermal-eye.js';
import { relationalHead } from '../polygonizer/head-relational.js';
import { HEAD_TUNES, oneSkinFollow } from '../polygonizer/hero-relational-head.js';
import { readDermis, skinBase, toSrgb, hairColourOf } from './dermal-map.js';
import { vertexNormals } from './dermal-chart.js';
import { headChartOf, headSphere, STAND_M } from './dermal-head.js';
import { isFullBeard } from './dermal-volume.js';
import { jawFadeOf } from './dermal-jaw.js';
import { bodyDermis, neckTone, BODY_DERMIS } from './dermal-body.js';
import { faceUVs, layoutDermis, paintDermis, AO_FLOOR } from './dermal-texture.js';
import { browStrokes } from './dermal-brow.js';
import { encodePngRgba } from '../landscape/surface-textures.js';
import { strandPage, strandCellUV, lashPage, lashCellUV, LASH_CELL0, LASH_PAGE, lockPage, lockCellUV, LOCK_CELL0, LOCK_PAGE } from './hair-strands.js';
import { clothPage, clothAlbedo, CLOTH_PAGE } from './cloth-relief.js';
import { RELIEF_SIZE, reliefRung, skinRoughness } from './dermal-relief.js';

// the strand strip's size on the atlas (no wider than the atlas)
const STRAND_ATLAS = Object.freeze({ w: 1024, h: 256 });

/**
 * The hero's DERMIS spec (the door's `skin`, layered.js): the cast's preset with the body's own over it (BODY_DERMIS),
 * `palette.Skin` its tone when `skin.tone` is not given, then `skin`. → { spec, base } (`base` the skin's flat colour,
 * dermal-map.js `skinBase`: the palette's Skin on the realistic recipe). Throws a dermis refusal (dermal-map.js).
 */
export function heroDermisSpec(hero) {
  const sex = hero.cast === 'female' ? 'female' : 'male', skin = hero.skin ?? {};
  const spec = { from: sex, ...BODY_DERMIS[sex], ...(hero.palette?.Skin && skin.tone === undefined ? { tone: hero.palette.Skin.toLowerCase() } : {}), ...skin };
  return { spec, base: skinBase(readDermis(spec)) };
}

const hex3 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toHex = (c) => `#${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('')}`;

/** the relational head's parts on the hero */
const HEAD = /^(cranium|jaw|visage|nose|eye[RL]|ear[RL]|headSkin)$/;
/** what the head wears of its own (hero-head-layers.js: its jewellery, its hair) and what is set in its one skin (the
 * globes, the mouth, and under realistic laws 12 the teeth and the tongue in it: hero-one-skin.js): never a garment over
 * the body's skin */
const HEAD_LAYER = /^(jewel|jewelJaw|hair\w*|globe[RL]|mouth|teeth(Upper|Lower)|tongue)$/;
/** the body's skin parts (dermal-body.js charts them) */
const BODY = /^(torso|neck|pelvis|upperArm[RL]|foreArm[RL]|hand[RL]|thumb[RL]|index[RL]|middle[RL]|ring[RL]|little[RL]|thigh[RL]|shank[RL]|foot[RL]|toes[RL])$/;
/** the beard's coat parts (hero-head-layers.js heroFaceHair) */
const COAT = /^hairBeardCoat(Jaw)?$/;
/** a coat point takes the skin's place within this reach (m) */
const COAT_REACH = 0.02;
function cropOnSphere(mesh, { eyeFrame: { H, stand }, layout }, partOf) {
  const sphere = headSphere(H), samples = [], faces = [];
  mesh.faces.forEach((tri, fi) => {
    if (partOf(tri[0]) !== 'hairCap') return;
    faces[fi] = tri;
    for (const v of tri) {
      if (samples[v]) continue;
      const p = stand(mesh.vertices[v]);
      samples[v] = { key: 'head', ...sphere.of([p.x * STAND_M, p.y * STAND_M, p.z * STAND_M]) };
    }
  });
  return faceUVs({ faces, samples }, layout);
}

/** each coat face's corners on the head's page: the skin's face nearest its middle (by the skin's point nearest it, then
 * that point's faces, the nearest by its middle), each corner projected onto that face's plane and read off its corners'
 * places by its barycentric weights; so a face's three corners come from one place on the page, never across its seam
 * (a corner a point at a time took two sides of the head's page at its back and stretched the page between them).
 * Null past COAT_REACH. */
function coatOnSkin(mesh, head) {
  const V = mesh.vertices, C = 0.004, grid = new Map(), faces = new Map(), key = (p) => p.map((v) => Math.floor(v / C)).join('|');
  mesh.faces.forEach((tri, fi) => { const l = head.local.get(fi); if (l === undefined || !head.skinFace[l]) return; tri.forEach((v) => { if (!faces.has(v)) { faces.set(v, []); const g = key(V[v]); (grid.get(g) || grid.set(g, []).get(g)).push(v); } faces.get(v).push(fi); }); });
  const nearest = (p) => {
    const c = p.map((x) => Math.floor(x / C)), R = Math.ceil(COAT_REACH / C);
    let best = null, bd = COAT_REACH;
    for (let r = 0; r <= R && best === null; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
      for (const q of grid.get(`${c[0] + i}|${c[1] + j}|${c[2] + k}`) || []) { const d = Math.hypot(p[0] - V[q][0], p[1] - V[q][1], p[2] - V[q][2]); if (d < bd) { bd = d; best = q; } }
    }
    return best;
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // (the skin's face nearest a point, by the skin's point nearest it and then that point's faces by their middles)
  const faceNear = (m) => {
    const v = nearest(m); if (v === null) return null;
    let sf = null, sd = Infinity;
    for (const f of faces.get(v)) { const t = mesh.faces[f], c = [0, 1, 2].map((q) => (V[t[0]][q] + V[t[1]][q] + V[t[2]][q]) / 3), d = Math.hypot(...sub(m, c)); if (d < sd) { sd = d; sf = f; } }
    return sf;
  };
  // (a point read off a skin face's place on the page by its barycentric weights, clamped into the face: a point read
  // off past it landed in the page's white gutter, a white fleck)
  const onFace = (sf, p) => {
    const [A, B, Cc] = mesh.faces[sf].map((q) => V[q]), uv = head.maps.faceUV(head.local.get(sf));
    const e0 = sub(B, A), e1 = sub(Cc, A), d00 = dot(e0, e0), d01 = dot(e0, e1), d11 = dot(e1, e1), den = d00 * d11 - d01 * d01 || 1e-18;
    const e2 = sub(p, A), d20 = dot(e2, e0), d21 = dot(e2, e1), w = [0, (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den]; w[0] = 1 - w[1] - w[2];
    const cw = w.map((x) => Math.max(0, x)), t = cw[0] + cw[1] + cw[2] || 1;
    return [0, 1].map((k) => (cw[0] * uv[0][k] + cw[1] * uv[1][k] + cw[2] * uv[2][k]) / t);
  };
  // (each coat POINT its own place, shared by the faces that use it, so the export splits no corner (game speed: the GPU
  // skins every vertex); only a face whose corners land on the page's two sides of its seam reads all three off the skin
  // face nearest its middle, a corner at a time having stretched the page between them)
  const memo = new Map(), atPoint = (q) => { if (!memo.has(q)) { const sf = faceNear(V[q]); memo.set(q, sf === null ? null : onFace(sf, V[q])); } return memo.get(q); };
  return (fi) => {
    const tri = mesh.faces[fi], per = tri.map(atPoint);
    if (per.every(Boolean)) { const us = per.map((u) => u[0]), vs = per.map((u) => u[1]); if (Math.max(...us) - Math.min(...us) < COAT_SEAM && Math.max(...vs) - Math.min(...vs) < COAT_SEAM) return per; }
    const sf = faceNear([0, 1, 2].map((q) => (V[tri[0]][q] + V[tri[1]][q] + V[tri[2]][q]) / 3));
    return sf === null ? null : tri.map((q) => onFace(sf, V[q]));
  };
}
/** a coat face whose corners' places on the head's page lie further apart than this (a share of the page) straddles its
 * seam */
const COAT_SEAM = 0.1;
/** a head point this far inside its field (m) is let down under another part's skin */
const HIDDEN = 0.0003;

// Match the two bakes along the actual shared edge. Use the nearest
// sample once per texel so extra tessellation cannot amplify the blend.
function matchThroat(mesh, head, body) {
  const H = head.maps, B = body.maps, nearest = new Map();
  const radius = Math.max(2, Math.min(14, 6 / H.mmPerTexel));
  for (const [fi, local] of head.local) {
    if (!mesh.faceIds?.[fi]?.startsWith('neck/upper.')) continue;
    const tri = mesh.faces[fi];
    if (!tri.every(v => body.chart.where[v])) continue;
    const src = B.faceUV(fi), dst = H.faceUV(local);
    tri.forEach((v,k) => {
      if (body.chart.where[v].rimTurn === undefined) return;
      const x = dst[k][0]*H.page-.5, y = (1-dst[k][1])*H.pageH-.5;
      const from = Math.floor(src[k][0]*B.page) + B.page*Math.floor((1-src[k][1])*B.pageH);
      for (let j=Math.max(0,Math.ceil(y-radius)); j<=y+radius && j<H.pageH; j++) {
        for (let i=Math.max(0,Math.ceil(x-radius)); i<=x+radius && i<H.page; i++) {
          const d = (x-i)**2+(y-j)**2, at = j*H.page+i;
          if (d < radius*radius && d < (nearest.get(at)?.d ?? Infinity)) nearest.set(at,{d,from});
        }
      }
    });
  }
  for (const [at,{d,from}] of nearest) {
    const t = Math.min(1,(1-Math.sqrt(d)/radius)*1.35), w = t*t*(3-2*t);
    for (let c=0; c<3; c++) {
      const a = H.albedo[4*at+c], b = B.albedo[4*from+c];
      H.albedo[4*at+c] = Math.round(a+(b-a)*w);
    }
  }
}

/** The realistic hero's skin: its pages and each face's page and UVs (see the head of this file). */
export function heroDermis(mesh, recipe, { sex = recipe.headFit?.sex ?? 'male', dermis = null, page = 2048, headPage = 1024, sand = false } = {}) {
  const baseDermis = dermis && Object.isFrozen(dermis) && 'seed' in dermis ? dermis : readDermis(dermis || { from: sex, ...BODY_DERMIS[sex] });
  const D = recipe.faceHairPaint?.fullBeard && isFullBeard(baseDermis) ? Object.freeze({ ...baseDermis, fullBeard: true }) : baseDermis;
  const partOf = (vi) => mesh.provenance[vi].part, groupOf = (fi) => mesh.groups[fi];
  const head = recipe.headFit ? headSkin(mesh, recipe, D, headPage) : null;
  // the body's islands only where its skin shows: a part painted another group (the suit's Top, the feet's Shoes) or a
  // point under what it wears takes no texel
  const covered = coveredSkin(mesh, recipe), shown = (vi) => recipe.parts[partOf(vi)]?.group === 'Skin' && !covered?.[vi];
  const body = bodyDermis(mesh, recipe, { dermis: D, sex, page, sand, ...(head ? { neck: neckTone(head.chart, D) } : {}), shown });
  if (head && recipe.rig?.segmentedNeck && recipe.parts.neck?.sharedRim) matchThroat(mesh, head, body);
  // (the BEARD'S COAT on the skin's page, the recipe's `faceHairPaint.beard`: each of its points takes the place of the
  // skin's point nearest it, so the coat shows the beard the skin is painted with, its streaks, its colour, where it
  // was one flat colour; a game's shell beard)
  // (and the SCALP'S SHELL, `faceHairPaint.scalp`: a crop's whole hair, a long cut's base, as the beard's coat)
  // Use the same sphere as the head so adjacent crop triangles share strand coordinates
  // even across the back seam, where nearest-face projection can collapse a triangle.
  const cropUV = head?.eyeFrame && recipe.headFit?.relations?.cropFlow && recipe.faceHairPaint?.scalp && recipe.parts.hairCap && !recipe.parts.hair
    ? cropOnSphere(mesh, head, partOf) : null;
  const coatUV = head && (recipe.faceHairPaint?.beard || recipe.faceHairPaint?.scalp) ? coatOnSkin(mesh, head) : null;
  // (the scalp's shell only where it is the hair, a crop's: under a cut's locks it stays the hair's colour, or a parting
  // showed the scalp's paint through as a bald patch)
  const shell = (part) => (recipe.faceHairPaint?.beard && COAT.test(part)) || (recipe.faceHairPaint?.scalp && part === 'hairCap' && !recipe.parts?.hair);
  const faceOf = (fi) => {
    if (cropUV && partOf(mesh.faces[fi][0]) === 'hairCap') return { page: 'head', uv: cropUV(fi) };
    if (D.fullBeard && COAT.test(partOf(mesh.faces[fi][0])) && mesh.provenance[mesh.faces[fi][0]].card) return null;
    if (coatUV && shell(partOf(mesh.faces[fi][0]))) { const uv = coatUV(fi); return uv ? { page: 'head', uv } : null; }
    if (groupOf(fi) !== 'Skin') return null;
    const tri = mesh.faces[fi], part = partOf(tri[0]);
    if (recipe.rig?.segmentedNeck && mesh.faceIds?.[fi]?.startsWith('neck/upper.') &&
        tri.every(v => body.chart.where[v])) return { page: 'body', uv: body.maps.faceUV(fi) };
    if (head && HEAD.test(part)) { const l = head.local.get(fi); return l === undefined || !head.skinFace[l] ? null : { page: 'head', uv: head.maps.faceUV(l) }; }
    // (a face off the body's islands, under a garment or an armour, keeps the base colour: no texel)
    if (BODY.test(part)) return tri.every((v) => body.chart.where[v]) ? { page: 'body', uv: body.maps.faceUV(fi) } : null;
    return null;
  };
  return { pages: { body: body.maps, ...(head ? { head: head.maps } : {}) }, faceOf, dermis: D, covered, ...(head?.eyeFrame ? { eyeFrame: head.eyeFrame } : {}) };
}

/**
 * The body's skin COVERED by what it wears (→ a flag per mesh vertex, or null when it wears nothing): a skin point is
 * covered when a ray out along its normal meets, within `reach` (m), a face of a garment or an armour (a part neither
 * the body's nor the head's, not Skin) carried by the point's own bone or one within two joints of it (the flank under
 * the arm is covered by the sleeve), so a hand at the thigh is not covered by the trousers. The covering faces in a grid of `cell`; pure geometry.
 */
export function coveredSkin(mesh, recipe, { reach = 0.08, cell = 0.03 } = {}) {
  const V = mesh.vertices, F = mesh.faces, partOf = (vi) => mesh.provenance[vi].part, boneOf = (part) => recipe.parts[part]?.bind?.bone;
  const cover = []; F.forEach((t, fi) => { const p = partOf(t[0]); if (!HEAD.test(p) && !BODY.test(p) && !HEAD_LAYER.test(p) && mesh.groups[fi] !== 'Skin') cover.push(fi); });
  if (!cover.length) return null;
  // the bones beside each bone: those sharing a joint (a head or a tail)
  const bones = recipe.rig?.bones || [], ends = new Map(bones.map((b) => [b.id, [b.head, b.tail].filter(Boolean)])), beside = new Map();
  const touch = new Map(bones.map((a) => [a.id, bones.filter((b) => b.id === a.id || ends.get(b.id).some((j) => ends.get(a.id).includes(j))).map((b) => b.id)]));
  for (const a of bones) beside.set(a.id, new Set(touch.get(a.id).flatMap((b) => touch.get(b))));
  const key = (x, y, z) => `${x},${y},${z}`, grid = new Map(), ci = (v) => Math.floor(v / cell);
  for (const fi of cover) {
    const [a, b, c] = F[fi].map((v) => V[v]), lo = [0, 1, 2].map((k) => ci(Math.min(a[k], b[k], c[k]))), hi = [0, 1, 2].map((k) => ci(Math.max(a[k], b[k], c[k])));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(fi); }
  }
  const coverBone = new Map(cover.map((fi) => [fi, boneOf(partOf(F[fi][0]))]));
  const normals = vertexNormals(V, F), out = new Uint8Array(V.length), seen = new Int32Array(F.length).fill(-1);
  // (Möller–Trumbore: the distance along the ray to the triangle, or Infinity)
  const hit = (o, d, fi) => {
    const [a, b, c] = F[fi].map((v) => V[v]), e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
    if (Math.abs(det) < 1e-12) return Infinity;
    const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) return Infinity;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) return Infinity;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; return t > 0 ? t : Infinity;
  };
  for (let vi = 0; vi < V.length; vi++) {
    const part = partOf(vi); if (!BODY.test(part)) continue;
    const near = beside.get(boneOf(part)) ?? new Set([boneOf(part)]), n = normals[vi], o = V[vi];
    let found = false;
    for (let t = 0; t <= reach && !found; t += cell / 2) {
      const l = grid.get(key(ci(o[0] + n[0] * t), ci(o[1] + n[1] * t), ci(o[2] + n[2] * t))); if (!l) continue;
      for (const fi of l) { if (seen[fi] === vi) continue; seen[fi] = vi; if (near.has(coverBone.get(fi)) && hit(o, n, fi) <= reach) { found = true; break; } }
    }
    if (found) out[vi] = 1;
  }
  return out;
}

/** the minted head read back into its own frame (`recipe.headFit`): its field with the ears (`H`) and without (`plain`),
 * `stand` a hero point in the head's frame, and `shown(v)`: a head point on its surface (an ear on the ear's), not let
 * down inside it under another part */
export function headFrame(mesh, recipe) {
  const { sex, k, ty, men, relations, eyes } = recipe.headFit, own = { ...(relations ? { relations } : {}), ...(eyes ? { eyes } : {}), ...(recipe.headFit.seat ? { seat: recipe.headFit.seat } : {}) };
  const tune = recipe.headFit.tune ?? HEAD_TUNES[sex];
  const H = relationalHead({ sex, tune, ...own });
  const plain = relationalHead({ sex, tune, ears: false, ...own });
  const stand = (p) => ({ x: p[0] / k, y: (p[1] - ty) / k, z: (p[2] - men) / k });
  const shown = (v) => (/^ear/.test(mesh.provenance[v].part) ? H : plain).field(stand(mesh.vertices[v])) * k >= -HIDDEN;
  return { H, plain, stand, k, shown };
}

/**
 * The realistic hero's HIDDEN points (→ a flag per mesh vertex, null without a head's fit): the head's layers let down
 * under another of its parts (the cranium under the face, the face under the nose and the eyes, a lid's rings into the
 * eye's opening), and the eye's globe. What the bake's occlusion leaves out of its casters (polygonizer/surface-bake.js `hidden`), as the
 * skin's own occlusion does.
 */
export function heroHidden(mesh, recipe) {
  if (!recipe.headFit) return null;
  const { shown } = headFrame(mesh, recipe), out = new Uint8Array(mesh.vertices.length);
  for (let v = 0; v < out.length; v++) if (HEAD.test(mesh.provenance[v].part) && !shown(v)) out[v] = 1;
  // (and the eye's globe: lit and wet, it darkens no lid; the socket's shadow is cast by the brow and the lids)
  mesh.faces.forEach((t, fi) => { if (GLOBE.test(mesh.groups[fi])) for (const v of t) out[v] = 1; });
  return out;
}
/** the eye's globe's groups */
export const GLOBE = /^(Sclera|Iris|Pupil)$/;

/** a mesh vertex's point id in its part's mesh (`<part>.st0.<id>` → `<id>`) */
const pointOf = (mesh, v) => { const id = mesh.pointIds[v], part = mesh.provenance[v].part; return part === 'headSkin' ? id.slice(id.lastIndexOf('.') + 1) : null; };
/** the one skin's points with both lids shut (hero-relational-head.js oneSkinFollow, a blink), the hero's frame */
function lidsShut(recipe) {
  const fit = recipe.headFit, skin = recipe.parts.headSkin?.mesh;
  if (!skin) return null;
  const blend = recipe.parts.headSkin.bind?.blend, jawShare = blend ? Object.fromEntries(Object.keys(skin.points).map((id) => [id, blend[`st0.${id}`]?.jaw ?? 0])) : null;
  return oneSkinFollow({ sex: fit.sex, ...(fit.relations ? { relations: fit.relations } : {}), ...(fit.eyes ? { eyes: fit.eyes } : {}), ...(fit.tune ? { tune: fit.tune } : {}), seat: fit.seat, fit: { k: fit.k, ty: fit.ty, men: fit.men }, actions: { blink: 1 }, points: skin.points, normals: skin.normals, faces: skin.faces, jawShare });
}
/** the grid head's chart, layout and maps, its faces indexed locally (`local`: mesh face → chart face) */
function headSkin(mesh, recipe, D, page) {
  const { H, stand, k, shown: shownAt } = headFrame(mesh, recipe);
  // the head's faces and their points, in the head's frame (metres)
  const local = new Map(), vOf = new Map(), vertices = [], faces = [], src = [];
  mesh.faces.forEach((tri, fi) => {
    if (!HEAD.test(mesh.provenance[tri[0]].part)) return;
    local.set(fi, faces.length);
    faces.push(tri.map((v) => { let i = vOf.get(v); if (i === undefined) { i = vertices.length; vOf.set(v, i); const s = stand(mesh.vertices[v]); vertices.push([s.x * STAND_M, s.y * STAND_M, s.z * STAND_M]); src.push(v); } return i; }));
  });
  // the field's normals the recipe carries (each part's stations' `normals`); a cap's point the mesh's own
  const normals = vertexNormals(vertices, faces), byPart = new Map();
  src.forEach((v, i) => {
    const id = mesh.pointIds[v], part = mesh.provenance[v].part, rest = id.slice(part.length + 1), d = rest.lastIndexOf('.'); if (d < 0) return;
    let m = byPart.get(part); if (!m) { const P = recipe.parts[part]; m = P?.mesh ? new Map([['st0', P.mesh.normals]]) : new Map((P?.stations || []).map((st) => [st.id, st.normals])); byPart.set(part, m); }
    const n = m.get(rest.slice(0, d))?.[rest.slice(d + 1)]; if (n) normals[i] = n;
  });
  // skin: every point but a globe's (a layer let down under another is skin too: unseen, its texels cost nothing, and
  // where two cross the one on top is a little inside the field); SHOWN: on the head's surface (an ear on the ear's), not
  // let down inside it, so the layers under the face neither cast occlusion on it nor take any
  // (the ONE SKIN, hero-one-skin.js, holds no globe: its lids' margins touch the globes, and the paint there names the
  // globe; its Mouth, the lips turned in, is no skin)
  const one = recipe.headFit.skin === 'one', skin = src.map((v) => one || !H.paint?.(stand(mesh.vertices[v])));
  const shown = src.map(shownAt);
  // (realistic laws 10, the ear raised: the ear its own parts, never the box about it, whose top now reaches the skull's
  // side above it and painted the skin there as ear; the recipe's `hairClip` is laws 10's)
  const earPart = recipe.hairClip ? src.map((v) => /^ear[RL]$/.test(mesh.provenance[v].part)) : null;
  // (realistic laws 14, the brow one section, `seat` 2: the skin's occlusion also read with the lids shut, each point the
  // more open of the two; read at rest alone, the lid's skin from the cove under the brow carried its shadow onto the shut
  // lid, a dark smudge)
  const shut = one && recipe.headFit.seat === 2 ? lidsShut(recipe) : null;
  const moved = shut ? src.map((v, i) => { const q = shut[pointOf(mesh, v)]; if (!q) return vertices[i]; const s = stand(q); return [s.x * STAND_M, s.y * STAND_M, s.z * STAND_M]; }) : null;
  const chart = headChartOf(H, { vertices, faces, normals }, (vi) => skin[vi], undefined, { shownAt: (vi) => shown[vi], ...(earPart ? { earAt: (vi) => earPart[vi] } : {}), ...(moved ? { moved } : {}) });
  const skinFinish = recipe.faceHairPaint?.skinFinish;
  const gameSkin = one && skinFinish && recipe.faceHairPaint.gameSkin;
  if (one && recipe.faceHairPaint?.beardGrain) chart.parts.head.marks.beardGrain = true;
  if (one && recipe.faceHairPaint?.jawBeard && D.beard > 0) {
    const marks = chart.parts.head.marks;
    marks.jawFade = jawFadeOf(vertices.filter((_, i) => skin[i] && !earPart?.[i]), marks);
  }
  if (skinFinish) chart.parts.head.marks = { ...chart.parts.head.marks, skinFinish: true, ...(gameSkin ? { gameSkin: true, ...(recipe.faceHairPaint.skinGrain ? { skinGrain: true } : {}), skinScatter: !!recipe.faceHairPaint.skinScatter, microSkin: !!recipe.faceHairPaint.microSkin && reliefRung(recipe) === 'L2' } : {}), lipFinish: !!recipe.faceHairPaint.lipFinish };
  const fiOf = [...local.keys()], skinFace = faces.map((t, l) => t.every((vi) => skin[vi]) && (!one || mesh.groups[fiOf[l]] === 'Skin'));
  // (the brows PAINTED where the recipe says, `faceHairPaint`: the groom's hairs as strokes on the head it charts, dermal-brow.js)
  const eyes = one && recipe.headFit.eyePaint;
  const groomFinish = !!recipe.faceHairPaint?.groomFinish;
  const brows = recipe.faceHairPaint || eyes ? browStrokes(H, recipe.faceHairPaint?.epidermis ?? { hair: { brows: false } }, { lashLine: !!recipe.faceHairPaint?.lashLine, tears: eyes, groomFinish }) : null;
  const layout = layoutDermis(chart, { page }), maps = paintDermis(chart, D, layout, { groomFinish, ...(recipe.hairClip ? { clip: recipe.hairClip, ...(recipe.hairClip.seams === 'joined' ? { joined: true } : {}) } : {}), ...(brows ? { brows } : {}), ...(recipe.faceHairPaint?.beard ? { beardStreaks: true } : {}), ...(recipe.faceHairPaint?.scalp ? { scalpStreaks: true, aoFloor: gameSkin ? 0.58 : skinFinish ? 0.67 : AO_FLOOR } : {}) });
  return { chart, layout, maps, local, skinFace, ...(eyes ? { eyeFrame: { H, stand } } : {}) };
}

/**
 * The hero's skin as a figure's PAINT (packLayeredRig `paint`; the GLB writes its atlas as the figure's base colour
 * texture, each corner's texel times its colour): the body's page on top, the head's under it at the left, one image; a
 * skin face's corners on their page's place in it, every other corner on the body's white texel (its colour as before).
 * `painted(fi)` names the face being packed, so `uvAt({ vi })` is that face's own corner (a seam's two sides apart).
 */
export function heroSkinPaint(mesh, recipe, opts = {}) {
  const H = heroDermis(mesh, recipe, opts), B = H.pages.body, Hd = H.pages.head ?? null;
  // (the atlas as wide as the wider page: the body's at the top left, the head's under it; a page narrower than the
  // atlas leaves white beside it)
  // THE HAIR CARDS (realistic laws 7, hair-depict.js stripMesh `card`): a face whose corners all sit on a card draws the
  // strand page (hair-strands.js), a strip under the head's page, its colour the band's still (the strands are white) and
  // its edge the strands' alpha. No card, no strip: the atlas as before, byte for byte.
  const cards = new Map();
  mesh.faces.forEach((tri, fi) => { if (tri.every((vi) => mesh.provenance?.[vi]?.card)) cards.set(fi, tri.map((vi) => mesh.provenance[vi].card)); });
  const BW = B.page, BH = B.pageH ?? B.page, HW = Hd ? Hd.page : 0, HH = Hd ? Hd.pageH ?? Hd.page : 0, W = Math.max(BW, HW);
  // (the LASH RIBBON's cards, their cells from LASH_CELL0: the lash page, its own strip under the strands', hair-strands.js;
  // no lash card, no strip)
  // (and the LOCKS' faces, cells from LOCK_CELL0: a lock mass's hair, the lock page, its own strip under the lashes')
  const kind = (cs) => (cs[0][2] >= LOCK_CELL0 ? 'lock' : cs[0][2] >= LASH_CELL0 ? 'lash' : 'hair'), has = (k) => [...cards.values()].some((cs) => kind(cs) === k);
  const SW = cards.size ? Math.min(W, STRAND_ATLAS.w) : 0, SH = has('hair') ? STRAND_ATLAS.h : 0, LH = has('lash') ? LASH_PAGE.h : 0, KH = has('lock') ? LOCK_PAGE.h : 0;
  // THE CLOTH PAGE (realistic laws 13, epidermis/cloth-relief.js: `opts.cloth` the clothes' chart, asked by the lit skinned
  // export alone): under the strands, white (a cloth's colour its corners'), its texels the relief map's at the head's
  // own scale (the map is the atlas scaled so the head's page is RELIEF_SIZE across), a texel CLOTH_PAGE.texel at the
  // skin's full rung. No chart, no page: the atlas as before, byte for byte.
  const rung = opts.cloth && Hd ? RELIEF_SIZE[reliefRung(recipe)] : 0, scale = rung ? rung / HW : 0;
  const cloth = rung ? clothPage(opts.cloth, { width: Math.round(W * scale), texel: (CLOTH_PAGE.texel * RELIEF_SIZE.L2) / rung }) : null;
  // (the painted face's hair, `faceHairPaint`: the strips in the head's row, beside its page, where the atlas is as wide as
  // the body's and the head's page half of it; under it the atlas grew a strip a kind: game speed, a smaller texture)
  const side = !!recipe.faceHairPaint && !!Hd && W - HW >= SW && HH >= SH + LH + KH, below = side ? 0 : SH + LH + KH;
  const sx = side ? HW : 0, sy = side ? BH : BH + HH;
  const CH = cloth ? Math.round(cloth.H / scale) : 0, height = BH + HH + below + CH;
  // Keep the default World and export atlas sizes. With equal page widths
  // append a strip after the cloth so its bake retains the original offset.
  const eyeSize = H.eyeFrame ? Math.min(192, Math.floor(W / 2)) : 0;
  const besideBody = W - BW >= 2 * eyeSize && BH >= eyeSize;
  const besideHead = W - HW >= 2 * eyeSize && HH >= eyeSize + (side ? SH + LH + KH : 0);
  const eyeRow = besideBody ? 0 : besideHead ? BH + HH - eyeSize : height;
  const TH = height + (eyeRow === height ? eyeSize : 0);
  const px = new Uint8Array(W * TH * 4).fill(255);
  for (let y = 0; y < BH; y++) px.set(B.albedo.subarray(y * BW * 4, (y + 1) * BW * 4), y * W * 4);
  if (Hd) for (let y = 0; y < HH; y++) px.set(Hd.albedo.subarray(y * HW * 4, (y + 1) * HW * 4), ((BH + y) * W) * 4);
  // (the strands the hero's own: its pigment against the cards' colour, the hair's mean, and its share gone grey)
  const hairHex = typeof recipe.palette?.Hair === 'string' ? recipe.palette.Hair : null, pigment = hairColourOf(H.dermis);
  // (realistic laws 10: the lock hair's cards, `strands: 'plain'`, undyed: white strands, their colour the mass's own)
  const plain = Object.values(recipe.parts || {}).some((P) => P?.strands === 'plain');
  const dye = !plain && hairHex && pigment.every(Number.isFinite) ? { tint: hex3(hairHex).map(lin).map((m, i) => pigment[i] / Math.max(1e-6, m)), grey: H.dermis.grey ?? 0 } : null;
  if (SH) { const S = strandPage({ w: SW, h: SH, dye }); for (let y = 0; y < SH; y++) px.set(S.rgba.subarray(y * SW * 4, (y + 1) * SW * 4), ((sy + y) * W + sx) * 4); }
  // Mip levels at portrait distance otherwise sample the adjacent hair
  // strip at lash tips. Reserve a transparent gutter inside the same page.
  const lashPad = LH && recipe.headFit?.relations?.restLids ? 12 : 0;
  if (LH) {
    const S = lashPage({ w: SW, h: LH - 2 * lashPad, paintedRoots: recipe.faceHairPaint?.paintedLashRoots });
    for (let y = 0; y < LH; y++) {
      const row = Math.min(S.h - 1, Math.max(0, y - lashPad));
      const offset = ((sy + SH + y) * W + sx) * 4;
      if (y >= LH - lashPad) px.fill(0, offset, offset + SW * 4);
      else px.set(S.rgba.subarray(row * SW * 4, (row + 1) * SW * 4), offset);
    }
  }
  const sculpt = recipe.faceHairPaint?.scalpStylize > 0.5;
  // Keep facial locks in their own cells when the scalp has broader shading.
  const sharedLocks = sculpt && [...cards].some(([fi, cs]) =>
    kind(cs) === 'lock' && mesh.provenance[mesh.faces[fi][0]].part !== 'hair');
  if (KH) { const S = lockPage({ w: SW, h: KH, layered: recipe.faceHairPaint?.layeredLocks, scalpStylize: recipe.faceHairPaint?.scalpStylize, sharedLocks, beardSeed: H.dermis.fullBeard ? H.dermis.seed : null }); for (let y = 0; y < KH; y++) px.set(S.rgba.subarray(y * SW * 4, (y + 1) * SW * 4), ((sy + SH + LH + y) * W + sx) * 4); }
  // (the clothes' PATTERNS on their page: each a grey its cloth's colour is multiplied by, white where none is)
  if (cloth) clothAlbedo(opts.cloth, cloth, px, { W, row: BH + HH + below, scale });
  // (a page's [s, t], t up, onto the atlas's)
  const onBody = ([s, t]) => [(s * BW) / W, 1 - ((1 - t) * BH) / TH], onHead = ([s, t]) => [(s * HW) / W, 1 - (BH + (1 - t) * HH) / TH];
  const white = onBody(B.faceUV(-1)?.[0] ?? [0.001, 0.999]), fis = new Map();
  // (each corner's place to a tenth of a texel: the page writes them as text)
  const q = W > 1024 ? 1e5 : 1e4, r5 = ([s, t]) => [Math.round(s * q) / q, Math.round(t * q) / q];
  const onHeadPage = new Set();
  mesh.faces.forEach((tri, fi) => { const f = H.faceOf(fi); if (f) { fis.set(fi, f.uv.map((q) => r5((f.page === 'head' ? onHead : onBody)(q)))); if (f.page === 'head') onHeadPage.add(fi); } });
  const eyes = eyeSize ? paintEyes(mesh, H.eyeFrame, recipe.palette ?? {}, px, W, TH, eyeSize, eyeRow, W - 2 * eyeSize) : null;
  if (eyes) for (const [fi, uv] of eyes) fis.set(fi, uv);
  const onStrands = ([s, t]) => [(sx + s * SW) / W, 1 - (sy + (1 - t) * SH) / TH], cardUVs = new Map();
  const onLashes = ([s, t]) => [(sx + s * SW) / W, 1 - (sy + SH + lashPad + (1 - t) * (LH - 2 * lashPad)) / TH], onLocks = ([s, t]) => [(sx + s * SW) / W, 1 - (sy + SH + LH + (1 - t) * KH) / TH];
  const cardAt = (a, l, cell) => (cell >= LOCK_CELL0 ? onLocks(lockCellUV(cell - LOCK_CELL0, [a, l])) : cell >= LASH_CELL0 ? onLashes(lashCellUV(cell - LASH_CELL0, [a, l])) : onStrands(strandCellUV(cell, [a, l])));
  for (const [fi, cs] of cards) if (!fis.has(fi)) {
    const part = mesh.provenance[mesh.faces[fi][0]].part;
    const lockCell = cell => {
      if (cell < LOCK_CELL0 || COAT.test(part)) return cell;
      if (sharedLocks) return part === 'hair' ? LOCK_CELL0 + 2 + (cell - LOCK_CELL0) % 2 : LOCK_CELL0 + 1;
      return (H.dermis.fullBeard || sculpt) && cell === LOCK_CELL0 ? cell + 1 : cell;
    };
    cardUVs.set(fi, cs.map(([a, l, cell]) => r5(cardAt(a, l, lockCell(cell)))));
  }
  // (a cloth face's corners on the cloth page: its texels the map's, the page's the atlas's over the map's scale)
  const clothUVs = new Map();
  if (cloth) mesh.faces.forEach((tri, fi) => { if (fis.has(fi) || cardUVs.has(fi)) return; const c = cloth.faceUV(fi); if (c) clothUVs.set(fi, c.map(([x, y]) => r5([x / scale / W, 1 - (BH + HH + below + y / scale) / TH]))); });
  let face = -1;
  const url = `data:image/png;base64,${encodePngRgba(Buffer.from(px.buffer, px.byteOffset, px.byteLength), W, TH).toString('base64')}`;
  const uvAt = (ref) => { const c = fis.get(face); if (!c || ref.vi === undefined) return white; const k = mesh.faces[face].indexOf(ref.vi); return k < 0 ? white : c[k]; };
  // (a static face's LIGHT, the World page's: its lit fill over the skin's flat colour, the palette's Skin, so the texel,
  // which carries the skin's colour, is lit and not tinted twice; the pack's corners are the light alone already)
  const base = hex3(typeof recipe.palette?.Skin === 'string' ? recipe.palette.Skin : '#d9a77e').map(lin), lights = new Map();
  // The globe texels already carry their own colour. Remove the palette
  // multiplier per group just as we do for the skin on the static path.
  const light = (fill) => {
    if (eyes?.has(face)) {
      const tint = hex3(recipe.palette?.[mesh.groups[face]] ?? '#ffffff');
      return toHex(hex3(fill).map((c, i) => toSrgb(Math.min(1, lin(c) / Math.max(1e-6, lin(tint[i]))))));
    }
    let h = lights.get(fill); if (!h) lights.set(fill, h = toHex(hex3(fill).map((c, i) => toSrgb(Math.min(1, lin(c) / Math.max(1e-6, base[i])))))); return h; };
  // (`faceUV(fi)` a skin face's three corners on the atlas, null off it; `onHead(fi)` a face on the head's page; `pages` the
  // atlas's layout: what the normal bake reads, epidermis/dermal-relief.js)
  const finish = Hd && recipe.faceHairPaint?.skinFinish
    ? skinRoughness(Hd.roughness, { W, TH, HW, HH, BH }, Hd.ambient, recipe.faceHairPaint.skinGrain ? B : null) : null;
  return { key: 'heroSkin', ...(Hd?.micro ? { microSkin: { mask: Hd.micro, ...(recipe.faceHairPaint?.skinGrain ? { skinGrain: true } : {}), seed: H.dermis.seed, age: H.dermis.age } } : {}), ...(finish ? { skinRoughness: finish } : {}), url, painted: (fi) => { if (fis.has(fi)) { face = fi; return true; } return false; }, uvAt, light,
    atlas: { url, w: W, h: TH }, baseUV: (t) => t, white, regionOf: new Map(), regions: [], hidden: [0, 0, 0], targets: 0,
    faceUV: (fi) => fis.get(fi) ?? null, onHead: (fi) => onHeadPage.has(fi), pages: { W, H: TH, body: [BW, BH], head: [HW, HH], ...(cloth ? { cloth: [W, CH] } : {}) },
    // (`clothUV(fi)` a cloth face's three corners on the cloth page, null off it; `cloth` the page for the relief to bake:
    // its pack, its chart, the map's scale and the page's first row on the atlas)
    ...(cloth ? { clothUV: (fi) => clothUVs.get(fi) ?? null, cloth: { page: cloth, chart: opts.cloth, scale, row: BH + HH + below } } : {}),
    // (`cardUV(fi)` a hair card face's three corners on the strand strip, null off one; `alphaMask` the atlas has edges)
    ...(cardUVs.size ? { cardUV: (fi) => cardUVs.get(fi) ?? null, alphaMask: true } : {}),
    // (`alphaBox` [u0, v0, u1, v1], glTF's v down: the strips whose strands have edges, the strand page's and the lash
    // page's, so an export draws only the faces on it alpha tested and the body opaque; the lock page is opaque)
    ...(cardUVs.size && SH + LH > 0 ? { alphaBox: [sx / W, sy / TH, (sx + SW) / W, (sy + SH + LH) / TH] } : {}) };
}
