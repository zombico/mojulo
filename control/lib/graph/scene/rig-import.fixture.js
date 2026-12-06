/**
 * A tiny skinned GLB for the tests that read a rigged model (rig-import.test.js, versus-character.test.js): a box on every
 * joint of a T-posed humanoid, each box weighted wholly to its joint. Test support only, imported by tests.
 */
import { encodePngRgba } from '../landscape/surface-textures.js';

// ── a tiny skinned GLB: a box on every joint of a T-posed humanoid, each box weighted wholly to its joint ──────────────
// (glTF's own frame: y up, the figure facing +z, its left on +x; centimetres under an armature scaled to metres)
export const T = { Hips: [0, 100, 0], Spine: [0, 112, 0], Spine1: [0, 124, 0], Spine2: [0, 136, 0], Neck: [0, 150, 0], Head: [0, 160, 0],
  LeftShoulder: [5, 145, 0], LeftArm: [18, 145, 0], LeftForeArm: [45, 145, 0], LeftHand: [70, 145, 0], LeftHandIndex1: [78, 145, 0],
  RightShoulder: [-5, 145, 0], RightArm: [-18, 145, 0], RightForeArm: [-45, 145, 0], RightHand: [-70, 145, 0],
  LeftUpLeg: [10, 95, 0], LeftLeg: [10, 52, 0], LeftFoot: [10, 9, 0], LeftToeBase: [10, 2, 12],
  RightUpLeg: [-10, 95, 0], RightLeg: [-10, 52, 0], RightFoot: [-10, 9, 0], RightToeBase: [-10, 2, 12] };
const PARENT = { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck', LeftShoulder: 'Spine2', LeftArm: 'LeftShoulder', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm', LeftHandIndex1: 'LeftHand',
  RightShoulder: 'Spine2', RightArm: 'RightShoulder', RightForeArm: 'RightArm', RightHand: 'RightForeArm', LeftUpLeg: 'Hips', LeftLeg: 'LeftUpLeg', LeftFoot: 'LeftLeg', LeftToeBase: 'LeftFoot',
  RightUpLeg: 'Hips', RightLeg: 'RightUpLeg', RightFoot: 'RightLeg', RightToeBase: 'RightFoot' };
export const TOP = 180;   // the head's crown (cm)

// (`flat`: joints hung on the armature itself, as a flat skeleton hangs every joint; `texture`: each box painted from a 2×2
// image, its corners on its four texels, its material a cut-out)
export function skinnedGlb({ names = Object.keys(T), prefix = 'mixamorig:', rename = null, rootRotation = null, skin = true, colour = [0.5, 0.2, 0.1, 1], flat = [], texture = false } = {}) {
  const joints = names.filter((n) => T[n]);
  const pos = [], jnt = [], wgt = [], idx = [], uv = [];
  joints.forEach((n, j) => {
    const c = T[n], h = n === 'Head' ? [5, (TOP - 160) / 2, 5] : [2.5, 2.5, 2.5], o = n === 'Head' ? [0, (TOP - 160) / 2, 0] : [0, 0, 0];
    const base = pos.length / 3;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { pos.push(c[0] + o[0] + sx * h[0], c[1] + o[1] + sy * h[1], c[2] + o[2] + sz * h[2]); jnt.push(j, 0, 0, 0); wgt.push(1, 0, 0, 0); uv.push(sx < 0 ? 0.25 : 0.75, sy < 0 ? 0.25 : 0.75); }
    for (const [a, b, d, e] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(base + a, base + b, base + d, base + a, base + d, base + e);
  });
  // the feet's boxes stand on the floor (a foot's lowest corner at 0)
  const nodes = [{ name: 'Armature', children: [1], scale: [0.01, 0.01, 0.01], ...(rootRotation ? { rotation: rootRotation } : {}) }];
  const at = {};
  joints.forEach((n, j) => { at[n] = 1 + j; });
  const hung = (n) => (flat.includes(n) ? null : PARENT[n]);
  joints.forEach((n) => { const p = hung(n), local = p ? T[n].map((v, k) => v - T[p][k]) : T[n]; nodes.push({ name: rename ? rename(n) : prefix + n, translation: local, children: joints.filter((c) => hung(c) === n).map((c) => at[c]) }); });
  nodes[0].children = [at.Hips, ...joints.filter((n) => flat.includes(n)).map((n) => at[n])];
  nodes.push({ name: 'Body', mesh: 0, ...(skin ? { skin: 0 } : {}) });
  // the inverse bind matrices: each joint's place in the mesh's own space (centimetres) undone, so a vertex is carried
  // into the world by the armature above (its scale, its turn) as an exporter writes it
  const ibm = [];
  for (const n of joints) ibm.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -T[n][0], -T[n][1], -T[n][2], 1);
  // (the image's four texels: red, green, blue, white; its bytes padded to the buffer's four)
  const png = texture ? encodePngRgba(Buffer.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]), 2, 2) : null;
  const bufs = [new Float32Array(pos), new Uint16Array(jnt), new Float32Array(wgt), new Uint32Array(idx), new Float32Array(ibm), ...(texture ? [new Float32Array(uv), Uint8Array.from(Buffer.concat([png, Buffer.alloc((4 - (png.length % 4)) % 4)]))] : [])];
  const views = [], accessors = [];
  let off = 0;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < pos.length; k += 3) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], pos[k + c]); hi[c] = Math.max(hi[c], pos[k + c]); }
  const kinds = [['VEC3', 5126, pos.length / 3, { min: lo, max: hi }], ['VEC4', 5123, jnt.length / 4], ['VEC4', 5126, wgt.length / 4], ['SCALAR', 5125, idx.length], ['MAT4', 5126, ibm.length / 16], ['VEC2', 5126, uv.length / 2]];
  bufs.forEach((b, i) => {
    views.push({ buffer: 0, byteOffset: off, byteLength: i === 6 ? png.length : b.byteLength });
    if (i < 6) accessors.push({ bufferView: i, componentType: kinds[i][1], count: kinds[i][2], type: kinds[i][0], ...(kinds[i][3] || {}) });
    off += b.byteLength;
  });
  const json = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0, nodes.length - 1] }], nodes,
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2, ...(texture ? { TEXCOORD_0: 5 } : {}) }, indices: 3, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: colour, ...(texture ? { baseColorTexture: { index: 0 } } : {}) }, ...(texture ? { alphaMode: 'MASK' } : {}) }],
    ...(texture ? { textures: [{ source: 0 }], images: [{ bufferView: 6, mimeType: 'image/png' }] } : {}),
    ...(skin ? { skins: [{ joints: joints.map((n) => at[n]), inverseBindMatrices: 4 }] } : {}),
    accessors, bufferViews: views, buffers: [{ byteLength: off }],
  };
  const bin = Buffer.concat(bufs.map((b) => Buffer.from(b.buffer)));
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const binP = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + binP.length, 8);
  const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
  return Buffer.concat([head, ch(js.length, 0x4e4f534a), js, ch(binP.length, 0x004e4942), binP]);
}
