import {packWalk} from '../../lib/graph/scene/participant-world.js';
import {placementTable} from '../../lib/graph/scene/participants.js';
import {riverUV,waterVelocity} from './channel.mjs';
// bake-pack.mjs <pack>/mojulo <name> [<out>] [--room-light] [--wide-plank]  ->  <out>/geocube.html and <out>/packs/<name>/{scene.bin, scene.json, field/…, tex/…}
// (<out>: ./webgpu-geocube unless said). A research spike: mojulo's geocubes drawn by WebGPU with nothing between, fed
// by the handoff pack export_model writes for Unreal (`engine: 'unreal'`, and `land: 'field'` for a path or a trail).
// Serve <out> over http and open geocube.html?pack=<name>.
// A handoff pack (any geocube's: a path with its land as a field, a town, a hall) as what the page draws:
//   scene.bin   one vertex buffer (28 bytes a vertex: place f32x3, normal snorm8x4, colour unorm8x4 sRGB, uv f32x2),
//               its indices (u32), and the instances (place, turn, scale: 12 floats each)
//   scene.json  the meshes, their materials, the draws (a mesh at a run of instances), the lamps, the cameras, the
//               level's light, and the field's record where the pack has one (its images copied beside)
// Skinned figures enter the shared vertex stream at clock zero. Pure: the pack's bytes, no clock; the sky's clouds by mojulo's own seeded dice.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { groundCumulus, GROUND_SKY } from '../../lib/graph/skyscape/sky.js';
import { cumulusPuffs } from '../../lib/graph/scene/channels/cumulus-puffs.js';
import { ATMOSPHERE } from '../../lib/graph/scene/channels/atmosphere.js';
import { understory } from './understory.mjs';
import { materialInputs } from './material.mjs';
import { bakeRoom } from './room-light.mjs';
import { windField, windPageChannel, resolveTerrainWind, WIND_TAKERS } from '../../lib/graph/vegetation/wind.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
import { packCast, actorViewer, smoothCorners } from '../../lib/graph/scene/webgpu-cast.js';
import { standSkin } from '../../lib/graph/scene/webgpu-skin.js';
import {bakeCity} from './coast.mjs';

export async function bakePack(PACK, NAME, destination, {roomLight=false, widePlank=false,cast,participants=[],walk}={}) {
const placements=placementTable(participants,cast);
const readPlank = widePlank ? (await import('./plank.mjs')).packedPlank : null;
if (!/^[a-zA-Z0-9_-]+$/.test(NAME)) throw Error('Expected a simple pack name');
const ROOT = path.resolve(destination || 'webgpu-geocube'), OUT = path.join(ROOT, 'packs', NAME);
rmSync(OUT, { recursive: true, force: true }); mkdirSync(path.join(OUT, 'tex'), { recursive: true });
const H = JSON.parse(readFileSync(path.join(PACK, 'handoff.json'), 'utf8'));
const glb = readFileSync(path.join(PACK, 'level.glb'));
const jsonLen = glb.readUInt32LE(12), G = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8')), BIN = glb.subarray(20 + jsonLen + 8);
const HO = G.scenes[0].extras?.['moj:handoff'] || {}, F = H.field || null;
const current=F?.dressing?.motion;
const flowUV=current?.mouths||current?.fall?waterVelocity(current):riverUV(current?.line);

const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function read(i) {
  const acc = G.accessors[i];
  // scene-gltf emits sparse expression and joint-correction targets.
  if (acc.bufferView == null || acc.sparse) {
    const width = SIZE[acc.type], out = new Float64Array(acc.count * width);
    if (acc.bufferView != null) throw Error('Expected zero-based morph target');
    if (acc.sparse) {
      const { count, indices, values } = acc.sparse;
      const offset = a => (G.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0);
      const ids = offset(indices), data = offset(values);
      if (indices.componentType !== 5125 || acc.componentType !== 5126) throw Error('Unexpected handoff morph encoding');
      for (let j = 0; j < count; j++) {
        const id = BIN.readUInt32LE(ids + j * 4);
        for (let k = 0; k < width; k++) out[id * width + k] = BIN.readFloatLE(data + 4 * (j * width + k));
      }
    }
    return out;
  }
  const a = G.accessors[i], v = G.bufferViews[a.bufferView], n = SIZE[a.type], at = (v.byteOffset || 0) + (a.byteOffset || 0);
  const [bytes, get, norm] = a.componentType === 5126 ? [4, (o) => BIN.readFloatLE(o), 1] : a.componentType === 5125 ? [4, (o) => BIN.readUInt32LE(o), 1] : a.componentType === 5123 ? [2, (o) => BIN.readUInt16LE(o), a.normalized ? 65535 : 1] : [1, (o) => BIN.readUInt8(o), a.normalized ? 255 : 1];
  const stride = v.byteStride || bytes * n, out = new Float64Array(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = get(at + k * stride + c * bytes) / norm;
  return out;
}
const srgb = (c) => Math.round(255 * Math.max(0, Math.min(1, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));

// --- which nodes are drawn, and how
const root = G.scenes[0].nodes[0], parent = new Map();
G.nodes.forEach((nd, i) => (nd.children || []).forEach((c) => parent.set(c, i)));
const sets = new Map((H.copies?.sets || []).map((s) => [s.name, s]));
const stoneVariants = new Map();                                    // a stone shape's name -> its mesh, where the field scatters them
if (F?.stones) for (const c of F.stones.classes) for (const s of c.sets) stoneVariants.set(s.name, null);
const templates = (H.instanced || []);
const images = new Map();                                           // glb image index -> file
const image = (ti) => {
  const src = G.textures[ti].source;
  if (!images.has(src)) { const im = G.images[src], v = G.bufferViews[im.bufferView], ext = im.mimeType === 'image/jpeg' ? 'jpg' : 'png'; const f = `tex/${src}.${ext}`; writeFileSync(path.join(OUT, f), BIN.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); images.set(src, f); }
  return images.get(src);
};

const skins = new Map(), stands={...H.stands};
for(const [id,spec] of Object.entries(cast?.mesh??{})){
  if(spec.clip)stands[id]=id+':'+spec.clip;
}
const plantH = new Map();
const leafSum = [0, 0, 0, 0];                                       // the crowns' colours, summed: the pack's own leaf green
const chunks = [], indices = [], meshes = [], materials = [], matAt = new Map(), skipped = [];
let vertexCount = 0;
const rows = [], draws = [], lights = [];
const bounds = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] };
const material = (mi, name) => {
  if (matAt.has(mi)) return matAt.get(mi);
  const m = G.materials[mi], p = m.pbrMetallicRoughness || {};
  const plank = readPlank?.(G, BIN, m);
  const water = /^form:sea|^water/.test(name);
  const out = {
    name: m.name, // (rock: how many times finer than the land's own the rock tile lies on it; 0, not rock. normal, orm: its own maps)
    rock: /^form:land:(cliff|rock)$/.test(m.name || '') ? 1 : /^isekai:(talus|pavement|rubble)$/.test(m.name || '') ? 2 : /^form:stones:/.test(m.name || '') ? 4 : 0,
    normal: m.normalTexture ? image(m.normalTexture.index) : null, orm: m.occlusionTexture ? image(m.occlusionTexture.index) : p.metallicRoughnessTexture ? image(p.metallicRoughnessTexture.index) : null, tex: !plank && p.baseColorTexture ? image(p.baseColorTexture.index) : null,
    cutoff: m.alphaMode === 'MASK' ? (m.alphaCutoff ?? 0.5) : 0, blend: m.alphaMode === 'BLEND' || water, alpha: (p.baseColorFactor || [1, 1, 1, 1])[3],
    unlit: !!m.extensions?.KHR_materials_unlit, leaf: /:crown$|:leaf|:blossom|:frond/.test(name), water, cloud: /cloud/.test(name),
    emissive: m.emissiveFactor || null,
    surface: materialInputs(m, image),
    ...(plank ? { plank } : {}),
  };
  materials.push(out); matAt.set(mi, materials.length - 1); return materials.length - 1;
};

// (a far crown's shares of its leaves, nearer first)
const LOD_SHARES = [1 / 4, 1 / 16], WOOD_FAR = 0.12, LOD_TALL = 4;
G.nodes.forEach((nd, ni) => {
  if (nd.extensions?.KHR_lights_punctual) {
    const L = G.extensions.KHR_lights_punctual.lights[nd.extensions.KHR_lights_punctual.light];
    if (L.type === 'point') lights.push({ at: nd.translation || [0, 0, 0], color: L.color || [1, 1, 1], intensity: L.intensity ?? 1, range: L.range ?? 10 });
    return;
  }
  if (nd.mesh == null) return;
  const name = nd.name.replace(/:0$/, '');
  let transform = nd, skin;
  if (nd.skin != null && parent.get(parent.get(ni)) === root) {
    const wrapper = parent.get(ni);
    if(cast?.omit?.includes(G.skins[nd.skin].name.replace(/:skin$/,'')))return;
    if (!skins.has(nd.skin)) skins.set(nd.skin, standSkin(G, read, parent, wrapper, nd.skin, stands));
    skin = skins.get(nd.skin);
    const prop = nd.extras?.['moj:prop'];
    if (prop && !prop.clips.includes(skin.clip)) return;
    transform = G.nodes[wrapper];
    const placement = cast?.mesh?.[skin.figure];
    if(placement){
      const {at,yaw}=placement;
      transform={...transform,...(at?{translation:at}:{}),...(yaw!=null?{rotation:[0,0,Math.sin(yaw/2),Math.cos(yaw/2)]}:{})};
    }
  } else if (parent.get(ni) !== root || nd.skin != null) { skipped.push(nd.name); return; }
  const copied = sets.get(name), scattered = stoneVariants.has(name);
  if (!copied && !scattered && templates.some((t) => name.startsWith(t)) && F) { skipped.push(nd.name); return; }   // a set's shape nothing places here (the grass tuft: the page grows its own)
  const prims = G.meshes[nd.mesh].primitives;
  prims.forEach((p, pi) => {
    const mat = G.materials[p.material], f = mat.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const P = read(p.attributes.POSITION), N = p.attributes.NORMAL != null ? read(p.attributes.NORMAL) : null, C = p.attributes.COLOR_0 != null ? read(p.attributes.COLOR_0) : null, T = p.attributes.TEXCOORD_0 != null ? read(p.attributes.TEXCOORD_0) : null;
    if(N && skin && cast?.mesh?.[skin.figure]?.smooth)smoothCorners(P,N);
    const bind = skin?.deform(ni, p, P, N);
    // (a cliff's blend of grounds, a share a vertex: the rock's, the scree's, the soil's; the two spare bytes carry the last two)
    const SP = mat.extras?.mojulo?.terrain && p.attributes._SPLAT != null ? read(p.attributes._SPLAT) : null;
    const cs = C ? SIZE[G.accessors[p.attributes.COLOR_0].type] : 0, I = p.indices != null ? read(p.indices) : null, count = I ? I.length : P.length / 3;
    const seen = new Map(), base = vertexCount, first = indices.length, buf = Buffer.alloc(28), mine = [];
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], leafy = /^form:flora:.*:crown/.test(name) && !mat.pbrMetallicRoughness?.baseColorTexture;
    for (let k = 0; k < count; k++) {
      const v = I ? I[k] : k;
      for (let c = 0; c < 3; c++) { buf.writeFloatLE(P[v * 3 + c], c * 4); lo[c] = Math.min(lo[c], P[v * 3 + c]); hi[c] = Math.max(hi[c], P[v * 3 + c]); }
      for (let c = 0; c < 3; c++) buf.writeInt8(N ? Math.round(127 * Math.max(-1, Math.min(1, N[v * 3 + c]))) : (c === 2 ? 127 : 0), 12 + c);
      buf.writeInt8(SP ? Math.round(127 * Math.max(0, Math.min(1, SP[v * 4 + 1]))) : 0, 15);
      for (let c = 0; c < 3; c++) buf.writeUInt8(srgb((C ? C[v * cs + c] : 1) * f[c]), 16 + c);
      if (leafy) { for (let c = 0; c < 3; c++) leafSum[c] += buf.readUInt8(16 + c); leafSum[3]++; }
      // (the last byte: a cliff's soil share taken from one; any other shape's own alpha, a painted shadow's, a shaft of light's, moss thinning out)
      buf.writeUInt8(SP ? 255 - Math.round(255 * Math.max(0, Math.min(1, SP[v * 4 + 2] + SP[v * 4 + 3]))) : C && cs === 4 && mat.alphaMode === 'BLEND' ? Math.round(255 * Math.max(0, Math.min(1, C[v * cs + 3]))) : 255, 19);
      buf.writeFloatLE(T ? T[v * 2] : 0, 20); buf.writeFloatLE(T ? T[v * 2 + 1] : 0, 24);
      if(flowUV && name==="water" && !mat.pbrMetallicRoughness?.baseColorTexture){
        const uv=flowUV(P[v*3],P[v*3+1]);
        if(uv){buf.writeFloatLE(uv[0],20);buf.writeFloatLE(uv[1],24);}
      }
      const key = bind ? v : buf.toString('latin1');
      let at = seen.get(key);
      if (at == null) { at = seen.size; seen.set(key, at); mine.push(Buffer.from(buf)); }
      indices.push(at);
    }
    if(bind){
      // Welding by posed position loses coincident vertices on different joints.
      const data=new Float32Array(seen.size*16);
      for(const [v,i] of seen){
        const k=16*i;
        data.set(bind.positions.subarray(v*3,v*3+3),k);
        data[k+3]=base+i;
        data.set(bind.normals?.subarray(v*3,v*3+3)??[0,0,1],k+4);
        data.set(bind.joints.subarray(v*4,v*4+4),k+8);
        data.set(bind.weights.subarray(v*4,v*4+4),k+12);
      }
      skin.blocks.push(data);
    }
    chunks.push(Buffer.concat(mine)); vertexCount += seen.size;
    const mi = material(p.material, name), M = materials[mi];
    const t = transform.translation || [0, 0, 0], q = transform.rotation || [0, 0, 0, 1], s = transform.scale || [1, 1, 1];
    const far = Math.max(hi[0] - lo[0], hi[1] - lo[1]) * Math.max(s[0], s[1]) > 300 || M.cloud;
    // (a plant's height, its wood's and its crown's together: what the wind bends it over)
    const plant = /^form:flora:\d+:[^:]+/.exec(name)?.[0]; if (plant) plantH.set(plant, Math.max(plantH.get(plant) || 0, hi[2]));
    const mesh = { name: prims.length > 1 ? `${name}#${pi}` : name, firstIndex: first, indexCount: count, baseVertex: base, vertices: seen.size, material: mi, far, r: Math.hypot(...hi.map((h, c) => Math.max(Math.abs(h), Math.abs(lo[c])))) };
    // (a crown seen from far: fewer of its leaves, each bigger, so it covers what it did: a share of its pieces kept by a
    // seeded draw, each grown about its own middle by the root of what was dropped. The page picks one by a tree's size
    // on the screen. A piece is the triangles that share corners: a leaf, or a triangle where none are shared)
    if (/^form:flora:.*:crown/.test(name) && count >= 3 * 64 && hi[2] >= LOD_TALL) {   // (a tree's: a shrub is small on the screen while still near)
      const nv = seen.size, par = Int32Array.from({ length: nv }, (_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
      const tri = indices.slice(first, first + count);
      for (let k = 0; k < count; k += 3) { const r = find(tri[k]); par[find(tri[k + 1])] = r; par[find(tri[k + 2])] = r; }
      const pieces = new Map(); for (let k = 0; k < count; k += 3) { const r = find(tri[k]); let L = pieces.get(r); if (!L) pieces.set(r, (L = [])); L.push(k); }
      const order = [...pieces.values()].map((L, i) => { let h = Math.imul(i + 1, 0x9e3779b1) ^ 0x85ebca6b; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return [(h >>> 0) / 4294967296, L]; }).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
      mesh.lods = [];
      for (const share of LOD_SHARES) {
        const keep = order.slice(0, Math.max(1, Math.round(order.length * share))), grow = Math.sqrt(order.length / keep.length), b0 = vertexCount, f0 = indices.length, out = [];
        for (const L of keep) {
          const ids = [...new Set(L.flatMap((k) => [tri[k], tri[k + 1], tri[k + 2]]))], c = [0, 0, 0];
          for (const v of ids) for (let x = 0; x < 3; x++) c[x] += mine[v].readFloatLE(x * 4) / ids.length;
          const at = new Map();
          for (const v of ids) { const r = Buffer.from(mine[v]); for (let x = 0; x < 3; x++) r.writeFloatLE(c[x] + (r.readFloatLE(x * 4) - c[x]) * grow, x * 4); at.set(v, out.length); out.push(r); }
          for (const k of L) indices.push(at.get(tri[k]), at.get(tri[k + 1]), at.get(tri[k + 2]));
        }
        chunks.push(Buffer.concat(out)); vertexCount += out.length;
        mesh.lods.push({ firstIndex: f0, indexCount: indices.length - f0, baseVertex: b0 });
      }
    }
    // (a tree's wood seen from far: its twigs left out, the pieces shorter than a share of its height; nearer, all of it)
    if (/^form:flora:.*:wood/.test(name) && count >= 3 * 64 && hi[2] >= LOD_TALL) {
      const nv = seen.size, par = Int32Array.from({ length: nv }, (_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
      const tri = indices.slice(first, first + count);
      for (let k = 0; k < count; k += 3) { const r = find(tri[k]); par[find(tri[k + 1])] = r; par[find(tri[k + 2])] = r; }
      const box = new Map();
      for (let v = 0; v < nv; v++) { const r = find(v); let B = box.get(r); if (!B) box.set(r, (B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (let x = 0; x < 3; x++) { const q = mine[v].readFloatLE(x * 4); B[x] = Math.min(B[x], q); B[x + 3] = Math.max(B[x + 3], q); } }
      const long = (B) => Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) >= WOOD_FAR * (hi[2] - lo[2]), f0 = indices.length;
      for (let k = 0; k < count; k += 3) if (long(box.get(find(tri[k])))) indices.push(tri[k], tri[k + 1], tri[k + 2]);
      const whole = { firstIndex: first, indexCount: count, baseVertex: base };
      mesh.lods = indices.length - f0 >= 3 && indices.length - f0 < count ? [whole, { firstIndex: f0, indexCount: indices.length - f0, baseVertex: base }] : null;
      if (!mesh.lods) { indices.length = f0; delete mesh.lods; }
    }
    if(walk && ([walk.floorGroup,walk.gate?.group].includes(name)||walk.flight?.groups?.includes(name)||(walk.apron&&name.startsWith('divider-')))){
      if(Math.abs(q[3])<.99999||s.some(x=>x<=0))throw Error('Expected axis-aligned participant geometry');
      mesh.extent=[lo.map((x,i)=>x*s[i]+t[i]),hi.map((x,i)=>x*s[i]+t[i])];
    }
    meshes.push(mesh);
    if (scattered) { if (pi === 0) stoneVariants.set(name, meshes.length - 1); return; }
    if (copied) { draws.push({ mesh: meshes.length - 1, set: name }); return; }
    const copies=walk?.proxyGroup===name && !skin ? placements.proxy(rows.length) :
      placements.place(skin?.figure,rows.length,t,q);
    draws.push({mesh:meshes.length-1,first:rows.length,count:copies.length});
    for(const {t,q} of copies){
      rows.push([t[0], t[1], t[2], 0, q[0], q[1], q[2], q[3], s[0], s[1], s[2], 0]);
      const still = Math.abs(q[3]) > 0.9999, R = mesh.r * Math.max(...s);
      if (!far && !M.water) for (let c = 0; c < 3; c++) { bounds.min[c] = Math.min(bounds.min[c], still ? lo[c] * s[c] + t[c] : t[c] - R); bounds.max[c] = Math.max(bounds.max[c], still ? hi[c] * s[c] + t[c] : t[c] + R); }
    }
  });
});
// --- the copies list: a set's rows once, every primitive of its mesh drawn at them
if (H.copies?.sets?.length) {
  const raw = readFileSync(path.join(PACK, H.copies.file)), stride = H.copies.stride, at = new Map();
  for (const S of H.copies.sets) {
    at.set(S.name, { first: rows.length, count: S.n });
    for (let k = 0; k < S.n; k++) { const r = []; for (let c = 0; c < stride; c++) r.push(raw.readFloatLE(((S.at + k) * stride + c) * 4)); rows.push([r[0], r[1], r[2], 0, r[3], r[4], r[5], r[6], r[7], r[8], r[9], 0]);
      for (let c = 0; c < 3; c++) { bounds.min[c] = Math.min(bounds.min[c], r[c] - 1); bounds.max[c] = Math.max(bounds.max[c], r[c] + (c === 2 ? 16 : 3)); } }
  }
  for (const d of draws) if (d.set) { Object.assign(d, at.get(d.set) || { first: 0, count: 0 }); delete d.set; }
}
if (F) { bounds.min = [Math.min(bounds.min[0], F.x0), Math.min(bounds.min[1], F.y0), Math.min(bounds.min[2], F.z0)]; bounds.max = [Math.max(bounds.max[0], F.x0 + (F.nx - 1) * F.dx), Math.max(bounds.max[1], F.y0 + (F.ny - 1) * F.dx), Math.max(bounds.max[2], F.z1)]; }

// --- the understory: the plants between the grass and the trees (understory.mjs), each shape once; the page stands
// them in arrangements on the field. Their greens are solved from the pack's own leaves and grass
let under = null;
if (F?.grass) {
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), grass = hex(F.grass.colour), foliage = leafSum[3] ? leafSum.slice(0, 3).map((v) => v / leafSum[3]) : grass.map((v, i) => v * [0.55, 0.8, 0.55][i]);
  const U = understory({ foliage, grass }), first = meshes.length;
  for (const S of U.shapes) {
    const out = [], b0 = vertexCount, f0 = indices.length, buf = Buffer.alloc(28); let r = 0;
    for (const t of S.tris) for (let c = 0; c < 3; c++) {
      const p = t.p[c]; r = Math.max(r, Math.hypot(...p));
      for (let x = 0; x < 3; x++) { buf.writeFloatLE(p[x], x * 4); buf.writeInt8(Math.round(127 * t.n[x]), 12 + x); buf.writeUInt8(Math.round(Math.max(0, Math.min(255, t.c[c][x]))), 16 + x); }
      buf.writeInt8(0, 15); buf.writeUInt8(255, 19); buf.writeFloatLE(0, 20); buf.writeFloatLE(0, 24);
      indices.push(out.length); out.push(Buffer.from(buf));
    }
    chunks.push(Buffer.concat(out)); vertexCount += out.length;
    materials.push({ name: S.name, rock: 0, normal: null, orm: null, tex: null, cutoff: 0, blend: false, alpha: 1, unlit: false, leaf: true, water: false, cloud: false, emissive: null, sway: +S.height.toFixed(3), under: true });
    meshes.push({ name: S.name, firstIndex: f0, indexCount: indices.length - f0, baseVertex: b0, vertices: out.length, material: materials.length - 1, far: false, r });
  }
  // (the grounds it grows on, and the one whose share turns an arrangement to the wood's set)
  under = { first, shapes: U.shapes.length, sets: U.sets, on: ['soil', 'undergrowth'], shade: 'undergrowth', cell: 3, density: 0.5, ma: 70 };
}

const V = Buffer.concat(chunks), I32 = Buffer.from(new Uint32Array(indices).buffer), INST = Buffer.from(new Float32Array(rows.flat()).buffer);
const files = [];
const field = F && {
  ...(F.dressing ? { dressing: F.dressing } : {}),
  nx: F.nx, ny: F.ny, dx: F.dx, x0: F.x0, y0: F.y0, z0: F.z0, z1: F.z1, water: F.water ?? null, height: F.height, colour: F.colour,
  grass: F.grass ? { cover: F.grass.cover, colour: F.grass.colour, per_m2: F.grass.per_m2 ?? 5 } : null,
  grounds: F.grounds.map((g) => ({ id: g.id, metres: g.metres, mean: g.mean, tint: g.tint, colour: g.colour, weights: g.weights, ...Object.fromEntries(['base', 'normal', 'orm'].map((k) => [k, g.layer?.[k] && existsSync(path.join(PACK, g.layer[k])) ? g.layer[k] : null])) })),
  stones: F.stones ? { maps: F.stones.maps, classes: F.stones.classes.map((c) => ({ id: c.id, by: c.by, n: c.n, per_m2: c.per_m2, r: c.r, lift: c.lift, variants: c.sets.map((s) => stoneVariants.get(s.name)).filter((i) => i != null) })) } : null,
};
if (field) { files.push(field.height, field.colour, ...(field.grass ? [field.grass.cover] : []), ...field.grounds.flatMap((g) => [g.weights, g.base, g.normal, g.orm]), ...Object.values(field.stones?.maps || {})); }
for (const f of files.filter(Boolean)) { mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); copyFileSync(path.join(PACK, f), path.join(OUT, f)); }
// --- the sky's cumulus, mojulo's own (skyscape/sky.js groundCumulus, laid by cumulus-puffs.js), over a pack that has a
// field: a file a weather, eight numbers a puff (its place and radius; its dice, its share of the sun, its cloud's base and top)
const sunDir = HO.environment?.sun?.direction, clouds = {};
if (field && sunDir) for (const kind of Object.keys(GROUND_SKY.kinds)) {
  const cu = groundCumulus({ kind, cover: 0.5, seed: 1 }); if (!cu?.n) continue;
  const { P, I } = cumulusPuffs(cu.data, cu.n, cu.wind, { x: sunDir[0], y: sunDir[1], z: sunDir[2] }), n = P.length / 4, a = new Float32Array(n * 8);
  for (let k = 0; k < n; k++) { a.set(P.slice(k * 4, k * 4 + 4), k * 8); a.set(I.slice(k * 4, k * 4 + 4), k * 8 + 4); }
  writeFileSync(path.join(OUT, `clouds-${kind}.bin`), Buffer.from(a.buffer)); clouds[kind] = { file: `clouds-${kind}.bin`, puffs: n, clouds: cu.n, wind: cu.wind, half: cu.half };
}
// --- the wind, mojulo's own (vegetation/wind.js: its seeded gust field, how a tree and a tuft take it, the table of a
// stem's bend under a load), blowing the way the clouds drift; wind.bin: the field's noise, then the table
for (const m of materials) { const plant = /^form:flora:\d+:[^:]+/.exec(m.name || '')?.[0]; if (plant && plantH.get(plant) > 0) m.sway = +plantH.get(plant).toFixed(3); }
let wind = null;
if (field) {
  const cw = Object.values(clouds)[0]?.wind, spec = resolveTerrainWind(cw ? { dir: Math.atan2(cw[1], cw[0]) * 180 / Math.PI, debris: false } : { debris: false });
  const ch = windPageChannel(spec, { plantKinds: ['tree'] }), wf = windField(ch), bend = Buffer.from(ch.bend.data.__b64, 'base64');
  writeFileSync(path.join(OUT, 'wind.bin'), Buffer.concat([Buffer.from(wf.noise.buffer), bend]));
  wind = { file: 'wind.bin', N: wf.N, speed: ch.speed, dir: ch.dir, gust: ch.gust, scale: ch.scale, evolve: ch.evolve, veer: ch.veer, seed: ch.seed, z0: ch.z0, lags: ch.lags,
    bend: { NR: ch.bend.NR, NS: ch.bend.NS, NB: ch.bend.NB, R_MAX: ch.bend.R_MAX, B_MAX: ch.bend.B_MAX }, tree: ch.plants[0], tuft: { ...WIND_TAKERS.tuft, phi: spec.flaccidity.grass } };
}
// (the air's kinds and their measures, mojulo's own: channels/atmosphere.js)
const where = field || !lights.length ? 'outside' : 'inside';
const air = Object.fromEntries(Object.entries(ATMOSPHERE.kinds).map(([k, v]) => [k, { ...v[where], glow: v.glow, contrast: ATMOSPHERE.contrast }]));
const roster=placements.report();
const out = {
  ...(participants.length?{participants:roster.participants}:{}),
  performance:packCast(OUT,cast,skins),
  ...(skins.size ? { figures: [...skins.values()].map(({ figure, clip }) => ({ figure, clip })) } : {}),
  clouds, air, wind, understory: under,
  title: H.title, vertexBytes: V.length, indexBytes: I32.length, instanceBytes: INST.length, instances: rows.length,
  meshes, materials, draws: draws.filter((d) => d.count), lights, bounds, field, sea: H.sea?.read || null,
  environment: {...HO.environment,...cast?.lighting},
  ...(HO.particleStyle ? { particleStyle: HO.particleStyle } : {}),
  cameras: (HO.markers || []).filter((m) => m.kind === 'camera').map((m) => ({ name: m.name.replace('camera:', ''), at: m.at, look: m.look, yfov: m.yfov })),
  spawn: (HO.markers || []).find((m) => m.kind === 'spawn')?.at || null,
};
if(walk)packWalk(out,walk);
bakeCity(out,V,indices,OUT);
if (roomLight && !out.coast) {
  const volume = await bakeRoom(out, V, indices, rows, OUT);
  if (volume) out.roomLight = volume;
}
writeFileSync(path.join(OUT, 'scene.bin'), Buffer.concat([V, I32, INST]));
writeFileSync(path.join(OUT, 'scene.json'), JSON.stringify(out));
// (the page beside the packs, and the list of them it offers)
writeFileSync(path.join(ROOT, 'geocube.html'),actorViewer(readFileSync(path.join(HERE,'geocube.html'),'utf8')));
const INDEX = path.join(ROOT, 'packs', 'index.json'), names = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : [];
if (!names.includes(NAME)) names.push(NAME);
writeFileSync(INDEX, JSON.stringify(names));
return { ...(participants.length?{participants:roster.report}:{}), name: NAME, vertices: V.length / 28, triangles: indices.length / 3, meshes: meshes.length, materials: materials.length, textures: images.size, draws: out.draws.length, instances: rows.length, lights: out.lights.length, field: field ? `${field.nx}x${field.ny}` : null, grass: !!field?.grass, stones: field?.stones?.classes.length || 0, roomLight: !!out.roomLight, shorelineSegments: out.coast?.segments, water: field?.water ?? out.coast?.z, sceneMB: +((V.length + I32.length + INST.length) / 1048576).toFixed(2), skipped: skipped.length, ...(out.figures ? { figures: out.figures } : {}), cams: out.cameras.map((c) => c.name).join(',') };
}
