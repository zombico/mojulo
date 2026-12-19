/**
 * THE ENGINE HANDOFF (the `engine-handoff` theme): what an engine is handed of a mojulo world, written once and read by
 * every engine's adapter (Godot, Unity, Unreal, Blender), never a game's rules. The web is the game, end to end; an
 * engine gets the polygon-level work: the ASSETS (every surface as a material the engine lights, the form render's
 * instances), the ANIMATION (the rigs, clips and faces the GLB already carries) and the LEVELS (layout, light, colliders
 * and markers).
 *
 * It reads the world in the form render (gen-7, era/eras.js): a surface carries its material and its form, never light,
 * which is how an engine lights a scene. The read is unshaded (`handoff: true` lets the form render's land read run under
 * it, worlds/world-scene.js), so a surface not yet built as form leaves as ALBEDO UNLIT: its own colour, no light baked
 * in, under a lit material the engine shades.
 *
 *   resolveHandoff(sketch, { what? }) → { kind, payload, exported, instances, materials, level, ledger, stands, lamps }
 *     what      'level' (a world, default) | 'asset' (one thing by ref)
 *     exported  facesToGlb's result: the GLB, lit (glTF metal-rough, no unlit extension), the instances in it
 *     ledger    { version, era, what, carried: { faces, instances: { <set>: n } }, stays: [what stayed the web's],
 *                 left?: { clouds: n } (`clouds: false`: the painted clouds' cards left out, an engine's own sky instead) }
 *     stands    figureStands: { <figure>: '<figure>:<clip>' }, the clip whose first frame each rigged figure stands in on
 *               the page at its clock's zero (none: at its rest)
 *     lamps     the GLB node names of the room's lamps (roomLamps: `light:form:lamp:<i>`), carried as handoff.json's `lamps`
 *     level     the level record (levelRecord), read off the level as it is played (worlds/world-scene.js levelSketch)
 *   stoneInstances(stones) → [instance set]: the form land's scree stones (form/land-stones.js), one set per shape, size
 *     and tone, each stone a node turned to its ground's normal and yawed by its index, as the World page stands them
 *   dressedMaterials(keys, textures?) → { <key>: { base, normal, orm, height, depth, metres, rough } }: each tile key painted by the
 *     matte painter (matte-paint/dressed.js, the `dressed` generator) painted again as material: its colour under no light,
 *     its relief's tangent-space normal, glTF's ORM (occlusion red, roughness green, no metal) and its height as its own
 *     grey map over `depth` metres, for an engine's parallax. A tile painted any other way keeps its paint (its light
 *     painted in, the ledger says so). Given the export's `textures`, a detail tile (matte-paint/detail.js: a town's
 *     wall or roof dressed by a word) leaves with the relief of the cut it was painted from, its colour the tile as it is
 *   landParts(land) → [instance set]: the form render's land (form/land-read.js formPayload), each part of it (a ground
 *     class: rock, scree, soil, sand, the trail's, the shallows' floor) a mesh of its own, shaded smooth as the page
 *     shades it, each corner its palette-solved base colour (the albedo a plain glTF reader shows) and, on the layered
 *     ground, its four layers' weights (`_SPLAT`, and the same bytes as TEXCOORD_2 and _3) with the layers' atlases, their
 *     tiles and their means, and all else the page's ground reads (the scree's dice, the trail's mask and dress, the bases,
 *     the moss, the wet line) in its material's `extras.mojulo.terrain`: what an engine's terrain shader blends (each layer
 *     along the face's dominant axis, by weight and by its own height, as the page does). The painted faces it stands for
 *     leave the export, its painted water too where it has a sea's depth (`seaPlane`), else the sea stays the painted one
 *   seaPlane(land) → [instance set]: the sea as the page draws it, one plane at the water's height over the bed, in the
 *     sea's colour at 0.9, its depth map, its fade toward the shore and the sky's light on its colour (`irradiance`,
 *     SEA_SKY_SHARE) in its material's `extras.mojulo.sea`
 *   roomLamps(room) → [glTF point light]: a room's lamps under the form render's solve (form/room-light.js): each where
 *     its flame is, its solved key as its colour and, in a renderer's units, its strength (π × the key's level: out =
 *     base × light, form/room-light.js), its reach its radius. With them its surfaces leave as their solved bases, so the
 *     engine's lamps light them as the page's bake does
 *   levelRecord(sketch, payload) → the LEVEL a developer wires (the GLB's scene extras `moj:handoff`, and the handoff's
 *     `level`): its environment (the sky, the sun at the level's hour, the ambient, the hour itself), its markers (the
 *     spawn, every entity as the node `entity:<id>` carries it, with its part in the loop: the pilot, a seat's body, a
 *     foe with its mind's rank and skill, a thing; the anchors; the cameras), its CONTRACT (the level's game channel,
 *     synthesized from its mechanics as the game resolves it: what it produces, consumes and audits, its doors), its SEATS
 *     (a couch level: each seat's number, label, colour, body and spawn, the screen they share, their lives) and its
 *     REFERENCE (the web build and the bible pages of the same recipe). Every name derives from the recipe (an entity's
 *     id, an anchor's id, a camera's name), never from an order, so a re-handoff of a changed recipe names what did not
 *     change as it was
 *   floraInstances(flora) → [instance set]: the form render's plants (form/flora-read.js), per template its wood on its
 *     bark (base, normal, ORM, the height in the extras) and its crown (its clumps merged in its own space as the page
 *     merges them, each leaf's normal bent toward the crown's outside, as the page's shader bends it), each plant a node
 *     of each, turned about +Z and scaled to its height
 *
 * Built so far: the albedo floor, the scree's stones, the plants, the dressed faces, the land as form, its rock's relief
 * as geometry, a room's lamps over its solved bases, and the level record. Colliders as meshes and the files beside the
 * handoff (the web build, the sound) join as their phases land.
 */
import { resolveWorldScene, levelSketch } from '../worlds/world-scene.js';
import { geocubeMoonlitOf } from '../era/geocube.js';
import { landField, fieldStandsForPart, HANDOFF_LANDS } from './land-field.js';
import { facesToGlb } from './scene-gltf.js';
import { FLORA_BUDGET_MOST } from '../form/flora-read.js';
import { stoneForms, SINK, STONE_N, RUBBLE_AT, RUBBLE_SPREAD, RUBBLE_ON } from '../form/land-stones.js';
import { dressedMaterial } from '../matte-paint/dressed.js';
import { FORM_ROUGH } from '../form/room-form.js';
import { detailSpec } from '../matte-paint/detail.js';
import { masonrySurface, generatedSpecOf, encodePng, encodePngGrey, encodePngRgba } from '../landscape/surface-textures.js';
import { ATLAS_LAYERS } from '../form/land-read.js';
import { GROUND_PARALLAX } from './channels/form-land.js';
import { levelSceneExtras, levelCameras } from './scene-gltf-level.js';
import { synthesizeLevel } from '../game/level-synth.js';
import { normalizeLevelContract } from '../game/level-contract.js';
import { buildSeatsKernel } from '../controls/seats-kernel.js';

export const HANDOFF_VERSION = 'handoff/0';
export const HANDOFF_WHATS = Object.freeze(['level', 'asset']);
/** The form render the handoff reads, whatever the recipe's own era. */
export const HANDOFF_ERA = 'gen-7';

// (what the page draws that the handoff does not carry yet: each leaves the ledger as the phase that adds it lands)
const STAYS = Object.freeze([
  'the layered ground\'s blend: what it reads is carried (the weights, the atlases, the scree\'s dice, the trail\'s mask and dress, the bases, the moss, the wet line) for an engine\'s terrain shader, Godot\'s ported (handoff-godot/handoff_terrain.gdshader); a plain reader sees each corner\'s solved colour; the dunes\' and the snow\'s layers are the page\'s',
  'the stones\' skin (the rock layer\'s tile over them): each stone leaves in its solved colour',
  'each plant\'s own tint (a template\'s plants leave in their mean leaf and bark colour), the wind, the sprays near the eye, the far levels of detail (an engine makes its own), a needled crown\'s needles, a shrub\'s blossoms and berries',
  'a tile painted other than from relief (its light painted in): it leaves as its paint',
  'the grass and its drifts',
  'a room\'s baked bounce and ambient (its lamps leave as lights, its surfaces as their solved bases)',
  'a level\'s rules (its cues, its HUD, its minds\' decisions): its contract, markers and seats are carried as data for a developer to wire',
]);

// (the page's per-stone jitter, channels/form-land.js: the same hash, so a stone stands as wide and as deep as on the page)
const hsh = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const r5 = (v) => Math.round(v * 1e5) / 1e5;
// (a stone whose radius is under CAST_R takes the far shape, its block of fractures; the page's own split)
const CAST_R = 0.18, PER = 9, YAW = 2.399;

// the rotation that takes +Z to the unit normal n (three's setFromUnitVectors), then the yaw `a` about +Z after it
function standOn(n, a) {
  const l = Math.hypot(n[0], n[1], n[2]) || 1, x = n[0] / l, y = n[1] / l, z = n[2] / l;
  let q;
  if (z < -1 + 1e-6) q = [0, -1, 0, 0];
  else { const w = 1 + z, k = Math.hypot(-y, x, 0, w); q = [-y / k, x / k, 0, w / k]; }
  const s = Math.sin(a / 2), c = Math.cos(a / 2);
  // q × (0, 0, s, c)
  return [q[3] * 0 + q[0] * c + q[1] * s - q[2] * 0, q[3] * 0 - q[0] * s + q[1] * c + q[2] * 0, q[3] * s + q[0] * 0 - q[1] * 0 + q[2] * c, q[3] * c - q[0] * 0 - q[1] * 0 - q[2] * s];
}

export function stoneInstances(stones) {
  if (!stones || !stones.n) return [];
  const buf = Buffer.from(stones.px, 'base64'), SP = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const forms = stoneForms();
  const sets = new Map();
  for (let i = 0; i < stones.n; i++) {
    const o = i * PER, r = SP[o + 3], v = SP[o + 8], big = r >= CAST_R, tone = Math.round(SP[o + 7] * 10) / 10;
    const key = `${v}:${big ? 'near' : 'far'}:${tone.toFixed(1)}`;
    if (!sets.has(key)) {
      const F = forms[big ? 'near' : 'far'][v];
      sets.set(key, { name: `form:stones:${v}:${big ? 'near' : 'far'}:${tone.toFixed(1)}`, positions: Float32Array.from(F.pos), normals: Float32Array.from(F.nrm),
        color: stones.base.map((c) => r5(Math.min(1, c * tone))), roughness: 0.85, transforms: [] });
    }
    sets.get(key).transforms.push({
      translation: [r5(SP[o]), r5(SP[o + 1]), r5(SP[o + 2])],
      rotation: standOn([SP[o + 4], SP[o + 5], SP[o + 6]], i * YAW).map(r5),
      scale: [r5(r * (0.9 + 0.3 * hsh(i, 1))), r5(r * (0.8 + 0.3 * hsh(i, 2))), r5(r)],
    });
  }
  return [...sets.keys()].sort().map((k) => sets.get(k));
}

// --- the dressed faces (the matte painter's tiles, read as the material they were painted from) ---

const dressedCache = new Map();
const pngUrl = (buf) => `data:image/png;base64,${buf.toString('base64')}`;
export function dressedMaterials(keys, textures = null) {
  const out = {};
  for (const key of [...new Set(keys)].sort()) {
    // (a DETAIL tile, matte-paint/detail.js: a town's wall or roof dressed by a word. Its relief is the dressed cut it
    // was painted from; its colour stays the tile the export already carries, the face's own colour its hue)
    const D = typeof key === 'string' && textures && typeof textures[key] === 'string' ? detailSpec(key) : null;
    if (D && D.cfg.gen !== 'stone-brick') {
      const ck = `detail|${key}`;
      if (!dressedCache.has(ck)) {
        const rough = FORM_ROUGH[D.cfg.cut] ?? 0.85;
        let M = null; try { M = dressedMaterial(D.cfg, { size: 512, seed: D.seed, rough }); } catch { dressedCache.set(ck, null); }
        if (M) {
          let lo = Infinity, hi = -Infinity; for (const h of M.height) { if (h < lo) lo = h; if (h > hi) hi = h; }
          const span = Math.max(1e-6, hi - lo), grey = Buffer.alloc(M.W * M.H);
          for (let k = 0; k < grey.length; k++) grey[k] = Math.round(((M.height[k] - lo) / span) * 255);
          dressedCache.set(ck, { normal: pngUrl(encodePng(M.normal, M.W, M.H)), orm: pngUrl(encodePng(M.orm, M.W, M.H)), height: pngUrl(encodePngGrey(grey, M.W, M.H)), depth: r5(span), metres: D.cfg.metres ?? 2, rough });
        }
      }
      if (dressedCache.get(ck)) out[key] = { base: textures[key], ...dressedCache.get(ck) };
      continue;
    }
    const spec = typeof key === 'string' ? generatedSpecOf(key) : null;
    if (!spec || spec.gen !== 'dressed') {
      if (typeof key === 'string' && textures?.[key]) {
        const stone = masonrySurface(key);
        if (stone && stone.base === textures[key]) out[key] = stone;
      }
      continue;
    }
    if (dressedCache.has(key) && !dressedCache.get(key)) continue;
    if (!dressedCache.has(key)) {
      // (a cut that paints without a relief has no material: it keeps its paint)
      const rough = FORM_ROUGH[spec.cfg.cut] ?? 0.85;
      let M = null; try { M = dressedMaterial(spec.cfg, { size: spec.size, seed: spec.seed, rough }); } catch { dressedCache.set(key, null); continue; }
      let lo = Infinity, hi = -Infinity; for (const h of M.height) { if (h < lo) lo = h; if (h > hi) hi = h; }
      const span = Math.max(1e-6, hi - lo), grey = Buffer.alloc(M.W * M.H);
      for (let k = 0; k < grey.length; k++) grey[k] = Math.round(((M.height[k] - lo) / span) * 255);
      dressedCache.set(key, { base: pngUrl(encodePng(M.baseColor, M.W, M.H)), normal: pngUrl(encodePng(M.normal, M.W, M.H)), orm: pngUrl(encodePng(M.orm, M.W, M.H)),
        height: pngUrl(encodePngGrey(grey, M.W, M.H)), depth: r5(span), metres: spec.cfg.metres ?? 2, rough });
    }
    if (dressedCache.get(key)) out[key] = dressedCache.get(key);
  }
  return out;
}

// --- the land as form (the page's channels/form-land.js parts, without three) ---

const LIN8 = Float32Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const i8 = (s) => { const b = Buffer.from(s, 'base64'); return new Int8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
/** The painted groups the form's land stands for; its water too where the land has a sea's depth (the sea leaves as a
 *  plane over it, `seaPlane`), else the sea leaves painted. */
export const landHides = (land) => (land?.hides ?? []).filter((g) => !/:water$/.test(g) || !!seaOf(land));

// (a land whose sea the page draws as a plane faded over its depth: its water's height, its bed's extent, its depth map)
const seaOf = (land) => (land && land.depth && land.seabed && Number.isFinite(land.waterZ) ? land : null);

/** The sea as the page draws it (channels/form-land.js): one plane at the water's height over the bed's extent, in the
 *  sea's colour, see-through at 0.9 and faded to nothing toward the shore by the depth under it (the map's red over
 *  `max` metres, 1 off the map), its roughness the water class's, the sky in its reflection. A plain reader sees the
 *  plane at 0.9; an engine's water reads `sea` (its depth map placed on the plan) in its material's extras. */
export const SEA_OPACITY = 0.9;
/** The sky's light on the sea's colour (`sea.irradiance`): the page's sea takes its envMap's diffuse light as three gives a
 *  standard material (the sky dome's PMREM read at roughness 1 along the normal, × the base, less what it reflects), over
 *  the ambient and the sun. For the page's dome, mix(horizon, zenith, max(z, 0)^0.6) in linear light, an up-facing
 *  normal reads the horizon's colour this share of the way to the zenith's: measured off three r184's PMREM (the cosine-
 *  weighted mean, 2 / 2.6 = 0.769, is a little more than three's filter gives). */
export const SEA_SKY_SHARE = 0.72607;
export function seaPlane(land) {
  const L = seaOf(land);
  if (!L) return [];
  const Q = L.depth, B = L.seabed, z = L.waterZ, [x0, x1] = B.x, [y0, y1] = B.y;
  const positions = Float32Array.from([x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z]);
  const normals = Float32Array.from({ length: 18 }, (_, i) => (i % 3 === 2 ? 1 : 0));
  const base = L.light?.sea?.base ?? '#2a6f8f', rgb = [1, 3, 5].map((i) => LIN8[parseInt(base.slice(i, i + 2), 16)]);
  // (the dome's light on the up-facing plane, linear: what the page's envMap adds to the sea's colour)
  const sky = L.sky && Array.isArray(L.sky.zenith) && Array.isArray(L.sky.horizon)
    ? L.sky.horizon.map((h, k) => r5(LIN8[h] + (LIN8[L.sky.zenith[k]] - LIN8[h]) * SEA_SKY_SHARE)) : null;
  return [{ name: 'form:sea', positions, normals, transforms: [{ translation: [0, 0, 0] }], color: rgb.map(r5), roughness: L.classes?.water ?? 0.06, alpha: SEA_OPACITY,
    sea: { depth: pngUrl(encodePngRgba(Buffer.from(Q.px, 'base64'), Q.size[0], Q.size[1])), origin: Q.origin.map((v) => r5(v - Q.cell / 2)),
      metres: Q.size.map((n) => r5(n * Q.cell)), max: Q.max, z: r5(z), opacity: SEA_OPACITY, ...(sky ? { irradiance: sky } : {}) } }];
}

// THE ROCK'S RELIEF AS GEOMETRY (the page's reliefPart, channels/form-land.js): a cliff's triangles cut into a finer
// grid (NS a side) and every point pushed along its normal by the relief (form/rock-relief.js, read along the face's two
// side axes as the page reads it), by how steep it stands; a corner shared with another part stays where it is, so the
// cliff meets the land round it without a gap; the cut faces' normals their own, blended back to the land's where
// nothing moved
const sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const steepOf = (nz) => 1 - sst(0.5, 0.8, Math.abs(nz));
function reliefField(relief) {
  const b = Buffer.from(relief.px, 'base64'), q = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), sp = relief.hi - relief.lo;
  return { N: relief.size, T: relief.tile, h: Float32Array.from(q, (v) => (v / 65535 - 1) * sp) };
}
function reliefAt(RF, x, y, z, nx, ny, nz) {
  const st = steepOf(nz); if (st <= 0) return 0;
  const { N, T, h } = RF, samp = (u, v) => {
    const fx = (((u / T) % 1) + 1) % 1 * N - 0.5, fy = (((v / T) % 1) + 1) % 1 * N - 0.5, i = Math.floor(fx), j = Math.floor(fy), ax = fx - i, ay = fy - j;
    const at = (a, bb) => h[(((bb % N) + N) % N) * N + (((a % N) + N) % N)];
    return (at(i, j) * (1 - ax) + at(i + 1, j) * ax) * (1 - ay) + (at(i, j + 1) * (1 - ax) + at(i + 1, j + 1) * ax) * ay;
  };
  const aX = Math.abs(nx), aY = Math.abs(ny), bx = aX / Math.max(1e-4, aX + aY);
  const [u1, u2, w2] = aX >= aY ? [y * Math.sign(nx), -x * Math.sign(ny), 0.5 * (1 - sst(0, 0.12, bx - 0.5))] : [-x * Math.sign(ny), y * Math.sign(nx), 0.5 * (1 - sst(0, 0.12, 0.5 - bx))];
  return st * ((1 - w2) * samp(u1, z) + w2 * samp(u2, z));
}
const RELIEF_NS = 6;
function reliefCut(R, ranges, POS, COL, SPLF, NRMF, RF) {
  const key = (x, y, z) => Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500), NS = RELIEF_NS;
  const others = new Set(); for (const Q of ranges) if (Q !== R) for (let v = Q.start; v < Q.start + Q.count; v++) others.add(key(POS[v * 3], POS[v * 3 + 1], POS[v * 3 + 2]));
  const P = [], CO = [], SP = [], NI = [], WK = [], cut = [];
  const push = (p, c, sp, n, w, k) => { P.push(p[0], p[1], p[2]); CO.push(c[0], c[1], c[2]); SP.push(sp[0], sp[1], sp[2], sp[3]); NI.push(n[0], n[1], n[2]); WK.push(w); cut.push(k); };
  const corner = (v) => ({ p: [POS[v * 3], POS[v * 3 + 1], POS[v * 3 + 2]], c: [COL[v * 3], COL[v * 3 + 1], COL[v * 3 + 2]], s: [SPLF[v * 4], SPLF[v * 4 + 1], SPLF[v * 4 + 2], SPLF[v * 4 + 3]], n: [NRMF[v * 3], NRMF[v * 3 + 1], NRMF[v * 3 + 2]] });
  const mix3 = (A, B, Cc, a, b, c) => A.map((_, k) => A[k] * c + B[k] * a + Cc[k] * b);
  for (let v = R.start; v < R.start + R.count; v += 3) {
    const K = [corner(v), corner(v + 1), corner(v + 2)], free = K.map((q) => (others.has(key(...q.p)) ? 0 : 1));
    if (free.every((f) => !f) || K.every((q) => steepOf(q.n[2]) <= 0)) { for (const q of K) push(q.p, q.c, q.s, q.n, 0, 0); continue; }
    const idx = (i, j) => i * (NS + 1) - (i * (i - 1)) / 2 + j, pts = [];
    for (let i = 0; i <= NS; i++) for (let j = 0; j <= NS - i; j++) {
      const a = i / NS, b = j / NS, c = 1 - a - b, p = mix3(K[0].p, K[1].p, K[2].p, a, b, c), nr = mix3(K[0].n, K[1].n, K[2].n, a, b, c), l = Math.hypot(...nr) || 1, n = nr.map((x) => x / l);
      const w = free[0] * c + free[1] * a + free[2] * b, d = w * reliefAt(RF, p[0], p[1], p[2], n[0], n[1], n[2]);
      pts.push([p.map((x, k) => x + n[k] * d), mix3(K[0].c, K[1].c, K[2].c, a, b, c), mix3(K[0].s, K[1].s, K[2].s, a, b, c), n, w * steepOf(n[2])]);
    }
    const tri = (q0, q1, q2) => { for (const q of [q0, q1, q2]) { const t = pts[q]; push(t[0], t[1], t[2], t[3], t[4], 1); } };
    for (let i = 0; i < NS; i++) for (let j = 0; j < NS - i; j++) {
      tri(idx(i, j), idx(i + 1, j), idx(i, j + 1));
      if (j < NS - i - 1) tri(idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1));
    }
  }
  const n = P.length / 3, acc = new Map(), fn = new Float32Array(n * 3);
  for (let t = 0; t < n; t += 3) {
    if (!cut[t]) continue;
    const a = t * 3, e1 = [P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]], e2 = [P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    for (let k = 0; k < 3; k++) { const q = key(P[(t + k) * 3], P[(t + k) * 3 + 1], P[(t + k) * 3 + 2]), sm = acc.get(q) ?? [0, 0, 0]; sm[0] += cr[0]; sm[1] += cr[1]; sm[2] += cr[2]; acc.set(q, sm); }
  }
  for (let v = 0; v < n; v++) {
    let nx = NI[v * 3], ny = NI[v * 3 + 1], nz = NI[v * 3 + 2];
    if (cut[v]) {
      const sm = acc.get(key(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])), l = Math.hypot(...sm) || 1, k = sst(0, 0.25, WK[v]);
      nx += (sm[0] / l - nx) * k; ny += (sm[1] / l - ny) * k; nz += (sm[2] / l - nz) * k;
    }
    const l = Math.hypot(nx, ny, nz) || 1; fn[v * 3] = nx / l; fn[v * 3 + 1] = ny / l; fn[v * 3 + 2] = nz / l;
  }
  return { positions: Float32Array.from(P), colors: Float32Array.from(CO), splat: Float32Array.from(SP), normals: fn, cut: cut.filter(Boolean).length / 3 };
}

export function landParts(land) {
  if (!land || !land.ranges?.length) return [];
  const POS = f32(land.pos), C7 = u8(land.c7), SPL = u8(land.spl), NRM = i8(land.nrm), keys = land.layers?.keys ?? [];
  const RF = land.relief ? reliefField(land.relief) : null;
  const L = land.layers, Pm = land.path, Gm = land.grass, Dr = land.dress, W = land.wet;
  // (what the page's layered ground reads beyond the corners, channels/form-land.js: the layers' atlases, the scree's dice,
  // the trail's mask (its weight in red, its signed distance in green, its height in blue and alpha) and the grass's cover
  // (blue), each placed on the plan by its corner and its size in metres)
  const atlases = L ? { base: L.base, normal: L.normal, orm: L.orm, ...(L.dice ? { dice: L.dice } : {}),
    ...(Pm ? { path: pngUrl(encodePngRgba(Buffer.from(Pm.px, 'base64'), Pm.size[0], Pm.size[1])) } : {}),
    ...(Gm ? { grass: pngUrl(encodePngRgba(Buffer.from(Gm.px, 'base64'), Gm.size[0], Gm.size[1])) } : {}) } : null;
  const read = L ? { tile: L.tile, mean: L.mean, keys, atlas: { cells: [...ATLAS_LAYERS], grid: 3, size: L.size }, ormBlue: 'height', parallax: GROUND_PARALLAX,
    bases: { path: v3(L.pathBase), clay: v3(L.clayBase), stone: v3(L.stoneBase), under: v3(L.underBase) }, green: !!L.green, moss: L.moss ?? 0,
    ...(Dr ? { dress: { clay: Dr.surface === 'sand' ? 0 : Dr.clay, rubble: Dr.rubble, dust: Dr.dust, reach: Dr.reach, sdIn: Dr.sdIn, patches: Dr.patches } } : {}),
    ...(W ? { wet: { z: W.z ?? null, band: W.band, tone: W.tone, rough: W.rough } } : {}),
    ...(Pm ? { path: { origin: Pm.origin.map((v) => r5(v - Pm.cell / 2)), metres: Pm.metres, z: Pm.z.map(r5) } } : {}),
    ...(Gm ? { grass: { origin: Gm.origin.map((v) => r5(v - Gm.cell / 2)), metres: Gm.size.map((n) => r5(n * Gm.cell)) } } : {}) } : null;
  const sets = [];
  for (const R of land.ranges) {
    // (the sea: a plane of its own, seaPlane, or the painted one; what the read could not class stays painted)
    if (R.key === 'water' || R.key === 'unread' || !R.count) continue;
    const a = R.start, n = R.count, ground = keys.includes(R.key.split(':')[0]), floor = R.key === 'sand:under';
    const positions = POS.slice(a * 3, (a + n) * 3), colors = new Float32Array(n * 3), normals = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) {
      colors[v * 3 + c] = LIN8[C7[(a + v) * 4 + c]];
      normals[v * 3 + c] = floor ? (c === 2 ? 1 : 0) : Math.max(-1, NRM[(a + v) * 3 + c] / 127);
    }
    let splat = ground ? Float32Array.from(SPL.subarray(a * 4, (a + n) * 4), (x) => x / 255) : null;
    // (a cliff under a relief: its rock as geometry, cut and pushed as the page pushes it)
    let geo = { positions, normals, colors }, cut = 0;
    if (RF && R.key === 'cliff') {
      const all = { POS, COL: new Float32Array(POS.length), SPLF: new Float32Array(SPL.length), NRMF: new Float32Array(NRM.length) };
      for (let k = 0; k < POS.length; k++) { all.COL[k] = LIN8[C7[Math.floor(k / 3) * 4 + (k % 3)]]; all.NRMF[k] = Math.max(-1, NRM[k] / 127); }
      for (let k = 0; k < SPL.length; k++) all.SPLF[k] = SPL[k] / 255;
      const C = reliefCut(R, land.ranges, POS, all.COL, all.SPLF, all.NRMF, RF);
      geo = { positions: C.positions, normals: C.normals, colors: C.colors }; cut = C.cut;
      if (ground) splat = C.splat;
    }
    sets.push({ name: `form:land:${R.key.replace(/[^A-Za-z0-9_-]/g, '_')}`, ...geo, ...(splat ? { splat } : {}), ...(cut ? { relief: cut } : {}),
      transforms: [{ translation: [0, 0, 0] }], color: [1, 1, 1], roughness: R.rough ?? 0.9,
      ...(ground && atlases ? { terrain: { part: R.key, atlases, read } } : {}) });
  }
  return sets;
}

// --- a room's lamps ---

export function roomLamps(room) {
  return (room?.lights ?? []).map((l, i) => {
    const m = Math.max(...l.key, 1e-9);
    return { name: `form:lamp:${i}`, type: 'point', position: l.at, color: l.key.map((v) => r5(v / m)), intensity: r5(Math.PI * m), range: l.radius };
  });
}

// --- a street's lamps ---

/** A street lamp's light: `level` the solve's level it lights a white ground to straight under it, `reach` metres down
 *  (a street lamp's head; a wall lamp's is lower and lights its alley the brighter), no further than `range`. */
export const HANDOFF_STREET_LAMP = Object.freeze({ group: ':lamp-glow', level: 1, reach: 7.5, range: 30 });

/** A night street's lamps as lights: the painted city marks each lamp's lit lens with a face (its group ending
 *  HANDOFF_STREET_LAMP.group, its fill the lamp's colour) and paints the pool under it; an engine that casts its own
 *  night wants the light. One point light a lens, just under it. → [glTF point light] (roomLamps' shape) */
export function streetLamps(faces) {
  const L = HANDOFF_STREET_LAMP, out = [];
  for (const f of Array.isArray(faces) ? faces : []) {
    if (!f || typeof f.group !== 'string' || !f.group.endsWith(L.group) || !Array.isArray(f.corners) || !f.corners.length) continue;
    const n = f.corners.length, at = [0, 1, 2].map((k) => f.corners.reduce((a, c) => a + c[k], 0) / n);
    const col = typeof f.fill === 'string' && /^#[0-9a-f]{6}$/i.test(f.fill) ? hexLinear(f.fill) : [1, 1, 1], m = Math.max(...col, 1e-9);
    out.push({ name: `form:lamp:street:${out.length}`, type: 'point', position: [r5(at[0]), r5(at[1]), r5(at[2] - 0.15)], color: col.map((v) => r5(v / m)),
      intensity: r5(Math.PI * L.level * L.reach * L.reach), range: L.range });
  }
  return out;
}

// --- the level a developer wires ---

export const HANDOFF_LEVEL = 'handoff-level/0';
const { SEAT_COLORS, SEAT_LABELS } = (() => { const K = buildSeatsKernel(); return { SEAT_COLORS: K.SEAT_COLORS, SEAT_LABELS: K.SEAT_LABELS }; })();
const v3 = (v) => (Array.isArray(v) && v.length >= 3 ? [r5(v[0]), r5(v[1]), r5(v[2])] : null);
// (a colour of the record as hex, whichever way the payload holds it: the form read's sky is sRGB bytes, the paint's hex)
const hexOf = (c) => (Array.isArray(c) ? `#${c.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}` : c);

/** The sun a level with none of its own and no lamps is given: high in the south-east, warm white, at a renderer's
 *  strength of π (the solve's level 1). */
export const DEFAULT_SUN = Object.freeze({ direction: Object.freeze([0.36, -0.48, 0.8]), color: Object.freeze([1, 0.96, 0.9]), intensity: r5(Math.PI) });

function environmentOf(sketch, payload) {
  const land = payload.form?.land, room = payload.form?.room, M = sketch?.manifest ?? {};
  const sky = land?.sky ?? payload.sky ?? null, sun = land?.sun ?? null, sunL = land?.light?.sun ?? null;
  const env = {};
  if (M.hour !== undefined) env.hour = M.hour;
  // (a cube that is a night of its own, a city under its moon, writes no hour: its key is said to be the moon, for an
  // engine that casts its own night; a written hour says for itself)
  else if (geocubeMoonlitOf(M)) env.key = 'moon';
  if (typeof payload.bg === 'string') env.background = payload.bg;
  if (sky && (sky.zenith || sky.horizon)) env.sky = { ...(sky.zenith ? { zenith: hexOf(sky.zenith) } : {}), ...(sky.horizon ? { horizon: hexOf(sky.horizon) } : {}) };
  // (the sun's light in the solve's units, out = base × light: a renderer's directional light is π × its level, as a lamp's)
  if (sun && sunL) { const m = Math.max(...sunL, 1e-9); env.sun = { direction: v3(sun), color: sunL.map((v) => r5(v / m)), intensity: r5(Math.PI * m) }; }
  const amb = land?.light?.ambient ?? room?.ambient ?? null;
  if (Array.isArray(amb)) env.ambient = amb.map(r5);
  if (payload.haze) env.haze = payload.haze;
  if (payload.weather) env.weather = true;
  // (a level with no sun of its own and no lamp, a stage lit only by its paint: a default noon sun, marked so, that a
  // developer replaces; a room lit by its lamps takes none)
  if (!env.sun && !(Array.isArray(payload.lights) && payload.lights.length)) env.sun = { ...DEFAULT_SUN, default: true };
  return env;
}

function contractOf(sketch) {
  const M = sketch?.manifest;
  if (!M || !M.game || typeof M.game !== 'object') return null;
  try { return normalizeLevelContract(synthesizeLevel(M).game); } catch { return { unsynthesized: true, game: M.game }; }
}

// the contract's places as markers: where a mechanic says a thing happens (a lap's checkpoints, an exit to reach), each a
// marker an engine stands in the level, so a rule built there finds its places in the level and a re-handoff of a
// changed level moves them under it. The contract keeps them too, as numbers
function contractPlaces(contract) {
  const out = [], seen = {}, p3 = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
  for (const m of Array.isArray(contract?.mechanics) ? contract.mechanics : []) {
    if (!m || typeof m.kind !== 'string') continue;
    const n = (seen[m.kind] = (seen[m.kind] ?? 0) + 1), base = `place:${m.kind}${n > 1 ? `-${n}` : ''}`;
    for (const [k, v] of Object.entries(m)) {
      if (p3(v)) out.push({ name: `${base}:${k}`, kind: 'place', of: m.kind, role: k, at: v3(v), ...(Number.isFinite(m.radius) ? { radius: m.radius } : {}) });
      else if (Array.isArray(v)) v.forEach((q, i) => { if (q && typeof q === 'object' && p3(q.at)) out.push({ name: `${base}:${k}:${i}`, kind: 'place', of: m.kind, role: k, index: i, at: v3(q.at), ...(Number.isFinite(q.radius) ? { radius: q.radius } : {}) }); });
    }
  }
  return out;
}

export function levelRecord(sketch, payload) {
  const list = (Array.isArray(payload.entities) ? payload.entities : []).filter((e) => e && typeof e === 'object');
  const pilot = payload.pilot ?? list.find((e) => e.pilotable)?.id ?? null, seats = payload.seats ?? null;
  const seatOf = (id) => (id === pilot ? 1 : seats && seats.bodies.includes(id) ? seats.bodies.indexOf(id) + 2 : null);
  const entities = list.map((e, i) => {
    const id = String(e.id ?? i), seat = seatOf(id), mind = e.rule?.mind && typeof e.rule.mind === 'object' ? e.rule.mind : null;
    const role = seat === 1 ? 'pilot' : seat ? 'seat' : mind || e.rule?.type === 'ai' ? 'foe' : 'thing';
    return { name: `entity:${id}`, role, ...(seat ? { seat } : {}), ...(e.rule?.type ? { rule: e.rule.type } : {}),
      at: v3(e.transform?.pos) ?? [0, 0, 0], ...(Number.isFinite(e.transform?.heading) ? { heading: r5(e.transform.heading) } : {}),
      ...(mind ? { mind: Object.fromEntries(['rank', 'skill', 'group', 'motivation'].filter((k) => mind[k] !== undefined).map((k) => [k, mind[k]])) } : {}),
      ...(e.rule?.foe ? { attack: e.rule.foe } : {}),
      // (what a member wears, seen, gameworld/wardrobe.js: each armour's figure and the made body behind it, which
      // export_model hands off as an asset; the level's own body is the member's own clothes)
      ...(e.looks?.by ? { looks: Object.fromEntries(Object.entries(e.looks.by).map(([item, fig]) => [item, { figure: fig, ref: sketch?.manifest?.figures?.[fig]?.heroRef ?? null }])) } : {}) };
  });
  const ex = levelSceneExtras(payload) ?? {}, contract = contractOf(sketch);
  const markers = [
    ...(ex['moj:spawn'] ? [{ name: 'spawn', kind: 'spawn', at: v3(ex['moj:spawn']) }] : []),
    ...entities.map((e) => ({ kind: 'entity', ...e })),
    ...(ex['moj:anchors'] ?? []).map((a) => ({ ...a, name: `anchor:${a.id}`, kind: 'anchor', anchor: a.kind })),
    ...(levelCameras(payload) ?? []).map((c) => {
      const cam = (payload.cameras ?? []).find((x, i) => x && (x.name || `view ${i}`) === c.name), look = cam?.worldFraming?.lookAt;
      return { name: `camera:${c.name}`, kind: 'camera', at: v3(c.translation), ...(look ? { look: v3(look) } : {}), yfov: r5(c.yfov) };
    }),
    ...contractPlaces(contract),
  ];
  const seatRows = seats ? Array.from({ length: seats.max }, (_, k) => {
    const n = k + 1, body = n === 1 ? pilot : seats.bodies[n - 2] ?? null, e = body ? entities.find((x) => x.name === `entity:${body}`) : null;
    return { n, label: SEAT_LABELS[k], color: SEAT_COLORS[k], ...(body ? { body: `entity:${body}`, spawn: e?.at ?? null } : {}) };
  }) : null;
  return {
    version: HANDOFF_LEVEL, ref: sketch?.ref ?? null, title: payload.title ?? sketch?.title ?? null, frame: 'z-up', units: 'metres',
    environment: environmentOf(sketch, payload),
    ...(payload.particleStyle ? { particleStyle: payload.particleStyle } : {}),
    markers,
    contract,
    ...(seatRows ? { seats: { rows: seatRows, screen: 'shared', lives: seats.lives ?? null, pool: seats.pool ?? null, join: seats.join ?? 'drop-in', drop: seats.drop ?? null } } : {}),
    ...(sketch?.ref ? { reference: { web: `/api/sketches/${sketch.ref}/world`, play: `/api/sketches/${sketch.ref}/play`, bible: `/api/sketches/${sketch.ref}/bible` } } : {}),
  };
}

// --- the entities' bodies ---

// a box (`size`, centred) or a sphere (`radius`) as the page draws a `mesh` body (channels/controllable): flat triangles,
// their normals out
function boxTris([sx, sy, sz]) {
  const h = [sx / 2, sy / 2, sz / 2], P = [], N = [];
  const quad = (n, a, b2, c, d) => { for (const q of [a, b2, c, a, c, d]) { P.push(...q); N.push(...n); } };
  const v = (x, y, z) => [x * h[0], y * h[1], z * h[2]];
  quad([1, 0, 0], v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1)); quad([-1, 0, 0], v(-1, 1, -1), v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1));
  quad([0, 1, 0], v(1, 1, -1), v(-1, 1, -1), v(-1, 1, 1), v(1, 1, 1)); quad([0, -1, 0], v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1));
  quad([0, 0, 1], v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)); quad([0, 0, -1], v(-1, 1, -1), v(1, 1, -1), v(1, -1, -1), v(-1, -1, -1));
  return { positions: Float32Array.from(P), normals: Float32Array.from(N) };
}
function sphereTris(r, W = 24, H = 16) {
  const at = (i, j) => { const th = (j / H) * Math.PI, ph = (i / W) * 2 * Math.PI; return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; };
  const P = [], N = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = at(i, j), b2 = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    for (const q of [a, d, c, a, c, b2]) { P.push(q[0] * r, q[1] * r, q[2] * r); N.push(...q); }
  }
  return { positions: Float32Array.from(P), normals: Float32Array.from(N) };
}
const hexLinear = (h) => [1, 3, 5].map((i) => { const c = parseInt(String(h).slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/** Each entity whose body is a primitive (`mesh`: a box or a sphere) → its mesh, by the entity's id: the GLB hangs it on
 *  the entity's own node. A rigged body (a hero, a creature) leaves as its figure, with its clips. */
export function entityBodies(payload) {
  const out = {};
  for (const [i, e] of (Array.isArray(payload.entities) ? payload.entities : []).entries()) {
    const b = e?.body;
    if (!b || b.type !== 'mesh') continue;
    const geo = b.shape === 'box' ? boxTris(Array.isArray(b.size) ? b.size : [1, 1, 1]) : sphereTris(Number.isFinite(b.radius) ? b.radius : 0.5);
    const col = typeof b.color === 'string' && /^#[0-9a-f]{6}$/i.test(b.color) ? hexLinear(b.color) : Number.isFinite(b.color) ? hexLinear(`#${b.color.toString(16).padStart(6, '0')}`) : hexLinear('#ff7a59');
    out[String(e.id ?? i)] = { ...geo, color: col.map(r5) };
  }
  return out;
}

/** How the page stands each rigged figure when its clock reads zero, by the GLB animation whose first frame holds it
 *  (`<figure>:<clip>`): an ambient walker in its walk at phase 0 (channels/walkers.js: `forward`, else its first clip),
 *  a body standing still in its `idle` clip where it has one (channels/controllable). A figure not named stands at its
 *  rest, as on the page. An adapter stands each so, where an engine would show the rest (Blender's importer already
 *  holds a figure's first clip). */
export function figureStands(payload) {
  const figs = payload?.figures && typeof payload.figures === 'object' ? payload.figures : {}, out = {};
  const clipsOf = (n) => { const f = typeof n === 'string' ? figs[n] : null; return f && f.rig === true && Array.isArray(f.bones) && Array.isArray(f.parts) && f.clips ? Object.keys(f.clips) : []; };
  for (const e of Array.isArray(payload?.entities) ? payload.entities : []) {
    const n = e?.body?.type === 'figure-rig' ? e.body.figure : null;
    if (clipsOf(n).includes('idle')) out[n] = `${n}:idle`;
  }
  for (const w of Array.isArray(payload?.walkers) ? payload.walkers : []) {
    const c = clipsOf(w?.figure);
    if (c.length) out[w.figure] = `${w.figure}:${c.includes('forward') ? 'forward' : c[0]}`;
  }
  return Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
}

// --- the plants (the page's channels/form-flora.js, its merge and placement, without three) ---

const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const u8 = (s) => Uint8Array.from(Buffer.from(s, 'base64'));
const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const qmul = (a, b) => [a[0] * b[3] + a[3] * b[0] + a[1] * b[2] - a[2] * b[1], a[1] * b[3] + a[3] * b[1] + a[2] * b[0] - a[0] * b[2],
  a[2] * b[3] + a[3] * b[2] + a[0] * b[1] - a[1] * b[0], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qrot = (q, v) => {
  const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};
const qaxis = (a, ang) => { const s = Math.sin(ang / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(ang / 2)]; };
// (three's setFromUnitVectors)
function qfromTo(f, t) {
  let r = f[0] * t[0] + f[1] * t[1] + f[2] * t[2] + 1, q;
  if (r < 1e-8) { r = 0; q = Math.abs(f[0]) > Math.abs(f[2]) ? [-f[1], f[0], 0, r] : [0, -f[2], f[1], r]; } else q = [...cross3(f, t), r];
  const l = Math.hypot(...q) || 1; return q.map((v) => v / l);
}
// (three's setFromRotationMatrix over makeBasis(x, y, z): the columns its basis)
function qbasis(x, y, z) {
  const [m11, m12, m13, m21, m22, m23, m31, m32, m33] = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], tr = m11 + m22 + m33;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return [(m32 - m23) * s, (m13 - m31) * s, (m21 - m12) * s, 0.25 / s]; }
  if (m11 > m22 && m11 > m33) { const s = 2 * Math.sqrt(1 + m11 - m22 - m33); return [0.25 * s, (m12 + m21) / s, (m13 + m31) / s, (m32 - m23) / s]; }
  if (m22 > m33) { const s = 2 * Math.sqrt(1 + m22 - m11 - m33); return [(m12 + m21) / s, 0.25 * s, (m23 + m32) / s, (m13 - m31) / s]; }
  const s = 2 * Math.sqrt(1 + m33 - m11 - m22); return [(m13 + m31) / s, (m23 + m32) / s, 0.25 * s, (m21 - m12) / s];
}
const AXZ = [0, 0, 1], AXX = [1, 0, 0], LEAF_BEND = 0.65, CLUMP_PER = 12, DENSE_REACH = 0.9;

/** A template's clumps merged in its own space (the page's `merged`): positions, colours (each vertex its tone over its
 *  leaf, the plant's colour the material's) and normals bent toward the crown's outside. */
export function mergeClumps(sites, n, geos, pad, dense = 1) {
  const S = f32(sites), V = geos.map((G) => ({ p: f32(G.p), c: u8(G.c), n: G.n }));
  let tv = 0; for (let i = 0; i < n; i++) tv += V[i % V.length].n * 3 * dense;
  const pos = new Float32Array(tv * 3), col = new Float32Array(tv * 3), nrm = new Float32Array(tv * 3);
  let o = 0;
  // (`dense` > 1, an engine's crown: each clump stands `dense` times, the copies set off within its own reach, turned
  // about its outward and a little smaller, by a hash of the clump and the copy: the same crown, its gaps filled)
  for (let i = 0; i < n; i++) for (let e = 0; e < dense; e++) {
    const b = i * CLUMP_PER, G = V[(i + e) % V.length], p = [S[b], S[b + 1], S[b + 2]], fo = [S[b + 3], S[b + 4], S[b + 5]], d = [S[b + 6], S[b + 7], S[b + 8]];
    let s = S[b + 9], tone = 0.62 + 0.38 * S[b + 10]; const r = S[b + 11];
    if (e) {
      const j = [hsh(i, e * 3 + 1) - 0.5, hsh(i, e * 3 + 2) - 0.5, hsh(i, e * 3 + 3) - 0.5];
      for (let c = 0; c < 3; c++) p[c] += j[c] * s * DENSE_REACH;
      tone *= 0.85 + 0.3 * hsh(i, e * 7 + 5); s *= 0.75 + 0.25 * hsh(i, e * 5 + 2);
    }
    let q;
    if (pad === 'cross') { const x = norm3(d), z = norm3(fo); q = qbasis(x, cross3(z, x), z); }
    else if (pad) {
      let x = [d[0], d[1], 0]; if (x[0] * x[0] + x[1] * x[1] < 1e-6) x = [fo[0], fo[1], 0]; if (x[0] * x[0] + x[1] * x[1] < 1e-6) x = [1, 0, 0];
      x = norm3(x); q = qbasis(x, cross3(AXZ, x), AXZ);
    } else { const f = norm3(fo); q = qmul(qaxis(f, r * 40), qfromTo(AXZ, f)); }
    const out = norm3(fo), start = o;
    if (e) q = qmul(qaxis(out, hsh(i, e * 11 + 4) * Math.PI * 2), q);
    for (let k = 0; k < G.n * 3; k++, o++) {
      const v = qrot(q, [G.p[k * 3], G.p[k * 3 + 1], G.p[k * 3 + 2]]);
      pos[o * 3] = p[0] + v[0] * s; pos[o * 3 + 1] = p[1] + v[1] * s; pos[o * 3 + 2] = p[2] + v[2] * s;
      for (let c = 0; c < 3; c++) col[o * 3 + c] = (G.c[k * 3 + c] / 128) * tone;
    }
    // (each triangle's own normal, bent toward the clump's outside: a crown takes the sun as one volume)
    for (let t = start; t < o; t += 3) {
      const a = [pos[t * 3], pos[t * 3 + 1], pos[t * 3 + 2]], e1 = [pos[t * 3 + 3] - a[0], pos[t * 3 + 4] - a[1], pos[t * 3 + 5] - a[2]], e2 = [pos[t * 3 + 6] - a[0], pos[t * 3 + 7] - a[1], pos[t * 3 + 8] - a[2]];
      let fn = norm3(cross3(e1, e2)); if (fn[0] * out[0] + fn[1] * out[1] + fn[2] * out[2] < 0) fn = fn.map((v) => -v);
      const bent = norm3([0, 1, 2].map((c) => fn[c] * (1 - LEAF_BEND) + out[c] * LEAF_BEND));
      for (let k = 0; k < 3; k++) nrm.set(bent, (t + k) * 3);
    }
  }
  return { positions: pos, colors: col, normals: nrm };
}

const woodOf = (W) => {
  const big = W.big, ib = Buffer.from(W.idx, 'base64'), ab = ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.byteLength);
  const nb = Buffer.from(W.nrm, 'base64'), N = new Int8Array(nb.buffer.slice(nb.byteOffset, nb.byteOffset + nb.byteLength));
  return { positions: f32(W.pos), normals: Float32Array.from(N, (v) => Math.max(-1, v / 127)), uvs: f32(W.uv),
    indices: big ? new Uint32Array(ab) : new Uint16Array(ab), ...(W.col ? { colors: Float32Array.from(u8(W.col), (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) } : {}) };
};

export const FLORA_STRIDE = 13;
export function floraInstances(F, { leaves = 1 } = {}) {
  if (!F || !F.n) return [];
  const P = f32(F.trees), by = F.templates.map(() => []);
  for (let i = 0; i < F.n; i++) by[P[i * FLORA_STRIDE + 11]].push(i);
  const mean = (list, o) => [0, 1, 2].map((k) => r5(Math.min(1, list.reduce((a, i) => a + P[i * FLORA_STRIDE + o + k], 0) / list.length)));
  const sets = [];
  F.templates.forEach((t, ti) => {
    const list = by[ti]; if (!list.length) return;
    const transforms = list.map((i) => { const b = i * FLORA_STRIDE, sc = r5(P[b + 3]); return { translation: [r5(P[b]), r5(P[b + 1]), r5(P[b + 2])], rotation: qaxis(AXZ, P[b + 4]).map(r5), scale: [sc, sc, sc] }; });
    const name = `form:flora:${ti}:${String(t.name ?? t.kind).replace(/[^A-Za-z0-9_-]/g, '_')}`;
    const B = t.bark && F.barks?.[t.bark];
    sets.push({ name: `${name}:wood`, ...woodOf(t.wood), transforms, color: t.culm ? [1, 1, 1] : mean(list, 8), roughness: t.culm ? 0.62 : 1,
      ...(B ? { textures: { base: B.base, normal: B.normal, orm: B.orm, height: B.height }, depth: B.depth, metres: B.metres } : {}) });
    if (t.sleeve || !t.nClumps) return;
    const crown = mergeClumps(t.clumps, t.nClumps, t.clumpGeo, t.cross ? 'cross' : t.pad, leaves);
    // (glTF's colours stay at or under one: a vertex's tone over its leaf can pass it, so the excess moves into the
    // material's colour)
    let K = 1; for (const v of crown.colors) if (v > K) K = v;
    if (K > 1) for (let k = 0; k < crown.colors.length; k++) crown.colors[k] /= K;
    sets.push({ name: `${name}:crown`, ...crown, transforms, color: mean(list, 5).map((v) => r5(Math.min(1, v * K))), roughness: 0.82 });
  });
  return sets;
}

export const HANDOFF_CLOUDS = 'isekai:cloud';
/** The most an engine's crown is thickened by (`leaves`: a trial, each clump standing that many times). */
export const HANDOFF_LEAVES_MOST = 12;
/** `budget`: the plants' budget (form/flora-read.js FLORA_BUDGET) a whole number of times over, for an engine that
 *  draws more than a page: each plant grown again within it, more of its own clumps kept, its sprays and its leaves'
 *  outlines back before any clump is doubled. 1, the default: the plants as the page has them, every byte. */
export const HANDOFF_BUDGET_MOST = FLORA_BUDGET_MOST;
/** How an instance set's copies leave: a GLB node a copy, or a list beside the GLB (the adapter's to write). */
export const HANDOFF_COPIES = Object.freeze(['nodes', 'list']);
/** The sets whose copies a list carries (the scattered ones: the stones, the plants). */
export const HANDOFF_LISTED = Object.freeze(['form:stones:', 'form:flora:']);
/** Is this instance set one a list carries (a listed name, more than one copy)? */
export const listedSet = (x) => HANDOFF_LISTED.some((p) => String(x?.name).startsWith(p)) && x.transforms?.length > 1;

/** Who places a land's stones: mojulo, each one where the page stands it; or the engine, scattered by the field's
 *  stone maps. */
export const HANDOFF_STONES = Object.freeze(['placed', 'scatter']);
/** The ground an engine scatters stones by, and the share of it under which the page stands none. */
export const STONES_GROUND = 'scree', STONES_LEAST = 0.02;
/** What a scattered stone lies by: the scree (a talus), or a trail's rubble (its verge and a few on it). */
export const STONES_BY = Object.freeze(['scree', 'rubble']);

/** `stones: 'scatter'`: what an engine needs to scatter the stones itself, read off the stones the page stands and the
 *  rules it stands them by (form/land-stones.js), at the field's points.
 *  `maps`: a byte a point for each of STONES_BY, how likely a stone is there (255 certain): `scree` the field's scree
 *  (the share under the trail's own), `rubble` a trail's verge by its distance to the trail (`path` the trail's mask,
 *  `dress` its dress), each where it is the greater of the two. Both are nothing where the field is too steep to hold
 *  a stone (its normal under STONE_N of up, read off the heights) and in ground a thing has claimed (`clear`
 *  [[x, y, r]]: a trunk's, a boulder's, a bush's; a claim narrower than a cell takes its cell).
 *  `classes`: a class is what its stones lie by and their size (far: the small ones, near: the ones big enough to cast).
 *  It carries how many the page stood (`n`), what that comes to over its map (`per_m2`: stones a square metre where the
 *  map is whole, so an engine that rolls a die against the map stands about as many), the radii most of them have
 *  (metres: a set's mesh is a stone of radius one), how far a stone's centre stands over the ground (the page sinks a
 *  stone SINK of its radius) and its sets, each with how many of the class's stones are its own.
 *  → the record, or null with no stones or no scree weights. */
export function scatteredStones(sets, field, { path = null, dress = null, clear = null } = {}) {
  const stones = (sets || []).filter((x) => String(x?.name).startsWith('form:stones:'));
  const n = stones.reduce((t, x) => t + x.transforms.length, 0), W = field?.weights?.[STONES_GROUND];
  if (!n || !W || !(field.grounds?.find((G) => G.id === STONES_GROUND)?.share > 0)) return null;
  const { nx, ny, dx, x0, y0, z0, z1, heights: H } = field, N = nx * ny, Wp = field.weights.path, r3 = (v) => Math.round(v * 1e3) / 1e3;
  // (a trail's rubble at a point: the page's verge, by the mask's signed distance in its green)
  const rub = dress && !dress.pebbles && path ? (dress.rubble ?? 0) : 0, mask = rub > 0 ? Buffer.from(path.px, 'base64') : null;
  const verge = (x, y) => {
    if (!mask) return 0;
    const a = Math.round((x - path.origin[0]) / path.cell), b = Math.round((y - path.origin[1]) / path.cell);
    if (a < 0 || b < 0 || a >= path.size[0] || b >= path.size[1]) return 0;
    const d = (mask[(b * path.size[0] + a) * 4 + 1] / 255) * (dress.sdIn + dress.reach) - dress.sdIn;
    return rub * (d <= 0 ? RUBBLE_ON : Math.exp(-(((d - RUBBLE_AT) / RUBBLE_SPREAD) ** 2)));
  };
  const zs = (z1 - z0) / 65535, h = (i, j) => H[Math.max(0, Math.min(ny - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))] * zs;
  const maps = Object.fromEntries(STONES_BY.map((by) => [by, new Uint8Array(N)])), kind = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    const i = k % nx, j = (k - i) / nx, p = Wp ? Wp[k] : 0;
    const talus = p < 255 ? Math.min(1, W[k] / (255 - p)) : 0, r = verge(x0 + i * dx, y0 + j * dx);
    kind[k] = r > talus ? 1 : 0;
    if (Math.max(talus, r) <= STONES_LEAST) continue;
    const gx = (h(i + 1, j) - h(i - 1, j)) / (2 * dx), gy = (h(i, j + 1) - h(i, j - 1)) / (2 * dx);
    if (1 / Math.hypot(gx, gy, 1) < STONE_N) continue;
    maps[STONES_BY[kind[k]]][k] = Math.round(Math.max(talus, r) * 255);
  }
  for (const [x, y, R] of clear || []) {
    const q = Math.max(R, dx / 2), a0 = Math.ceil((x - q - x0) / dx), a1 = Math.floor((x + q - x0) / dx), b0 = Math.ceil((y - q - y0) / dx), b1 = Math.floor((y + q - y0) / dx);
    for (let b = Math.max(0, b0); b <= Math.min(ny - 1, b1); b++) for (let a = Math.max(0, a0); a <= Math.min(nx - 1, a1); a++) if (Math.hypot(x0 + a * dx - x, y0 + b * dx - y) <= q) for (const by of STONES_BY) maps[by][b * nx + a] = 0;
  }
  const area = Object.fromEntries(STONES_BY.map((by) => [by, (maps[by].reduce((t, v) => t + v, 0) / 255) * dx * dx]));
  // (a stone is the rubble's where the verge outweighs the scree under it, as the page chose its size)
  const byOf = (t) => { const a = Math.round((t.translation[0] - x0) / dx), b = Math.round((t.translation[1] - y0) / dx); return a >= 0 && b >= 0 && a < nx && b < ny ? STONES_BY[kind[b * nx + a]] : STONES_BY[0]; };
  const classes = STONES_BY.flatMap((by) => ['far', 'near'].map((size) => {
    const of = stones.filter((x) => x.name.split(':')[3] === size).map((x) => ({ name: x.name, rs: x.transforms.filter((t) => byOf(t) === by).map((t) => t.scale[2]) })).filter((x) => x.rs.length);
    const rs = of.flatMap((x) => x.rs).sort((a, b) => a - b);
    if (!rs.length || !(area[by] > 0)) return null;
    const q = (f) => rs[Math.min(rs.length - 1, Math.floor(f * rs.length))], mean = rs.reduce((t, v) => t + v, 0) / rs.length;
    return { id: `${by}:${size}`, by, size, n: rs.length, per_m2: r3(rs.length / area[by]), r: [r3(q(0.05)), r3(q(0.95))], lift: r3(mean * (1 - SINK)), sets: of.map((x) => ({ name: x.name, n: x.rs.length })) };
  })).filter(Boolean);
  return { ground: STONES_GROUND, least: STONES_LEAST, steep: STONE_N, n, m2: Object.fromEntries(STONES_BY.map((by) => [by, Math.round(area[by])])), maps, classes };
}

/** A field's grass (`land: 'field'` on a green land): ONE TUFT, a metre tall at scale one, standing where the grass is
 *  thickest, for an engine to scatter by the field's grass map (the page grows its blades in a shader, which no engine
 *  reads). Blades as tapered strips leaning out of a foot, both faces, in the grass's solved colour. → [set] */
export const GRASS_TUFT = 'form:grass:tuft', TUFT_BLADES = 22, TUFT_UP = 0.8;
export function grassTuft(field, base) {
  if (!field?.grass || !Array.isArray(base)) return [];
  const pos = [], nrm = [], col = [];
  const tri = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    // (both faces lit as the ground under them is: a blade's normal bent most of the way up, TUFT_UP, as grass is lit in
    // an engine; a blade lit by its own face stands dark on a lit lawn)
    const up = (m) => { const q = [m[0] * (1 - TUFT_UP), m[1] * (1 - TUFT_UP), m[2] * (1 - TUFT_UP) + TUFT_UP], d = Math.hypot(...q) || 1; return q.map((x) => x / d); };
    const nf = up(n), nb = up(n.map((x) => -x));
    pos.push(...a, ...b, ...c, ...a, ...c, ...b); for (let k = 0; k < 3; k++) nrm.push(...nf); for (let k = 0; k < 3; k++) nrm.push(...nb);
    // (a blade darker at its foot, where the tuft shades itself: what reads a blade against the ground of its own colour)
    for (const q of [a, b, c, a, c, b]) { const k = r5(0.55 + 0.45 * Math.min(1, q[2])); col.push(k, k, k); } };
  for (let i = 0; i < TUFT_BLADES; i++) {
    const ang = (i / TUFT_BLADES) * Math.PI * 2 + hsh(i, 3) * 0.8, foot = 0.04 + 0.1 * hsh(i, 4), tall = 0.5 + 0.5 * hsh(i, 5), lean = 0.1 + 0.38 * hsh(i, 6), w = 0.024 + 0.018 * hsh(i, 7);
    const d = [Math.cos(ang), Math.sin(ang)], t = [-d[1], d[0]], at = (h, k) => { const out = foot + lean * h * h; return [d[0] * out + t[0] * w * k, d[1] * out + t[1] * w * k, tall * h]; };
    const a0 = at(0, -1), a1 = at(0, 1), b0 = at(0.55, -0.7), b1 = at(0.55, 0.7), tip = at(1, 0);
    tri(a0, a1, b1); tri(a0, b1, b0); tri(b0, b1, tip);
  }
  let best = 0; for (let k = 1; k < field.grass.cover.length; k++) if (field.grass.cover[k] > field.grass.cover[best]) best = k;
  const i = best % field.nx, j = (best - i) / field.nx;
  return [{ name: GRASS_TUFT, positions: Float32Array.from(pos.map(r5)), normals: Float32Array.from(nrm.map(r5)), colors: Float32Array.from(col), color: base.map((v) => r5(Math.min(1, v))), roughness: 0.8,
    transforms: [{ translation: [r5(field.x0 + i * field.dx), r5(field.y0 + j * field.dx), r5(field.z0 + (field.heights[best] / 65535) * (field.z1 - field.z0))], rotation: [0, 0, 0, 1], scale: [1, 1, 1] }] }];
}
/** A scene's repeats a list carries, as instance sets' transforms are (translation, rotation quaternion, scale; a
 *  repeat turns about +z and scales evenly): [{ name, of, transforms }], `of` the repeat's place in `repeats` and `name`
 *  its GLB mesh's and nodes' (the group and the set's number: one group is many repeats' in a city, a window's every
 *  size). A repeat with one stamp stays as it is. */
export function listedRepeats(repeats) {
  const out = [];
  (Array.isArray(repeats) ? repeats : []).forEach((r, of) => {
    if (!r || !Array.isArray(r.template) || !r.template.length || !Array.isArray(r.transforms) || r.transforms.length < 2) return;
    out.push({ name: `${r.group || 'repeat'}:set${out.length}`, of,
      transforms: r.transforms.map((t) => { const rz = t.rotZ || 0, k = Number.isFinite(t.scale) ? t.scale : 1, at = Array.isArray(t.pos) ? t.pos : [0, 0, 0];
        return { translation: [at[0] || 0, at[1] || 0, at[2] || 0], rotation: [0, 0, Math.sin(rz / 2), Math.cos(rz / 2)], scale: [k, k, k] }; }) });
  });
  return out;
}

export async function resolveHandoff(sketch, { preferField = false, onWaterworks, prepareField, prepareInterior, extraFigures, what = 'level', land: landAs = 'mesh', clouds = true, leaves = 1, budget = 1, copies = 'nodes', stones: stonesAs = 'placed' } = {}) {
  if (!(Number.isInteger(budget) && budget >= 1 && budget <= HANDOFF_BUDGET_MOST)) throw new Error(`handoff: budget is a whole multiple of the plants' budget, 1 to ${HANDOFF_BUDGET_MOST} (got '${budget}')`);
  if (!HANDOFF_COPIES.includes(copies)) throw new Error(`handoff: copies is ${HANDOFF_COPIES.join(' | ')} (got '${copies}')`);
  if (!(Number.isInteger(leaves) && leaves >= 1 && leaves <= HANDOFF_LEAVES_MOST)) throw new Error(`handoff: leaves is a whole multiple of a crown's clumps, 1 to ${HANDOFF_LEAVES_MOST} (got '${leaves}')`);
  if (!HANDOFF_WHATS.includes(what)) throw new Error(`handoff: what is ${HANDOFF_WHATS.join(' | ')} (got '${what}')`);
  if (!HANDOFF_STONES.includes(stonesAs)) throw new Error(`handoff: stones is ${HANDOFF_STONES.join(' | ')} (got '${stonesAs}')`);
  if (!HANDOFF_LANDS.includes(landAs)) throw new Error(`handoff: land is ${HANDOFF_LANDS.join(' | ')} (got '${landAs}')`);
  const { payload: source, kind } = await resolveWorldScene(sketch, { unshaded: true, era: HANDOFF_ERA, handoff: true, onWaterworks, ...(budget > 1 ? { floraBudget: budget } : {}) });
  const detail = kind === 'interior' && source && prepareInterior ? prepareInterior(source, sketch.manifest) : null;
  const baseScene = detail?.payload ?? source;
  if (extraFigures) for (const name of Object.keys(extraFigures)) {
    if (Object.hasOwn(baseScene?.figures ?? {}, name)) throw Error('Duplicate level figure ' + name);
  }
  const payload = extraFigures && baseScene
    ? { ...baseScene, figures: { ...baseScene.figures, ...extraFigures } } : baseScene;
  if (!payload) throw new Error(`handoff: '${sketch?.ref ?? sketch?.title ?? '?'}' resolves to no scene`);
  const land = payload.form?.land ?? null, hides = new Set(landHides(land));
  // (`land: 'field'`: the form render's land leaves as its field, heights and grounds for an engine's own terrain
  // (scene/land-field.js), and the parts the field stands for stay; a cliff's face and the boulders are polygons still)
  let field = preferField || landAs === 'field' ? landField(payload) : null;
  if (field && prepareField) prepareField(payload, field);
  if (landAs === 'field' && !field) throw new Error(`handoff: '${sketch?.ref ?? sketch?.title ?? '?'}' has no land field: a field is read off the form render's land (a geocube's island or trail), and this level has none (a painted stage, a room, a town of streets). Hand it off with land: 'mesh'`);
  const parts = landParts(land), stood = field ? parts.filter((s) => fieldStandsForPart(s.name)).length : 0;
  // (`stones: 'scatter'`: the stones are the engine's to scatter, by the field's stone maps: each set leaves as its
  // first stone, the mesh an engine scatters, and the field says where, how thick and how big. The maps carry the
  // page's own judgments: the scree, a trail's rubble, a face too steep, the ground a trunk or a boulder has claimed)
  const stoneSets = stoneInstances(land?.stones), strewn = stonesAs === 'scatter' ? scatteredStones(stoneSets, field, { path: land?.path, dress: land?.dress, clear: payload.plants?.clear }) : null;
  if (stonesAs === 'scatter' && !field) throw new Error(`handoff: stones: 'scatter' is by a field's scree: hand it off with land: 'field'`);
  if (stonesAs === 'scatter' && !field.grounds.some((G) => G.id === STONES_GROUND && G.share > 0)) throw new Error(`handoff: stones: 'scatter' is by a field's scree, and '${sketch?.ref ?? sketch?.title ?? '?'}' has none: hand it off with stones: 'placed'`);
  if (strewn) field = { ...field, stones: strewn };
  const instances = [...(detail?.instances ?? []), ...(field ? parts.filter((s) => !fieldStandsForPart(s.name)) : parts), ...seaPlane(land), ...(strewn ? stoneSets.map((x) => ({ ...x, transforms: x.transforms.slice(0, 1) })) : stoneSets), ...floraInstances(payload.form?.flora, { leaves }), ...grassTuft(field, land?.grass?.base)];
  // (the painted faces the form's land stands for leave: the land is its parts above)
  const lamps = [...roomLamps(payload.form?.room), ...streetLamps(payload.faces)];
  // (`clouds: false`: the painted clouds' cards leave, for an engine that draws its own sky; the ledger says how many)
  const cloudsLeft = clouds ? 0 : (payload.faces || []).filter((f) => f && f.group === HANDOFF_CLOUDS).length;
  if (cloudsLeft) hides.add(HANDOFF_CLOUDS);
  // (and the stamped copies of a hidden group with them, the payload's `repeats`: a forest's far trees are stamps of the
  // painted tree, which the form render's plants stand in for; left in, a level has both trees on one root)
  const handed = hides.size || lamps.length ? { ...payload, ...(hides.size ? { faces: (payload.faces || []).filter((f) => !(f && hides.has(f.group))),
    ...(Array.isArray(payload.repeats) ? { repeats: payload.repeats.filter((r) => !(r && hides.has(r.group))) } : {}) } : {}),
    // (a room under the solve: its lamps are the solve's, the stage's own lights the same flames at the paint's levels)
    ...(lamps.length ? { lights: lamps } : {}) } : payload;
  const keys = (handed.faces || []).map((f) => f && f.texture).filter((k) => typeof k === 'string');
  const materials = dressedMaterials(keys, handed.textures || null);
  // (the level record read off the level as it is played: a city segment's city merged in, a building that asks to be a
  // level lowered, as the page and the game read it: its contract and its hour are the lowered recipe's)
  const level = what === 'level' ? levelRecord(await levelSketch(sketch), handed) : null;
  // (the cast: a rigged body leaves as its figure, skinned, with every clip it plays; a primitive one as its mesh)
  if (level && detail) {
    level.environment.ambient ??= detail.ambient;
    if (detail.daylight) {
      level.environment.sky ??= { zenith:'#8db2d1', horizon:'#e3eefb' };
      level.environment.sun ??= { direction:[.52,1,.59], color:[1,.91,.74], intensity:1.32 };
    }
    level.markers.unshift(...detail.cameras);
  }
  const bodies = entityBodies(handed);
  // (`copies: 'list'`: an instance set's GLB carries its template and its FIRST copy's node only; every copy's place is
  // in `instances` for an adapter to write as a list its importer instances from (a city's stones are a million nodes
  // no importer should make). 'nodes', as it was: a node a copy)
  const listed = copies === 'list';
  // (and a scene's own repeats with them, a city's windows, shop fronts and parked cars: a repeat stamped more than once
  // leaves its first stamp in the GLB, under a name of its own, and every stamp's place in `repeated`)
  const stamps = listed ? listedRepeats(handed.repeats) : [];
  const stamped = new Map(stamps.map((x) => [x.of, x.name]));
  const exported = facesToGlb(!stamps.length ? handed : { ...handed, repeats: handed.repeats.map((r, i) => (stamped.has(i) ? { ...r, node: stamped.get(i), transforms: r.transforms.slice(0, 1) } : r)) }, { generator: `mojulo handoff ${sketch?.ref ?? ''}`.trim(), lit: true, handoff: true, instances: listed ? instances.map((x) => (listedSet(x) ? { ...x, transforms: x.transforms.slice(0, 1) } : x)) : instances, materials,
    clips: '_all', skinned: true, bodies,
    ...(level ? { sceneExtras: { 'moj:handoff': level } } : {}) });
  if (!exported) throw new Error(`handoff: '${sketch?.ref ?? sketch?.title ?? '?'}' has nothing to hand off`);
  const counts = {};
  // (a plant counts once, though its wood and its crown are two sets)
  for (const s of instances) { if (s.name.endsWith(':crown') || s.name.startsWith('form:land:')) continue; const k = s.name.split(':')[1]; counts[k] = (counts[k] ?? 0) + s.transforms.length; }
  const landSets = instances.filter((s) => s.name.startsWith('form:land:'));
  const ledger = {
    version: HANDOFF_VERSION, era: HANDOFF_ERA, what,
    carried: { faces: Array.isArray(handed.faces) ? handed.faces.length : 0, instances: counts, ...(lamps.length ? { lamps: lamps.length } : {}),
      ...(Object.keys(bodies).length ? { bodies: Object.keys(bodies).length } : {}), ...(exported.animatedFigures ? { figures: exported.animatedFigures, clips: exported.animationCount } : {}),
      ...(level ? { level: { markers: level.markers.length, contract: !!level.contract, seats: level.seats ? level.seats.rows.length : 0, environment: Object.keys(level.environment) } } : {}),
      ...(field ? { field: { points: [field.nx, field.ny], cell: field.dx, stands: stood, grounds: field.grounds.filter((G) => G.share > 0).map((G) => G.id) } } : {}),
      ...(landSets.length ? { land: { parts: landSets.length, layered: landSets.filter((s) => s.terrain).length, vertices: landSets.reduce((a, s) => a + s.positions.length / 3, 0), reliefCut: landSets.reduce((a, s) => a + (s.relief ?? 0), 0) } } : {}), materials: { dressed: Object.keys(materials).length, painted: new Set(keys).size - Object.keys(materials).length } },
    stays: [...STAYS],
    ...(cloudsLeft ? { left: { clouds: cloudsLeft } } : {}),
    ...(strewn ? { scattered: { stones: strewn.n } } : {}),
  };
  // (how the page stands each rigged figure at its clock's zero: an adapter stands it so)
  const stands = figureStands(handed);
  // (the room's lamps by their GLB node names, scene-gltf.js addLightNode's `light:<name>`: their intensity is the solve's,
  // in a renderer's units, where a kind's own lights are glTF's candela; an adapter lights these by the list, not by name)
  return { kind, payload, exported, instances, materials, level, ledger, stands, lamps: lamps.map((l) => `light:${l.name}`), ...(field ? { field } : {}), ...(listed ? { copies, listed: instances.filter(listedSet).map((x) => x.name), repeated: stamps.map(({ name, transforms }) => ({ name, transforms })) } : {}) };
}
