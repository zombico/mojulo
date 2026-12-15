import { offsetScript, pageCorrectivePart } from './rig-correctives.js';
import { safeJson } from '../emit-util.js';
import { MORPH_DECODE } from '../../figures/morph-sparse.js';

// The RIG PREVIEW channel (rig-preview plan): a rigged solid's packed figure (station-loft-rig.js
// packLayeredRig, or any rig-bake output) playing one of its clips IN PLACE on the World page, so the
// eyes gate for rig work is the page the operator already looks at. Deliberately not the controllable
// stack (no entity, no AI, no camera rig) and not a walker (no path): one figure, standing where its
// solid stands, cycling a clip; a `<select>` in the corner switches clips or returns to the rest solid.
//
// It reuses the rig-bake data format (bones + rigid parts + pose-curve clips) and the page-level b64
// decoders, and carries its OWN compact bone poser — the frame-pair quaternion nlerp the walkers channel
// inlines, verbatim — so it never depends on the controllable or walkers blocks being emitted.
//
// While a clip plays, the static meshes of the figure's embodied group (`hide`, the same group the
// skinned export drops) are hidden so the animated figure does not stand inside a frozen ghost of
// itself; choosing "rest" shows the solid again and hides the rig.
//
// `?clip=<name>` selects the starting clip; else the first declared clip. `window.__mojRigPreview` is
// the probe seam (figure, clip, phase). Emitted only when a packed figure carries `preview`; a page
// without one is byte-identical.
//
// STAND (`solid: 'stand'` on a preview — the layered hero standing in its gesture): the static solid IS
// the stand, skinned exactly, so the page opens on it (not on the first clip's moved parts) and
// its entry reads 'stand (the solid)'. No preview carrying it ⇒ both interpolations are the old text.
//
// INK (`toonInk`, passed by the emitter only when a preview carries `ink` and the world draws the toon
// ink): the moving parts wear the outline themselves — each bone mesh gets the toon setup channel's
// `__inkBuild` pair as CHILDREN, so the hull poses with its bone — and the static pair registered under
// the hidden group (`__mojInk.reg[hide]`) hides with the static solid, instead of standing frozen around
// the animated figure. A part's hull takes its first `inkFaces` faces (the drawn features packed after
// them take none), pushed along the WINDING normals (a layered mesh winds outward — the static outline's
// normals are the same face normals). No `toonInk` ⇒ every interpolation below is '' ⇒ byte-identical.
//
// DRAW LAYERS (`layers`, passed by the emitter only on a page drawing them — channels/draw-layers.js): the static
// solid is split by layer (`body:hair`, `body:through`, `body:veil`), so the preview hides every `<hide>:*` group and
// outline with the solid; each part's fill takes the fill rule (`__layerFill`), and a part carrying `ranges` (the rig
// pack's [plain | hair | veil | marks | through] order, station-loft-rig characterRigParts) draws each span as a child
// mesh of its bone with that layer's rule and order — the moving brows show through the moving fringe — and outlines
// its plain, hair and veil spans as separate hulls, each with its layer's test (a moving lock's line never draws over
// hair). No `layers` ⇒ every interpolation below is its old text ⇒ byte-identical.
//
// OVERLAYS (a bank figure carrying `overlays: [{ bone, pos, col, faces, alpha, clips }]`, the bug rig's blurred wingbeat):
// see-through meshes riding a bone, shown only while one of their `clips` plays; a clip carrying `hide: [bone index]`
// hides those bones' meshes while it plays (the beating wings the fan stands for). Engine exports read neither. No
// figure carrying either ⇒ every interpolation below is '' ⇒ byte-identical.
//
// TIMING (a bank clip carrying `s`, its designed duration — the anime hero's, station-loft-rig packLayeredRig
// `seconds`): that clip plays one cycle over `s` seconds, the length the GLB gives it; a clip without
// one keeps the preview's period (3 s). No clip carrying `s` ⇒ the phase line is its old text ⇒ byte-identical.
//
// THE BLEND (a bank part carrying its corners' skin, `jnt` and `wgt`: every layered pack's): each triangle rides the
// bone its corners vote for, and a corner the skin shares between bones (a joint's, a skirt's between the legs) is
// placed by its weights, as the skinned GLB places it (`rpBlend`, below, inlined verbatim), then taken into its bone
// mesh's frame. So two triangles meeting at a shared corner meet in every frame: a skirt's centre seam (its corners
// half on each thigh, its triangles voting for one leg or the other in turn) no longer opens in a sawtooth, and a knee
// no longer cracks. The ink a part wears follows its moved corners. No part carrying both ⇒ every interpolation below
// is its old text ⇒ byte-identical.
/** One bone mesh's shared corners placed by their weights: `sk` { rest, idx, J, W } (the part's rest positions, the
 * indices of the corners not wholly on bone `bi`, their four joints and weights), `M` each bone's world frame as a
 * row-major 3×4 [R | t] (12 numbers a bone); writes each such corner into `pos` in bone `bi`'s frame. */
export function rpBlend(sk, M, bi, pos) {
  const o = bi * 12, r = sk.rest, J = sk.J, W = sk.W, I = sk.idx;
  for (let n = 0; n < I.length; n++) {
    const i = I[n], v = i * 3, x = r[v], y = r[v + 1], z = r[v + 2];
    let X = 0, Y = 0, Z = 0;
    for (let k = 0; k < 4; k++) {
      const w = W[i * 4 + k]; if (!(w > 0)) continue;
      const m = J[i * 4 + k] * 12;
      X += w * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]);
      Y += w * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]);
      Z += w * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]);
    }
    X -= M[o + 3]; Y -= M[o + 7]; Z -= M[o + 11];
    pos[v] = M[o] * X + M[o + 4] * Y + M[o + 8] * Z;
    pos[v + 1] = M[o + 1] * X + M[o + 5] * Y + M[o + 9] * Z;
    pos[v + 2] = M[o + 2] * X + M[o + 6] * Y + M[o + 10] * Z;
  }
}
/** The corners of bone part `bi` the blend moves: any with a weight on another bone (`J`, `W` four a corner). */
export function rpBlendIndex(J, W, bi) {
  const idx = [];
  for (let i = 0; i < W.length / 4; i++) for (let k = 0; k < 4; k++) if (W[i * 4 + k] > 0 && J[i * 4 + k] !== bi) { idx.push(i); break; }
  return Uint32Array.from(idx);
}
// TRAVEL (`travel` on a preview: an actor in a film's scene, film/native.js): the figure is carried along its blocking
// while it plays its take ONCE. `{ from, fps, scale, keys }`: `from` the page's clock (seconds) when the take starts,
// `keys` its place every 1/`fps` s of the take as [x, y, z, turn] rows (the page's units, radians about +z, unwrapped
// by who wrote them), `scale` the figure's size in the page's units. The clip is read at the take's own time over the
// preview's `period`, held at its ends, and a one-shot clip (`once`: 0 … 1 inclusive) is read as the game's runtime
// reads one, never wrapped to its first key. One figure may be previewed more than once (a figure's `preview` a
// list): a cast sharing a hero is one figure on the page, each actor a take on it. No preview carrying `travel` ⇒
// every interpolation below is its old text ⇒ byte-identical.
export function rigPreviewChannelScript(previews, bank, { toonInk = null, layers = false } = {}) {
  const offsets = Object.values(bank || {}).some((f) => f?.correctives?.targets?.length && f.parts?.some((p) => p?.corrective && p.jnt && p.wgt));
  if (offsets) bank = Object.fromEntries(Object.entries(bank).map(([id, f]) => [id, f?.correctives ? { ...f, parts: f.parts.map(pageCorrectivePart) } : f]));
  const blend = Object.values(bank || {}).some((f) => f && Array.isArray(f.parts) && f.parts.some((p) => p && p.jnt && p.wgt));
  // rim (shader-look phase 4): a bank figure carrying `rim: [r,g,b,strength,power]` gets
  // ms-contrast's additive fresnel edge on every part material. The patch is DUPLICATED from the
  // controllable channel's __rimPatch by design — this channel never depends on the controllable
  // block being emitted. No rim anywhere ⇒ both interpolations are '' ⇒ byte-identical page.
  const hasRim = Object.values(bank || {}).some((f) => f && Array.isArray(f.rim));
  // metal (a hero wearing its cube's materials): a bone part carrying `metal` takes the metal channel's patch, as a
  // static group does. No metal part ⇒ '' ⇒ byte-identical
  const metalHook = Object.values(bank || {}).some((f) => f && Array.isArray(f.parts) && f.parts.some((p) => p && p.metal))
    ? `\n    if (part.metal && typeof __metPatch === 'function') __metPatch(mesh, part);` : '';
  const rimBlock = hasRim ? `
const __rpRim = (m, rim) => {
  const prev = m.material.onBeforeCompile;
  m.material.onBeforeCompile = (sh) => {
    if (prev) prev(sh);
    sh.uniforms.uRim = { value: new THREE.Vector4(rim[0], rim[1], rim[2], rim[3]) };
    sh.uniforms.uRimP = { value: rim[4] };
    sh.vertexShader = 'varying vec3 vRimWp;\\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\\nvRimWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec4 uRim;\\nuniform float uRimP;\\nvarying vec3 vRimWp;\\n' + sh.fragmentShader.replace(
      '#include <dithering_fragment>',
      'vec3 rN = normalize(cross(dFdx(vRimWp), dFdy(vRimWp)));\\n' +
      'vec3 rV = normalize(cameraPosition - vRimWp);\\n' +
      'if (dot(rN, rV) < 0.0) rN = -rN;\\n' +
      'float rF = pow(1.0 - max(dot(rN, rV), 0.0), uRimP);\\n' +
      'gl_FragColor.rgb += uRim.rgb * (uRim.a * rF);\\n' +
      '#include <dithering_fragment>');
  };
  m.material.needsUpdate = true;
};` : '';
  const rimHook = hasRim ? `
    if (Array.isArray(fig.rim)) __rpRim(mesh, fig.rim);` : '';
  const inkBlock = toonInk && layers ? `
const __RPINK = ${safeJson(toonInk)};
for (const pv of RPREV) if (pv.ink && RBANK[pv.figure]) RBANK[pv.figure].__rpInk = true;
function __rpInk(mesh, part, fig) {   // one part's outline, children of its bone mesh (they pose with it): a hull per draw layer
  const all = mesh.geometry.getAttribute('position').array;
  const n = Number.isInteger(part.inkFaces) ? part.inkFaces : all.length / 9, R = part.ranges || {};
  const r = fig.figH > 0 ? fig.figH / 2 : 1, q = Math.max(r * 1.5e-3, 1e-6);
  const width = __RPINK.widthAbs != null ? __RPINK.widthAbs : __RPINK.width * r;
  const spans = [[0, Math.min(n, R.hair ? R.hair[0] : n, R.veil ? R.veil[0] : n), null]];
  if (R.hair) spans.push([R.hair[0], R.hair[1], 'hair']);
  if (R.veil) spans.push([R.veil[0], R.veil[1], 'veil']);
  let inked = false;
  for (const [a, b, layer] of spans) {
    const pos = all.subarray(a * 9, b * 9);
    if (pos.length < 9) continue;
    const e = __inkBuild(pos, __inkGeoNormals(pos), width, __RPINK.crease, q, __RPINK.color);
    if (layer && __layerHull(e.hullMat, layer)) e.hull.renderOrder = 3;
    mesh.add(e.hull);${toonInk.lines === false ? '' : ' mesh.add(e.lines);'} inked = true;
  }
  if (inked) { mesh.material.polygonOffset = true; mesh.material.polygonOffsetFactor = 1; mesh.material.polygonOffsetUnits = 1; mesh.material.needsUpdate = true; }
}` : toonInk ? `
const __RPINK = ${safeJson(toonInk)};
for (const pv of RPREV) if (pv.ink && RBANK[pv.figure]) RBANK[pv.figure].__rpInk = true;
function __rpInk(mesh, part, fig) {   // one part's outline, a child of its bone mesh (poses with it)
  const all = mesh.geometry.getAttribute('position').array;
  const pos = Number.isInteger(part.inkFaces) ? all.subarray(0, part.inkFaces * 9) : all;
  if (pos.length < 9) return;
  const r = fig.figH > 0 ? fig.figH / 2 : 1, q = Math.max(r * 1.5e-3, 1e-6);
  const width = __RPINK.widthAbs != null ? __RPINK.widthAbs : __RPINK.width * r;
  const e = __inkBuild(pos, __inkGeoNormals(pos), width, __RPINK.crease, q, __RPINK.color);
  mesh.add(e.hull);${toonInk.lines === false ? '' : ' mesh.add(e.lines);'}
  mesh.material.polygonOffset = true; mesh.material.polygonOffsetFactor = 1; mesh.material.polygonOffsetUnits = 1; mesh.material.needsUpdate = true;
}` : '';
  // THE PAINTED FACE (face-paint-rig.js): a figure carrying `paintTex` draws its parts' `uv` on that texture (texel ×
  // colour; an unpainted corner samples its white tile). No painted figure ⇒ none of this is emitted.
  const painted = Object.values(bank || {}).some((f) => f?.paintTex);
  const layerBlock = layers ? `
function __rpLayer(mesh, part, fig) {   // the draw layers on one part: its fill's rule; each span of its ranges a child mesh of the bone
  if (typeof __layerFill !== 'function') return;
  __layerFill(mesh.material, null);
  const R = part.ranges; if (!R) return;
  const F = part.faces, n = Number.isInteger(part.inkFaces) ? part.inkFaces : F;
  const span = (a, b, layer) => {
    if (!(b > a)) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', mesh.geometry.getAttribute('position')); g.setAttribute('color', mesh.geometry.getAttribute('color'));${painted ? `
    if (mesh.geometry.getAttribute('uv')) g.setAttribute('uv', mesh.geometry.getAttribute('uv'));` : ''}
    g.setDrawRange(a * 3, (b - a) * 3); g.boundingSphere = mesh.geometry.boundingSphere;
    const c = new THREE.Mesh(g, mesh.material.clone()); c.frustumCulled = false;
    const order = __layerFill(c.material, layer); if (order) c.renderOrder = order;${hasRim ? `
    if (Array.isArray(fig.rim)) __rpRim(c, fig.rim);` : ''}
    mesh.add(c);
  };
  // the bone mesh keeps the plain faces; the marks (between the outlined faces and the through faces) and each range are its children
  mesh.geometry.setDrawRange(0, Math.min(n, R.hair ? R.hair[0] : n, R.veil ? R.veil[0] : n) * 3);
  span(n, R.through ? R.through[0] : F, null);
  if (R.hair) span(R.hair[0], R.hair[1], 'hair');
  if (R.veil) span(R.veil[0], R.veil[1], 'veil');
  if (R.through) span(R.through[0], R.through[1], 'through');
}` : '';
  const timed = Object.values(bank || {}).some((f) => Object.values(f?.clips || {}).some((c) => c?.s > 0));
  // THE FACE (relational-face-rig.js on the realistic hero): a figure carrying `face` whose parts carry `morph` builds
  // morph targets on those bone meshes (the neutral face, each target's offsets, as the GLB writes them) and drives
  // them per frame from the clip's facial track at its time, the ambient blink over the clips that hold the face. No
  // faced figure ⇒ none of this is emitted, byte-identical.
  const faced = Object.values(bank || {}).some((f) => f?.face && Array.isArray(f.face.targets) && Array.isArray(f.parts) && f.parts.some((p) => p && p.morph));
  const overlaid = Object.values(bank || {}).some((f) => (Array.isArray(f?.overlays) && f.overlays.length) || Object.values(f?.clips || {}).some((c) => Array.isArray(c?.hide)));
  const overlayBuild = overlaid ? `
  const overlays = (fig.overlays || []).map((o) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(decodeF32(o.pos), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(decodeU8(o.col), 3, true));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: o.alpha, depthWrite: false }));
    mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false;
    group.add(mesh);
    return { mesh, bone: o.bone, clips: o.clips || [] };
  });` : '';
  const overlayRet = overlaid ? ', overlays' : '';
  const overlayStep = overlaid ? `
    const hideBones = Array.isArray(clip.hide) ? clip.hide : null;
    for (let bi = 0; bi < fig.bones.length; bi++) { const mesh = r.rig.boneMeshes[bi]; if (mesh) mesh.visible = !(hideBones && hideBones.includes(bi)); }
    for (const o of r.rig.overlays) { const on = o.clips.includes(r.state.clip); o.mesh.visible = on; if (!on) continue;
      __rpBone(fig, clip, phase, o.bone, __rpq, __rpHead); const rh = fig.bones[o.bone].head;
      __rph.set(rh[0], rh[1], rh[2]).applyQuaternion(__rpq); __rpv.set(__rpHead[0] - __rph.x, __rpHead[1] - __rph.y, __rpHead[2] - __rph.z);
      o.mesh.matrix.compose(__rpv, __rpq, __rpONE); }` : '';
  const blendBlock = blend ? `
const __rpM = new THREE.Matrix4();
${offsets ? offsetScript(faced) : ''}${rpBlend.toString()}
${rpBlendIndex.toString()}
function __rpSkin(mesh, part, bi${offsets ? ', fig' : ''}) {   // a bone mesh's shared corners (after its hooks: the face's neutral, its ink built)
  const at = mesh.geometry.getAttribute('position'), J = decodeU8(part.jnt), W = decodeF32(part.wgt), ${offsets ? `shared = rpBlendIndex(J, W, bi);
  const data = part.corrective && fig.correctives && bindOffsets(part.corrective, at.array, fig.correctives.targets.length);
  const idx = data ? Uint32Array.from(new Set([...shared, ...data.indices])) : shared;` : 'idx = rpBlendIndex(J, W, bi);'}
  if (!idx.length) return null;
  const rest = Float32Array.from(at.array), key = (a, v) => a[v] + ',' + a[v + 1] + ',' + a[v + 2], of = new Map(), kids = [];
  for (const i of idx) { const k = key(rest, i * 3); if (!of.has(k)) of.set(k, i); }
  // the ink's copies of those corners (a hull, its lines: their own positions, copied from the part's)
  mesh.traverse((c) => { if (c === mesh || !c.geometry) return; const ca = c.geometry.getAttribute('position'); if (!ca || ca === at) return;
    const pairs = []; for (let h = 0; h < ca.count; h++) { const s = of.get(key(ca.array, h * 3)); if (s !== undefined) pairs.push(h, s); }
    if (pairs.length) kids.push({ a: ca, pairs: Uint32Array.from(pairs) }); });
  return { rest, idx, J, W, at, kids${offsets ? ', data' : ''} };
}` : '';
  const blendStep = blend ? `${offsets ? `
    const changed = fig.correctives && sampleOffsets(r.weights || (r.weights = []), fig.correctives.targets, clip, phase);` : ''}
    for (let bi = 0; bi < fig.bones.length; bi++) {
      const mesh = r.rig.boneMeshes[bi], sk = mesh && mesh.userData.sk; if (!sk) continue;${offsets ? `
      if (changed && sk.data) applyOffsets(sk.data, r.weights, sk.rest);` : ''}
      const s = sk.at.array; rpBlend(sk, r.rig.M, bi, s); sk.at.needsUpdate = true;
      for (const c of sk.kids) { const a = c.a.array; for (let n = 0; n < c.pairs.length; n += 2) { const h = c.pairs[n] * 3, v = c.pairs[n + 1] * 3; a[h] = s[v]; a[h + 1] = s[v + 1]; a[h + 2] = s[v + 2]; } c.a.needsUpdate = true; }
    }` : '';
  const travels = previews.some((pv) => pv && pv.travel && Array.isArray(pv.travel.keys));
  const travelBlock = travels ? `
function __rpTravel(r, at) {   // an actor's place on its blocking, \`at\` seconds into its take
  const T = r.pv.travel, K = T.keys, n = K.length / 4, f = Math.min(n - 1, Math.max(0, at * T.fps)), i = Math.max(0, Math.min(n - 2, Math.floor(f))), u = n > 1 ? f - i : 0, o = i * 4, q = n > 1 ? o + 4 : o;
  r.rig.group.position.set(K[o] + (K[q] - K[o]) * u, K[o + 1] + (K[q + 1] - K[o + 1]) * u, K[o + 2] + (K[q + 2] - K[o + 2]) * u);
  r.rig.group.rotation.set(0, 0, K[o + 3] + (K[q + 3] - K[o + 3]) * u);
  r.rig.group.scale.setScalar(T.scale > 0 ? T.scale : 1);
}` : '';
  const travelStep = travels ? `
    if (r.pv.travel) __rpTravel(r, sec - (r.pv.travel.from || 0));` : '';
  const stand = previews.some((pv) => pv && pv.solid === 'stand');
  const standStart = stand ? " || pv.solid === 'stand'" : '';
  const restLabel = stand ? "(pv.solid === 'stand' ? 'stand (the solid)' : 'rest (the solid)')" : "'rest (the solid)'";
  const inkHook = toonInk ? `
    if (fig.__rpInk && typeof __inkBuild === 'function') __rpInk(mesh, part, fig);` : '';
  const layerHook = layers ? `
    __rpLayer(mesh, part, fig);` : '';
  const inkHide = toonInk && layers ? `
  if (pv.ink && pv.hide && window.__mojInk) for (const k in window.__mojInk.reg) if (k === pv.hide || k.startsWith(pv.hide + ':')) { const e = window.__mojInk.reg[k]; hidden.push(e.hull, e.lines); }` : toonInk ? `
  if (pv.ink && pv.hide && window.__mojInk && window.__mojInk.reg[pv.hide]) { const e = window.__mojInk.reg[pv.hide]; hidden.push(e.hull, e.lines); }` : '';
  const hideTest = layers ? "(o.userData.g === pv.hide || String(o.userData.g).startsWith(pv.hide + ':'))" : 'o.userData.g === pv.hide';
  return `
// ---- rig preview channel (a rigged solid playing its clips in place) ----
let stepRigPreview = () => {};
{
const RPREV = ${safeJson(previews)};
const RBANK = ${safeJson(bank)};${rimBlock}${inkBlock}${layerBlock}
const __rpONE = new THREE.Vector3(1, 1, 1);
const __rpq = new THREE.Quaternion(), __rph = new THREE.Vector3(), __rpv = new THREE.Vector3();
const __rpHead = [0, 0, 0];${blendBlock}${travelBlock}
${painted ? `function __rpTex(fig) {   // the painted face's atlas, once per figure
  if (!fig.__tex) { fig.__tex = new THREE.TextureLoader().load(fig.paintTex.url); fig.__tex.colorSpace = THREE.SRGBColorSpace; }
  return fig.__tex;
}
` : ''}${faced ? `function __rpU32(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Uint32Array(u.buffer); }
${MORPH_DECODE}
function __mq(m) { const b = atob(m.q), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const q = new Int16Array(u.buffer), f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] * m.s; return f; }   // the page's 16-bit rows
function __rpMorph(fig, part, geo) {   // the face's targets on one bone mesh: its corners at the neutral face, each target's offsets
  if (!fig.face || !part.morph) return;
  const T = fig.face.targets.length, W = (1 + T) * 3, I = __rpU32(part.morph.i), D = part.morph.z ? __mz(part.morph) : part.morph.q ? __mq(part.morph) : decodeF32(part.morph.d);
  const pos = geo.getAttribute('position').array, tg = Array.from({ length: T }, () => new Float32Array(pos.length));
  for (let k = 0; k < I.length; k++) {
    const v = I[k] * 3, o = k * W;
    for (let c = 0; c < 3; c++) { pos[v + c] -= D[o + c]; for (let t = 0; t < T; t++) tg[t][v + c] = D[o + 3 + t * 3 + c]; }
  }
  geo.morphAttributes.position = tg.map((a) => new THREE.BufferAttribute(a, 3));
  geo.morphTargetsRelative = true;
}
function __rpTrack(tr, at) {   // a facial track's weights at a time: each drawn frame held to the next
  if (!tr || !tr.t || !tr.t.length) return null;
  let i = 0; while (i + 1 < tr.t.length && tr.t[i + 1] <= at) i++;
  return tr.w[i];
}
function __rpFace(r, clipName, phase, sec) {   // the face's weights on its bone meshes this frame
  const F = r.fig.face, tr = F.tracks && F.tracks[clipName];
  const over = F.ambient && (!tr || (F.ambientOver || []).includes(clipName));
  const w = over ? __rpTrack(F.ambient, sec % F.ambient.seconds) : __rpTrack(tr, phase * tr.t[tr.t.length - 1]);
  const ws = w || F.weights; if (!ws) return;
  for (const mesh of r.rig.boneMeshes) if (mesh && mesh.morphTargetInfluences) for (let t = 0; t < ws.length; t++) mesh.morphTargetInfluences[t] = ws[t];
}
` : ''}function __rpBuild(fig) {
  const group = new THREE.Group();
  const boneMeshes = fig.bones.map((bn, bi) => {
    const part = fig.parts[bi];
    if (!part) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(decodeF32(part.pos), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(decodeU8(part.col), 3, true));${painted ? `
    const map = fig.paintTex && part.uv ? __rpTex(fig) : null;
    if (map) geo.setAttribute('uv', new THREE.BufferAttribute(decodeF32(part.uv), 2));` : ''}${faced ? `

    __rpMorph(fig, part, geo);` : ''}
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide${painted ? ', ...(map ? { map } : {})' : ''} }));${faced ? `
    if (geo.morphAttributes.position) mesh.updateMorphTargets();` : ''}${metalHook}${rimHook}${inkHook}${layerHook}${blend ? `
    if (part.jnt && part.wgt) mesh.userData.sk = __rpSkin(mesh, part, bi${offsets ? ', fig' : ''});` : ''}
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  });${overlayBuild}
  scene.add(group);
  return { group, boneMeshes${overlayRet}${blend ? ', M: new Float64Array(fig.bones.length * 12)' : ''} };
}
// one bone's [q, head'] from a clip at phase p — the frame-pair quaternion nlerp over the clip's sparse
// keys (wrapping), byte-for-byte the walkers / controllable runtime's math.
function __rpBone(fig, clip, p, bi, outQ, outP) {
  const nb = fig.bones.length, K = clip.k, B = clip.b;
${travels || offsets ? `  // (a one-shot clip, a take's: read 0 … 1 inclusive and held at its last key, never wrapped to its first)
  const one = clip.once === true, kf = one ? Math.min(1, Math.max(0, p)) * (K - 1) : (((p % 1) + 1) % 1) * K;
  const i0 = one ? Math.min(K - 1, Math.floor(kf)) : Math.floor(kf) % K, i1 = one ? Math.min(K - 1, i0 + 1) : (i0 + 1) % K, t = kf - Math.floor(kf);` : `  const kf = (((p % 1) + 1) % 1) * K;
  const i0 = Math.floor(kf) % K, i1 = (i0 + 1) % K, t = kf - Math.floor(kf);`}
  const o0 = (i0 * nb + bi) * 7, o1 = (i1 * nb + bi) * 7;
  const sgn = (B[o0] * B[o1] + B[o0 + 1] * B[o1 + 1] + B[o0 + 2] * B[o1 + 2] + B[o0 + 3] * B[o1 + 3]) < 0 ? -1 : 1;
  outQ.set(B[o0] + (sgn * B[o1] - B[o0]) * t, B[o0 + 1] + (sgn * B[o1 + 1] - B[o0 + 1]) * t,
           B[o0 + 2] + (sgn * B[o1 + 2] - B[o0 + 2]) * t, B[o0 + 3] + (sgn * B[o1 + 3] - B[o0 + 3]) * t).normalize();
  outP[0] = B[o0 + 4] + (B[o1 + 4] - B[o0 + 4]) * t;
  outP[1] = B[o0 + 5] + (B[o1 + 5] - B[o0 + 5]) * t;
  outP[2] = B[o0 + 6] + (B[o1 + 6] - B[o0 + 6]) * t;
}
const __rpParam = new URLSearchParams(location.search).get('clip');
const __rpRigs = RPREV.map((pv, pi) => {
  const fig = RBANK[pv.figure];
  const rig = __rpBuild(fig);
  const names = (pv.clips || Object.keys(fig.clips)).filter((c) => fig.clips[c]);
  const state = { clip: names.includes(__rpParam) ? __rpParam : (__rpParam === 'rest'${standStart} ? null : names[0] || null) };
  const hidden = [];
  if (pv.hide) scene.traverse((o) => { if (o.userData && ${hideTest} && o.isMesh) hidden.push(o); });${inkHide}
  const sel = document.createElement('select');
  sel.className = 'rig-preview';   // a capture-contract WORLD_HIDE_SELECTORS entry: live-only, baked out
  sel.style.cssText = 'position:fixed;left:12px;bottom:' + (12 + pi * 34) + 'px;z-index:30;font:12px/1.4 system-ui,sans-serif;background:rgba(14,16,20,.85);color:#e8ecf1;border:1px solid rgba(255,255,255,.18);border-radius:6px;padding:4px 8px';
  for (const n of ['rest', ...names]) { const o = document.createElement('option'); o.value = n; o.textContent = n === 'rest' ? ${restLabel} : 'clip: ' + n; sel.appendChild(o); }
  sel.value = state.clip || 'rest';
  sel.addEventListener('change', () => { state.clip = sel.value === 'rest' ? null : sel.value; });
  document.body.appendChild(sel);
  return { pv, fig, rig, hidden, state, period: pv.period > 0 ? pv.period : 3 };
});
window.__mojRigPreview = __rpRigs.map((r) => ({ figure: r.pv.figure, clip: r.state.clip, phase: 0 }));
stepRigPreview = (t) => {
  const sec = t / 1000;
  for (let ri = 0; ri < __rpRigs.length; ri++) {
    const r = __rpRigs[ri], fig = r.fig, playing = !!r.state.clip;
    r.rig.group.visible = playing;
    for (const o of r.hidden) o.visible = !playing;
    const probe = window.__mojRigPreview[ri]; probe.clip = r.state.clip;
    if (!playing) continue;
    const clip = fig.clips[r.state.clip];
    const phase = ${travels ? 'r.pv.travel ? Math.min(1, Math.max(0, (sec - (r.pv.travel.from || 0)) / r.period)) : ' : ''}(sec / ${timed ? '(clip.s > 0 ? clip.s : r.period)' : 'r.period'}) % 1;${travelStep}
    for (let bi = 0; bi < fig.bones.length; bi++) {
      const mesh = r.rig.boneMeshes[bi];
      if (!mesh${blend ? ' && !r.rig.M' : ''}) continue;
      __rpBone(fig, clip, phase, bi, __rpq, __rpHead);
      // M·v = head' + q·(v − restHead)  →  compose(position = head' − q·restHead, q, 1)
      const rh = fig.bones[bi].head;
      __rph.set(rh[0], rh[1], rh[2]).applyQuaternion(__rpq);
      __rpv.set(__rpHead[0] - __rph.x, __rpHead[1] - __rph.y, __rpHead[2] - __rph.z);
${blend ? `      const mx = mesh ? mesh.matrix : __rpM; mx.compose(__rpv, __rpq, __rpONE);
      { const e = mx.elements; r.rig.M.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], bi * 12); }` : '      mesh.matrix.compose(__rpv, __rpq, __rpONE);'}
    }${blendStep}${overlayStep}${faced ? `
    if (fig.face) __rpFace(r, r.state.clip, phase, sec);` : ''}
    probe.phase = phase;
  }
};
}`;
}
