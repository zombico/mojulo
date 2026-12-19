/**
 * Skinned rig export (skin-over-mesh.plan.md phase 4): the packed FK rig as
 * ONE SkinnedMesh + glTF `skins` — JOINTS_0/WEIGHTS_0, inverse-bind matrices,
 * clips retargeted onto joint nodes. Export-only: absent `skinned`, the rigid
 * path is byte-identical (pinned here against the phase-0 discipline).
 */
import { describe, expect, it } from 'vitest';

import { facesToGlb } from './scene-gltf.js';
import { figureRigSamples } from '../polygonizer/figure-render.js';
import { bakeRigFigure } from '../figures/rig-bake.js';

function parseGlb(buf) {
  const jsonLen = buf.readUInt32LE(12);
  return JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
}

// One real protoform figure rig, baked once for the whole file.
const { restFaces, restNodes, nodeFrames } = figureRigSamples({}, 4);
const fig = bakeRigFigure({
  nodesAt: () => restNodes,
  facesAt: () => restFaces.map((f) => ({ corners: f.corners, fill: f.fill })),
  clips: { forward: { nodeFrames } },
  targetH: null,
});
const payload = { faces: [], figures: { hero: fig } };

const rigid = facesToGlb(payload, { clips: '_all' });
const skinned = facesToGlb(payload, { clips: '_all', skinned: true });

describe('packed rig — the phase-4 bone segments', () => {
  it('bakeRigFigure now packs rest tails beside heads', () => {
    for (const b of fig.bones) {
      expect(b.head).toHaveLength(3);
      expect(b.tail).toHaveLength(3);
      expect(b.tail).not.toEqual(b.head);
    }
  });
});

describe('facesToGlb skinned — structure', () => {
  const json = parseGlb(skinned.bytes);
  const skin = json.skins[0];
  const meshNode = json.nodes.find((n) => n.skin != null);
  const prim = json.meshes[meshNode.mesh].primitives[0];

  it('emits one skin: joints = bones, IBM accessor MAT4 × joints', () => {
    expect(json.skins).toHaveLength(1);
    expect(skin.joints).toHaveLength(fig.bones.length);
    const ibm = json.accessors[skin.inverseBindMatrices];
    expect(ibm.type).toBe('MAT4');
    expect(ibm.count).toBe(fig.bones.length);
  });

  it('the mesh carries JOINTS_0 (u16 VEC4) + WEIGHTS_0 (float VEC4) aligned with POSITION', () => {
    const joints = json.accessors[prim.attributes.JOINTS_0];
    const weights = json.accessors[prim.attributes.WEIGHTS_0];
    const positions = json.accessors[prim.attributes.POSITION];
    expect(joints.type).toBe('VEC4');
    expect(joints.componentType).toBe(5123);
    expect(weights.type).toBe('VEC4');
    expect(joints.count).toBe(positions.count);
    expect(weights.count).toBe(positions.count);
  });

  it('joint nodes sit at rest heads; IBM is T(−restHead) → rest pose round-trips as identity', () => {
    skin.joints.forEach((ni, bi) => {
      expect(json.nodes[ni].translation).toEqual([fig.bones[bi].head[0], fig.bones[bi].head[1], fig.bones[bi].head[2]]);
      expect(json.nodes[ni].rotation).toBeUndefined();   // rest rotation identity ⇒ J·IBM = I at rest
    });
  });

  it('clips retarget onto the joint nodes — same animation count as the rigid export', () => {
    const rigidJson = parseGlb(rigid.bytes);
    expect(json.animations).toHaveLength(rigidJson.animations.length);
    const jointSet = new Set(skin.joints);
    for (const ch of json.animations[0].channels) {
      expect(jointSet.has(ch.target.node)).toBe(true);
    }
  });

  it('reports the skinned figures and keeps vertex totals', () => {
    expect(skinned.skinnedFigures).toEqual(['hero']);
    expect(skinned.vertexCount).toBe(rigid.vertexCount);
    expect(skinned.triangleCount).toBe(rigid.triangleCount);
  });
});

describe('facesToGlb skinned — weights', () => {
  it('soft weights: some vertices blend TWO joints near a shared endpoint; all rows sum to 1', () => {
    const json = parseGlb(skinned.bytes);
    const jsonLen = json ? skinned.bytes.readUInt32LE(12) : 0;
    const binStart = 20 + jsonLen + 8;
    const meshNode = json.nodes.find((n) => n.skin != null);
    const prim = json.meshes[meshNode.mesh].primitives[0];
    const wAcc = json.accessors[prim.attributes.WEIGHTS_0];
    const wView = json.bufferViews[wAcc.bufferView];
    const weights = new Float32Array(
      skinned.bytes.buffer,
      skinned.bytes.byteOffset + binStart + (wView.byteOffset || 0),
      wAcc.count * 4,
    );
    let blended = 0;
    for (let i = 0; i < wAcc.count; i++) {
      const w = [weights[i * 4], weights[i * 4 + 1], weights[i * 4 + 2], weights[i * 4 + 3]];
      const sum = w[0] + w[1] + w[2] + w[3];
      expect(Math.abs(sum - 1)).toBeLessThan(1e-4);
      if (w[1] > 0.05) blended += 1;
    }
    expect(blended).toBeGreaterThan(wAcc.count * 0.05);   // real soft creases, not hard binding
  });

  it('a rig WITHOUT tails (armor / old bakes) binds hard [1,0,0,0]', () => {
    const bare = { ...fig, bones: fig.bones.map(({ id, head }) => ({ id, head })) };
    const out = facesToGlb({ faces: [], figures: { suit: bare } }, { clips: '_all', skinned: true });
    const json = parseGlb(out.bytes);
    const jsonLen = out.bytes.readUInt32LE(12);
    const binStart = 20 + jsonLen + 8;
    const meshNode = json.nodes.find((n) => n.skin != null);
    const prim = json.meshes[meshNode.mesh].primitives[0];
    const wAcc = json.accessors[prim.attributes.WEIGHTS_0];
    const wView = json.bufferViews[wAcc.bufferView];
    const weights = new Float32Array(out.bytes.buffer, out.bytes.byteOffset + binStart + (wView.byteOffset || 0), wAcc.count * 4);
    for (let i = 0; i < Math.min(wAcc.count, 500); i++) {
      expect(weights[i * 4]).toBe(1);
      expect(weights[i * 4 + 1]).toBe(0);
    }
  });
});

describe('facesToGlb skinned — the byte-identical guard', () => {
  it('absent `skinned`, the rigid export carries no skins and no JOINTS_0 anywhere', () => {
    const json = parseGlb(rigid.bytes);
    expect(json.skins).toBeUndefined();
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      expect(p.attributes.JOINTS_0).toBeUndefined();
    }
  });
});

describe('facesToGlb skinned — toon.bake ink rides the skin (shader-look phase 3)', () => {
  it('absent bake ⇒ byte-identical; baked ⇒ a second skin-bound ink primitive, no lines on the skinned leg', () => {
    const inkOnly = facesToGlb({ ...payload, toon: { ink: true } }, { clips: '_all', skinned: true });
    expect(inkOnly.bytes.equals(skinned.bytes)).toBe(true);
    const baked = facesToGlb({ ...payload, toon: { ink: true, bake: true } }, { clips: '_all', skinned: true });
    expect(baked.bytes.equals(skinned.bytes)).toBe(false);
    const json = parseGlb(baked.bytes);
    const meshNode = json.nodes.find((n) => n.skin != null);
    const prims = json.meshes[meshNode.mesh].primitives;
    expect(prims).toHaveLength(2);
    const [body, inkPrim] = prims;
    // the ink primitive is skinned like the body: JOINTS_0/WEIGHTS_0 aligned with its POSITION
    expect(json.accessors[inkPrim.attributes.JOINTS_0].count).toBe(json.accessors[inkPrim.attributes.POSITION].count);
    expect(json.accessors[inkPrim.attributes.WEIGHTS_0].count).toBe(json.accessors[inkPrim.attributes.POSITION].count);
    expect(inkPrim.attributes.COLOR_0).toBeUndefined();   // the ink colour is the material's
    const mat = json.materials[inkPrim.material];
    expect(mat.doubleSided).toBe(false);
    expect(mat.extensions.KHR_materials_unlit).toBeDefined();
    expect(mat).not.toBe(json.materials[body.material]);
    // the hull is pushed outward of the body: its bounds contain the body's
    const bp = json.accessors[body.attributes.POSITION], ip = json.accessors[inkPrim.attributes.POSITION];
    for (let c = 0; c < 3; c++) { expect(ip.min[c]).toBeLessThanOrEqual(bp.min[c]); expect(ip.max[c]).toBeGreaterThanOrEqual(bp.max[c]); }
    // no LINES primitives anywhere on the skinned leg
    for (const mesh of json.meshes) for (const p of mesh.primitives) expect(p.mode ?? 4).not.toBe(1);
    // deterministic
    expect(facesToGlb({ ...payload, toon: { ink: true, bake: true } }, { clips: '_all', skinned: true }).bytes.equals(baked.bytes)).toBe(true);
  });
});

describe('facesToGlb skinned — a painted figure whose atlas has edges (the hero\'s hair cards)', () => {
  it('alpha tests the figure\'s material, lit or not; a paint without edges stays opaque', async () => {
    const { encodePngRgba } = await import('../landscape/surface-textures.js');
    const url = `data:image/png;base64,${encodePngRgba(Buffer.from([255, 255, 255, 255]), 1, 1).toString('base64')}`;
    const fig0 = (alphaMask) => ({ ...fig, paintTex: { url, w: 1, h: 1, white: [0.5, 0.5], ...(alphaMask ? { alphaMask: true } : {}) } });
    const figMat = (f, lit) => parseGlb(facesToGlb({ faces: [], figures: { hero: f } }, { clips: '_all', skinned: true, lit }).bytes).materials.find((m) => m.name === 'fig:hero');
    for (const lit of [false, true]) {
      const m = figMat(fig0(true), lit);
      expect([m.alphaMode, m.alphaCutoff, m.doubleSided]).toEqual(['MASK', 0.4, true]);
      expect(figMat(fig0(false), lit).alphaMode).toBeUndefined();
    }
  });
});

it('preserves indexed float crowd triangles and normalizes byte skin weights', async () => {
  const { parseGlb: decode, readAccessor } = await import('./scene-gltf-read.js');
  const b64 = a => Buffer.from(a.buffer).toString('base64');
  const part = {
    pos: b64(Float32Array.of(0,0,0, 1,0,0, 1,1,0, 0,1,0)),
    col: b64(new Uint8Array(12).fill(128)), n: 4, faces: 2,
    idx: b64(Uint16Array.of(0,1,2, 2,3,0)),
    jnt: b64(Uint8Array.from([0,1,0,0, 0,1,0,0, 0,1,0,0, 0,1,0,0])),
    wgt: b64(Uint8Array.from([127,127,0,0, 128,128,0,0, 255,0,0,0, 0,255,0,0])), wq: 8,
  };
  const walker = { rig:true, crowd:true, bones:fig.bones, parts:fig.bones.map((_,i)=>i===0?part:null), clips:{} };
  const { json, bin } = decode(facesToGlb({figures:{walker}}, {clips:'_all',skinned:true}).bytes);
  const prim = json.meshes[json.nodes.find(n=>n.skin===0).mesh].primitives[0];
  expect(readAccessor(json,bin,prim.indices)).toEqual([0,1,2,2,3,0]);
  expect(readAccessor(json,bin,prim.attributes.WEIGHTS_0)).toEqual([.5,.5,0,0, .5,.5,0,0, 1,0,0,0, 0,1,0,0]);
});
