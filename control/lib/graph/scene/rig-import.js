/**
 * rig-import — a model made ELSEWHERE worn as a skin over layer 0 (docs/foes.md): a rigged humanoid glTF binary (a
 * Mixamo, VRM, Unreal mannequin or Rigify export) read into the packed rig every foe body is (station-loft-rig.js
 * packLayeredRig's shape: `{ rig, layered, bones: [{ id, head, tail }], parts, clips, figH }`), so every shelf that
 * addresses layer 0 (the cuts, the shed, the states, the target rim, the library's clips) takes it as it takes our own.
 *
 *   importRig(bytes, { height?, images? })  → { pack, ledger }
 *     bytes    the .glb (a skinned mesh: JOINTS_0 / WEIGHTS_0 under a skin); a model with no skin is refused by name
 *     height   metres the figure is scaled to stand (absent: its own, or 1.8 when its own is out of a body's range)
 *     images   { <image index>: { px, W, H } } decoded textures the caller read (a JPEG is decoded off this module:
 *              decodeModelImages); a PNG is read here; an image not given colours by its material's factor alone
 *
 * The read, in order:
 *   1. its BONES BY NAME: each skin joint's humanoid bone (VRM's names) from the file's own VRM map (VRMC_vrm, VRM 0.x)
 *      when it has one, else from the joint's name (JOINT_WORDS: the conventions above, the side from left | right | l | r
 *      as a word; a palm the hand on a side with none); the spine's joints counted up from the hips (spine, chest, the
 *      rest the chest's upper part). When the names make no humanoid (numbered chains, no names at all), its SHAPE is
 *      read (shapeVrmMap: the hips the joint that sends a mirrored pair down and the spine up, the chest the one that
 *      sends a mirrored pair across). `ledger.how` says which: 'file' | 'name' | 'shape'
 *   2. its REST: every vertex skinned once by its own weights at the nodes' rest (so the armature's own scale and turn are
 *      in it, as an engine draws it), each joint where its node stands
 *   3. its FRAME: turned so its head is up (+z), its right leg on +x and its face to +y (the native frame), standing on
 *      z = 0 over its hips, scaled to `height`
 *   4. its PARTS: each triangle on the bone that moves it most (its corners' weights summed, each joint's weight carried to
 *      the nearest humanoid bone above it), coloured by its material (its factor × its vertex colour × its texture at the
 *      corner, in linear light) and shaded by the studio key as every rig foe's part is; each corner's weights kept, on
 *      the humanoid bones, for an export that skins
 *
 * The bone ids are the hero's (figure-humanoid-map.js HERO_BONE_TO_VRM), so the T-pose mold, the cuts' limbs and the
 * library's retarget read it unchanged. The model's own clips are not read: its states play the clip library's, as every
 * person on the field does. Rigid per bone on the page, as every rig foe is. Pure: the same bytes give the same pack.
 */
import { parseGlb, readAccessor, mul4, trsMatrix, IDENT } from './scene-gltf-read.js';
import { decodePng } from '../era/tone.js';
import { b64f32, b64u8 } from '../figures/rig-bake.js';

const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; };

/** The studio key every rig foe's parts are shaded by (station-loft-rig.js packLayeredRig's `light`). */
const KEY = unit([0.35, -0.55, 0.75]);
/** A body's height range (metres); a model outside it was written in another unit and stands at DEFAULT_HEIGHT. */
const BODY_RANGE = [0.3, 12], DEFAULT_HEIGHT = 1.8;

// ── names ───────────────────────────────────────────────────────────────────────────────────────────────────────────
/** A joint's words: its name after any namespace (`mixamorig:`), a Rigify layer (`DEF-`) or a Biped root (`Bip01`),
 * split at case and punctuation, lower case. */
export function jointWords(name) {
  const bare = String(name).replace(/^.*[:|]/, '').replace(/^(DEF|ORG|MCH)[-_.]/i, '').replace(/^Bip0*1[ _]?/i, '').replace(/^CC_Base_/i, '');
  return bare.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}
const SIDE_WORDS = { left: 'left', l: 'left', right: 'right', r: 'right' };
// the words a humanoid bone goes by (the side apart), its VRM name's stem; `spine` is counted up the chain
const JOINT_WORDS = Object.freeze({
  hips: ['hips', 'hip', 'pelvis'],
  spine: ['spine', 'spine0', 'spine1', 'spine2', 'spine3', 'spine4', 'spine5', 'spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'spine001', 'spine002', 'spine003', 'spine004', 'torso', 'abdomen'],
  chest: ['chest'], upperChest: ['upperchest'],
  neck: ['neck', 'neck1', 'neck01', 'neck001'], head: ['head'],
  Shoulder: ['shoulder', 'clavicle', 'collar'],
  UpperArm: ['arm', 'upperarm', 'uparm'], LowerArm: ['forearm', 'lowerarm'], Hand: ['hand', 'wrist'],
  // a palm (a rig with no wrist joint carries its fingers on palms off the forearm): the hand only when the side has none
  Palm: ['palm', 'palm1', 'palm2', 'palm3', 'palm01', 'palm02', 'palm03', 'metacarpal'],
  UpperLeg: ['upleg', 'upperleg', 'thigh'], LowerLeg: ['leg', 'lowerleg', 'calf', 'shin'], Foot: ['foot', 'ankle'], Toes: ['toebase', 'toes', 'toe', 'ball'],
});
const STEM_OF = new Map(Object.entries(JOINT_WORDS).flatMap(([stem, ws]) => ws.map((w) => [w, stem])));
const SIDED = new Set(['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'Palm', 'UpperLeg', 'LowerLeg', 'Foot', 'Toes']);

/** A joint's humanoid bone by its name (VRM's: `leftUpperArm`, `hips`), `spine` for any spine joint, or null (a finger,
 * an eye, a twist, an end: it rides the bone above it). */
export function vrmOfName(name) {
  const w = jointWords(name);
  if (w.some((x) => /^(thumb|index|middle|ring|pinky|little|finger|eye|jaw|twist|roll|end|nub|top|tip|helper|ik|pole|target)/.test(x))) return null;
  const side = w.map((x) => SIDE_WORDS[x]).find(Boolean) ?? null;
  const stem = STEM_OF.get(w.filter((x) => !SIDE_WORDS[x]).join(''));
  if (!stem) return null;
  if (SIDED.has(stem)) return side ? `${side}${stem}` : null;
  return side ? null : stem;
}

// the file's own VRM map (VRMC_vrm 1.0: humanoid.humanBones.<bone>.node; VRM 0.x: humanoid.humanBones[{ bone, node }])
function fileVrmMap(json) {
  const out = new Map();
  const v1 = json.extensions?.VRMC_vrm?.humanoid?.humanBones;
  if (v1 && typeof v1 === 'object') for (const [b, o] of Object.entries(v1)) if (Number.isInteger(o?.node)) out.set(o.node, b);
  const v0 = json.extensions?.VRM?.humanoid?.humanBones;
  if (Array.isArray(v0)) for (const o of v0) if (Number.isInteger(o?.node) && typeof o.bone === 'string') out.set(o.node, o.bone);
  return out.size ? out : null;
}

// VRM bone → the hero's bone id (figure-humanoid-map.js HERO_BONE_TO_VRM, INSERTED_TO_VRM's clavicles)
const BONE_ID = { hips: 'pelvis', neck: 'neck', head: 'head' };
for (const [S, s] of [['L', 'left'], ['R', 'right']]) Object.assign(BONE_ID, { [`${s}Shoulder`]: `clavicle${S}`, [`${s}UpperArm`]: `upperArm${S}`, [`${s}LowerArm`]: `foreArm${S}`, [`${s}Hand`]: `hand${S}`, [`${s}UpperLeg`]: `thigh${S}`, [`${s}LowerLeg`]: `shank${S}`, [`${s}Foot`]: `foot${S}`, [`${s}Toes`]: `toes${S}` });
/** The humanoid bones a model must have to be worn (VRM's required set). */
export const MODEL_REQUIRED = Object.freeze(['hips', 'spine', 'head', ...['left', 'right'].flatMap((s) => ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((b) => s + b))]);

// ── matrices (column-major, glTF's) ───────────────────────────────────────────────────────────────────────────────
function inv4(m) {
  const a = [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]];
  const det = a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det || 1e-30, c = (r, k) => a[(k + 1) % 3][(r + 1) % 3] * a[(k + 2) % 3][(r + 2) % 3] - a[(k + 1) % 3][(r + 2) % 3] * a[(k + 2) % 3][(r + 1) % 3];
  const b = [0, 1, 2].map((r) => [0, 1, 2].map((k) => c(r, k) / d));
  const t = [m[12], m[13], m[14]], bt = [0, 1, 2].map((r) => -(b[r][0] * t[0] + b[r][1] * t[1] + b[r][2] * t[2]));
  return [b[0][0], b[1][0], b[2][0], 0, b[0][1], b[1][1], b[2][1], 0, b[0][2], b[1][2], b[2][2], 0, bt[0], bt[1], bt[2], 1];
}
const xf = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const xfv = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];

// ── colour ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function sampleImage(img, u, v) {
  const fx = u - Math.floor(u), fy = v - Math.floor(v);
  const x = Math.min(img.W - 1, Math.floor(fx * img.W)), y = Math.min(img.H - 1, Math.floor(fy * img.H)), q = (y * img.W + x) * 4;
  return [toLinear(img.px[q] / 255), toLinear(img.px[q + 1] / 255), toLinear(img.px[q + 2] / 255)];
}
/** The one image a model's skinned corners are painted with (`used`: the image of each textured primitive, -1 for one
 * with none), as a data URL, with the texel a corner with none reads (its whitest, opaque and near white: one not white
 * enough, and the colour is sampled as always). → { url, white: [u, v], alphaMask? } | null */
function paintOf(bytes, images, used, masked) {
  const imgs = [...used].filter((i) => i >= 0);
  if (imgs.length !== 1) return null;
  const im = modelImages(bytes)[imgs[0]];
  if (!im?.mime) return null;
  let white = [0.5, 0.5];
  if (used.has(-1)) {
    const d = images?.[imgs[0]] ?? (im.mime === 'image/png' ? decodePng(`data:image/png;base64,${Buffer.from(im.bytes).toString('base64')}`) : null);
    if (!d) return null;
    let best = -1, at = 0;
    for (let q = 0; q < d.W * d.H; q++) { const m = Math.min(d.px[q * 4], d.px[q * 4 + 1], d.px[q * 4 + 2], d.px[q * 4 + 3]); if (m > best) { best = m; at = q; } }
    if (best < 235) return null;
    white = [r4(((at % d.W) + 0.5) / d.W), r4(1 - (Math.floor(at / d.W) + 0.5) / d.H)];
  }
  return { url: `data:${im.mime};base64,${Buffer.from(im.bytes).toString('base64')}`, white, ...(masked ? { alphaMask: true } : {}) };
}

/** The images a model's materials colour by, as bytes: { <image index>: { mime, bytes } } (a caller decodes what this
 * module does not: decodeModelImages). */
export function modelImages(bytes) {
  const { json, bin } = parseGlb(bytes), out = {};
  (json.images || []).forEach((im, i) => {
    const view = json.bufferViews?.[im.bufferView];
    if (!view || !bin) return;
    out[i] = { mime: im.mimeType || null, bytes: bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength) };
  });
  return out;
}

/** Decode every image a model carries: a PNG here, a JPEG or a WebP through sharp when it is installed (an optional
 * worker: absent, that image colours by its factor alone). → { images: { <index>: { px, W, H } }, undecoded: [<index>] } */
export async function decodeModelImages(bytes) {
  const images = {}, undecoded = [];
  for (const [i, im] of Object.entries(modelImages(bytes))) {
    if (im.mime === 'image/png') { const d = decodePng(`data:image/png;base64,${Buffer.from(im.bytes).toString('base64')}`); if (d) { images[i] = d; continue; } }
    try {
      const { default: sharp } = await import('sharp');
      const { data, info } = await sharp(Buffer.from(im.bytes)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      images[i] = { px: data, W: info.width, H: info.height };
    } catch { undecoded.push(Number(i)); }
  }
  return { images, undecoded };
}

// ── the import ──────────────────────────────────────────────────────────────────────────────────────────────────────
// ── the skeleton by its shape ───────────────────────────────────────────────────────────────────────────────────────
/**
 * A humanoid read off a skeleton's SHAPE when its names do not say it (numbered chains, no names at all): the hips are
 * the joint that sends a mirrored pair of chains one way (the legs) and a third chain the other (the spine); up the
 * spine, the chest is the joint that sends a mirrored pair across (the arms) and a chain on up (the neck and head). A
 * chain's joints are its WEIGHTED ones (an end joint that moves no vertex, `HeadTop_End`, is not a bone). Its sides are
 * its names' (`L`, `R`, `left`) when they say them, else glTF's facing: a figure faces +z, its right on −x.
 *
 *   shapeVrmMap(json, bin, skin, J, parent) → { map: Map(node → VRM bone) } | { why }
 */
export function shapeVrmMap(json, bin, skin, J, parent) {
  const nodes = json.nodes || [];
  const inSkin = new Set(J.map((j) => j.node));
  const pos = new Map(J.map((j) => [j.node, j.at]));
  // the skin's own tree: each joint's parent the nearest joint above it
  const up = (n) => { for (let p = parent[n]; p >= 0; p = parent[p]) if (inSkin.has(p)) return p; return -1; };
  const kids = new Map(J.map((j) => [j.node, []]));
  for (const j of J) { const p = up(j.node); if (p >= 0) kids.get(p).push(j.node); }
  // the weight each joint carries (the meshes skinned to this skin)
  const weight = new Map(J.map((j) => [j.node, 0]));
  const sk = json.skins.indexOf(skin);
  for (const n of nodes) {
    if (n.mesh === undefined || n.skin !== sk) continue;
    for (const prim of json.meshes[n.mesh].primitives || []) {
      const A = prim.attributes || {};
      if (A.JOINTS_0 === undefined || A.WEIGHTS_0 === undefined) continue;
      const JN = readAccessor(json, bin, A.JOINTS_0), WT = readAccessor(json, bin, A.WEIGHTS_0);
      for (let i = 0; i < WT.length; i++) if (WT[i] > 0) { const node = skin.joints[JN[i]]; if (node !== undefined) weight.set(node, weight.get(node) + WT[i]); }
    }
  }
  const total = [...weight.values()].reduce((a, b) => a + b, 0) || 1;
  const moves = (n) => weight.get(n) > total * 1e-4;
  const size = new Map();
  const sizeOf = (n) => size.get(n) ?? (size.set(n, 1 + kids.get(n).reduce((t, c) => t + sizeOf(c), 0)), size.get(n));
  const depthOf = (n) => (kids.get(n).length ? 1 + Math.max(...kids.get(n).map(depthOf)) : 0);
  // a branch's middle: the mean of its joints (a T-pose's arms cancel across, so the spine's points up)
  const mid = (n) => { const acc = [0, 0, 0]; let k = 0; const walk = (m) => { const q = pos.get(m); acc[0] += q[0]; acc[1] += q[1]; acc[2] += q[2]; k++; kids.get(m).forEach(walk); }; walk(n); return mul(acc, 1 / k); };
  const far = (n) => { let best = pos.get(n), d0 = -1; const walk = (m) => { const d = len(sub(pos.get(m), pos.get(n))); if (d > d0) { d0 = d; best = pos.get(m); } kids.get(m).forEach(walk); }; walk(n); return best; };
  // a chain down a branch: the heaviest child each step (the most joints under it), its weighted joints kept
  const chain = (n, stop = () => false) => { const out = []; for (let m = n; m !== undefined; m = kids.get(m).slice().sort((a, b) => sizeOf(b) - sizeOf(a) || a - b)[0]) { if (moves(m) || !out.length) out.push(m); if (stop(m)) break; } return out.filter((m, i) => moves(m) || i === 0); };
  // two branches that mirror: as many joints, as deep, reaching as far
  const mirror = (a, b, from) => sizeOf(a) === sizeOf(b) && depthOf(a) === depthOf(b)
    && Math.abs(len(sub(far(a), from)) - len(sub(far(b), from))) <= 0.15 * Math.max(len(sub(far(a), from)), len(sub(far(b), from)), 1e-9);
  const pairsAt = (n) => { const c = kids.get(n), out = []; for (let i = 0; i < c.length; i++) for (let k = i + 1; k < c.length; k++) if (mirror(c[i], c[k], pos.get(n))) out.push([c[i], c[k]]); return out; };
  // the hips: a mirrored pair one way, the biggest other branch the other
  let hips = null, legs = null, spineRoot = null;
  for (const j of J) {
    const n = j.node, here = pos.get(n);
    for (const [a, b] of pairsAt(n)) {
      const rest = kids.get(n).filter((c) => c !== a && c !== b).sort((x, y) => sizeOf(y) - sizeOf(x) || x - y)[0];
      if (rest === undefined || sizeOf(rest) <= sizeOf(a)) continue;
      const down = unit(sub(add(mid(a), mid(b)), mul(here, 2))), upDir = unit(sub(mid(rest), here));
      if (dot(down, upDir) < -0.5) { hips = n; legs = [a, b]; spineRoot = rest; break; }
    }
    if (hips !== null) break;
  }
  if (hips === null) return { why: 'no joint sends a mirrored pair of chains one way and a bigger chain the other (no hips and legs)' };
  const upAxis = unit(sub(mid(spineRoot), pos.get(hips)));
  // the chest: up the spine, the first joint whose mirrored pair goes across
  let chest = null, arms = null;
  for (let m = spineRoot; m !== undefined && chest === null; m = kids.get(m).slice().sort((a, b) => sizeOf(b) - sizeOf(a) || a - b)[0]) {
    for (const [a, b] of pairsAt(m)) {
      const across = unit(sub(far(a), far(b)));
      if (Math.abs(dot(across, upAxis)) < 0.6 && kids.get(m).some((c) => c !== a && c !== b)) { chest = m; arms = [a, b]; break; }
    }
  }
  if (chest === null) return { why: 'up the spine, no joint sends a mirrored pair across (no shoulders and arms)' };
  // its sides: by the names when they say them, else glTF's facing (+z forward, right on −x)
  const sideWord = (n) => { for (let m = n; m !== undefined; m = kids.get(m)[0]) { const w = jointWords(nodes[m].name || '').map((x) => SIDE_WORDS[x]).find(Boolean); if (w) return w; if (m !== n) break; } return null; };
  const sided = (pair) => {
    const [a, b] = pair, sa = sideWord(a), sb = sideWord(b);
    if (sa && sb && sa !== sb) return sa === 'left' ? { left: a, right: b } : { left: b, right: a };
    let fwd = [0, 0, 1]; if (Math.abs(dot(fwd, upAxis)) > 0.9) fwd = [0, -1, 0];
    const right = unit(cross(fwd, upAxis));
    return dot(sub(pos.get(a), pos.get(b)), right) > 0 ? { right: a, left: b } : { right: b, left: a };
  };
  const map = new Map();
  // the spine: the weighted joints from the hips' spine branch to the chest, the chest the last
  const spine = []; for (let m = spineRoot; m !== undefined; m = kids.get(m).slice().sort((a, b) => sizeOf(b) - sizeOf(a) || a - b)[0]) { if (moves(m) || m === chest) spine.push(m); if (m === chest) break; }
  map.set(hips, 'hips');
  spine.slice(0, 3).forEach((m, i) => map.set(m, ['spine', 'chest', 'upperChest'][i]));
  // the neck and the head: the chest's other branch, its weighted joints (the last the head; the first the neck when two)
  const neckRoot = kids.get(chest).filter((c) => c !== arms[0] && c !== arms[1]).sort((a, b) => sizeOf(b) - sizeOf(a) || a - b)[0];
  const head = chain(neckRoot).filter(moves);
  if (!head.length) return { why: 'the chest\'s other branch moves nothing (no neck or head)' };
  map.set(head[head.length - 1], 'head');
  if (head.length > 1) map.set(head[0], 'neck');
  // an arm: its weighted joints to the hand (the first joint whose children are three or more, its fingers, or the end)
  const S = { left: 'left', right: 'right' };
  for (const [side, n] of Object.entries(sided(arms))) {
    const c = chain(n, (m) => kids.get(m).length >= 3).filter(moves);
    if (c.length < 3) return { why: `the ${side} arm moves on ${c.length} joint${c.length === 1 ? '' : 's'} (an upper arm, a forearm and a hand are three)` };
    // a clavicle first when the chain's first joint is short beside the next (a shoulder is a stub, an upper arm a limb);
    // past the hand, what follows (a finger the chain ran on into) rides it
    const seg = (i) => len(sub(pos.get(c[i + 1]), pos.get(c[i])));
    const i0 = c.length >= 4 && seg(0) < 0.6 * seg(1) ? 1 : 0;
    if (c.length - i0 < 3) return { why: `the ${side} arm moves on ${c.length - i0} joints past its shoulder (an upper arm, a forearm and a hand are three)` };
    if (i0) map.set(c[0], `${S[side]}Shoulder`);
    map.set(c[i0], `${S[side]}UpperArm`); map.set(c[i0 + 1], `${S[side]}LowerArm`); map.set(c[i0 + 2], `${S[side]}Hand`);
  }
  for (const [side, n] of Object.entries(sided(legs))) {
    const c = chain(n).filter(moves);
    if (c.length < 3) return { why: `the ${side} leg moves on ${c.length} joint${c.length === 1 ? '' : 's'} (a thigh, a shin and a foot are three)` };
    ['UpperLeg', 'LowerLeg', 'Foot', 'Toes'].forEach((b, i) => { if (c[i] !== undefined) map.set(c[i], `${S[side]}${b}`); });
  }
  return { map };
}

export function importRig(bytes, { height = null, images = null, lit = false, maps = false, indexed = false } = {}) {
  const { json, bin } = parseGlb(bytes);
  const skin = json.skins?.[0];
  if (!skin) throw new Error('rig-import: the model has no skin (no skeleton it moves by): a rigged humanoid is what is worn as a foe');
  const nodes = json.nodes || [];
  // every node's global matrix at rest, and its parent
  const parent = new Array(nodes.length).fill(-1);
  nodes.forEach((n, i) => (n.children || []).forEach((c) => { parent[c] = i; }));
  const G = new Array(nodes.length);
  const glob = (i) => G[i] ?? (G[i] = parent[i] < 0 ? trsMatrix(nodes[i]) : mul4(glob(parent[i]), trsMatrix(nodes[i])));
  nodes.forEach((_, i) => glob(i));
  // each skin's joints, each its skinning matrix at rest (a model may skin its meshes to several skins over one skeleton:
  // a visor's own); the humanoid is read off the first
  const jointsOf = (sk) => {
    const IBM = sk.inverseBindMatrices != null ? readAccessor(json, bin, sk.inverseBindMatrices) : null;
    return sk.joints.map((node, k) => ({ node, name: nodes[node].name || `joint${k}`, M: mul4(G[node], IBM ? IBM.slice(k * 16, k * 16 + 16) : IDENT), at: [G[node][12], G[node][13], G[node][14]] }));
  };
  const J = jointsOf(skin);
  const jointOf = new Map(J.map((j, k) => [j.node, k]));

  // 1. the bones by name
  const own = fileVrmMap(json);
  const vrm = new Map();
  for (const j of J) { const v = own ? own.get(j.node) ?? null : vrmOfName(j.name); if (v) vrm.set(j.node, v); }
  if (!own) {
    // (the spine's joints, up from the hips: the first the spine, the second the chest, the rest the chest's upper part)
    const hips = [...vrm].find(([, v]) => v === 'hips')?.[0];
    const depth = (n) => { let d = 0; for (let p = n; p >= 0; p = parent[p]) d++; return d; };
    const spine = [...vrm].filter(([n, v]) => v === 'spine' && (hips === undefined || (() => { for (let p = parent[n]; p >= 0; p = parent[p]) if (p === hips) return true; return false; })())).map(([n]) => n).sort((a, b) => depth(a) - depth(b) || a - b);
    for (const [n, v] of [...vrm]) if (v === 'spine' && !spine.includes(n)) vrm.delete(n);
    spine.forEach((n, i) => vrm.set(n, i === 0 ? 'spine' : i === 1 ? 'chest' : 'upperChest'));
  }
  // a palm is the hand on a side with no hand (its fingers ride it); on a side with one, it rides the hand
  for (const side of ['left', 'right']) {
    const hasHand = [...vrm.values()].includes(`${side}Hand`);
    for (const [n, v] of [...vrm]) if (v === `${side}Palm`) { if (hasHand) vrm.delete(n); else vrm.set(n, `${side}Hand`); }
  }
  let how = own ? 'file' : 'name';
  const missingByName = MODEL_REQUIRED.filter((v) => ![...vrm.values()].includes(v));
  let shapeWhy = null;
  if (!own && missingByName.length) {
    // 1b. the names do not make a humanoid: read the skeleton's SHAPE (shapeVrmMap)
    const byShape = shapeVrmMap(json, bin, skin, J, parent);
    if (byShape.map) { vrm.clear(); for (const [n, v] of byShape.map) vrm.set(n, v); how = 'shape'; }
    else shapeWhy = byShape.why;
  }
  const nodeOf = {};
  for (const j of J) { const v = vrm.get(j.node); if (v && nodeOf[v] === undefined) nodeOf[v] = j.node; }
  const missing = MODEL_REQUIRED.filter((v) => nodeOf[v] === undefined);
  if (missing.length) throw new Error(`rig-import: not a humanoid skeleton (no ${missing.join(', ')} among its joints: ${J.slice(0, 12).map((j) => j.name).join(', ')}${J.length > 12 ? ' …' : ''}); its bones are read by name (Mixamo, VRM, Unreal, Rigify)${shapeWhy ? `, and by its shape: ${shapeWhy}` : ''}`);
  const ids = [];
  const idOf = (v) => (v === 'spine' ? (nodeOf.chest !== undefined ? 'lumbar' : 'torso') : v === 'chest' || v === 'upperChest' ? 'torso' : BONE_ID[v]);
  const ORDER = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', ...['left', 'right'].flatMap((s) => ['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot', 'Toes'].map((b) => s + b))];
  const boneOfVrm = {};
  for (const v of ORDER) if (nodeOf[v] !== undefined) { const id = idOf(v); if (!ids.includes(id)) ids.push(id); boneOfVrm[v] = ids.indexOf(id); }
  // each joint's bone: its own, else the nearest humanoid joint above it's (a finger its hand's). A joint under no humanoid
  // joint at all (a FLAT skeleton, every joint hung on the armature's root, as mojulo's own export hangs them): a finger
  // its side's hand, by its humanoid name; any other its nearest humanoid joint at rest (a crease's, an elbow's fold, the
  // forearm's); none near, the hips'
  const humanAt = Object.entries(boneOfVrm).map(([v, bi]) => ({ bi, at: [G[nodeOf[v]][12], G[nodeOf[v]][13], G[nodeOf[v]][14]] }));
  const nearOf = (n) => {
    const fing = /^(left|right)(Thumb|Index|Middle|Ring|Little)/.exec(vrm.get(n) ?? '');
    if (fing && boneOfVrm[`${fing[1]}Hand`] !== undefined) return boneOfVrm[`${fing[1]}Hand`];
    const p = [G[n][12], G[n][13], G[n][14]];
    let best = boneOfVrm.hips, d = Infinity;
    for (const h of humanAt) { const e = len(sub(h.at, p)); if (e < d - 1e-9) { d = e; best = h.bi; } }
    return best;
  };
  const boneOfNode = (n) => { for (let p = n; p >= 0; p = parent[p]) { const v = vrm.get(p); if (v && boneOfVrm[v] !== undefined) return boneOfVrm[v]; } return nearOf(n); };
  const skins = (json.skins || []).map((sk) => { const js = sk === skin ? J : jointsOf(sk); return { J: js, bone: js.map((j) => boneOfNode(j.node)) }; });

  // 2. the rest: every vertex skinned by its own weights
  const tris = [];   // { p: [3][3], n: [3][3] | null, w: [3] Map(bone → weight), col: [3][3] }
  const used = new Set();
  let masked = false;
  const ledger = { how, bones: {}, riders: 0, triangles: 0, colour: new Set(), undecoded: [], dropped: [] };
  // a mesh with no skin under one of the skeleton's joints moves wholly with that joint (glTF's rigid attachment: a
  // robot of parts, each hung on its bone)
  const rigidOf = (ni) => { for (let p = parent[ni]; p >= 0; p = parent[p]) if (jointOf.has(p)) return jointOf.get(p); return -1; };
  const meshNodes = nodes.map((n, i) => [n, i]).filter(([n, i]) => n.mesh !== undefined && (n.skin !== undefined || rigidOf(i) >= 0));
  for (const [n, ni] of meshNodes) {
    const rigid = n.skin === undefined ? rigidOf(ni) : -1;
    const { J: SJ, bone: jointBone } = skins[rigid >= 0 ? json.skins.indexOf(skin) : n.skin];
    if (rigid < 0 && !jointBone.some((b) => b !== boneOfVrm.hips) && n.skin !== 0) { ledger.dropped.push(`${n.name || 'a mesh'}: skinned to another skeleton`); continue; }
    if (rigid >= 0) ledger.rigid = (ledger.rigid || 0) + 1;
    for (const prim of json.meshes[n.mesh].primitives || []) {
      if ((prim.mode ?? 4) !== 4) { ledger.dropped.push(`${n.name || 'a mesh'}: a primitive not of triangles`); continue; }
      const A = prim.attributes || {};
      if (A.POSITION === undefined || (rigid < 0 && (A.JOINTS_0 === undefined || A.WEIGHTS_0 === undefined))) { ledger.dropped.push(`${n.name || 'a mesh'}: a primitive without its weights`); continue; }
      const P = readAccessor(json, bin, A.POSITION), N = A.NORMAL !== undefined ? readAccessor(json, bin, A.NORMAL) : null;
      const count0 = json.accessors[A.POSITION].count;
      // a rigid part: every vertex on its joint, carried by the part's own node (its joint's matrix is its parent's)
      const JN = rigid >= 0 ? new Array(count0 * 4).fill(0).map((_, k) => (k % 4 === 0 ? rigid : 0)) : readAccessor(json, bin, A.JOINTS_0);
      const WT = rigid >= 0 ? new Array(count0 * 4).fill(0).map((_, k) => (k % 4 === 0 ? 1 : 0)) : readAccessor(json, bin, A.WEIGHTS_0);
      const mat = json.materials?.[prim.material] ?? {}, pbr = mat.pbrMetallicRoughness ?? {};
      const fac = Array.isArray(pbr.baseColorFactor) ? pbr.baseColorFactor : [1, 1, 1, 1];
      const texInfo = pbr.baseColorTexture, img = texInfo ? json.textures?.[texInfo.index]?.source : undefined;
      const tex = img !== undefined ? images?.[img] ?? (() => { const im = modelImages(bytes)[img]; return im?.mime === 'image/png' ? decodePng(`data:image/png;base64,${Buffer.from(im.bytes).toString('base64')}`) : null; })() : null;
      if (img !== undefined && !tex && !ledger.undecoded.includes(img)) ledger.undecoded.push(img);
      const UV = tex && A[`TEXCOORD_${texInfo.texCoord ?? 0}`] !== undefined ? readAccessor(json, bin, A[`TEXCOORD_${texInfo.texCoord ?? 0}`]) : null;
      const C0 = A.COLOR_0 !== undefined ? readAccessor(json, bin, A.COLOR_0) : null, cw = C0 ? json.accessors[A.COLOR_0].type === 'VEC4' ? 4 : 3 : 0;
      ledger.colour.add(UV ? 'texture' : C0 ? 'vertex' : 'factor');
      // (`maps`: the texture kept as the file draws it, each corner's own place on it, its colour then its factor and its
      // vertex colour alone; the file's one image, its cut-out where a material masks)
      if (maps) { used.add(UV ? img : -1); if (UV && mat.alphaMode === 'MASK') masked = true; }
      const count = json.accessors[A.POSITION].count;
      const vert = new Array(count);
      const at = (i) => {
        if (vert[i]) return vert[i];
        const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], w = new Map();
        let pos = [0, 0, 0], nrm = [0, 0, 0], ws = 0;
        for (let k = 0; k < 4; k++) {
          const wk = WT[i * 4 + k]; if (!(wk > 0)) continue;
          const jk = JN[i * 4 + k], j = SJ[jk]; if (!j) continue;
          const M = rigid >= 0 ? G[ni] : j.M;
          pos = add(pos, mul(xf(M, p), wk)); if (N) nrm = add(nrm, mul(xfv(M, [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]), wk)); ws += wk;
          w.set(jointBone[jk], (w.get(jointBone[jk]) || 0) + wk);
        }
        if (!(ws > 0)) { pos = xf(G[ni], p); w.set(boneOfVrm.hips, 1); ws = 1; }
        let c = [fac[0], fac[1], fac[2]];
        if (C0) c = [c[0] * C0[i * cw], c[1] * C0[i * cw + 1], c[2] * C0[i * cw + 2]];
        const c0 = c;
        if (UV) { const s = sampleImage(tex, UV[i * 2], UV[i * 2 + 1]); c = [c[0] * s[0], c[1] * s[1], c[2] * s[2]]; }
        // (the page's texture reads v up from its foot: the file's down from its head)
        return (vert[i] = { p: mul(pos, 1 / ws), n: N ? unit(nrm) : null, w, c, ...(maps ? { c0, uv: UV ? [UV[i * 2], 1 - UV[i * 2 + 1]] : null } : {}) });
      };
      const idx = prim.indices !== undefined ? readAccessor(json, bin, prim.indices) : Array.from({ length: count }, (_, i) => i);
      for (let t = 0; t + 2 < idx.length; t += 3) tris.push([at(idx[t]), at(idx[t + 1]), at(idx[t + 2])]);
    }
  }
  if (!tris.length) throw new Error('rig-import: the model has no triangles skinned to its skeleton');
  ledger.riders = J.filter((j) => !vrm.has(j.node)).length;

  // 3. the frame: up the hips → head, right the left leg → the right leg, the face to their cross
  const jat = (v) => J[jointOf.get(nodeOf[v])].at;
  const up = unit(sub(jat('head'), jat('hips')));
  const across = sub(jat('rightUpperLeg'), jat('leftUpperLeg'));
  const right = unit(sub(across, mul(up, dot(across, up)))), fwd = cross(up, right);
  const turn = (v) => [dot(right, v), dot(fwd, v), dot(up, v)];
  let lo = Infinity, hi = -Infinity;
  for (const T of tris) for (const c of T) { const z = dot(up, c.p); if (z < lo) lo = z; if (z > hi) hi = z; }
  const own_h = hi - lo, fits = own_h >= BODY_RANGE[0] && own_h <= BODY_RANGE[1];
  const H = Number.isFinite(height) && height > 0 ? height : fits ? own_h : DEFAULT_HEIGHT, s = H / (own_h || 1);
  const hip = turn(jat('hips'));
  const place = (v) => { const q = turn(v); return [(q[0] - hip[0]) * s, (q[1] - hip[1]) * s, (q[2] - lo) * s]; };
  ledger.height = { own: r4(own_h), stands: r4(H), ...(!fits && !(height > 0) ? { rescaled: true } : {}) };

  // the bones: a head at its joint, a tail at the next joint down its chain, a limb's end out to its own flesh
  const restHead = ids.map(() => null);
  for (const v of ORDER) if (boneOfVrm[v] !== undefined && !restHead[boneOfVrm[v]]) { restHead[boneOfVrm[v]] = place(jat(v)); ledger.bones[ids[boneOfVrm[v]]] = J[jointOf.get(nodeOf[v])].name; }
  // (`lit`: the parts in their own colour under no light, each corner's normal beside it, for the page's cast rig to light
  // as any lit body is, worlds/world-scene.js; absent, shaded by the studio key as always)
  // (`maps`: the file's image when every textured corner reads the one, a corner with none on its whitest texel; else
  // none, each corner's colour sampled as always. `indexed`: each part's corners shared, its triangles an index)
  const paint = maps ? paintOf(bytes, images, used, masked) : null;
  const parts = ids.map(() => ({ pos: [], col: [], jnt: [], wgt: [], faces: 0, ...(lit ? { nrm: [] } : {}), ...(paint ? { uv: [] } : {}), ...(indexed ? { idx: [], of: new Map() } : {}) }));
  for (const T of tris) {
    const sum = new Map(); for (const c of T) for (const [b, w] of c.w) sum.set(b, (sum.get(b) || 0) + w);
    const bi = [...sum].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0], P = parts[bi];
    const p = T.map((c) => place(c.p)), fn = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
    P.faces++; ledger.triangles++;
    T.forEach((c, k) => {
      if (P.of) { const had = P.of.get(c), at = P.pos.length / 3; P.idx.push(had ?? at); if (had !== undefined) return; P.of.set(c, at); }
      const n = c.n ? unit(turn(c.n)) : fn, shade = lit ? 1 : 0.55 + 0.45 * Math.max(0, dot(n, KEY)), cc = paint ? c.c0 : c.c;
      P.pos.push(...p[k]); P.col.push(cc[0] * shade, cc[1] * shade, cc[2] * shade);
      if (P.uv) P.uv.push(...(c.uv ?? paint.white));
      if (P.nrm) P.nrm.push(...n);
      const top = [...c.w].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), ws = top.reduce((t, e) => t + e[1], 0) || 1;
      while (top.length < 4) top.push([0, 0]);
      P.jnt.push(...top.map((e) => e[0])); P.wgt.push(...top.map((e) => e[1] / ws));
    });
  }
  // a chain's next bone, by VRM name; a limb's end (the head, a hand, a foot without toes, the toes) out along its line
  const NEXT = { hips: ['spine'], spine: ['chest', 'neck', 'head'], chest: ['neck', 'head'], upperChest: ['neck', 'head'], neck: ['head'] };
  for (const s of ['left', 'right']) Object.assign(NEXT, { [`${s}Shoulder`]: [`${s}UpperArm`], [`${s}UpperArm`]: [`${s}LowerArm`], [`${s}LowerArm`]: [`${s}Hand`], [`${s}UpperLeg`]: [`${s}LowerLeg`], [`${s}LowerLeg`]: [`${s}Foot`], [`${s}Foot`]: [`${s}Toes`] });
  const tail = ids.map(() => null);
  const reach = (bi, from, dir) => { const P = parts[bi].pos; let m = 0; for (let k = 0; k < P.length; k += 3) m = Math.max(m, dot(sub([P[k], P[k + 1], P[k + 2]], from), dir)); return m; };
  for (const v of ORDER) {
    const bi = boneOfVrm[v]; if (bi === undefined || tail[bi]) continue;
    if (v === 'chest' && boneOfVrm.upperChest === bi) continue;   // (the torso's tail is the upper chest's)
    const nx = (NEXT[v] || []).find((x) => boneOfVrm[x] !== undefined && boneOfVrm[x] !== bi);
    if (nx) { tail[bi] = restHead[boneOfVrm[nx]]; continue; }
    // a limb's end: the line it carries on (the head up, a hand along its forearm, a foot forward and down to its toes,
    // the toes forward), as far as its own flesh reaches, never shorter than a tenth of its parent bone
    const s = v.startsWith('left') ? 'left' : 'right';
    const from = restHead[bi];
    const prev = v === 'head' ? null : v.endsWith('Hand') ? `${s}LowerArm` : v.endsWith('Foot') ? `${s}LowerLeg` : v.endsWith('Toes') ? `${s}Foot` : null;
    let dir = v === 'head' ? [0, 0, 1] : prev ? unit(sub(from, restHead[boneOfVrm[prev]])) : [0, 0, 1];
    if (v.endsWith('Foot') || v.endsWith('Toes')) dir = unit([0, 1, v.endsWith('Foot') ? -0.25 : 0]);
    const floor = prev ? 0.1 * len(sub(from, restHead[boneOfVrm[prev]])) : 0.05 * H;
    tail[bi] = add(from, mul(dir, Math.max(floor, reach(bi, from, dir))));
  }
  let mx = 0; for (const P of parts) for (let k = 2; k < P.pos.length; k += 3) mx = Math.max(mx, P.pos[k]);
  const pack = {
    rig: true, layered: true,
    bones: ids.map((id, i) => ({ id, head: restHead[i].map(r4), tail: tail[i].map(r4) })),
    parts: parts.map((P) => (P.faces ? { pos: b64f32(P.pos), col: b64u8(P.col), faces: P.faces, jnt: Buffer.from(Uint8Array.from(P.jnt).buffer).toString('base64'), wgt: b64f32(P.wgt), ...(P.nrm ? { nrm: b64f32(P.nrm) } : {}),
      ...(P.uv ? { uv: b64f32(P.uv) } : {}), ...(P.idx ? { idx: Buffer.from(Uint32Array.from(P.idx).buffer).toString('base64') } : {}) } : null)),
    clips: {}, figH: r4(mx), ...(paint ? { paintTex: { url: paint.url, white: paint.white, ...(paint.alphaMask ? { alphaMask: true } : {}) } } : {}),
  };
  return { pack, ledger: { ...ledger, colour: [...ledger.colour].sort(), joints: J.length } };
}
