/**
 * THE LAND READ AS FORM (gen-7): a geocube payload's land — the island's or a trail's — read as the form render draws
 * it, lifted out of the island spike (scripts/spikes/form/island.mjs) for the World page's `form` channel. Its faces as
 * material (form/land-form.js) over the bases the cube's light solves (era/cube-light.js: the palette's colours are
 * targets, the bases and one light solved to show them; the sea a mirror over a body, color-theorist/light.js); the
 * layers' weights, the path's mask, the scree's stones (form/land-layers.js, form/land-stones.js); the layers' textures
 * (the matte painter's natural cuts) in one atlas each for base, normal and orm (height in blue); the sea's depth over
 * the land; the dirt's tones (color-theorist/ground.js soilTones).
 *
 *   landRead(payload, cube, { hour?, dress?, grass?, relief?, reliefSeed?, moss?, sward?, drifts?, snow? }) → { P, L, light,
 *       sun, bases,
 *       ranges, pos, c7, spl, nrm, faceOf, cornerOf, …the layers, the mask, the depth, the stones, the relief, the
 *       grass' map and rows when asked }
 *     payload: a resolved geocube payload (its faces, cameras, sky, and its plants' claimed ground, `plants.clear`, where
 *     no grass grows and no stone lies); cube: the resolved cube (era/geocube.js readGeocube);
 *     hour: an hour (a number) the light is read at, the bases kept at the cube's own; dress: a trail's dress
 *     ({ surface, rubble, dust, clay, patches }, its degrees); grass: lay the grass' ground map and brush rows ('map':
 *     the map alone, the page grows its brush); sward: how long it is (the biocube's `flora.grass.sward`: 'tall',
 *     'short' or { short?, medium? }), in the map's fourth channel (0 tall, a half medium, 1 short); drifts: wheat, chaff, any grass kind and the flowers in
 *     areas of their own (form/grass-drifts.js readDrifts: [{ id, share, mix? }]), a channel each of a second map; relief:
 *     the rock's relief (form/rock-relief.js: a preset id or a document; false for none), drawn with `reliefSeed`;
 *     stones: the share of the scree's stones stood up (1, all; a lean ground fewer); moss:
 *     how much moss the rock wears, 0–1 (the biocube's `flora.moss`), none by default.
 *     Each vertex's face and corner (`faceOf`, `cornerOf`) so a caller can lay its own per-vertex readings beside. Null
 *     for a payload with no land.
 *   hazeUnder(light) → `{ air }` | `{}`: a look's haze under its horizon, the form sky's `sky.air` (HAZE_UNDER)
 *   formPayload(read) → the World page's `form` input (scene/channels/form-land.js draws it): the land's vertices
 *     (base64), its ranges, the light, the layers' textures, the mask, the depth, the stones, the dress, the relief,
 *     and `hides` (the painted groups it draws in their place). Plain data, JSON-safe.
 *
 * Pure, seeded: the same payload and cube, the same read, byte for byte. Nothing in a recipe reads it.
 */
import { cubeLight } from '../era/cube-light.js';
import { solveMirror, seen, decodeSrgb, encodeSrgb } from '../color-theorist/light.js';
import { landForm, LAND_CLASSES, OPT_CLASSES, DEEP_FADE, DEEP_TONE, UNDER_TONE, WET_BAND, WET_TONE, WET_ROUGH } from './land-form.js';
import { b64 } from '../scene/emit-util.js';
import { dressedMaterial, screeDice } from '../matte-paint/dressed.js';
import { encodePng } from '../landscape/surface-textures.js';
import { landLayers, LAYER_OF, PATH_REACH, evenHash } from './land-layers.js';
import { readRockColour, rockColourAt } from './rock-colour.js';
import { readMaterials } from './land-materials.js';
import { strHash } from '../city/plan/dice.js';
import { landStones, stoneForms, SHAPES, STONE_DENSITY } from './land-stones.js';
import { soilTones } from '../color-theorist/ground.js';
import { readRelief, reliefMap } from './rock-relief.js';
import { DRIFT_CELL, DRIFT_SEAM, driftForms, weedForms } from './grass-drifts.js';
import { patchCover, standOf, fieldOf } from './tall-grass.js';

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** The sward's short areas: the field's cell (metres) and the seam a short area eases into a tall one over (a share of
 *  the grass). */
export const SWARD_CELL = 22, SWARD_SEAM = 0.12;
/** The sward's medium areas: a long sward's share of its grass laid medium where it names none ('tall', or a share of
 *  short alone), and their field's cell (metres): stretches of their own along a trail, between its tall ones. */
export const SWARD_MEDIUM = Object.freeze({ share: 0.45, cell: 11 });
/** A town's LAWN (landRead `lawn`): where its grass goes bare (the bare field's threshold: a wild land's 0.27 leaves a
 *  stretch in five or so bare; a kept lawn only its few worn places), its fields' dice EVEN (finalised: evenHash). */
export const LAWN = Object.freeze({ bare: 0.12 });
/** A TOWN'S FLORA in the form render (a geotown's, a metro's: worlds/world-scene.js): its lawns' blades drawn out to
 *  `grass` × the view cone's reach (past it the field's impression, channels/form-grass.js), so a city's verges cost
 *  what they show; its street trees lay no litter (a kept street is swept, channels/form-flora.js). */
export const TOWN_FLORA = Object.freeze({ grass: 0.4, litter: false });
/** A 32-bit hash's bits mixed through (murmur3's finaliser): every bit of the key moves every bit of the dice. */
export { evenHash };
/** How far past a claimed ground (era/isekai.js ALLOT) the grass grows back to its full (m): none inside the claim, short
 *  and thin at its edge, so no blade leans into it. */
export const GRASS_OFF = 0.6;
/** A look whose haze is darker than its horizon (its fog's colour under its dome's horizon, in linear light) by more than
 *  this share keeps it so in the form render: the air its far land and its fog take is the horizon's × that share
 *  (`sky.air`, channels/form-sky.js), so far ridges stand dark against the sky as the look paints them; a look whose
 *  haze is its horizon's (a clear noon) carries none, its page as it was. */
export const HAZE_UNDER = 0.9;
const lumHex = (h) => { const c = hexRgb(h).map((v) => decodeSrgb(v / 255)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
/** A cube's light (era/cube-light.js) → `{ air }` where its haze is darker than its horizon by more than HAZE_UNDER, else `{}`. */
export function hazeUnder(light) {
  if (!light || typeof light.fog !== 'string' || !Array.isArray(light.sky?.horizon)) return {};
  const hor = light.sky.horizon.map((v) => decodeSrgb(v / 255)), k = lumHex(light.fog) / Math.max(1e-6, 0.2126 * hor[0] + 0.7152 * hor[1] + 0.0722 * hor[2]);
  return k < HAZE_UNDER ? { air: Math.round(k * 1e3) / 1e3 } : {};
}
/** The stage's FAR RING (era/isekai.js: its ridges past the level, standing curtains in layers out to the sky): not
 *  land the read classes, its own range (`far`), which the form draws as its far land (channels/form-land.js FAR_LAND). */
export const FAR_GROUPS = new Set(['isekai:ridge']);
/** The gen-6 grass's blade cards (era/isekai.js): left out of the read, and out of the form render's page. */
export const GRASS_CARDS = 'isekai:grass';
/** The rock's relief when none is asked for: the ledged face (form/rock-relief.js). */
export const RELIEF_DEFAULT = 'ledged';
/** A trail's dress when none is written: rubble half, a little dust, some clay, the three patch kinds. */
export const DRESS_DEFAULT = Object.freeze({ surface: 'earth', rubble: 0.5, dust: 0.3, clay: 0.45, patches: Object.freeze(['worn', 'damp', 'gravel']) });
/** A trail whose rubble is the shader's (`path.rubble: 'parallax'`, era/trail-dress.js): no stone stood up on or beside it;
 *  its pebbles marched in the ground's parallax in clusters over `share` of it and its verge, the verge's scree texture at
 *  `verge` (a dress's rubble), the half default's half. */
export const ROAD_PEBBLES = Object.freeze({ share: 0.35, verge: 0.25 });

/** The layer atlas's cells in order (`LAYERS` in landRead): the four the corners weigh (`spl`: rock, scree, soil, sand), the
 *  trail's two dirts and the undergrowth; an engine's terrain shader reads the atlas by them. */
export const ATLAS_LAYERS = Object.freeze(['rock', 'scree', 'soil', 'sand', 'path', 'clay', 'undergrowth']);
const ATLAS_TEX = 512, ATLAS_W = ATLAS_TEX * 3, ATLAS_H = ATLAS_TEX * 3, atlasMemo = new Map();
const atlasPng = (b) => `data:image/png;base64,${encodePng(b, ATLAS_W, ATLAS_H).toString('base64')}`;
// the layers' textures in one atlas each (base, normal, orm with the height in blue), each layer's linear mean beside,
// and the scree's dice: the cuts' own, no cube's, so painted once per dress surface (the path's layer the one that
// differs) and kept for the process
function layerAtlas(LAYERS, surface) {
  if (atlasMemo.has(surface)) return atlasMemo.get(surface);
  const TEX = ATLAS_TEX, AW = ATLAS_W, AH = ATLAS_H;
  const A = { base: Buffer.alloc(AW * AH * 3), normal: Buffer.alloc(AW * AH * 3), orm: Buffer.alloc(AW * AH * 3) }, means = [];
  LAYERS.forEach((Ly, li) => {
    const M = dressedMaterial({ cut: Ly.cut, metres: Ly.metres, stone: [170, 160, 140], grit: 0.5 }, { size: TEX, seed: 3, rough: 0.9 });
    let lo = Infinity, hi = -Infinity; for (const v of M.height) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const ox = (li % 3) * TEX, oy = Math.floor(li / 3) * TEX, sum = [0, 0, 0];
    for (let j = 0; j < TEX; j++) for (let i = 0; i < TEX; i++) {
      const k = j * TEX + i, o = ((oy + j) * AW + ox + i) * 3;
      for (let c = 0; c < 3; c++) { A.base[o + c] = M.baseColor[k * 3 + c]; A.normal[o + c] = M.normal[k * 3 + c]; sum[c] += decodeSrgb(M.baseColor[k * 3 + c] / 255); }
      A.orm[o] = M.orm[k * 3]; A.orm[o + 1] = M.orm[k * 3 + 1]; A.orm[o + 2] = Math.round(((M.height[k] - lo) / Math.max(1e-9, hi - lo)) * 255);
    }
    means.push(sum.map((v) => Math.round((v / (TEX * TEX)) * 1e4) / 1e4));
  });
  const png = atlasPng;
  // the scree's dice (matte-paint/dressed.js `screeDice`, the same tile): each stone's own, 1 between them, so a scree
  // thinning out keeps whole stones by their dice and the ground shows between (era/scree-tiles.js, 6.5's edge)
  const SC = LAYERS.find((Ly) => Ly.id === 'scree'), dice = screeDice({ cut: 'scree', metres: SC.metres, stone: [170, 160, 140], grit: 0.5 }, { size: TEX, seed: 3 });
  const dicePng = `data:image/png;base64,${encodePng(Buffer.from(Array.from(dice, (v) => Math.round((v >= 0 ? Math.min(0.99, v) : 1) * 255)).flatMap((v) => [v, v, v])), TEX, TEX).toString('base64')}`;
  const R = { A, means, png, dicePng };
  atlasMemo.set(surface, R);
  return R;
}

export function landRead(P0, C, { hour, dress = DRESS_DEFAULT, grass: withGrass = false, relief = RELIEF_DEFAULT, reliefSeed = 3, moss = 0, sward = 'tall', drifts = [], grown = null, snow = null, lawn = null, tallGrass = null, stones = 1, relit = false } = {}) {
  // (no land to read: a payload with no faces of the land's groups)
  if (!P0.faces.some((f) => /^isekai:(sand|ground|soil|scree|cliff|rock|water)$/.test(f.group))) return null;
  // (the cards a land stands up, the grass's blades and the sky's clouds, are drawn by their cut-out textures: not read here
  // yet, so left out of both halves)
  // (and `grown`, { box: [x0, y0, x1, y1], groups }: the trees and bushes the form's plants grow in their place, the faces
  // of those groups standing in that box; the skirt's far clumps, out past it, still read)
  const CARDS = new Set([GRASS_CARDS, 'isekai:cloud']), inGrown = grown ? (f) => { if (!grown.groups.includes(f.group)) return false; const c = f.corners[0]; return c[0] >= grown.box[0] && c[0] <= grown.box[2] && c[1] >= grown.box[1] && c[1] <= grown.box[3]; } : () => false;
  const P = { ...P0, faces: P0.faces.filter((f) => !CARDS.has(f.group) && !inGrown(f)) };
  const own = cubeLight(C), light = hour === undefined ? own : cubeLight(C, { hour }), sun = light.sun.dir;
  // THE SEA, a mirror over a body: from the island camera's view down onto it, the palette's sea colour is what the sky it
  // reflects (the dome at that angle, as the page draws it) and its body under the light show together, the floor under
  // it showing through its alpha (the deep water's colour, the body's own: solved twice)
  // (a land with no island camera, the path's: its first)
  const isleCam = (P.cameras.find((c) => c.name === 'island') ?? P.cameras[0]).worldFraming, [cx, cy, cz] = isleCam.cameraPosition, [lx, ly, lz] = isleCam.lookAt;
  // (looking down at the sea: a camera level with it or looking up reads it from 2°)
  const view = Math.max(2, (Math.atan2(cz - lz, Math.hypot(cx - lx, cy - ly)) * 180) / Math.PI), up = Math.sin((view * Math.PI) / 180) ** 0.6;
  const lin = (c) => c.map((v) => decodeSrgb(v / 255)), hexL = (c) => '#' + c.map((v) => Math.round(encodeSrgb(Math.max(0, Math.min(1, v))) * 255).toString(16).padStart(2, '0')).join('');
  // (solved at the cube's own hour, as every base is: at another hour the sea keeps its body and the light moves)
  const sees = hexL(lin(own.sky.horizon).map((v, k) => v * (1 - up) + lin(own.sky.zenith)[k] * up));
  const at = { ambient: own.ambient.linear, sun: own.sun.linear }, mirror = (under) => solveMirror({ target: C.colour.water, sees, view, light: at, cos: own.sun.dir[2], alpha: 0.9, under });
  let water = mirror('#000000');
  water = mirror(seen(water.base.map((v) => v * DEEP_TONE), at, 0));
  const bases = { ...light.bases, water: hexL(water.base) };
  const L = landForm(P.faces, bases, { seed: 1 });

  // THE LAYERED GROUND (the plan's phase 2, form/land-layers.js): every land corner carries a weight for each natural layer
  // (rock, scree, soil, sand) and the path is a mask at its own resolution over the trail; the renderer blends the layers'
  // materials by them, by height. A layer's texture modulates its palette-solved base about its own mean, so the palette's
  // colours hold on average.
  // (a cube's MATERIALS, `outside.materials`, form/land-materials.js: the four natural layers dressed as its set's)
  const MAT = readMaterials(C.outside?.materials), mat = (id, own) => (MAT ? { id, cut: MAT[id].cut, metres: MAT[id].metres, role: MAT[id].role } : own);
  const LAYERS = [
    mat('rock', { id: 'rock', cut: 'strata', metres: 6, role: 'stone' }), mat('scree', { id: 'scree', cut: 'scree', metres: 4, role: 'stone' }),
    // (the cover's slot: dirt, on every land; on a green one the undergrowth grows over it, its own slot last)
    mat('soil', { id: 'soil', cut: 'soil', metres: 1.5, role: 'floor' }),
    mat('sand', { id: 'sand', cut: 'sand', metres: 1.5, role: 'sand' }),
    dress.surface === 'sand' ? { id: 'path', cut: 'sand', metres: 1.5, role: 'sand' } : { id: 'path', cut: 'powder', metres: 1.2, role: 'floor' },
    // (the dirt's other half: clay's clods)
    { id: 'clay', cut: 'clay', metres: 1.4, role: 'floor' },
    // (what grows under the grass, over the dirt, on a green land)
    { id: 'undergrowth', cut: 'undergrowth', metres: 1.0, role: 'grass' }];
  const GREEN = L.faces.some((F) => F.cls === 'ground');
  const TEX = ATLAS_TEX, LY = landLayers(P.faces, L, { seed: 3, ...(C.outside?.massif ? { even: true } : {}) }), layered = (F, i) => LY.layered(i) && !!F;
  // (the layers' textures are the cuts', the same for every cube: painted once per dress surface and kept)
  const { A, means, png, dicePng } = layerAtlas(LAYERS, MAT ? `${dress.surface}|${LAYERS.slice(0, 4).map((Ly) => `${Ly.cut}:${Ly.metres}`).join(',')}` : dress.surface);
  // the path's mask as the page reads it: the weight a byte, the trail's height two (over the trail's own span)
  // (the mask's distance SIGNED: inside the trail negative, to SD_IN deep, so its edge can feather both ways; deeper is
  // held at SD_IN, where it once ran under the byte and wrapped to the far verge: a wide trail's middle read as off it)
  const SD_IN = 1.5, PM = LY.path, pathTex = PM && (() => {
    let zlo = Infinity, zhi = -Infinity; for (let k = 0; k < PM.z.length; k++) if (PM.weight[k] > 0) { zlo = Math.min(zlo, PM.z[k]); zhi = Math.max(zhi, PM.z[k]); }
    const span = Math.max(1e-6, zhi - zlo), px = new Uint8Array(PM.weight.length * 4);
    for (let k = 0; k < PM.weight.length; k++) { const q = Math.round(((PM.z[k] - zlo) / span) * 65535); px[k * 4] = Math.round(PM.weight[k] * 255); px[k * 4 + 1] = Math.round(((PM.dist[k] - Math.min(SD_IN, PM.inside[k]) + SD_IN) / (SD_IN + PATH_REACH)) * 255); px[k * 4 + 2] = q >> 8; px[k * 4 + 3] = q & 255; }
    return { origin: PM.origin, size: PM.size, metres: PM.size.map((n) => n * PM.cell), cell: PM.cell, z: [zlo, span], px: b64(px) };
  })();
  // (the cover's dirt, under the undergrowth on a green land, the theorist's humus; the bare island's soil its own floor)
  const roleBase = LAYERS.map((Ly, li) => (li === 2 && GREEN ? hexL(lin(hexRgb(soilTones(C.colour.floor).humus)).map((v, c) => light.linearBases.floor[c] * v / Math.max(1e-6, lin(hexRgb(C.colour.floor))[c]))) : bases[Ly.role])).map((h) => hexRgb(h));
  // (the rock's colour by its beds and its weather, a cube's `outside.rock`, form/rock-colour.js; absent, the layer's own)
  const RC = readRockColour(C.outside?.rock), ROCK = RC ? rockColourAt(RC, bases, { seed: 3 }) : null;
  // the sand under the line, corner by corner, as form/land-form.js fades it into the deep water's colour: every sand
  // face, the ones the line crosses too, so the sand meets its shallows without a step at a face's edge
  const sandZ = P.faces.flatMap((f, i) => (L.faces[i].cls === 'sand' ? f.corners.map((c) => c[2]) : []));
  // (the sand's lowest by a loop: a spread of a large land's sand overflows the stack)
  let sandLow = L.waterZ;
  if (L.waterZ !== null) for (const z of sandZ) if (z < sandLow) sandLow = z;
  const FADE = L.waterZ === null ? DEEP_FADE : Math.max(DEEP_FADE, L.waterZ - sandLow), sandBase = hexRgb(bases.sand);
  const underAt = (z) => { const lost = Math.min(1, Math.max(0, (L.waterZ - z) / FADE)) ** 2; return sandBase.map((v, c) => Math.round(v * UNDER_TONE * (1 - lost) + L.deep[c] * lost)); };

  // faces ordered by their material (a class, wet or dry), triangulated as fans, each corner carrying both halves' colours
  // and the gate's bucket: 1 a cliff turned to the hour's sun, 2 one turned away, 3 wet sand, 4 dry sand
  const keyOf = (i) => { const F = L.faces[i]; return F.cls ? `${F.cls}${F.under ? ':under' : F.wet ? ':wet' : ''}` : FAR_GROUPS.has(P.faces[i].group) ? 'far' : 'unread'; };
  const order = P.faces.map((_, i) => i).sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : keyOf(a) > keyOf(b) ? 1 : a - b));
  // the land SHADED SMOOTH (6.5's lesson: a faceted ground draws its faces' edges through every transition): a corner's
  // normal the mean of the faces round it that lie within CREASE of the face's own, so a cliff's edge stays crisp
  const CREASE = Math.cos((55 * Math.PI) / 180), nKey = (c) => `${Math.round(c[0] * 100)},${Math.round(c[1] * 100)},${Math.round(c[2] * 100)}`, NB = new Map();
  P.faces.forEach((f, i) => { if (!L.faces[i].cls || L.faces[i].cls === 'water' || L.faces[i].under) return; const n = f.normal || [0, 0, 1]; for (const c of f.corners) (NB.get(nKey(c)) ?? NB.set(nKey(c), []).get(nKey(c))).push(n); });
  // (the rock's WEAR, a cube's `outside.rock.wear`: how far each corner stands out of its neighbours along its normal, read
  // off the land's own mesh: the mean of the corners it shares an edge with, against the mean of its faces' normals)
  const CONVEX = RC?.wear ? (() => {
    const acc = new Map();
    P.faces.forEach((f, i) => {
      if (!L.faces[i].cls || L.faces[i].cls === 'water' || L.faces[i].under) return;
      const n = f.normal || [0, 0, 1], m = f.corners.length;
      for (let j = 0; j < m; j++) {
        const c = f.corners[j], k = nKey(c), a = acc.get(k) ?? acc.set(k, { s: [0, 0, 0], q: 0, n: [0, 0, 0] }).get(k);
        for (const o of [f.corners[(j + 1) % m], f.corners[(j + m - 1) % m]]) { a.s[0] += o[0]; a.s[1] += o[1]; a.s[2] += o[2]; a.q += 1; }
        a.n[0] += n[0]; a.n[1] += n[1]; a.n[2] += n[2];
      }
    });
    return (c) => { const a = acc.get(nKey(c)); if (!a || !a.q) return 0; const l = Math.hypot(...a.n) || 1; return ((c[0] - a.s[0] / a.q) * a.n[0] + (c[1] - a.s[1] / a.q) * a.n[1] + (c[2] - a.s[2] / a.q) * a.n[2]) / l; };
  })() : null;
  const smoothAt = (c, n) => { const m = [0, 0, 0]; for (const q of NB.get(nKey(c)) || [n]) if (q[0] * n[0] + q[1] * n[1] + q[2] * n[2] >= CREASE) { m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; } const l = Math.hypot(...m) || 1; return m.map((v) => Math.round((v / l) * 127)); };
  const pos = [], c7 = [], spl = [], nrm = [], faceOf = [], cornerOf = [], ranges = [];
  for (const i of order) {
    const f = P.faces[i], F = L.faces[i], key = keyOf(i), n = f.normal || [0, 0, 1];
    const alpha = f.cornerAlpha || f.corners.map(() => 1);
    // (a layered face's corner: its layers' weights, and its base their solved bases by weight; wet sand keeps its own)
    const wAt = (j) => (layered(F, i) ? LY.weightAt(f.corners[j]) : F.under ? [0, 0, 0, 1] : [0, 0, 0, 0]);
    // (a face the read does not class keeps its paint: its fill, else its first corner's, a textured face's grey)
    // (the rock's own colour at the corner where a cube names it, `outside.rock`: its bed, its thin bed's tone, its varnish)
    const roleAt = ROCK ? (j) => { const c = f.corners[j], r = ROCK(c[0], c[1], c[2], roleBase[0], CONVEX ? CONVEX(c) : 0); return [r, ...roleBase.slice(1)]; } : () => roleBase;
    const base = F.cls ? F.base : hexRgb(f.fill ?? f.cornerFills?.[0] ?? '#808080'), baseAt = (j) => (F.cls === 'sand' && L.waterZ !== null && f.corners[j][2] <= L.waterZ ? underAt(f.corners[j][2]) : F.corners ? F.corners[j] : layered(F, i) ? ((w, rb) => [0, 1, 2].map((c) => Math.round(w.reduce((s, x, li) => s + x * rb[li][c], 0))))(wAt(j), roleAt(j)) : base);
    let R = ranges[ranges.length - 1];
    if (!R || R.key !== key) ranges.push(R = { key, start: pos.length / 3, count: 0, rough: F.cls ? F.rough : 0.9 });
    for (let k = 1; k + 1 < f.corners.length; k++) for (const j of [0, k, k + 1]) {
      pos.push(...f.corners[j]); c7.push(...baseAt(j), Math.round(alpha[j] * 255)); faceOf.push(i); cornerOf.push(j); spl.push(...wAt(j).map((x) => Math.round(x * 255))); nrm.push(...smoothAt(f.corners[j], n)); R.count += 1;
    }
  }
  // the shadow's frame: what stands above the water, not the sea's floor or the sea to the horizon
  const land = P.faces.filter((f, i) => L.faces[i].cls && L.faces[i].cls !== 'water' && !L.faces[i].under).flatMap((f) => f.corners);
  const sea = P.faces.filter((f, i) => L.faces[i].cls === 'water').flatMap((f) => f.corners), seaX = sea.map((c) => c[0]), seaY = sea.map((c) => c[1]);
  // (by a loop: a land with its bushes' lobes is more corners than a spread's arguments may be)
  const box = [0, 1, 2].map((k) => { let lo = Infinity, hi = -Infinity; for (const c of land) { if (c[k] < lo) lo = c[k]; if (c[k] > hi) hi = c[k]; } return [lo, hi]; });
  const isle = (P.cameras.find((c) => c.name === 'island') ?? P.cameras[0])?.worldFraming.lookAt || [0, 0, 0];
  const wetMids = P.faces.flatMap((f, i) => (L.faces[i].wet && !L.faces[i].under ? [[0, 1, 2].map((k) => f.corners.reduce((a, c) => a + c[k], 0) / f.corners.length)] : []));
  // (a land with no sea, the path's: no shore, its readings and its camera left out)
  const hasSea = L.waterZ !== null && wetMids.length > 0, shoreAt = hasSea ? wetMids.reduce((a, m) => (m[0] > a[0] ? m : a), wetMids[0]) : [isle[0] + 1, isle[1], isle[2]];
  // THE SEA ONE SURFACE: the payload's sea faces end on whole cells, so their edge on the beach is a saw; the gen-7 half
  // draws the sea as one plane at the line instead (where it meets the beach is then the beach's own contour) and fades
  // it in over the depth under it (to DEPTH_MAX, the floor's fade: the shallows show their sand), read from the land
  // rasterized from above (DEPTH_CELL metres; DEPTH_MAX deep a byte)
  const DEPTH_CELL = 0.5, DEPTH_MAX = DEEP_FADE, depthMap = !hasSea ? null : (() => {
    // (over the land's own box and a margin: past it the sea is deep)
    const x0 = box[0][0] - 10, y0 = box[1][0] - 10, nx = Math.ceil((box[0][1] + 10 - x0) / DEPTH_CELL) + 1, ny = Math.ceil((box[1][1] + 10 - y0) / DEPTH_CELL) + 1;
    const top = new Float32Array(nx * ny).fill(-Infinity);
    P.faces.forEach((f, i) => {
      if (!L.faces[i].cls || L.faces[i].cls === 'water') return;
      for (let k = 1; k + 1 < f.corners.length; k++) {
        const [a, b, c] = [f.corners[0], f.corners[k], f.corners[k + 1]], det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(det) < 1e-9) continue;
        const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - x0) / DEPTH_CELL)), i1 = Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0], c[0]) - x0) / DEPTH_CELL));
        const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) - y0) / DEPTH_CELL)), j1 = Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1], c[1]) - y0) / DEPTH_CELL));
        for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
          const x = x0 + ii * DEPTH_CELL, y = y0 + j * DEPTH_CELL, l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det, l3 = 1 - l1 - l2;
          if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
          const z = l1 * a[2] + l2 * b[2] + l3 * c[2], q = j * nx + ii; if (z > top[q]) top[q] = z;
        }
      }
    });
    const px = new Uint8Array(nx * ny * 4);
    for (let q = 0; q < nx * ny; q++) { const d = top[q] === -Infinity ? DEPTH_MAX : Math.max(0, Math.min(DEPTH_MAX, L.waterZ - top[q])); px[q * 4] = Math.round((d / DEPTH_MAX) * 255); px[q * 4 + 3] = 255; }
    return { origin: [x0, y0], cell: DEPTH_CELL, size: [nx, ny], max: DEPTH_MAX, px: b64(px) };
  })();
  // THE SCREE'S STONES (form/land-stones.js): the larger stones stood up as real ones where the scree is, lit and shadowed;
  // the finer ones stay the layer's (its normal map, its parallax near)
  // the DIRT'S TWO TONES (color-theorist/ground.js soilTones): the floor's powder and clay as targets, their bases the floor's
  // solved base moved by each target's share of the floor's (so the light that shows the floor shows them)
  // (a trail whose dress brings its dirts together, `match`: the clay nearer the powder)
  // (`relit`, the engine handoff: the powder turned toward the cube's OWN light, not the hour's. Its hour's light is the
  // engine's to cast: a powder already turned toward a moon's blue, under an engine's blue moon, is purple, seen in
  // Unreal at 23)
  const tones = soilTones(C.colour.floor, (relit ? own : light).sun.color, dress.match ? { match: dress.match } : undefined), floorLin = lin(hexRgb(C.colour.floor));
  const dirtBase = Object.fromEntries(Object.entries(tones).map(([k, t]) => [k, lin(hexRgb(t)).map((v, c) => Math.round(light.linearBases.floor[c] * v / Math.max(1e-6, floorLin[c]) * 1e4) / 1e4)]));
  // (the ground the trail's things claim, era/isekai.js ALLOT: its plants' `clear`, [x, y, r] each; no stone and no grass there)
  const CLAIMS = P0.plants?.clear?.length ? P0.plants.clear : null;
  // (a cube's own RUBBLE, `outside.rubble`: its scree's stones at its scale, a frame's knee-high blocks where a walker's
  // pebbles would be; absent, the stones as they always were)
  const RB = C.outside?.rubble;
  const STONES = landStones(P.faces, LY, { seed: 3, ...(RB ? { sizes: RB.sizes, density: RB.density * stones } : stones !== 1 ? { density: STONE_DENSITY * stones } : {}), rubble: dress.pebbles ? 0 : dress.rubble, ...(dress.pebbles ? { offTrail: true } : {}), ...(CLAIMS ? { clear: CLAIMS } : {}) }), stoneBase = light.linearBases[MAT ? MAT.scree.role : 'stone'] ?? light.linearBases.stone;
  const stonePack = Float32Array.from(STONES.flatMap((q) => [...q.at, q.r, ...q.n, q.tone, q.v]));
  // THE GRASS (gen-7): the ground seen from above at GCELL (its height, and where grass grows: a green land's level ground,
  // off the trail), read by the near blades on the page; and the FAR, rows of brushes laid along the ground both ways
  const GCELL = 0.5, grassMap = GREEN && withGrass ? (() => {
    const x0 = box[0][0] - 2, y0 = box[1][0] - 2, nx = Math.ceil((box[0][1] + 2 - x0) / GCELL) + 1, ny = Math.ceil((box[1][1] + 2 - y0) / GCELL) + 1;
    const top = new Float32Array(nx * ny).fill(-Infinity), cov = new Float32Array(nx * ny);
    P.faces.forEach((f, i) => {
      const F = L.faces[i]; if (!F.cls || F.cls === 'water' || F.cls === 'crown' || F.cls === 'wood') return;
      const n = f.normal || [0, 0, 1], green = F.cls === 'ground' && n[2] > 0.75 ? 1 : 0;
      for (let k = 1; k + 1 < f.corners.length; k++) {
        const [a, b, c] = [f.corners[0], f.corners[k], f.corners[k + 1]], det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(det) < 1e-9) continue;
        const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - x0) / GCELL)), i1 = Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0], c[0]) - x0) / GCELL));
        const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) - y0) / GCELL)), j1 = Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1], c[1]) - y0) / GCELL));
        for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
          const x = x0 + ii * GCELL, y = y0 + j * GCELL, l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det, l3 = 1 - l1 - l2;
          if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
          const z = l1 * a[2] + l2 * b[2] + l3 * c[2], q = j * nx + ii; if (z > top[q]) { top[q] = z; cov[q] = green; }
        }
      }
    });
    // (and where grass grows at all: a field wandering at two scales, so the land has its bare stretches, the grass thinning
    // out toward them rather than stopping at a line)
    // (`lawn`, a town's: its lattice's dice finalised, EVEN, so a field is as round one way as the other (the bare hash's
    // last character barely moves its high bits, and its fields run in bars along y); its lawns bare only where `bare`
    // says, a kept lawn's few worn places)
    const LW = lawn ? { ...LAWN, ...lawn } : null, hashOf = LW ? (k) => evenHash(strHash(k)) : strHash;
    const lat = (x, y, cell, tag) => { const u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v), e = (t) => t * t * (3 - 2 * t), a = e(u - i), b = e(v - j), h = (p, q) => hashOf(`3|${tag}|${p},${q}`) / 4294967296;
      return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
    const ease = (t) => t * t * (3 - 2 * t), bareFrom = LW ? LW.bare : 0.27;
    // (the green ground before the field thins it: where a patch of tall grass may stand, form/tall-grass.js)
    const green0 = tallGrass ? Float32Array.from(cov) : null;
    for (let j = 0; j < ny; j++) for (let ii = 0; ii < nx; ii++) { const x = x0 + ii * GCELL, y = y0 + j * GCELL, n = 0.65 * lat(x, y, 7, 'grass-at') + 0.35 * lat(x, y, 2.5, 'grass-at2'); cov[j * nx + ii] *= ease(Math.min(1, Math.max(0, (n - bareFrom) / 0.2))); }
    // (none where snow lies, whatever its depth: a winter's ground is the snow's, the grass under it; a snow line's land
    // keeps its grass below the line; era/snow.js snowMap)
    if (snow) {
      const S = Buffer.from(snow.px, 'base64'), [sx, sy] = snow.size;
      for (let j = 0; j < ny; j++) for (let ii = 0; ii < nx; ii++) {
        const si = Math.round((x0 + ii * GCELL - snow.origin[0]) / snow.cell), sj = Math.round((y0 + j * GCELL - snow.origin[1]) / snow.cell);
        if (si >= 0 && sj >= 0 && si < sx && sj < sy) cov[j * nx + ii] *= 1 - S[(sj * sx + si) * 4] / 255;
      }
    }
    // (off the trail: the path's mask takes the grass, its weight past a half)
    if (PM) for (let j = 0; j < ny; j++) for (let ii = 0; ii < nx; ii++) {
      const x = x0 + ii * GCELL, y = y0 + j * GCELL, pi = Math.round((x - PM.origin[0]) / PM.cell), pj = Math.round((y - PM.origin[1]) / PM.cell);
      if (pi >= 0 && pj >= 0 && pi < PM.size[0] && pj < PM.size[1]) { const d = PM.dist[pj * PM.size[0] + pi] - PM.inside[pj * PM.size[0] + pi]; cov[j * nx + ii] *= Math.min(1, Math.max(0, (d - 0.1) / 0.6)); }
    }
    // (nor in the ground a thing has claimed, CLAIMS: none up through a stone, a trunk or a bush, thinning and shortening
    // toward it over GRASS_OFF, so no blade leans into it and no bare ring is cut)
    if (CLAIMS) for (const [cx, cy, r] of CLAIMS) {
      const R = r + GRASS_OFF, i0 = Math.max(0, Math.floor((cx - R - x0) / GCELL)), i1 = Math.min(nx - 1, Math.ceil((cx + R - x0) / GCELL));
      const j0 = Math.max(0, Math.floor((cy - R - y0) / GCELL)), j1 = Math.min(ny - 1, Math.ceil((cy + R - y0) / GCELL));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) cov[j * nx + ii] *= ease(Math.min(1, Math.max(0, (Math.hypot(x0 + ii * GCELL - cx, y0 + j * GCELL - cy) - r) / GRASS_OFF)));
    }
    // (TALL GRASS, form/tall-grass.js: a stealth land's grass its patches', whole there on green ground, the trail's and
    // the claims' masks not read inside them, so what is drawn is what hides; elsewhere none, or the land's own)
    if (tallGrass) for (let j = 0; j < ny; j++) for (let ii = 0; ii < nx; ii++) {
      const q = j * nx + ii, pc = green0[q] * patchCover(x0 + ii * GCELL, y0 + j * GCELL, tallGrass.patches);
      cov[q] = tallGrass.elsewhere === 'grass' || tallGrass.elsewhere === 'paint' || tallGrass.elsewhere === 'meadow' ? Math.max(cov[q], pc) : pc;
    }
    // (and how each patch stands: the share of its ground that is level and green, where its grass grows, and that ground's
    // mean height, its foot; world-scene.js lays its veil there, or none where too little grows)
    const patchRead = tallGrass ? tallGrass.patches.map((p) => {
      let n = 0, g = 0, z = 0;
      const i0 = Math.max(0, Math.floor((p.at[0] - p.r - x0) / GCELL)), i1 = Math.min(nx - 1, Math.ceil((p.at[0] + p.r - x0) / GCELL));
      const j0 = Math.max(0, Math.floor((p.at[1] - p.r - y0) / GCELL)), j1 = Math.min(ny - 1, Math.ceil((p.at[1] + p.r - y0) / GCELL));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
        if (Math.hypot(x0 + ii * GCELL - p.at[0], y0 + j * GCELL - p.at[1]) > p.r) continue;
        const q = j * nx + ii; n++;
        if (green0[q] > 0.5 && top[q] > -Infinity) { g++; z += top[q]; }
      }
      return { at: p.at, r: p.r, h: p.h, share: n ? Math.round((g / n) * 100) / 100 : 0, z: g ? Math.round((z / g) * 1000) / 1000 : null };
    }) : null;
    let zlo = Infinity, zhi = -Infinity; for (const z of top) if (z > -Infinity) { zlo = Math.min(zlo, z); zhi = Math.max(zhi, z); }
    const span = Math.max(1e-6, zhi - zlo), px = new Uint8Array(nx * ny * 4);
    // (the sward: how long the grass is, a mood's choice: tall everywhere, short everywhere, or a share of the grass laid as
    // short areas a couple of dozen metres across, each wholly one or the other, eased over a seam: the field's rank over
    // the grass's own cells, so the share is the land's whatever its size)
    // (a cell of grass: one the map shows as any cover at all)
    // (and its MEDIUM areas, SWARD_MEDIUM: a field of their own, finer, ranked over the grass to their share; where a short
    // area and a medium one meet the short holds, and a tall area eases into a short one through a medium seam)
    const shortShare = sward === 'short' ? 1 : sward === 'tall' || !sward ? 0 : sward.short ?? 0, cellXY = (q) => [x0 + (q % nx) * GCELL, y0 + Math.floor(q / nx) * GCELL], isGrass = (q) => Math.round(cov[q] * 255) > 0;
    const mediumShare = sward === 'short' ? 0 : sward && typeof sward === 'object' && sward.medium !== undefined ? sward.medium : SWARD_MEDIUM.share;
    const swardF = (x, y) => 0.7 * lat(x, y, SWARD_CELL, 'sward') + 0.3 * lat(x, y, SWARD_CELL / 3, 'sward2');
    const mediumF = (x, y) => 0.7 * lat(x, y, SWARD_MEDIUM.cell, 'sward-medium') + 0.3 * lat(x, y, SWARD_MEDIUM.cell / 3, 'sward-medium2');
    const ranked = (share, f) => (share > 0 && share < 1 ? Float64Array.from(cov.reduce((a, c, q) => (isGrass(q) ? (a.push(f(...cellXY(q))), a) : a), [])).sort() : null);
    const rankIn = (R, f) => { let lo = 0, hi = R.length; while (lo < hi) { const m = (lo + hi) >> 1; if (R[m] < f) lo = m + 1; else hi = m; } return lo / Math.max(1, R.length); };
    const areaAt = (share, R, f) => (x, y) => (share >= 1 ? 1 : share <= 0 || !R?.length ? 0 : ease(Math.min(1, Math.max(0, (share - rankIn(R, f(x, y))) / SWARD_SEAM + 0.5))));
    const shortAt = areaAt(shortShare, ranked(shortShare, swardF), swardF), mediumAt = areaAt(mediumShare, ranked(mediumShare, mediumF), mediumF);
    // (a stealth land's TALL GRASS, form/tall-grass.js: its patches the tall sward, the page's stand; the land's own grass
    // round them, where it has any, short, never the stand: grass that hides nothing is never drawn as grass that does)
    // (a MEADOW round the patches, `elsewhere: 'meadow'`: the land's own lengths there, short and medium, never tall)
    const lengthAt = tallGrass ? (tallGrass.elsewhere === 'meadow' ? (x, y) => (patchCover(x, y, tallGrass.patches) > 0.35 ? 0 : Math.max(0.5, shortAt(x, y), 0.5 * mediumAt(x, y))) : (x, y) => (patchCover(x, y, tallGrass.patches) > 0.35 ? 0 : 1)) : (x, y) => Math.max(shortAt(x, y), 0.5 * mediumAt(x, y));
    for (let q = 0; q < nx * ny; q++) { const zq = top[q] === -Infinity ? 0 : Math.round(((top[q] - zlo) / span) * 65535); px[q * 4] = zq >> 8; px[q * 4 + 1] = zq & 255; px[q * 4 + 2] = Math.round(cov[q] * 255); px[q * 4 + 3] = Math.round(lengthAt(...cellXY(q)) * 255); }
    // (the drifts: each its own field at a finer cell, ranked to its share over the grass's cells no drift named before it
    // has taken, a channel each; so each holds its share of the land's grass, and no two share a cell)
    const dpx = drifts.length ? new Uint8Array(nx * ny * 4) : null, nGrass = cov.reduce((a, c, q) => a + (isGrass(q) ? 1 : 0), 0);
    drifts.forEach((Dr, k) => {
      const f = (x, y) => 0.7 * lat(x, y, DRIFT_CELL, `drift:${Dr.id}`) + 0.3 * lat(x, y, DRIFT_CELL / 3, `drift2:${Dr.id}`);
      const free = (q) => { if (!isGrass(q)) return false; for (let e = 0; e < k; e++) if (dpx[q * 4 + e] > 127) return false; return true; };
      const R = []; for (let q = 0; q < nx * ny; q++) if (free(q)) R.push(f(...cellXY(q)));
      if (!R.length) return;
      const S = Float64Array.from(R).sort(), share = Math.min(1, (Dr.share * nGrass) / S.length);
      const rank = (v) => { let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < v) lo = m + 1; else hi = m; } return lo / S.length; };
      for (let q = 0; q < nx * ny; q++) if (free(q)) dpx[q * 4 + k] = Math.round((share >= 1 ? 1 : ease(Math.min(1, Math.max(0, (share - rank(f(...cellXY(q)))) / DRIFT_SEAM + 0.5)))) * 255);
    });
    const at = (x, y) => { const ii = Math.round((x - x0) / GCELL), j = Math.round((y - y0) / GCELL); if (ii < 0 || j < 0 || ii >= nx || j >= ny) return null; const q = j * nx + ii; return top[q] === -Infinity ? null : { z: top[q], c: cov[q] }; };
    // (no grass anywhere, a land wholly under snow: no grass on the page at all)
    if (!cov.some((v) => v > 1e-3)) return null;
    return { origin: [x0, y0], cell: GCELL, size: [nx, ny], z: [zlo, span], px: b64(px), at, ...(dpx ? { drift: b64(dpx) } : {}), ...(tallGrass ? { stand: standOf(tallGrass.patches), patches: patchRead, ...(tallGrass.elsewhere === 'grass' ? { field: fieldOf() } : tallGrass.elsewhere === 'paint' ? { field: { paint: true } } : {}) } : {}) };
  })() : null;
  // the far: fins along the ground in rows three ways (60° apart, ROW apart, SEG long), each row's line wandering so the
  // rows weave rather than rule, each fin from the ground up a height that wanders (its bristles drawn on the page), only
  // where grass grows; the page dissolves them in past the near blades
  const ROW = 0.9, SEG = 0.8, brush = { pos: [], uvh: [] }, cx0 = (box[0][0] + box[0][1]) / 2, cy0 = (box[1][0] + box[1][1]) / 2, half = Math.hypot(box[0][1] - box[0][0], box[1][1] - box[1][0]) / 2;
  const u01b = (k) => strHash(k) / 4294967296;
  // (the drifts' plants, the library's, their colours carried into the cube's light by the ratio its grass was solved by)
  const gTarget = C.colour.grass ? lin(hexRgb(C.colour.grass)) : null;
  const gRatio = gTarget ? light.linearBases.grass.map((v, k) => v / Math.max(1e-6, gTarget[k])) : [1, 1, 1];
  const driftKinds = grassMap?.drift ? drifts.map((d) => driftForms(d, gRatio)) : null;
  // (and the weeds any grass carries a few of, the same way)
  const weedKinds = grassMap ? weedForms(gRatio) : null;
  // (`grass: 'map'`, the World page's read: the map alone, the page grows its brush; channels/form-grass.js)
  if (grassMap && withGrass !== 'map') for (let dir = 0; dir < 3; dir++) {
    const a = (dir * Math.PI) / 3 + 0.21, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
    for (let r = -half; r <= half; r += ROW) for (let u = -half; u < half; u += SEG) {
      // (the row's offset at each end: its own wander, shared by the fins either side so the row runs on unbroken)
      const off = (uu) => (u01b(`w|${dir}|${r.toFixed(2)}|${uu.toFixed(2)}`) - 0.5) * ROW * 0.7;
      const P0 = [cx0 + ux * u + vx * (r + off(u)), cy0 + uy * u + vy * (r + off(u))], P1 = [cx0 + ux * (u + SEG) + vx * (r + off(u + SEG)), cy0 + uy * (u + SEG) + vy * (r + off(u + SEG))];
      const g0 = grassMap.at(...P0), g1 = grassMap.at(...P1);
      if (!g0 || !g1 || g0.c < 0.5 || g1.c < 0.5) continue;
      const h0 = (0.18 + 0.24 * u01b(`b|${dir}|${r.toFixed(2)}|${u.toFixed(2)}`)) * (0.5 + 0.5 * g0.c), h1 = (0.18 + 0.24 * u01b(`b|${dir}|${r.toFixed(2)}|${(u + SEG).toFixed(2)}`)) * (0.5 + 0.5 * g1.c);
      const q = [[...P0, g0.z - 0.02], [...P1, g1.z - 0.02], [...P1, g1.z + h1], [...P0, g0.z + h0]];
      for (const k of [0, 1, 2, 0, 2, 3]) { brush.pos.push(...q[k]); brush.uvh.push(u + (k === 1 || k === 2 ? SEG : 0), k >= 2 ? 1 : 0, k === 2 ? h1 : k === 3 ? h0 : 0); }
    }
  }

  return { P, L, own, light, sun, view, sees, water, bases, LAYERS, GREEN, LY, TEX, A, means, png, dicePng, SD_IN, PM, pathTex, roleBase, FADE, underAt,
    ranges, pos, c7, spl, nrm, faceOf, cornerOf, land, sea, seaX, seaY, box, isle, wetMids, hasSea, shoreAt, DEPTH_CELL, DEPTH_MAX, depthMap,
    tones, dirtBase, STONES, stonePack, stoneBase, GCELL, grassMap, driftKinds, weedKinds, ROW, SEG, brush, dress, moss,
    // (the layers' tiling, a cube's `outside.tiling`: 'stochastic', each tile sampled at offsets a slow noise picks)
    tiling: C.outside?.tiling === 'stochastic' ? 'stochastic' : null, MAT,
    // (an airless cube, its heavens' void: its sky holds no air, channels/form-sky.js)
    airless: !!(C.light && C.light.heavens && C.light.heavens.void),
    // the rock's relief (form/rock-relief.js): the cliff's ledges and cracks as a map the page displaces its faces by
    relief: relief ? reliefMap(readRelief(relief), { seed: reliefSeed }) : null };
}

export function formPayload(R) {
  const { P, L, light, sun, bases, water, LAYERS, GREEN, TEX, A, means, png, dicePng, SD_IN, pathTex, ranges, pos, c7, spl, nrm, box, seaX, seaY, hasSea, depthMap, dirtBase, STONES, stonePack, stoneBase, dress, relief, moss, grassMap, driftKinds, weedKinds } = R;
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  return {
    hides: [...new Set(P.faces.filter((f, i) => L.faces[i].cls).map((f) => f.group))].sort(),
    // (the stage's far ring, its ridges past the level, which the form draws as its far land: channels/form-land.js FAR_LAND)
    far: [...new Set(P.faces.filter((f, i) => !L.faces[i].cls && FAR_GROUPS.has(f.group)).map((f) => f.group))].sort(),
    // (an underground page, a cavern, has no sky: null, and the page draws none; an airless cube's, its heavens' void, a
    // sky with no air in it: channels/form-sky.js)
    sun, sky: P.sky && Array.isArray(P.sky.zenith) && Array.isArray(P.sky.horizon) ? { zenith: P.sky.zenith, horizon: P.sky.horizon, ...hazeUnder(light), ...(R.airless ? { void: true } : {}) } : null, box, waterZ: L.waterZ, deep: L.deep,
    seabed: hasSea ? { x: [seaX.reduce((a, v) => Math.min(a, v), Infinity), seaX.reduce((a, v) => Math.max(a, v), -Infinity)], y: [seaY.reduce((a, v) => Math.min(a, v), Infinity), seaY.reduce((a, v) => Math.max(a, v), -Infinity)], z: L.waterZ - DEEP_FADE - 1 } : null,
    // (a class only some lands draw, OPT_CLASSES, listed only where one of its faces stands: none of it on a land without)
    classes: Object.fromEntries(Object.entries(LAND_CLASSES).filter(([k]) => !OPT_CLASSES.has(k) || L.faces.some((F) => F.cls === k)).map(([k, K]) => [k, K.rough])),
    ranges, pos: b64(Float32Array.from(pos)), c7: b64(Uint8Array.from(c7)), spl: b64(Uint8Array.from(spl)), nrm: b64(Int8Array.from(nrm)),
    wet: { z: L.waterZ, band: WET_BAND, tone: WET_TONE, rough: WET_ROUGH },
    light: { sun: light.sun.linear, ambient: light.ambient.linear, sea: { base: bases.water } },
    dress: { surface: dress.surface, clay: dress.clay, rubble: dress.rubble, dust: dress.dust, patches: ['worn', 'damp', 'gravel'].map((k) => (dress.patches.includes(k) ? 1 : 0)), reach: PATH_REACH, sdIn: SD_IN, ...(dress.pebbles ? { pebbles: dress.pebbles } : {}) },
    // (the stones' shapes as the rock studies break a rock, form/land-stones.js stoneForms: chipped near, the block far)
    stones: { n: STONES.length, shapes: SHAPES, base: stoneBase, px: b64(new Uint8Array(stonePack.buffer)),
      forms: Object.fromEntries(Object.entries(stoneForms()).map(([k, L]) => [k, L.map((f) => ({ pos: b64(new Uint8Array(f.pos.buffer)), nrm: b64(Int8Array.from(f.nrm, (x) => Math.round(x * 127))) }))])) },
    layers: { base: png(A.base), normal: png(A.normal), orm: png(A.orm), mean: means, tile: LAYERS.map((Ly) => Ly.metres), keys: Object.keys(LAYER_OF),
      pathBase: dress.surface === 'sand' ? light.linearBases.sand : dirtBase.powder, clayBase: dirtBase.clay, underBase: light.linearBases.grass.map((v) => r4(v * 0.82)),
      green: GREEN, stoneBase: R.stoneBase ?? light.linearBases.stone, dice: dicePng, size: TEX, ...(moss ? { moss } : {}),
      // (a cube's materials: each natural layer's metalness and its roughness over its cut's own)
      ...(R.MAT ? { metal: ['rock', 'scree', 'soil', 'sand'].map((k) => R.MAT[k].metal), roughs: ['rock', 'scree', 'soil', 'sand'].map((k) => R.MAT[k].rough ?? 1) } : {}) },
    path: pathTex, depth: depthMap, ...(R.tiling ? { tiling: R.tiling } : {}), ...(R.lean ? { lean: true } : {}),
    // (a works' floors of grating, local-meru/works.js: plates a frame stands on, ray-cast and never drawn)
    ...(P.faces.some((f) => f.group === 'works:floor') ? { ghosts: ['works:floor'] } : {}),
    // (the grass's ground map: its height and where grass grows, at GCELL; channels/form-grass.js draws the grass from it)
    grass: grassMap && { origin: grassMap.origin, cell: grassMap.cell, size: grassMap.size, z: grassMap.z, px: grassMap.px, base: light.linearBases.grass,
      // (the drifts: their map, a channel each, and their plants)
      ...(driftKinds ? { drifts: { px: grassMap.drift, kinds: driftKinds } } : {}), ...(weedKinds ? { weeds: weedKinds } : {}),
      // (a stealth land's tall grass, form/tall-grass.js: its clump, drawn at every distance)
      ...(grassMap.stand ? { stand: grassMap.stand } : {}), ...(grassMap.field ? { field: grassMap.field } : {}) },
    // (the relief's heights in 16 bits over its range, row by row up the face)
    relief: relief && { tile: relief.tile, size: relief.size, lo: r4(relief.lo), hi: r4(relief.hi), px: b64(new Uint8Array(Uint16Array.from(relief.h, (v) => Math.round(((v - relief.lo) / Math.max(1e-6, relief.hi - relief.lo)) * 65535)).buffer)) },
  };
}
