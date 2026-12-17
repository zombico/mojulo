import { traceSwirl, swirlChannel } from './swirl-channel.js';
import { solarChannel } from './solar-channel.js';
import {driverSource} from '../../playscape/elements/impact-drivers.js';
import { elementBurst } from '../../playscape/elements/element-burst.js';
import { safeJson } from '../emit-util.js';
import { AURA_SRC } from './aura-src.js';
import { FIRE_COLORANTS } from '../../fire/fire.js';
import { sprayPoints } from '../../playscape/elements/elements.js';
import { MOMENTS, MOMENT_KEYS, strikeBolt } from '../../playscape/elements/moments.js';
import { vayoEnvelope, vayoPoints } from '../../rupa/vayo.js';

/**
 * moment-channel — the page's side of the cast's MOMENTS (state.moments, a puff's kinds and the camera's shake): each
 * plays once where it was put, on the world clock from its own time, and is gone. A kind is sprays (sprayPoints, the
 * look's drift run once) and a star, a bolt, a ground ring and a light (playscape/elements/moments.js). A shake moves
 * the camera round each draw: added just before renderer.render and taken off after, so whatever drives the camera
 * (orbit controls, a chase boom) never inherits it.
 *
 * GLYPHS is the particle textures, shared with the status channel's drift (cached on window, made once).
 * Emitted only when a world's cues puff or shake, with only the kinds they use.
 *
 * ON THE FLOW (`flow`, a composed effect style's rupa-vayo, rupa/vayo.js): an explosion whose spec is drawn on the flow
 * has the air round its spot presolved when it goes off (its open ways against the world's boxes, its floor, the
 * world's wind, a pool it is in) and each of its flow sprays played along it; and the world's bursts (a grenade's, a
 * death's, a scripted blast's: state.bursts) go off as the flow's blast, in place of the controllable page's spheres.
 */

/** The moments a world's events play (puff kinds, 'explosion' when any carries its own parts, and 'shake'), in
 *  first-named order. */
export function momentKinds(events) {
  const out = [];
  const add = (k) => { if (!out.includes(k)) out.push(k); };
  for (const r of (events && events.reactions) || []) {
    if (!r || r.do !== 'ctrl') continue;
    if (r.op === 'puff' && r.spec?.swirl) { add('swirl'); if (r.shake) add('shake'); continue; }
    if (r.op === 'puff' && r.spec?.solarSeed !== undefined) { add('solar'); if (r.shake) add('shake'); continue; }
    if (r.op === 'puff' && r.spec) { add('explosion'); if (r.shake || r.spec.shake) add('shake'); continue; }
    if (r.op === 'puff') { add(typeof r.is === 'string' && MOMENTS[r.is] ? r.is : 'smoke'); if (r.shake) add('shake'); }
    if (r.op === 'shake') add('shake');
    // a beam's impact (a puff kind or an explosion) and shake, where it lands
    if (r.op === 'beam' && r.spec) { if (r.spec.impactSpec) { add('explosion'); if (r.spec.impactSpec.shake) add('shake'); } else if (r.spec.impact) add(r.spec.impact); if (r.spec.shake) add('shake'); }
  }
  // a party battle's juice (playscape/rpg/juice.js): the moments its steps puff, and its shakes
  const fx = events && events.rpg && events.rpg.juice && events.rpg.juice.fx;
  if (fx) { for (const k of fx.puffs || []) if (MOMENTS[k]) add(k); if (fx.shake) add('shake'); }
  return out;
}

// the cel glyphs (a composed style floor's cel look, scene/juice-style.js): flat value bands with hard edges, the shared
// table extended in place, so every channel's glyphs see them. Emitted only where a cel glyph is used
//   cdot    added light in three flat bands (a white core, a mid band, a faint rim), hard-edged
//   cblob   a cel puff: a lumpy flat shape, its shaded crescent a flat darker band (no rim: overlapping puffs read as
//           one cloud, not a pile of bubbles)
export const CEL_GLYPHS = Object.freeze(['cdot', 'cblob']);
export const CEL_GLYPHS_SRC = `(window.__mojGlyphs.cdot || Object.assign(window.__mojGlyphs, (() => {
  const mk = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; draw(x); return new THREE.CanvasTexture(cv); };
  const disc = (x, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(32, 32, r, 0, 7); x.fill(); };
  const lumps = (x) => { x.beginPath(); x.arc(32, 36, 20, 0, 7); x.arc(20, 30, 13, 0, 7); x.arc(44, 28, 14, 0, 7); x.arc(32, 20, 12, 0, 7); };
  return {
    cdot: { tex: mk((x) => { disc(x, 30, 'rgba(255,255,255,0.22)'); disc(x, 21, 'rgba(255,255,255,0.55)'); disc(x, 11, '#fff'); }), add: true },
    cblob: { tex: mk((x) => { lumps(x); x.fillStyle = '#fff'; x.fill(); x.clip(); x.fillStyle = '#9a9a9a'; x.beginPath(); x.ellipse(40, 50, 30, 18, -0.35, 0, 7); x.fill(); }), add: false },
  };
})()))`;

// the voxel glyph (a floor at the voxel fidelity, scene/juice-style.js): a little block seen from above at three quarters,
// its top lit, its sides a stop and two down, so a cloud of them reads as a voxel world's debris. Emitted only where used
export const VOXEL_GLYPHS = Object.freeze(['cube']);
export const VOXEL_GLYPHS_SRC = `(window.__mojGlyphs.cube || Object.assign(window.__mojGlyphs, (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const face = (pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); };
  face([[32, 6], [58, 19], [32, 32], [6, 19]], '#ffffff'); face([[6, 19], [32, 32], [32, 60], [6, 46]], '#c4c4c4'); face([[32, 32], [58, 19], [58, 46], [32, 60]], '#8c8c8c');
  return { cube: { tex: new THREE.CanvasTexture(cv), add: false } };
})()))`;

// the flow's glyph (rupa-vayo, rupa/vayo-fx.js): a flame TONGUE, a soft teardrop laid along its flight (round at its root,
// tapering to its tip, a brighter heart inside it), so a rising column reads as flames, not as glowing balls. Emitted only
// where an effect is drawn on the flow
export const FLOW_GLYPHS_SRC = `(window.__mojGlyphs.tongue || Object.assign(window.__mojGlyphs, (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const drop = (cx, r, tip, a) => { x.fillStyle = 'rgba(255,255,255,' + a + ')'; x.beginPath(); x.moveTo(tip, 32); x.quadraticCurveTo(cx + r * 0.6, 32 - r * 0.95, cx, 32 - r); x.arc(cx, 32, r, -Math.PI / 2, Math.PI / 2, true); x.quadraticCurveTo(cx + r * 0.6, 32 + r * 0.95, tip, 32); x.fill(); };
  x.filter = 'blur(2px)'; drop(20, 13, 60, 0.7); drop(20, 9, 50, 0.9); drop(19, 5, 38, 1);
  return { tongue: { tex: new THREE.CanvasTexture(cv), add: false, stretch: true } };
})()))`;

// the particle glyphs, drawn white (a sprite's colour tints them); additive ones glow, the rest lie over the scene
export const GLYPHS_SRC = `window.__mojGlyphs || (window.__mojGlyphs = (() => {
  const mk = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; draw(x); return new THREE.CanvasTexture(cv); };
  const rad = (x, stops) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, a] of stops) g.addColorStop(o, 'rgba(255,255,255,' + a + ')'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); };
  return {
    dot: { tex: mk((x) => rad(x, [[0, 1], [0.25, 0.5], [0.6, 0.12], [1, 0]])), add: true },
    soft: { tex: mk((x) => rad(x, [[0, 0.9], [0.45, 0.4], [1, 0]])), add: false },
    streak: { tex: mk((x) => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.beginPath(); x.ellipse(32, 32, 31, 4, 0, 0, 7); x.fill(); }), add: true, stretch: true },
    drop: { tex: mk((x) => { x.globalAlpha = 0.85; x.beginPath(); x.moveTo(6, 32); x.quadraticCurveTo(40, 25, 52, 27); x.arc(52, 32, 5, -Math.PI / 2, Math.PI / 2); x.quadraticCurveTo(40, 39, 6, 32); x.fill(); }), add: false, stretch: true },
    flake: { tex: mk((x) => { x.lineWidth = 3; x.lineCap = 'round'; x.translate(32, 32); for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 26); x.moveTo(0, 14); x.lineTo(7, 20); x.moveTo(0, 14); x.lineTo(-7, 20); x.stroke(); } }), add: false },
    leaf: { tex: mk((x) => { x.beginPath(); x.moveTo(6, 32); x.quadraticCurveTo(32, 6, 58, 32); x.quadraticCurveTo(32, 58, 6, 32); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 2; x.beginPath(); x.moveTo(8, 32); x.lineTo(56, 32); x.stroke(); }), add: false },
    spark: { tex: mk((x) => { rad(x, [[0, 1], [0.12, 0.6], [0.35, 0.08], [1, 0]]); x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 7 : 31; x.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)); } x.closePath(); x.fill(); }), add: true },
    chip: { tex: mk((x) => { x.beginPath(); [[14, 18], [40, 10], [54, 30], [44, 52], [18, 48], [8, 32]].forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); }), add: false },
    star: { tex: mk((x) => { rad(x, [[0, 1], [0.3, 0.55], [0.7, 0.1], [1, 0]]); x.beginPath(); for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, r = i % 2 ? 9 : 22 + ((i * 7) % 10); x.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)); } x.closePath(); x.fill(); }), add: true },
  };
})())`;

// a spray's pool on the page, and its step: the particles' sprites (a streak or a drop lies along its flight, as it
// reads on the screen), and a ring for each drop that lands when the spray rings out
export const SPRAY_SRC = `function __sprMake(S, rgb, G) {
  const g = G[S.glyph] || G.dot, col = S.color != null ? S.color : rgb, P = { S, g, sprs: [], rings: [] };
  for (let i = 0; i < S.count * (S.trail || 1); i++) {
    const m = new THREE.SpriteMaterial({ map: g.tex, color: new THREE.Color(col[0], col[1], col[2]), blending: g.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, transparent: true });
    m.userData.__fire = true; const s = new THREE.Sprite(m); s.visible = false; s.raycast = function () {}; scene.add(s); P.sprs.push(s);
    if (S.rings) { const r = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.88, 1), transparent: true, depthWrite: false, side: THREE.DoubleSide })); r.material.userData.__fire = true; r.visible = false; r.raycast = function () {}; scene.add(r); P.rings.push(r); }
  }
  return P;
}
const __sprA = new THREE.Vector3(), __sprB = new THREE.Vector3();
function __sprStep(P, pts, fade, show) {
  const sz = renderer.domElement;
  pts.forEach((q, i) => {
    const s = P.sprs[i], r = P.rings[i];
    if (r) { r.visible = show && q.ring >= 0; if (r.visible) { r.position.set(q.p[0], q.p[1], q.p[2] + 0.01); r.scale.setScalar(0.03 + 0.16 * q.ring); r.material.opacity = 0.7 * (1 - q.ring) * fade; } }
    if (!show || q.w * fade < 0.02) { s.visible = false; return; }
    s.visible = true; s.position.set(q.p[0], q.p[1], q.p[2]); s.material.opacity = Math.min(1, q.w) * fade;
    if (P.S.ramp) {
      // its colour over its life: along the ramp
      const R = P.S.ramp, x = Math.min(0.9999, q.u) * (R.length - 1), i0 = Math.floor(x), f = x - i0, a = R[i0], b = R[i0 + 1];
      s.material.color.setRGB(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
    }
    if (P.g.stretch) {
      // along its flight as the camera sees it, longer the faster it goes
      __sprA.set(q.p[0], q.p[1], q.p[2]).project(camera); __sprB.set(q.p[0] + q.v[0] * 0.05, q.p[1] + q.v[1] * 0.05, q.p[2] + q.v[2] * 0.05).project(camera);
      const dx = (__sprB.x - __sprA.x) * sz.width, dy = (__sprB.y - __sprA.y) * sz.height, sp = Math.hypot(q.v[0], q.v[1], q.v[2]);
      s.material.rotation = Math.atan2(dy, dx); s.scale.set(q.s * Math.min(5, 1.5 + sp * 0.3), q.s * 0.5, 1);
    } else { s.material.rotation = q.rot; s.scale.set(q.s, q.s, 1); }
  });
}
function __sprDrop(P) { for (const s of P.sprs) { scene.remove(s); s.material.dispose(); } for (const r of P.rings) { scene.remove(r); r.geometry.dispose(); r.material.dispose(); } }`;

export function momentScript(kinds, { fx = false, fps = false, cel = false, aura = false, voxel = false, pool = false, bloom = false, flow = null } = {}) {
  const solar = kinds.includes('solar'), swirl = kinds.includes('swirl');
  const K = kinds.filter((k) => MOMENTS[k]), shake = kinds.includes('shake'), boom = kinds.includes('explosion');
  const spec = Object.fromEntries(K.map((k) => [k, { ...MOMENTS[k], key: MOMENT_KEYS[k] }]));
  const elemental = K.some(k=>MOMENTS[k].element);
  const bolt = K.some((k) => MOMENTS[k].bolt), light = boom || K.some((k) => MOMENTS[k].light);
  return `
// MOMENTS: a puff where it was put (${K.join(', ') || 'none'})${boom ? ', explosions (each carries its parts)' : ''}${shake ? ', and the camera shaking' : ''}, once each, on the world clock
${elemental ? 'const __moDrivers = '+driverSource(K)+';const __moElement = '+elementBurst.toString()+';' : ''}
const __MO = ${safeJson(spec)};${fx ? `
const __moTint = (M) => { const c = M.color; if (Array.isArray(c)) return c; if (typeof c === 'string' && c[0] === '#') return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); return __FXLR.tint[M.spec ? 'explosion' : M.is] || [1, 0.92, 0.8]; };` : ''}
const __moCol = ${safeJson(FIRE_COLORANTS)};
const __moRgb = (c) => (Array.isArray(c) ? c : typeof c === 'string' && __moCol[c] ? __moCol[c] : typeof c === 'string' && c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) : [1, 1, 1]);
const __moGlyph = ${GLYPHS_SRC};${cel ? `
${CEL_GLYPHS_SRC};` : ''}${voxel ? `
${VOXEL_GLYPHS_SRC};` : ''}${pool || bloom ? `
// a fidelity's light (scene/juice-style.js): the pool, a flash's light painted on the ground (soft, or a flat square at
// the voxel fidelity); the bloom, a wide halo round a hot core
const __moFi = (() => { const mk = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d')); return new THREE.CanvasTexture(cv); };
  const rad = (stops) => mk((x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, a] of stops) g.addColorStop(o, 'rgba(255,255,255,' + a + ')'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  return { pool: rad([[0, 0.85], [0.35, 0.5], [0.75, 0.12], [1, 0]]), square: mk((x) => { x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(20, 20, 88, 88); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(6, 6, 116, 116); }), bloom: rad([[0, 0.6], [0.2, 0.32], [0.55, 0.08], [1, 0]]) }; })();` : ''}${aura ? `\n// an aura: a blast's fire as spirit onions and rings of spikes (playscape/elements/aura.js)\nconst __moAU = ${AURA_SRC};` : ''}
const __moSpray = ${sprayPoints.toString()};${flow ? `
// rupa-vayo: the air round a blast presolved when it goes off, and its tracers along it (rupa/vayo.js)
const __moVayoEnv = ${vayoEnvelope.toString()};
const __moVayo = ${vayoPoints.toString()};
${FLOW_GLYPHS_SRC};
const __moWind = ${safeJson(flow.wind || [0, 0])}, __moBlast = ${safeJson(flow.blast || null)}, __moPage = [];
let __moBurstSeen = -1;
window.__mojFlowBursts = !!__moBlast;   // (the controllable page leaves the world's bursts to the flow)
function __moFlowEnv(S, at, sc) {
  const W = window.__mojCtrl && window.__mojCtrl.world, g = typeof __ground === 'function' ? __ground([at[0], at[1], at[2] + 2]) : null;
  return __moVayoEnv(at, { colliders: (W && W.colliders) || [], floor: typeof g === 'number' && g <= at[2] + 0.5 ? g : at[2], wind: __moWind, pools: (W && W.rupa && W.rupa.pools) || [], size: S.flow.size * sc });
}` : ''}
${SPRAY_SRC.replace(/__spr/g, '__moSpr')}${bolt ? `
const __moBolt = ${strikeBolt.toString()};
const __moA = new THREE.Vector3(), __moB = new THREE.Vector3(), __moD = new THREE.Vector3(), __moV = new THREE.Vector3(), __moS = new THREE.Vector3();
// a bolt's strokes: a quad a segment, facing the camera, as wide at each end as its node's thickness
function __moStroke(mesh, bolts, width) {
  const pos = mesh.geometry.attributes.position, a = pos.array; let i = 0;
  for (const b of bolts) for (let k = 1; k < b.nodes.length; k++) {
    __moA.fromArray(b.nodes[k - 1]); __moB.fromArray(b.nodes[k]);
    const wa = width * b.t[k - 1] * b.w, wb = width * b.t[k] * b.w;
    __moD.subVectors(__moB, __moA); __moV.subVectors(camera.position, __moA); __moS.crossVectors(__moD, __moV).normalize();
    const q = [__moA.x - __moS.x * wa, __moA.y - __moS.y * wa, __moA.z - __moS.z * wa, __moA.x + __moS.x * wa, __moA.y + __moS.y * wa, __moA.z + __moS.z * wa, __moB.x + __moS.x * wb, __moB.y + __moS.y * wb, __moB.z + __moS.z * wb, __moB.x - __moS.x * wb, __moB.y - __moS.y * wb, __moB.z - __moS.z * wb];
    for (const j of [0, 1, 2, 0, 2, 3]) { a[i++] = q[j * 3]; a[i++] = q[j * 3 + 1]; a[i++] = q[j * 3 + 2]; }
  }
  pos.needsUpdate = true;
}` : ''}${light ? `
// one light, made at the start so no material recompiles when a moment flashes; the brightest moment has it
const __moLight = new THREE.PointLight(0xffffff, 0, 16, 1.5); scene.add(__moLight);` : ''}${shake ? `
// the shake: added round each draw, taken off after
const __moShake = new THREE.Vector3(), __moKeep = new THREE.Vector3(), __moRender = renderer.render.bind(renderer);
renderer.render = (s, c) => { if (c !== camera || __moShake.lengthSq() === 0) return __moRender(s, c); __moKeep.copy(c.position); c.position.add(__moShake); __moRender(s, c); c.position.copy(__moKeep); };` : ''}
${boom ? `// an explosion's own pieces: a ring of air (a sprite), a scorch (a dark disc on the ground), the comic burst (a white
// star with a black ink edge, its points seeded by their number)
const __moCanvas = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d')); return new THREE.CanvasTexture(cv); };
const __moAir = __moCanvas((x) => { const g = x.createRadialGradient(64, 64, 40, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const __moScorch = __moCanvas((x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.55, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const __moComics = {};
const __moComic = (n) => __moComics[n] || (__moComics[n] = __moCanvas((x) => {
  const h = (i) => { const v = Math.sin(i * 12.9898 + n * 7.7) * 43758.5453; return v - Math.floor(v); };
  x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, r = i % 2 ? 22 + 8 * h(i) : 46 + 15 * h(i); x.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a)); } x.closePath();
  x.fillStyle = '#fff'; x.fill(); x.lineJoin = 'miter'; x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke();
}));
` : `// a ring of air (a sprite): a styled moment's halo rings in the air (scene/effect-style.js), an explosion or not
const __moCanvas = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d')); return new THREE.CanvasTexture(cv); };
const __moAir = __moCanvas((x) => { const g = x.createRadialGradient(64, 64, 40, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
`}const __moLive = {};
${solar||swirl ? 'const __traceSwirl = '+traceSwirl.toString()+';' : ''}
${swirl ? 'const __swirl = ('+swirlChannel.toString()+')(THREE,scene,__traceSwirl);' : ''}
${solar ? 'const __solar = (' + solarChannel.toString() + ')(THREE, scene, document, typeof camera === "undefined" ? null : camera,__traceSwirl);' : ''}
function __moMake(M) {
  const S = M.spec || __MO[M.is], col = M.color != null ? __moRgb(M.color) : null, at = M.at, I = { S, at, t0: M.t0, sc: M.scale || 1, sprays: [], extra: [] };
${elemental ? `  if(S.element){
    I.element=__moElement(THREE,S.element,col||S.color,S.life,I.sc,at,window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,__moDrivers,window,M.t0);
    scene.add(I.element.mesh); I.extra.push(I.element.mesh);
  }` : ''}
  if (S.scorch) window.__mojMemory?.scorch(at, S.scorch.r * I.sc, S.scorch.delay + .6 * S.scorch.life);
  if (S.flow || S.shake || S.scorch) window.__mojWake?.emit(at, I.sc * (S.flow?.size || S.shake || .65));
  S.parts.forEach((p, i) => { const k = col && S.key.includes(i); I.sprays.push(__moSprMake(k && p.ramp ? { ...p, ramp: p.ramp.map((c) => (S.color && c.every((x, j) => x === S.color[j]) ? col : c)) } : p, k ? col : p.color || [1, 1, 1], __moGlyph)); });${flow ? `
  if (S.flow) { I.E = __moFlowEnv(S, at, I.sc); I.sprays.forEach((P) => { if (P.S.flow) P.F = { ...P.S, r: (P.S.r || S.flow.size) * I.sc, size: P.S.size * I.sc }; }); }` : ''}
  const mat = (m) => { m.userData.__fire = true; return m; };
  if (S.star) { const c = col && S.star.key ? col : S.star.color || [1, 0.97, 0.88]; I.star = new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: __moGlyph.star.tex, color: new THREE.Color(c[0], c[1], c[2]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))); I.star.raycast = function () {}; I.star.renderOrder = 10; scene.add(I.star); I.extra.push(I.star); }
  // its rings: along the ground, or (air) a ring of air round the middle
  I.rings = (S.rings || (S.ring ? [S.ring] : [])).map((R) => {
    const m = R.air ? new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: __moAir, color: 0xeef6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))) : new THREE.Mesh(new THREE.RingGeometry(R.dark ? 0.7 : 0.88, 1, 48), mat(new THREE.MeshBasicMaterial({ color: R.dark ? 0x000000 : 0xd8ecff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: R.dark ? THREE.NormalBlending : THREE.AdditiveBlending })));
    m.position.set(at[0], at[1], at[2] + (R.air ? 0.8 : 0.015) * I.sc); m.raycast = function () {}; m.visible = false; scene.add(m); I.extra.push(m); return [R, m];
  });${pool ? `
  if (S.pool) { const c = S.pool.color || [1, 0.9, 0.7]; I.pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(new THREE.MeshBasicMaterial({ map: S.pool.square ? __moFi.square : __moFi.pool, color: new THREE.Color(c[0], c[1], c[2]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); I.pool.position.set(at[0], at[1], at[2] + 0.02); I.pool.raycast = function () {}; I.pool.visible = false; scene.add(I.pool); I.extra.push(I.pool); }` : ''}${bloom ? `
  if (S.bloom) { const c = S.bloom.color || [1, 0.95, 0.85]; I.bloom = new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: __moFi.bloom, color: new THREE.Color(c[0], c[1], c[2]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); I.bloom.raycast = function () {}; I.bloom.renderOrder = 9; I.bloom.visible = false; scene.add(I.bloom); I.extra.push(I.bloom); }` : ''}${boom ? `
  if (S.scorch) { I.scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat(new THREE.MeshBasicMaterial({ map: __moScorch, color: 0x000000, transparent: true, depthWrite: false }))); I.scorch.position.set(at[0], at[1], at[2] + 0.01); I.scorch.raycast = function () {}; I.scorch.visible = false; scene.add(I.scorch); I.extra.push(I.scorch); }
  if (S.comic) { I.comic = new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: __moComic(S.comic.spikes), transparent: true, depthWrite: false }))); I.comic.raycast = function () {}; I.comic.renderOrder = 12; I.comic.visible = false; scene.add(I.comic); I.extra.push(I.comic); }` : ''}${bolt ? `
  if (S.bolt) {
    let segs = 0; for (const b of __moBolt(at, S.bolt.h, 0)) segs += b.nodes.length - 1;
    const rib = (m, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs * 18), 3)); const r = new THREE.Mesh(g, mat(m)); r.frustumCulled = false; r.raycast = function () {}; r.renderOrder = order; scene.add(r); I.extra.push(r); return r; };
    I.glow = rib(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.7, 1), side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 10);
    I.core = rib(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 11);
  }` : ''}${aura ? `
  if (S.aura) I.aura = __moAU.make(S.aura.A, col || S.color || [1, 0.6, 0.2]);` : ''}
  return I;
}
function __moStep(I, age) {
  const S = I.S, at = I.at, sc = I.sc, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };${aura ? `
  // the aura blooms (fast, easing out), holds, and fades over its last third
  if (I.aura) { const Q = S.aura, u = (age - Q.delay) / Q.life; __moAU.step(I.aura, at, age, (u <= 0 ? 0 : Math.min(1, Math.sqrt(u / 0.18))) * sc, u > 0 && u < 1, u > 0.65 ? Math.max(0, (1 - u) / 0.35) : 1); }` : ''}
  ${elemental ? 'if(I.element)I.element.step(age,camera);' : ''}
  // a scaled one: every point out from the spot, every size, by its scale
  const big = (pts) => (sc === 1 ? pts : pts.map((q) => ({ ...q, p: [at[0] + (q.p[0] - at[0]) * sc, at[1] + (q.p[1] - at[1]) * sc, at[2] + (q.p[2] - at[2]) * sc], s: q.s * sc })));
  I.sprays.forEach((P,j) => __moSprStep(P, ${elemental?'I.element?.fire ? big(I.element.fire.spray(j,P.S.count,age,S.dur)) : ':''}${flow ? 'P.F && I.E ? __moVayo(P.F, I.E, age, false) : ' : ''}big(__moSpray(P.S, at, age, false)), 1, true));
  if (I.star) { const u = (age - (S.star.delay || 0)) / S.star.life; I.star.visible = u >= 0 && u < 1; I.star.position.set(at[0], at[1], at[2] + S.star.z * sc); const k = sm(u * 4) * (1 - u); I.star.scale.setScalar(sc * S.star.size * (0.4 + 0.8 * Math.sqrt(Math.max(0, Math.min(1, u))))); I.star.material.opacity = Math.min(1, 1.6 * k); I.star.material.rotation = age * 0.6; }
${pool ? `  if (I.pool) { const P = S.pool, u = (age - (P.delay || 0)) / P.life; I.pool.visible = u >= 0 && u < 1; if (I.pool.visible) { I.pool.scale.setScalar(P.r * sc * (0.7 + 0.3 * sm(u * 5))); I.pool.material.opacity = P.k * 0.8 * sm(u * 12) * (1 - u) * (1 - u); } }
` : ''}${bloom ? `  if (I.bloom) { const B = S.bloom, u = (age - (B.delay || 0)) / B.life; I.bloom.visible = u >= 0 && u < 1; if (I.bloom.visible) { I.bloom.position.set(at[0], at[1], at[2] + B.z * sc); I.bloom.scale.setScalar(B.size * sc * (0.75 + 0.25 * sm(u * 3))); I.bloom.material.opacity = B.k * 0.9 * sm(u * 10) * (1 - u); } }
` : ''}  for (const [R, m] of I.rings) {
    // out along the ground (a scorch ring quick, then still), in to the middle, or swelling round it
    const u = (age - (R.delay || 0)) / R.life; m.visible = u >= 0 && u < 1; if (!m.visible) continue;
    const r = R.inward ? R.r * (1 - u) + 0.05 : 0.05 + R.r * (R.dark ? Math.sqrt(Math.min(1, u * 3)) : Math.sqrt(u));
    m.scale.set(r * sc * (R.air ? 2 : 1), r * sc * (R.air ? 2 : 1), 1); m.material.opacity = R.dark ? 0.55 * (1 - u) : R.inward ? 0.4 + 0.6 * u : 0.7 * Math.pow(1 - u, 1.5);
  }${boom ? `
  if (I.scorch) { const R = S.scorch, u = (age - R.delay) / R.life; I.scorch.visible = u >= 0 && u < 1; if (I.scorch.visible) { I.scorch.scale.setScalar(R.r * sc * (0.6 + 0.4 * sm(u * 8))); I.scorch.material.opacity = 0.7 * sm(u * 10) * (1 - sm((u - 0.6) / 0.4)); } }
  if (I.comic) {
    // it pops past its size and settles, turning a little, then goes
    const C = S.comic, u = (age - C.delay) / C.life; I.comic.visible = u >= 0 && u < 1; if (I.comic.visible) {
      const pop = u < 0.25 ? 1.15 * sm(u / 0.25) : 1.15 - 0.15 * sm((u - 0.25) / 0.3);
      I.comic.position.set(at[0], at[1], at[2] + 1 * sc); I.comic.scale.setScalar(C.size * sc * pop); I.comic.material.rotation = 0.15 * u; I.comic.material.opacity = 1 - sm((u - 0.6) / 0.4);
    }
  }` : ''}${bolt ? `
  if (I.core) {
    // struck again flicks times over its life, each a new path, dark between strikes
    const B = S.bolt, per = B.life / B.flicks, n = Math.floor(age / per), on = age < B.life && (age % per) / per < 0.62;
    I.core.visible = I.glow.visible = on;
    if (on) { const bs = __moBolt(at, B.h, n); __moStroke(I.core, bs, B.width); __moStroke(I.glow, bs, B.width * 3.2); I.glow.material.opacity = 0.6; }
  }` : ''}
}
function __moDrop(I) {${aura ? ' if (I.aura) __moAU.drop(I.aura);' : ''} I.sprays.forEach(__moSprDrop); for (const m of I.extra) { scene.remove(m); if (m.geometry) m.geometry.dispose(); m.material.dispose(); } }
function __stepMoments() {
  const W = window.__mojCtrl && window.__mojCtrl.world; if (!W) return;
  const now = W.time || 0;${swirl ? ' __swirl(W.moments || [], now);' : ''}${solar ? ' __solar(W.moments || [], now);' : ''}${light ? `
  let lk = 0;` : ''}${shake ? `
  __moShake.set(0, 0, 0);` : ''}
${flow ? `  // the world's bursts, each the flow's blast as big as its reach (a death's spectacle as big as it is drawn)
  if (__moBlast) {
    for (const b of W.bursts || []) { if (!(b.seq > __moBurstSeen)) continue; __moBurstSeen = b.seq; __moPage.push({ is: 'explosion', spec: __moBlast, at: b.pos.slice(), t0: b.t, scale: Math.max(0.3, (b.fxRadius || b.radius || 2.5) / 2.5) }); }
    while (__moPage.length && now - __moPage[0].t0 > __moBlast.dur + 1) __moPage.shift();
  }
` : ''}  for (const M of ${flow ? '[...(W.moments || []), ...__moPage]' : 'W.moments || []'}) {
    const age = now - M.t0;${shake ? `
    if (M.is === 'shake') {
      // dying away; three tones a world clock apart, so a replay shakes the same
      const u = age / M.for; if (u < 0 || u >= 1) continue;
      const a = M.k * 0.22 * (1 - u) * (1 - u);
      __moShake.x += a * Math.sin(now * 53 + 1.3); __moShake.y += a * Math.sin(now * 61 + 2.1); __moShake.z += 0.6 * a * Math.sin(now * 47 + 0.4);
      continue;
    }` : ''}
    ${swirl ? 'if (M.spec?.swirl) continue;' : ''}${solar ? 'if (M.spec?.solarSeed !== undefined) continue;' : ''}
    const S = M.spec || __MO[M.is]; if (!S) continue;
    const key = M.is + '|' + M.t0 + '|' + M.at.join(',');
    if (!__moLive[key] && age >= 0 && age < S.dur) __moLive[key] = __moMake(M);${light ? `
    if (S.light) { const u = (age - (S.light.delay || 0)) / S.light.life; if (u >= 0 && u < 1) { const k = S.light.k * ${elemental?'(__moLive[key]?.element?.fire?.K.light(0,age) ?? 1) * ':''}(M.scale || 1) * (1 - u) * (1 - u); if (k > lk) { lk = k; __moLight.position.set(M.at[0], M.at[1], M.at[2] + S.light.z * (M.scale || 1)); }${fx ? `
      // the effect light (fxLight): every moment's own, tinted by its colour, else its kind's
      __fxlPush([M.at[0], M.at[1], M.at[2] + S.light.z * (M.scale || 1)], __moTint(M), __FXLR.moment * k, (__FXLR.momentReach * (M.scale || 1)) ** 2);` : ''} } }` : ''}
  }
  for (const key in __moLive) {
    const I = __moLive[key], age = now - I.t0;
    if (age >= I.S.dur || age < 0) { __moDrop(I); delete __moLive[key]; continue; }
    __moStep(I, ${fps ? 'I.S.fps ? Math.floor(age * I.S.fps) / I.S.fps : age' : 'age'});
  }${light ? `
  __moLight.intensity = lk * 6;` : ''}
}
window.__mojMoments = { live: () => Object.keys(__moLive) };`;
}
