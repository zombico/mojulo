/**
 * station-loft-shade — the CHARACTER LIGHT baked onto a compiled LAYERED mesh: a two-tone step on three inputs
 * (the light vector, a threshold on N·L, the shading normal), with a chosen shade swatch per palette group, and a third
 * tone (the highlight) where a light names one.
 *
 * Its pieces, every one derived at read time from the compiled mesh (nothing stored, nothing camera-dependent —
 * the baked-light rule of the face payload holds):
 *
 *   • resolveCharacterLight(manifest, ctx) — WHICH light: `ctx.light` (FLAT_LIGHT under the unshaded / lit export)
 *     wins and returns null (the caller keeps its own bake); then the manifest's `toon.light` (vexar resolveToon;
 *     `false` opts out); then, for a hero wearing the anime head (`hero.head === 'anime'`), the default character
 *     light as a READ-TIME default, so every stored anime hero takes it without a re-mint. Anything else → null,
 *     and the caller's output is byte-identical to before the channel existed.
 *   • layeredShadingNormals(mesh, recipe, opts) — per-FACE-CORNER shading normals: welded by (palette group,
 *     quantised position) into smooth fans split at a 35° crease (dot > 0.82, the limit the anime head's source
 *     smooths at), area-weighted, plus one cheap proxy on the anime head — its Skin blended toward a vertical capsule
 *     down the hidden cranium core to the mouth's height, by a region weight (1 around the eyes and the mouth, 0.5
 *     over the rest of the face, 0.3 on the ears, 0 on the neck and body), so the face shades as one rounded form
 *     instead of its facets. Hair keeps its welded normals (one radial proxy splits the whole mass along a single
 *     diagonal) and steps on its own threshold instead. A part riding the head bone can be lit in its own frame
 *     (`rigid`), so a stand never moves the face's shadow shapes.
 *   • characterLitPieces(mesh, { light, normals, palette, dz, rest }) — the step, crisp: a triangle whose corners
 *     straddle the threshold is SPLIT along the straight iso-line (d = N·L interpolated linearly along the two crossing
 *     edges) into a lit piece and a shade piece, each FLAT-filled, and with `light.highlight` the lit side split again
 *     along a second line into the third tone, conforming the same way. No per-vertex colour anywhere, so the terminator
 *     is a clean edge in the World view, the static GLB, the rig pack and the print soup alike. Under the anime head
 *     the neck is always in shade (the neck occlusion rule: the head shadows the neck) and the hair's top planes take
 *     the light from above too. The split is
 *     CONFORMING: every crossing point is registered on its edge and every face sharing that edge takes it as a
 *     boundary vertex, so no T-junction opens (closed parts stay closed, and the ink census sees no false boundary).
 *     Every piece corner says where it came from (a vertex, or a fraction along an edge), so the rig pack
 *     (station-loft-rig.js packLayeredRig `character`) carries joints and weights through the split exactly as
 *     the position went. characterLitFaces is the same pieces as studio faces; piecesAt re-places them on another
 *     pose of the same mesh (a figure standing in its gesture is lit posed, and its rig pack skins from the rest).
 *   • characterInk(ink, height) — the outline a character-lit figure wears by default: the silhouette hull only,
 *     at a width set by the figure's height rather than a render group's radius.
 *   • drawLayer(mesh, piece, { hairInk }) — the piece's DRAW LAYER for the World page's stencil rules
 *     (channels/draw-layers.js): `through` / `veil` from its part's flag, `hair` for any other hair with the ink on;
 *     characterLitFaces writes it on the static faces, the rig pack orders its parts by it.
 *
 * Pure and deterministic: functions of the mesh, the recipe and the light alone.
 */
import { blendJointNormals, blendShoulderNormals } from './body-relational-contours.js';
import { hexToRgb, rgbToHex, resolveToon, resolveToonLight, CHARACTER_LIGHT_UNLIT } from './vexar.js';
import { layeredSeat } from './station-loft-faces.js';
import { seatPanels, clipCells, SEAT_CLEFT } from './seat-panels.js';
import * as dmath from '../../util/dmath.js';
import { faceHex } from './face-hex.js';
import { toonMaterials } from '../materials/toon-materials.js';
import { recipeTones } from '../materials/dress-materials.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => dmath.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a); return l > 1e-300 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1]; };
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const deepFreeze = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); };

/** The anime hero's default character light (the read-time default; frozen, shared). */
export const ANIME_CHARACTER_LIGHT = deepFreeze(resolveToonLight(true));
/** The anime hero's default HAIR HIGHLIGHT per design base (the head's pole: `headPreset`, else the cast when it is male or
 * female, else male), a read-time default like the light: the RING on the female (the sheen line across the lit side of
 * the mass), the STREAK on the male (the lit tops of the fringe's locks, where they rise off the hairline). */
export const ANIME_HAIR_HIGHLIGHT = deepFreeze({ female: resolveToonLight({ highlight: { Hair: { kind: 'ring' } } }).highlight, male: resolveToonLight({ highlight: { Hair: { kind: 'streak', parts: 'fringe' } } }).highlight });
/** the default light with the pole's highlight (frozen, shared) */
const ANIME_LIGHT_OF = deepFreeze({ female: { ...resolveToonLight(true), highlight: ANIME_HAIR_HIGHLIGHT.female }, male: { ...resolveToonLight(true), highlight: ANIME_HAIR_HIGHLIGHT.male } });
// Compiled locks carry their own ridge weights, independent of the face.
const hasHairCrests = parts => Object.values(parts ?? {}).some(part => part?.hairCrest);
const SATIN_HAIR = deepFreeze(resolveToonLight({ highlight: { Hair: { kind: 'ring', threshold: 0.34, band: [0.12, 0.248], falloff: 1.4 } } }).highlight);
const SOFT_HAIR = deepFreeze(resolveToonLight({ highlight: { Hair: { kind: 'ring', threshold: 0.44, band: [0.155, 0.255], falloff: 1.6 } } }).highlight);
const animePole = (hero) => { const cast = hero.cast && typeof hero.cast === 'object' && !Array.isArray(hero.cast) ? hero.cast.pole ?? 'male' : hero.cast;   // the build form { pole, build } stands on its pole
  return hero.headPreset === 'female' || hero.headPreset === 'male' ? hero.headPreset : cast === 'female' || cast === 'male' ? cast : 'male'; };

/** Derived shade swatches (a multiplier of the base colour) for a group with no explicit `shade`: each keeps its colour
 * in one value group, about 10–13 CIE L* below its lit tone — skin shades warm (the hue moves toward red), anything else
 * a cool neutral. Hair derives its own by value (derivedShade). */
export const DERIVED_SHADE = deepFreeze({ Skin: [0.90, 0.76, 0.76], other: [0.76, 0.76, 0.86] });
/** the painterly look's soft edge (`light.soft`): the band between the shade and the base, in N·L */
export const PAINTERLY_SOFT = 0.24;

// ─── colour by value (CIE L*a*b* / LCh, D65, sRGB) ─────────────────────────
const D65 = [0.95047, 1, 1.08883];
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : dmath.pow((c + 0.055) / 1.055, 2.4)), toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * dmath.pow(c, 1 / 2.4) - 0.055);
/** "#rrggbb" → [L*, C*, h°] */
export function hexLch(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => toLin(v / 255));
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / D65[0], Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / D65[2];
  const f = (t) => (t > 216 / 24389 ? dmath.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const L = 116 * f(Y) - 16, A = 500 * (f(X) - f(Y)), B = 200 * (f(Y) - f(Z));
  return [L, dmath.hypot(A, B), ((dmath.atan2(B, A) * 180 / Math.PI) + 360) % 360];
}
/** [L*, C*, h°] → "#rrggbb" (clamped into sRGB) */
export function lchHex(L, C, hDeg) {
  const h = hDeg * Math.PI / 180, A = C * dmath.cos(h), B = C * dmath.sin(h);
  const fy = (L + 16) / 116, fx = fy + A / 500, fz = fy - B / 200, inv = (t) => (dmath.pow(t, 3) > 216 / 24389 ? dmath.pow(t, 3) : (116 * t - 16) / (24389 / 27));
  const X = inv(fx) * D65[0], Y = inv(fy) * D65[1], Z = inv(fz) * D65[2];
  const rgb = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
  return rgbToHex(rgb.map((c) => toGam(Math.max(0, Math.min(1, c))) * 255));
}
/** hue toward violet (h ≈ 300° in LCh(ab)) by up to `deg`, along the shorter arc (never past it) */
const VIOLET = 300;
const hueToward = (h, deg) => { const d = ((VIOLET - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(deg, Math.abs(d)) + 360) % 360; };
/** the derived hair shade's floor, CIE L*: about 15 above the World page's own dark backdrop (L* ≈ 5), so a dark hair's
 * shade side and its outline still part from the background; never closer than 10 to the lit tone */
const HAIR_SHADE_FLOOR = 20.5;
/** The derived SHADE swatch of `group` over its base `hex` (a group with no explicit `shade`): Hair by value — L* × 0.52
 * (floored at HAIR_SHADE_FLOOR, but at least 10 below the lit tone), chroma × 0.75, the hue moved 20° toward violet (a
 * hue-shifted shade, never a greyed one: a warm brown's shade stays brown, a blue-black's goes a little violet); Skin and
 * everything else by DERIVED_SHADE's multiplier. */
export function derivedShade(group, hex) {
  if (group === 'Hair') { const [L, C, h] = hexLch(hex); return lchHex(Math.max(L * 0.52, Math.min(HAIR_SHADE_FLOOR, L - 10)), C * 0.75, hueToward(h, 20)); }
  const m = DERIVED_SHADE[group] || DERIVED_SHADE.other; const c = hexToRgb(hex);
  return rgbToHex([c[0] * m[0], c[1] * m[1], c[2] * m[2]]);
}
/** The derived HIGHLIGHT swatch over a base `hex` (a group whose palette carries no `<group>Highlight`): a quarter of the
 * way from its L* to white (about +16 on a dark hair), chroma × 1.15, the same hue — always lighter than the base; null
 * when that lift is under 4 L* (a base above L* 84: no lighter tone reads, so the lit side keeps one tone) */
export function derivedHighlight(hex) { const [L, C, h] = hexLch(hex), lift = 0.25 * (100 - L); return lift < 4 ? null : lchHex(L + lift, C * 1.15, h); }

// One ramp for the whole cut. A dark crown needs a cool glint, copper
// rolls toward gold, and ivory gets its contrast from a cooler half-tone.
// Keep the general-purpose shade and highlight laws for other materials.
export function satinHairTones(base, span = 1) {
  const [L, C, h] = hexLch(base);
  const dark = clamp01((42 - L) / 32), pale = clamp01((L - 72) / 20);
  const warm = clamp01(C / 35) * Math.max(0, dmath.cos((h - 45) * Math.PI / 180)) ** 4;
  const compact = clamp01((1.2 - span) / .55);
  const lift = Math.min(100 - L, 25 + 4 * warm - 3 * dark);
  const glint = lchHex(L + lift, Math.min(C * (1 + .45 * dark), (100 - L - lift) * 2), h + 19 * warm);
  const cool = lchHex(Math.max(0, L - 24), C * .45, hueToward(h, 40));
  return {
    highlight: mixLinear(glint, '#758cce', .12 * dark),
    shade: mixLinear(derivedShade('Hair', base), mixLinear(cool, '#978ca7', .34), .88 * pale),
    reflection: mixLinear('#d9e4ff', '#ffccaa', .65 * warm),
    width: (1 + .12 * dark - .2 * pale) * (1 - .24 * compact),
  };
}

/** The character light for a layered manifest at read time, or null (the caller keeps its own bake). See the header.
 * An anime hero also takes its design base's hair highlight (ANIME_HAIR_HIGHLIGHT) unless its light says `highlight`. */
export function resolveCharacterLight(manifest, ctx = {}) {
  if (ctx?.light) return null;   // FLAT_LIGHT (unshaded / lit export) wins: raw albedo has no tones to step
  // ctx.toon is world-scene's resolved dial; a caller without one resolves the manifest's own
  const toon = ctx && 'toon' in ctx ? ctx.toon : resolveToon(manifest?.toon ?? manifest?.scene?.toon, { light: true });
  const own = toon?.light;
  if (own === false) return null;
  const anime = manifest?.hero?.head === 'anime';
  // the painterly look (`hero.painterly`) steps over a soft edge (PAINTERLY_SOFT) unless the light names its own
  const painterly = anime && !!manifest.hero.painterly;
  const hero = manifest?.hero;
  const finish = anime && (hero.sculpt?.finish ?? hero.animeStyleResolved?.[animePole(hero)]?.sculpt?.finish);
  const hairLight = hero?.animeStyleResolved?.cuts ? SATIN_HAIR : SOFT_HAIR;
  // Before compilation use the same last matching guide as composeAnime.
  const cuts = hero?.animeStyleResolved?.cuts;
  const guide = cuts && hero.lookResolved?.words?.map(w => cuts[w]).filter(Boolean).at(-1);
  const guided = guide && !hero.hair?.style && !hero.lookResolved.hair?.shapes &&
    guide.family === hero.lookResolved.hair?.style && guide.layer?.fineLocks;
  const softHair = anime && (manifest.recipe?.parts?.face
    ? !!manifest.recipe.parts.face.softContour || hasHairCrests(manifest.recipe.parts)
    : (hero.sculpt !== false && finish === 'modern-soft') ||
      (hero.hair !== 'none' && (!hero.hair?.shapes || hero.hair.shapes.replace?.length === 0) && (hero.hair?.fineLocks ?? guided)));
  // (and keeps the painted face's brow block, the `Brow` group, unlit as the ink is)
  const brow = (l) => (!painterly || (l.unlit ?? []).includes('Brow') ? l : { ...l, unlit: [...(l.unlit ?? []), 'Brow'] });
  // a BUILT ANIMAL asking for the default light (`toon.light: true`: a game's anime setting, mutagen/setting.js) stands
  // in its game's world beside its hero: it is lit as the HERO is (the character key and its step, the light the world
  // gives its people, turning with the body as the hero's does), keeping the creature's shades by value (a dark coat's
  // form still reads) and its materials drawn
  if (own && !anime && (manifest?.toon ?? manifest?.scene?.toon)?.light === true && isBuiltAnimal(manifest)) return creatureLight(manifest, HERO_LIT);
  if (own) { const l = anime && own.highlight === undefined ? { ...own, highlight: softHair ? hairLight : ANIME_HAIR_HIGHLIGHT[animePole(manifest.hero)] } : own; return withToonMaterials(brow(painterly && l.soft === undefined ? { ...l, soft: PAINTERLY_SOFT } : l), manifest, anime); }
  // a CREATURE (a layered plan that is no hero and no built animal: create_character's `as: 'creature'`, drawn or designed
  // by hand) takes the character light too, as a hero does: the toon step (a drawn one's markings stepped in it), the ink,
  // the metal's gloss when it wears plate. A carved creature (a statue) keeps the stone's light
  if (!anime) return isCreature(manifest) ? creatureLight(manifest) : null;
  const poleLight = ANIME_LIGHT_OF[animePole(manifest.hero)];
  const key = softHair ? { ...poleLight, highlight: hairLight } : poleLight;
  const base = painterly ? brow({ ...key, soft: PAINTERLY_SOFT }) : key;
  const lit = wearsMetal(manifest.hero) ? { ...base, highlight: { ...(base.highlight || {}), ...METAL_HIGHLIGHT } } : base;
  return withToonMaterials(lit, manifest, anime);
}
// the hero's own key and step (the default character light), for a creature that stands in the hero's world
const HERO_LIT = Object.freeze({ key: null, step: 0 });
function creatureLight(manifest, { key = CREATURE_KEY, step = CREATURE_STEP } = {}) {
  const base = { ...resolveToonLight(key ? { toLight: key } : true), threshold: step, shade: valueShades(manifest.recipe?.palette ?? manifest.plan.palette, CHARACTER_LIGHT_UNLIT, creatureSkin(manifest.plan)) };
  return withToonMaterials(wearsMetal(null, manifest.plan) ? { ...base, highlight: { ...(base.highlight || {}), ...METAL_HIGHLIGHT } } : base, manifest, true);
}
/** A hero (or a creature) wearing its cube's MATERIALS (recipe.surfaces, materials/dress-materials.js) under the
 * character light takes them DRAWN: each group's step, shade and highlight from its material (materials/toon-materials.js),
 * over the plate's plain gloss and over a named light's own for those groups. Absent ⇒ the light as it was. */
function withToonMaterials(l, manifest, drawn) {
  // a creature's tones are its parts' tints (it has no palette); a hero's its palette's
  const T = drawn ? toonMaterials(manifest.recipe?.surfaces, manifest.hero ? manifest.recipe?.palette : recipeTones(manifest.recipe)) : null;
  return T ? { ...l, thresholds: { ...(l.thresholds || {}), ...T.thresholds }, shade: { ...(l.shade || {}), ...T.shade }, highlight: { ...(l.highlight || {}), ...T.highlight } } : l;
}
/** A DRAWN CREATURE'S SHADE BY VALUE: the derived shade multiplies the colour, so a dark or saturated one (a beast's deep
 * cloth, a black coat) steps by a few L* and its shadow side does not read; each palette group whose derived shade
 * steps less than SHADE_STEP takes a shade SHADE_STEP darker in L* (floored at SHADE_FLOOR, never closer than 6 to its
 * lit tone), its chroma kept a little, its hue turned toward violet as the hair's is: the form reads as the heroes' does */
export const SHADE_STEP = 13, SHADE_FLOOR = 12;
/** a drawn creature's step sits a little toward the key (N·L > CREATURE_STEP is lit), so each form turns a shadow shape
 * toward the eye on the side away from the key, as a cel painter places it, not only round its back */
export const CREATURE_STEP = 0.15;
/** the key a drawn creature is lit by: the character key turned 35° toward the side. A hero stands turned in its stance
 * (hero-gesture.js), so the key crosses its front; a creature stands square to the key, which lit it head on (the front
 * all one tone, the shadow round its back). Turned, the shadow line crosses the front as it does on the hero */
export const CREATURE_KEY = Object.freeze([0.8, 0.36, 0.55]);
/** the groups of a creature's own body (its segments' and its cover's, and the library heads' skin groups): shaded as a
 * hero's skin is, darker and RICHER (never a grey: a cream coat's shade is a warm tan, a blue hide's a deep blue) */
const CREATURE_SKIN = ['Fur', 'FurAlt', 'Scales', 'ScalesAlt', 'Chitin', 'ChitinAlt', 'Flight', 'FlightAlt', 'Skull', 'Body', 'Jowl', 'Jaw', 'Snout', 'Lip', 'Brow', 'Lids', 'Ears', 'Folds', 'Web', 'Cheek', 'Throat', 'Cap', 'CapAlt'];
export function creatureSkin(plan = {}) { return [...new Set([...(plan.segments || []).map((g) => g.group).filter(Boolean), ...CREATURE_SKIN])]; }
export function valueShades(palette = {}, unlit = [], skin = []) {
  const out = {};
  for (const [g, hex] of Object.entries(palette || {})) {
    if (unlit.includes(g) || typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) continue;
    const [L, C, h] = hexLch(hex);
    if (skin.includes(g)) { out[g] = lchHex(Math.max(SHADE_FLOOR, L - Math.max(SHADE_STEP + 3, 0.22 * L)), C * 1.2 + 6, hueToward(h, 6)); continue; }
    if (L - hexLch(derivedShade(g, hex))[0] >= SHADE_STEP) continue;
    out[g] = lchHex(Math.max(L - SHADE_STEP, Math.min(SHADE_FLOOR, L - 6)), C * 0.9, hueToward(h, 12));
  }
  return out;
}
/** a creature's manifest: a layered plan worn by no hero, not a built animal (`fauna`, `species`, kind `animal`), not carved */
export const isCreature = (m) => !!m?.plan && !m.hero && m.kind !== 'animal' && !m.fauna && !m.species && !m.plan.statue && !m.statue;
/** a built animal's manifest (a species' ring plan, oozed or not), not carved */
export const isBuiltAnimal = (m) => !!m?.plan && !m.hero && !!(m.species || m.fauna || m.kind === 'animal') && !m.plan.statue && !m.statue;
/** WORKED METAL'S HOT SPOT: a hero that wears plate (an armour build, or a designed piece in the `metal` role) takes a
 * gloss on its metal groups, a small lit spot where the plate turns full to the key, so a crowned plate reads as a curve
 * and not one flat tone. A hero wearing none keeps the light it had. */
export const METAL_HIGHLIGHT = deepFreeze(resolveToonLight({ highlight: { OutfitMetal: { kind: 'gloss', threshold: 0.9 }, Plate: { kind: 'gloss', threshold: 0.9 } } }).highlight);
const wearsMetal = (hero, plan = null) => (hero ? hero.adorn?.type === 'armor' || !!hero.stylism || /"colour":"metal"/.test(JSON.stringify(hero.outfit ?? null)) : /"colour":"metal"/.test(JSON.stringify(plan?.outfit ?? null)));

// ─── shading normals ──────────────────────────────────────────────────────
const partOf = (mesh, fi) => mesh.provenance[mesh.faces[fi][0]].part;
/** the recipe wears the anime head's face shell over a hidden cranium core (the head proxy's inputs) */
const wearsAnimeFace = (recipe, mesh) => !!((recipe?.parts?.face || mesh.parts?.face) && (recipe?.parts?.cranium || mesh.parts?.cranium));

/** The head proxy's landmarks, all on the REST mesh (the head upright; same topology as any pose of it): the capsule
 * axis (from the cranium core's corner centroid straight down to the mouth's height — the stomion line) and the eye and
 * mouth regions (the face part's Sclera per side and its Mouth), so the region weights stay attached to their vertices
 * when a pose turns the head. */
function headProxyLandmarks(rest) {
  const acc = () => ({ s: [0, 0, 0], n: 0, lo: Infinity, hi: -Infinity });
  const add = (a, p) => { a.s[0] += p[0]; a.s[1] += p[1]; a.s[2] += p[2]; a.n++; if (p[0] < a.lo) a.lo = p[0]; if (p[0] > a.hi) a.hi = p[0]; };
  const cr = acc(), eL = acc(), eR = acc(), mo = acc(); const neck = new Set();
  rest.faces.forEach((t, fi) => {
    const part = partOf(rest, fi), g = rest.groups[fi];
    if (part === 'cranium') for (const vi of t) add(cr, rest.vertices[vi]);
    else if (part === 'face' && (g === 'Sclera' || g === 'Mouth')) for (const vi of t) { const p = rest.vertices[vi]; add(g === 'Mouth' ? mo : p[0] < 0 ? eL : eR, p); }
    else if (part === 'neck') for (const vi of t) neck.add(vi);
  });
  if (!cr.n) return null;
  const region = (a) => (a.n ? { c: a.s.map((v) => v / a.n), r: (a.hi - a.lo) / 2 } : null);
  const centre = cr.s.map((v) => v / cr.n), mouth = region(mo);
  const byZ = [...neck].sort((i, j) => rest.vertices[i][2] - rest.vertices[j][2] || i - j); const q = Math.max(1, Math.floor(byZ.length / 4));
  return { centre, bottom: mouth ? Math.min(centre[2], mouth.c[2]) : centre[2], eyes: [region(eL), region(eR)].filter((e) => e && e.r > 0), mouth, neck: byZ.length >= 8 ? { lo: byZ.slice(0, q), hi: byZ.slice(-q) } : null };
}
/** The neck's axis on the SHOWN positions `V`: from the centroid of its lowest quarter of vertices to that of its highest
 * (chosen at rest; a short wide prism has no trustworthy principal axis), so a posed neck's axis bends with it and every
 * corner of a vertex reads the same direction; `{ a, d, len }`, or null when flat. */
function neckAxis(V, { lo, hi }) {
  const mean = (ids) => ids.reduce((m, vi) => [m[0] + V[vi][0] / ids.length, m[1] + V[vi][1] / ids.length, m[2] + V[vi][2] / ids.length], [0, 0, 0]);
  const a = mean(lo), b = mean(hi); const e = sub(b, a), l = len(e);
  return l > 1e-6 ? { a, d: [e[0] / l, e[1] / l, e[2] / l], len: l } : null;
}
/** the neck's weight toward its cylinder: the prism's facets (45° apart, past the crease) shade as one round column */
const NECK_WEIGHT = 0.7;
/** a triangle's orthonormal frame (edge, in-plane, normal), or null when degenerate */
function triFrame(V, t) {
  const a = V[t[0]], e = sub(V[t[1]], a), n = cross(e, sub(V[t[2]], a)); const le = len(e), ln = len(n);
  if (!(le > 1e-300 && ln > 1e-300)) return null;
  const e1 = [e[0] / le, e[1] / le, e[2] / le], nn = [n[0] / ln, n[1] / ln, n[2] / ln];
  return [e1, cross(nn, e1), nn];
}

/** AUTHORED normals: a layer-1 part whose stations carry `normals` (slot → the surface's unit normal at rest: the
 * gradient of the field it was sampled from; the realistic hero's relational head) shades by them, not by its facets,
 * each carried onto the posed face by that face's own rest → posed rotation. So parts sampled from one field shade as
 * one where they hand over, and a feature finer than the rings reads smooth. Absent, the weld's, every byte. In place. */
function authoredNormals(mesh, rest, out) {
  const P = rest.parts || mesh.parts || {}, by = new Map();
  for (const [name, p] of Object.entries(P)) if (p.layer === 1 && p.mesh?.normals) by.set(name, new Map([['st0', p.mesh.normals]]));
  else if (p.layer === 1 && p.stations?.some((st) => st.normals)) by.set(name, new Map(p.stations.map((st) => [st.id, st.normals])));
  if (!by.size) return;
  const posed = rest !== mesh, RV = rest.vertices, V = mesh.vertices, ids = mesh.pointIds;
  mesh.faces.forEach((t, fi) => {
    const part = partOf(mesh, fi), m = by.get(part); if (!m) return;
    let fr = null;
    t.forEach((vi, k) => {
      const id = ids[vi].slice(part.length + 1), d = id.lastIndexOf('.'); if (d < 0) return;   // (a cap's point: the weld's)
      let s = m.get(id.slice(0, d))?.[id.slice(d + 1)]; if (!s) return;
      if (posed) {
        if (!fr) fr = [triFrame(RV, t), triFrame(V, t)];
        const [R0, R1] = fr; if (!R0 || !R1) return;
        const co = [dot(R0[0], s), dot(R0[1], s), dot(R0[2], s)];
        s = [co[0] * R1[0][0] + co[1] * R1[1][0] + co[2] * R1[2][0], co[0] * R1[0][1] + co[1] * R1[1][1] + co[2] * R1[2][1], co[0] * R1[0][2] + co[1] * R1[1][2] + co[2] * R1[2][2]];
      }
      out[fi][k] = [s[0], s[1], s[2]];
    });
  });
}

/**
 * A part LIT AS ONE VOLUME (the grass's way, vegetation/grass.js volumeLit; a part's `volume: { heart, up }`): each
 * corner's normal bent out from the volume's heart (the centre of the part `heart` names, where it stands now) and `up`
 * toward the sky, not its own face's, so a lawn of blades (the hero's hair, hero-head-layers.js) shades as one soft mass
 * whatever way each blade faces, both its sides alike. A part without one as it was.
 */
const VOLUME_UP = 0.2;
function volumeNormals(mesh, recipe, out) {
  const P = recipe.parts || {}, vols = Object.entries(P).filter(([, p]) => p?.volume?.heart && P[p.volume.heart]);
  if (!vols.length) return;
  const V = mesh.vertices, heart = new Map(), lit = new Map(vols);
  for (const [, p] of vols) heart.set(p.volume.heart, null);
  const acc = new Map([...heart.keys()].map((k) => [k, [0, 0, 0, 0]]));
  V.forEach((v, vi) => { const a = acc.get(mesh.provenance[vi].part); if (a) { a[0] += v[0]; a[1] += v[1]; a[2] += v[2]; a[3]++; } });
  for (const [k, a] of acc) if (a[3]) heart.set(k, [a[0] / a[3], a[1] / a[3], a[2] / a[3]]);
  mesh.faces.forEach((t, fi) => {
    const p = lit.get(partOf(mesh, fi)); if (!p) return;
    const c = heart.get(p.volume.heart); if (!c) return;
    const up = p.volume.up ?? VOLUME_UP;
    t.forEach((vi, k) => {
      const d = [V[vi][0] - c[0], V[vi][1] - c[1], V[vi][2] - c[2]], l = Math.hypot(...d) || 1;
      const n = [(d[0] / l) * (1 - up), (d[1] / l) * (1 - up), (d[2] / l) * (1 - up) + up], nl = Math.hypot(...n) || 1;
      out[fi][k] = [n[0] / nl, n[1] / nl, n[2] / nl];
    });
  });
}

/** The weld (see layeredShadingNormals): per-corner normals over `V` (the shown positions), welded by (group, REST
 * position) into FANS — the faces of one bin joined across the edges they share where their faces turn less than the
 * crease — each corner the area-weighted sum of its own fan. */
function weldedNormals(V, F, G, restV, crease, q) {
  const nF = F.length; const pid = new Int32Array(restV.length); const ids = new Map();
  for (let vi = 0; vi < restV.length; vi++) { const p = restV[vi]; const k = `${Math.round(p[0] / q)},${Math.round(p[1] / q)},${Math.round(p[2] / q)}`; let id = ids.get(k); if (id === undefined) ids.set(k, id = ids.size); pid[vi] = id; }
  const gids = new Map(); const fg = new Int32Array(nF);
  for (let fi = 0; fi < nF; fi++) { let id = gids.get(G[fi]); if (id === undefined) gids.set(G[fi], id = gids.size); fg[fi] = id; }
  const fn = new Float64Array(3 * nF), fu = new Float64Array(3 * nF), ok = new Uint8Array(nF);   // unnormalized ⇒ area-weighted sums
  for (let fi = 0; fi < nF; fi++) {
    const t = F[fi], a = V[t[0]], n = cross(sub(V[t[1]], a), sub(V[t[2]], a)), l = len(n);
    fn[3 * fi] = n[0]; fn[3 * fi + 1] = n[1]; fn[3 * fi + 2] = n[2];
    if (l > 1e-300) { ok[fi] = 1; fu[3 * fi] = n[0] / l; fu[3 * fi + 1] = n[1] / l; fu[3 * fi + 2] = n[2] / l; }
  }
  const P = ids.size; const bins = new Map();   // groupId·P + positionId → corner ids (3·fi + k)
  for (let fi = 0; fi < nF; fi++) for (let k = 0; k < 3; k++) { const key = fg[fi] * P + pid[F[fi][k]]; let b = bins.get(key); if (!b) bins.set(key, b = []); b.push(3 * fi + k); }
  // the crease per group: a number for every group, or `{ [group]: degrees, default }` (35 where neither names it)
  const cosOf = (deg) => dmath.cos((deg * Math.PI) / 180), cAll = typeof crease === 'number' ? cosOf(crease) : null;
  const cG = new Float64Array(gids.size); for (const [g, id] of gids) cG[id] = cAll ?? cosOf(Number.isFinite(crease[g]) ? crease[g] : Number.isFinite(crease.default) ? crease.default : 35);
  const out = new Array(nF);
  for (let fi = 0; fi < nF; fi++) out[fi] = [null, null, null];
  const par = [], sum = [];
  for (const [key, bin] of bins) {
    const m = bin.length, c = cG[Math.floor(key / P)]; par.length = m; for (let i = 0; i < m; i++) par[i] = i;
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
      const fi = (bin[i] / 3) | 0, fj = (bin[j] / 3) | 0; let join = fi === fj;
      if (!join && ok[fi] && ok[fj] && fu[3 * fi] * fu[3 * fj] + fu[3 * fi + 1] * fu[3 * fj + 1] + fu[3 * fi + 2] * fu[3 * fj + 2] > c) {
        const ki = bin[i] % 3, kj = bin[j] % 3, ti = F[fi], tj = F[fj];   // a shared edge: one more position in common
        const a1 = pid[ti[(ki + 1) % 3]], a2 = pid[ti[(ki + 2) % 3]], b1 = pid[tj[(kj + 1) % 3]], b2 = pid[tj[(kj + 2) % 3]];
        join = a1 === b1 || a1 === b2 || a2 === b1 || a2 === b2;
      }
      if (join) { const ri = find(i), rj = find(j); if (ri !== rj) par[ri] = rj; }
    }
    // each fan's sum over its DISTINCT faces; a degenerate face's corner takes the whole bin's (unfiltered) sum
    sum.length = 0; const seen = new Map(); const all = [0, 0, 0]; const allSeen = new Set();
    for (let i = 0; i < m; i++) {
      const fi = (bin[i] / 3) | 0, r = find(i); let s = sum[r]; if (!s) sum[r] = s = [0, 0, 0];
      const key = r * nF + fi; if (!seen.has(key)) { seen.set(key, 1); s[0] += fn[3 * fi]; s[1] += fn[3 * fi + 1]; s[2] += fn[3 * fi + 2]; }
      if (!allSeen.has(fi)) { allSeen.add(fi); all[0] += fn[3 * fi]; all[1] += fn[3 * fi + 1]; all[2] += fn[3 * fi + 2]; }
    }
    for (let i = 0; i < m; i++) { const fi = (bin[i] / 3) | 0; out[fi][bin[i] % 3] = unit(ok[fi] ? sum[find(i)] : all); }
  }
  return out;
}

/** The region weight toward the head capsule at a Skin vertex (rest position `p`) of `part`: an elliptical falloff in
 * the frontal (x, z) plane around each eye and the mouth (1 inside, fading to the face's 0.5 over 0.6 radii). */
function regionWeight(part, p, L, floor = 0.5) {
  if (part === 'face') {
    let w = floor;
    for (const e of L.eyes) { const d = dmath.hypot((p[0] - e.c[0]) / (e.r * 1.35), (p[2] - e.c[2]) / (e.r * 1.1)); w = Math.max(w, clamp01(1 - (d - 1) / 0.6)); }
    const m = L.mouth; if (m && m.r > 0) { const d = dmath.hypot((p[0] - m.c[0]) / (m.r * 1.6), (p[2] - m.c[2]) / m.r); w = Math.max(w, clamp01(1 - (d - 1) / 0.6)); }
    return w;
  }
  return /^ear/.test(part) ? 0.3 : 0;   // the ears lean in a little; the neck, the hands and the core keep their weld
}

/** The landmark head's normals blended toward the ELLIPSOID round its cranium and jaw (`ellipsoid`: the weight, 0 none):
 * the light falls across the face as one form instead of facet by facet, the way shipped faces edit their normals toward
 * a sphere (the anime head's capsule proxy is the same idea on its own landmarks). The skin of the cranium and the jaw
 * takes the full weight, the ears half, everything else none; the ellipsoid is the two parts' box at rest, and a posed
 * face carries its rest direction by its own rotation, as the capsule does. No cranium or jaw ⇒ the weld as it was. */
function headEllipsoidNormals(mesh, rest, out, w0, noseKeep = 1, browKeep = 1) {
  const RV = rest.vertices, acc = [0, 0, 0], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; let n = 0;
  const head = (pt) => pt === 'cranium' || pt === 'jaw';
  mesh.faces.forEach((t, fi) => { if (!head(partOf(mesh, fi))) return; for (const vi of t) { const p = RV[vi]; for (let k = 0; k < 3; k++) { acc[k] += p[k]; lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } n++; } });
  if (!n) return out;
  const C = acc.map((x) => x / n), R2 = [0, 1, 2].map((k) => ((hi[k] - lo[k]) / 2) ** 2), posed = rest !== mesh;
  // the NOSE keeps its own normals (`noseKeep`: the weight's share there): round its nostrils and its tip the blend
  // falls to that share, so the nose's sides and wings catch the light the face's sphere would smooth away
  const nosePts = (re) => { const o = []; mesh.provenance.forEach((pv, vi) => { if (re.test(pv.part)) o.push(RV[vi]); }); return o; };
  const nr = nosePts(/^nostrilR$/), nl = nosePts(/^nostrilL$/);
  const nc = noseKeep < 1 && nr.length && nl.length ? [0, 1, 2].map((k) => (nr.reduce((t, p) => t + p[k], 0) / nr.length + nl.reduce((t, p) => t + p[k], 0) / nl.length) / 2) : null;
  const nR = nc ? 1.6 * Math.abs(nr[0][0] - nl[0][0]) : 0;
  // the BROW (`browKeep`, the same share round each eye up to its brow): the ridge over the eye and the socket under it
  // (humanoid-head.js features.ridge) keep their own normals, so the brow shades over the eye
  const eyeC = browKeep < 1 ? [nosePts(/^eyeR$/), nosePts(/^eyeL$/)].filter((a) => a.length).map((a) => [0, 1, 2].map((k) => a.reduce((t, p) => t + p[k], 0) / a.length + (k === 2 ? 0.01 : 0))) : [];
  const ease = (d) => { const t = Math.min(1, Math.max(0, (d - 0.6) / 0.6)); return t * t * (3 - 2 * t); };
  const browAt = (p) => { let k = 1; for (const c of eyeC) k = Math.min(k, browKeep + (1 - browKeep) * ease(Math.hypot((p[0] - c[0]) / 0.03, (p[1] - c[1]) / 0.04, (p[2] - c[2]) / 0.026))); return k; };
  const keepAt = (p) => { const b = eyeC.length ? browAt(p) : 1; if (!nc) return b; const d = Math.hypot(p[0] - nc[0], (p[1] - nc[1]) * 0.7, (p[2] - nc[2]) * 0.6) / nR; return Math.min(b, noseKeep + (1 - noseKeep) * ease(d)); };
  mesh.faces.forEach((t, fi) => {
    const pt = partOf(mesh, fi), w = head(pt) && mesh.groups[fi] === 'Skin' ? w0 : /^ear/.test(pt) ? w0 / 2 : 0; if (!w) return;
    let fr = null;
    t.forEach((vi, k) => {
      const p = RV[vi]; let s = unit([(p[0] - C[0]) / R2[0], (p[1] - C[1]) / R2[1], (p[2] - C[2]) / R2[2]]);
      if (posed) { if (!fr) fr = [triFrame(RV, t), triFrame(mesh.vertices, t)]; const [R0, R1] = fr; if (!R0 || !R1) return;
        const co = [dot(R0[0], s), dot(R0[1], s), dot(R0[2], s)]; s = [0, 1, 2].map((q) => co[0] * R1[0][q] + co[1] * R1[1][q] + co[2] * R1[2][q]); }
      const wk = w * keepAt(p), nn = out[fi][k]; out[fi][k] = unit([nn[0] * (1 - wk) + s[0] * wk, nn[1] * (1 - wk) + s[1] * wk, nn[2] * (1 - wk) + s[2] * wk]);
    });
  });
  return out;
}

/** The crease a hero under the STUDIO light is shaded smoothly at (world-kinds.js): the skin blends across edges up to
 * 70° (the face one form, the torso and the limbs muscle, not a grid), every other group at 35° (a hair lock, a cloth
 * edge and the swimsuit keep their edges), and CLOTH (`$cloth`: a garment part's faces, body-garment.js, and the faces a
 * second skin painted, body-paint.js) at 70° like the skin it lies on, so a shirt reads as one draped form and a boot's
 * sole edge, a right angle, stays sharp. No head proxy: that belongs to the anime head's step. */
export const STUDIO_SMOOTH_CREASE = deepFreeze({ Skin: 70, $cloth: 70, default: 35 });
/** The cloth faces of a mesh by its recipe: every face of a part marked `garment`, and on a part marked `painted` (the
 * groups its paint laid) each face in one of those groups; null when the recipe marks none */
function clothFaces(mesh, recipe) {
  const P = recipe.parts || {}; if (!Object.values(P).some((p) => p && (p.garment || p.painted))) return null;
  return mesh.faces.map((_, fi) => { const p = P[partOf(mesh, fi)]; return !!p && (!!p.garment || (Array.isArray(p.painted) && p.painted.includes(mesh.groups[fi]))); });
}
/**
 * Per-face-corner shading normals `[fi][k] → [x, y, z]` (unit length), shaped like `mesh.faces`.
 *   crease   degrees: two faces of one weld bin join the same smooth FAN across an edge they share when their faces
 *            turn less than this (default 35: dot > 0.82, the limit the anime head's source smooths at), or per palette
 *            group `{ [group]: degrees, default }` (a group neither names takes 35); each corner
 *            takes its fan's area-weighted sum, so the two faces across a smooth edge read the SAME normal at both of
 *            its ends (the step then crosses that edge at one point) and a crease edge stays sharp
 *   quantum  the weld's position quantum in metres (default 1e-4)
 *   proxy    the anime head's Skin proxy (default: on when the recipe wears the anime face shell and cranium core)
 *   rest     the unposed mesh (same topology): the weld keys, the proxy's axis and its region weights read it; default
 *            the mesh itself. Pass the rest mesh when `mesh` is posed, so the weld and the weights follow their
 *            vertices (a quantised weld of posed positions would regroup near-coincident corners); the proxy's
 *            direction is carried from rest onto each posed face by that face's own rest → posed rotation.
 *   rigid    parts (a Set of names) whose corners take the REST mesh's normals outright: a part riding one bone (the
 *            head) is then lit in its OWN frame, so a stand that turns or nods the head leaves its shadow shapes as
 *            designed at rest (the light turns with the head) and the rig pack's rigidly carried colours agree.
 * The head proxy: the face's Skin blended toward a vertical CAPSULE (the cranium core's centroid straight down to the
 * mouth's height) by a region weight — 1 around the eyes and the mouth, 0.5 over the rest of the face, 0.3 on the
 * ears, 0 on the neck and body — so the eye and mouth band shade as one rounded form with level normals, and the
 * chin and the jaw's underside roll into shade below it; and the neck's Skin blended toward a cylinder about its own
 * axis (NECK_WEIGHT), so its prism facets shade as one round column. A degenerate face takes its weld's unfiltered sum
 * (or +z when that is zero too), so every entry is unit length.
 */
export function layeredShadingNormals(mesh, recipe = {}, { crease = 35, quantum = 1e-4, proxy = wearsAnimeFace(recipe, mesh), rest = mesh, rigid = null, ellipsoid = 0, face = mesh.parts?.face?.softContour || mesh.parts?.face?.paint?.cel ? 0.83 : 0.5 } = {}) {   // `ellipsoid`: a weight, or { w, nose } (headEllipsoidNormals); `face`: the anime face's floor toward its capsule (regionWeight)
  if (rigid && rigid.size && rest !== mesh) {
    const own = layeredShadingNormals(mesh, recipe, { crease, quantum, proxy, rest, ellipsoid, face }), still = layeredShadingNormals(rest, recipe, { crease, quantum, proxy, ellipsoid, face });
    return own.map((f, fi) => (rigid.has(partOf(mesh, fi)) ? still[fi] : f));
  }
  const V = mesh.vertices, F = mesh.faces, G = mesh.groups;
  // cloth takes the crease `$cloth` names: its faces weld in groups of their own (a garment's Top apart from a painted
  // body's Top), each at that crease; a crease without `$cloth`, or a recipe with no cloth, welds as before
  const cloth = crease && typeof crease === 'object' && Number.isFinite(crease.$cloth) ? clothFaces(mesh, recipe) : null;
  const GW = cloth ? G.map((g, fi) => (cloth[fi] ? `$cloth:${g}` : g)) : G;
  const CW = cloth ? { ...crease, ...Object.fromEntries([...new Set(GW.filter((g) => g.startsWith('$cloth:')))].map((g) => [g, crease.$cloth])) } : crease;
  // the weld is topology: keyed on the REST positions, so a posed mesh welds exactly the corners its rest welds
  const out = weldedNormals(V, F, GW, rest.vertices, CW, quantum);
  authoredNormals(mesh, rest, out);
  volumeNormals(mesh, recipe, out);
  if (recipe?.parts?.torso?.jointRadius) blendJointNormals(mesh, out, recipe.parts.torso.jointRadius);
  if (recipe.rig?.directionalBlades && recipe.rig.joints?.shoulderR?.at) blendShoulderNormals(mesh, rest, out, recipe.rig.joints.shoulderR.at);
  if (mesh.lumbarNormals) F.forEach((tri, fi) => tri.forEach((vi, k) => {
    const target = mesh.lumbarNormals.get(vi);
    if (target) out[fi][k] = unit(out[fi][k].map((x, j) => x + target[3] * (target[j] - x)));
  }));
  const ew = typeof ellipsoid === 'object' && ellipsoid ? ellipsoid.w : ellipsoid;
  if (!proxy && ew > 0) return headEllipsoidNormals(mesh, rest, out, ew, ellipsoid?.nose ?? 1, ellipsoid?.brow ?? 1);
  if (!proxy) return out;
  const L = headProxyLandmarks(rest); if (!L) return out;
  const C = L.centre, zLo = L.bottom; const wOf = new Map(); const RV = rest.vertices; const posed = rest !== mesh; const NA = L.neck && neckAxis(V, L.neck);
  // the painted face's nose wedge (anime-nose.js, the face part's `paint.noseKeep` by vertex): it keeps its own normal by
  // that much, so the nose's sides take the light and the shade; absent, the proxy as it was
  const noseKeep = mesh.parts?.face?.paint?.noseKeep ?? null;
  F.forEach((t, fi) => {
    if (G[fi] !== 'Skin') return;
    const part = partOf(mesh, fi); let fr = null;
    t.forEach((vi, k) => {
      if (part === 'neck') {   // off the neck's own axis, on the shown positions (per vertex: continuous across its faces)
        if (!NA) return; const p = V[vi], { a, d, len: l } = NA; const u = Math.min(l, Math.max(0, dot(sub(p, a), d)));
        const s = unit(sub(p, [a[0] + d[0] * u, a[1] + d[1] * u, a[2] + d[2] * u])), n = out[fi][k], w = NECK_WEIGHT;
        out[fi][k] = unit([n[0] * (1 - w) + s[0] * w, n[1] * (1 - w) + s[1] * w, n[2] * (1 - w) + s[2] * w]); return;
      }
      let w = wOf.get(vi); if (w === undefined) { w = regionWeight(part, RV[vi], L, face); const k = noseKeep && part === 'face' ? noseKeep[mesh.pointIds?.[vi]?.slice(5)] : 0; if (k) w *= 1 - k; wOf.set(vi, w); }
      if (!(w > 0)) return;
      const p = RV[vi]; let s = unit(sub(p, [C[0], C[1], p[2] > C[2] ? C[2] : p[2] < zLo ? zLo : p[2]]));   // off the capsule's axis, at rest
      if (posed) {   // carried onto the posed face by its own rest → posed rotation (exact for a face riding one bone)
        if (!fr) fr = [triFrame(RV, t), triFrame(V, t)];
        const [R0, R1] = fr; if (!R0 || !R1) return;
        const co = [dot(R0[0], s), dot(R0[1], s), dot(R0[2], s)];
        s = [co[0] * R1[0][0] + co[1] * R1[1][0] + co[2] * R1[2][0], co[0] * R1[0][1] + co[1] * R1[1][1] + co[2] * R1[2][1], co[0] * R1[0][2] + co[1] * R1[1][2] + co[2] * R1[2][2]];
      }
      const n = out[fi][k];
      out[fi][k] = unit([n[0] * (1 - w) + s[0] * w, n[1] * (1 - w) + s[1] * w, n[2] * (1 - w) + s[2] * w]);
    });
  });
  return out;
}

// ─── the crisp step: a conforming iso-split ─────────────────────────────────
const SNAP_M = 1e-6;     // metres: a crossing this close to an edge's end IS that end, and two crossings this close on
                         // one edge are ONE point (faces across a crease edge compute their own; a hair apart they would
                         // leave a sliver thinner than AREA2 between them, dropped, and the part open)
const AREA2 = 1e-14;     // twice a piece's area at or below this is no piece (layeredFaces' degenerate rule)
/** THE HAIR'S TOP PLANES (under the anime head): a hair corner's N·L gains this share of its shading normal's upward
 * component — the planes on top of the mass take the light from above as well as the key's, so the crown and the upper
 * back still read lit from behind and above (the rear three-quarter camera) while the undersides and the hanging back
 * keep the key's shade shapes */
const HAIR_TOP_PLANES = 0.8;

/** The shade swatch of `group` over `hex`: the light's explicit swatch, else the derived one (derivedShade). */
function shadeFill(light, group, hex) {
  const own = light.shade?.[group]; if (own) return own;
  return derivedShade(group, hex);
}
/** a point inside a triangle by its corners' weights `[[vi, w] ×3]`, seated by `dz` (one arithmetic for the split and for
 * piecesAt, so re-placing on the same mesh is exact) */
function baryPoint(V, bary, dz) {
  let x = 0, y = 0, z = 0;
  for (const [vi, w] of bary) { x += V[vi][0] * w; y += V[vi][1] * w; z += V[vi][2] * w; }
  return [x, y, z + dz];
}
/** the parts a highlight's `parts` word keeps */
const HIGHLIGHT_PARTS_RE = { fringe: /^hair(Form)?Fringe/ };
/** The highlight's band frame on the REST mesh: the skull crown and the menton as the top and bottom of the `face` part's
 * Skin (the anime head's face shell), else of the group's own faces; `{ top, H, axis }` in metres (`axis` the centre of
 * that shell's or group's box across x and y: the head's vertical axis), or null. */
function bandFrame(rest, group) {
  const box = () => ({ z: [Infinity, -Infinity], x: [Infinity, -Infinity], y: [Infinity, -Infinity] });
  const face = box(), own = box();
  const add = (b, p) => { for (const [k, i] of [['x', 0], ['y', 1], ['z', 2]]) { if (p[i] < b[k][0]) b[k][0] = p[i]; if (p[i] > b[k][1]) b[k][1] = p[i]; } };
  rest.faces.forEach((t, fi) => {
    const part = partOf(rest, fi), g = rest.groups[fi];
    if (part === 'face' && g === 'Skin') for (const vi of t) add(face, rest.vertices[vi]);
    else if (g === group) for (const vi of t) add(own, rest.vertices[vi]);
  });
  const of = (b) => ({ top: b.z[1], H: b.z[1] - b.z[0], axis: [(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2] });
  if (face.z[1] > face.z[0]) return { ...of(face), span: (own.z[1] - own.z[0]) / (face.z[1] - face.z[0]) };
  return own.z[1] > own.z[0] ? of(own) : null;
}

/** twice the signed area of (a, b, c) along the unit normal n */
const orient2 = (a, b, c, n) => dot(cross(sub(b, a), sub(c, a)), n);
/** w strictly inside segment a–c (collinear within a relative tolerance) */
function onSegment(w, a, c) {
  const e = sub(c, a), d = sub(w, a), ee = dot(e, e); if (!(ee > 0)) return false;
  const t = dot(d, e); if (!(t > 0 && t < ee)) return false;
  return len(cross(e, d)) <= 1e-9 * ee;
}

/** Triangulate a convex ring of point refs (`{ p }`, the parent's winding, collinear boundary points allowed) into
 * triangles that use EVERY ring point: ear clipping that skips degenerate ears and ears whose diagonal would run
 * over another ring point. Winding follows the ring. */
function triangulate(ring, n) {
  let R = ring.filter((r, i) => r !== ring[(i + 1) % ring.length]);
  const tris = [];
  while (R.length > 3) {
    let cut = -1;
    for (let i = 0; i < R.length && cut < 0; i++) {
      const a = R[(i + R.length - 1) % R.length], b = R[i], c = R[(i + 1) % R.length];
      if (!(orient2(a.p, b.p, c.p, n) > AREA2)) continue;
      if (R.some((w) => w !== a && w !== b && w !== c && onSegment(w.p, a.p, c.p))) continue;
      cut = i; tris.push([a, b, c]);
    }
    if (cut < 0) break;
    R = R.filter((_, j) => j !== cut);
  }
  if (R.length === 3) { if (orient2(R[0].p, R[1].p, R[2].p, n) > AREA2) tris.push(R); }
  else if (R.length > 3) {   // numerically stuck (never seen): fan from the centroid, which is inside a convex ring
    const m = R.reduce((s, r) => [s[0] + r.p[0] / R.length, s[1] + r.p[1] / R.length, s[2] + r.p[2] / R.length], [0, 0, 0]); const ctr = { p: m, mix: [...R] };
    R.forEach((r, i) => { const s = R[(i + 1) % R.length]; if (orient2(r.p, s.p, m, n) > AREA2) tris.push([r, s, ctr]); });
  }
  return tris;
}
const ringArea2 = (R, n) => { let s = 0; for (let i = 1; i + 1 < R.length; i++) s += orient2(R[0].p, R[i].p, R[i + 1].p, n); return s; };

/**
 * The character light's step over a compiled mesh, as PIECES: `[{ fi, refs: [r, r, r], fill, outNormal, part, mark }]`
 * in emission order (mesh face order; a face's pieces in ring order). A ref is one corner, `{ p }` seated by `dz`,
 * plus where it comes from — `{ vi }` a mesh vertex, `{ a, b, s }` the crossing on edge a → b (a < b) at fraction
 * s, `{ bary: [[vi, w] ×3] }` a point inside the parent triangle by its corners' weights (where the highlight's line
 * crosses the step's), or `{ mix: [refs] }` the centroid of a ring (the never-seen numeric fallback) — so a caller
 * carrying per-vertex data (the rig pack's joints and weights) interpolates it the way the position was. The step:
 *   • a group in `light.unlit` keeps its base colour, is never split, and is a `mark` (a drawn feature — the eye
 *     lenses, the strokes, the mouth interior — so the outline hull skips it);
 *   • any other group steps on `light.thresholds[group] ?? light.threshold`: a corner is lit when N·L exceeds it;
 *     all lit → the base swatch, none lit → the shade swatch (`light.shade[group]`, else derivedShade of the base);
 *   • a straddling triangle splits along its iso-line into a lit piece and a shade piece;
 *   • THE HIGHLIGHT (`light.highlight[group]`, a third tone): the LIT side of a face is split again along a second
 *     iso-line, s = 0 of a scalar read at the face's corners (N·L against the rule's threshold, and the corner's REST
 *     position: u its height across the rule's band — a share of the head's height below the skull crown, bandFrame — so
 *     the band rides the head), the s > 0 side filled `palette['<group>Highlight']` else derivedHighlight of the base (a
 *     base too light for a lighter tone keeps one tone). `ring`: s = min(N·L − threshold, 1 − (u / w)²), w = cos(Δ)^(falloff
 *     / 2) with Δ the turn about the head's vertical axis from the key's azimuth (0 past a quarter turn): a crescent whose
 *     edges follow the position, smooth across a lock's facets; `streak`: s = N·L − threshold inside the band (|u| ≤ 1),
 *     else −1; `gloss`: s = N·L − threshold everywhere (no band: the plastic hot spot). Conforming like
 *     the step: its crossings on a face's edges (where the lit part of the edge meets s = 0) are registered on the edge,
 *     and where the two lines cross inside a triangle the point is a `bary` ref shared by the lit and the shade side;
 *   • THE NECK OCCLUSION RULE: on a mesh wearing the anime head (its face shell over a cranium core), every face of the
 *     part `neck` takes the shade swatch, never split — the neck under the head is always in the head's shadow, so the
 *     lit jaw reads against it at any key. On the structured core (a `pelvis` part), whose neck rises out of the chest
 *     (hero-form.js NECK_ROOT), the shadow is the JAW'S: a neck corner is in it above its lower edge (NECK_JAW_SHADOW: a
 *     V from the sides down toward the sternal notch; on the REST mesh, so it stays on the neck as the head turns) and
 *     under it the neck steps by N·L as any part, its edge a smooth line across the faces
 *     (whole, its shade's bottom was the neck's seam on the chest: a flat-bottomed block, a dark tube behind). Derived
 *     here, at read time (nothing stored, no palette group of its own), so the static faces and the rig pack, which
 *     share these pieces, agree;
 *   • THE HAIR'S TOP PLANES: on the same mesh, a Hair corner's N·L gains HAIR_TOP_PLANES × its normal's upward share
 *     (the planes on top of the mass lit from above too), derived the same way.
 * Colour is `palette[group]` → the part's tint → neutral grey (layeredFaces' lookup); a degenerate triangle (twice its
 * area ≤ 1e-14 once seated) has no piece. Every piece keeps its parent's winding and `outNormal` (the ink and the
 * winding read it). A face whose edge carries a neighbour's crossing point takes that point as a vertex (the
 * conforming rule), so a piece may be one of several triangles; an unsplit face whose edges carry none is the exact
 * parent triangle.
 * `normals`: per-face-corner normals (layeredShadingNormals); computed from the mesh alone when absent. `rest`: the rest
 * mesh (same topology) the highlight's band is read on; the mesh itself when absent. A light without `highlight` never
 * reads it, so its pieces are exactly the two-tone step's. `neckShade`, `hairTop`: the two anime-head rules, on by
 * default exactly when the mesh wears the anime head (a review renderer turns one off to show a figure without it).
 */
/** the jaw's shadow on the structured neck (THE NECK OCCLUSION RULE): its lower edge `front` (m) under the chin at the
 * front, `side` under it at the sides, between them by the cosine of the turn from the front: a V toward the sternal
 * notch, as the neck's front muscles carry the shade down to it (a band just under the chin hid behind the jaw: the
 * neck read lit); `k` the scalar's slope (per m), so the step's crossing falls on the line */
const NECK_JAW_SHADOW = Object.freeze({ front: 0.06, side: 0.03, k: 40 });
/** the soft edge's band, a fill no palette has (resolved to graded corners at emission) */
const BAND = '#band';
const linC = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), srgbC = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** `a` toward `b` by `k` in linear light, as hex */
function mixLinear(a, b, k) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.map((x, i) => 255 * srgbC(linC(x / 255) + (linC(B[i] / 255) - linC(x / 255)) * k)));
}
const tintMean = (hex, tt) => { const m = [0, 1, 2].map((c) => (tt[0][c] + tt[1][c] + tt[2][c]) / 3), c = hexToRgb(hex); return rgbToHex(c.map((x, k) => Math.max(0, Math.min(255, x * m[k])))); };
// Paint-mode cel boundaries in fractions of rest head height. Positive
// distance is lit. Feed them through the same splitter as the normal ramp.
function paintedFaceLight(rest, key) {
  const frame = bandFrame(rest, 'Skin');
  if (!frame || key[1] <= 0) return null;
  const { H, axis, top } = frame;
  const cel = rest.parts.face.paint?.cel;
  const lateral = clamp01(Math.abs(key[0]) * 2), overhead = clamp01(key[2] * 2);
  const side = key[0] < 0 ? -1 : 1;
  // Project just the lower silhouette of the front locks. A bounded
  // stand-off keeps a grazing key from sweeping the fringe over the eyes.
  const bins = 256, fringe = new Float64Array(bins).fill(Infinity);
  const column = (p) => ((p[0] - axis[0]) / H - 0.048 * key[0] + 0.5) * bins;
  const level = (p) => 1 + (p[2] - top) / H;
  let tip = null;
  rest.faces.forEach((tri, fi) => {
    const part = partOf(rest, fi);
    if (part === 'face') for (const vi of tri) {
      const p = rest.vertices[vi];
      if (level(p) > 0.2 && level(p) < 0.37 && (!tip || p[1] > tip[1])) tip = p;
    }
    if (!overhead || !HIGHLIGHT_PARTS_RE.fringe.test(part)) return;
    for (let j = 0; j < 3; j++) {
      const a = rest.vertices[tri[j]], b = rest.vertices[tri[(j + 1) % 3]];
      const x0 = column(a), x1 = column(b), z0 = level(a), z1 = level(b);
      const end = Math.min(bins, Math.max(x0, x1));
      for (let i = Math.max(0, Math.ceil(Math.min(x0, x1))); i < end; i++) {
        fringe[i] = Math.min(fringe[i], z0 + (z1 - z0) * (i - x0) / (x1 - x0));
      }
    }
  });
  const tipZ = tip ? level(tip) : 0.29;
  // The painted mark stays at the tip. The bridge plane follows the key.
  const profile = rest.parts.face.paint?.layers?.find(l => l.kind === 'noseUnder')?.profile;
  const slope = { button: 1.2, blade: 0.65, wedge: 0.23, roman: 0.16 }[profile] ?? 0.48;
  const soften = { button: 0.017, blade: 0.009 }[profile] ?? 0;
  const cache = new Map();
  return (vi) => {
    if (cache.has(vi)) return cache.get(vi);
    const p = rest.vertices[vi], x = (p[0] - axis[0]) / H * side, z = level(p);
    const edge = fringe[Math.round((0.5 + (p[0] - axis[0]) / H) * bins)] ?? Infinity;
    const bang = Math.max(edge - 0.055 * key[2] - z, 0.415 - z);
    // Keep the temple step outside the painted eye, then bend inward
    // below the socket. Let the key-facing jaw keep its base tone.
    const socket = clamp01((z - 0.335) / 0.066);
    const cheek = (cel ? 0.392 : 0.36) - 0.145 * lateral + x + 1.45 * (z - 0.325) ** 2
      + 0.065 * socket * socket * (3 - 2 * socket);
    const jaw = z - (0.025 + 2.45 * x * x - 0.25 * x * lateral) * overhead + 0.02 * (1 - overhead);
    const dy = z - tipZ + 0.015;
    const nose = Math.max(0.015 * (1 - lateral) - 0.011 - dy,
      Math.abs(x + 0.015 * lateral) + slope * Math.max(0, dy) + 0.008 - 0.026 * lateral + soften);
    const distance = Math.max(0.18 - (p[1] - axis[1]) / H, Math.min(bang, cheek, jaw, nose));
    cache.set(vi, distance);
    return distance;
  };
}

export function characterLitPieces(mesh, { light = ANIME_CHARACTER_LIGHT, normals = null, palette = null, dz = 0, rest = mesh, neckShade = wearsAnimeFace(null, mesh), hairTop = wearsAnimeFace(null, mesh), glows = null, tint = null } = {}) {
  const N = normals || layeredShadingNormals(mesh);
  const pal = palette && typeof palette === 'object' ? palette : {};
  const glow = new Set(Array.isArray(glows) ? glows : []);   // the recipe's emissive groups: full-bright, never split (still inked)
  const Lv = light.toLight; const unlit = new Set(light.unlit || []); const thresholds = light.thresholds || {}; const t0 = Number.isFinite(light.threshold) ? light.threshold : 0;
  // THE SOFT EDGE (`light.soft`, the painterly look): a group with no highlight and no strands steps over a BAND of that
  // width in N·L about its threshold instead of on one line: the band's two edges are cut as the highlight's line is
  // (conforming), and its pieces carry their corners' colours graded from the shade to the base by N·L (`soft`)
  const SOFT = Number.isFinite(light.soft) && light.soft > 0 ? light.soft : 0;
  const facePaint = rest.parts?.face?.paint;
  const faceLight = (facePaint || (light.bounce && rest.parts?.face?.softContour)) && SOFT && !unlit.has('Skin') &&
    (rest.parts.face.softContour || facePaint?.cel)
    ? paintedFaceLight(rest, Lv) : null;
  const neckInShade = !!neckShade, top = hairTop ? HAIR_TOP_PLANES : 0;   // THE NECK OCCLUSION RULE, THE HAIR'S TOP PLANES (see above)
  // the jaw line on the structured core's neck (rest positions): the neck's axis, the chin (the face shell's lowest
  // point in front of it), each neck corner's height over the line
  const jaw = neckInShade && rest.parts?.pelvis ? (() => {
    const nv = new Set(), fv = []; rest.faces.forEach((t, fi) => { const pn = partOf(rest, fi); if (pn === 'neck') t.forEach((v) => nv.add(v)); else if (pn === 'face') fv.push(...t); });
    if (!nv.size || !fv.length) return null;
    let ay = 0; for (const v of nv) ay += rest.vertices[v][1]; ay /= nv.size;
    let chin = Infinity; for (const v of fv) { const p = rest.vertices[v]; if (p[1] > ay) chin = Math.min(chin, p[2]); }
    if (!Number.isFinite(chin)) return null;
    return (vi) => { const p = rest.vertices[vi], fy = p[1] - ay, c = fy / (Math.hypot(p[0], fy) || 1); const J = NECK_JAW_SHADOW; return chin - (J.side + (J.front - J.side) * Math.max(0, c)) - p[2]; };
  })() : null;
  // the seat's panels (seat-panels.js, rest positions): the thong's back and the speedo's leg line in the swimsuit's
  // tones, its crease and the bare seat's cleft in a darker shade
  const panels = seatPanels(rest);
  // the swimsuit's tones: the first Swim face's fill and shade
  const swim = panels ? (() => { const fi = mesh.groups.indexOf('Swim'); if (fi < 0) return null; const h = faceHex(pal, 'Swim', mesh.parts[partOf(mesh, fi)]); return { hex: h, shade: shadeFill(light, 'Swim', h) }; })() : null;
  const VREF = mesh.vertices.map((v, vi) => ({ p: [v[0], v[1], v[2] + dz], vi }));
  const nV = mesh.vertices.length; const edges = new Map();   // min·nV + max → [{ s, p, a, b }] along min → max
  const shadeCache = new Map();
  // the highlight rules by group (only a light that has them reads the rest mesh)
  const HI = new Map();
  if (light.highlight && typeof light.highlight === 'object') for (const [g, R] of Object.entries(light.highlight)) {
    if (!R || typeof R !== 'object') continue;
    const frame = bandFrame(rest, g); if (!frame) continue;
    const [b0, b1] = R.band, zc = frame.top - frame.H * (b0 + b1) / 2, hw = frame.H * (b1 - b0) / 2;
    HI.set(g, { R, zc, hw, span: frame.span, axis: frame.axis, key: dmath.atan2(Lv[0], Lv[1]), parts: R.parts ? HIGHLIGHT_PARTS_RE[R.parts] : null, colours: new Map() });
  }
  // THE STRANDS by group (toon.light.strands): each line's azimuth about the head's axis (spaced a little unevenly, by a
  // fixed sine) and its top (staggered across `reach`), read on the rest mesh as the highlight is
  const ST = new Map();
  if (light.strands && typeof light.strands === 'object') for (const [g, R] of Object.entries(light.strands)) {
    if (!R || typeof R !== 'object') continue;
    const frame = bandFrame(rest, g); if (!frame) continue;
    const lines = Array.from({ length: R.count }, (_, k) => ({ az: 2 * Math.PI * (k + 0.3 * dmath.sin(k * 2.39996)) / R.count, top: frame.top - frame.H * (R.reach[0] + (R.reach[1] - R.reach[0]) * (0.5 + 0.5 * dmath.sin(k * 1.7 + 0.4))) }));
    ST.set(g, { R, axis: frame.axis, lines, floor: frame.top - frame.H * R.below });
  }
  const wrapPi = (a) => { let x = a % (2 * Math.PI); if (x > Math.PI) x -= 2 * Math.PI; if (x <= -Math.PI) x += 2 * Math.PI; return x; };
  // a face's strand band, or null: the line nearest its centre's azimuth, cut by three planes on its corners (the arc
  // either side of the line within half the width, under the line's top), live when no plane holds every corner outside
  const strandSets = (S, tri) => {
    const P = tri.map((vi) => rest.vertices[vi]), az = P.map((p) => dmath.atan2(p[0] - S.axis[0], p[1] - S.axis[1])), r = P.map((p) => dmath.hypot(p[0] - S.axis[0], p[1] - S.axis[1]));
    if (r.some((x) => x < 1e-4)) return null;
    const c = dmath.atan2(P.reduce((a, p) => a + p[0] - S.axis[0], 0), P.reduce((a, p) => a + p[1] - S.axis[1], 0));
    let best = null, bd = Infinity; for (const L of S.lines) { const dd = Math.abs(wrapPi(c - L.az)); if (dd < bd) { bd = dd; best = L; } }
    const arc = az.map((a, j) => r[j] * wrapPi(a - best.az)); if (az.some((a) => Math.abs(wrapPi(a - best.az)) > 1)) return null;
    const hw = S.R.width / 2, planes = [arc.map((x) => x - hw), arc.map((x) => -x - hw), P.map((p) => p[2] - best.top), P.map((p) => S.floor - p[2])];
    return planes.every((pl) => pl.some((x) => x <= 0)) ? [planes] : null;
  };
  // the own tone darkened as a painter darkens it: the same hue, its lightness times `k`, its saturation lifted (a
  // straight RGB product greys a warm tone toward olive)
  const darker = (h, k) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
    const s0 = dd === 0 ? 0 : dd / (1 - Math.abs(2 * l - 1)), hu = dd === 0 ? 0 : mx === r ? ((g - b) / dd + 6) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
    const L = l * k, Sa = Math.min(1, s0 * (1 + 0.2 * (1 - k))), C = (1 - Math.abs(2 * L - 1)) * Sa, X = C * (1 - Math.abs((hu % 2) - 1)), m = L - C / 2;
    const [r1, g1, b1] = hu < 1 ? [C, X, 0] : hu < 2 ? [X, C, 0] : hu < 3 ? [0, C, X] : hu < 4 ? [0, X, C] : hu < 5 ? [X, 0, C] : [C, 0, X];
    return `#${[r1, g1, b1].map((x) => Math.round(Math.min(1, Math.max(0, x + m)) * 255).toString(16).padStart(2, '0')).join('')}`;
  };
  // Separate overlapping locks with a small value shift. Compute once per
  // part and palette entry, without adding a cut or another material group.
  // The light can cross a worker boundary, so compare its values rather
  // than relying on the identity of the frozen rule.
  const hair = HI.get('Hair'), rule = hair?.R, preset = rule?.threshold === SATIN_HAIR.Hair.threshold ? SATIN_HAIR.Hair : SOFT_HAIR.Hair;
  const softLocks = rule?.kind === preset.kind && (rest.parts?.face?.softContour || hasHairCrests(rest.parts)) &&
    rule.threshold === preset.threshold && rule.falloff === preset.falloff &&
    rule.band[0] === preset.band[0] && rule.band[1] === preset.band[1] && !rule.parts;
  const satin = softLocks && preset === SATIN_HAIR.Hair;

  // Sample the rest silhouette once so moving the head cannot pulse the
  // band width. An authored pair retains its original colour treatment.
  const automatic = satin && pal.Hair && !tint && !unlit.has('Hair') && !glow.has('Hair')
    && !(light.shade?.Hair && (pal.HairHighlight || rule.colour));
  const tones = automatic ? satinHairTones(pal.Hair, hair.span) : null;
  const bandWidth = tones && !pal.HairHighlight && !rule.colour ? tones.width : 1;
  const lockTones = new Map();
  const lockTone = (part, base) => {
    const key = part + '|' + base;
    if (!lockTones.has(key)) {
      const depth = rest.parts[part]?.hairBlend ? 1 - 0.18 * rest.parts[part].hairBlend
        : satin && rest.parts[part]?.hairCrest && /^hair(?:Crown[LR][34]|Temple[LR][45])$/.test(part) ? 0.92
        : /^hair(?:Fringe(?:8|9|10)|Temple[LR]3)$/.test(part) ? 0.86
        : /^hair(?:Cap|Back|FormBack)/.test(part) ? 0.82
        : /^hair(?:FormSide|Temple|Sideburn)/.test(part) ? 0.91
        : /^hair(?:FormFringe[LR]|Fringe[1357])$/.test(part) ? 0.925 : 1;
      lockTones.set(key, depth === 1 ? base : darker(base, depth));
    }
    return lockTones.get(key);
  };
  // the highlight's scalar at a corner: N·L `d` and its REST position `p`. The ring's edges come from the position alone —
  // the height across the band, its half-height narrowed by cos(Δ)^(falloff / 2), Δ the turn about the head's axis from
  // the key's azimuth (a crescent, widest facing the key, gone a quarter turn either side) — so an edge runs as a smooth
  // arc across a lock, never toothed by its facets' N·L, which only cuts it where N·L falls under the rule's threshold
  const hiOf = (H, d, p) => {
    let u = (p[2] - H.zc) / H.hw;
    if (H.R.kind === 'gloss') return d - H.R.threshold;
    if (H.R.kind === 'streak') return Math.abs(u) <= 1 ? d - H.R.threshold : -1;
    const turn = dmath.atan2(p[0] - H.axis[0], p[1] - H.axis[1]) - H.key, c = dmath.cos(turn), w = c > 0 ? dmath.pow(c, (H.R.falloff ?? 1) / 2) : 0;
    if (softLocks && H === hair) {
      // Vary the height and taper around the rest head so the marks follow
      // the locks through a turn, with one scalar per shared vertex.
      const a = turn + H.key;
      if (satin) {
        // Sweep across the crown. A wider lobe rolls into a short,
        // pointed glint on the far side of each lock.
        const wave = 0.36 * dmath.sin(3 * a) + 0.16 * dmath.cos(7 * a);
        const width = 0.61 + 0.28 * dmath.cos(9 * a) + 0.11 * dmath.sin(19 * a);
        return Math.min(d - H.R.threshold, w * width * bandWidth - Math.abs(u + wave));
      }
      u = (u + 0.26 * dmath.sin(5 * a) + 0.07 * dmath.sin(12 * a)) / (0.60 + 0.39 * dmath.cos(14 * a) + 0.13 * dmath.sin(27 * a));
    }
    return w > 1e-6 ? Math.min(d - H.R.threshold, 1 - (u / w) ** 2) : -1;
  };
  // a crossing on edge u–v at d = t, computed along the canonical direction (lower index first) so both faces of a
  // shared edge get the bitwise-same point from the same corner values; registered unless it snaps to an end, and
  // MERGED with a point already registered within SNAP_M on the same edge (the other face's, across a crease)
  const crossing = (u, v, du, dv, t) => {
    const [a, b, da, db] = u < v ? [u, v, du, dv] : [v, u, dv, du];
    return edgeAt(a, b, clamp01((t - da) / (db - da)));
  };
  // the point at `s` along edge a → b (a < b): an end, a point already registered there, or a new one
  const edgeAt = (a, b, s) => {
    const pa = VREF[a].p, pb = VREF[b].p; const el = dmath.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
    if (s * el <= SNAP_M) return VREF[a]; if ((1 - s) * el <= SNAP_M) return VREF[b];
    const key = a * nV + b; let list = edges.get(key); if (!list) edges.set(key, list = []);
    for (const e of list) if (Math.abs(e.s - s) * el <= SNAP_M) return e;
    const e = { s, p: [pa[0] + (pb[0] - pa[0]) * s, pa[1] + (pb[1] - pa[1]) * s, pa[2] + (pb[2] - pa[2]) * s], a, b };
    list.push(e); return e;
  };
  // a ref's barycentric weights over the face's corners `tri` (a vertex, a crossing on one of its edges, or a bary)
  const baryOf = (tri, r) => {
    if (r.bary) return tri.map((vi) => r.bary.find(([x]) => x === vi)?.[1] ?? 0);
    if (r.vi !== undefined) return tri.map((vi) => (vi === r.vi ? 1 : 0));
    return tri.map((vi) => (vi === r.a ? 1 - r.s : vi === r.b ? r.s : 0));
  };
  // a point with a barycentric weight exactly 0 lies on the face's edge between the other two corners: its ref there
  const onEdge = (tri, w) => {
    const z = w.indexOf(0); if (z < 0) return null;
    const i = (z + 1) % 3, j = (z + 2) % 3, [a, b, sb] = tri[i] < tri[j] ? [tri[i], tri[j], w[j]] : [tri[j], tri[i], w[i]];
    return edgeAt(a, b, sb);
  };
  // pass 1: per face, its fill or its split (the crossing points registered on their edges); a highlit group's lit side
  // also registers its highlight crossings and, when its line crosses the step's, the point where they meet
  const perFace = mesh.faces.map((tri, fi) => {
    const [p0, p1, p2] = tri.map((vi) => VREF[vi].p);
    const n = cross(sub(p1, p0), sub(p2, p0)); const l = len(n);
    if (!(l > 1e-14)) return null;   // a degenerate triangle has no face
    const outNormal = [n[0] / l, n[1] / l, n[2] / l];
    const partName = partOf(mesh, fi); const part = mesh.parts[partName]; const g = mesh.groups[fi];
    // `tint` (a drawn creature's markings, face-tint.js's form): the face's base taken through its corners' mean multiplier,
    // so the light steps the marked colour and its own shade; absent ⇒ as before
    const tt = tint?.[fi], base = faceHex(pal, g, part);
    const hex = tt ? tintMean(base, tt) : g === 'Hair' && softLocks ? lockTone(partName, base) : base;
    if (unlit.has(g)) return { fi, tri, outNormal, partName, fill: hex, mark: true };
    if (glow.has(g)) return { fi, tri, outNormal, partName, fill: hex };
    const sk = `${g}|${hex}`;
    let shade = shadeCache.get(sk);
    if (shade === undefined) {
      shade = tones && g === 'Hair' && !light.shade?.Hair
        ? (hex === base ? tones.shade : satinHairTones(hex).shade)
        : shadeFill(light, g, hex);
      shadeCache.set(sk, shade);
    }
    const jawNeck = neckInShade && partName === 'neck' && jaw;
    if (neckInShade && partName === 'neck' && !jaw) return { fi, tri, outNormal, partName, fill: shade };   // the occlusion rule
    const t = Number.isFinite(thresholds[g]) ? thresholds[g] : t0;
    // the seat's panels: their cells (the swimsuit's tones, or the crease's or the cleft's darker shade) cut off the
    // face's own tone (its corners' N·L by majority); the points on its edges registered, so its neighbours conform
    const pan = panels && panels.at(fi, g);
    if (pan) {
      const cells = clipCells(tri.map((vi, j) => ({ w: [0, 1, 2].map((k) => (k === j ? 1 : 0)) })), pan.sets, (w) => { onEdge(tri, w); return { w }; });
      if (cells.some((c) => c.inside)) {
        const litMost = N[fi].filter((n) => dot(n, Lv) > t).length >= 2, own = litMost ? hex : shade;
        const deeper = (h) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * SEAT_CLEFT.tone).toString(16).padStart(2, '0')).join('')}`;
        const dark = pan.kind === 'swim' ? (swim ? (litMost ? swim.hex : swim.shade) : own) : deeper(shade);
        return { fi, tri, outNormal, partName, panel: pan, fills: [own, dark] };
      }
    }
    // the top planes' term only where it applies: every other corner keeps N·L as it was (no `+ 0`, which would turn a −0 to +0)
    const topLift = top && g === 'Hair', d0 = N[fi].map((c) => (topLift && c[2] > 0 ? dot(c, Lv) + top * c[2] : dot(c, Lv)));
    // the structured neck: in the jaw's shadow above its line, by N·L under it
    const St = ST.get(g), soft = SOFT && !HI.has(g) && !St && !jawNeck ? SOFT : 0;
    if (faceLight && g === 'Skin' && partName === 'face') {
      for (let j = 0; j < 3; j++) d0[j] = Math.min(d0[j], t + (facePaint?.cel ? 13 : 22) * faceLight(tri[j]));
    }
    const d = jawNeck ? d0.map((x, j) => Math.min(x, t + NECK_JAW_SHADOW.k * jaw(tri[j]))) : d0; const lit = d.map((x) => x > t - soft / 2);
    // the soft band's upper edge rides the highlight's machinery as a `gloss` line at the band's top: below it the band, above it the base
    const H = soft ? { R: { kind: 'gloss', threshold: t + soft / 2 } } : HI.get(g); let hi = H && lit.some(Boolean) && !(H.parts && !H.parts.test(partName)) ? H : null, colour = null;
    // the strands: on a face the step leaves whole (all lit or all shade) and the highlight does not light, a band in its
    // own tone darkened
    if (St && lit[0] === lit[1] && lit[1] === lit[2] && !(hi && tri.some((vi, j) => hiOf(H, d[j], rest.vertices[vi]) > 0))) {
      const sets = strandSets(St, tri);
      if (sets) { const own = lit[0] ? hex : shade; return { fi, tri, outNormal, partName, panel: { kind: 'strand', sets }, fills: [own, darker(own, St.R.tone)] }; }
    }
    if (soft && hi) colour = hex;   // above the band: the base
    else if (hi) {
      colour = H.R.colour || H.colours.get(hex);
      if (colour === undefined) {
        colour = pal[`${g}Highlight`] || (H === hair && tones ? tones.highlight : derivedHighlight(hex));
        H.colours.set(hex, colour);
      }
      if (!colour) hi = null;
    }
    // on a soft face the lit side of the step is the band (BAND, graded at emission) until the band's top line
    const own = soft ? BAND : hex;
    let f;
    if (lit[0] === lit[1] && lit[1] === lit[2]) f = { fi, tri, outNormal, partName, fill: lit[0] ? own : shade };
    else {
      const k = lit[0] === lit[1] ? 2 : lit[0] === lit[2] ? 1 : 0;   // the odd corner
      const A = tri[k], B = tri[(k + 1) % 3], C = tri[(k + 2) % 3], tl = t - soft / 2;
      f = { fi, tri, outNormal, partName, k, lit, P: crossing(A, B, d[k], d[(k + 1) % 3], tl), Q: crossing(A, C, d[k], d[(k + 2) % 3], tl), fills: lit[k] ? [own, shade] : [shade, own] };
    }
    if (soft) f.soft = { d, lo: t - soft / 2, w: soft, shade, base: hex };
    if (!hi) return f;
    // the highlight: its scalar at the corners (the rest position rides the head), its crossings on the lit part of each
    // edge, and the point where its line meets the step's chord
    const sv = tri.map((vi, j) => hiOf(H, d[j], rest.vertices[vi]));
    const E = [];
    for (let j = 0; j < 3; j++) {
      const u = tri[j], v = tri[(j + 1) % 3], su = sv[j], sw = sv[(j + 1) % 3];
      if ((su > 0) === (sw > 0)) continue;
      const lam = su / (su - sw), dl = d[j] + (d[(j + 1) % 3] - d[j]) * lam;
      if (dl > t) E.push(crossing(u, v, su, sw, 0));
    }
    let X = null;
    if (f.P) {
      const wP = baryOf(tri, f.P), wQ = baryOf(tri, f.Q), sP = wP[0] * sv[0] + wP[1] * sv[1] + wP[2] * sv[2], sQ = wQ[0] * sv[0] + wQ[1] * sv[1] + wQ[2] * sv[2];
      if (f.P !== f.Q && (sP > 0) !== (sQ > 0)) {
        const mu = sP / (sP - sQ), cl = len(sub(f.Q.p, f.P.p));
        if (mu * cl <= SNAP_M) X = f.P; else if ((1 - mu) * cl <= SNAP_M) X = f.Q;
        else { const w = wP.map((x, j) => x + (wQ[j] - x) * mu), bary = tri.map((vi, j) => [vi, w[j]]); X = { p: baryPoint(mesh.vertices, bary, dz), bary }; }
      }
    }
    return { ...f, hi: { sv, E, X, colour, hex: own } };
  });
  for (const list of edges.values()) list.sort((x, y) => x.s - y.s);
  // the boundary ring of a face from corner `start`: each corner, then the registered points on its outgoing edge
  const ringOf = (tri, start) => {
    const R = [];
    for (let j = 0; j < 3; j++) {
      const u = tri[(start + j) % 3], v = tri[(start + j + 1) % 3]; R.push(VREF[u]);
      const list = edges.get(Math.min(u, v) * nV + Math.max(u, v)); if (list) R.push(...(u < v ? list : [...list].reverse()));
    }
    return R;
  };
  // pass 2: emit — the plain triangle when nothing touches it, else the conforming pieces
  const pieces = [];
  // a BAND piece (the soft edge) is graded: each corner's colour from the shade to the base by its N·L across the band (in
  // linear light), its `fill` the band's middle (what a consumer without corner colours, the rig pack, shows)
  const dAt = (f, r) => { if (r.mix) return r.mix.reduce((a, x) => a + dAt(f, x), 0) / r.mix.length; const w = baryOf(f.tri, r); return w[0] * f.soft.d[0] + w[1] * f.soft.d[1] + w[2] * f.soft.d[2]; };
  const graded = (f, k) => mixLinear(f.soft.shade, f.soft.base, Math.min(1, Math.max(0, k)));
  // Shade from rest coordinates so a posed or wind-blown lock keeps
  // its colour. Interpolate the same values at every cel cut on an edge.
  const sheen = new Map();
  const hairLightAt = (vi) => {
    if (!sheen.has(vi)) {
      const [x, y, z] = rest.vertices[vi];
      const a = dmath.atan2(x - hair.axis[0], y - hair.axis[1]);
      const h = (z - hair.zc) / hair.hw;
      const arc = Math.max(0, 1 - Math.abs(h + 0.32 * dmath.sin(3 * a)) / 3);
      const key = Math.max(0, dmath.cos(a - hair.key));
      const pv = rest.provenance[vi];
      const ridge = rest.parts[pv.part]?.hairCrest?.[pv.id.slice(pv.id.lastIndexOf('/') + 1)] ?? 0;
      const streak = ridge * (0.28 + 0.31 * key);
      // A broken satin band across adjacent locks, anchored in rest space.
      const ripple = rest.parts[pv.part]?.hairRipple;
      const sweep = ripple ? ripple * (0.52 * Math.max(0, 1 - Math.abs(h + 0.6 * dmath.sin(3 * a)) / 1.8)
        + 0.17 * dmath.cos(6 * a + 0.22 * h) - 0.14) : 0;
      sheen.set(vi, Math.min(1, sweep + streak + 0.42 * arc * key + 0.36 * arc + 0.18 * dmath.cos(10 * a + h * 0.37) + 0.09 * key - 0.28));
    }
    return sheen.get(vi);
  };
  const sheenAt = (f, r) => {
    if (r.vi !== undefined) return hairLightAt(r.vi);
    if (r.mix) return r.mix.reduce((sum, q) => sum + sheenAt(f, q), 0) / r.mix.length;
    return baryOf(f.tri, r).reduce((sum, w, j) => sum + w * hairLightAt(f.tri[j]), 0);
  };
  const sheenColours = new Map();
  const tintLock = (hex, f, r) => {
    const k = sheenAt(f, r);
    if (!sheenColours.has(hex)) sheenColours.set(hex, derivedHighlight(hex) ?? hex);
    return k > 0 ? mixLinear(hex, sheenColours.get(hex), k) : mixLinear(hex, '#1f122e', -k * 0.72);
  };
  // Character-space fill. Keep the cel cuts and the hair's rest-space sheen.
  // Sample on the parent triangle so a newly split edge gets the same ramp.
  const bounce = light.bounce ?? 0;
  const atCorner = (tri, r, values) => {
    if (r.mix) return r.mix.reduce((sum, q) => sum + atCorner(tri, q, values), 0) / r.mix.length;
    return baryOf(tri, r).reduce((sum, w, j) => sum + w * values[j], 0);
  };
  const reflected = (piece, f) => {
    const group = mesh.groups[f.fi];
    if (piece.mark || glow.has(group) || tint?.[f.fi]) return;
    const skin = group === 'Skin', hair = group === 'Hair';
    // A low cool fill opposite the key. Warm the skin terminator and
    // let the cloth roll away from the key before it crosses the step.
    const values = N[f.fi].map(n => {
      const key = dot(n, Lv);
      const edge = Math.max(0, -n[0] * Math.sign(Lv[0]) * 0.86 - n[1] * 0.42 + n[2] * 0.26);
      return (hair ? 0.24 : skin ? 0.11 : 0.16) * edge ** 3
        + 0.08 * Math.max(0, key) ** 3 - (hair ? 0.08 : skin ? 0.13 : 0.22) * (1 - Math.abs(key));
    });
    piece.soft = piece.refs.map((r, j) => {
      const k = bounce * atCorner(f.tri, r, values);
      const base = piece.soft?.[j] ?? piece.fill;
      return k > 0 ? mixLinear(base, skin ? '#ffe5cd' : hair && tones ? tones.reflection : '#e4eaff', k)
        : mixLinear(base, skin ? '#9e454e' : '#261945', -k);
    });
  };
  const emit = (tris, fill, f) => {
    for (const T of tris) {
      if (fill === BAND) pieces.push({ fi: f.fi, refs: T, fill: graded(f, 0.5), soft: T.map((r) => graded(f, (dAt(f, r) - f.soft.lo) / f.soft.w)), outNormal: f.outNormal, part: f.partName, mark: f.mark === true });
      else if (satin && !f.mark && mesh.groups[f.fi] === 'Hair' && !tint?.[f.fi] && !glow.has('Hair')) {
        pieces.push({ fi: f.fi, refs: T, fill, soft: T.map(r => tintLock(fill, f, r)), outNormal: f.outNormal, part: f.partName, mark: false });
      }
      else pieces.push({ fi: f.fi, refs: T, fill, outNormal: f.outNormal, part: f.partName, mark: f.mark === true });
      if (bounce) reflected(pieces[pieces.length - 1], f);
    }
  };
  // a lit ring of a highlit face: split on the highlight's line at its two crossings on the ring (its edge points, the
  // chord point), the s > 0 side in the highlight; one side with no area, or a line that misses, fills the whole ring by
  // the sign of s at its vertex centroid (s is linear across the face)
  const litRing = (Lp, f) => {
    const { sv, E, X, colour, hex } = f.hi;
    const sOf = (ring) => { let acc = 0; for (const r of ring) { const w = baryOf(f.tri, r); acc += w[0] * sv[0] + w[1] * sv[1] + w[2] * sv[2]; } return acc / ring.length; };
    const cut = [...new Set([...E, ...(X ? [X] : [])])].filter((r) => Lp.includes(r));
    if (cut.length === 2) {
      const i1 = Lp.indexOf(cut[0]), i2 = Lp.indexOf(cut[1]), [a, b] = i1 < i2 ? [i1, i2] : [i2, i1];
      const one = Lp.slice(a, b + 1), two = [...Lp.slice(b), ...Lp.slice(0, a + 1)];
      if (ringArea2(one, f.outNormal) > AREA2 && ringArea2(two, f.outNormal) > AREA2) {
        const s1 = sOf(one) > 0;
        emit(triangulate(one, f.outNormal), s1 ? colour : hex, f); emit(triangulate(two, f.outNormal), s1 ? hex : colour, f);
        return;
      }
    }
    emit(Lp.length === 3 ? [Lp] : triangulate(Lp, f.outNormal), sOf(Lp) > 0 ? colour : hex, f);
  };
  for (const f of perFace) {
    if (!f) continue;
    if (f.panel) {
      // the panel's cells on the face's whole ring (its neighbours' points included), each convex
      const pts = ringOf(f.tri, 0).map((r) => ({ w: baryOf(f.tri, r), r }));
      const cells = clipCells(pts, f.panel.sets, (w) => ({ w, r: onEdge(f.tri, w) ?? (() => { const bary = f.tri.map((vi, k) => [vi, w[k]]); return { p: baryPoint(mesh.vertices, bary, dz), bary }; })() }));
      for (const { ring, inside } of cells) {
        const R = ring.map((x) => x.r).filter((r, k, A) => r !== A[(k + 1) % A.length]);
        if (R.length >= 3 && ringArea2(R, f.outNormal) > AREA2) emit(R.length === 3 ? [R] : triangulate(R, f.outNormal), f.fills[inside ? 1 : 0], f);
      }
      continue;
    }
    if (f.fills === undefined) {
      const R = ringOf(f.tri, 0);
      if (f.hi) litRing(R, f);
      else emit(R.length === 3 ? [R] : triangulate(R, f.outNormal), f.fill, f);
      continue;
    }
    // split: the ring from the odd corner A; its side runs Q → A → P, the other P → B → C → Q (both close on the chord)
    const R = ringOf(f.tri, f.k); const iP = R.indexOf(f.P), iQ = R.indexOf(f.Q);
    const cyc = (i, j) => { const o = []; for (let x = i; ; x = (x + 1) % R.length) { o.push(R[x]); if (x === j) break; } return o; };
    const sideA = iP === iQ ? [] : cyc(iQ, iP), sideB = iP === iQ ? R : cyc(iP, iQ);
    // a side with no area (the line grazes a corner or runs along an edge) gives the whole ring to the other side
    const noA = !(ringArea2(sideA, f.outNormal) > AREA2), noB = !noA && !(ringArea2(sideB, f.outNormal) > AREA2);
    if (!f.hi) {
      if (noA) { emit(triangulate(R, f.outNormal), f.fills[1], f); continue; }
      if (noB) { emit(triangulate(R, f.outNormal), f.fills[0], f); continue; }
      emit(triangulate(sideA, f.outNormal), f.fills[0], f);
      emit(triangulate(sideB, f.outNormal), f.fills[1], f);
      continue;
    }
    // highlit: the chord takes the point where the highlight's line meets it (on both sides), then the lit side splits
    const litA = f.lit[f.k], X = f.hi.X && f.hi.X !== f.P && f.hi.X !== f.Q ? f.hi.X : null;
    const A2 = X ? [...sideA, X] : sideA, B2 = X ? [...sideB, X] : sideB;
    const side = (ring, isLit) => { if (isLit) litRing(ring, f); else emit(triangulate(ring, f.outNormal), f.fills[isLit === litA ? 0 : 1], f); };
    if (noA) { side(R, !litA); continue; }
    if (noB) { side(R, litA); continue; }
    side(A2, litA); side(B2, !litA);
  }
  return pieces;
}

/**
 * The same pieces with every corner re-placed on another pose of the same mesh (`mesh`: same topology, e.g. the rest
 * mesh under a posed one), seated by `dz`: a vertex ref takes that vertex, an edge crossing the same fraction along
 * the same edge, a point inside a triangle the same weights of its corners, a ring centroid the centroid of its re-placed
 * ring. Fills, parts, marks and the parent's outNormal
 * are kept, so the step and the split decided on a POSED mesh (the stand) ride the BIND pose the rig pack skins from.
 * Refs stay shared (one new ref per old one), so a caller keyed on ref identity still sees each corner once.
 */
export function piecesAt(pieces, mesh, dz = 0) {
  const V = mesh.vertices; const moved = new Map();
  const at = (r) => {
    let m = moved.get(r); if (m) return m;
    if (r.vi !== undefined) { const v = V[r.vi]; m = { p: [v[0], v[1], v[2] + dz], vi: r.vi }; }
    else if (r.bary) m = { p: baryPoint(V, r.bary, dz), bary: r.bary };
    else if (r.mix) { const mix = r.mix.map(at); m = { p: mix.reduce((s, x) => [s[0] + x.p[0] / mix.length, s[1] + x.p[1] / mix.length, s[2] + x.p[2] / mix.length], [0, 0, 0]), mix }; }
    else {   // characterLitPieces' own arithmetic (seated ends, then the lerp), so re-placing on the same mesh is exact
      const pa = [V[r.a][0], V[r.a][1], V[r.a][2] + dz], pb = [V[r.b][0], V[r.b][1], V[r.b][2] + dz];
      m = { s: r.s, p: [pa[0] + (pb[0] - pa[0]) * r.s, pa[1] + (pb[1] - pa[1]) * r.s, pa[2] + (pb[2] - pa[2]) * r.s], a: r.a, b: r.b };
    }
    moved.set(r, m); return m;
  };
  return pieces.map((pc) => ({ ...pc, refs: pc.refs.map(at) }));
}

/**
 * The compiled mesh as studio faces `{ corners, fill, group, outNormal, noInk?, layer? }` under the character light —
 * the same face contract as layeredFaces (seat, render group, palette → part tint → neutral grey, degenerate triangles
 * dropped), with the step in place of the Lambert shade: characterLitPieces, one face per piece. A mark (an unlit
 * group) carries `noInk: true`: the World's outline hull and the GLB's baked ink leave the drawn features alone. A face
 * with a DRAW LAYER (drawLayer below: the brows and lids drawn through the fringe, the fringe that veils them, and — with
 * `hairInk`, the character ink on — every other hair face) carries `layer`, only then: the World page splits each
 * render group by it and draws the layers with the stencil rules (channels/draw-layers.js).
 * `pieces`: characterLitPieces built at this mesh's seat (`layeredSeat(mesh, seat)`), shared with the rig pack;
 * built here when absent. `normals`: per-face-corner normals (layeredShadingNormals); computed when absent.
 */
export function characterLitFaces(mesh, recipe = {}, { light = ANIME_CHARACTER_LIGHT, normals = null, seat = true, group = null, pieces = null, hairInk = false, paint = null } = {}) {
  const P = pieces || characterLitPieces(mesh, { light, normals: normals || layeredShadingNormals(mesh, recipe), palette: recipe.palette, dz: layeredSeat(mesh, seat), glows: recipe.emissive });
  // `paint` (face-paint.js facePaintOf): a piece of a painted face carries the texture, its corners' [s, t] and its fill as
  // the light alone (texel × light on the page); absent ⇒ every face as before
  return P.map((c) => { const layer = drawLayer(mesh, c, { hairInk }), tex = paint?.painted(c.fi); return { corners: c.refs.map((r) => [r.p[0], r.p[1], r.p[2]]), fill: tex ? paint.light(c.fill) : c.fill, ...(c.soft ? { cornerFills: tex ? c.soft.map(paint.light) : c.soft } : {}), group: group || c.part, outNormal: [...c.outNormal], ...(c.mark ? { noInk: true } : {}), ...(layer ? { layer } : {}), ...(tex ? { texture: paint.key, uv: c.refs.map(paint.uvAt), textureLit: true } : {}) }; });
}

// ─── the draw layers ──────────────────────────────────────────────────────
/**
 * The DRAW LAYER of a piece (`{ fi, part }`: its parent face and part) on a compiled layered mesh, or null:
 *   'through' — a part flagged `through` (the graphic face's brows and lid bands, anime-head): drawn after everything
 *               else at its depth, so it shows through the part that veils it;
 *   'veil'    — a part flagged `veil` (the fringe's sections): drawn last, never over a pixel a `through` part took;
 *   'hair'    — with `hairInk` (the character ink on), any other face of the Hair palette group: its outline never draws
 *               over hair (a lock's line stops where it meets another lock, and stays where it meets the face).
 * A veil is hair too: its outline follows the hair rule as well. Everything else has no layer.
 */
export function drawLayer(mesh, { fi, part }, { hairInk = false } = {}) {
  const P = mesh.parts?.[part];
  if (P?.through) return 'through';
  if (P?.veil) return 'veil';
  return hairInk && mesh.groups[fi] === 'Hair' ? 'hair' : null;
}

// ─── the character ink ────────────────────────────────────────────────────
/** The outline width a character-lit figure wears by default, as a fraction of its height (≈ 2.4 mm on a 1.6 m
 * figure: what the per-part render groups drew under the radius rule before the rig merged them into one). */
export const CHARACTER_INK_WIDTH = 0.0015;

/**
 * The toon ink a character-lit figure wears: the SILHOUETTE only — the inverted hull, no crease or boundary lines
 * (`lines: false`: the crease census would ink the facets of the lenses and the open edges of the locks and the
 * split) — at an ABSOLUTE width of CHARACTER_INK_WIDTH × `height`, so a figure merged into one render group (the
 * rigged hero) and one split into many draw the same line. `ink` is the manifest's resolved `toon.ink` (`true`, a
 * tuning object, or absent: all mean on; its own fields win, and an authored `width` or `widthAbs` replaces the
 * height rule); `false` → null (no ink). Pure: `{ lines, widthAbs?, …own }`.
 */
export function characterInk(ink, height) {
  if (ink === false) return null;
  const own = ink && typeof ink === 'object' ? ink : {};
  const sized = Number.isFinite(own.width) || Number.isFinite(own.widthAbs);
  return { lines: false, ...(sized || !(height > 0) ? {} : { widthAbs: Math.round(CHARACTER_INK_WIDTH * height * 1e5) / 1e5 }), ...own };
}
