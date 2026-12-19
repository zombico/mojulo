/**
 * scene-gltf — export a baked face list as a binary glTF (.glb).
 *
 * This is a SECOND consumer of the exact `{ faces, textures, light }` payload
 * `emitThreeWorld` (scene-three.js) renders, so a stored world and its export
 * share one geometry and one baked-lighting solve. Instead of a live WebGL canvas
 * it serializes the same triangle soup to a portable .glb that opens identically
 * in Blender / Unreal / three.js / macOS Quick Look.
 *
 * Fidelity model: mojulo's lighting is BAKED into each face's colour and the World
 * renders it UNLIT (MeshBasicMaterial + vertexColors). glTF has the exact
 * counterpart — KHR_materials_unlit + COLOR_0 vertex colours — so the export is a
 * faithful capture of what is depicted, not a lossy PBR approximation. We emit no
 * lights and no metalness/roughness intent; the depiction IS the asset.
 *
 * Coverage vs the World: opaque/lit geometry (one node per render group), the
 * translucent water sheet (per-vertex alpha), and the flat shadow/ink ground decals
 * all export. Camera-facing billboards (glow sprites) and the world-fixed sky dome
 * are screen/background embellishments, not geometry, so they are dropped. Gradient-
 * painted faces collapse to a single representative colour (the same trade the World
 * makes). Animation channels (movers/tracers/fields) are not geometry; the export is
 * the static pose/frame.
 *
 * No three.js import — pure typed-array + Buffer assembly, unit-testable in node.
 */

import { aquaWaterBodies } from '../materials/aqua-export.js';
import { breathBones } from '../face-acting/breath.js';
import { headBones } from '../face-acting/head.js';
import { denseMorph } from '../figures/morph-sparse.js';
import { faceListToMesh, decollideFaces, collectWaterMesh, collectShadowDecals, faceColorLinear, plainFaces } from '../figures/face-mesh.js';
import { shineOptics } from '../polygonizer/crystal-shine.js';
import { resolveMetalSurface } from '../materials/metal-surface.js';
import { crystalRigFor, rigFrozenFrame } from './crystal-rig.js';
import { inkBake, inkGeoNormals, inkCentroid, inkBuried } from './ink-geometry.js';
import { drawLayerGroup } from './channels/draw-layers.js';
import { expandSurfaceCards } from '../architecture/facade-card.js';
import { bakeAmbientOcclusion, instanceOccluderFaces } from '../effects/ao-bake.js';
import { contrastFaces } from '../era/vertex-contrast.js';
import { levelCameras, shootCameraDefs, levelEntityNodes, levelSceneExtras, levelAddress, zRotationQuat } from './scene-gltf-level.js';
import { vrmSpacePack, humanoidParents, withProfileJoints } from '../figures/rig-tpose.js';
import { humanoidBonesFor } from '../polygonizer/figure-humanoid-map.js';
import { SKIN_ROUGH } from '../epidermis/cloth-relief.js';
import { HAND_BONE } from '../polygonizer/hero-buster-rig.js';

const COMPONENT_FLOAT = 5126;
const COMPONENT_USHORT = 5123;
const COMPONENT_UINT = 5125;
const TARGET_ARRAY_BUFFER = 34962;
const TARGET_ELEMENT_ARRAY_BUFFER = 34963;
const COMPONENT_BYTE = 5120;
const COMPONENT_SHORT = 5122;
const MODE_TRIANGLES = 4;
// a figure atlas with edges (the hero's hair cards) is alpha tested at this cover: a strand's soft edge in, the gap between out
const HAIR_ALPHA_CUTOFF = 0.4;
// GLB chunk/header magic words (little-endian uint32).
const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_BIN = 0x004e4942; // 'BIN\0'
// z-up (mojulo world) → y-up (glTF) as a root-node rotation: -90° about X maps +Z→+Y.
// Quaternion [x,y,z,w] for θ=-90° about X = [sin(-45°),0,0,cos(-45°)].
const ZUP_TO_YUP = [-0.7071067811865476, 0, 0, 0.7071067811865476];

// A packed clip's world keys (q, head per bone) made PARENT-LOCAL for an engine skeleton: q = Q_p⁻¹·Q, t = Q_p⁻¹·(H − H_p);
// a root keeps its world key. Same shape out, so addRigClip writes it as any clip. The pack's keys are rounded to four
// decimals (slightly off unit), so they are normalized first — as an engine does — or the chain would scale its offsets.
const unitQ = (B, o) => { const l = Math.hypot(B[o], B[o + 1], B[o + 2], B[o + 3]) || 1; return [B[o] / l, B[o + 1] / l, B[o + 2] / l, B[o + 3] / l]; };
function localClip(clip, parents, nb) {
  const B = clip.b, out = new Array(B.length);
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qrot = (q, v) => { const u = [q[0], q[1], q[2]], c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const t = c(u, v).map((x) => 2 * x), ct = c(u, t); return [v[0] + q[3] * t[0] + ct[0], v[1] + q[3] * t[1] + ct[1], v[2] + q[3] * t[2] + ct[2]]; };
  for (let k = 0; k < clip.k; k++) for (let i = 0; i < nb; i++) {
    const o = (k * nb + i) * 7, p = parents[i];
    const Q = unitQ(B, o), H = [B[o + 4], B[o + 5], B[o + 6]];
    let q = Q, t = H;
    if (p >= 0) {
      const po = (k * nb + p) * 7, P = unitQ(B, po), Pi = [-P[0], -P[1], -P[2], P[3]];
      q = qmul(Pi, Q); t = qrot(Pi, [H[0] - B[po + 4], H[1] - B[po + 5], H[2] - B[po + 6]]);
    }
    out[o] = q[0]; out[o + 1] = q[1]; out[o + 2] = q[2]; out[o + 3] = q[3]; out[o + 4] = t[0]; out[o + 5] = t[1]; out[o + 6] = t[2];
  }
  return { ...clip, b: out };
}

// sRGB channel (0..1) → linear, matching face-mesh's vertex-colour convention so decal
// colours (authored 0..255 sRGB) sit in the same space as baked face colours.
function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function bounds3(arr) {
  if (!arr.length) return { min: [0, 0, 0], max: [0, 0, 0] };
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < arr.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = arr[i + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}

const TRIS = [[0, 1, 2], [0, 2, 3]];

// ── rig-figure animation export ─────────────────────
// The packed rig clips are PHASE-normalized (gaitPhase advances by distance/stride in the live
// runtime — no intrinsic period). The exported glTF needs seconds, so we map one full cycle to
// the runtime's ambient default: the clock rule advances gaitPhase at `rate ?? 1` cycles/second
// (worlds/controllable/rules-basic.js), i.e. 1 second per cycle. Documented, deterministic, and
// trivially retimed downstream (Blender scales NLA strips). A clip carrying its DESIGNED DURATION (`s`, the anime hero's:
// hero-gesture.js heroClipSeconds, station-loft-rig packLayeredRig `seconds`) plays over that instead.
const RIG_CLIP_SECONDS = 1;
// a face drawing held to a hair before the next where the correctives merge its STEP track into a LINEAR channel (seconds)
const CORRECTIVE_STEP = 1e-3;

// base64 → typed array, COPYING into a fresh buffer: Buffer.from(base64) allocates from node's
// shared pool, whose byteOffset is not guaranteed 4-aligned for a Float32Array view.
function b64ToBytes(s) {
  const b = Buffer.from(s, 'base64');
  const u = new Uint8Array(b.length);
  u.set(b);
  return u;
}
const b64ToF32 = (s) => new Float32Array(b64ToBytes(s).buffer);
const b64ToU16 = (s) => new Uint16Array(b64ToBytes(s).buffer);
const b64ToU32 = (s) => new Uint32Array(b64ToBytes(s).buffer);

/** a face target's NORMAL: a vertex whose net normal the shape turns past `turn[0]` radians arrives, by `turn[1]`, at the
 * shape's own normal instead of the rest's plus the net's turn (glTF adds a target's NORMAL to the rest's) */
export const MORPH_NORMAL = Object.freeze({ turn: [0.35, 0.9] });
const smoothTurn = (a) => { const t = Math.max(0, Math.min(1, (a - MORPH_NORMAL.turn[0]) / (MORPH_NORMAL.turn[1] - MORPH_NORMAL.turn[0]))); return t * t * (3 - 2 * t); };

// smooth vertex normals for an indexed mesh: each triangle's (area-weighted) normal summed into its corners, normalized;
// a vertex no triangle touches points up the figure (+z, the rig's frame)
function restNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]);
    if (l > 1e-12) { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } else { n[i] = 0; n[i + 1] = 0; n[i + 2] = 1; }
  }
  return n;
}

// Decode one packed rig part (rig-bake.js) into GLB-ready arrays, with every vertex re-expressed
// relative to the bone's REST HEAD — the runtime poses parts as M = T(head)·R(q)·T(-restHead)
// (channels/controllable __syncRigEntity), which decomposes exactly into glTF node TRS once the
// mesh is bone-local: translation = head_k, rotation = q_k. The encodings are
// float32 triangles (indexed for crowds) and the indexed+quantized form (part.q, packRigMesh).
// Colours are normalized-uint8 linear values (rig-bake b64u8) → float COLOR_0, the same linear
// space as the baked face colours. Per-vertex specular (spec/spec8) has no glTF-unlit analog and
// is deliberately dropped, like the World's other screen embellishments. A vehicle's part in the form render
// (vehicle-rig.js packFormMesh) is `{ form: { o, s, n, q, nrm, col, idx, groups, mats } }`: the same quantized mesh one
// level down, its colours the albedo; addRigFigure carries its normals and its material slots (formMaterial) when the
// figure carries the form render's light (`fig.form.materials`).
function decodeRigPart(part0, restHead) {
  const part = part0.form ?? part0;
  const colU8 = b64ToBytes(part.col);
  const colors = new Float32Array(colU8.length);
  for (let i = 0; i < colU8.length; i++) colors[i] = colU8[i] / 255;
  if (part.q) {
    const q = b64ToU16(part.q);
    const { o, s, n } = part;
    const positions = new Float32Array(n * 3);
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = o[0] + q[i] * s[0] - restHead[0];
      positions[i + 1] = o[1] + q[i + 1] * s[1] - restHead[1];
      positions[i + 2] = o[2] + q[i + 2] * s[2] - restHead[2];
    }
    const indices = n > 65535 ? b64ToU32(part.idx) : b64ToU16(part.idx);
    return { positions, colors, indices, vertexCount: n, triangleCount: indices.length / 3 };
  }
  const raw = b64ToF32(part.pos);
  const positions = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i += 3) {
    positions[i] = raw[i] - restHead[0];
    positions[i + 1] = raw[i + 1] - restHead[1];
    positions[i + 2] = raw[i + 2] - restHead[2];
  }
  const vertexCount = raw.length / 3;
  const indices = part.idx ? (vertexCount > 65535 ? b64ToU32(part.idx) : b64ToU16(part.idx)) : null;
  return { positions, colors, indices, vertexCount, triangleCount: indices ? indices.length / 3 : vertexCount / 3 };
}

// Crowd figures quantize each influence separately. Restore a unit sum
// before writing floats, even when rounded bytes add to 254 or 256.
function rigWeights(part) {
  if (part.wq !== 8) return b64ToF32(part.wgt);
  const bytes = b64ToBytes(part.wgt), weights = new Float32Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 4) {
    const total = bytes[i] + bytes[i+1] + bytes[i+2] + bytes[i+3];
    if (!total) throw Error('Invalid crowd skin weights');
    for (let k = 0; k < 4; k++) weights[i+k] = bytes[i+k] / total;
  }
  return weights;
}

// Weld + degenerate-drop for a triangle-soup node (GLB export hygiene — external-agent GLB
// feedback, 2026-08-11). Two mechanical wins over the raw `positions.push` soup faceListToMesh
// emits: (1) DROP zero-area triangles — mojulo pads triangle faces / cap-fans to `[a,b,c,c]`
// quads, whose second split tri is degenerate (~11% of a suit's tris render nothing); (2) WELD
// vertices that are byte-identical in (pos, colour, normal, uv) into an indexed primitive. Weld
// only pays off on SMOOTH data (a baked mesh shares vertex colours); on mojulo's own FLAT export
// each face owns its colour+normal so nothing merges — so this returns `indices` only when the
// merge is worth the index buffer, else a degenerate-free soup (still a strict win). Pure geometry,
// deterministic, no visible change; the World/SVG paths never call this (GLB-only).
function weldSoup(positions, colors, cc, normals, uvs) {
  const triCount = (positions.length / 9) | 0;
  // `colors` may be null — the unlit-sticker texture path (addNode via facesToGlb's
  // textureGroups loop) welds on position+uv alone, no COLOR_0.
  const oP = [], oC = colors ? [] : null, oN = normals && normals.length ? [] : null, oU = uvs && uvs.length ? [] : null;
  const indices = [];
  const map = new Map();
  const qp = (v) => Math.round(v * 1e5);           // position quantum (well under the 1.5e-3 decollide stagger)
  const qa = (v) => Math.round(v * 4096);          // colour/normal/uv quantum
  const coincide = (a, c) => positions[a] === positions[c] && positions[a + 1] === positions[c + 1] && positions[a + 2] === positions[c + 2];
  let dropped = 0;
  for (let t = 0; t < triCount; t++) {
    const p0 = t * 9, p1 = p0 + 3, p2 = p0 + 6;
    if (coincide(p0, p1) || coincide(p1, p2) || coincide(p0, p2)) { dropped++; continue; } // degenerate
    for (let k = 0; k < 3; k++) {
      const v = t * 3 + k, pb = v * 3, cb = v * cc, nb = v * 3, ub = v * 2;
      let key = qp(positions[pb]) + ',' + qp(positions[pb + 1]) + ',' + qp(positions[pb + 2]);
      if (oC) for (let c = 0; c < cc; c++) key += '|' + qa(colors[cb + c]);
      if (oN) key += '|n' + qa(normals[nb]) + ',' + qa(normals[nb + 1]) + ',' + qa(normals[nb + 2]);
      if (oU) key += '|u' + qa(uvs[ub]) + ',' + qa(uvs[ub + 1]);
      let idx = map.get(key);
      if (idx === undefined) {
        idx = oP.length / 3;
        map.set(key, idx);
        oP.push(positions[pb], positions[pb + 1], positions[pb + 2]);
        if (oC) for (let c = 0; c < cc; c++) oC.push(colors[cb + c]);
        if (oN) oN.push(normals[nb], normals[nb + 1], normals[nb + 2]);
        if (oU) oU.push(uvs[ub], uvs[ub + 1]);
      }
      indices.push(idx);
    }
  }
  const origVerts = positions.length / 3;
  const weldedVerts = oP.length / 3;
  // Index only when merging removed real vertices (< 85% remain); else expand back to a
  // degenerate-free soup (indices as-is over the welded verts is fine — but a no-merge index
  // buffer costs more than it saves, so hand back soup instead).
  const worthIndex = weldedVerts < origVerts * 0.85;
  if (worthIndex) {
    const IndexArr = weldedVerts > 65535 ? Uint32Array : Uint16Array;
    return {
      positions: Float32Array.from(oP), colors: oC ? Float32Array.from(oC) : null,
      normals: oN ? Float32Array.from(oN) : null, uvs: oU ? Float32Array.from(oU) : null,
      indices: IndexArr.from(indices), origVerts, weldedVerts, dropped,
    };
  }
  // degenerate-free soup: expand the (unmerged) verts through the index list
  const sP = new Float32Array(indices.length * 3), sC = oC ? new Float32Array(indices.length * cc) : null;
  const sN = oN ? new Float32Array(indices.length * 3) : null, sU = oU ? new Float32Array(indices.length * 2) : null;
  for (let i = 0; i < indices.length; i++) {
    const s = indices[i];
    sP[i * 3] = oP[s * 3]; sP[i * 3 + 1] = oP[s * 3 + 1]; sP[i * 3 + 2] = oP[s * 3 + 2];
    if (sC) for (let c = 0; c < cc; c++) sC[i * cc + c] = oC[s * cc + c];
    if (sN) { sN[i * 3] = oN[s * 3]; sN[i * 3 + 1] = oN[s * 3 + 1]; sN[i * 3 + 2] = oN[s * 3 + 2]; }
    if (sU) { sU[i * 2] = oU[s * 2]; sU[i * 2 + 1] = oU[s * 2 + 1]; }
  }
  return { positions: sP, colors: sC, normals: sN, uvs: sU, indices: null, origVerts, weldedVerts, dropped };
}

// The skinned figure's weld (addSkinnedRigFigure, the realistic body's lit pack): its parts arrive a corner a triangle,
// so a grid point is written once per face round it. Corners whose every attribute (`cols`: [array, width] pairs, each
// indexed by corner) and every target's row (`rows`: [corner ids, rows] pairs; absent is zero) are bit for bit alike
// are one vertex, the first come kept: a seam's two UVs, a crease's two normals stay apart, so an engine draws the
// same. → { of (corner → vertex), keep (vertex → its first corner), count }. Deterministic.
function weldCorners(n, cols, rows) {
  const width = cols.reduce((s, [, w]) => s + w, 0) + rows.reduce((s, [, r]) => s + (r[0]?.length ?? 0), 0);
  const row = new Float32Array(n * width);
  let o = 0;
  for (const [a, w] of cols) { for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) row[i * width + o + c] = a[i * w + c]; o += w; }
  for (const [at, r] of rows) { const w = r[0]?.length ?? 0; at.forEach((g, k) => { for (let c = 0; c < w; c++) row[g * width + o + c] = r[k][c]; }); o += w; }
  const bytes = Buffer.from(row.buffer, row.byteOffset, row.byteLength), seen = new Map(), of = new Int32Array(n), keep = [];
  for (let i = 0; i < n; i++) {
    const key = bytes.toString('latin1', i * width * 4, (i + 1) * width * 4);
    let v = seen.get(key);
    if (v === undefined) { v = keep.length; seen.set(key, v); keep.push(i); }
    of[i] = v;
  }
  return { of, keep: Int32Array.from(keep), count: keep.length };
}

/**
 * THE AVATAR'S TERMS (VRMC_vrm.meta), written into a humanoid export. What a person makes is theirs and mojulo claims
 * nothing in it (TERMS.md §5, §6a), so the file is open as its maker shares their work: anyone may use it, change it
 * and pass it on, commercially too, with no credit asked. The uses only its maker can grant (the excessively sexual, the
 * political or religious, the antisocial or hateful) are left for them to grant; a fight's violence is not held back.
 * The format asks for an author: its creator, unnamed. (Before, mojulo named itself and wrote the format's strictest
 * terms; import-side, inspect.js reads that old stamp as its maker's own work.)
 */
export const VRM_META = Object.freeze({
  version: '1', authors: Object.freeze(['its creator']), licenseUrl: 'https://vrm.dev/licenses/1.0/',
  avatarPermission: 'everyone', commercialUsage: 'corporation', creditNotation: 'unnecessary',
  allowRedistribution: true, modification: 'allowModificationRedistribution',
  allowExcessivelyViolentUsage: true, allowExcessivelySexualUsage: false, allowPoliticalOrReligiousUsage: false, allowAntisocialOrHateUsage: false,
});

/**
 * Minimal GLB assembler. Accumulates bufferViews/accessors/meshes/nodes into a
 * single binary buffer, then `build()` packs the JSON + BIN chunks into a .glb.
 */
class GlbBuilder {
  // `quantize`: KHR_mesh_quantization on the static
  // mesh paths — POSITION as normalized int16 under a per-mesh dequantizing node TRS
  // (centre + half-extents), NORMAL as int8, COLOR_0 as uint16, TEXCOORD_0 as uint16 when in
  // [0,1]. Roughly halves the geometry bytes with no dependency; every engine importer and
  // Blender read it. Off (default) ⇒ byte-identical to the float export. Rig figures keep
  // their own packed form either way.
  constructor(generator = 'mojulo scene-gltf', { quantize = false, lit = false, litRoughness = 0.85 } = {}) {
    this.quantize = !!quantize;
    // LIT handoff: every surface material is a real
    // pbrMetallicRoughness (no unlit extension) so the importer's light shades the
    // geometry; paired with an UNSHADED payload so that light is the only light.
    this.lit = !!lit;
    this.litRoughness = litRoughness;
    this.quantizeDeclared = false;
    this.quantizeStep = 0; // the coarsest position step (world units) any quantized mesh took
    this.bin = [];
    this.binLen = 0;
    this.children = []; // node indices parented under the y-up root
    // engine-skeleton figures (the T-pose humanoid): scene-level nodes OUTSIDE the root, already in the y-up VRM space.
    // An engine's humanoid import (Godot's rest fixer) bakes the skeleton's ancestors into it and resets them, which would
    // strip the root's z-up → y-up from every sibling (the floor, the cameras) if the figure hung under it.
    this.sceneRoots = [];
    this.json = {
      asset: { version: '2.0', generator },
      extensionsUsed: [],
      scene: 0,
      scenes: [{ nodes: [] }],
      nodes: [],
      meshes: [],
      materials: [],
      accessors: [],
      bufferViews: [],
      buffers: [],
      images: [],
      samplers: [],
      textures: [],
    };
    this.unlitDeclared = false;
    this.rigWrappers = new Map(); // figure name → wrapper node index (I4 entity-node reuse)
  }

  pad4() {
    const r = this.binLen % 4;
    if (r) {
      const p = Buffer.alloc(4 - r);
      this.bin.push(p);
      this.binLen += p.length;
    }
  }

  addView(buf, target, byteStride = null) {
    this.pad4();
    const byteOffset = this.binLen;
    this.bin.push(buf);
    this.binLen += buf.length;
    const view = { buffer: 0, byteOffset, byteLength: buf.length };
    if (target) view.target = target;
    if (byteStride) view.byteStride = byteStride;
    this.json.bufferViews.push(view);
    return this.json.bufferViews.length - 1;
  }

  // `target` defaults to ARRAY_BUFFER (vertex data); pass null for animation input/output
  // accessors — the glTF validator flags a buffer-view target on non-vertex data.
  floatAccessor(arr, components, range, target = TARGET_ARRAY_BUFFER) {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const view = this.addView(buf, target);
    const type = components === 4 ? 'VEC4' : components === 3 ? 'VEC3' : components === 2 ? 'VEC2' : 'SCALAR';
    const acc = { bufferView: view, componentType: COMPONENT_FLOAT, count: arr.length / components, type };
    if (range && range.min) acc.min = range.min;
    if (range && range.max) acc.max = range.max;
    this.json.accessors.push(acc);
    return this.json.accessors.length - 1;
  }

  // Normalized-integer vertex accessor (KHR_mesh_quantization / core COLOR_0 rules). glTF
  // needs vertex-attribute strides to be multiples of 4, so VEC3 shorts pad to 8 bytes and
  // VEC3 bytes to 4 — `stride` is the padded element size the caller packed.
  intAccessor(buf, { componentType, components, count, stride, min = null, max = null }) {
    const view = this.addView(buf, TARGET_ARRAY_BUFFER, stride);
    const type = components === 4 ? 'VEC4' : components === 3 ? 'VEC3' : components === 2 ? 'VEC2' : 'SCALAR';
    const acc = { bufferView: view, componentType, normalized: true, count, type };
    if (min) acc.min = min;
    if (max) acc.max = max;
    this.json.accessors.push(acc);
    return this.json.accessors.length - 1;
  }

  declareQuantization() {
    if (this.quantizeDeclared) return;
    this.json.extensionsUsed.push('KHR_mesh_quantization');
    this.json.extensionsRequired = [...(this.json.extensionsRequired || []), 'KHR_mesh_quantization'];
    this.quantizeDeclared = true;
  }

  // Quantized attribute set for one welded soup → { attributes, translation, scale }: the node
  // carrying the mesh must apply `translation` + `scale` to dequantize POSITION (centre +
  // half-extents, so int16 spans the mesh's own box — the step is half/32767 per axis).
  quantizedAttributes(w, colorComponents) {
    this.declareQuantization();
    const n = w.positions.length / 3;
    const b = bounds3(w.positions);
    const center = [0, 1, 2].map((k) => (b.min[k] + b.max[k]) / 2);
    const half = [0, 1, 2].map((k) => Math.max((b.max[k] - b.min[k]) / 2, 1e-6));
    this.quantizeStep = Math.max(this.quantizeStep, ...half.map((h) => h / 32767));
    const pos = Buffer.alloc(n * 8);
    const qmin = [32767, 32767, 32767], qmax = [-32767, -32767, -32767];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        const q = Math.max(-32767, Math.min(32767, Math.round(((w.positions[i * 3 + k] - center[k]) / half[k]) * 32767)));
        pos.writeInt16LE(q, i * 8 + k * 2);
        if (q < qmin[k]) qmin[k] = q; if (q > qmax[k]) qmax[k] = q;
      }
    }
    const attributes = { POSITION: this.intAccessor(pos, { componentType: COMPONENT_SHORT, components: 3, count: n, stride: 8, min: qmin, max: qmax }) };
    if (w.colors && w.colors.length) {
      const cc = colorComponents || 3;
      const col = Buffer.alloc(n * 8);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < cc; k++) col.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(w.colors[i * cc + k] * 65535))), i * 8 + k * 2);
        if (cc === 3) col.writeUInt16LE(0, i * 8 + 6);
      }
      attributes.COLOR_0 = this.intAccessor(col, { componentType: COMPONENT_USHORT, components: cc, count: n, stride: 8 });
    }
    if (w.uvs && w.uvs.length) {
      let unit = true;
      for (const v of w.uvs) if (!(v >= 0 && v <= 1)) { unit = false; break; }
      if (unit) {
        const uv = Buffer.alloc(n * 4);
        for (let i = 0; i < n * 2; i++) uv.writeUInt16LE(Math.round(w.uvs[i] * 65535), i * 2);
        attributes.TEXCOORD_0 = this.intAccessor(uv, { componentType: COMPONENT_USHORT, components: 2, count: n, stride: 4 });
      } else attributes.TEXCOORD_0 = this.floatAccessor(w.uvs, 2); // repeating tiles exceed [0,1] — stay float
    }
    if (w.normals && w.normals.length) {
      const nm = Buffer.alloc(n * 4);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nm.writeInt8(Math.max(-127, Math.min(127, Math.round(w.normals[i * 3 + k] * 127))), i * 4 + k);
      attributes.NORMAL = this.intAccessor(nm, { componentType: COMPONENT_BYTE, components: 3, count: n, stride: 4 });
    }
    return { attributes, translation: center, scale: half };
  }

  // Triangle-index accessor (SCALAR uint16/uint32, ELEMENT_ARRAY_BUFFER) — used by the
  // indexed+quantized rig parts; the static face-soup path stays index-free.
  indexAccessor(arr) {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const view = this.addView(buf, TARGET_ELEMENT_ARRAY_BUFFER);
    const componentType = arr.BYTES_PER_ELEMENT === 4 ? COMPONENT_UINT : COMPONENT_USHORT;
    this.json.accessors.push({ bufferView: view, componentType, count: arr.length, type: 'SCALAR' });
    return this.json.accessors.length - 1;
  }

  unlitMaterial({ alpha = null, alphaCutoff = null, baseColorTexture = null, name } = {}) {
    if (!this.unlitDeclared) {
      this.json.extensionsUsed.push('KHR_materials_unlit');
      this.unlitDeclared = true;
    }
    const pbr = {
      baseColorFactor: [1, 1, 1, alpha == null ? 1 : alpha],
      metallicFactor: 0,
      roughnessFactor: 1,
    };
    if (baseColorTexture != null) pbr.baseColorTexture = { index: baseColorTexture };
    const mat = { doubleSided: true, pbrMetallicRoughness: pbr, extensions: { KHR_materials_unlit: {} } };
    if (name) mat.name = name;
    if (alpha != null) mat.alphaMode = 'BLEND';
    else if (alphaCutoff != null) { mat.alphaMode = 'MASK'; mat.alphaCutoff = alphaCutoff; }
    this.json.materials.push(mat);
    return this.json.materials.length - 1;
  }

  // A REAL (lit) PBR material for faces tagged with material factors: no unlit extension, so importers light it and the metallic/roughness read shows.
  // COLOR_0 still multiplies baseColor — the baked Lambert rides along as the albedo's shading,
  // the documented trade of exporting a baked world into a lit viewer.
  pbrMaterial({ metallic = 0, roughness = 0.9, alpha = null, alphaCutoff = null, baseColorTexture = null, normalTexture = null, ormTexture = null, extras = null, name, emissive = null, emissiveStrength = 1, baseColor = null } = {}) {
    const pbr = {
      // a metal surface carries its own colour here (its COLOR_0 is white); everything else is white × COLOR_0
      baseColorFactor: [...(Array.isArray(baseColor) ? baseColor.slice(0, 3) : [1, 1, 1]), alpha == null ? 1 : alpha],
      metallicFactor: metallic,
      roughnessFactor: roughness,
    };
    // texture × material: the surface tile rides as the lit albedo (a marble floor with sheen)
    if (baseColorTexture != null) pbr.baseColorTexture = { index: baseColorTexture };
    // an ORM map (a figure's cloth relief: occlusion red, roughness green, metalness blue) as both glTF's metallicRoughness
    // and its occlusion: the factors then scale the map (metalness its own, roughness so its skin texels are the export's)
    if (ormTexture != null) { pbr.metallicRoughnessTexture = { index: ormTexture }; pbr.metallicFactor = 1; }
    const mat = { doubleSided: true, pbrMetallicRoughness: pbr };
    // a tangent-space normal map on TEXCOORD_0 (a figure's relief: the primitive carries TANGENT beside it)
    if (normalTexture != null) mat.normalTexture = { index: normalTexture };
    if (ormTexture != null) mat.occlusionTexture = { index: ormTexture };
    // (what glTF has no slot for, an engine's importer to bind: a figure's parallax depth map, `mojulo.relief`)
    if (extras) mat.extras = extras;
    if (name) mat.name = name;
    if (alpha != null) mat.alphaMode = 'BLEND';
    // (a texture whose alpha cuts its edges, a hair card's strands: tested, not blended, so it sorts as the opaque do)
    else if (alphaCutoff != null) { mat.alphaMode = 'MASK'; mat.alphaCutoff = alphaCutoff; }
    // A glowing surface (a pot-light lens): core emissiveFactor, plus KHR_materials_emissive_strength
    // above 1 so a lit importer (Blender / Godot / Unity / Interchange) renders it as a light source
    // in its own right — not a lit albedo that reads dark under a ceiling nothing lights.
    if (Array.isArray(emissive) && emissive.length >= 3) {
      mat.emissiveFactor = emissive.slice(0, 3);
      if (emissiveStrength > 1) {
        if (!this.emissiveStrengthDeclared) { this.json.extensionsUsed.push('KHR_materials_emissive_strength'); this.emissiveStrengthDeclared = true; }
        mat.extensions = { ...(mat.extensions || {}), KHR_materials_emissive_strength: { emissiveStrength } };
      }
    }
    this.json.materials.push(mat);
    return this.json.materials.length - 1;
  }

  // A crystal (crystal-shine S6): a clear dielectric carried by the standard extensions an engine's importer reads —
  // KHR_materials_transmission, _ior, _volume (thickness + the stone's colour after a path), _dispersion (20/V), and
  // emissive for a glow; an opal is an opaque body with KHR_materials_iridescence instead. Each extension is declared
  // once, only when a crystal is exported.
  crystalMaterial({ name, optics, thickness = 1, unitsPerCm = 1 }) {
    const declare = (ext) => { this.crystalExts ||= new Set(); if (!this.crystalExts.has(ext)) { this.crystalExts.add(ext); this.json.extensionsUsed.push(ext); } };
    const opal = !!optics.photonic; const ext = {};
    const mat = { name, doubleSided: false, pbrMetallicRoughness: { baseColorFactor: opal ? [0.012, 0.013, 0.018, 1] : [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: opal ? 0.1 : 0.02 } };
    if (opal) { declare('KHR_materials_iridescence'); ext.KHR_materials_iridescence = { iridescenceFactor: 1, iridescenceIor: optics.photonic.nEff, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 600 }; }
    else {
      declare('KHR_materials_transmission'); declare('KHR_materials_ior'); declare('KHR_materials_volume');
      const nD = optics.nD, V = optics.abbe;                                    // the D line and the Abbe number, as glTF means them
      const att = optics.colour.o[2].map((c) => +Math.max(0.002, Math.min(1, c)).toFixed(4));   // white light after 1 cm
      ext.KHR_materials_transmission = { transmissionFactor: 1 }; ext.KHR_materials_ior = { ior: +nD.toFixed(4) };
      ext.KHR_materials_volume = { thicknessFactor: +thickness.toFixed(5), attenuationDistance: +unitsPerCm.toFixed(5), attenuationColor: att };
      const disp = +(20 / V).toFixed(4); if (disp > 0) { declare('KHR_materials_dispersion'); ext.KHR_materials_dispersion = { dispersion: disp }; }
    }
    if (optics.glow && optics.glow.strength > 0) mat.emissiveFactor = optics.glow.rgb.map((c) => +(c * Math.min(1, optics.glow.strength)).toFixed(4));
    mat.extensions = ext;
    this.json.materials.push(mat);
    return this.json.materials.length - 1;
  }

  // Water (aqua look): a clear dielectric the way the standard extensions say it — KHR_materials_transmission, ior 1.333,
  // and KHR_materials_volume whose attenuation colour is what white light keeps after one attenuation distance of this
  // water (Beer–Lambert, the distance set so the clearest channel loses 1/e). COLOR_0 (the body / foam colour) tints it.
  // Lit, double-sided, the preset's roughness. The extensions are declared once, shared with crystals.
  waterMaterial({ name, look }) {
    const declare = (ext) => { this.crystalExts ||= new Set(); if (!this.crystalExts.has(ext)) { this.crystalExts.add(ext); this.json.extensionsUsed.push(ext); } };
    declare('KHR_materials_transmission'); declare('KHR_materials_ior'); declare('KHR_materials_volume');
    const sMax = Math.max(...look.sigma, 1e-4), dist = 1 / sMax;
    const att = look.sigma.map((v) => +Math.max(0.002, Math.exp(-v * dist)).toFixed(4));
    const mat = { name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: +look.rough.toFixed(4) },
      extensions: { KHR_materials_transmission: { transmissionFactor: 0.9 }, KHR_materials_ior: { ior: 1.333 },
        KHR_materials_volume: { thicknessFactor: +(2 * dist).toFixed(4), attenuationDistance: +dist.toFixed(4), attenuationColor: att } } };
    this.json.materials.push(mat);
    return this.json.materials.length - 1;
  }

  // A beast-kin's COVER (beast/cover.js): the lit PBR material over its tile's maps — the base × COLOR_0 (the coat), the
  // tangent-space normal, occlusion (R) and roughness (G) from one ORM image (roughness's factor 1, metal's 0: it has
  // none), and the height in the extras for an engine that reads parallax or displacement
  coverMaterial(name, t, C) {
    const m = this.pbrMaterial({ metallic: 0, roughness: 1, baseColorTexture: t.base, normalTexture: t.normal, name }), mat = this.json.materials[m];
    if (t.orm != null) { mat.pbrMetallicRoughness.metallicRoughnessTexture = { index: t.orm }; mat.occlusionTexture = { index: t.orm }; }
    mat.extras = { mojulo: { cover: true, ...(t.height != null ? { height: { index: t.height } } : {}), tile: C.size, depth: C.depth } };
    return m;
  }

  // The surface material for a plain group: unlit (the mojulo look, default) or — in the
  // lit handoff — a real dielectric PBR at the export's roughness. One switch, every path.
  // A material slot of the FORM render (car-designer/road-form.js ROAD_MATERIALS, vehicle-surface-finish.js
  // VEHICLE_MATERIALS): its metalness and roughness, its clearcoat (KHR_materials_clearcoat, declared once), its
  // emissive in its own colour (a lamp, a sign); the albedo rides as COLOR_0, as the page's vertex colour. One material a
  // slot and response, shared across the figures that use it.
  formMaterial(slot, P = {}) {
    const key = `form:${slot}:${JSON.stringify(P)}`;
    this.formMats ||= new Map();
    if (this.formMats.has(key)) return this.formMats.get(key);
    const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    const glow = typeof P.emissive === 'string' ? lin(P.emissive) : null, k = P.emissiveIntensity ?? 1;
    const idx = this.pbrMaterial({ name: `form:${slot}`, metallic: P.metalness ?? 0, roughness: P.roughness ?? 0.9, ...(glow ? { emissive: glow.map((v) => Math.min(1, v * Math.min(1, k))), emissiveStrength: Math.max(1, k) } : {}) });
    if (P.clearcoat) {
      if (!this.clearcoatDeclared) { this.json.extensionsUsed.push('KHR_materials_clearcoat'); this.clearcoatDeclared = true; }
      const m = this.json.materials[idx];
      m.extensions = { ...(m.extensions || {}), KHR_materials_clearcoat: { clearcoatFactor: P.clearcoat, clearcoatRoughnessFactor: P.clearcoatRoughness ?? 0.1 } };
    }
    this.formMats.set(key, idx);
    return idx;
  }

  surfaceMaterial(opts = {}) {
    return this.lit ? this.pbrMaterial({ metallic: 0, roughness: this.litRoughness, ...opts }) : this.unlitMaterial(opts);
  }

  // The baked toon-ink material (shader-look phase 3): unlit whatever the handoff (the outline is a
  // graphic mark, not a surface), flat ink colour in baseColorFactor, and SINGLE-SIDED — the baked
  // hull's winding is flipped, so back-face culling shows the shell only past the silhouette (the
  // glTF equivalent of the World channel's BackSide draw). Reused by the ink line nodes.
  inkMaterial({ name, color = [0.063, 0.063, 0.082] } = {}) {
    if (!this.unlitDeclared) { this.json.extensionsUsed.push('KHR_materials_unlit'); this.unlitDeclared = true; }
    const mat = {
      doubleSided: false,
      pbrMetallicRoughness: { baseColorFactor: [color[0], color[1], color[2], 1], metallicFactor: 0, roughnessFactor: 1 },
      extensions: { KHR_materials_unlit: {} },
    };
    if (name) mat.name = name;
    this.json.materials.push(mat);
    return this.json.materials.length - 1;
  }

  // A LINES-mode node (glTF primitive mode 1) from a segment-pair position soup — the baked crease
  // lines. POSITION only; the material carries the ink colour.
  addLineNode(name, positions, materialIndex) {
    if (!positions.length) return { vertices: 0, triangles: 0 };
    const posAcc = this.floatAccessor(positions, 3, bounds3(positions));
    const primitive = { attributes: { POSITION: posAcc }, mode: 1 };
    if (materialIndex != null) primitive.material = materialIndex;
    const meshIdx = this.json.meshes.push({ name, primitives: [primitive] }) - 1;
    const nodeIdx = this.json.nodes.push({ name, mesh: meshIdx }) - 1;
    this.children.push(nodeIdx);
    return { node: nodeIdx, vertices: positions.length / 3, triangles: 0 };
  }

  // Only PNG/JPEG data URLs embed as glTF textures; SVG/other → null so the caller
  // falls back to baked vertex colour (geometry survives, the sticker image doesn't).
  imageFromDataUrl(dataUrl) {
    const m = /^data:(image\/(?:png|jpeg|jpg));base64,(.*)$/i.exec(dataUrl || '');
    if (!m) return null;
    const mimeType = /jpe?g/i.test(m[1]) ? 'image/jpeg' : 'image/png';
    const bytes = Buffer.from(m[2], 'base64');
    const view = this.addView(bytes, 0);
    const imgIdx = this.json.images.push({ bufferView: view, mimeType }) - 1;
    if (!this.json.samplers.length) this.json.samplers.push({});
    return this.json.textures.push({ source: imgIdx, sampler: 0 }) - 1;
  }

  // One mesh + one node from a position/colour soup. `colorComponents` is 3 (RGB) or
  // 4 (RGBA, per-vertex alpha). `uvs` (optional) adds a TEXCOORD_0 attribute.
  addNode(name, positions, colors, colorComponents, materialIndex, uvs, normals) {
    // glTF's texture origin is the image's TOP-left (v grows downward); mojulo's faces — and the
    // three.js viewer, which flips images on upload — put v = 0 at the image's BOTTOM. Flip on
    // the way out so a label wrap lands right way up in Blender / Godot / Unity / Unreal
    // (soda-product-shot, 2026-09-08: both labels arrived upside down); scene-gltf-read.js
    // flips back on the way in, so export → read is identity. A repeating tile (v outside
    // [0, 1]) flips the same way — a wrapping sampler resolves 1 − v as it resolved v. Absent
    // uvs, byte-identical.
    const gltfUvs = uvs && uvs.length ? uvs.map((x, i) => (i % 2 ? 1 - x : x)) : uvs;
    // Weld + degenerate-drop the soup before emitting (GLB export hygiene). Adaptive: returns an
    // index buffer only when merging actually shrinks the mesh (baked/smooth data), else a
    // degenerate-free soup (flat mojulo export). colorComponents drives the colour stride.
    const w = weldSoup(positions, colors, colorComponents || 3, normals, gltfUvs);
    let attributes, dequant = null;
    if (this.quantize && w.positions.length) {
      ({ attributes, ...dequant } = this.quantizedAttributes(w, colorComponents));
    } else {
      const posAcc = this.floatAccessor(w.positions, 3, bounds3(w.positions));
      attributes = { POSITION: posAcc };
      if (w.colors && w.colors.length) attributes.COLOR_0 = this.floatAccessor(w.colors, colorComponents);
      if (w.uvs && w.uvs.length) attributes.TEXCOORD_0 = this.floatAccessor(w.uvs, 2);
      // Authored outward normals. No range needed (unit vectors).
      // Absent ⇒ no NORMAL attribute, byte-identical to a normal-free export. The z-up→y-up root
      // node rotation (ZUP_TO_YUP) rotates NORMAL along with POSITION at import — no hand-rotate.
      if (w.normals && w.normals.length) attributes.NORMAL = this.floatAccessor(w.normals, 3);
    }
    const prim = { attributes, mode: MODE_TRIANGLES, material: materialIndex };
    if (w.indices) prim.indices = this.indexAccessor(w.indices);
    this.json.meshes.push({ name, primitives: [prim] });
    const meshIdx = this.json.meshes.length - 1;
    const node = { name, mesh: meshIdx };
    if (dequant) { node.translation = dequant.translation; node.scale = dequant.scale; }
    const nodeIdx = this.json.nodes.push(node) - 1;
    this.children.push(nodeIdx);
    // Report the ACTUAL emitted geometry (post weld + degenerate-drop) so facesToGlb's
    // vertex/triangle totals and the reader round-trip count the real primitive, not the raw soup.
    return { node: nodeIdx, vertices: w.positions.length / 3, triangles: w.indices ? w.indices.length / 3 : w.positions.length / 9 };
  }

  // One shared mesh + N thin nodes (renderer-ladder P4 instancing): the template geometry is
  // stored ONCE; each transform becomes a node referencing the same mesh with its own TRS.
  // Rotation is about +Z — the nodes live in the pre-root z-up frame, exactly like addNode
  // geometry, so the y-up root conversion applies uniformly.
  addInstancedNodes(name, positions, colors, colorComponents, materialIndex, transforms) {
    let attributes, dequant = null;
    if (this.quantize && positions.length) {
      ({ attributes, ...dequant } = this.quantizedAttributes({ positions, colors, uvs: null, normals: null }, colorComponents));
    } else {
      const posAcc = this.floatAccessor(positions, 3, bounds3(positions));
      attributes = { POSITION: posAcc };
      if (colors && colors.length) attributes.COLOR_0 = this.floatAccessor(colors, colorComponents);
    }
    this.json.meshes.push({ name, primitives: [{ attributes, mode: MODE_TRIANGLES, material: materialIndex }] });
    const meshIdx = this.json.meshes.length - 1;
    transforms.forEach((t, i) => {
      const node = { name: `${name}:${i}` };
      if (Array.isArray(t.pos) && t.pos.some((v) => v)) node.translation = [t.pos[0], t.pos[1], t.pos[2]];
      const rz = t.rotZ || 0;
      if (rz) node.rotation = [0, 0, Math.sin(rz / 2), Math.cos(rz / 2)];
      if (Number.isFinite(t.scale) && t.scale !== 1) node.scale = [t.scale, t.scale, t.scale];
      // quantized: the shared mesh sits on a dequantizing CHILD under each instance's TRS, so the
      // instance transform stays exactly what the World applies and the child undoes the int16 box.
      if (dequant) {
        const child = this.json.nodes.push({ name: `${name}:${i}:q`, mesh: meshIdx, translation: dequant.translation, scale: dequant.scale }) - 1;
        node.children = [child];
      } else node.mesh = meshIdx;
      this.children.push(this.json.nodes.push(node) - 1);
    });
    return meshIdx;
  }

  // The engine handoff's instances (scene/handoff.js): one template mesh (its outward normals, and when it has them its
  // texture coordinates, its colours and its indices) and a node per instance with a FULL TRS (a quaternion and a per-axis
  // scale, in the pre-root z-up frame), where addInstancedNodes turns about +Z and scales evenly. Used only by a handoff.
  addFormInstances(name, { positions, normals = null, uvs = null, colors = null, indices = null, splat = null }, materialIndex, transforms) {
    const attributes = { POSITION: this.floatAccessor(positions, 3, bounds3(positions)) };
    if (normals && normals.length) attributes.NORMAL = this.floatAccessor(normals, 3);
    // (glTF's texture origin is the image's top-left: v flipped on the way out, as addNode flips it)
    if (uvs && uvs.length) attributes.TEXCOORD_0 = this.floatAccessor(Float32Array.from(uvs, (x, i) => (i % 2 ? 1 - x : x)), 2);
    if (colors && colors.length) attributes.COLOR_0 = this.floatAccessor(colors, 3);
    // (a layered ground's four layers' weights a corner, glTF's application attribute: an engine's terrain shader reads it;
    // and the same bytes as TEXCOORD_2 and _3, which an importer that drops an application attribute keeps (Godot's
    // CUSTOM0), the plan's x and y in metres (POSITION's own bytes) as TEXCOORD_0 and _1 before them, since glTF's sets
    // count up from 0. Views of what is written already: no byte more in the buffer)
    if (splat && splat.length && !(uvs && uvs.length)) {
      const pv = this.json.bufferViews[this.json.accessors[attributes.POSITION].bufferView];
      pv.byteStride = 12;
      const sv = this.addView(Buffer.from(splat.buffer, splat.byteOffset, splat.byteLength), TARGET_ARRAY_BUFFER, 16), n = splat.length / 4;
      const view2 = (bufferView, byteOffset, type) => this.json.accessors.push({ bufferView, ...(byteOffset ? { byteOffset } : {}), componentType: COMPONENT_FLOAT, count: n, type }) - 1;
      attributes.TEXCOORD_0 = attributes.TEXCOORD_1 = view2(this.json.accessors[attributes.POSITION].bufferView, 0, 'VEC2');
      attributes.TEXCOORD_2 = view2(sv, 0, 'VEC2'); attributes.TEXCOORD_3 = view2(sv, 8, 'VEC2');
      attributes._SPLAT = view2(sv, 0, 'VEC4');
    } else if (splat && splat.length) attributes._SPLAT = this.floatAccessor(splat, 4);
    const prim = { attributes, mode: MODE_TRIANGLES, material: materialIndex };
    if (indices && indices.length) prim.indices = this.indexAccessor(indices);
    this.json.meshes.push({ name, primitives: [prim] });
    const mesh = this.json.meshes.length - 1;
    transforms.forEach((t, i) => {
      const node = { name: `${name}:${i}`, mesh, translation: t.translation };
      if (t.rotation) node.rotation = t.rotation;
      if (t.scale) node.scale = t.scale;
      this.children.push(this.json.nodes.push(node) - 1);
    });
    const tris = indices && indices.length ? indices.length / 3 : positions.length / 9;
    return { vertices: positions.length / 3, triangles: tris };
  }

  // One packed rig figure (rig-bake.js / unit-rig.js / vehicle-rig.js — all three families share
  // the shape by construction) → one wrapper node under the y-up root, one bone-local mesh node
  // per non-empty part, and one glTF animation per requested clip. The rigs are rigid parts under
  // FK, NOT skinned meshes, so no skins/inverse-bind matrices: each bone node's TRS carries the
  // whole pose. At rest the node sits at translation = restHead with identity rotation, so a
  // no-animation import shows the bake's rest pose. Runtime-only extras (armOverlays, muzzle,
  // thrusters, head-look-at) are live-channel behavior, not baked curves — dropped, same doctrine
  // as billboards/sky. Returns { nodes, animations, vertices, triangles }.
  addRigFigure(name, fig, clipNames) {
    const material = this.surfaceMaterial({ name: `fig:${name}` });
    // (a part in the FORM render carries its normals and its material slots: one primitive per slot, each a real PBR
    // material from the figure's `form.materials`, so an engine lights the paint, the glass and the metal as the page does)
    const slots = fig.form && fig.form.materials ? fig.form.materials : null;
    const boneNodes = []; // bone index → node index (null for part-less bones)
    const kids = [];
    let vertices = 0;
    let triangles = 0;
    fig.bones.forEach((bone, bi) => {
      const part = fig.parts[bi];
      if (!part) { boneNodes[bi] = null; return; }
      const d = decodeRigPart(part, bone.head);
      const attributes = { POSITION: this.floatAccessor(d.positions, 3, bounds3(d.positions)) };
      if (d.colors.length) attributes.COLOR_0 = this.floatAccessor(d.colors, 3);
      let primitives;
      if (part.form && slots && d.indices && part.form.nrm) {
        const n8 = new Int8Array(b64ToBytes(part.form.nrm).buffer.slice(0)), normals = new Float32Array(n8.length);
        for (let i = 0; i < n8.length; i += 3) { const l = Math.hypot(n8[i], n8[i + 1], n8[i + 2]) || 1; normals[i] = n8[i] / l; normals[i + 1] = n8[i + 1] / l; normals[i + 2] = n8[i + 2] / l; }
        attributes.NORMAL = this.floatAccessor(normals, 3);
        primitives = part.form.groups.filter(([, count]) => count > 0).map(([start, count, mi]) => ({ attributes, mode: MODE_TRIANGLES, material: this.formMaterial(part.form.mats[mi], slots[part.form.mats[mi]]), indices: this.indexAccessor(d.indices.slice(start, start + count)) }));
      } else {
        const prim = { attributes, mode: MODE_TRIANGLES, material };
        if (d.indices) prim.indices = this.indexAccessor(d.indices);
        primitives = [prim];
      }
      const nodeName = `${name}:${bone.id}`;
      const meshIdx = this.json.meshes.push({ name: nodeName, primitives }) - 1;
      const nodeIdx = this.json.nodes.push({ name: nodeName, mesh: meshIdx, translation: [bone.head[0], bone.head[1], bone.head[2]] }) - 1;
      boneNodes[bi] = nodeIdx;
      kids.push(nodeIdx);
      vertices += d.vertexCount;
      triangles += d.triangleCount;
    });
    if (!kids.length) return { nodes: 0, animations: 0, vertices: 0, triangles: 0 };
    const wrapIdx = this.json.nodes.push({ name, children: kids }) - 1;
    this.children.push(wrapIdx);
    this.rigWrappers.set(name, wrapIdx);
    let animations = 0;
    for (const clipName of clipNames) {
      const clip = fig.clips && fig.clips[clipName];
      if (!clip || !clip.k || !Array.isArray(clip.b)) continue;
      this.addRigClip(name, fig, boneNodes, clipName, clip);
      animations++;
    }
    return { nodes: 1, animations, vertices, triangles };
  }

  // JOINTS_0 companion to floatAccessor: uint16 VEC4 vertex attribute.
  jointAccessor(arr) {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const view = this.addView(buf, TARGET_ARRAY_BUFFER);
    this.json.accessors.push({ bufferView: view, componentType: COMPONENT_USHORT, count: arr.length / 4, type: 'VEC4' });
    return this.json.accessors.length - 1;
  }

  // Inverse-bind matrices: MAT4 float accessor, no buffer-view target (the
  // validator flags targets on IBM data, same rule as animation samplers).
  ibmAccessor(arr) {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const view = this.addView(buf, null);
    this.json.accessors.push({ bufferView: view, componentType: COMPONENT_FLOAT, count: arr.length / 16, type: 'MAT4' });
    return this.json.accessors.length - 1;
  }

  // One morph target (POSITION deltas) as a SPARSE float VEC3 accessor over `count` vertices: the u32 indices (ascending)
  // of the vertices that move and their deltas, min/max over the deltas and 0; a target that moves nothing is an accessor
  // with no data at all (every delta 0). The sparse views carry no buffer-view target (as the IBM).
  morphAccessor(count, idx, val) {
    const min = [0, 0, 0], max = [0, 0, 0];
    for (let k = 0; k < val.length; k++) { const c = k % 3; if (val[k] < min[c]) min[c] = val[k]; if (val[k] > max[c]) max[c] = val[k]; }
    const acc = { componentType: COMPONENT_FLOAT, count, type: 'VEC3', min, max };
    if (idx.length) {
      const iv = this.addView(Buffer.from(idx.buffer, idx.byteOffset, idx.byteLength), null);
      const vv = this.addView(Buffer.from(val.buffer, val.byteOffset, val.byteLength), null);
      acc.sparse = { count: idx.length, indices: { bufferView: iv, componentType: COMPONENT_UINT }, values: { bufferView: vv } };
    }
    this.json.accessors.push(acc);
    return this.json.accessors.length - 1;
  }

  /**
   * SKINNED rig export — the same packed rig
   * as addRigFigure, exported as ONE SkinnedMesh + a glTF `skins` entry
   * instead of N rigid part nodes. The engine does the deformation; mojulo's
   * own runtime keeps rigid FK (the renderer-ladder decision stands — this is
   * an EXPORT capability, the cost paid where the gain lives).
   *
   * Weights: when the packed bones carry rest `tail`s, each vertex weights
   * across its part's own bone + the bones ADJACENT to it (sharing a rest
   * endpoint — the joint the crease bends at), by inverse-square distance to
   * the rest bone segments, top-2 normalized. Rigs without tails (armor,
   * older bakes) bind hard [1,0,0,0] — a suit's plates SHOULD stay rigid.
   *
   * Frames: joint node TRS = T(head')·R(q) (the packed clips' world frames,
   * flat joint list — no nesting, exactly like the rigid path) and
   * IBM = T(-restHead), so J·IBM·v = head' + q·(v − restHead) — the runtime
   * formula, now evaluated by the engine per-vertex. At rest J·IBM = I: a
   * no-animation import shows the bake's rest pose byte-exactly.
   *
   * THE FACE (anime-face-rig.js; a figure carrying `face` whose parts carry `morph`): POSITION is the
   * NEUTRAL head (each listed vertex less its rebase), one sparse POSITION target per face target (in
   * `face.targets` order) on the body primitive, the ink primitive's targets all one zero accessor (its
   * hull stays baked from the stored face), `mesh.weights` the authored expression (so an engine that
   * plays nothing shows the approved face) and `mesh.extras` the target names and the face's words.
   * Without a face every byte is as before.
   *
   * THE CORRECTIVES (a sliced recipe's, the realistic body's: station-loft-rig packLayeredRig `correctives`; a figure
   * carrying `correctives` whose parts carry `corrective`): one sparse POSITION target per corrective after the face's,
   * named by its id; its weight at rest in `mesh.weights`; `mesh.extras.correctives` each one's driver (the raise of the
   * bone from `joint` to `to` against the trunk's down, navel from neckHub, eased by smoothstep from `from` to `full`
   * degrees) and the driver joints on their bones, for an engine that drives them; and every clip a LINEAR weights
   * channel on its own keys, the weights its poses drive (merged with the face's STEP track where a clip carries one,
   * each drawing held to a hair before the next). The engine skeleton (`parents`, the T-pose export) leaves them out: its
   * rest is not the bind they are measured at. Without them every byte is as before.
   */
  addSkinnedRigFigure(name, fig, clipNames, { humanoid = false, ink = null, parents = null } = {}) {
    // ENGINE SKELETON (`parents`, the T-pose export: docs/emote-bridge.md phase 4): `fig` arrives in the VRM space
    // (rig-tpose vrmSpacePack: y up, facing +z, the left on +x) and the joints NEST on `parents` (a bone index each, −1
    // the root), each joint's TRS local to its parent; the wrapper cancels the root's z-up→y-up, so the skeleton space an
    // engine builds (the joints' parent space) is that VRM space. At the T rest every frame is the identity, so a joint's
    // rest is its offset from its parent and the IBM stays T(−restHead). Absent ⇒ the flat skeleton, byte for byte.
    // THE PAINTED FACE (face-paint-rig.js, the pack's `paintTex`): one textured material over the figure, its texel ×
    // COLOR_0 (an unpainted corner samples the atlas's white tile, so its colour is as before). Absent ⇒ byte-identical.
    const tex = fig.paintTex ? this.imageFromDataUrl(fig.paintTex.url) : null;
    // THE RELIEF (epidermis/dermal-relief.js, the pack's `normalTex` and each part's `tan`), under the lit handoff only: the
    // figure's normal map on the paint's UVs, its corners' TANGENT beside their NORMAL, so an engine lights the relief in
    // the basis it was baked in. Absent ⇒ byte-identical.
    const relief = this.lit && tex !== null && fig.normalTex && fig.parts.some(Boolean) && fig.parts.every((p) => !p || (typeof p.nrm === 'string' && typeof p.tan === 'string'));
    // The WebGPU level shader builds the tangent basis from screen derivatives.
    // Its compact hero packs retain UVs and normals but omit tangent streams.
    const derivatives = !parents && this.lit && tex !== null && fig.derivativeFrame === true &&
      fig.normalTex && fig.parts.every(p=>!p || (p.nrm && p.uv));
    const ntex = relief || derivatives ? this.imageFromDataUrl(fig.normalTex.url) : null;
    // THE CLOTH (epidermis/cloth-relief.js, the pack's `ormTex`, realistic laws 13): the relief's ORM on the same UVs, its
    // skin texels SKIN_ROUGH, the material's roughness the export's over it. Absent ⇒ byte-identical.
    // A standalone skin roughness map uses the paint UVs without a tangent frame.
    const otex = (relief || derivatives || (this.lit && tex !== null && fig.ormTex?.skin)) && fig.ormTex ? this.imageFromDataUrl(fig.ormTex.url) : null;
    // THE PARALLAX (the pack's `depthTex`): glTF has no height channel, so the depth map rides as a texture the material's
    // extras name (`mojulo.relief`: its index, its depth in m, the UVs a metre spans), for Unreal's master and the hero-live
    // viewer to march. Absent ⇒ byte-identical.
    const dtex = otex !== null && fig.depthTex ? this.imageFromDataUrl(fig.depthTex.url) : null;
    // THE COVER (beast/cover.js, the pack's `coverTex` and each part's `uv` and `tan`), under the lit handoff only, on a
    // figure without the paint: the cover's tile over the figure (glTF's default sampler repeats it), its base × COLOR_0,
    // its normal, its occlusion and roughness (one ORM image, as glTF reads them), and its height in the material's
    // extras (`mojulo.height`: an engine that reads parallax or displacement binds it). Absent ⇒ byte-identical.
    const covered = this.lit && tex === null && fig.coverTex && fig.parts.some(Boolean) && fig.parts.every((p) => !p || (typeof p.uv === 'string' && typeof p.nrm === 'string' && typeof p.tan === 'string'));
    const ctex = covered ? Object.fromEntries(['base', 'normal', 'orm', 'height'].map((k) => [k, this.imageFromDataUrl(fig.coverTex[k])])) : null;
    // (an atlas with edges, the hero's hair cards: dermal-hero.js heroSkinPaint `alphaMask`, the figure's material alpha tested;
    // with `alphaBox` only the faces on its strips are, a second primitive of their own, the body OPAQUE: game speed, a masked
    // material over a whole body keeps the GPU from rejecting hidden pixels before it shades them)
    const boxed = tex !== null && fig.paintTex?.alphaMask && Array.isArray(fig.paintTex.alphaBox);
    const cardMaterial = boxed ? this.surfaceMaterial({ name: `fig:${name}:cards`, baseColorTexture: tex, ...(ntex !== null ? { normalTexture: ntex } : {}), ...(otex !== null ? { ormTexture: otex, roughness: Math.min(1, this.litRoughness / SKIN_ROUGH) } : {}), alphaCutoff: HAIR_ALPHA_CUTOFF }) : null;
    const material = tex !== null ? this.surfaceMaterial({ name: `fig:${name}`, baseColorTexture: tex, ...(ntex !== null ? { normalTexture: ntex } : {}), ...(otex !== null ? { ormTexture: otex, roughness: Math.min(1, this.litRoughness / SKIN_ROUGH) } : {}), ...(dtex !== null ? { extras: { mojulo: { relief: { height: dtex, depth: fig.depthTex.depth, perM: fig.depthTex.perM } } } } : {}), ...(fig.paintTex.alphaMask && !boxed ? { alphaCutoff: HAIR_ALPHA_CUTOFF } : {}) }) : ctex ? this.coverMaterial(`fig:${name}`, ctex, fig.coverTex) : this.surfaceMaterial({ name: `fig:${name}` });
    const uvs = tex !== null || ctex ? [] : null;
    const bones = fig.bones;
    const hasTails = bones.every((b) => Array.isArray(b.tail) && b.tail.length === 3);
    // toon.bake, skinned leg (shader-look phase 3): per PART (the channel's rig hook builds per part,
    // centroid-oriented geo normals), bake the inverted hull and append it as a SECOND primitive on the
    // same skinned mesh, joints/weights carried through the reorder via hullSrc — the outline follows
    // the rig in-engine. Crease lines are SKIPPED on the skinned leg (skinned glTF LINES import
    // support is uneven); the silhouette hull is the read. `ink` absent ⇒ byte-identical.
    const inkParts = ink ? [] : null;

    // humanoid: joints take their VRM names, weightless leaf
    // joints stand in for the hands / feet VRM requires, and the first humanoid figure carries the
    // VRMC_vrm extension so VRM-aware tools address it by name. Skeleton stays flat (see the map).
    const hb = humanoid ? humanoidBonesFor(bones) : null;
    if (hb && hb.missing.length) throw new Error(`humanoid export: rig '${name}' cannot supply VRM bones ${hb.missing.join(', ')} — only the biped figure rig qualifies`);

    // joint nodes (flat, rest pose)
    const offsetFrom = (at, pi) => (pi >= 0 ? [at[0] - bones[pi].head[0], at[1] - bones[pi].head[1], at[2] - bones[pi].head[2]] : [at[0], at[1], at[2]]);
    const jointNodes = bones.map((bone, bi) =>
      this.json.nodes.push({ name: `${name}:${hb && hb.names.has(bi) ? hb.names.get(bi) : bone.id}`, translation: parents ? offsetFrom(bone.head, parents[bi]) : [bone.head[0], bone.head[1], bone.head[2]] }) - 1);
    const leafNodes = hb ? hb.leaves.map((l) => this.json.nodes.push({ name: `${name}:${l.vrm}`, translation: parents ? offsetFrom(l.at, l.parent) : l.at }) - 1) : [];
    if (parents) {
      // nest: each joint under its parent's node, each leaf under its bone's
      const kids = new Map();
      const adopt = (pi, node) => { if (!kids.has(pi)) kids.set(pi, []); kids.get(pi).push(node); };
      bones.forEach((_, bi) => { if (parents[bi] >= 0) adopt(parents[bi], jointNodes[bi]); });
      if (hb) hb.leaves.forEach((l, i) => adopt(l.parent, leafNodes[i]));
      for (const [pi, list] of kids) this.json.nodes[jointNodes[pi]].children = list;
    }

    // adjacency: bones sharing a rest endpoint (head/tail coincide) — the
    // candidate set for soft weights, so a thigh never bleeds into a wrist.
    const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4;
    const adjacent = bones.map((a, ai) => bones
      .map((b, bi) => bi)
      .filter((bi) => bi !== ai && (
        near(bones[ai].head, bones[bi].head) || (hasTails && (
          near(bones[ai].head, bones[bi].tail) || near(bones[ai].tail, bones[bi].head) || near(bones[ai].tail, bones[bi].tail)
        ))
      )));
    const segDist = (p, bi) => {
      const h = bones[bi].head, t = hasTails ? bones[bi].tail : bones[bi].head;
      const dx = t[0] - h[0], dy = t[1] - h[1], dz = t[2] - h[2];
      const l2 = dx * dx + dy * dy + dz * dz;
      let u = l2 ? ((p[0] - h[0]) * dx + (p[1] - h[1]) * dy + (p[2] - h[2]) * dz) / l2 : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      return Math.hypot(p[0] - h[0] - dx * u, p[1] - h[1] - dy * u, p[2] - h[2] - dz * u);
    };

    // merge every part into one rest-space soup with per-vertex joints/weights
    const pos = [], col = [], jnt = [], wgt = [], idx = [];
    let vertices = 0, triangles = 0;
    // the face's rows at their global vertex (base + the part's own index): the rebase, then every target
    const faceT = fig.face && Array.isArray(fig.face.targets) ? fig.face.targets.length : 0, morphAt = [], morphRow = [];
    // the correctives' rows likewise (3 × targets: each corrective's offset)
    const corrT = !parents && Array.isArray(fig.correctives?.targets) ? fig.correctives.targets.length : 0, corrAt = [], corrRow = [];
    // under the lit handoff, a pack whose every part carries its corners' shading normals (`nrm`: packLayeredRig engineLit,
    // the realistic body's weld) writes those instead of the triangles' own
    // (the engine skeleton writes them too when the figure carries its relief: rig-tpose.js re-rests them with the mesh)
    const carried = this.lit && (!parents || ntex !== null) && fig.parts.every((p) => !p || typeof p.nrm === 'string') && fig.parts.some(Boolean) ? [] : null;
    const tangents = carried && (relief || ctex) ? [] : null;
    fig.bones.forEach((bone, bi) => {
      const part = fig.parts[bi];
      if (!part) return;
      const d = decodeRigPart(part, bone.head);
      const base = pos.length / 3;
      // AUTHORED weights (station-loft-rig.js): a part carrying `jnt` (u8 ×4 per vertex, bone indices) and
      // `wgt` (f32 ×4 per vertex) binds by declaration; the capsule heuristic below is only for parts without.
      const authored = typeof part.jnt === 'string' && typeof part.wgt === 'string' ? { jnt: b64ToBytes(part.jnt), wgt: rigWeights(part) } : null;
      if (authored && (authored.jnt.length !== d.vertexCount * 4 || authored.wgt.length !== d.vertexCount * 4)) throw new Error(`skinned export: rig '${name}' part ${bone.id} authored weights do not match its vertices`);
      for (let i = 0; i < d.positions.length; i += 3) {
        // decodeRigPart is bone-local (pos − restHead); rest world re-adds it
        const p = [d.positions[i] + bone.head[0], d.positions[i + 1] + bone.head[1], d.positions[i + 2] + bone.head[2]];
        pos.push(p[0], p[1], p[2]);
        if (authored) {
          const o = (i / 3) * 4;
          jnt.push(authored.jnt[o], authored.jnt[o + 1], authored.jnt[o + 2], authored.jnt[o + 3]);
          wgt.push(authored.wgt[o], authored.wgt[o + 1], authored.wgt[o + 2], authored.wgt[o + 3]);
        } else if (hasTails) {
          const cand = [bi, ...adjacent[bi]];
          const scored = cand.map((ci) => ({ ci, d: segDist(p, ci) })).sort((a, b) => a.d - b.d).slice(0, 2);
          const inv = scored.map((s) => 1 / (s.d * s.d + 1e-6));
          const sum = inv.reduce((a, b) => a + b, 0);
          jnt.push(scored[0].ci, scored[1] ? scored[1].ci : 0, 0, 0);
          wgt.push(inv[0] / sum, scored[1] ? inv[1] / sum : 0, 0, 0);
        } else {
          jnt.push(bi, 0, 0, 0);
          wgt.push(1, 0, 0, 0);
        }
      }
      for (let i = 0; i < d.colors.length; i++) col.push(d.colors[i]);
      // (the atlas's [s, t], t up, to glTF's v down)
      if (uvs) { const u = typeof part.uv === 'string' ? b64ToF32(part.uv) : null; for (let i = 0; i < d.vertexCount; i++) uvs.push(u ? u[2 * i] : fig.paintTex.white[0], 1 - (u ? u[2 * i + 1] : fig.paintTex.white[1])); }   // (a cover's tile too: every part carries its uv)
      if (d.indices) for (let i = 0; i < d.indices.length; i++) idx.push(base + d.indices[i]);
      else for (let i = 0; i < d.vertexCount; i++) idx.push(base + i);
      if (inkParts) inkParts.push({ base, count: d.vertexCount, indices: d.indices || null, ...(Number.isInteger(part.inkFaces) ? { inkFaces: part.inkFaces } : {}), ...(part.ranges ? { ranges: part.ranges } : {}) });
      if (faceT && part.morph) {
        const morph = denseMorph(part.morph), mi = b64ToU32(morph.i), W = (1 + faceT) * 3;
        const md = morph.q ? Float32Array.from(new Int16Array(b64ToBytes(morph.q).buffer), x => x * morph.s) : b64ToF32(morph.d);
        if (md.length !== mi.length * W) throw new Error(`skinned export: rig '${name}' part ${bone.id} face rows do not match their vertices`);
        for (let k = 0; k < mi.length; k++) { morphAt.push(base + mi[k]); morphRow.push(md.subarray(k * W, k * W + W)); }
      }
      if (carried) { const n = b64ToF32(part.nrm); if (n.length !== d.vertexCount * 3) throw new Error(`skinned export: rig '${name}' part ${bone.id} normals do not match its vertices`); for (let i = 0; i < n.length; i++) carried.push(n[i]); }
      if (tangents) { const t = b64ToF32(part.tan); if (t.length !== d.vertexCount * 4) throw new Error(`skinned export: rig '${name}' part ${bone.id} tangents do not match its vertices`); for (let i = 0; i < t.length; i++) tangents.push(t[i]); }
      if (corrT && part.corrective) {
        const ci = b64ToU32(part.corrective.i), cd = b64ToF32(part.corrective.d), W = corrT * 3;
        if (cd.length !== ci.length * W) throw new Error(`skinned export: rig '${name}' part ${bone.id} corrective rows do not match their vertices`);
        for (let k = 0; k < ci.length; k++) { corrAt.push(base + ci[k]); corrRow.push(cd.subarray(k * W, k * W + W)); }
      }
      vertices += d.vertexCount;
      triangles += d.triangleCount;
    });
    if (!vertices) return { nodes: 0, animations: 0, vertices: 0, triangles: 0, skinned: false };

    const positions = Float32Array.from(pos);
    // the face: POSITION at the neutral head (the stored face less its rebase); the ink below bakes from `pos`
    if (morphAt.length) morphAt.forEach((g, k) => { const r = morphRow[k]; for (let c = 0; c < 3; c++) positions[g * 3 + c] = pos[g * 3 + c] - r[c]; });
    // under the LIT handoff an engine light shades the figure: smooth normals from its rest triangles (area-weighted
    // face normals summed per vertex); the default unlit export carries its baked look and stays byte-identical
    let A = { P: positions, C: Float32Array.from(col), J: Uint16Array.from(jnt), W: Float32Array.from(wgt), U: uvs ? Float32Array.from(uvs) : null, N: this.lit ? (carried ? Float32Array.from(carried) : restNormals(positions, idx)) : null, T: tangents ? Float32Array.from(tangents) : null }, I = idx;
    // THE WELD (the carried normals' pack, or a figure that asks, `weld`: the realistic body's, lit or not): its corners
    // alike in everything one vertex (weldCorners), five or six to one on the hero; its targets' rows follow their vertex.
    // Any other figure: every byte as before.
    const weld = (carried || (fig.weld === true && !parents)) ? weldCorners(positions.length / 3, [[A.P, 3], [A.C, 3], [A.J, 4], [A.W, 4], ...(A.U ? [[A.U, 2]] : []), ...(A.N ? [[A.N, 3]] : []), ...(A.T ? [[A.T, 4]] : [])], [[morphAt, morphRow], [corrAt, corrRow]]) : null;
    if (weld) {
      const pick = (a, w) => { if (!a) return a; const out = new a.constructor(weld.count * w); weld.keep.forEach((c, v) => { for (let k = 0; k < w; k++) out[v * w + k] = a[c * w + k]; }); return out; };
      A = { P: pick(A.P, 3), C: pick(A.C, 3), J: pick(A.J, 4), W: pick(A.W, 4), U: pick(A.U, 2), N: pick(A.N, 3), T: pick(A.T, 4) };
      I = idx.map((i) => weld.of[i]);
      vertices = weld.count;
    }
    const attributes = {
      POSITION: this.floatAccessor(A.P, 3, bounds3(A.P)),
      COLOR_0: this.floatAccessor(A.C, 3),
      JOINTS_0: this.jointAccessor(A.J),
      WEIGHTS_0: this.floatAccessor(A.W, 4),
      ...(A.U ? { TEXCOORD_0: this.floatAccessor(A.U, 2) } : {}),
      ...(A.N ? { NORMAL: this.floatAccessor(A.N, 3) } : {}),
      ...(A.T ? { TANGENT: this.floatAccessor(A.T, 4) } : {}),
    };
    const IndexArr = vertices > 65535 ? Uint32Array : Uint16Array;
    // (the CARDS apart, `boxed`: a face all of whose corners lie in the alpha box, its own index list over the same vertices)
    let cardIdx = null;
    if (boxed && A.U) {
      const [u0, v0, u1, v1] = fig.paintTex.alphaBox, inBox = (v) => A.U[2 * v] >= u0 && A.U[2 * v] <= u1 && A.U[2 * v + 1] >= v0 && A.U[2 * v + 1] <= v1, body = [], cards = [];
      for (let t = 0; t < I.length; t += 3) (inBox(I[t]) && inBox(I[t + 1]) && inBox(I[t + 2]) ? cards : body).push(I[t], I[t + 1], I[t + 2]);
      if (cards.length) { I = body; cardIdx = cards; }
    }
    const prim = { attributes, mode: MODE_TRIANGLES, material, indices: this.indexAccessor(IndexArr.from(I)) };
    const prims = [prim];
    if (inkParts) {
      // figure radius (AABB centre → max distance) sets the width scale, the channel's rule
      let ctr = [0, 0, 0], r = 0;
      { let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < pos.length; i += 3) for (let c = 0; c < 3; c++) { if (pos[i + c] < lo[c]) lo[c] = pos[i + c]; if (pos[i + c] > hi[c]) hi[c] = pos[i + c]; }
        ctr = [0, 1, 2].map((c) => (lo[c] + hi[c]) / 2);
        for (let i = 0; i < pos.length; i += 3) { const d = Math.hypot(pos[i] - ctr[0], pos[i + 1] - ctr[1], pos[i + 2] - ctr[2]); if (d > r) r = d; } }
      const width = Number.isFinite(ink.widthAbs) ? ink.widthAbs : (Number.isFinite(ink.width) ? ink.width : 0.008) * (r || 1);
      const q = Math.max((r || 1) * 1.5e-3, 1e-6);
      const iPos = [], iJnt = [], iWgt = [];
      const soupOf = (P, ids) => { const sPos = new Float32Array(ids.length * 3); ids.forEach((li, k) => { const g = (P.base + li) * 3; sPos[k * 3] = pos[g]; sPos[k * 3 + 1] = pos[g + 1]; sPos[k * 3 + 2] = pos[g + 2]; }); return sPos; };
      const bakeIds = (P, ids, skip = null) => {
        if (ids.length < 3) return;
        const sPos = soupOf(P, ids);
        const nrm = P.inkFaces !== undefined ? inkGeoNormals(sPos) : inkGeoNormals(sPos, inkCentroid(sPos));
        const baked = inkBake(sPos, nrm, { width, crease: Number.isFinite(ink.crease) ? ink.crease : 35, q, ...(ink.lines === false ? { lines: false } : {}), ...(skip ? { skip } : {}) });
        for (let i = 0; i < baked.hullSrc.length; i++) {
          const li = ids[baked.hullSrc[i]]; const g4 = (P.base + li) * 4;
          iPos.push(baked.hullPos[i * 3], baked.hullPos[i * 3 + 1], baked.hullPos[i * 3 + 2]);
          iJnt.push(jnt[g4], jnt[g4 + 1], jnt[g4 + 2], jnt[g4 + 3]);
          iWgt.push(wgt[g4], wgt[g4 + 1], wgt[g4 + 2], wgt[g4 + 3]);
        }
      };
      for (const P of inkParts) {
        // a character-lit part (station-loft-rig `inkFaces`) outlines its first inkFaces faces only (its drawn
        // features come after them) along its WINDING normals (a layered mesh winds outward): the World rig
        // preview's rule, so the baked outline and the live one agree. Any other part: the centroid rule, as before.
        const ids = (P.indices ? Array.from(P.indices) : Array.from({ length: P.count }, (_, i) => i)).slice(0, P.inkFaces !== undefined ? P.inkFaces * 3 : undefined);
        if (!P.ranges) { bakeIds(P, ids); continue; }
        // DRAW LAYERS (a part carrying `ranges`, station-loft-rig characterRigParts): its plain, hair and veil spans each
        // their own hull, as the rig preview outlines them; the bake cannot stencil, so the hair and the veil leave out
        // the shell of the hair lying inside another hair part (ink-geometry inkBuried, over the two spans together)
        const R = P.ranges, n = ids.length / 3, hairSpans = [R.hair, R.veil].filter(Boolean).map(([a, b]) => ids.slice(a * 3, b * 3));
        const flags = inkBuried(soupOf(P, hairSpans.flat()));
        bakeIds(P, ids.slice(0, Math.min(n, R.hair ? R.hair[0] : n, R.veil ? R.veil[0] : n) * 3));
        let at = 0;
        for (const h of hairSpans) { bakeIds(P, h, flags.subarray(at, at + h.length / 3)); at += h.length / 3; }
      }
      if (iPos.length) {
        const ip = Float32Array.from(iPos);
        prims.push({
          attributes: {
            POSITION: this.floatAccessor(ip, 3, bounds3(ip)),
            JOINTS_0: this.jointAccessor(Uint16Array.from(iJnt)),
            WEIGHTS_0: this.floatAccessor(Float32Array.from(iWgt), 4),
          },
          mode: MODE_TRIANGLES,
          material: typeof ink.material === 'function' ? ink.material() : ink.material,
        });
        vertices += ip.length / 3;
        triangles += ip.length / 9;
      }
    }
    let faceMesh = null;
    const hasFace = morphAt.length > 0, corr = corrAt.length ? fig.correctives : null;
    if (hasFace || corr) {
      const n = A.P.length / 3;
      // (under the lit handoff every target carries its NORMAL too: the smooth normals of the shape at full weight less
      // the rest's, over the same triangles, so a lid shut over the eye is shaded as the lid it is, not as the fold it
      // rolled out of; every target alike, as glTF's readers take a target's missing NORMAL for the rest's)
      const N0 = A.N ? restNormals(A.P, I) : null;
      const normalOf = (ids, vals) => {
        const P = Float32Array.from(A.P); ids.forEach((v, k) => { for (let c = 0; c < 3; c++) P[v * 3 + c] += vals[k * 3 + c]; });
        const N1 = restNormals(P, I), nid = [], nv = [];
        for (let v = 0; v < n; v++) {
          let d0 = N1[v * 3] - N0[v * 3], d1 = N1[v * 3 + 1] - N0[v * 3 + 1], d2 = N1[v * 3 + 2] - N0[v * 3 + 2];
          // (a normal the shape turns far, `MORPH_NORMAL.turn` [from, to] radians, arrives at the shape's own: the rest's
          // carry the field's smooth normals, the difference the net's, and where a coarse net's differ from the field's
          // (a lid's fold) the sum lit the shut lid in blotches, flames along its top)
          const c = N0[v * 3] * N1[v * 3] + N0[v * 3 + 1] * N1[v * 3 + 1] + N0[v * 3 + 2] * N1[v * 3 + 2], k = smoothTurn(Math.acos(Math.max(-1, Math.min(1, c))));
          if (k > 0) { d0 += k * (N0[v * 3] - A.N[v * 3]); d1 += k * (N0[v * 3 + 1] - A.N[v * 3 + 1]); d2 += k * (N0[v * 3 + 2] - A.N[v * 3 + 2]); }
          if (Math.hypot(d0, d1, d2) > 1e-4) { nid.push(v); nv.push(d0, d1, d2); }
        }
        return this.morphAccessor(n, Uint32Array.from(nid), Float32Array.from(nv));
      };
      // (welded: a row once per vertex, the vertices ascending)
      const sparse = (at, rows, o) => {
        let ids = [], vals = [];
        at.forEach((g, k) => { const r = rows[k]; if (Math.hypot(r[o], r[o + 1], r[o + 2]) > 1e-6) { ids.push(g); vals.push(r[o], r[o + 1], r[o + 2]); } });
        if (weld) { const by = new Map(); ids.forEach((g, k) => { const v = weld.of[g]; if (!by.has(v)) by.set(v, k); }); const vs = [...by.keys()].sort((a, b) => a - b); vals = vs.flatMap((v) => { const k = by.get(v); return [vals[k * 3], vals[k * 3 + 1], vals[k * 3 + 2]]; }); ids = vs; }
        return { POSITION: this.morphAccessor(n, Uint32Array.from(ids), Float32Array.from(vals)), ...(N0 ? { NORMAL: normalOf(ids, vals) } : {}) };
      };
      prim.targets = [...(hasFace ? fig.face.targets.map((_, t) => sparse(morphAt, morphRow, 3 + t * 3)) : []), ...(corr ? corr.targets.map((_, t) => sparse(corrAt, corrRow, t * 3)) : [])];
      if (prims[1]) { const zero = this.morphAccessor(this.json.accessors[prims[1].attributes.POSITION].count, new Uint32Array(0), new Float32Array(0)); prims[1].targets = prim.targets.map(() => ({ POSITION: zero })); }
      // the facial tracks (anime-face-tracks.js): a clip's track rides its animation, the ambient blink its own; the
      // layer plays over the exported clips whose eyes hold the authored face
      const tracked = hasFace && fig.face.tracks ? clipNames.filter((c) => fig.clips?.[c]?.k && Array.isArray(fig.clips[c].b)) : [];
      faceMesh = { weights: [...(hasFace ? fig.face.weights : []), ...(corr ? corr.targets.map((c) => c.w) : [])], extras: { targetNames: [...(hasFace ? fig.face.targets : []), ...(corr ? corr.targets.map((c) => c.id) : [])], ...(hasFace ? { face: {
        about: fig.face.about ?? 'morph targets on the neutral head (every expression channel 0), differences of head builds; the default weights are the authored expression; eye closure is drawn at the knots (eyeKnots: the hero\'s own closure among them when it sits between the others), blinkFix<k><L|R> is 1 while that eye is at closure k (k its decimals, two at least)',
        fps: fig.face.fps, eyeKnots: fig.face.eyeKnots, fixKnots: fig.face.fixKnots, words: fig.face.words, ...(fig.face.drawings ? { drawings: fig.face.drawings } : {}),
        sides: parents ? "Left is mesh +x (the figure's left, VRM space), Right mesh -x" : "Left is mesh -x (the figure's left), Right mesh +x",
        brow: fig.face.brow ?? 'browInnerRaise = brow -1 (the inner ends up); browInnerLower = brow +1 (the inner ends down)',   // (the western face's own, western-face-rig.js)
        ...(fig.face.performances ? { performances: Object.entries(fig.face.performances).map(([take, P]) => ({ clip: `face:${take}`, ...(fig.acts?.[take] ? { act: `act:${take}` } : {}), seconds: P.seconds, ...(P.interp === 'STEP' ? { interpolation: 'STEP' } : {}), ...(P.gaps.length ? { gaps: P.gaps } : {}), ...(P.audio ? { audio: P.audio.map((A) => (A.bytes ? { at: A.at, recording: A.recording, mimeType: 'audio/wav', bufferView: this.addView(A.bytes, 0) } : { at: A.at, recording: A.recording, missing: true })) } : {}) })),
          performing: 'a performance (face-acting/perform.js) is a face-only clip: a LINEAR weights channel on the mesh node, keyed at 30 fps, FACS units on their targets, the gaze on the eyeLook targets and a spoken line\'s jaw on jawOpen (the jaw bone\'s own turn as a target, so the take needs no bone); layer it over a body clip, its face weights masked; a line\'s recording (`audio`: { at, recording, mimeType, bufferView }: the WAV embedded in the file\'s own buffer, `missing` where the machine that exported it held no such recording) starts `at` seconds into the clip' } : {}),
        ...(fig.acts && Object.keys(fig.acts).length ? { acting: 'a performance that names an `act` (actor/act.js: a persona\'s read played in a style) has the body\'s take beside it, `act:<take>`: the joints alone, one-shot, on the same clock (`moj:act` says its style and its gestures, each its word, its cause, its hand and its going, apex and letting go in seconds); play it as the body clip under the face take, and its breath and head layers additive over it, the rest pose their reference' } : {}),
        ...(Object.values({ ...(fig.face.performances ?? {}), ...(fig.face.emotes ?? {}) }).some((x) => x.breath) && !parents ? { breathing: 'each face clip breathes: `breath:<clip>` (face-acting/breath.js), the body\'s breath its state of mind breathes (calm low and slow, wary high and quick, a startle\'s held breath and the sigh it settles with): the torso tipped back a little with each breath in and the clavicles lifted in a high one, the upper body\'s joints carried; keyed with the face clip, each joint its rest head plus its offset: play it as an additive layer over the body clip, the rest pose its reference; and its head (`head:<clip>`, face-acting/head.js): the neck\'s turn and tilt, the head following the larger looks while the eyes keep the gaze, the head and the jaw carried round the neck, another additive layer' } : {}),
        ...(fig.face.emotes ? { emotes: Object.entries(fig.face.emotes).map(([clip, E]) => ({ clip: `emote:${clip}`, emote: E.emote, seconds: E.seconds, loop: true, ...(E.gaps.length ? { gaps: E.gaps } : {}) })),
          emoting: 'an emote (face-acting/emotes.js) is a held state as a face-only clip that LOOPS (its last key its first): a LINEAR weights channel on the mesh node, keyed at 30 fps, the face held and living on its targets, the eyes on the look targets, parallel where it looks at nothing and converged where it focuses (a listener on a speaker\'s face), never crossed; play it looping over a body clip, its face weights masked, and lay a line\'s mouth over it by `mouth`',
          ...(fig.face.mouth ? { mouth: { ...fig.face.mouth, about: 'who owns the mouth while a line is spoken over a face clip (face-acting/mouth.js): the driver (a lip-sync, a take\'s line) owns `driver`; the face\'s `rounded.targets` are drawn in by rounded.share × the greatest of `rounded.by`; its `released.targets` let go by released.share while the line runs (eased over released.ease seconds); then each driver target is the greater of the face\'s and the driver\'s' } } : {}) } : {}),
        ...(fig.face.tracks ? {
          ambientClip: fig.face.ambient ? fig.face.ambient.name : null,
          ambientOver: fig.face.ambient ? tracked.filter((c) => fig.face.ambientOver?.includes(c)).map((c) => `${name}:${c}`) : [],
          keying: 'each clip carries a STEP weights channel on the mesh node, a drawing per frame at fps keyed half a frame early ((f - 0.5) / fps; the first key at 0, the last at the clip\'s end), the eyes only ever at the knots; ambientClip holds the authored face with seeded blinks, to layer over the ambientOver clips through a filter on the blink targets (blink*); play at 30 fps or more (at 24, Blender\'s default scene rate, a one-frame drawing can fall between two samples)',
        } : {}),
      } } : {}), ...(corr ? { correctives: {
        // (a figure that drives its correctives otherwise says how: the mount's, mount/export.js; absent, the hero's)
        about: typeof corr.about === 'string' ? corr.about : "morph targets on the rest after the face's, each its offsets at full weight; a target's weight is the smoothstep of its driver's raise between from and full (degrees): the angle of the bone from driver.joint to driver.to against the trunk's down (navel from neckHub); a joint's posed point is its bone's transform of `at` (its offset from the bone's head at rest); the default weights are the rest's, and every clip carries the weights its poses drive" + (corr.targets.some((c) => c.driver.bend) ? "; a driver naming `bend` is driven by its joint's flexion instead: the angle between the bone from driver.bend to driver.joint and the bone from driver.joint to driver.to, 0 straight (a muscle's squash and stretch)" : ''),
        targets: corr.targets.map((c) => ({ id: c.id, driver: { ...c.driver } })), joints: corr.joints,
      } } : {}) } };
    }
    // (the cards' primitive: the body's vertices, its morph targets with them (a lash blinks with its lid), the masked material)
    if (cardIdx) prims.push({ attributes, mode: MODE_TRIANGLES, material: cardMaterial, indices: this.indexAccessor(IndexArr.from(cardIdx)), ...(prim.targets ? { targets: prim.targets } : {}) });
    const meshIdx = this.json.meshes.push({ name: `${name}:skinned`, primitives: prims, ...(faceMesh || {}) }) - 1;

    // IBM: identity + translation(−restHead), column-major. An engine skeleton also lists the VRM leaves (the biped's
    // hands and feet) as weightless joints, so an engine builds them as BONES (a humanoid profile wants them)
    const skinHeads = [...bones.map((b) => b.head), ...(parents && hb ? hb.leaves.map((l) => l.at) : [])];
    const ibm = new Float32Array(skinHeads.length * 16);
    skinHeads.forEach((head, bi) => {
      const o = bi * 16;
      ibm[o] = 1; ibm[o + 5] = 1; ibm[o + 10] = 1; ibm[o + 15] = 1;
      ibm[o + 12] = -head[0]; ibm[o + 13] = -head[1]; ibm[o + 14] = -head[2];
    });
    if (!this.json.skins) this.json.skins = [];
    const skinIdx = this.json.skins.push({
      name: `${name}:skin`, joints: parents && hb ? [...jointNodes, ...leafNodes] : jointNodes, inverseBindMatrices: this.ibmAccessor(ibm),
    }) - 1;

    const meshNode = this.json.nodes.push({ name: `${name}:body`, mesh: meshIdx, skin: skinIdx }) - 1;
    // the PROPS (station-loft-rig packLayeredRig `props`: a hold's or a guard's things, hero-motion.js): each its own mesh on
    // the figure's skin, every vertex wholly on its hand's bone, at rest; `moj:prop` names the clips it belongs to (an engine
    // shows it with them and hides it otherwise). Absent ⇒ none.
    let propMaterial = null;   // (a textured figure's props take a plain material: they carry no UVs; made only when one is drawn)
    const propSeen = new Map();   // (a clip holding two of a thing — a pistol in each hand — names them by their bone)
    const propNodes = (fig.props || []).filter((pr) => clipNames.includes(pr.clip)).map((pr) => {
      const key = `${pr.clip}:${pr.item}`, nth = propSeen.get(key) ?? 0; propSeen.set(key, nth + 1); const propName = `${name}:prop:${key}${(fig.props.filter((q) => q.clip === pr.clip && q.item === pr.item).length > 1) ? `:${fig.bones[pr.bone]?.id ?? pr.bone}` : ''}`;
      if (propMaterial === null) propMaterial = tex !== null ? this.surfaceMaterial({ name: `fig:${name}:prop` }) : material;
      const raw = b64ToF32(pr.pos), c8 = b64ToBytes(pr.col), n = raw.length / 3;
      const pPos = Float32Array.from(raw), pCol = Float32Array.from(c8, (v) => v / 255);
      const pJnt = new Uint16Array(n * 4), pWgt = new Float32Array(n * 4); for (let i = 0; i < n; i++) { pJnt[i * 4] = pr.bone; pWgt[i * 4] = 1; }
      const pm = this.json.meshes.push({ name: propName, primitives: [{ attributes: { POSITION: this.floatAccessor(pPos, 3, bounds3(pPos)), COLOR_0: this.floatAccessor(pCol, 3), JOINTS_0: this.jointAccessor(pJnt), WEIGHTS_0: this.floatAccessor(pWgt, 4) }, mode: MODE_TRIANGLES, material: propMaterial }] }) - 1;
      vertices += n; triangles += n / 3;
      return this.json.nodes.push({ name: propName, mesh: pm, skin: skinIdx, extras: { 'moj:prop': { item: pr.item, clips: [`${name}:${pr.clip}`] } } }) - 1;
    });
    const wrapIdx = this.json.nodes.push(parents
      ? { name, children: [...jointNodes.filter((_, bi) => parents[bi] < 0), meshNode, ...propNodes] }
      : { name, children: [...jointNodes, ...leafNodes, meshNode, ...propNodes] }) - 1;
    if (parents) this.sceneRoots.push(wrapIdx); else this.children.push(wrapIdx);
    this.rigWrappers.set(name, wrapIdx);
    if (hb && !this.vrmDeclared) {
      // one avatar per VRM file: the first humanoid figure owns the extension
      const humanBones = {};
      for (const [bi, vrm] of hb.names) humanBones[vrm] = { node: jointNodes[bi] };
      hb.leaves.forEach((l, i) => { humanBones[l.vrm] = { node: leafNodes[i] }; });
      this.json.extensionsUsed.push('VRMC_vrm');
      this.json.extensions = { ...(this.json.extensions || {}), VRMC_vrm: {
        specVersion: '1.0',
        meta: { name, ...VRM_META, authors: [...VRM_META.authors] },
        humanoid: { humanBones },
      } };
      this.vrmDeclared = true;
    }

    let animations = 0;
    const track = (c) => (hasFace && fig.face.tracks?.[c] ? { node: meshNode, ...fig.face.tracks[c] } : null);
    // the correctives' weights per clip (the pack's `cw`), after the face's: its authored weights where a clip has no track
    const corrW = corr ? { node: meshNode, n: corr.targets.length, face: hasFace ? fig.face.weights : [] } : null;
    for (const clipName of clipNames) {
      const clip = fig.clips && fig.clips[clipName];
      if (!clip || !clip.k || !Array.isArray(clip.b)) continue;
      this.addRigClip(name, fig, jointNodes, clipName, parents ? localClip(clip, parents, fig.bones.length) : clip, track(clipName), corrW);
      animations++;
    }
    // the AMBIENT BLINK: a face-only animation (the authored face, seeded blinks) an engine layers over a held clip
    // (the correctives held at their rest weights in it)
    if (hasFace && fig.face.ambient) {
      const samplers = [], channels = [], amb = fig.face.ambient;
      this.addWeightsChannel(samplers, channels, { node: meshNode, t: amb.t, w: corr ? amb.w.map((x) => [...x, ...corr.targets.map((c) => c.w)]) : amb.w });
      if (!this.json.animations) this.json.animations = [];
      this.json.animations.push({ name: fig.face.ambient.name, samplers, channels });
      animations++;
    }
    // the face's PERFORMANCES (the door's `perform`: face-acting/perform.js): each take a face-only animation `face:<take>`,
    // a LINEAR weights channel (a capture's curves, tweened between its keys), the correctives held at their rest weights;
    // the anime face's a STEP channel (`interp`: a drawing per frame, face-acting/anime-read.js)
    if (hasFace && fig.face.performances) for (const [take, P] of Object.entries(fig.face.performances)) {
      const samplers = [], channels = [];
      this.addWeightsChannel(samplers, channels, { node: meshNode, t: P.t, w: corr ? P.w.map((x) => [...x, ...corr.targets.map((c) => c.w)]) : P.w }, null, P.interp ?? 'LINEAR');
      if (!this.json.animations) this.json.animations = [];
      this.json.animations.push({ name: `face:${take}`, samplers, channels });
      animations++;
      if (!parents) animations += this.addBodyLayers(`face:${take}`, bones, jointNodes, P);
    }
    // the actor's ACTS (actor/act.js: a persona's reads played in a style): each the body's take `act:<take>`, the joints
    // alone (no weights: the face's take `face:<take>` drives them), one-shot on the read's clock, beside its face take
    if (fig.acts) for (const [take, clip] of Object.entries(fig.acts)) {
      if (!clip?.k || !Array.isArray(clip.b)) continue;
      this.addRigClip('act', fig, jointNodes, take, parents ? localClip(clip, parents, fig.bones.length) : clip, null, null);
      animations++;
    }
    // the face's EMOTES (the door's `emote`: face-acting/emotes.js): each a held state's loop `emote:<clip>`, as a take is
    if (hasFace && fig.face.emotes) for (const [clip, E] of Object.entries(fig.face.emotes)) {
      const samplers = [], channels = [];
      this.addWeightsChannel(samplers, channels, { node: meshNode, t: E.t, w: corr ? E.w.map((x) => [...x, ...corr.targets.map((c) => c.w)]) : E.w }, null, 'LINEAR');
      if (!this.json.animations) this.json.animations = [];
      this.json.animations.push({ name: `emote:${clip}`, samplers, channels });
      animations++;
      if (!parents) animations += this.addBodyLayers(`emote:${clip}`, bones, jointNodes, E);
    }
    // THE ARM CANNON'S SWAP (polygonizer/hero-buster-rig.js: a cannon on a bone of its own): `buster:out`, the hand to the
    // cannon, played as an override layer over a body clip. A figure with no cannon's bone writes nothing
    animations += this.addBusterSwap(fig.bones, jointNodes);
    return { nodes: 1, animations, vertices, triangles, skinned: true, soft: hasTails, humanoid: !!hb, authored: fig.parts.some((p) => p && typeof p.jnt === 'string'), ...(hasFace ? { face: true } : {}), ...(corr ? { correctives: corr.targets.length } : {}) };
  }

  /**
   * A face clip's layers on the body, each keyed with the face clip: its BREATH (face-acting/breath.js breathBones,
   * `breath:<clip>`: the torso and the clavicles turned, the joints they carry offset) and its HEAD (head.js headBones,
   * `head:<clip>`: the neck turned by its share, the head and the jaw by the whole and carried round). → how many written.
   */
  addBodyLayers(clipName, bones, jointNodes, T) {
    const heads = Object.fromEntries(bones.map((b) => [b.id, b.head]));
    return (T.breath ? this.addLayerClip(`breath:${clipName}`, bones, jointNodes, T, breathBones(heads, T.breath)) : 0)
      + (T.head ? this.addLayerClip(`head:${clipName}`, bones, jointNodes, T, headBones(heads, T.head)) : 0);
  }

  /**
   * THE ARM CANNON'S SWAP (polygonizer/hero-buster-rig.js, the page's __busterSwap): `buster:out`, two keys a tenth of a
   * second apart, the cannon's bone (`buster<S>`) scaled from nothing to whole and the bones of that hand (the palm, the
   * wrist's bridge, the fingers: HAND_BONE) from whole to nothing, each about its own head. An engine plays it forward to
   * bring the cannon out (the buster fired or charging) and back to put it away; it moves no bone but these, so it lays
   * over any body clip. → 1 when written, 0 for a figure with no cannon's bone.
   */
  addBusterSwap(bones, jointNodes) {
    const at = bones.findIndex((b) => /^buster[LR]$/.test(b.id));
    if (at < 0 || jointNodes[at] == null) return 0;
    const hand = HAND_BONE(bones[at].id.slice(-1)), MIN = 0.001;
    const times = Float32Array.from([0, 0.1]), input = this.floatAccessor(times, 1, { min: [0], max: [0.1] }, null), samplers = [], channels = [];
    const scale = (node, from, to) => channels.push({ sampler: samplers.push({ input, output: this.floatAccessor(Float32Array.from([from, from, from, to, to, to]), 3, null, null), interpolation: 'LINEAR' }) - 1, target: { node, path: 'scale' } });
    scale(jointNodes[at], MIN, 1);
    bones.forEach((b, bi) => { if (hand.test(b.id) && jointNodes[bi] != null) scale(jointNodes[bi], 1, MIN); });
    if (!this.json.animations) this.json.animations = [];
    this.json.animations.push({ name: 'buster:out', samplers, channels, extras: { 'moj:layer': 'override', 'moj:swap': 'the hand to the arm cannon while the buster is out' } });
    return 1;
  }

  /**
   * One body layer (`B`: { id: { r?: quaternions, d?: offsets } } per frame): the joints' rotations and their rest heads
   * plus their offsets, keyed with the face clip's own times (LINEAR): played alone it moves the rest pose; an engine
   * plays it as an additive layer over a body clip (the rest pose its reference). The flat skeleton's (a nested one's
   * joints carry each other: not written). → 1 when written, 0 when the rig has none of the joints it moves.
   */
  addLayerClip(animName, bones, jointNodes, T, B) {
    const at = new Map(bones.map((b, bi) => [b.id, bi]));
    if (!Object.keys(B).length) return 0;
    const times = Float32Array.from(T.t), input = this.floatAccessor(times, 1, { min: [0], max: [times[times.length - 1]] }, null), samplers = [], channels = [];
    for (const [id, M] of Object.entries(B)) {
      const bi = at.get(id), node = jointNodes[bi];
      if (bi === undefined || node == null) continue;
      if (M.r) channels.push({ sampler: samplers.push({ input, output: this.floatAccessor(Float32Array.from(M.r), 4, null, null), interpolation: 'LINEAR' }) - 1, target: { node, path: 'rotation' } });
      if (M.d) {
        const h = bones[bi].head, tr = Float32Array.from(M.d, (x, i) => x + h[i % 3]);
        channels.push({ sampler: samplers.push({ input, output: this.floatAccessor(tr, 3, null, null), interpolation: 'LINEAR' }) - 1, target: { node, path: 'translation' } });
      }
    }
    if (!channels.length) return 0;
    this.json.animations.push({ name: animName, samplers, channels });
    return 1;
  }

  // One packed clip ({ k, b:[qx,qy,qz,qw,hx,hy,hz per bone per key], once?, s? }) → one glTF
  // (an engine skeleton's clip arrives LOCAL already: localClip, each key its parent-relative rotation and offset)
  // animation: per bone node a rotation channel + a translation channel, all samplers sharing
  // ONE input (times) accessor, LINEAR interpolation (glTF normalizes lerped quaternions —
  // matching the runtime's nlerp). Timing: T per cycle — the clip's designed duration `s` when it
  // carries one, else RIG_CLIP_SECONDS. LOOPING clips are baked
  // at phases k/K (the runtime wraps key K-1 → key 0), so we emit K+1 keys with key 0 repeated
  // at t = T to close the cycle — glTF has no loop flag, so a player that loops
  // the animation gets a seamless cycle and one that plays it once lands back on the start pose.
  // ONE-SHOT clips (clip.once — stagger/topple/getup) are baked 0..1 INCLUSIVE across their K
  // keys and clamp at the end, so they export as-is: K keys spanning [0, T].
  // Packed quaternion curves may carry sign flips (q and -q depict one rotation but lerp badly —
  // the runtime hemisphere-corrects per sample); exported keys are made hemisphere-continuous
  // per bone instead (negate any key with dot(q_k, q_{k-1}) < 0).
  // FACE (`face` = { node, t, w }: the clip's facial track, anime-face-tracks.js, on the skinned mesh's node): a `weights`
  // channel with its own input (the drawings' times, the last one the body's last, so both end together) and a STEP
  // sampler — the face holds each drawing, never tweens it. Absent ⇒ the channels as before.
  // CORRECTIVES (`corr` = { node, n, face }: the clip's `cw`, station-loft-rig packLayeredRig): a LINEAR `weights` channel
  // on the clip's own keys, the face's weights before them (its track, else the authored `face`); see addCorrectiveWeights.
  addRigClip(figName, fig, boneNodes, clipName, clip, face = null, corr = null) {
    const nb = fig.bones.length;
    const K = clip.k;
    const B = clip.b;
    const loop = !clip.once;
    const outKeys = loop ? K + 1 : K;
    const T = clip.s > 0 ? clip.s : RIG_CLIP_SECONDS;
    const dt = T / (loop ? K : Math.max(1, K - 1));
    const times = new Float32Array(outKeys);
    for (let k = 0; k < outKeys; k++) times[k] = k * dt;
    const input = this.floatAccessor(times, 1, { min: [0], max: [times[outKeys - 1]] }, null);
    const samplers = [];
    const channels = [];
    for (let bi = 0; bi < nb; bi++) {
      const node = boneNodes[bi];
      if (node == null) continue;
      const rot = new Float32Array(outKeys * 4);
      const tr = new Float32Array(outKeys * 3);
      let px = 0, py = 0, pz = 0, pw = 0;
      for (let k = 0; k < outKeys; k++) {
        const o = ((k % K) * nb + bi) * 7; // k === K (the wrap key) re-reads key 0
        let qx = B[o], qy = B[o + 1], qz = B[o + 2], qw = B[o + 3];
        if (k > 0 && qx * px + qy * py + qz * pz + qw * pw < 0) { qx = -qx; qy = -qy; qz = -qz; qw = -qw; }
        rot[k * 4] = qx; rot[k * 4 + 1] = qy; rot[k * 4 + 2] = qz; rot[k * 4 + 3] = qw;
        px = qx; py = qy; pz = qz; pw = qw;
        tr[k * 3] = B[o + 4]; tr[k * 3 + 1] = B[o + 5]; tr[k * 3 + 2] = B[o + 6];
      }
      const rotSampler = samplers.push({ input, output: this.floatAccessor(rot, 4, null, null), interpolation: 'LINEAR' }) - 1;
      channels.push({ sampler: rotSampler, target: { node, path: 'rotation' } });
      const trSampler = samplers.push({ input, output: this.floatAccessor(tr, 3, null, null), interpolation: 'LINEAR' }) - 1;
      channels.push({ sampler: trSampler, target: { node, path: 'translation' } });
    }
    if (!channels.length) return;
    if (corr && Array.isArray(clip.cw)) this.addCorrectiveWeights(samplers, channels, corr, clip, times, face);
    else if (face) this.addWeightsChannel(samplers, channels, face, times[outKeys - 1]);
    if (!this.json.animations) this.json.animations = [];
    // a locomotion clip's ground speed (`v`, hero-motion.js) rides the animation as `moj:speed` — metres a second in the
    // exported scene (the root's metres per unit applied): any engine plays the cycle at planar speed ÷ moj:speed
    const mpu = this.rootScale ? this.rootScale[0] : 1, r4 = (x) => Math.round(x * 1e4) / 1e4;
    // a jump's air (hero-jump.js) rides as `moj:jump`: take-off, touch-down, apex (and a double jump's kick) in seconds,
    // heights in the exported scene's metres — the flight its poses were timed for
    const air = clip.air ? Object.fromEntries(Object.entries(clip.air).map(([k, v]) => [k, /height/i.test(k) ? r4(v * mpu) : k === 'kickSpeed' ? r4(v * mpu) : v])) : null;
    // a roll's ground (hero-jump.js) rides as `moj:roll`: its axis, start and end in seconds, the travel (metres) and the
    // speed it rolls at without slipping (metres a second)
    const roll = clip.roll ? { ...clip.roll, travel: r4(clip.roll.travel * mpu), speed: r4(clip.roll.speed * mpu) } : null;
    // a stop (hero-motion.js heroStop) rides as `moj:stop`: the gait it leaves, the braking foot, the gait phase it starts at
    // a vault (hero-motion.js, hero-vault.js) rides as `moj:vault`: the gait it leaves, the box, where it takes off and lands
    // (the gait's phase and foot, metres), the run it covers (the engine carries the character that far along its facing,
    // the clip being in place) and its flights (shares of the clip, take-off speed); metres scaled by the units
    // a rest's getting down or up (hero-motion.js, hero-rise.js) rides as `moj:rest`: the rest, the phase, its beats
    // (seconds) and the props it needs (boxes in the figure's frame under the root's z-up → y-up, scaled by the units)
    // a move (hero-motion.js MOVE_FAMILIES: a showcase pose, a stance, a strike) rides as `moj:move`: its family, that it
    // ends on the pose to hold, whether its own laws held, and a strike's hand and contact time (seconds); a hero's swing
    // (family 'swing', world-kinds.js) its word, hand, class, the impact's phase and window (shares of the clip) and the
    // blade's tip at rest on its bone (the figure's frame, scaled by the units)
    // (a figure's own clip extras, `clip.extras`: the mount's ride, mount/export.js; absent, nothing is written)
    const extras = { ...(clip.extras && typeof clip.extras === 'object' ? clip.extras : {}), ...(clip.v > 0 ? { 'moj:speed': r4(clip.v * mpu) } : {}), ...(air ? { 'moj:jump': air } : {}), ...(roll ? { 'moj:roll': roll } : {}), ...(clip.stop ? { 'moj:stop': clip.stop } : {}), ...(clip.move ? { 'moj:move': clip.move.tip ? { ...clip.move, tip: { ...clip.move.tip, at: clip.move.tip.at.map((v) => r4(v * mpu)) } } : clip.move } : {}), ...(clip.rest ? { 'moj:rest': { ...clip.rest, props: clip.rest.props.map((p) => ({ ...p, lo: p.lo.map((v) => r4(v * mpu)), hi: p.hi.map((v) => r4(v * mpu)) })) } } : {}), ...(clip.vault ? { 'moj:vault': vaultExtras(clip.vault, mpu) } : {}), ...(clip.held ? { 'moj:held': clip.held } : {}), ...(clip.act ? { 'moj:act': clip.act } : {}) };
    const speed = Object.keys(extras).length ? { extras } : {};
    this.json.animations.push({ name: `${figName}:${clipName}`, samplers, channels, ...speed });
  }

  // The correctives' weights over a clip (its `cw`: n per key, at the body's `times`, a loop's last key its first again)
  // as one LINEAR `weights` channel, each key the face's weights then the correctives'. With the face's track (STEP, on
  // its own times, the last the body's last) the two are merged on the union of their times: each drawing is held until
  // a hair (CORRECTIVE_STEP seconds) before the next, so the step stays a step under the linear sampler, and the
  // correctives are interpolated between the body's keys at every time.
  addCorrectiveWeights(samplers, channels, { node, n, face: authored }, clip, times, face = null) {
    const K = clip.k, last = times.length - 1, cwAt = (k) => clip.cw.slice((k % K) * n, (k % K) * n + n);
    const corrAt = (x) => {
      let k = 0; while (k < last - 1 && times[k + 1] <= x) k++;
      const a = cwAt(k), b = cwAt(k + 1), s = times[k + 1] > times[k] ? Math.max(0, Math.min(1, (x - times[k]) / (times[k + 1] - times[k]))) : 0;
      return a.map((v, i) => v + (b[i] - v) * s);
    };
    let ts, rows;
    if (!face) { ts = Array.from(times); rows = ts.map((_, k) => [...authored, ...cwAt(k)]); }
    else {
      const ft = Array.from(face.t); ft[ft.length - 1] = times[last];
      const drawingAt = (x) => { let j = 0; while (j < ft.length - 1 && ft[j + 1] <= x) j++; return face.w[j]; };
      const xs = [...Array.from(times), ...ft, ...ft.slice(1).map((t) => t - CORRECTIVE_STEP)].filter((x) => x >= 0 && x <= times[last]).sort((a, b) => a - b);
      ts = []; rows = [];
      for (const x of xs) { if (ts.length && Math.fround(x) <= Math.fround(ts[ts.length - 1])) continue; ts.push(x); rows.push([...drawingAt(x), ...corrAt(x)]); }
    }
    const t32 = Float32Array.from(ts), out = new Float32Array(rows.length * rows[0].length);
    rows.forEach((r, k) => out.set(r, k * r.length));
    const input = this.floatAccessor(t32, 1, { min: [t32[0]], max: [t32[t32.length - 1]] }, null);
    const sampler = samplers.push({ input, output: this.floatAccessor(out, 1, null, null), interpolation: 'LINEAR' }) - 1;
    channels.push({ sampler, target: { node, path: 'weights' } });
  }

  // A facial track ({ node, t, w: [weights per key] }) → a STEP sampler (its own float32 input; the last time `end` when
  // given) and a `weights` channel on the node, pushed onto an animation's lists.
  addWeightsChannel(samplers, channels, { node, t, w }, end = null, interpolation = 'STEP') {
    const times = Float32Array.from(t);
    if (end !== null) times[times.length - 1] = end;
    const out = new Float32Array(w.length * w[0].length);
    w.forEach((x, k) => out.set(x, k * x.length));
    const input = this.floatAccessor(times, 1, { min: [times[0]], max: [times[times.length - 1]] }, null);
    const sampler = samplers.push({ input, output: this.floatAccessor(out, 1, null, null), interpolation }) - 1;
    channels.push({ sampler, target: { node, path: 'weights' } });
  }

  // One glTF perspective camera + its posed node. The node lives
  // in the pre-root z-up frame like every other child — the y-up root rotation converts its
  // pose exactly like geometry, so Blender/Godot open with mojulo's own framing. yfov is in
  // radians (glTF §5.9); rotation is a lookAt solve (scene-gltf-level.js lookAtRotation).
  addCameraNode({ name, translation, rotation, yfov, aspectRatio, znear, zfar }) {
    if (!this.json.cameras) this.json.cameras = [];
    const camIdx = this.json.cameras.push({
      name,
      type: 'perspective',
      perspective: { yfov, aspectRatio, znear, zfar },
    }) - 1;
    const nodeIdx = this.json.nodes.push({ name: `cam:${name}`, camera: camIdx, translation, rotation }) - 1;
    this.children.push(nodeIdx);
    return nodeIdx;
  }

  // A shoot plan's camera as an animated glTF camera node (shootCameraDefs): the node posed at its first frame, and
  // one animation named for it moving the node's translation and rotation over its frames (STEP for the edit, so a
  // cut is a cut). Blender, Godot and Unreal import it as a camera with an action / an AnimationPlayer track.
  addAnimatedCameraNode({ name, translation, rotation, yfov, aspectRatio, znear, zfar, times, translations, rotations, step }) {
    const node = this.addCameraNode({ name, translation, rotation, yfov, aspectRatio, znear, zfar });
    const input = this.floatAccessor(Float32Array.from(times), 1, { min: [times[0]], max: [times[times.length - 1]] }, null);
    const interpolation = step ? 'STEP' : 'LINEAR';
    const samplers = [
      { input, output: this.floatAccessor(Float32Array.from(translations.flat()), 3, null, null), interpolation },
      { input, output: this.floatAccessor(Float32Array.from(rotations.flat()), 4, null, null), interpolation },
    ];
    const channels = [{ sampler: 0, target: { node, path: 'translation' } }, { sampler: 1, target: { node, path: 'rotation' } }];
    if (!this.json.animations) this.json.animations = [];
    this.json.animations.push({ name, samplers, channels });
    return node;
  }

  // KHR_lights_punctual (pot lights): a positioned light node in the
  // pre-root z-up frame like every other child. A spot shines down its node's -Z, which under
  // the y-up root IS mojulo's -Z (down) — a ceiling downlight needs no rotation. Intensity is
  // candela for point/spot per the extension; Blender / Godot / Unreal convert on import.
  addLightNode({ name, type = 'point', translation, color = [1, 1, 1], intensity = 1, innerCone, outerCone, range, rotation }) {
    if (!this.lightsDeclared) {
      this.json.extensionsUsed.push('KHR_lights_punctual');
      this.json.extensions = { ...(this.json.extensions || {}), KHR_lights_punctual: { lights: [] } };
      this.lightsDeclared = true;
    }
    const light = { name, type, color, intensity };
    if (range > 0) light.range = range;
    if (type === 'spot') light.spot = { innerConeAngle: innerCone ?? 0, outerConeAngle: outerCone ?? Math.PI / 4 };
    const lightIdx = this.json.extensions.KHR_lights_punctual.lights.push(light) - 1;
    const node = { name: `light:${name}`, translation, extensions: { KHR_lights_punctual: { light: lightIdx } } };
    if (rotation) node.rotation = rotation;
    const nodeIdx = this.json.nodes.push(node) - 1;
    this.children.push(nodeIdx);
    return nodeIdx;
  }

  build() {
    // y-up root: parent every geometry node under one rotated node. `rootScale` (a kind's
    // metersPerUnit — the floorplan is authored in feet) rides here as a uniform scale, so
    // every importer receives metres with no per-engine code.
    const rootIdx = this.json.nodes.push({ name: 'mojulo', rotation: ZUP_TO_YUP, ...(this.rootScale ? { scale: this.rootScale, extras: { 'moj:metersPerUnit': this.rootScale[0] } } : {}), children: this.children }) - 1;
    this.json.scenes[0].nodes = [rootIdx];
    for (const w of this.sceneRoots) {
      // a scene-level engine figure takes the root's unit scale, if any (its rotation it already has, in its data)
      if (this.rootScale) this.json.nodes[w].scale = [...this.rootScale];
      this.json.scenes[0].nodes.push(w);
    }

    // Drop empty optional arrays so the glTF validates cleanly.
    for (const key of ['images', 'samplers', 'textures', 'materials', 'extensionsUsed']) {
      if (Array.isArray(this.json[key]) && !this.json[key].length) delete this.json[key];
    }

    const binPad = (4 - (this.binLen % 4)) % 4;
    const binTotal = this.binLen + binPad;
    this.json.buffers = [{ byteLength: binTotal }];

    const jsonBuf = Buffer.from(JSON.stringify(this.json), 'utf8');
    const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
    const jsonChunkLen = jsonBuf.length + jsonPad;
    const binData = Buffer.concat(this.bin, this.binLen);
    const binChunk = binPad ? Buffer.concat([binData, Buffer.alloc(binPad)]) : binData;

    const total = 12 + 8 + jsonChunkLen + 8 + binChunk.length;
    const out = Buffer.alloc(total);
    let o = 0;
    o = out.writeUInt32LE(GLB_MAGIC, o);
    o = out.writeUInt32LE(2, o);
    o = out.writeUInt32LE(total, o);
    o = out.writeUInt32LE(jsonChunkLen, o);
    o = out.writeUInt32LE(CHUNK_JSON, o);
    o += jsonBuf.copy(out, o);
    for (let i = 0; i < jsonPad; i++) out[o++] = 0x20; // JSON pads with spaces
    o = out.writeUInt32LE(binChunk.length, o);
    o = out.writeUInt32LE(CHUNK_BIN, o);
    binChunk.copy(out, o);
    return out;
  }
}

/**
 * facesToGlb(payload) → { bytes, byteLength, nodeCount, vertexCount, triangleCount }
 * or null when the payload carries no exportable geometry.
 *
 * `payload` is the same object `emitThreeWorld` consumes (an `assemble*Scene`
 * return value): `{ faces, textures?, light? }`. Level semantics ride along by
 * default: `cameras` become glTF perspective cameras,
 * `entities` become named placement nodes with `moj:` extras, and spawn /
 * colliders / game-contract summaries land as scene extras (scene-gltf-level.js).
 * Everything else on the payload (sky, movers, …) is ignored — screen/runtime
 * embellishments, not geometry.
 *
 * Opt-in `clips`: an array of clip names (or '_all') adds every packed
 * RIG figure on `payload.figures` as bone-part nodes plus glTF animations for the named clips
 * (see addRigFigure/addRigClip). Absent ⇒ byte-identical static export — rig figures stay
 * excluded exactly as before. When present the result additionally carries
 * `animationCount` + `animatedFigures`.
 */
/** a vault's extras in the export's units (metres × mpu): the box, the take-off and landing distances, the run */
const vaultExtras = (v, mpu) => { const m = (x) => Math.round(x * mpu * 1e4) / 1e4; return { ...v, box: { h: m(v.box.h), d: m(v.box.d), w: m(v.box.w) }, entry: { ...v.entry, takeoff: m(v.entry.takeoff) }, exit: { ...v.exit, landing: m(v.exit.landing) }, travel: m(v.travel) }; };
export function facesToGlb(payload = {}, { generator, clips = null, skinned = false, quantize = false, humanoid = false, lit = false, roughness = 0.85, instances = null, handoff = false, materials = null, sceneExtras: extraScene = null, bodies = null } = {}) {
  const { faces = [], textures = {}, light = null, ao = null, vertexContrast = null, repeats = [], figures = null } = payload || {};
  const cutSet = new Set(Array.isArray(payload?.cutouts) ? payload.cutouts : []);
  const repeatList = (Array.isArray(repeats) ? repeats : []).filter((r) => r && Array.isArray(r.template) && r.template.length && Array.isArray(r.transforms) && r.transforms.length);
  // rig-figure selection: only packed rigs qualify (figure-frames stacks / polygomer statics have
  // no clips to bake and stay out, matching the static path).
  const clipSel = clips === '_all' || (Array.isArray(clips) && clips.length) ? clips : null;
  const rigFigs = clipSel && figures && typeof figures === 'object'
    ? Object.entries(figures).filter(([, f]) => f && f.rig === true && Array.isArray(f.bones) && Array.isArray(f.parts))
    : [];
  // water (aqua look): liquid sheets and frozen aqua surfaces leave as their own `water:<kind>` nodes. A scene that is
  // only an animated sea (the ocean view: no faces) exports when it has an aqua surface; otherwise as before.
  const waterBodies = aquaWaterBodies(payload);
  if ((!Array.isArray(faces) || !faces.length) && !repeatList.length && !rigFigs.length && !waterBodies.some((w) => w.frame) && !(Array.isArray(instances) && instances.length)) return null;

  // A rig may declare `embodies: '<group>'` (the figure kind):
  // the payload's static faces of that group depict the SAME body at rest, so when this
  // rig actually exports (the clips path) the static group is dropped — otherwise the
  // animated figure would ship with a frozen ghost of itself. clips absent ⇒ rigFigs is
  // empty ⇒ faceList === faces, byte-identical to the static export.
  const embodied = new Set(rigFigs.map(([, f]) => f.embodies).filter((g) => typeof g === 'string'));
  const faceList = embodied.size ? faces.filter((f) => !(f && embodied.has(f.group))) : faces;

  const b = new GlbBuilder(generator, { quantize, lit, litRoughness: roughness });
  let vertexCount = 0;
  let triangleCount = 0;

  const tally = (r) => {
    vertexCount += r.vertices;
    triangleCount += r.triangles;
  };

  // Water renders in its own translucent pass; pull it out before surface-card expansion
  // exactly as emitThreeWorld does (water quads carry no cards).
  const waterRaw = faceList.filter((f) => f && f.water);
  // Blend faces (a second tile over the ground) go LAST: the page draws them in their own pass and de-collides the rest
  // without them, so here they are lifted over the ground they lie on and the ground stays where the page stands its
  // walkers (a lift goes to the later face). A world without blend faces keeps its order, byte-identical.
  const opaque = faceList.filter((f) => !(f && f.water));
  const expanded0 = expandSurfaceCards(opaque.some((f) => f && f.blend) ? [...opaque.filter((f) => !f.blend), ...opaque.filter((f) => f && f.blend)] : opaque, { light });
  // De-collide ONCE over the whole opaque face set, exactly where emitThreeWorld does it —
  // coincident faces that land in DIFFERENT render groups (separate glTF nodes, the worst
  // z-fight case in an importer) get lifted apart too. Groups below then mesh with
  // decollide:false; before this the .glb only de-collided per group and cross-group
  // duplicates survived into the export.
  const expanded1 = decollideFaces(expanded0);
  // Baked ambient occlusion — the same post-expansion, post-decollide pass emitThreeWorld
  // applies, so the .glb carries the identical darkening in its COLOR_0 vertex colours (and
  // samples the same final corner positions). Repeat templates expand once here and feed the
  // bake as instance-transformed occluder-only phantoms (renderer-convergence 1a, CAST) —
  // mirroring the World path, so exported terrain darkens under instanced canopies.
  const repExpanded = repeatList.map((r) => expandSurfaceCards(r.template, { light }));
  const aoOpts = ao ? (typeof ao === 'object' ? ao : {}) : null;
  const aoPhantoms = aoOpts && repeatList.length
    ? repeatList.flatMap((r, i) => (r.occlude === false ? [] : instanceOccluderFaces(repExpanded[i], r.transforms)))   // (`occlude: false`: no phantoms, as the page)
    : [];
  const expanded2 = aoOpts
    ? bakeAmbientOcclusion(expanded1, aoPhantoms.length ? { ...aoOpts, extraOccluders: aoPhantoms } : aoOpts)
    : expanded1;
  // the geocube's vertex contrast (era/vertex-contrast.js), at the World page's seam: right after the AO bake
  const shape = (fs) => (vertexContrast ? contrastFaces(fs, vertexContrast) : fs);
  const expanded = shape(expanded2);

  // Opaque/lit geometry, one node per render group (mirrors emitThreeWorld's grouping so a
  // Blender import shows the same toggleable walls/shells as named objects).
  const groupMap = new Map();
  for (const f of expanded) {
    if (!f || f.decal === 'shadow' || f.decal === 'ink' || f.water) continue;
    // a face naming its `node` (an addressable thing: era/anchors.js) is that node's, whatever its group
    const k = typeof f.node === 'string' && f.node ? f.node : typeof f.group === 'string' ? f.group : 'static';
    if (!groupMap.has(k)) groupMap.set(k, []);
    groupMap.get(k).push(f);
  }
  // toon.bake (shader-look phase 3): the manifest's toon dial rides `payload.toon` (world-scene sets
  // it). `toon: { ink: …, bake: true }` bakes the World ink channel's pair — inverted hull + crease
  // lines — into the GLB as REAL geometry (ink-geometry.js), so an engine import carries the outline
  // with no shader. Same tuning defaults as the channel; the hull width is FIXED at bake. Absent
  // (`bake` missing, or ink off) ⇒ zero extra nodes and a byte-identical export.
  const toonDial = payload.toon;
  const inkDial = toonDial && toonDial.bake && toonDial.ink ? (typeof toonDial.ink === 'object' ? toonDial.ink : {}) : null;
  const inkCfg = inkDial ? {
    color: typeof inkDial.color === 'string' ? inkDial.color : '#101015',
    width: Number.isFinite(inkDial.width) ? inkDial.width : 0.008,
    ...(Number.isFinite(inkDial.widthAbs) ? { widthAbs: inkDial.widthAbs } : {}),
    crease: Number.isFinite(inkDial.crease) ? inkDial.crease : 35,
    ...(inkDial.lines === false ? { lines: false } : {}),   // the silhouette hull alone (the channel's cfg)
  } : null;
  const inkSoups = [];
  // one shared single-sided unlit ink material, created lazily on first use (static or skinned leg)
  let inkMatIdx = null;
  const inkMat = () => (inkMatIdx ??= b.inkMaterial({ name: 'toon:ink', color: faceColorLinear({ fill: inkCfg.color }) }));
  for (const [name, fs] of groupMap) {
    // ink census: the group's opaque, untextured, non-studio faces (the channel's exclusions). The
    // channel builds from the PRE-decollide list; here the weld quantum (≥ 1.5e-3·r) spans the
    // global decollide nudge, so cap edges still weld into one hull.
    if (inkCfg && !name.startsWith('shell:')) {
      const inkFs = fs.filter((f) => f && !f.decal && !f.water && !f.studio && !f.wireframe && !f.glow && !f.texture && !f.noInk && f.layer !== 'through' && !(typeof f.alpha === 'number' && f.alpha < 1));
      // DRAW LAYERS (a face `layer`, channels/draw-layers.js): the soup splits by layer as the World's render groups do
      // (drawLayerGroup: `body`, `body:hair`, `body:veil`), each its own hull node; the hair and the veil are marked for
      // the buried-shell cull below. A group with no layered face is one soup, as before.
      const soups = new Map();
      for (const f of inkFs) { const k = f.layer ? drawLayerGroup({ group: name, layer: f.layer }) : name; (soups.get(k) || soups.set(k, []).get(k)).push(f); }
      for (const [sname, sfs] of soups) {
        const im = faceListToMesh(sfs, { decollide: false, withNormals: true });
        // no authored outNormals in the group → the channel's rig-part fallback: winding-derived
        // flat normals oriented away from the soup's centroid (convex closed groups satisfy it)
        const hair = sname !== name && (sfs[0].layer === 'hair' || sfs[0].layer === 'veil');
        if (im.positions.length) inkSoups.push({ name: sname, positions: im.positions, normals: im.normals || inkGeoNormals(im.positions, inkCentroid(im.positions)), ...(hair ? { hair: name } : {}) });
      }
    }
    // BLEND faces (the two-tile vertex blend, channels/blend-layer.js): a group of them is a second tile faded in over the
    // ground, so it exports as the page draws it: per texture key one node, its texel × the baked corner colour, the corner
    // weight (`cornerAlpha`) as COLOR_0's alpha under a BLEND material (a `cut` layer alpha-MASKED at ½). Before this they
    // left as opaque tiles over the ground. A world without blend faces never reaches here.
    if (fs.length && fs.every((f) => f && f.blend)) {
      const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      const hexLin = (h) => [1, 3, 5].map((i) => lin(parseInt(String(h).slice(i, i + 2), 16) / 255));
      const byKey = new Map();
      for (const f of fs) {
        if (!Array.isArray(f.corners) || f.corners.length < 4) continue;
        const key = typeof f.texture === 'string' ? f.texture : '';
        const g = byKey.get(key) || byKey.set(key, { pos: [], uv: [], col: [], cut: false }).get(key);
        if (f.blend === 'cut') g.cut = true;
        const cols = (Array.isArray(f.cornerFills) && f.cornerFills.length >= 4 ? f.cornerFills : [0, 1, 2, 3].map(() => f.fill || '#ffffff')).map(hexLin);
        const al = Array.isArray(f.cornerAlpha) && f.cornerAlpha.length >= 4 ? f.cornerAlpha : [1, 1, 1, 1];
        const uvAt = (k) => (f.uvScale > 0 ? [f.corners[k][0] / f.uvScale, f.corners[k][1] / f.uvScale] : Array.isArray(f.uv) ? f.uv[k] : [0, 0]);
        for (const k of [0, 1, 2, 0, 2, 3]) {
          g.pos.push(f.corners[k][0], f.corners[k][1], f.corners[k][2]);
          const u = uvAt(k); g.uv.push(u[0], u[1]);
          g.col.push(cols[k][0], cols[k][1], cols[k][2], Math.max(0, Math.min(1, al[k])));
        }
      }
      for (const [key, g] of [...byKey].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
        const texIdx = key ? b.imageFromDataUrl(textures[key]) : null;
        const mat = b.unlitMaterial({ alpha: 1, ...(texIdx != null ? { baseColorTexture: texIdx } : {}), name: `${name}:${key || 'blend'}` });
        if (g.cut) { b.json.materials[mat].alphaMode = 'MASK'; b.json.materials[mat].alphaCutoff = 0.5; }
        tally(b.addNode(`${name}:${key || 'blend'}`, Float32Array.from(g.pos), Float32Array.from(g.col), 4, mat, texIdx != null ? Float32Array.from(g.uv) : undefined));
      }
      continue;
    }
    // Faces tagged `pbr: [metallic, roughness]` (a named material from the shelf) split into
    // their own node with a REAL pbrMetallicRoughness material, one node per distinct factor
    // pair; everything else keeps the unlit path. No pbr faces → identical export to today.
    const pbrBuckets = new Map();
    const plain = [];
    // crystal faces (crystal-shine S6): one `<group>:crystal` node per gem variant, a transmissive material; no crystal
    // faces → this map stays empty and the export is byte-identical
    const crystalBuckets = new Map();
    // metal faces (metal-surfaces S6): one `<group>:metal` node per surface, its colour in the material (film
    // included, at normal incidence), metallic 1 and the finish's roughness; no metal faces → byte-identical
    const metalBuckets = new Map();
    for (const f of fs) {
      if (f && f.metal && typeof f.metal.s === 'string' && typeof f.texture !== 'string') { (metalBuckets.get(f.metal.s) || metalBuckets.set(f.metal.s, []).get(f.metal.s)).push(f); continue; }
      if (f && f.crystal && typeof f.crystal.gem === 'string') {
        const k = f.crystal.glow ? `${f.crystal.gem}~${f.crystal.glow}` : f.crystal.gem; (crystalBuckets.get(k) || crystalBuckets.set(k, []).get(k)).push(f); continue;
      }
      // textured faces stay on the texture path (a label wrap outranks its material)
      if (f && Array.isArray(f.pbr) && f.pbr.length >= 2 && typeof f.texture !== 'string') {
        // an emissive face (`emissive: [r,g,b]`, `emissiveStrength`) is its own bucket + material
        const k = `${f.pbr[0]},${f.pbr[1]}` + (Array.isArray(f.emissive) ? `|e${f.emissive.join(',')}|${f.emissiveStrength ?? 1}` : '');
        if (!pbrBuckets.has(k)) pbrBuckets.set(k, []);
        pbrBuckets.get(k).push(f);
      } else plain.push(f);
    }
    const gm = faceListToMesh(plain, { decollide: false, withNormals: true }); // already de-collided globally above
    // group-wide translucency (e.g. cellular jelly + organelles): a face alpha < 1 turns the
    // whole group transparent, matching emitThreeWorld's per-group alpha.
    const af = fs.find((f) => typeof f.alpha === 'number' && f.alpha < 1);
    const groupAlpha = af ? af.alpha : null;
    if (gm.positions.length) {
      const mat = b.surfaceMaterial({ alpha: groupAlpha, name });
      tally(b.addNode(name, gm.positions, gm.colors, 3, mat, undefined, gm.normals));
    }
    let cryIdx = 0;
    for (const [key, bucket] of crystalBuckets) {
      const bm = faceListToMesh(bucket.map(({ crystal, ...f }) => ({ ...f, fill: '#ffffff', cornerFills: undefined, vao: undefined })), { decollide: false, withNormals: true });
      if (!bm.positions.length) continue;
      const k = bucket[0].crystal; const nodeName = crystalBuckets.size > 1 ? `${name}:crystal${cryIdx++}` : `${name}:crystal`;
      const mat = b.crystalMaterial({ name: nodeName, optics: shineOptics(key), thickness: 2 * (k.r || 1), unitsPerCm: 1 / (Number.isFinite(k.cmu) && k.cmu > 0 ? k.cmu : 1) });
      tally(b.addNode(nodeName, bm.positions, bm.colors, 3, mat, undefined, bm.normals));   // COLOR_0 white: glTF multiplies it into the glass
    }
    let metIdx = 0;
    for (const [key, bucket] of metalBuckets) {
      // a metal face a cube's contrast shaped (`metalShade`) keeps its occlusion as COLOR_0, which glTF multiplies into the
      // metal's base colour; any other is white, the material carrying the metal alone
      const bm = faceListToMesh(bucket.map(({ metal, metalShade, ...f }) => (metalShade ? { ...f, vao: undefined } : { ...f, fill: '#ffffff', cornerFills: undefined, vao: undefined })), { decollide: false, withNormals: true });
      if (!bm.positions.length) continue;
      const surface = resolveMetalSurface(JSON.parse(key)); const nodeName = metalBuckets.size > 1 ? `${name}:metal${metIdx++}` : `${name}:metal`;
      const mat = b.pbrMaterial({ metallic: 1, roughness: Math.max(0.05, surface.roughness), baseColor: surface.normal.map((v) => +v.toFixed(4)), alpha: groupAlpha, name: nodeName });
      tally(b.addNode(nodeName, bm.positions, bm.colors, 3, mat, undefined, bm.normals));   // COLOR_0 white: the material carries the metal
    }
    let pbrIdx = 0, emIdx = 0;
    for (const [, bucket] of pbrBuckets) {
      const bm = faceListToMesh(bucket, { decollide: false, withNormals: true });
      if (!bm.positions.length) continue;
      const [metallic, roughness] = bucket[0].pbr;
      const emissive = Array.isArray(bucket[0].emissive) ? bucket[0].emissive : null;
      // emissive nodes are named `<group>:emissive` — the Unreal importer keeps that slot's own
      // (Interchange) material instead of swapping it onto the mojulo master
      const nodeName = emissive
        ? `${name}:emissive${emIdx++ ? emIdx - 1 : ''}`
        : (pbrBuckets.size > 1 ? `${name}:pbr${pbrIdx++}` : `${name}:pbr`);
      const mat = b.pbrMaterial({ metallic, roughness, alpha: groupAlpha, name: nodeName, ...(emissive ? { emissive, emissiveStrength: bucket[0].emissiveStrength ?? 1 } : {}) });
      tally(b.addNode(nodeName, bm.positions, bm.colors, 3, mat, undefined, bm.normals));
    }
    // texture × material: a textured face that ALSO carries `pbr` exports its tile as the
    // albedo of a REAL lit PBR material (marble floor with sheen) instead of the unlit sticker.
    const texPbr = new Map();
    for (const f of fs) if (f && typeof f.texture === 'string' && Array.isArray(f.pbr) && f.pbr.length >= 2) texPbr.set(f.texture, f.pbr);
    for (const [key, grp] of Object.entries(gm.textureGroups || {})) {
      if (!grp.positions.length) continue;
      // (the engine handoff's form material for this tile, scene/handoff.js `materials`: its colour under no light, its
      // relief's normal, occlusion and roughness, its height in the extras; absent, the tile as it was)
      const fm = materials && materials[key];
      const texIdx = b.imageFromDataUrl(fm ? fm.base : textures[key]);
      // Authored PBR wins. Only the bare plate and structural steel tiles have
      // this fallback. Painted, scorched and corroded surfaces keep their coating.
      const pbr = texPbr.get(key) ?? (handoff ? barePlatePbr.get(key) : null);
      let tr;
      if (texIdx != null && fm) {
        const [nIdx, oIdx, hIdx] = [fm.normal, fm.orm, fm.height].map((u) => (u ? b.imageFromDataUrl(u) : null));
        const mat = b.pbrMaterial({ metallic: 0, roughness: fm.rough ?? 0.85, baseColorTexture: texIdx, alpha: groupAlpha, name: `${name}:${key}`,
          ...(nIdx != null ? { normalTexture: nIdx } : {}), ...(oIdx != null ? { ormTexture: oIdx } : {}),
          ...(hIdx != null ? { extras: { mojulo: { height: { index: hIdx }, depth: fm.depth, metres: fm.metres } } } : {}) });
        if (oIdx != null) b.json.materials[mat].pbrMetallicRoughness.metallicFactor = 0;
        // (its faces' own normals, so an engine generates the tangents its normal map and its parallax are read in)
        const P = grp.positions, N = new Float32Array(P.length);
        for (let t = 0; t + 8 < P.length; t += 9) {
          const e1 = [P[t + 3] - P[t], P[t + 4] - P[t + 1], P[t + 5] - P[t + 2]], e2 = [P[t + 6] - P[t], P[t + 7] - P[t + 1], P[t + 8] - P[t + 2]];
          const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(c[0], c[1], c[2]) || 1;
          for (let k = 0; k < 3; k++) { N[t + k * 3] = c[0] / l; N[t + k * 3 + 1] = c[1] / l; N[t + k * 3 + 2] = c[2] / l; }
        }
        tr = b.addNode(`${name}:${key}`, grp.positions, null, 3, mat, grp.uvs, N);
      } else if (texIdx != null) {
        const mat = pbr
          ? b.pbrMaterial({ metallic: pbr[0], roughness: pbr[1], baseColorTexture: texIdx, alpha: groupAlpha, name: `${name}:${key}` })
          : b.surfaceMaterial({ baseColorTexture: texIdx, alpha: groupAlpha, name: `${name}:${key}` });
        // lit groups multiply texel × baked colour (COLOR_0); unlit stickers show the texel as-is.
        // In the LIT handoff the tile IS the albedo — no COLOR_0 under it, so the engine's light
        // is the only light on a textured surface (the fill was only the World's lit neutral).
        // (the engine handoff: a tile the page cuts out by its alpha (a grass blade's card, a cloud's: the payload's
        // `cutouts`) is a cut-out in the engine too, glTF's MASK; without it an engine draws the whole card)
        if (handoff && cutSet.has(key)) { b.json.materials[mat].alphaMode = 'MASK'; b.json.materials[mat].alphaCutoff = 0.5; }
        tr = b.addNode(`${name}:${key}`, grp.positions, (grp.lit && !b.lit) ? grp.colors : null, 3, mat, grp.uvs);
      } else {
        const mat = pbr
          ? b.pbrMaterial({ metallic: pbr[0], roughness: pbr[1], alpha: groupAlpha, name: `${name}:${key}` })
          : b.surfaceMaterial({ alpha: groupAlpha, name: `${name}:${key}` });
        tr = b.addNode(`${name}:${key}`, grp.positions, grp.colors, 3, mat);
      }
      tally(tr);
    }
  }

  // Baked toon ink: one single-sided ink material; per group, the pushed winding-flipped hull as
  // `<group>:ink` and the crease/boundary segments as `<group>:ink-lines` (glTF LINES). The width
  // scale rule is the channel's: a fraction of the largest ink soup's bounding radius.
  if (inkCfg && inkSoups.length) {
    let r = 0;
    for (const s of inkSoups) {
      const p = s.positions; let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) { if (p[i + c] < lo[c]) lo[c] = p[i + c]; if (p[i + c] > hi[c]) hi[c] = p[i + c]; }
      const ctr = [0, 1, 2].map((c) => (lo[c] + hi[c]) / 2);
      let rr = 0;
      for (let i = 0; i < p.length; i += 3) { const d = Math.hypot(p[i] - ctr[0], p[i + 1] - ctr[1], p[i + 2] - ctr[2]); if (d > rr) rr = d; }
      if (rr > r) r = rr;
    }
    const inkWidth = inkCfg.widthAbs != null ? inkCfg.widthAbs : inkCfg.width * (r || 1);
    const q = Math.max((r || 1) * 1.5e-3, 1e-6);
    // the bake cannot stencil (ink-geometry.js header): per group, the hair and the veil soups together leave out the
    // shell of the hair lying inside another hair part (inkBuried)
    const skipOf = new Map();
    for (const base of new Set(inkSoups.filter((s) => s.hair).map((s) => s.hair))) {
      const own = inkSoups.filter((s) => s.hair === base), cat = new Float32Array(own.reduce((n, s) => n + s.positions.length, 0));
      let at = 0; for (const s of own) { cat.set(s.positions, at); at += s.positions.length; }
      const flags = inkBuried(cat); at = 0;
      for (const s of own) { skipOf.set(s, flags.subarray(at / 9, (at + s.positions.length) / 9)); at += s.positions.length; }
    }
    for (const s of inkSoups) {
      const baked = inkBake(s.positions, s.normals, { width: inkWidth, crease: inkCfg.crease, q, ...(inkCfg.lines === false ? { lines: false } : {}), ...(skipOf.has(s) ? { skip: skipOf.get(s) } : {}) });
      if (baked.hullPos.length) tally(b.addNode(`${s.name}:ink`, baked.hullPos, null, 3, inkMat()));
      if (baked.linePos.length) tally(b.addLineNode(`${s.name}:ink-lines`, baked.linePos, inkMat()));
    }
  }

  // Translucent water: per-vertex alpha rides COLOR_0 (VEC4); baseColorFactor stays opaque.
  const liquidBody = waterBodies.find((w) => w.sheet);
  // GeoCube WebGPU fords flow across the trail and need a distinct material.
  const sheets=liquidBody ? waterRaw.filter(f=>!f.liquid) : waterRaw;
  for(const name of ['water','water:ford']){
    const faces=sheets.filter(f=>(f.group==='water:ford')===(name==='water:ford'));
    if(!faces.length)continue;
    const water=collectWaterMesh(faces);
    if(!water?.positions.length)continue;
    const mat=handoff ? b.pbrMaterial({ metallic: 0, roughness: 0.08, alpha: 1, name }) : b.unlitMaterial({ alpha: 1, name });
    tally(b.addNode(name,water.positions,water.colors,4,mat));
  }
  for (const body of waterBodies) {
    const mat = b.waterMaterial({ name: body.name, look: body.look });
    if (body.sheet) {
      const m = collectWaterMesh(body.liquidFaces);
      if (!m) continue;
      const rgb = new Float32Array(m.vertexCount * 3), up = new Float32Array(m.vertexCount * 3);
      for (let i = 0; i < m.vertexCount; i++) { rgb[3 * i] = m.colors[4 * i]; rgb[3 * i + 1] = m.colors[4 * i + 1]; rgb[3 * i + 2] = m.colors[4 * i + 2]; up[3 * i + 2] = 1; }
      tally(b.addNode(body.name, m.positions, rgb, 3, mat, undefined, up));
    } else tally(b.addNode(body.name, body.frame.positions, body.frame.colors, 3, mat, undefined, body.frame.normals));
  }

  // Flat shadow + ink ground decals → one translucent dark mesh (the World's cast/contact pools).
  const decals = collectShadowDecals(faceList);
  const inkFaces = faceList.filter((f) => f && f.decal === 'ink' && Array.isArray(f.corners) && f.corners.length >= 4);
  const decalQuads = [
    ...decals.map((d) => ({ quad: d.quad, alpha: d.alpha, color: d.color })),
    ...inkFaces.map((f) => ({ quad: f.corners.slice(0, 4), alpha: f.inkAlpha ?? 0.85, color: f.inkColor || [0, 0, 0] })),
  ];
  if (decalQuads.length) {
    const pos = [];
    const col = [];
    for (const d of decalQuads) {
      const q = d.quad;
      if (!Array.isArray(q) || q.length < 4) continue;
      const [cr, cg, cb] = (d.color || [0, 0, 0]).map((c) => srgbToLinear((c || 0) / 255));
      const a = typeof d.alpha === 'number' ? d.alpha : 0.5;
      for (const tri of TRIS) {
        for (const k of tri) {
          pos.push(q[k][0], q[k][1], q[k][2]);
          col.push(cr, cg, cb, a);
        }
      }
    }
    if (pos.length) {
      const positions = Float32Array.from(pos);
      const colors = Float32Array.from(col);
      const mat = b.unlitMaterial({ alpha: 1, name: 'shadows' });
      tally(b.addNode('shadows', positions, colors, 4, mat));
    }
  }

  // Instanced repeats (renderer-ladder P4): each entry's template bakes to ONE mesh, and its
  // transforms become thin nodes sharing it — a 500-tree block stores one tree. Mirrors
  // emitThreeWorld's InstancedMesh lowering, so the .glb depicts the same world. With `ao` on,
  // the template self-bakes (its own creases darken in every instance); the World path's
  // per-instance ambient tint is deliberately NOT mirrored (glTF per-node color would need
  // per-node materials).
  repeatList.forEach((r, i) => {
    // a textured plant face exports as its plain lit colour (plainFaces): instanced prototypes carry no texture yet
    const gm = faceListToMesh(plainFaces(shape(aoOpts ? bakeAmbientOcclusion(repExpanded[i], aoOpts) : repExpanded[i])));
    if (!gm.positions.length) return;
    const name = r.group || `repeat-${i}`;
    // (in a lit handoff an instance is lit as the faces round it are: a street's trees and parked cars take the
    // engine's light, its night too; the default export keeps the baked look, unlit, byte for byte)
    const mat = b.surfaceMaterial({ name });
    // (`node`: the mesh's and its nodes' own name where a group's would not be its own, a handoff's listed repeat)
    b.addInstancedNodes(typeof r.node === 'string' && r.node ? r.node : name, gm.positions, gm.colors, 3, mat, r.transforms);
    vertexCount += gm.positions.length / 3;                                // stored once
    triangleCount += (gm.positions.length / 9) * r.transforms.length;      // depicted N times
  });

  // Animated rig figures — only when the caller opted in via `clips`;
  // the static export (clips absent) contributes zero bytes here and stays byte-identical.
  let animationCount = 0;
  const animatedFigures = [];
  const skinnedFigures = [];
  const humanoidFigures = [];
  const faceFigures = [];
  const clipSeconds = {};   // the exported clips' designed durations (a clip carrying `s`), for the model README
  for (const [name, fig] of rigFigs) {
    const clipNames = clipSel === '_all'
      ? Object.keys(fig.clips || {})
      : clipSel.filter((c) => fig.clips && fig.clips[c]);
    // `skinned`: one SkinnedMesh + skins/IBM
    // per figure instead of rigid part nodes — export-only; absent, the rigid
    // path stays byte-identical.
    // toon.bake reaches skinned figures as a second, skin-bound ink primitive (rigid FK figures are
    // left un-inked: their World outline is the live channel's; a bake for them can follow demand)
    // the T-pose export's figures (a `tpose` pack, humanoid) go out as an ENGINE SKELETON: nested, in the VRM space
    const engine = skinned && humanoid && fig.tpose ? (() => { const f = withProfileJoints(fig); return { fig: vrmSpacePack(f), parents: humanoidParents(f.bones) }; })() : null;
    const added = skinned ? b.addSkinnedRigFigure(name, engine ? engine.fig : fig, clipNames, { humanoid, ink: inkCfg ? { ...inkCfg, material: inkMat } : null, ...(engine ? { parents: engine.parents } : {}) }) : b.addRigFigure(name, fig, clipNames);
    if (!added.nodes) continue;
    animatedFigures.push(name);
    if (added.skinned) skinnedFigures.push(name);
    if (added.humanoid) humanoidFigures.push(name);
    if (added.face) faceFigures.push(name);
    for (const c of clipNames) if (fig.clips?.[c]?.s > 0) clipSeconds[`${name}:${c}`] = fig.clips[c].s;
    animationCount += added.animations;
    vertexCount += added.vertices;
    triangleCount += added.triangles;
  }

  // The engine handoff's instances (scene/handoff.js `instances`: the form render's scree stones, its plants): each set its
  // template under a lit dielectric material of its own colour, a node per instance. Absent, as every other export: no
  // bytes.
  let terrainTex = null;
  for (const set of Array.isArray(instances) ? instances : []) {
    if (!set || !set.positions?.length || !set.transforms?.length) continue;
    // (a textured set, a plant's bark: its own colour, its relief's normal, occlusion and roughness as glTF's metal-rough
    // set, and its height for parallax in the extras, for an engine's importer to bind)
    const T = set.textures, tex = (k) => (T && T[k] ? b.imageFromDataUrl(T[k]) : null);
    const [base, normal, orm, height] = ['base', 'normal', 'orm', 'height'].map(tex);
    const mat = b.pbrMaterial({ metallic: 0, roughness: set.roughness ?? 0.85, baseColor: set.color, name: set.name, ...(set.alpha != null ? { alpha: set.alpha } : {}),
      ...(base != null ? { baseColorTexture: base } : {}), ...(normal != null ? { normalTexture: normal } : {}), ...(orm != null ? { ormTexture: orm } : {}),
      ...(height != null ? { extras: { mojulo: { height: { index: height }, depth: set.depth, metres: set.metres } } } : {}) });
    if (set.fabric === 'velvet' || set.fabric === 'woven') {
      const extras = b.json.materials[mat].extras ??= {};
      (extras.mojulo ??= {}).fabric = set.fabric;
    }
    if (set.emissive) b.json.materials[mat].emissiveFactor = set.emissive;
    if (orm != null) b.json.materials[mat].pbrMetallicRoughness.metallicFactor = 0;
    // (a layered ground: its terrain's layer atlases written once, every ground part's material pointing at them)
    if (set.terrain) {
      const t = (terrainTex ??= Object.fromEntries(Object.keys(set.terrain.atlases).map((k) => [k, b.imageFromDataUrl(set.terrain.atlases[k])])));
      b.json.materials[mat].extras = { mojulo: { terrain: { part: set.terrain.part, splat: '_SPLAT', splatUv: ['TEXCOORD_2', 'TEXCOORD_3'],
        layers: Object.fromEntries(Object.entries(t).map(([k, i]) => [k, { index: i }])), ...set.terrain.read } } };
    }
    // (the sea as a plane: its depth map and its fade in the extras, for an engine's water)
    if (set.sea) {
      const { depth, ...read } = set.sea;
      b.json.materials[mat].extras = { mojulo: { sea: { depth: { index: b.imageFromDataUrl(depth) }, ...read } } };
    }
    const r = b.addFormInstances(set.name, set, mat, set.transforms);
    vertexCount += r.vertices * set.transforms.length;
    triangleCount += r.triangles * set.transforms.length;
  }

  if (!b.children.length && !b.sceneRoots.length) return null; // expansion produced nothing exportable

  // ── level-as-layout semantics — default-on ──────────────────────
  // A GLB is a derived snapshot regenerated on demand, so enriching the export needs no opt-in:
  // cameras, entity placement nodes, and `moj:` extras ride every world export. Geometry-only
  // payloads (no cameras/entities/colliders/game) add zero bytes here, and nothing below ever
  // touches an emitted world PAGE.
  const camDefs = levelCameras(payload);
  for (const c of camDefs) b.addCameraNode(c);
  // A shoot plan's cameras (lib/graph/shoot/), animated: one per plan camera and one playing the edit. No plan → none.
  const shotDefs = shootCameraDefs(payload.shoot, payload.viewBox);
  for (const c of shotDefs) b.addAnimatedCameraNode(c);
  animationCount += shotDefs.length;
  // Positioned lights (`payload.lights`: pot lights today) — KHR_lights_punctual nodes.
  const lightDefs = Array.isArray(payload.lights) ? payload.lights.filter((l) => l && Array.isArray(l.position)) : [];
  for (const l of lightDefs) b.addLightNode({ ...l, translation: l.position });
  // A crystal light rig (crystal-rig R5) leaves as a frozen frame at t = 0: its beams and pools as one emissive node
  // per colour (`crystal-light:<colour>`), its brightest glows as point lights; an importer keeps
  // the frame. No rig → zero bytes.
  const cryRig = payload.crystalLight ? crystalRigFor(expanded, payload.crystalLight) : null;
  if (cryRig) {
    const frame = rigFrozenFrame(expanded, cryRig);
    for (const g of frame.groups) {
      if (!g.positions.length) continue;
      const mat = b.pbrMaterial({ name: `crystal-light:${g.name}`, metallic: 0, roughness: 1, alpha: 0.85, emissive: g.color, emissiveStrength: 4 });
      tally(b.addNode(`crystal-light:${g.name}`, new Float32Array(g.positions), new Float32Array(g.positions.length).fill(1), 3, mat));
    }
    frame.lights.forEach((l, i) => b.addLightNode({ name: `crystal-light:glow${i}`, type: 'point', translation: l.p, color: l.color, intensity: +(1.5 + 6 * l.power).toFixed(3) }));
  }
  // Units: a kind authored in other-than-metres declares `metersPerUnit`; the root scales.
  // Scene extras are plain data outside the node tree, so they are pre-scaled below.
  const mpu = Number(payload.metersPerUnit);
  const unitScale = Number.isFinite(mpu) && mpu > 0 && mpu !== 1 ? mpu : null;
  if (unitScale) b.rootScale = [unitScale, unitScale, unitScale];
  // One identifiable node per entity placement. Where the entity's body is a rig this export
  // actually baked (the clips path), the I1 wrapper node IS the placement — it gains the
  // entity's TRS (translation = spawn pos, rotation = heading + the runtime's yawOffset facing
  // convention) and the extras, so the figure imports standing at its spot facing its heading.
  // Every other entity (static path, non-rig body, or a rig already claimed by an earlier
  // entity sharing the figure) becomes an empty TRS node.
  const entityDefs = levelEntityNodes(payload);
  const claimed = new Set();
  for (const e of entityDefs) {
    const wrapIdx = e.figure != null ? b.rigWrappers.get(e.figure) : undefined;
    if (wrapIdx != null && !claimed.has(wrapIdx)) {
      claimed.add(wrapIdx);
      const node = b.json.nodes[wrapIdx];
      const yaw = e.heading + e.yawOffset;
      if (b.sceneRoots.includes(wrapIdx)) {
        // an ENGINE SKELETON stands outside the z-up root, in the VRM space (y up, facing +z, the left on +x): its
        // placement is the entity's said in that space — the root's (x, y, z) → (x, z, −y), the root's unit scale applied
        // here since it does not reach a scene root's translation — and its heading a turn about y, half a turn more
        // than the root's since the VRM front is the figure's back in the root's frame
        const s = unitScale ?? 1, [x, y, z] = e.translation;
        if (e.translation.some((v) => v)) node.translation = [x * s, z * s, -y * s];
        node.rotation = [0, Math.sin((yaw + Math.PI) / 2), 0, Math.cos((yaw + Math.PI) / 2)];
      } else {
        if (e.translation.some((v) => v)) node.translation = e.translation;
        if (yaw) node.rotation = zRotationQuat(yaw);
      }
      node.extras = e.extras;
      // (the engine handoff names a figure's node as its entity, so the level record's names hold)
      if (handoff) node.name = e.name;
    } else {
      const node = { name: e.name, extras: e.extras };
      if (e.translation.some((v) => v)) node.translation = e.translation;
      if (e.heading) node.rotation = zRotationQuat(e.heading);
      // (the engine handoff's primitive body, scene/handoff.js `bodies`: its mesh on the entity's own node, so the body
      // moves with it; absent, the node as it was)
      const body = bodies && bodies[e.id];
      if (body && body.positions?.length) {
        const mat = b.pbrMaterial({ metallic: 0, roughness: 0.8, baseColor: body.color, name: `${e.name}:body` });
        node.mesh = b.json.meshes.push({ name: `${e.name}:body`, primitives: [{ attributes: { POSITION: b.floatAccessor(body.positions, 3, bounds3(body.positions)), NORMAL: b.floatAccessor(body.normals, 3) }, mode: MODE_TRIANGLES, material: mat }] }) - 1;
        vertexCount += body.positions.length / 3; triangleCount += body.positions.length / 9;
      }
      b.children.push(b.json.nodes.push(node) - 1);
    }
  }
  // Scene-level extras: spawn point, collider boxes, game-contract summary.
  const sceneExtras = levelSceneExtras(payload);
  if (sceneExtras && unitScale) {
    const sv = (v) => v.map((x) => x * unitScale);
    if (sceneExtras['moj:spawn']) sceneExtras['moj:spawn'] = sv(sceneExtras['moj:spawn']);
    if (sceneExtras['moj:colliders']) sceneExtras['moj:colliders'] = sceneExtras['moj:colliders'].map((c) => ({ ...c, min: sv(c.min), max: sv(c.max) }));
    const addr = levelAddress({ rooms: sceneExtras['moj:rooms'], anchors: sceneExtras['moj:anchors'] }, sv, (x) => x * unitScale);
    if (addr.rooms) sceneExtras['moj:rooms'] = addr.rooms;
    if (addr.anchors) sceneExtras['moj:anchors'] = addr.anchors;
  }
  if (sceneExtras) b.json.scenes[0].extras = sceneExtras;
  // (the engine handoff's level record, scene/handoff.js: beside the level's own extras; absent, no bytes)
  if (extraScene) b.json.scenes[0].extras = { ...(b.json.scenes[0].extras || {}), ...extraScene };

  const bytes = b.build();
  const out = {
    bytes,
    byteLength: bytes.length,
    lit: !!lit,
    nodeCount: b.children.length + b.sceneRoots.length,
    vertexCount,
    triangleCount,
    ...(shotDefs.length ? { shotCameras: shotDefs.map((d) => d.name) } : {}),
  };
  if (clipSel) {
    out.animationCount = animationCount;
    out.animatedFigures = animatedFigures;
    if (skinnedFigures.length) out.skinnedFigures = skinnedFigures;
    if (humanoidFigures.length) out.humanoidFigures = humanoidFigures;
    if (faceFigures.length) out.faceFigures = faceFigures;
    if (Object.keys(clipSeconds).length) out.clipSeconds = clipSeconds;
  }
  if (camDefs.length) out.cameraCount = camDefs.length;
  if (lightDefs.length) out.lightCount = lightDefs.length;
  if (unitScale) out.metersPerUnit = unitScale;
  if (entityDefs.length) out.entityCount = entityDefs.length;
  if (quantize) { out.quantized = true; out.quantizeStep = b.quantizeStep; }
  return out;
}


// Tile identities from landscape/surface-textures. Keep the original albedo
// and use the metal register's isotropic glTF approximation for the finish.
const barePlatePbr = new Map([
  ['steel-strut', 'brushed'], ['steel-column', 'brushed'],
  ['hull-plate', 'mill'], ['hull-plate-dark', 'mill'],
].map(([key, finish]) => [key, [1, resolveMetalSurface({ metal: 'steel', finish }).roughness]]));
