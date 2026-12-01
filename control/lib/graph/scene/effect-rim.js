/**
 * EFFECT RIM — the characters lit at their edges by the effects round them: a beam's head going by, a charge at the
 * hand, a blast beside them. A way an effect is expressed on the bodies it plays among, not on the world (that is the
 * effect light's, effect-light.js). Each character wears a FIELD: a smooth shell a little off its body (its faces' corners
 * welded where they meet, their normals averaged, so the shell is smooth over the whole model whatever its faces are,
 * and pushed out along them by the look's gap), its back faces only (an inverted hull: one field round the whole model,
 * not round each of its pieces), drawn purely by its fresnel: bright at the silhouette, nothing face on,
 * in the colour of the effect lights that reach it (the effect light's lights of the frame, falling off as they do,
 * k / (d² + r²)). The gap shows the field.
 *
 *   rim: { k, p, band, gap }   (a composed style floor's, juice-style.js: the look's rim at the game type's strength)
 *     k     how strong (× the light's own)
 *     p     how narrow (the fresnel's power: high is a thin line)
 *     band  0 a soft rim (it fades in toward the silhouette); above 0 a CEL band: flat, hard-edged, where the fresnel passes
 *     gap   metres the field stands off the body
 *
 *   rimScript(rim)    the page's block: __stepRim() (every character fielded as it comes, its body marking the stencil the
 *                     fields keep out of; the fields follow their bodies
 *                     only while an effect light is live; the lights are the effect light's, so it rides after
 *                     __stepFxLight)
 *   rimWanted(events) whether a world's events will rim its characters (the page then exposes their bodies)
 */
import { FX_LIGHT } from './effect-light.js';
import { juiceFloor } from './juice-style.js';

/** Whether a world's events will rim its characters: a composed style floor whose rim is on, on a world whose cues reach
 *  its cast (the page then exposes the characters' bodies for it). */
export function rimWanted(events) {
  const s = events && events.cast === true && events.fxStyle;
  if (!s || typeof s !== 'object') return false;
  try { return juiceFloor(s).rim.k > 0; } catch { return false; }
}
/** Whether a world's events will draw on its characters at all (their rim, or a weapon's swing trail: trail-channel.js):
 *  the page exposes the characters' bodies for them. */
export function bodiesWanted(events) {
  const s = events && events.cast === true && events.fxStyle;
  if (!s || typeof s !== 'object') return false;
  try { const F = juiceFloor(s); return F.rim.k > 0 || F.trail.life > 0; } catch { return false; }
}

/** The page's block. Needs the effect light's gather (__fxlU), emitted before it. */
export function rimScript(rim) {
  return `
// --- effect rim: the characters wear a field lit at its silhouette by the frame's effect lights (scene/effect-rim.js) ---
const __rimU = { uRmK: { value: ${+rim.k} }, uRmP: { value: ${+rim.p} }, uRmBand: { value: ${+rim.band || 0} } };
const __RIM_GAP = ${+rim.gap || 0};
const __rimMat = (() => {
  // the shell's back faces only (an inverted hull): inside the body's silhouette they lie behind the body and are hidden,
  // outside it they are one field round the whole model (not an outline round each of its pieces)
  // and only where no character is drawn (the stencil its bodies mark): the field shows outside the whole silhouette,
  // never over the body, however its pieces lie on each other
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  m.userData.__fire = true; m.userData.__fxl = true;   // its own light: neither the fire channel nor the effect light lights it
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, __fxlU, __rimU);
    sh.vertexShader = 'varying vec3 vRmN;\\nvarying vec3 vRmW;\\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\\nvRmN = normalize(mat3(modelMatrix) * normal);\\nvRmW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = __fxlFS.replace('varying vec3 vFxW;', '') + 'uniform float uRmK; uniform float uRmP; uniform float uRmBand; varying vec3 vRmN; varying vec3 vRmW;\\n' + sh.fragmentShader.replace('#include <dithering_fragment>', \`#include <dithering_fragment>
  { vec3 N = normalize(vRmN), V = normalize(cameraPosition - vRmW);
    float f = pow(1.0 - abs(dot(N, V)), uRmP);
    if (uRmBand > 0.0) f = step(uRmBand, f);
    vec3 acc = vec3(0.0);
    for (int i = 0; i < ${FX_LIGHT.max}; i++) { vec4 P = uFxP[i]; if (P.w <= 0.0) continue; vec3 L = P.xyz - vRmW; acc += uFxC[i].rgb * P.w / (dot(L, L) + uFxC[i].w); }
    gl_FragColor = vec4(min(acc * f * uRmK, vec3(1.6)), 1.0); }\`);
  };
  return m;
})();
// a body mesh's field, made once: its corners welded where they meet (a numeric key a corner), its faces' normals averaged
// over each weld, the shell pushed out along them by the gap. A body's geometry never changes between frames (its bones
// move it), so the field is the body's own and rides as it rides: a skinned body's field skinned on the same skeleton and
// bind, a rigid part's a child of it. (Made every frame and rigid, it cost a body's every corner each frame and stood a
// skinned body's field in its rest pose)
function __rimField(o) {
  const src = o.geometry, P = src.attributes.position.array, n = src.attributes.position.count, idx = src.index ? src.index.array : null;
  const weld = new Int32Array(n), keys = new Map();
  for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] * 2000), y = Math.round(P[i * 3 + 1] * 2000), z = Math.round(P[i * 3 + 2] * 2000), k = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) + ':' + x; let w = keys.get(k); if (w === undefined) { w = keys.size; keys.set(k, w); } weld[i] = w; }
  const A = new Float32Array(keys.size * 3), tri = idx ? idx.length / 3 : n / 3;
  for (let t = 0; t < tri; t++) {
    const a = idx ? idx[t * 3] : t * 3, b = idx ? idx[t * 3 + 1] : t * 3 + 1, c = idx ? idx[t * 3 + 2] : t * 3 + 2;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;   // area-weighted
    for (const v of [a, b, c]) { const w = weld[v] * 3; A[w] += nx; A[w + 1] += ny; A[w + 2] += nz; }
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const w = weld[i] * 3, l = Math.hypot(A[w], A[w + 1], A[w + 2]) || 1, x = A[w] / l, y = A[w + 1] / l, z = A[w + 2] / l;
    nor[i * 3] = x; nor[i * 3 + 1] = y; nor[i * 3 + 2] = z;
    pos[i * 3] = P[i * 3] + x * __RIM_GAP; pos[i * 3 + 1] = P[i * 3 + 1] + y * __RIM_GAP; pos[i * 3 + 2] = P[i * 3 + 2] + z * __RIM_GAP;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (src.index) g.setIndex(src.index);
  const skinned = o.isSkinnedMesh && o.skeleton && src.attributes.skinIndex && src.attributes.skinWeight;
  if (skinned) { g.setAttribute('skinIndex', src.attributes.skinIndex); g.setAttribute('skinWeight', src.attributes.skinWeight); }
  const f = skinned ? new THREE.SkinnedMesh(g, __rimMat) : new THREE.Mesh(g, __rimMat);
  f.userData.rim = true; f.raycast = function () {}; f.frustumCulled = false; f.renderOrder = 5; f.visible = false;
  if (skinned) { o.parent.add(f); f.bind(o.skeleton, o.bindMatrix); } else o.add(f);
  return { o, f };
}
const __rimFields = [], __rimDone = new WeakSet();
let __rimSeen = -1, __rimT = 0;
function __stepRim() {
  const B = window.__mojCtrl && window.__mojCtrl.bodies; if (!B) return;
  // (the bodies looked over again only now and then, and only for what is new: a body come, a figure swapped)
  if (++__rimT >= 30 || __rimSeen < 0) {
    __rimT = 0;
    let n = 0; for (const id in B) if (B[id]) n += B[id].children.length;
    if (n !== __rimSeen) {
      __rimSeen = n;
      // every character's drawn meshes as they come (not its ink, its status coats, its own field, nor a part hidden for
      // the one draw it was merged into)
      for (const id in B) if (B[id]) B[id].traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position || __rimDone.has(o) || (o.userData && (o.userData.ink || o.userData.coat || o.userData.rim))) return;
        __rimDone.add(o); const F = __rimField(o); __rimDone.add(F.f); __rimFields.push(F);
        // the body marks where it is drawn (the stencil the fields keep out of); its colour is untouched
        for (const bm of Array.isArray(o.material) ? o.material : [o.material]) if (bm && !bm.stencilWrite) Object.assign(bm, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
      });
    }
  }
  // the fields shown only while an effect light is live (none: nothing to draw)
  const lit = __fxlU.uFxP.value.some((v) => v.w > 0);
  for (const F of __rimFields) F.f.visible = lit && F.o.visible && !!F.o.parent;
}
window.__mojRim = { fields: () => __rimFields.length };`;
}
