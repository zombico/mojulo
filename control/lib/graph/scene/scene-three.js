/**
 * scene-three — the World renderer: emit a self-contained, TRAVERSABLE HTML page
 * that draws a baked scene with three.js (WebGL) and lets the operator move
 * through it (OrbitControls). Sibling to `emitPreserve3dScene` in scene-css3d.js;
 * both consume the SAME engine-agnostic payload from `assembleBoxCityScene`:
 *
 *   { faces, cameras, viewBox, unitScale, title, bg, sky }
 *
 * The CSS-3D emitter is the "looked at / preset-shot" Scene tier; this is the
 * "moved through" World tier (see docs split: Scene→SVG/PNG, World→live canvas).
 *
 * three.js is vendored under /public/vendor/three. Three delivery modes:
 *   • default — importmap points at the control server's /vendor/three (small page,
 *     offline-safe on the self-hosted control plane). This is how the live /world
 *     route serves it. NOT openable as a bare file:// — ES modules need an origin.
 *   • cdn:true — importmap points at a public CDN (jsdelivr) serving the SAME pinned
 *     three revision as real ES modules. Drops three's ~1MB base64 payload from the
 *     page (the rest — baked geometry + textures — stays inline, so a heavy scene is
 *     still sizeable), and opens from file:// / email / a dropped spike folder. Needs
 *     network at open time and pins to the CDN staying up. This is the mode for minted
 *     / downloadable World artifacts where file size matters.
 *   • inline:true — three.module + core + OrbitControls are read off disk and
 *     embedded as data:-URL modules in the importmap, so the page is a SELF-CONTAINED
 *     artifact that runs anywhere with NO server and NO network. Bigger (three is
 *     ~0.9MB base64). Now reserved for the headless PNG bake (renderWorldToPng feeds
 *     the page to Chromium via setContent, which has no origin to resolve /vendor or
 *     reach a CDN reliably) — kept so that bake stays fully offline.
 *
 * Lighting is already baked into the face colours, so the mesh renders UNLIT
 * (MeshBasicMaterial + vertexColors). World coords are z-up; we set camera.up=+Z
 * and feed `worldFraming` straight through with no remapping. unitScale is a
 * CSS-projection artifact and is intentionally unused here (world units are used
 * directly).
 */

import { livePlankTextures, plankFieldScript } from '../finishes/plank-field.js';
import { earthScript } from './channels/earth.js';
import { readKibble, hullKibbleScript } from './channels/hull-kibble.js';
import { guideScript } from './channels/guide.js';
import { commsScript } from './channels/comms.js';
import { callsScript } from './channels/calls.js';
import { findRevealScript } from './channels/find-reveal.js';
import { plumeScript } from './channels/plume.js';
import { jobStopsScript } from './channels/job-stops.js';
import { fixSitesScript } from './channels/fix-sites.js';
import { operateScript } from './channels/operate.js';
import { hudGrammarScript } from './channels/hud-grammar.js';
import { tourScript } from './channels/tour.js';
import { syncScript } from './channels/sync.js';
import { carriesKnock } from '../rupa/knock.js';
import { fileURLToPath } from 'node:url';
import { emitWorldProgramme } from '../broadcast/programme-page.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { faceListToMesh, decollideFaces, faceColorLinear, collectGlowSprites, collectShadowDecals, collectWaterMesh } from '../figures/face-mesh.js';
import { industrialFinish } from '../workbots/finish.js';
import { industrialWorker, readIndustrialSites, mountIndustrialSites } from '../workbots/industrial.js';
import { b64, safeJson, escapeHtml, VENDOR_IMPORTMAP, CDN_IMPORTMAP, inlineImportmap } from './emit-util.js';
import { CAPTURE_GLOBAL, CAPTURE_READY, CAPTURE_FRAME, CAPTURE_STEP, CAPTURE_PROBE, CAPTURE_COMPILE_WALK_TO, CAPTURE_VIEW, CAPTURE_GROUND, CAPTURE_HOVER } from './capture-contract.js';
import { MSG_PAUSE as GAME_MSG_PAUSE, MSG_CONTROLS as GAME_MSG_CONTROLS, MSG_MENU as GAME_MSG_MENU } from '../game/level-contract.js';
import { MSG_VIEW, MSG_VIEW_READY, MSG_FOCUS, VIEW_DIRS, STATIC_GROUP, STATIC_METAL_GROUP, STATIC_ORGANIC_GROUP, STATIC_LAND_GROUP } from './view-cube-contract.js';
import { expandSurfaceCards } from '../architecture/facade-card.js';
import { bakeAmbientOcclusion, instanceOccluderFaces, sampleAmbientAt } from '../effects/ao-bake.js';
import { contrastFaces } from '../era/vertex-contrast.js';
import {
  actionsChannelScript, audioChannelScript, castShadowScript, liveShadowScript, liveBudgetScript, channelRuntimeSection, channelSetupSection,
  controllableChannelScript, eventsChannelScript, fxChannelScript, gameChannelScript,
  glowSpriteScript, inkDecalScript, mojStepCalls, normalizeRuntimeChannels,
  physicsChannelScript, pickChannelScript, shadowDecalScript, skyDomeScript,
  specularChannelScript, splatChannelScript, spriteSfxChannelScript, marksChannelScript, normalizeMarks, shootChannelScript, shootSetScript, toonInkScript, walkersChannelScript, carsChannelScript, walkModeScript, waterMeshScript, liquidMeshScript, shallowsChannelScript, seawayChannelScript, jetChannelScript, aquaPatchScript, wetSandScript, softGroundScript, snowPrintsScript,
  rigPreviewChannelScript, drawLayersScript, drawLayerGroup,
  strokeOverlayChannelScript, versusChannelScript, brawlChannelScript, boardChannelScript, meetChannelScript, courtChannelScript, turnsChannelScript, pitchChannelScript, holoChannelScript, match3ChannelScript, inningsChannelScript, broadcastScreenScript, missionChannelScript, briefingChannelScript, lessonChannelScript, seatLobbyScript, speedFxScript, damageRingChannelScript,
} from './channels/index.js';
import { readFlow, flowChannelScript } from './channels/flow.js';
import { hubDiscSource } from './channels/hub-disc.js';
import { readBeacons, beaconsChannelScript } from './channels/beacons.js';
import { xrModeScript, xrConfig } from './channels/xr.js';
import { resampleScript } from './channels/resample.js';
import { readCreases, creasesChannelScript } from './channels/creases.js';
import { readLiveShadows, readOcclusion } from './live-light.js';
import { statusElements, transitKinds } from './channels/status-channel.js';
import { streamChannelScript } from './channels/stream.js';
import { scienceChannelScript } from './channels/science.js';
import { collectBlendLayers, blendLayerScript } from './channels/blend-layer.js';
import { terrainChannelScript } from './channels/terrain-lod.js';
import { pageLight, shadowToLight, skyEnv, BLOOM_LEVELS } from './page-light.js';
import { collectHotFaces, hotFacesScript } from './channels/hot-faces.js';
import { hydraulicsScript } from './channels/hydraulics.js';
import { flamesScript } from './channels/flames.js';
import { pixelLensBlock } from './pixel-lens.js';
import { crystalChannelScript } from './channels/crystal.js';
import { resolveAquaLook } from '../materials/aqua-look.js';
import { metalChannelScript, metalChannelInputs } from './channels/metal.js';
import { crystalPrintsFor, crystalLivePrints, crystalGlowPools, crystalSun } from './crystal-prints.js';
import { crystalLightChannelScript } from './channels/crystal-light.js';
import { doorsChannelScript } from './channels/doors.js';
import { memoryScript } from './channels/material-memory.js';
import { worldTaijiScript } from './channels/world-taiji.js';
import { sceneryWakeScript } from './channels/scenery-wake.js';
import { stageSwayScript } from './channels/stage-sway.js';
import { ambientScript } from './channels/ambient.js';
import { stageFlickerScript } from './channels/stage-flicker.js';
import { screensScript } from './channels/screens.js';
import { motesScript } from './channels/motes.js';
import { shaftsScript } from './channels/shafts.js';
import { faunaScript } from './channels/fauna.js';
import { faunaPetScript } from './channels/fauna-pet.js';
import { mountRideScript } from './channels/mount-ride.js';
import { cabPoolScript } from './channels/cab-pool.js';
import { carPaintScript } from './channels/car-paint.js';
import { mapScript } from './channels/map-channel.js';
import { bagScript } from './channels/bag-channel.js';
import { treesScript } from './channels/trees-channel.js';
import { phoneScript } from './channels/phone-channel.js';
import { guideManaScript } from './channels/guide-mana.js';
import { manaUiSource } from '../../mana-ui/kernel.js';
import { manaCss } from '../../mana-ui/css.js';
import { themeCss } from '../../mana-ui/theme.js';
import { wetRoadScript } from './channels/wet-road.js';
import { weatherScript, weatherForces } from './channels/weather.js';
import { toneScript } from './channels/tone.js';
import { formLandScript } from './channels/form-land.js';
import { viewConeScript } from './channels/view-cone.js';
import { formSkyScript, formSkyInput } from './channels/form-sky.js';
import { farStructuresScript } from './channels/far-structures.js';
import { manaHudScript } from './channels/mana-hud.js';
import { withScreenKeys } from '../game/screen-keys.js';
import { atmosphereScript, atmosphereEarlyScript } from './channels/atmosphere.js';
import { seaScript, seaEarlyScript } from './channels/sea.js';
import { marineScript } from './channels/marine.js';
import { framePassScript } from './channels/frame-pass.js';
import { CITY_CONE, CITY_CONE_TILE, cityConeRule } from './channels/city-cone.js';
import { fabricScript } from './channels/fabric.js';
import { leafReliefScript } from './channels/leaf-relief.js';
import { formScript, FORM_PAGE } from './channels/form.js';
import { mapDecorScript } from './channels/map-decor.js';
import { stageGrassScript } from './channels/stage-grass.js';
import { fireChannelScript } from './channels/fire.js';
import { crystalRigFor } from './crystal-rig.js';
import { shineOptics } from '../polygonizer/crystal-shine.js';
import { fxDay } from './effect-light.js';
import { bodiesWanted } from './effect-rim.js';
import { triggersIn } from '../worlds/controllable/trigger.js';
const hexRgb255 = (h) => (typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null);

// a cue (or a scene's beat) that walks finding its way (a walk's `find`): the page's route-finder opted in
// (worlds/controllable/route-find.js); a world with none emits not a byte of it
// (a body carried, a cue's glide: worlds/controllable/glide.js)
const glides = (ev) => { const seen = (x) => (Array.isArray(x) ? x.some(seen) : !!x && typeof x === 'object' && (x.op === 'glide' || x.op === 'pin' || Object.values(x).some(seen))); return seen(ev.reactions) || seen(ev.sequences); };
const walksFinding = (ev) => { const seen = (x) => (Array.isArray(x) ? x.some(seen) : !!x && typeof x === 'object' && ((x.op === 'walk' && x.find === true) || Object.values(x).some(seen))); return seen(ev.reactions) || seen(ev.sequences); };

// horizontal fov (deg) + aspect → vertical fov (deg) for THREE.PerspectiveCamera
export function verticalFov(hFovDeg, aspect) {
  const h = (hFovDeg || 60) * Math.PI / 180;
  const v = 2 * Math.atan(Math.tan(h / 2) / (aspect || 1));
  return v * 180 / Math.PI;
}

/**
 * Emit a traversable three.js World page.
 * @param {object} payload  { faces, cameras, viewBox, title, bg, sky, glow }
 *   glow: object-glow halos for emissive-fixture faces (the World's counterpart to the
 *   CSS path's box-shadow). `true` (default) | `false` | `{ opacity, scale }`. No-op for
 *   scenes without `glow`-tagged faces (e.g. day scenes — the sun ships `fixture:false`).
 */
// A full-screen RAYMARCHER World: a fragment shader (e.g. a GR geodesic integrator for a black hole)
// rendered on a screen quad, with the orbit camera's position + basis fed in as uniforms each frame so
// the shader casts rays from wherever the user has dragged the camera. A separate, minimal emitter —
// the mesh pipeline (groups, picks, channels) is irrelevant here. Reuses the importmap + .moj-readout.
export function emitRaymarchWorld({ frag, customUniforms = {}, dataTextures = {}, cameraStart = [0, 3, 17], target = [0, 0, 0], fov = 46, readout = [], steps = [], viewBox = { width: 1120, height: 780 }, title = 'mojulo world', bg = '#01010a', inline = false, cdn = false, pixelRatioCap = 1.5, minDistance = 3 } = {}) {
  const W = viewBox.width, H = viewBox.height;
  const importmap = cdn ? CDN_IMPORTMAP : inline ? inlineImportmap() : VENDOR_IMPORTMAP;
  const cu = Object.entries(customUniforms).map(([k, v]) => `${k}:{value:${Array.isArray(v) ? `new THREE.Vector3(${v.join(',')})` : (+v)}}`).join(',');
  // Float RGBA data textures (e.g. the effects-layer box field / grid index) built in-page from
  // baked arrays. Nearest-filtered, no mips — they are lookup tables, not images.
  const td = Object.entries(dataTextures).map(([k, t]) =>
    `${k}:{value:(()=>{const tx=new THREE.DataTexture(new Float32Array(${safeJson(t.data)}),${t.width},${t.height},THREE.RGBAFormat,THREE.FloatType);tx.minFilter=THREE.NearestFilter;tx.magFilter=THREE.NearestFilter;tx.needsUpdate=true;return tx;})()}`,
  ).join(',');
  const extras = [cu, td].filter(Boolean).join(',');
  const VERT = 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }';
  // Optional STEPPER (gallery): a prev/next bar that swaps the shader's uniforms + readout between a
  // list of presets — one model per step (e.g. a planet gallery). Same shader, different uniform sets.
  const hasSteps = Array.isArray(steps) && steps.length > 0;
  const roHtml = hasSteps
    ? `<div class="moj-stepper"><button id="mojPrev">◀</button><span id="mojLbl"></span><button id="mojNext">▶</button></div><div class="moj-readout" id="mojRo"></div>`
    : ((Array.isArray(readout) && readout.length) ? `<div class="moj-readout">${readout.map((s, i) => i === 0 ? `<b>${s}</b>` : `<span>${s}</span>`).join('')}</div>` : '');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title>
<style>
  :root{color-scheme:dark} body{margin:0;background:${bg};color:#cfe3ff;font:13px/1.4 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center}
  #wrap{position:relative;width:${W}px;height:${H}px;max-width:100%;aspect-ratio:${W} / ${H};overflow:hidden}
  #wrap .mana-root{position:absolute}
  canvas{display:block;width:100%;height:100%}
  .hint{position:absolute;right:8px;bottom:8px;color:#6f86ad;font-size:11px;user-select:none}
  .moj-readout{position:absolute;left:8px;bottom:8px;background:rgba(4,7,16,.74);border:1px solid #24324a;border-radius:6px;padding:7px 10px;font-size:12px;color:#cfe3ff;display:flex;flex-direction:column;gap:2px;pointer-events:none;z-index:4;max-width:60%}
  .moj-readout b{color:#fff;margin-bottom:2px}
  .moj-stepper{position:absolute;left:50%;top:8px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;background:rgba(4,7,16,.78);border:1px solid #24324a;border-radius:8px;padding:5px 10px;font-size:13px;color:#cfe3ff;z-index:5}
  .moj-stepper button{color:#9cc4ff;background:rgba(11,18,32,.6);border:1px solid #24324a;border-radius:5px;padding:3px 10px;cursor:pointer;font:inherit}
  .moj-stepper span{min-width:128px;text-align:center;font-variant-numeric:tabular-nums}
</style></head><body>
  <div id="wrap"><canvas id="c"></canvas>${roHtml}<div class="hint">drag to orbit · scroll to zoom</div></div>
<script type="importmap">${importmap}</script>
<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const wrap = document.getElementById('wrap'), canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ${pixelRatioCap}));   // lower cap ⇒ fewer rays/frame (raymarch cost is per-pixel)
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(${fov}, ${W / H}, 0.1, 2000);
cam.position.set(${cameraStart[0]}, ${cameraStart[1]}, ${cameraStart[2]});
const controls = new OrbitControls(cam, canvas);
controls.target.set(${target[0]}, ${target[1]}, ${target[2]});
controls.enableDamping = true; controls.minDistance = ${minDistance}; controls.maxDistance = 120; controls.update();
const uniforms = { uCamPos:{value:new THREE.Vector3()}, uCamBasis:{value:new THREE.Matrix3()}, uRes:{value:new THREE.Vector2()}, uTime:{value:0}, uFov:{value:${fov} * Math.PI / 180}, ${extras} };
const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: ${safeJson(VERT)}, fragmentShader: ${safeJson(frag)} });
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
const STEPS = ${hasSteps ? safeJson(steps) : '[]'};
if (STEPS.length) {
  const roEl = document.getElementById('mojRo'), lblEl = document.getElementById('mojLbl');
  let si = 0;
  const applyStep = (i) => {
    si = ((i % STEPS.length) + STEPS.length) % STEPS.length;
    const u = STEPS[si].uniforms || {};
    for (const k in u) { if (!uniforms[k]) continue; const v = u[k]; if (Array.isArray(v)) uniforms[k].value.set(v[0], v[1], v[2]); else uniforms[k].value = v; }
    const r = STEPS[si].readout || [];
    roEl.innerHTML = r.map((s, j) => j === 0 ? '<b>' + s + '</b>' : '<span>' + s + '</span>').join('');
    lblEl.textContent = (si + 1) + ' / ' + STEPS.length + '  ·  ' + (STEPS[si].label || '');
  };
  document.getElementById('mojPrev').onclick = () => applyStep(si - 1);
  document.getElementById('mojNext').onclick = () => applyStep(si + 1);
  window.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') applyStep(si - 1); else if (e.key === 'ArrowRight') applyStep(si + 1); });
  applyStep(0);
}
const blitCam = new THREE.Camera();
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
function resize(){ const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); const dpr = renderer.getPixelRatio(); uniforms.uRes.value.set(w * dpr, h * dpr); }
window.addEventListener('resize', resize); resize();
renderer.setAnimationLoop((t) => {
  controls.update();
  cam.getWorldDirection(_f);
  _r.crossVectors(_f, cam.up).normalize();
  _u.crossVectors(_r, _f).normalize();
  uniforms.uCamBasis.value.set(_r.x, _u.x, _f.x, _r.y, _u.y, _f.y, _r.z, _u.z, _f.z);   // columns = right, up, forward
  uniforms.uCamPos.value.copy(cam.position);
  uniforms.uTime.value = t / 1000;
  renderer.render(scene, blitCam);
});
</script>
</body></html>`;
}


// decollideFaces over every face EXCEPT those in a bound-mesh render group (`mesh:` prefix); the
// exempt faces keep their place in the list so downstream grouping is untouched. With no bound
// mesh present this is exactly decollideFaces(faces).
export function decollideExceptBound(faces) {
  const idx = [];
  const sub = [];
  faces.forEach((f, i) => { if (!(f && typeof f.group === 'string' && f.group.startsWith('mesh:'))) { idx.push(i); sub.push(f); } });
  if (sub.length === faces.length) return decollideFaces(faces);
  const out = faces.slice();
  const lifted = decollideFaces(sub);
  idx.forEach((i, k) => { out[i] = lifted[k]; });
  return out;
}

// `pack` (opt-in, a stage's page): a textured sub-mesh welded — corners equal in position, uv and colour shared through an
// index (a quad sends 4 vertices, not 6) — and its baked colour sent as 8-bit sRGB, decoded in-page back to linear
// (the display is 8-bit sRGB, so the picture is the same). Absent ⇒ every page is byte-identical.
const toSrgb8 = (c) => { const v = Math.min(1, Math.max(0, c)); return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255); };
// a plain group's corners as a packed page carries them (pack: true): its positions on a uint16 grid over its own bounds
// (a step of a few millimetres on a level), its colours as sRGB bytes (packTex's): the page decodes both to the same
// Float32Arrays, the same triangles in the same order, so nothing that reads a group's mesh sees a difference but the
// grain. A colour in [0, 1] comes back within one sRGB step; a position within half a step of the grid.
function packGroupArrays(gm) {
  const P = gm.positions, n = P.length / 3, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < mn[a]) mn[a] = P[i]; if (P[i] > mx[a]) mx[a] = P[i]; }
  if (!n) return { pos: b64(P), col: b64(gm.colors) };
  const o = mn.map((v) => Number(v.toPrecision(9))), s = mx.map((v, a) => Number((((v - o[a]) / 65535) || 0).toPrecision(9)));
  const q = new Uint16Array(P.length);
  for (let i = 0; i < P.length; i++) { const a = i % 3; const v = s[a] ? Math.round((P[i] - o[a]) / s[a]) : 0; q[i] = v < 0 ? 0 : v > 65535 ? 65535 : v; }
  const c = new Uint8Array(gm.colors.length);
  for (let i = 0; i < c.length; i++) c[i] = toSrgb8(gm.colors[i]);
  return { q: b64(q), o, s, c8: b64(c) };
}
/** A repeat's template packed compact: `q` its positions as Int16 steps over its own box (`qb`: the box's least corner
 *  and a step's size on each axis), `c8` its colours as sRGB bytes (packGroupArrays's way, for a repeat). */
function compactRepeat(gm) {
  const P = gm.positions, n = P.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  // (the box and the step said to nine figures, and the steps taken from what is said: the page reads the same numbers)
  for (let k = 0; k < 3; k++) lo[k] = n ? Number(lo[k].toPrecision(9)) : 0;
  const step = lo.map((v, k) => (n && hi[k] > v ? Number(((hi[k] - v) / 65535).toPrecision(9)) : 1)), q = new Int16Array(P.length), c = new Uint8Array(gm.colors.length);
  for (let i = 0; i < P.length; i++) { const k = i % 3; q[i] = Math.max(0, Math.min(65535, Math.round((P[i] - lo[k]) / step[k]))) - 32768; }
  for (let i = 0; i < c.length; i++) c[i] = toSrgb8(gm.colors[i]);
  return { q: b64(q), qb: [...lo, ...step], c8: b64(c) };
}
function packTex(g, suns = null, lits = null) {
  const n = g.positions.length / 3, seen = new Map(), pos = [], uv = [], col = [], idx = [], sun = suns ? [] : null, lit = lits ? [] : null;
  for (let i = 0; i < n; i++) {
    const p = [g.positions[3 * i], g.positions[3 * i + 1], g.positions[3 * i + 2]], q = [g.uvs[2 * i], g.uvs[2 * i + 1]];
    const c = [toSrgb8(g.colors[3 * i]), toSrgb8(g.colors[3 * i + 1]), toSrgb8(g.colors[3 * i + 2])];
    // (a vertex's sun share, the live light's, welds with it: two corners that differ in it stay two)
    const k = `${Math.fround(p[0])},${Math.fround(p[1])},${Math.fround(p[2])},${Math.fround(q[0])},${Math.fround(q[1])},${c}${sun ? `,${Math.fround(suns[i])}` : ''}${lit ? `,${Math.fround(lits[3 * i])},${Math.fround(lits[3 * i + 1])},${Math.fround(lits[3 * i + 2])}` : ''}`;
    let v = seen.get(k);
    if (v === undefined) { v = pos.length / 3; seen.set(k, v); pos.push(...p); uv.push(...q); col.push(...c); if (sun) sun.push(suns[i]); if (lit) lit.push(lits[3 * i], lits[3 * i + 1], lits[3 * i + 2]); }
    idx.push(v);
  }
  const wide = pos.length / 3 > 65535;
  return { pos: b64(new Float32Array(pos)), uv: b64(new Float32Array(uv)), c8: b64(new Uint8Array(col)), idx: b64(wide ? new Uint32Array(idx) : new Uint16Array(idx)), ...(wide ? { wide: true } : {}), ...(sun ? { sun: b64(new Float32Array(sun)) } : {}), ...(lit ? { lt: b64(new Float32Array(lit)) } : {}) };
}

// THE SCREEN'S ZONES (game/screen.js): a game made for a screen lays its level UI out once, by the page's
// data-screen / data-orientation, never per game: the HUD's corners clear of the notch and the home bar, its bottom
// slots lifted over the touch pad (--thumb, --thumb-c: set by the touch layer while it shows, 0 otherwise), and on an
// upright screen the banner sized to the width, the battle bar stacked, its line above it.
const SCREEN_ZONES_CSS = [
  '  #wrap{--thumb:0px;--thumb-c:0px}',
  '  html[data-screen] .moj-hud-top-left{left:calc(12px + var(--safe-l));top:calc(12px + var(--safe-t))}',
  '  html[data-screen] .moj-hud-top-right{right:calc(12px + var(--safe-r));top:calc(12px + var(--safe-t))}',
  '  html[data-screen] .moj-hud-top{top:calc(12px + var(--safe-t))}',
  '  html[data-screen] .moj-hud-bottom-left{left:calc(12px + var(--safe-l));bottom:calc(12px + var(--safe-b) + var(--thumb))}',
  '  html[data-screen] .moj-hud-bottom-right{right:calc(12px + var(--safe-r));bottom:calc(12px + var(--safe-b) + var(--thumb))}',
  '  html[data-screen] .moj-hud-bottom{bottom:calc(12px + var(--safe-b) + var(--thumb-c));max-width:calc(100% - 24px)}',
  '  html[data-screen] .moj-quest-toast{top:calc(16px + var(--safe-t))}',
  '  html[data-orientation=portrait] .moj-hud-top{max-width:calc(100% - 24px)}',
  '  html[data-orientation=portrait] .moj-w-banner{font-size:clamp(18px,7vw,34px);letter-spacing:1px;padding:8px 16px;white-space:normal;text-align:center}',
  '  html[data-orientation=portrait] .moj-w-legend{white-space:normal;text-align:center}',
].join('\n');

/** a page whose seats join by lobby (soul.join=lobby): a pilotable world with seats that say so */
const hasControllableSeatsLobby = (seats, entities) => !!seats && seats.join === 'lobby' && Array.isArray(seats.bodies) && (seats.bodies.length > 0 || (!!seats.crew && Object.keys(seats.crew).length > 0) || !!seats.turns) && Array.isArray(entities) && entities.some((e) => e && e.pilotable);

export function emitThreeWorld({ houseLighting = false, particleStyle = null, industrialSites = [], gForce = false, industrialMask = null, mapDecor = null, cityMap = null, bagUi = null, phoneUi = null, jobStops = null, fixSites = null, operate = null, faces = [], cameras = [], viewBox = { width: 1120, height: 780 }, title = 'mojulo world', bg = '#0e1014', inline = false, cdn = false, glow = true, light = null, sky = null, textures = {}, surfaceFields = null, wireframe = false, walk = false, spin = false, reviewFrame = null, hud = true, chrome = true, picks = [], tracers = [], planets = [], movers = [], comets = [], fields = [], surfaces = [], heatSpheres = [], starSurfaces = [], buildups = [], transports = [], deforms = [], raymarch = null, decollide = true, capture = false, signs = [], physics = null, actions = [], entities = [], camera = null, pilot = null, spectate = null, seats = null, ai = null, colliders = null, breakables = null, breakPieces = null, loose = null, heave = null, drivers = null, rupa = null, hangar = null, match = null, shadows = null, smoke = null, wreckExplodes = null, tutorial = null, aiDifficulty = null, lock = null, commander = null, figures = {}, events = null, fog = null, ao = null, repeats = [], splats = [], audio = null, fx = null, effects = [], spriteSfx = [], marks = [], driveSurface = null, shoot = null, game = null, backdrop = null, walkers = [], cars = [], carMeshes = {}, signals = null, trafficLanes = null, trafficConstants = null, flow = null, beacons = null, xr = null, toon = null, stream = null, haze = null, strokeOverlay = null, terrain = null, crystalLight = null, fire = null, metersPerUnit = null, cutouts = null, doors = null, items = null, shallows = null, wetSand = null, softGround = null, jets = null, jetLight = null, sway = null, flicker = null, motes = null, shafts = null, wetRoad = null, taijiFields = undefined, weather = null, tone = null, liveGrass = null, pack = false, soft = null, pixel = null , versus = null, brawl = null, earthMatter = null, vertexContrast = null, board = null, screen = null, runner = null, roll = null, manaHud = null, courseTouch = null, mission = null, damageRing = null, briefing = null, science = null, hazeHeight = null, snowPrints = null, fauna = null, fabric = null, resample = null, creases = null, occlusion = null, lightTier = null, finish = null, hydraulics = null, flames = null, roofs = null, meet = null, court = null, turns = null, pitch = null, holo = null, match3 = null, innings = null, form = null, broadcasts = null, cone = null, formSky = null, air = null, sea = null, marine = null, soften = null, seaway = null, captureSize = null, tempo = null, keying = null, styleMeter = null, grade = null, leaves = null, knock = null, guide = null, tour = null, sync = false, footless = null, veils = null, density = null, radarMap = null, anchors = null, barriers = null, kibble = null, lesson = null, speedfx = null, heldGates = null, trees = null, explored = null, ambient = null, comms = null, calls = null, finds = null, plumes = null, shipSea = null, screens = null, near = null } = {}) {
  if (!capture) {
    const event = [meet, court, pitch, holo].find(channel => channel?.programme);
    if (event) return emitWorldProgramme(event);
  }
  // SCREEN KEYS (game/screen-keys.js): a level made for a screen never asks for a key a thumb cannot press: each key it
  // listens for that the virtual pad has no control for (its own inputs, the journal, the library, the party menu) gets a
  // button in its HUD, drawn only on a touch screen. A level with no screen, or no such key, is as it was
  if (screen && events) events = withScreenKeys(events);
  if (board && !capture) walk = false;   // a board owns the keys and the view: no walking over it
  // (a room in the form render, channels/form.js: its faces' baked light rides each mesh as `aLit`; none, none packed)
  // THE PAGE'S LIGHT, one record (scene/page-light.js): every channel below that shades or casts reads its sun from it
  const PL = pageLight({ light, form, sky, houseLighting });
  // (on a page the form render draws the record is the page's own, `__LIGHT`, and the machine gate's probe,
  // `window.__mojSun`; a page without it carries neither: its channels' own arguments are the record's numbers)
  const sunProbe = form ? `\nconst __LIGHT = window.__mojSun = ${safeJson({ toLight: PL.toLight.map((v) => +(+v).toFixed(6)), from: PL.from, indoor: PL.indoor, ...(PL.sun ? { sun: PL.sun } : {}), ...(PL.ambient ? { ambient: PL.ambient } : {}) })};\n` : '';
  const litPack = !!(form && ((form.room && Array.isArray(form.room.lights)) || (form.town && Array.isArray(form.town.lights))));
  // a terrain world meshes its own ground in the page; the baked world faces it carries for exporters are not drawn
  if (terrain && terrain.K) faces = faces.filter((f) => f.group !== 'terrain-bake');
  // backdrop (opt-in, pure presentation): a page-background IMAGE behind a TRANSPARENT canvas
  // — the world's solids composite over the photo (the hangar-bay read). Re-guarded so a
  // hand-poked value can never break out of the CSS url() context; absent → byte-identical.
  const backdropUrl = typeof backdrop === 'string' && backdrop.trim() && !/["'()\s\\]/.test(backdrop.trim()) ? backdrop.trim() : null;
  // effects-layer fog overlay (effects-occluder.js): a transparent volumetric pass composited over
  // the rasterized world. `fog` = { frag, customUniforms, dataTextures }. Built as a fullscreen quad
  // added to the scene with depthTest off + premultiplied blending, so three's transparent pass
  // draws it last over the mesh; an onBeforeRender hook feeds it the live camera each frame.
  // A raymarch overlay LAYER is { frag, customUniforms, dataTextures } — the fog effect is the
  // first, and `effects[]` stacks more (glow / wisps) over the same
  // world. overlayExtras builds the per-layer uniform declarations (custom scalars/vec3s + data
  // textures) shared by fog and every effect layer, so all overlays speak one shape.
  const overlayExtras = (layer) => {
    const cu = Object.entries(layer.customUniforms || {}).map(([k, v]) => `${k}:{value:${Array.isArray(v) ? `new THREE.Vector3(${v.join(',')})` : (+v)}}`).join(',');
    const td = Object.entries(layer.dataTextures || {}).map(([k, t]) =>
      `${k}:{value:(()=>{const tx=new THREE.DataTexture(new Float32Array(${safeJson(t.data)}),${t.width},${t.height},THREE.RGBAFormat,THREE.FloatType);tx.minFilter=THREE.NearestFilter;tx.magFilter=THREE.NearestFilter;tx.needsUpdate=true;return tx;})()}`,
    ).join(',');
    return [cu, td].filter(Boolean).join(',');
  };
  const fogExtras = fog ? overlayExtras(fog) : '';
  // fog depthClip: when the composed fog asks for a scene-depth stop,
  // every render is preceded by a depth prepass ('__fogPrepass(); ' spliced before the render
  // calls). Absent → fogPre is '' and every emitted page stays byte-identical (char-pin safe).
  const fogPre = fog && fog.depthClip ? '__fogPrepass(); ' : '';
  // effects depthClip: an effects[] layer that asks for the scene's depth (a cloud deck that must not paint over the
  // trees in front of it) gets one shared depth prepass, spliced after fog's. No such layer → '' → byte-identical.
  const fxDepth = (Array.isArray(effects) ? effects : []).some((l) => l && l.depthClip && typeof l.frag === 'string');
  // creases (channels/creases.js): the vgl rule over the scene's depth — its mask-and-depth prepass runs first. Absent ⇒
  // null ⇒ no block, no prepass, no marks: every byte identical.
  const creasesCfg = readCreases(creases);
  // LIVE LIGHT (scene/live-light.js): `shadows.actors` (what moves casts, each frame) and `shadows.hour` (the static
  // world's own map, drawn when the hour changes), the cast channel's split; with either, a baked sun's per-vertex share
  // (`sunShare` on the faces) rides each group as `aSun`. Absent ⇒ null ⇒ no share packed, the cast block as it was
  // INDOORS (a world that declares itself an interior, `sky.preset 'interior'`: its bake has no sun) the hour is dropped,
  // since there is no sun for it to move (a page asking only for it is the page without it), and the actors' shadow is a
  // contact blob from below (channels/cast-shadows.js), not a shadow off an outdoor sun under a roof
  const liveAsked = readLiveShadows(shadows), liveIndoor = !!(liveAsked && sky && sky.preset === 'interior' && !(form && form.room && form.room.sun && form.room.sun.live));   // (a room under a live sun, era/stage.js `daylight`, has an hour as a land has)
  const liveShadows = liveIndoor ? (liveAsked.actors ? { actors: true, hour: false } : null) : liveAsked;
  // OCCLUSION (scene/live-light.js, on the creases' prepass: channels/creases.js): live contact occlusion. With creases
  // or alone, one prepass a frame. Absent ⇒ null ⇒ the creases' block as it was, or none
  const occlusionCfg = readOcclusion(occlusion);
  // a group's (or a repeat's) class in the crease mask: angular if any face is, else land if any face is, else none
  const creaseOf = (fs) => (fs.some((f) => f && !f.organic) ? true : fs.some((f) => f && f.organic === 'land') ? 'land' : null);
  // (the live light's hour pass goes first: it arms the static map for the next render, whichever that is)
  // THE TALK FACES (channels/talk-face.js): a level whose scenes speak through its mana-ui HUD's talk box, and whose
  // speakers have bodies, draws whoever speaks live in the box's face, before each render
  const talkFaces = !capture && !!manaHud && !!events && Array.isArray(events.scenes) && events.scenes.length > 0 && Array.isArray(entities) && entities.length > 0;
  const prePass = (talkFaces ? 'if (window.__mojTalkFace) window.__mojTalkFace(); ' : '') + (liveShadows ? '__mojHourPass(); ' : '') + (form && form.room && form.room.reflect && form.room.reflect.probe ? '__mojForm.capture(); ' : '') + (form && form.room && form.room.reflect && form.room.reflect.pools && form.room.reflect.pools.length ? '__mojForm.feet(); ' : '') + (creasesCfg || occlusionCfg ? '__creasePrepass(); ' : '') + fogPre + (fxDepth ? '__fxPrepass(); ' : '');
  // effects[] — additional stacked overlay layers beside fog. Each gets its own fullscreen quad,
  // camera-fed onBeforeRender, and a renderOrder above fog so they composite last. Deterministic
  // under camera bakes because frame() now pins __mojClock (U3). Absent ⇒ no bytes.
  const effectsList = Array.isArray(effects) ? effects.filter((e) => e && typeof e.frag === 'string') : [];
  // a liquid sheet (aqua look) animates its ripples off __mojClock, so camera captures pin it like an overlay
  // (the first liquid face's kind is the page's look; an unknown kind leaves the faces on the plain sheet)
  const liquidFace = faces.find((f) => f && f.water && f.liquid);
  const liquidLook = liquidFace ? resolveAquaLook(liquidFace.liquid, { sky, bg, unit: liquidFace.liquid.unit }) : null;
  const hasLiquid = !!liquidLook;
  // shallows (materials/shallows.js): pools and ponds with a simulated, touchable surface. Absent ⇒ no bytes.
  const shallowBodies = shallows && Array.isArray(shallows.bodies) ? shallows.bodies.filter((b) => b && b.grid) : [];
  // (the world's weather is clocked too: a camera capture pins the clock for it, so a baked sky is reproducible)
  const hasOverlay = !!fog || effectsList.length > 0 || hasLiquid || shallowBodies.length > 0 || !!(weather && weather.weather);
  // Raymarch mode (black-hole-view): a full-screen GR geodesic fragment shader replaces the mesh
  // pipeline entirely. The mesh channels can't bend light; this can. Same /world funnel.
  if (raymarch && raymarch.frag) return emitRaymarchWorld({ ...raymarch, viewBox, title, bg, inline, cdn });
  const W = viewBox.width, H = viewBox.height;
  const aspect = W / H;
  // `captureSize` (a capture page only; the visual gate's, scene/visual-gate.js): the canvas at exactly { width, height }
  // pixels, from the page's first layout, in place of the viewBox's letterboxed studio size (and over a screen's fit),
  // so a pose framed by the capture bridge is the pose an engine frames at that size. Absent, or without `capture`: no
  // bytes.
  const capSize = capture && captureSize && Number.isInteger(captureSize.width) && Number.isInteger(captureSize.height) && captureSize.width > 0 && captureSize.height > 0 ? captureSize : null;
  const captureCss = capSize ? `  #wrap{width:${capSize.width}px!important;height:${capSize.height}px!important;max-width:none!important;aspect-ratio:auto!important;flex:none!important}
  html,body{overflow:hidden}body{margin:0;align-items:flex-start!important;justify-content:flex-start!important}
` : '';
  const importmap = cdn ? CDN_IMPORTMAP : inline ? inlineImportmap() : VENDOR_IMPORTMAP;
  // `light` lets facade frame-bars self-shade their return cheeks (concrete/brick mass);
  // null is safe — the realizer falls back to a fixed asymmetry.
  // Water faces are pulled out up front: they render in their own translucent pass (per-vertex
  // alpha), never in the opaque mesh. They're plain quads, so they skip surface-card expansion.
  const waterRaw = faces.filter((f) => f && f.water);
  // Blend faces (opt-in, the two-tile vertex blend: a second tile faded in per corner) likewise draw in their own
  // translucent pass (channels/blend-layer.js). None → [] and every other path is unchanged.
  const blendLayers = collectBlendLayers(faces);
  // De-collide ONCE over the whole opaque face set (z-fight fix). Done here — not inside each
  // group's bake — so coincident faces that land in DIFFERENT render groups (separate draw calls,
  // the worst z-fight case) are also lifted apart. Groups below then bake with decollide:false.
  const expanded0 = expandSurfaceCards(faces.filter((f) => !(f && (f.water || f.blend))), { light });
  // Bound DCC meshes (`mesh:<name>` groups, the meshRef bind-back door) are EXEMPT: they arrive
  // already resolved, and a DCC re-triangulates every cap as a fan of large overlapping triangles,
  // which the overlap-ordinal lift (scaled by face size) stacks into a millimetre-scale float —
  // a GI-baked walkman's lid cap floated through its proud control plate. Worlds without a bound
  // mesh take the unchanged path, so their emission stays byte-identical.
  const expanded1 = decollide ? decollideExceptBound(expanded0) : expanded0;
  // Instanced repeats (renderer-ladder P4): repeats = [{ template: faces[], transforms:
  // [{ pos, rotZ?, scale?, tint? }], group? }]. Templates are expanded HERE, before the AO
  // bake, so (a) the bake can ingest their instance-transformed phantoms as casters and
  // (b) the packing pass below reuses the same expansion.
  const repEntries = (Array.isArray(repeats) ? repeats : [])
    // (a POOL, `pool`: a template the flow channel instances, drawn where it is parked too or nowhere else)
    .filter((r) => r && Array.isArray(r.template) && r.template.length && Array.isArray(r.transforms) && (r.transforms.length || typeof r.pool === 'string'))
    .map((r) => ({ r, tpl: expandSurfaceCards(r.template, { light }) }));
  const aoOpts = ao ? (typeof ao === 'object' ? ao : {}) : null;
  // Baked ambient occlusion (effects/ao-bake.js, opted in via the payload's `ao` setting). Runs
  // HERE — after card expansion and de-collision — so facade sub-faces exist and the final corner
  // positions are sampled. Adds per-corner `vao` multipliers that faceListToMesh folds into the
  // vertex colours below; the .glb export applies the same pass at the same seam.
  // AO × instancing (renderer-convergence 1a, CAST): each repeat entry's solid template faces,
  // transformed per instance, join the bake as occluder-only phantoms — a tree canopy darkens
  // the terrain under every instance without the phantoms ever entering the render payload.
  const aoPhantoms = aoOpts && repEntries.length
    ? repEntries.flatMap(({ r, tpl }) => (r.occlude === false ? [] : instanceOccluderFaces(tpl, r.transforms)))   // (a repeat that says `occlude: false`, a parked car, a window, darkens nothing)
    : [];
  const expanded2 = aoOpts
    ? bakeAmbientOcclusion(expanded1, aoPhantoms.length ? { ...aoOpts, extraOccluders: aoPhantoms } : aoOpts)
    : expanded1;
  // the geocube's vertex contrast (era/vertex-contrast.js), right after the AO bake whose `vao` it folds in
  const expanded = vertexContrast ? contrastFaces(expanded2, vertexContrast) : expanded2;
  const mesh = faceListToMesh(expanded, { decollide: false }); // global bound for the camera-framing fallback

  // Pack each repeat template ONCE (transforms ride as flat arrays; the page lowers each entry
  // to a THREE.InstancedMesh — a 500-tree block ships one tree). Instances join `solids`, so
  // walk collision, pick occlusion, and the wireframe toggle treat them as world geometry.
  // AO × instancing (1a, RECEIVE — two approximate levels, per-vertex AO being impossible
  // inside one shared InstancedMesh geometry):
  //   • template self-AO: the template bakes against ITSELF, so its own creases/undersides
  //     darken identically in every instance;
  //   • per-instance ambient: one sampleAmbientAt sample per instance (at mid-height) against
  //     the world's own faces, folded into the instanceColor tint — a tree hemmed in by towers
  //     reads dimmer than one in the open. Blind to other instances by design.
  const packed0 = repEntries
    .map(({ r }, i) => ({ r, i }))
    .map(({ r, i }) => {
      const tpl0 = aoOpts ? bakeAmbientOcclusion(repEntries[i].tpl, aoOpts) : repEntries[i].tpl;
      const tplFaces = vertexContrast ? contrastFaces(tpl0, vertexContrast) : tpl0;
      const gm = faceListToMesh(tplFaces);
      // (a template all of whose faces are textured — a gritty crown's leaves, its bark — still draws: its textured
      // instances below)
      return gm.positions.length || Object.keys(gm.textureGroups || {}).length ? { r, gm, i } : null;
    })
    .filter(Boolean);
  let ambAll = null;
  if (aoOpts && packed0.length) {
    const pts = packed0.flatMap(({ r, gm }) => r.transforms.map((t) => {
      const p = t.pos || [0, 0, 0];
      const s = Number.isFinite(t.scale) ? t.scale : 1;
      return [p[0], p[1], p[2] + gm.radius * s * 0.5];
    }));
    ambAll = sampleAmbientAt(expanded1, pts, aoOpts);
  }
  let ambOff = 0;
  const packedRepeats = packed0.map(({ r, gm, i }) => {
    const amb = ambAll ? ambAll.slice(ambOff, (ambOff += r.transforms.length)) : null;
    const hasAmb = !!amb && amb.some((a) => a < 0.999);
    const hasTint = r.transforms.some((t) => Array.isArray(t.tint));
    return {
      name: r.group || `repeat:${i}`,
      // (a COMPACT template, `compact: true`, a shop's inside: its corners as 16-bit steps of its own box and its
      // colours as sRGB bytes, three eighths of the bytes; the page unpacks them to the same arrays. Absent, as before)
      ...(r.compact === true ? compactRepeat(gm) : { pos: b64(gm.positions), col: b64(gm.colors) }),
      radius: gm.radius,
      // a per-axis scale ([sx, sy, sz]: a unit box stretched to a mass) rides as three more numbers; a uniform one as one
      t: r.transforms.map((t) => [(t.pos || [0, 0, 0])[0], (t.pos || [0, 0, 0])[1], (t.pos || [0, 0, 0])[2], t.rotZ || 0, ...(Array.isArray(t.scale) && t.scale.length === 3 && t.scale.every(Number.isFinite) ? t.scale : [Number.isFinite(t.scale) ? t.scale : 1])]),
      // a SLOPE ([dz/dx, dz/dy], `slope`: a flat piece laid on sloped ground, a street's paint): the instance sheared to
      // lie on that plane about its own place; one a transform, 0 where none; the key absent without any
      ...(r.transforms.some((t) => Array.isArray(t.slope)) ? { sl: r.transforms.map((t) => (Array.isArray(t.slope) && t.slope.length === 2 && t.slope.every(Number.isFinite) && (t.slope[0] || t.slope[1]) ? t.slope : 0)) } : {}),
      tint: (hasTint || hasAmb)
        ? r.transforms.map((t, k) => {
          const base = Array.isArray(t.tint) ? t.tint : [1, 1, 1];
          const a = amb ? amb[k] : 1;
          return [base[0] * a, base[1] * a, base[2] * a];
        })
        : null,
      // textured template faces (a grown plant's bark or trunk): one { key, pos, uv, col, lit } per texture, drawn by
      // the textured-instances block below with the same transforms; the key is absent without them
      ...(Object.keys(gm.textureGroups || {}).length ? { tex: Object.entries(gm.textureGroups).map(([key, g]) => ({ key, pos: b64(g.positions), uv: b64(g.uvs), col: b64(g.colors), lit: !!g.lit })) } : {}),
      // (a template baked for the form render, form/sun-light.js: its corners' light and the sun's share of it ride
      // the one geometry its instances share; the keys absent without them)
      ...(litPack && gm.lits ? { lt: b64(gm.lits), ...(liveShadows && gm.suns ? { sun: b64(gm.suns) } : {}) } : {}),
      ...(creasesCfg && creaseOf(r.template) ? { crease: creaseOf(r.template) } : {}),
      // drawn only NEAR the camera (`near` world units): a street's kit and its paint, a far block needing none
      ...(Number.isFinite(r.near) && r.near > 0 ? { near: r.near } : {}),
      // (and by the view cone's rule rather than the ring, channels/city-cone.js: in, out or kit)
      ...(Number.isFinite(r.near) && r.near > 0 && ['in', 'out', 'kit'].includes(r.cone) ? { cone: r.cone } : {}),
      // (a pool's key: the flow channel's moving instances of it, channels/flow.js)
      ...(typeof r.pool === 'string' ? { pool: r.pool } : {}),
      // (a pooled car's hubs, geotown/cars.js carModel: where its spinning hubcaps stand, channels/hub-disc.js)
      ...(typeof r.pool === 'string' && Array.isArray(r.hubs) && r.hubs.length ? { hubs: r.hubs } : {}),
    };
  });
  // (what a form land draws in its place, sent not at all: the painted groups below, and the stamped plants among the
  // repeats here, a trail's trees, whose groups the form hides: the form's own grow there)
  const formDrops = form && form.land ? new Set([...(form.land.hides || []), ...(form.land.far || [])]) : null;
  if (formDrops) for (let k = packedRepeats.length - 1; k >= 0; k--) if (formDrops.has(packedRepeats[k].name)) packedRepeats.splice(k, 1);
  const hasRepLit = packedRepeats.some((r) => r.lt);
  // widen the camera-framing bound so a mostly-instanced world still frames fully
  for (const r of packedRepeats) {
    for (const t of r.t) {
      const d = Math.hypot(t[0] - mesh.center[0], t[1] - mesh.center[1], t[2] - mesh.center[2]) + r.radius * (t.length > 5 ? Math.max(t[4], t[5], t[6]) : t[4]);
      if (d > mesh.radius) mesh.radius = d;
    }
  }

  // Render groups: faces carrying a `group` (shell walls/ceiling/floor) become individually
  // toggleable sub-meshes; everything else collapses into one 'static' mesh. This is what
  // lets the World hide walls at runtime (immersive room cutaway). City/figure scenes ship
  // no `group`, so they render as a single mesh exactly as before. A hideable group needs a
  // `normal` (inward, toward room centre) on its faces to drive camera-facing auto-hide.
  const groupMap = new Map();
  // toon ink (toon-shading Phase 2): only a payload whose toon dial asks for ink packs the per-group
  // ink buffers below; a bands-only toon (or none) leaves every group byte-identical.
  const toonInk = toon && toon.ink ? (typeof toon.ink === 'object' ? toon.ink : {}) : null;
  // the resolved ink tuning, shared by the toon setup block and the controllable rig hook (4b).
  // `width` is a fraction of the largest ink geometry's bounding radius (`widthAbs` = world units).
  const toonInkCfg = toonInk ? {
    color: typeof toonInk.color === 'string' ? toonInk.color : '#101015',
    width: Number.isFinite(toonInk.width) ? toonInk.width : 0.008,
    ...(Number.isFinite(toonInk.widthAbs) ? { widthAbs: toonInk.widthAbs } : {}),
    crease: Number.isFinite(toonInk.crease) ? toonInk.crease : 35,
    // `lines: false` — the silhouette hull alone (no crease or open-boundary segments); absent ⇒ no key, same cfg
    ...(toonInk.lines === false ? { lines: false } : {}),
  } : null;
  // The ink faces come from the PRE-decollide list (expanded0): decollide lifts coplanar cap
  // triangles by different amounts, so their shared edges would never weld into one hull or
  // pass the crease census. Same grouping key as the render groups below. A face tagged `noInk`
  // (a drawn feature on a character-lit figure: an eye lens, a stroke) takes no outline, nor does
  // a face drawn `through` another (its draw layer, below).
  // DRAW LAYERS (channels/draw-layers.js): a face carrying `layer` ('hair' | 'through' | 'veil', a
  // character-lit figure's) lands in its group split by that layer (drawLayerGroup: `body:hair`…), so
  // each layer is its own mesh and its own outline hull; a face without one keeps its group.
  // METAL ON THE STATIC GROUP: a metal face with no group of its own (an edifice's facade, a roof sheet, a storefront's
  // trim, a program's part) rides 'static:metal' when plain static faces share the page, so the per-vertex metal data
  // (8 floats a vertex, faceListToMesh) is packed for the metal alone, as round-kit.js's KIT_METAL_GROUP does for the
  // city. A page with no metal face on the static group, or with nothing else on it, keeps its groups: byte-identical.
  const onStatic = (f) => f && !(f.decal === 'shadow' || f.decal === 'ink' || f.water) && drawLayerGroup(f) === STATIC_GROUP;
  const metalSplit = expanded.some((f) => onStatic(f) && f.metal) && expanded.some((f) => onStatic(f) && !f.metal);
  const renderGroup0 = (f) => (metalSplit && f.metal && drawLayerGroup(f) === STATIC_GROUP ? STATIC_METAL_GROUP : drawLayerGroup(f));
  // CREASES: an `organic` face leaves the static group for its own, which the crease mask draws as its class: a tree
  // (`organic: true`) never inked, the land (`organic: 'land'`) inked only where something built meets it. Only with
  // creases on — without them the flag is never read and the groups are as they were
  const organicGroup = (f) => (f.organic === 'land' ? STATIC_LAND_GROUP : STATIC_ORGANIC_GROUP);
  const renderGroup = creasesCfg ? (f) => (f.organic && renderGroup0(f) === STATIC_GROUP ? organicGroup(f) : renderGroup0(f)) : renderGroup0;
  const inkByGroup = new Map();
  // (`only: 'bodies'`: the bodies' parts take the ink, the world's faces none: a cel body's outline, gameworld/game-bodies.js
  // CEL_INK, never the land's)
  if (toonInk && toonInk.only !== 'bodies') {
    for (const f of expanded0) {
      if (!f || f.decal || f.water || f.studio || f.wireframe || f.glow || f.texture || f.noInk || f.layer === 'through' || (typeof f.alpha === 'number' && f.alpha < 1)) continue;
      const k = renderGroup(f);
      (inkByGroup.get(k) || inkByGroup.set(k, []).get(k)).push(f);
    }
  }
  // `decal:'shadow'` faces render ONLY in the shadow-decal pass, and `water` faces ONLY in the
  // translucent water pass below — keep both out of the opaque mesh (shadows would double as flat
  // dark patches; water needs per-vertex alpha the opaque mesh can't carry).
  const layerOf = new Map();
  for (const f of expanded) { if (f.decal === 'shadow' || f.decal === 'ink' || f.water) continue; const k = renderGroup(f); if (k !== (f.group || 'static') && k !== STATIC_METAL_GROUP && k !== STATIC_ORGANIC_GROUP && k !== STATIC_LAND_GROUP) layerOf.set(k, f.layer); (groupMap.get(k) || groupMap.set(k, []).get(k)).push(f); }
  // A FORM LAND ships one map, not two: the form render (gen-7) draws the land and its plants in place of the painted
  // groups it hides, and its far land in place of the painted far ring, so those are not sent at all (they were drawn
  // until the form was up, then hidden: a quarter of a page). Its meshes are the page's ground (a world on the page waits
  // for them: controllable landHold). Dropped here, after the bake, so what stays is lit as it was; the payload keeps
  // them for what reads faces on the server (the handoff, the seabed, measures). No form land, as it was
  if (formDrops) for (const name of formDrops) groupMap.delete(name);
  const groups = [...groupMap].map(([name, fs]) => {
    const gm = faceListToMesh(fs, { decollide: false, withSpecNormals: true }); // already de-collided globally above
    const nf = fs.find((f) => Array.isArray(f.normal));
    const hideable = name.startsWith('shell:') && !name.endsWith('floor') && !!nf;
    // a group whose faces ask for it renders as a see-through edge cage (x-ray walls)
    const wireframe = fs.some((f) => f.wireframe);
    // textured sub-groups (label wraps): one { key, pos, uv } per texture, rendered as a
    // MeshBasicMaterial({ map }). Empty for every existing scene → no behavior change.
    // (a texture group's sun share rides with it when the live light asks: liveShadows below)
    const tex = Object.entries(gm.textureGroups || {}).map(([key, g]) => (pack && !g.specs ? { key, ...packTex(g, liveShadows && g.suns ? g.suns : null, litPack && g.lits ? g.lits : null), lit: !!g.lit } : { key, pos: b64(g.positions), uv: b64(g.uvs), col: b64(g.colors), lit: !!g.lit, ...(g.specs ? { spec: b64(g.specs) } : {}), ...(liveShadows && g.suns ? { sun: b64(g.suns) } : {}), ...(litPack && g.lits ? { lt: b64(g.lits) } : {}) }));
    // per-group translucency (cellular-view jelly + organelles): a face-level `alpha` < 1 turns
    // the whole group into a transparent mesh. null/absent → opaque, unchanged for every existing
    // scene. Stays a real group mesh (raycastable for picks, togglable to wireframe).
    const af = fs.find((f) => typeof f.alpha === 'number' && f.alpha < 1);
    const alpha = af ? af.alpha : null;
    // Single-sided group (opt-in): a closed solid whose winding is outward-consistent (a baked +
    // interior-culled meshRef statue) renders FRONT faces only — the backfaces point into the solid
    // and are never seen, so culling them halves the fragment cost on approach. Every face in the
    // group must opt in; absent → the key is omitted → DoubleSide, byte-identical to every scene.
    const singleSide = fs.length > 0 && fs.every((f) => f && f.singleSide);
    // toon ink: the group's opaque, non-studio faces packed AGAIN with their authored outward
    // normals (faceListToMesh withNormals) — the hull + crease source the toon channel welds
    // in-page. A room's `shell:` groups are open boxes seen from inside (an inverted hull on a
    // wall paints the wall) → excluded; so are studio furniture, x-ray cages, glow fixtures,
    // decals, water, textured wraps and translucent faces.
    const inkFaces = toonInk && !name.startsWith('shell:') ? (inkByGroup.get(name) || []) : [];
    const im = inkFaces.length ? faceListToMesh(inkFaces, { decollide: false, withNormals: true }) : null;
    const ink = im && im.positions.length ? { pos: b64(im.positions), ...(im.normals ? { nrm: b64(im.normals) } : {}) } : null;
    // per-vertex specular params (faces tagged `spec` by a material) — the key is only present
    // when the group carries them, so material-free scenes serialize byte-identically.
    // per-vertex crystal data (crystal-shine S4) — the key is only present when the group carries a crystal face
    const cryFace = gm.crys ? fs.find((f) => f && f.crystal) : null;
    const crystal = cryFace ? { gems: gm.cryGems, a: b64(gm.crys), cmu: Number.isFinite(cryFace.crystal.cmu) ? cryFace.crystal.cmu : 1 } : null;
    // per-vertex metal data (metal-surfaces S2) — the key is only present when the group carries a metal face
    const metal = gm.mets ? { surfaces: gm.metSurfaces, a: b64(gm.mets), ...(gm.metP ? { p: b64(gm.metP) } : {}) } : null;
    return { name, ...(pack ? packGroupArrays(gm) : { pos: b64(gm.positions), col: b64(gm.colors) }), center: gm.center, normal: nf ? nf.normal : null, hideable, wireframe, tex, alpha, ...(gm.specs ? { spec: b64(gm.specs) } : {}), ...(gm.specNormals ? { specNrm: b64(gm.specNormals) } : {}), ...(singleSide ? { singleSide: true } : {}), ...(ink ? { ink } : {}), ...(crystal ? { crystal } : {}), ...(layerOf.has(name) ? { layer: layerOf.get(name) } : {}), ...(metal ? { metal } : {}), ...(creasesCfg && creaseOf(fs) ? { crease: creaseOf(fs) } : {}), ...(liveShadows && gm.suns ? { sun: b64(gm.suns) } : {}), ...(litPack && gm.lits ? { lt: b64(gm.lits) } : {}) };
  });
  const hasRepeatTextures = packedRepeats.some((r) => r.tex);
  const hasAxisScale = packedRepeats.some((r) => r.t.some((t) => t.length > 5));   // absent: the uniform line, byte-identical
  const hasSlope = packedRepeats.some((r) => r.sl);   // absent: not one byte
  const slopeShear = (i) => (hasSlope ? ` if (r.sl && r.sl[${i}]) { const e = M.elements, sl = r.sl[${i}]; e[2] += sl[0] * e[0] + sl[1] * e[1]; e[6] += sl[0] * e[4] + sl[1] * e[5]; e[10] += sl[0] * e[8] + sl[1] * e[9]; }` : '');
  const hasNear = packedRepeats.some((r) => r.near);   // absent: no near tiles, not one byte
  const hasCompact = packedRepeats.some((r) => r.q);   // absent: no compact template, not one byte
  const hasPool = packedRepeats.some((r) => r.pool);   // none: no pools, not one byte
  // (a pooled car with hubs: its wheels' hubcaps turn as it moves, channels/hub-disc.js; none: not a byte)
  const hasHubs = packedRepeats.some((r) => r.pool && r.hubs);
  const hasConeTiles = packedRepeats.some((r) => r.cone);   // absent: the ring alone, not one byte of the cone's rule
  const hasTextures = groups.some((g) => g.tex.length) || hasRepeatTextures || blendLayers.length > 0;
  // the resampler (channels/resample.js): the plans for the textures this page draws; none, nothing emitted
  const resampled = resample && hasTextures ? (() => { const r = Object.fromEntries(Object.entries(resample).filter(([k]) => textures[k]).sort(([a], [b]) => (a < b ? -1 : 1))); return Object.keys(r).length ? r : null; })() : null;
  // a textured group a mover moves carries its texture sub-meshes as children, so the wood goes with the part (a
  // teardown's members, a labelled lid on a hinge); no mover on a textured group → not emitted, byte-identical
  const movedGroups = new Set((movers || []).map((mv) => mv && mv.group).filter((g) => typeof g === 'string'));
  const movedTex = groups.some((g) => g.tex.length && movedGroups.has(g.name));
  // Any single-sided (bound-mesh) group? Only then does the render script reference
  // grp.singleSide — so a world without one emits the exact prior `side: THREE.DoubleSide`
  // string and stays byte-identical (the emit char-net holds; the feature is opt-in).
  const hasSingleSide = groups.some((g) => g.singleSide);
  // Cutout textures (opt-in): texture keys whose PNG carries alpha (a leaf card) draw alpha-tested, so the card's
  // transparent texels are discarded and write no depth (the effects/fog prepasses see the leaves, not the quad), and
  // are no walk colliders (foliage is pushed through). Only keys the world actually draws; none → '' and every emitted
  // string is byte-identical.
  const cutKeys = Array.isArray(cutouts) ? cutouts.filter((k) => typeof k === 'string' && textures && textures[k]) : [];
  // Opt in at the emitter. Passes that own the material shader or sample the source map keep their textures.
  const fieldTextures = surfaceFields?.widePlank === true && !form && !liveShadows && !tone && !leaves
    && !hasRepeatTextures && !blendLayers.length && !finish && !pixel
    && livePlankTextures(groups, textures, { cutouts: cutKeys, resample });
  const cutOpt = cutKeys.length ? ', ...(__CUT[t.key] ? { alphaTest: 0.5 } : {})' : '';
  // Soft groups (opt-in): render groups a walker passes through (flowers, tufts: era/ikebana-place.js). Drawn as any
  // group, but no walk colliders. None → '' and every emitted string is byte-identical.
  const softKeys = Array.isArray(soft) ? soft.filter((k) => typeof k === 'string') : [];

  // Object-glow: one camera-facing additive sprite per emissive-fixture face. Driven by
  // the SAME `glow` markers the baked face list already carries (see collectGlowSprites).
  const glowCfg = glow && typeof glow === 'object' ? glow : {};
  const sprites = glow ? collectGlowSprites(faces, { scale: glowCfg.scale ?? 1 }) : [];
  // THE BLOOM (a world's finish, scene/page-light.js): its chain by the live light's tier, none at 'off'
  if (camera?.frameDirection === 'cinematic') {
    gForce = 'assault';
    if (!finish) finish = { bloom: { strength: 1, radius: 1 } };
  }
  const bloomOn = finish && finish.bloom && BLOOM_LEVELS[lightTier && lightTier.tier ? lightTier.tier : 'full'] > 0
    ? { ...finish.bloom, levels: BLOOM_LEVELS[lightTier && lightTier.tier ? lightTier.tier : 'full'] } : null;
  // (under the bloom the emitters' own faces are drawn past white too, channels/hot-faces.js: a lit window, a sign)
  const glowBlock = (sprites.length ? (bloomOn ? glowSpriteScript(sprites, glowCfg.opacity ?? 0.95, true) : glowSpriteScript(sprites, glowCfg.opacity ?? 0.95)) : '')
    + (bloomOn ? hotFacesScript(collectHotFaces(faces)) : '');

  // Specular channel: live Blinn-Phong against the fixed baked
  // light for groups whose faces carry `spec`. One-shot setup block (glow/shadow posture) —
  // no spec faces → zero bytes, every existing World byte-for-byte unchanged. The highlight
  // direction follows the scene's own baked light when the payload carries one (a vexar
  // makeLight — the workbench studio does), so specular and diffuse agree.
  // RIG FIGURES (mobile suits) carry their spec on packed bone PARTS, not render groups —
  // the runtime rig builder (channels.js __makeRigGroup) reuses the same __specPatch, so a
  // suit with material-finished panels also needs this block emitted. Absent → still zero bytes.
  const anyRigSpec = Object.values(figures || {}).some((f) => f && f.rig
    && Array.isArray(f.parts) && f.parts.some((p) => p && p.spec));
  const specBlock = (anyRigSpec || groups.some((g) => g.spec || (g.tex || []).some((t) => t.spec)))
    ? specularChannelScript(PL.toLight, finish && finish.reflect && !PL.indoor ? skyEnv(PL.sky) : null, groups.some((g) => g.specNrm))
    : '';

  // Shadow decals: the CSS-3D cast/contact shadows, realized as flat dark ground quads.
  const decals = collectShadowDecals(faces);
  const shadowBlock = decals.length ? shadowDecalScript(decals) : '';

  // Crease "ink" feather decals: faces tagged decal:'ink' (corner order [crease0,crease1,
  // outer1,outer0]) → directional soft contact-shadow bands. No existing scene emits them.
  const inks = faces.filter((f) => f.decal === 'ink' && Array.isArray(f.corners) && f.corners.length >= 4)
    .map((f) => ({ quad: f.corners.slice(0, 4), alpha: f.inkAlpha ?? 0.85, color: f.inkColor || [0, 0, 0] }));
  const inkBlock = inks.length ? inkDecalScript(inks) : '';

  // Translucent water: a separate mesh with per-vertex alpha (shallows clear, deeps opaque).
  // Faces tagged `liquid` (a water kind) split off into their own sheet shaded with the aqua look;
  // the rest (glass shares the `water` pass) keep the plain sheet. No liquid ⇒ the same bytes as before.
  const glassRaw = hasLiquid ? waterRaw.filter((f) => !f.liquid) : waterRaw;
  const waterMesh = glassRaw.length ? collectWaterMesh(glassRaw) : null;
  const liquidMesh = hasLiquid ? collectWaterMesh(waterRaw.filter((f) => f.liquid)) : null;
  const waterBlock = (waterMesh ? waterMeshScript(waterMesh) : '')
    + (liquidMesh ? liquidMeshScript(liquidMesh, liquidLook, PL.toLight) : '');
  // wet sand (a beach's swash darkening and filming its sand group). Absent ⇒ no bytes.
  const wetSandBlock = wetSand && Number.isFinite(+wetSand.edgeY) && +wetSand.swashRange > 0 ? wetSandScript(wetSand) : '';
  // soft ground (the touch tier's footprint bed around the walker). Absent ⇒ no bytes.
  const softGroundBlock = softGround && softGround.surface && softGround.swash ? softGroundScript(softGround) : '';
  // snow prints (a stage's snow: a footprint bed round the walker, era/snow.js). Absent ⇒ no bytes.
  const snowPrintsBlock = snowPrints && snowPrints.grid ? snowPrintsScript(snowPrints) : '';
  const shallowsBlock = shallowBodies.length ? shallowsChannelScript({ bodies: shallowBodies, floaters: shallows.floaters || [], rain: shallows.rain || 0, metersPerUnit: Number.isFinite(+metersPerUnit) && +metersPerUnit > 0 ? +metersPerUnit : 1, toLight: PL.toLight, walk: !!walk, ...(PL.from === 'land' ? { pageLit: true } : {}) }) : '';
  const taijiBlock = worldTaijiScript(taijiFields);
  const receivesCurrent = key => !!taijiFields?.some(f=>f.influence?.[key]>0);
  // jets (materials/jet.js): falling streams and the basins they fill; they touch water through the shallows bus
  const jetBlock = Array.isArray(jets) && jets.length ? (shallowsBlock ? '' : aquaPatchScript()) + jetChannelScript({ current:receivesCurrent('fountain'), jets, sky, toLight: PL.toLight, hud: !!hud, ...(jetLight ? { lit: jetLight } : {}) }) : '';
  // a boat underway on live water (worlds/seaway-scene.js). Absent ⇒ no bytes.
  const seawayBlock = seaway && seaway.boat && seaway.water ? seawayChannelScript({ ...seaway, toLight: PL.toLight, ...(PL.from === 'land' ? { pageLit: true } : {}) }) : '';
  const blendBlock = blendLayers.length ? blendLayerScript(blendLayers) : '';

  // Sky dome: a world-fixed gradient sphere (+ night stars + a phase-carved moon) centred on the
  // scene, so ORBITING reveals the gradient/stars/moon from new angles (they move with the world,
  // not glued to the viewport). Only the painted-landscape terrain ships the explicit
  // { zenith, horizon } sky shape; box-world preset skies carry no zenith array and are
  // skipped (their World keeps the solid bg) — so this is additive + safe for every kind.
  // Two sky shapes funnel through skyDomeScript: the ATMOSPHERE sky (a { zenith, horizon }
  // gradient dome + upper-biased night stars — painted-landscape) and the SPACE sky
  // (`space:true` — no gradient dome, a uniform FULL-sphere starfield always on, void bg —
  // the planetary body in a celestial sphere). Box-world preset skies carry neither flag and
  // are skipped (their World keeps the solid bg) — so this stays additive + safe for every kind.
  const skyDome = sky && (sky.space || (Array.isArray(sky.zenith) && Array.isArray(sky.horizon)))
    ? { space: !!sky.space, zenith: sky.zenith || [], horizon: sky.horizon || [],
      day: Number.isFinite(sky.day) ? sky.day : (sky.space ? 0 : 1),
      stars: Number.isFinite(sky.stars) ? sky.stars : (sky.space ? 1 : 0), seed: (sky.seed >>> 0) || 1,
      // a moon makes no sense pinned on a planet's own celestial sphere → space drops it; the sun
      // rides through (space suns carry a 3D `dir`, horizon suns a front-sky { u, h }).
      moon: sky.space ? null : (sky.moon || null), sun: sky.sun || null,
      // a scene may PIN the celestial-sphere centre/radius (e.g. planetary, so a far companion
      // body can't drag the bounds centroid — and the star sphere + sun direction — off the body);
      // otherwise fall back to the geometry bounds, unchanged for every existing scene.
      center: Array.isArray(sky.center) ? sky.center : mesh.center,
      radius: Number.isFinite(sky.radius) ? sky.radius : (mesh.radius || 20),
      // a painted cloud band round the dome (matte-paint/sky.js): only a sky that carries one
      ...(sky.clouds && !sky.space ? { clouds: sky.clouds } : {}),
      // a space sky flown through (skyscape/airspace.js): at infinity, its stars and its star riding with the eye
      ...(sky.space && sky.follow === true ? { follow: true } : {}),
      // its backdrop (skyscape/backdrop.js: a nebula, planets, a far sun), baked at infinity: channels/space-backdrop.js
      ...(sky.space && sky.backdrop && typeof sky.backdrop === 'object' ? { backdrop: sky.backdrop } : {}) }
    : null;
  const skyBlock = skyDome ? skyDomeScript(bloomOn ? { ...skyDome, hot: true } : skyDome) : '';
  // DISTANCE HAZE (opt-in `haze: { color, density }`): three's exponential fog over every basic-material
  // mesh (world groups, textured wraps, instances, streamed tiles) toward the horizon colour — aerial
  // perspective, not the volumetric ground fog. It rides the sky block's string so a page without it
  // carries not one extra byte; the sky dome and stars (renderOrder < 0) stay clear of it.
  const hazeBlock = haze && Number.isFinite(haze.density) && haze.density > 0 && typeof haze.color === 'string'
    ? `
// --- distance haze (emitThreeWorld haze option) ---
{
  const HZ = ${safeJson({ color: haze.color, density: haze.density })};
  scene.fog = new THREE.FogExp2(new THREE.Color(HZ.color), HZ.density);
  scene.background = new THREE.Color(HZ.color);
  scene.traverse((o) => { if (o.renderOrder < 0 && o.material) o.material.fog = false; });
}${Number.isFinite(hazeHeight) && hazeHeight > 0 ? `
// the haze THINS WITH HEIGHT (opt-in hazeHeight, world units: a city stalker's district, city/plan/eye.js): the frame's
// density, as every other writer left it (the weather), times H / (H + the camera's height), set just before each render
{
  const HH = ${safeJson(hazeHeight)}, prevBR = scene.onBeforeRender;
  let __hzBase = scene.fog.density, __hzLast = -1;
  scene.onBeforeRender = function (r, s, cam, rt) {
    if (prevBR) prevBR.call(this, r, s, cam, rt);${wetRoad?.quads?.length ? '\n    // The wet-road mirror samples the main eye atmosphere; its virtual eye must not rewrite it.\n    if (cam !== camera) return;' : ''}
    if (!scene.fog || !scene.fog.isFogExp2) return;
    if (scene.fog.density !== __hzLast) __hzBase = scene.fog.density;
    scene.fog.density = __hzBase * HH / (HH + Math.max(0, cam.position.z));
    __hzLast = scene.fog.density;
  };
}` : ''}`
    : '';

  // Cameras → traversal bookmarks. Fall back to a 3/4 orbit framing of the
  // geometry's bounding sphere when a world ships no worldFraming camera.
  const cams = (cameras.length ? cameras : [null]).map((cam, i) => {
    const wf = cam && cam.worldFraming;
    if (wf && Array.isArray(wf.cameraPosition) && Array.isArray(wf.lookAt)) {
      return { name: cam.name || `view ${i}`, pos: wf.cameraPosition, target: wf.lookAt, vfov: verticalFov(wf.horizontalFov, aspect) };
    }
    const [cx, cy, cz] = mesh.center;
    const r = mesh.radius || 20;
    return { name: 'orbit', pos: [cx + r * 1.1, cy - r * 1.1, cz + r * 0.8], target: [cx, cy, cz], vfov: verticalFov(55, aspect) };
  });

  // Opt-in first-person free-traverse. Defaults derive off the mesh bounds so a bare
  // `walk:true` works in ANY World; callers may pass `{ speed, spawn:[x,y,z] }` or the legacy
  // `{ eye, spawn:[x,y] }` (eye → spawn z). Speed scales with world radius (a room and a city
  // both feel right). Spawn z falls back to the centroid height — a safe see-everything vantage
  // the operator flies down from with Shift.
  const wk = walk && typeof walk === 'object' ? walk : {};
  const walkZ = Number.isFinite(wk.eye) ? wk.eye : mesh.center[2];
  const walkXY = Array.isArray(wk.spawn) ? wk.spawn : [mesh.center[0], mesh.center[1]];
  const wkSpeed = Number.isFinite(wk.speed) ? wk.speed : Math.max(6, (mesh.radius || 20) * 0.4);
  // WALK-mode physics scale off the world: player half-width for wall collision, gravity/jump off
  // speed so a room and a city both feel right, a floor under derived eye-height. All overridable.
  const wkRadius = Number.isFinite(wk.radius) ? wk.radius : Math.max(0.3, (mesh.radius || 20) * 0.012);
  const walkCfg = walk ? {
    speed: wkSpeed,
    spawn: [walkXY[0], walkXY[1], Number.isFinite(walkXY[2]) ? walkXY[2] : walkZ],
    radius: wkRadius,
    minEye: Number.isFinite(wk.minEye) ? wk.minEye : Math.max(1, wkRadius * 2.5),
    gravity: Number.isFinite(wk.gravity) ? wk.gravity : wkSpeed * 2.5,
    jump: Number.isFinite(wk.jump) ? wk.jump : wkSpeed * 1.3,
    // opt-in FPV head-bob: a baked gait-camera curve (gait-camera.js `gaitCameraCurve`)
    // riding the WALK eye. null → the rigid-eye walk, byte-for-byte unchanged.
    bob: wk.bob && Array.isArray(wk.bob.curve) ? wk.bob : null,
    // opt-in climbable faces (channels/walk.js CLIMB): none → no key, not one byte
    ...(Array.isArray(wk.climbs) && wk.climbs.length ? { climbs: wk.climbs } : {}),
  } : null;
  const walkBlock = walkCfg ? walkModeScript(walkCfg, mesh.center, form && form.land ? { formLand: true } : {}) : '';
  // a stage's door ends and items ride the walk (channels/doors.js); none, or no walk → no block, not one byte
  const doorList = Array.isArray(doors) ? doors : [], itemList = Array.isArray(items) ? items : [];
  const doorsBlock = walkBlock && (doorList.length || itemList.length) ? doorsChannelScript(doorList, itemList) : '';
  // a stage's hung cloth in the wind (channels/stage-sway.js): its textured cards sway; absent ⇒ no bytes
  const swayBlock = sway && sway.groups && Object.keys(sway.groups).length ? stageSwayScript(sway) : '';
  // the backdrop's ambient motion (channels/ambient.js): named groups drift, bob, twinkle or blink; absent ⇒ no bytes
  const ambientBlock = ambient && ambient.groups ? ambientScript(ambient) : '';
  // a stage's dying lamps (channels/stage-flicker.js): their baked light dimmed and restored; absent ⇒ no bytes
  const flickerBlock = flicker && Array.isArray(flicker.lamps) && flicker.lamps.length ? stageFlickerScript(flicker) : '';
  // a stage's screens streaming (channels/screens.js): absent ⇒ no bytes
  const screensBlock = screens && Array.isArray(screens.screens) && screens.screens.length ? screensScript(screens) : '';
  // dust in a stage's air (channels/motes.js); absent ⇒ no bytes
  const motesBlock = motes && motes.count > 0 ? motesScript(motes) : '';
  // a great window's light through the air (channels/shafts.js); absent ⇒ no bytes
  const shaftsBlock = Array.isArray(shafts) && shafts.length ? shaftsScript(shafts) : '';
  // the form render indoors (channels/form.js): a room's surfaces as material over its baked light; none → not one byte
  // (a room under no sun, or a town's buildings under the day's: channels/form.js draws either)
  const formRoom = form && form.room && Array.isArray(form.room.lights) ? form.room : form && form.town && Array.isArray(form.town.lights) ? form.town : null;
  // (a room under no sun whose repeats carry their baked light, era/skandart.js's debris: the form render lights them too)
  const formBlock = formRoom ? formScript({ ...FORM_PAGE, ...formRoom, ...(hasRepLit && !formRoom.sun ? { instanced: true } : {}), pom: { ...FORM_PAGE.pom, ...(formRoom.pom || {}) }, relief: { ...FORM_PAGE.relief, ...(formRoom.relief || {}) }, maps: formRoom.maps || {} }, { resample: !!resampled }) : '';
  // a level's field fauna (channels/fauna.js: swarms, birds, ducks, a room's roaches and mice, a biocube's); absent ⇒ no bytes
  const faunaBlock = fauna && ['gnats', 'fireflies', 'butterflies', 'birds', 'ducks', 'roaches', 'mice'].some((k) => fauna[k]) ? faunaScript(fauna, (liveShadows && liveShadows.actors) ? { cast: true } : {}) : '';
  // a wet road (roads/race-mood.js): the sky and the lamps thrown back off the road's film; absent ⇒ not emitted
  const wetRoadBlock = wetRoad && Array.isArray(wetRoad.quads) && wetRoad.quads.length ? wetRoadScript(wetRoad, metersPerUnit) : '';
  // the air of a gen-7 page (channels/atmosphere.js): a fog by its visibility, lying low outside, the far softened; before the
  // weather's and the form's blocks, which thicken and recolour the fog it makes; absent ⇒ no bytes
  const airOn = !!(air && Number.isFinite(air.sigma) && air.sigma > 0), airBlock = airOn ? atmosphereScript(air) : '';
  // (and its first part right after the scene is made: the fog chunk before any material, the far's softening wrapped round three's render first)
  const airEarly = airOn ? atmosphereEarlyScript(air) : '';
  // the sea a gen-7 page is seen through (channels/sea.js): its land put under water by light alone, in the air's place
  // (the two never share a page); absent ⇒ no bytes
  // what grows on a seabed (channels/marine.js): the placer's copies, each template grown on the page; absent ⇒ no bytes
  const marineBlock = marine && Array.isArray(marine.groups) && marine.groups.length ? marineScript(marine) : '';
  const seaOn = !!(sea && Array.isArray(sea.c) && !airOn), seaBlock = seaOn ? seaScript(sea) : '', seaEarly = seaOn ? seaEarlyScript(sea) : '';
  // (and the frame pass, the far softened by the air's blur and past the crust by the cone's `soften`, channels/frame-pass.js:
  // wrapped round three's render first; asked by neither, not a byte)
  // (and the grade, channels/grade.js: the page's compositing stage, the frame pass's last; asked by nothing, not a byte)
  // (a tempo moment with a look asks for the grade too, at its rest when the world sets none: worlds/controllable/world-clock.js)
  const gradeOn = grade || (tempo && Array.isArray(tempo.moments) && tempo.moments.some((m) => m && m.look) ? {} : null);
  const frameEarly = framePassScript({ air: airOn ? air : null, soften: Number.isFinite(soften) && soften > 0 ? soften : 0, ...(gradeOn ? { grade: gradeOn } : {}), ...(bloomOn ? { bloom: bloomOn, gForce } : {}), ...(near && near.px > 0 && near.reach > 0 ? { near } : {}) });
  // the world's weather (channels/weather.js): fog that moves, a fall round the camera, lightning; absent ⇒ no bytes
  const weatherBlock = weather && weather.weather ? weatherScript({ radius: mesh.radius || 40, fog: haze && Number.isFinite(haze.density) && typeof haze.color === 'string' ? { color: haze.color, density: haze.density } : null, forces: weatherForces(events), ...weather, ...(form && form.room && form.room.reflect && form.room.reflect.wet && form.room.reflect.wet.rain ? { surfaceRings: true } : {}), ...(Array.isArray(roofs) && roofs.length ? { roofs } : {}), ...(form && form.room && form.room.reflect && sky && typeof sky.day === 'number' && sky.day < 0.35 ? { night: true } : {}) }) : '';
  // a stage's tone (channels/tone.js): each surface lit first, coloured off its ramp after; none → not one byte
  const toneBlock = tone && Array.isArray(tone.ramps) && tone.ramps.length ? toneScript(tone) : '';
  // the FORM render's land (gen-7, form/land-read.js formPayload): drawn last, in place of the painted land; absent, nothing
  // (a page with party battles, playscape/rpg: its fights clear what stands in their shot, the props' and the flora's)
  const fightPage = !!(events && events.rpg && typeof events.rpg === 'object');
  // (a frame level's field, bare and fought over: its stones laid once, never swapped as the eye moves, form-land.js STONE_STILL)
  const stillStones = (Array.isArray(entities) ? entities : []).some((e) => e && e.rule && e.rule.type === 'frame');
  // (a frame's level, played: its page fills the window, as a mission's does: its HUD over the window, its reticle the
  // window's middle, where a studio's fixed height taller than the window would push the view's middle below it)
  const framePlayed = (Array.isArray(entities) ? entities : []).some((e) => e && e.pilotable && e.rule && e.rule.type === 'frame');
  // (a level whose HUD is the action-adventure's grammar, channels/hud-grammar.js, lays it over the window as a mission
  // does: its page fills the window too, so the foot of the HUD, its map and a boss's bar, is never under the fold)
  const grammarHud = !!(events && events.grammar);
  const formLandBlock = form && form.land ? formLandScript(form.land, form.flora || null, { capture, survey: !!camera?.surveyIntro, ...(fightPage ? { fights: true } : {}), ...(stillStones ? { still: true } : {}) }) : '';
  // (a page without the form render: the view cone and its far structures when the world asks, channels/far-structures.js)
  const skyBlock2 = !formLandBlock && formSky ? `\n// --- the gen-7 sky over a page without the form render (channels/form-sky.js) ---\n(function () {\n  const D = ${safeJson(formSkyInput(formSky))};${formSkyScript({ capture, cumulus: !!(formSky.cumulus && formSky.cumulus.n) })}})();\n` : '';
  // (the form render's sky and plants are clocked: a capture's frame() pins their clock as an overlay's, so a still is
  // the same however long it took to draw; the page's own clock otherwise, its bytes as they were)
  const formClocked = !!(formLandBlock || skyBlock2);
  const coneBlock = !formLandBlock && cone ? `\n// --- the view cone and the far structures (channels/view-cone.js, channels/far-structures.js) ---\n(function () {\n  const POS = null, __formMeshes = [];${viewConeScript(cone)}${farStructuresScript()}})();\n` : '';
  // a gritty style's rock fabric (channels/fabric.js): the near rock drawn from its own joints and beds; none → not one byte
  // a scene's shutter leaves marched near the eye (channels/leaf-relief.js); none → not one byte
  const leafBlock = leaves && leaves.maps && Object.keys(leaves.maps).length ? leafReliefScript(leaves) : '';
  const fabricBlock = fabric && Array.isArray(fabric.sets) && fabric.sets.length && Array.isArray(fabric.groups) ? fabricScript(fabric) : '';
  // a stage's live grass and swaying crowns (channels/stage-grass.js); absent ⇒ zero bytes
  const grassBlock = liveGrass && liveGrass.grid && liveGrass.wind ? stageGrassScript(liveGrass) : '';
  // WebXR (opt-in): `xr: true` or { eye, speed, turn, snap(deg), turnSpeed(deg/s),
  // move, dead, axial(deg), bind } (channels/xr.js xrConfig). The headset supplies the real eye height under
  // 'local-floor'; `eye` is only the fallback offset when no walk ground probe is emitted. Speed rides the walk speed
  // when one exists. Absent ⇒ no block. The block itself is made after the controllable channel's (below): on a page
  // with a pilot the headset plays the game.
  const xrCfg = xrConfig(xr, walkCfg);
  // World streaming (opt-in, the fractal city's large-city page — city-tiles.js cityStreamPayload):
  // the inlined faces are only the horizon (base + per-tile `massing:i,j` groups); this block fetches
  // full-detail tiles near the camera from `stream.url`. Absent ⇒ '' ⇒ every World byte-identical.
  const streamCfg = stream && typeof stream.url === 'string' && stream.grid && Array.isArray(stream.tiles) && stream.tiles.length ? (() => {
    const g = stream.grid;
    const near = Number.isFinite(stream.near) && stream.near > 0 ? stream.near : 40;
    const cache = Math.max(near, Number.isFinite(stream.cache) && stream.cache > 0 ? stream.cache : near * 2);
    const ring = (cache + g.tile * 0.7072) / g.tile;
    return {
      url: stream.url, grid: { x0: g.x0, y0: g.y0, tile: g.tile, cols: g.cols, rows: g.rows }, tiles: stream.tiles, near, cache,
      max: Number.isFinite(stream.max) && stream.max > 0 ? stream.max : Math.ceil(Math.PI * ring * ring),
      conc: Number.isFinite(stream.conc) && stream.conc > 0 ? stream.conc : 4,
    };
  })() : null;
  const streamBlock = streamCfg ? streamChannelScript(streamCfg) : '';
  // a science world's readout, honesty panel and body labels (channels/science.js). Absent ⇒ '' ⇒ byte-identical.
  // A shader-drawn page's `probe` (science-worlds/shader.js) rides only a capture run, for the conformance gate.
  const { probe: sciProbe = null, ...sciCfg } = science || {};
  const scienceBlock = science && Array.isArray(science.t) && science.t.length ? scienceChannelScript({ ...sciCfg, hud: hud !== false, capture: !!capture }, capture ? sciProbe : null) : '';
  // Terrain world (opt-in): the recipe's ground meshed in the page around the camera.
  // Absent `terrain` ⇒ '' ⇒ every World byte-identical.
  const terrainBlock = terrain && typeof terrain.kernel === 'string' && terrain.K ? terrainChannelScript(terrain) : '';
  // Suppressed entirely on GAME LEVELS (payload carries `game`): a level teaches its controls
  // through the shell's pause menu, and the corner hint reads as dev chrome on a play screen.
  // a TOUR (exhibit/tour.js) rides the page: its block, the window it fills, a canvas the exhibit's glow shows through
  const hasTour = !!(tour && Array.isArray(tour.stops) && tour.stops.length);
  const hintText = (walkCfg
    ? 'drag to orbit · <b>walk</b> = gravity + walls · <b>fly</b> = free 6DOF'
    : 'drag to orbit · scroll to zoom · right-drag to pan') + (xrCfg ? ' · <b>vr</b> = headset' : '');

  // Pick channel (opt-in, additive): a name → metadata map keyed by group name, raised as a DOM
  // popup when the operator CLICKS the matching sub-mesh (an atom/bond, etc.). Empty `picks` →
  // no PICK_META, no handler, no overlay — every existing World is byte-for-byte unchanged.
  const pickMeta = {};
  for (const p of (Array.isArray(picks) ? picks : [])) { if (p && p.name) pickMeta[p.name] = p; }
  const hasPicks = Object.keys(pickMeta).length > 0;
  const pickBlock = hasPicks ? pickChannelScript(pickMeta) : '';

  // Uniform runtime channels (tracers … signs) — normalized + scripted by the registry
  // (channels.js RUNTIME_CHANNELS): one row per channel carries the payload filter, the
  // script, the emitted header/let lines, and the __mojStep slot. All stay opt-in and
  // additive — an absent channel contributes ZERO bytes to the page. Bespoke channels
  // (walk / physics / actions / events / controllable) are normalized below and hand
  // their finished block into the same map.
  const { lists: chLists, blocks: chBlocks } = normalizeRuntimeChannels({ tracers, planets, movers, comets, fields, surfaces, heatSpheres, starSurfaces, buildups, transports, deforms, signs });
  const hasSigns = !!chLists.signs;
  chBlocks.walk = walkBlock;

  // physics channel (opt-in, LIVE): the actions-world simulated-matter substrate. Empty / absent
  // `physics.bodies` → no block, default loop unchanged. This is the only NON-deterministic channel:
  // it runs the integrator live rather than replaying a baked path.
  const hasPhysics = physics && Array.isArray(physics.bodies) && physics.bodies.length > 0;
  const physicsBlock = hasPhysics ? physicsChannelScript(physics) : '';

  // actions channel (opt-in, LIVE): input → impulse on a physics body. Requires the physics channel,
  // so it is gated on hasPhysics; absent / empty `actions` → no block.
  const actionList = (Array.isArray(actions) ? actions : []).filter((a) => a && a.do);
  const actionsBlock = hasPhysics && actionList.length ? actionsChannelScript(actionList) : '';

  // events channel (opt-in, LIVE): the in-world bus. Present when `events` carries
  // reactions or sequences — it reacts to physics FACTS (via __mojSim, when physics is live) and/or
  // timer-driven sequences, reflecting verb effects onto marker meshes. No reactions/sequences → no
  // block (a bare `sources` list with nothing listening is inert, so it is not worth emitting).
  // (a page whose audio hears the cast's happenings, its sfx's `on` or its tension's: a sighting, a fall, an alarm's or a
  // mission's turn, castFacts on the bus; the events channel carries them for it, as it does for a cue that listens,
  // on a page with no reaction of its own too: never on a capture run, which carries no audio)
  const audioHears = !!(audio && !capture && Array.isArray(entities) && entities.length > 0 && (audio.on && Object.keys(audio.on).length || audio.tension && audio.tension.on && Object.keys(audio.tension.on).length));
  if (audioHears && !events) events = {};
  // MANA-UI ONCE A PAGE: a page whose HUD is the game UI runtime's and which opens its screens too (the journal, the
  // map, the bag: each a host of its own) carries the runtime and the theme's sheet ONCE, in a prelude each host names
  // (`window.__mojMana`); a page with the HUD alone carries them in the HUD, as it did, byte for byte
  // (a guide drawn by mana-ui, channels/guide-mana.js: its keys stand where the level's line of key words stood, a HUD
  // row that is words alone, hud-widgets.js's legend, so that row is not handed to the HUD; one that asks for it, `mana: true`, on a page with a mana HUD and
  // no HUD grammar of its own)
  const guideMana = !!manaHud && !capture && !!guide && guide.mana === true && Array.isArray(guide.steps) && !(events && events.grammar);
  const manaScreens = !!manaHud && !capture && (guideMana || !!cityMap || !!bagUi || !!phoneUi || (manaHud.theme !== undefined && !!events && Array.isArray(events.quests) && events.quests.length > 0));
  const manaShared = manaScreens ? 'window.__mojMana' : null;
  const manaPrelude = manaScreens ? `// mana-ui, once for this page's HUD and screens (the game UI runtime and the theme's sheet)\nwindow.__mojMana = ${manaUiSource()};\n{ const __ms = document.createElement('style'); __ms.textContent = ${JSON.stringify(`${manaCss()}\n${themeCss(manaHud.theme ?? 'greybox')}`).replace(/</g, '\\u003c')}; document.head.appendChild(__ms); }\n` : '';
  const hasEvents = (!!events && ((Array.isArray(events.reactions) && events.reactions.length > 0) || (Array.isArray(events.sequences) && events.sequences.length > 0) || (Array.isArray(events.hud) && events.hud.length > 0) || (Array.isArray(events.library) && events.library.length > 0))) || audioHears;   // (a library alone is a channel: its shelf)
  // the effect light reads the level's sky: an effect lights a night world fully, a noon one a quarter as much
  const timedDelivery = !capture && guide?.source === 'delivery' && game?.on?.dusk?.end === 'fail';
  const eventsBlock = hasEvents ? eventsChannelScript(events, { timedDelivery, current: receivesCurrent('debris'), ...(events.fxLight === true ? { fxDay: fxDay(sky && Array.isArray(sky.zenith) ? sky.zenith : hexRgb255(bg)) } : {}), ...(roll && roll.items ? { rollItems: true } : {}), ...(audioHears && !capture ? { facts: true } : {}), ...(manaHud && !capture && manaHud.theme !== undefined ? { questMana: manaHud.theme ?? true, ...(manaShared ? { manaShared } : {}) } : {}) }) : '';
  // audio channel: never emitted on capture runs (headless bakes carry no sound and must stay
  // byte-identical to a muted live run); absent audio interpolates '' so no-audio worlds are
  // byte-identical to today.
  const audioBlock = audio && !capture ? audioChannelScript(audio) : '';
  // game channel: emitted in capture runs too (the bridge is inert I/O there, but the outcome
  // envelope must stay observable for completability audits); absent game interpolates '' so
  // no-game worlds are byte-identical to today.
  // (a level with a ROLL says it is shown only once it has started: its first picture is the rolled one)
  // Standalone glyph deliveries start a new route each time, even from a completed save.
  const deliveryParcels = guide?.source === 'delivery' ? game?.mechanics?.filter(m => m.kind === 'deliver').length : 0;
  const gameBlock = game ? gameChannelScript(game, { shownOnStart: !!roll, deliveryParcels }) : '';
  // the level's in-play HUD on mana-ui (channels/mana-hud.js): a level that carries one; absent, not a byte
  // (a building's stairs, their footprints and floors, storeys.js anchors: the follow camera's stair rule)
  const stairZones = Array.isArray(anchors) ? (((Z) => (Z.length ? Z : null))(anchors.filter((a) => a && a.kind === 'stair' && Array.isArray(a.rect) && Array.isArray(a.at) && Array.isArray(a.to)).map((a) => ({ rect: a.rect, z0: Math.min(a.at[2], a.to[2]), z1: Math.max(a.at[2], a.to[2]) })))) : null;
  const workers = readIndustrialSites(industrialSites);
  const useMask = (workers.some(row=>row.weathering?.art) || (bloomOn && Object.values(figures || {}).some(f=>f?.frame?.wear))) && typeof industrialMask==='string'
    && /^data:image\/(png|webp|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(industrialMask);
  const maskExpr = useMask ? `Object.assign(new THREE.TextureLoader().load(${safeJson(industrialMask)}),{wrapS:THREE.MirroredRepeatWrapping,wrapT:THREE.MirroredRepeatWrapping})` : 'null';
  const finishArgs = workers.some(row=>row.weathering) ? `, (${industrialFinish.toString()}), ${useMask ? '__industrialMask' : 'null'}` : '';
  const worksite = workers.length ? `const __site = (${mountIndustrialSites.toString()})(THREE, scene, ${safeJson(workers)}, (${industrialWorker.toString()})${finishArgs});\n` : '';
  const manaHudBlock = manaHud && !capture ? manaHudScript(manaHud, { game: !!game, mission: game, rows: guideMana && Array.isArray(events?.hud) ? events.hud.filter((r) => !(r && typeof r === 'object' && typeof r.text === 'string' && r.var === undefined && r.on === undefined && r.press === undefined && r.as === undefined)) : events?.hud ?? null, register: events?.register ?? null, touch: !!screen && !courseTouch && !runner, ...(radarMap ? { radarMap } : {}), ...(Array.isArray(entities) && entities.some((e) => e && e.rule && e.rule.boss) ? { boss: true } : {}), ...(manaShared ? { shared: manaShared } : {}), talk: hasEvents && Array.isArray(events.scenes) && events.scenes.length > 0 && (talkFaces ? { faces: true, speakers: events.speakers || {}, ...(entities.some((e) => e && e.body && e.body.orb) ? { lights: true } : {}) } : true) }) : '';
  const versusBlock = versus && !capture ? versusChannelScript(versus) : '';
  // a brawl on the world (lib/graph/brawl: the practice yard): it owns the camera; never on a capture run
  const brawlBlock = brawl && !capture ? brawlChannelScript(brawl) : '';
  // a tactics board over the ground (lib/graph/board): it owns the camera; never on a capture run, whose views are the payload's
  const boardBlock = board && !capture ? boardChannelScript(board) : '';
  // an athletic meet on a track (lib/graph/contest): it owns the camera; never on a capture run
  const meetBlock = meet && !capture ? meetChannelScript(meet) : '';
  // a net game on a court (lib/graph/contest): it owns the camera; never on a capture run
  const courtBlock = court && !capture ? courtChannelScript(court) : '';
  // a turn sport on a course (lib/graph/contest): it owns the camera; never on a capture run
  const turnsBlock = turns && !capture ? turnsChannelScript(turns) : '';
  // a team goal game on a pitch (lib/graph/contest): it owns the camera; never on a capture run
  const pitchBlock = pitch && !capture ? pitchChannelScript(pitch) : '';
  // a board game lifted into a hologram arena (lib/graph/tabletop): it owns the camera; never on a capture run
  const holoBlock = holo && !capture ? holoChannelScript(holo) : '';
  // a match-3 lifted onto a slab of minerals (lib/graph/match3): it owns the camera; never on a capture run
  const match3Block = match3 && !capture ? match3ChannelScript(match3) : '';
  const inningsBlock = innings && !capture ? inningsChannelScript(innings) : '';
  // a persona's read on a screen in the world (persona/screen.js): drawn on a capture run too, its frame the clock's
  const broadcastsBlock = Array.isArray(broadcasts) && broadcasts.length ? broadcastScreenScript(broadcasts) : '';
  // a mission's briefing, HUD, pause and debrief on mana-ui (gameworld/mission-mana.js): never on a capture run
  const missionBlock = mission && !capture ? missionChannelScript(mission) : '';
  // the damage ring on a page with its own HUD (gameworld/damage-ring.js): never on a capture run, nor beside a mission
  // (a mission draws the same ring in its own HUD)
  const damageRingBlock = damageRing && !mission && !capture ? damageRingChannelScript(damageRing) : '';
  // a space mission's holo briefing over the level as it loads (campaign/briefing-page.js): never on a capture run
  const briefingBlock = briefing && !capture ? briefingChannelScript(briefing) : '';
  // a flying lesson's brief over the level as it loads (gameworld/lesson-brief.js): never on a capture run
  const lessonBlock = lesson && !capture ? lessonChannelScript(lesson) : '';
  // a level whose seats join by lobby (channels/seat-lobby.js): who plays, before the level starts; never on a capture run
  // a split screen (a world's seats.frame: a view a seat, channels/controllable/index.js __splitViews)
  const splitScreen = !!(seats && seats.frame === 'split' && Array.isArray(entities) && entities.some((e) => e && e.pilotable));
  // the pixel lens (scene/pixel-lens.js) over a page with one view; a split page keeps the plain pixel look
  const pixelLens = !!(pixel && pixel.lens) && !splitScreen;
  const seatLobbyBlock = hasControllableSeatsLobby(seats, entities) && !capture ? seatLobbyScript({ max: Math.min(4, seats.max ?? (seats.turns ? 2 : seats.bodies.length + 1 + Object.keys(seats.crew || {}).length), seats.turns ? 4 : seats.bodies.length + 1 + Object.keys(seats.crew || {}).length) }) : '';
  // a flown craft's speed in the world round it (scene/channels/speed-fx.js): speed lines in the air, dust in space
  const speedfxBlock = speedfx && !capture ? speedFxScript(speedfx) : '';

  // controllable channel (opt-in, LIVE): the unified control primitive. Present when the manifest
  // carries `entities` (or a `camera` spec). When it owns a camera entity it disables OrbitControls.
  const entityList = (Array.isArray(entities) ? entities : []).filter((e) => e && (e.rule || e.body || e.isCamera));
  const hasControllable = entityList.length > 0 || (camera && camera.rule);
  // pack any `figure-frames` bodies once (Uint16 corners + Uint8 colour, feet planted at z=0) into one
  // or more named locomotion CLIPS. `figures[name]` is either an array of frames (a single clip →
  // 'forward', back-compat) or a map { clipName: frames } (e.g. { forward, strafe }).
  const packedFigures = {};
  const __packClip = (frames) => {
    const pk = packFigureFrames(frames);
    const foot = [pk.center[0], pk.center[1], pk.origin[2]];
    const figH = 2 * (pk.center[2] - pk.origin[2]) || pk.radius * 1.2;
    return { pos: pk.pos, col: pk.col, origin: pk.origin, invScale: pk.invScale, foot, figH, lerp: pk.lerpMedian <= FIG_LERP_MEDIAN_MAX };
  };
  for (const [name, spec] of Object.entries(figures || {})) {
    if (Array.isArray(spec)) { if (spec.length) packedFigures[name] = { clips: { forward: __packClip(spec) } }; }
    else if (spec && spec.rig === true) packedFigures[name] = spec;   // rig-bake output (pose curves + rigid parts) — already packed
    else if (spec && spec.polygomer === true) {   // polygomer body: bake faces → b64 pos/col, no clip packing
      const gm = faceListToMesh(spec.faces || []);
      packedFigures[name] = { polygomer: true, pos: b64(gm.positions), col: b64(gm.colors) };
    }
    else if (spec && typeof spec === 'object') {
      const clips = {};
      for (const [cn, frames] of Object.entries(spec)) if (Array.isArray(frames) && frames.length) clips[cn] = __packClip(frames);
      if (Object.keys(clips).length) packedFigures[name] = { clips };
    }
  }
  // fx channel (U2): standing states + one-shot gestures decorating
  // controllable entities by id. Present only when the manifest carries a non-empty `fx`; absent
  // ⇒ byte-identical (no scaffolding emitted). It reads __mojCtrl.bodies, so the controllable
  // channel exposes that map ONLY when fx is active (keeping fx-free worlds byte-identical). It is
  // driven by __mojStep(t) — deterministic in every mode, unlike audio's own rAF loop — so it is
  // NOT capture-gated: gestures/states render in bakes and audits alike (presentation-only, so
  // probes are untouched).
  const fxNorm = (fx && typeof fx === 'object'
    && ((fx.states && Object.keys(fx.states).length) || (fx.on && Object.keys(fx.on).length))) ? fx : null;
  const fxBlock = fxNorm ? fxChannelScript(fxNorm) : '';
  // sprite sfx channel: the game sfx VERB shelf rendered as additive
  // sprites (not a raymarch overlay). Present only when the manifest carries resolved `spriteSfx`
  // layers; absent ⇒ byte-identical. Driven by __mojStep(t) like fx, so it renders in bakes too.
  const spriteSfxList = Array.isArray(spriteSfx) ? spriteSfx.filter((L) => L && typeof L.verb === 'string' && Array.isArray(L.cc) && L.cc.length === 3) : [];
  const spriteSfxBlock = spriteSfxList.length ? spriteSfxChannelScript(spriteSfxList, roll && roll.items ? { rollItems: true } : {}) : '';
  // marks: an animated pointer at a world point (the strength sensor's weak spot). Absent → zero bytes.
  const marksList = normalizeMarks(marks);
  const marksBlock = marksList.length ? marksChannelScript(marksList) : '';
  // shoot: a shoot plan's cameras, paths and cut list (lib/graph/shoot/ lowerShoot). Gizmos, so never on a capture
  // run (no bake carries them). Absent → zero bytes.
  const shootPlan = !!(shoot && Array.isArray(shoot.cameras) && shoot.cameras.length && Array.isArray(shoot.shots) && shoot.shots.length);
  // its set pieces are picture, not gizmo: emitted on capture runs too, posed for the shot that plays. None → zero bytes.
  const shootSetBlock = shootPlan && Array.isArray(shoot.pieces) && shoot.pieces.length ? shootSetScript(shoot.pieces) : '';
  const shootBlock = shootPlan && !capture ? shootChannelScript(shoot, { scale: Math.max(0.25, Math.min(25, (mesh.radius || 20) * 0.05)), aspect, panel: hud !== false, set: !!shootSetBlock }) : '';
  // walkers channel: ambient rig figures on looped paths. Each walker names a
  // `figures[]` rig bake (rig:true) and carries a path; resolved against the SAME packed figure bank so
  // no bake is duplicated. Self-contained (its own compact rig poser), so it needs no controllable
  // block. Absent/empty ⇒ '' ⇒ every walker-free world is byte-identical (constraint: walkers-off pins).
  const walkerList = (Array.isArray(walkers) ? walkers : []).filter((w) =>
    w && typeof w.figure === 'string' && packedFigures[w.figure] && packedFigures[w.figure].rig === true
    && Array.isArray(w.path) && w.path.length > 2);
  const walkerBank = {};
  for (const w of walkerList) walkerBank[w.figure] = packedFigures[w.figure];
  // (a walker's near figure, channels/walkers.js WALKER_DETAIL: in the bank beside its own; none named ⇒ as it was)
  for (const w of walkerList) if (typeof w.near === 'string' && packedFigures[w.near]) walkerBank[w.near] = packedFigures[w.near];
  // cast shadows (opt-in `shadows.cast`): the scene-level shadow-map channel — every opaque mass
  // and figure casts its real silhouette (channels/cast-shadows.js). Derived here because the
  // baked light and the walker/controllable integrations meet at the emit site: the light
  // direction reuses the payload's sun when it has one; walkers + controllable bodies flag
  // themselves as casters; the controllable pilot steers the follow box. Absent ⇒ '' ⇒ every
  // existing world's emitted bytes are untouched (the char net holds).
  const castShadows = shadows && typeof shadows === 'object' && shadows.cast ? shadows : null;
  // the live light's split (liveShadows, above): what moves casts each frame (`actors`), the static world into its own
  // map, drawn once at load (`hour`). Its box follows the action at `span` (16 m by default, in world units: a box 32 m
  // across, a 2048 map's texel a centimetre and a half, so a foot's shadow meets the foot; seats grow it), led `lead`
  // (8 m) ahead along the camera's ground with one focus, so it covers the hero and what is near it where the frame
  // looks (8 m behind the hero to 24 m ahead), not a disc round the hero half of which is behind the camera. The tier
  // (`lightTier`, scene/live-light.js liveLightDefaults) sizes the maps where the world names none
  const liveUnit = Number.isFinite(metersPerUnit) && metersPerUnit > 0 ? metersPerUnit : 1;
  // (a figure that stands still for the whole level, a parked vehicle: the static world's, on a page with the hour's
  // map: it casts into that map wherever it stands. No such body, or no hour map: both channels as they were)
  const stillBodies = !!(liveShadows && liveShadows.hour) && entityList.some((e) => e && e.rule && e.rule.type === 'static' && e.body && (e.body.type === 'figure-rig' || e.body.type === 'figure-frames'));
  const liveShadowBlock = liveShadows ? liveShadowScript({
    actors: liveShadows.actors, hour: liveShadows.hour,
    // (indoors the actors' light stands below, straight up: the blob's map)
    toLight: liveIndoor ? [0, 0, -1] : shadowToLight(PL, shadows),
    alpha: typeof shadows.alpha === 'number' ? shadows.alpha : 0.38,
    mapSize: shadows.mapSize || (lightTier && lightTier.mapSize) || 2048,
    span: shadows.span || Math.round((16 / liveUnit) * 1e4) / 1e4,
    ...(liveShadows.actors ? { lead: Number.isFinite(shadows.lead) && shadows.lead >= 0 ? shadows.lead : Math.round((8 / liveUnit) * 1e4) / 1e4 } : {}),
    ...(liveIndoor ? { indoor: true } : {}),
    ...(form && form.room && form.room.reflect && form.room.reflect.floods ? { floods: true } : {}),
    ...(stillBodies ? { stills: true } : {}),
    ...(shadows.fit && Array.isArray(shadows.fit.at) && shadows.fit.half > 0 ? { fit: { at: shadows.fit.at, half: shadows.fit.half } } : {}),
    ...(form && form.land && form.room && liveShadows.hour ? { landSun: true } : {}),
    // (any form land: its sun the one light, the actors' map laid on it by the surfaces three lights)
    ...(form && form.land ? { formLand: true } : {}),
    ...(liveUnit !== 1 ? { unit: liveUnit } : {}),
    ...(Array.isArray(shadows.noCastGroups) && shadows.noCastGroups.length ? { noCast: shadows.noCastGroups } : {}),
    ...(Number.isFinite(shadows.bias) && shadows.bias > 0 ? { bias: shadows.bias } : {}),
    ...(Number.isFinite(shadows.fitMin) && shadows.fitMin > 0 ? { fitMin: shadows.fitMin } : {}),
    // (the hour map's own depth bias in metres, and `whole`: every static solid in it, shown or not; a city's, geocity/scene.js)
    ...(Number.isFinite(shadows.hourBias) && shadows.hourBias > 0 ? { hourBias: shadows.hourBias } : {}),
    ...(shadows.whole === true && liveShadows.hour ? { whole: true } : {}),
  }) : '';
  // (walkers, cars and the controllable bodies flag themselves as casters for `cast` and for `actors`)
  const castsActors = !!castShadows || !!(liveShadows && liveShadows.actors);
  const castShadowBlock = castShadows ? castShadowScript({
    toLight: shadowToLight(PL, castShadows),
    alpha: typeof castShadows.alpha === 'number' ? castShadows.alpha : 0.38,
    mapSize: castShadows.mapSize || 2048,
    span: castShadows.span || 420,
    // non-casting groups (interiors): a roof/ceiling group that receives but never casts, so it
    // can't blanket the floor in shadow. Key present only when declared ⇒ existing worlds unchanged.
    ...(Array.isArray(castShadows.noCastGroups) && castShadows.noCastGroups.length ? { noCast: castShadows.noCastGroups } : {}),
    // rock-scale shadows: contact slack and FIT floor in world units, present only when declared (bytes unchanged otherwise)
    ...(Number.isFinite(castShadows.bias) && castShadows.bias > 0 ? { bias: castShadows.bias } : {}),
    ...(Number.isFinite(castShadows.fitMin) && castShadows.fitMin > 0 ? { fitMin: castShadows.fitMin } : {}),
  }) : '';
  // walkers that wait at signalled crossings (the planned city's) read the cars' signals; any other walks as before
  // (a played district's people react to the street, walkers.js `react`: where its pilot gets into cars, a played city)
  const walkersReact = !capture && walkerList.some((w) => w.blend) && (Array.isArray(entities) ? entities : []).some((e) => e && e.mount && e.mount.cab);
  const walkerFollow = !capture && walkerList.some(w => w.follow);
  const walkersBlock = walkerList.length ? walkersChannelScript(walkerList, walkerBank, { cast: castsActors, capture: !!capture, ...(walkerList.some((w) => Array.isArray(w.holds)) ? { signals: Array.isArray(signals) ? signals : [] } : {}), ...(walkersReact ? { react: true } : {}) }) : '';
  // rig preview channel (rig-preview plan): a packed figure carrying `preview` plays its clips in place
  // on this page (the eyes gate for a rigged layered solid). The bank carries the figure once, without
  // its preview key. Absent ⇒ zero bytes.
  const previewList = Object.entries(packedFigures).filter(([, f]) => f && f.rig === true && f.preview && typeof f.preview === 'object').flatMap(([name, f]) => (Array.isArray(f.preview) ? f.preview : [f.preview]).map((pv) => ({ figure: name, ...pv })));   // (a list: one figure previewed more than once, a film's cast sharing a hero)
  const previewBank = {};
  for (const pv of previewList) { const { preview, ...fig } = packedFigures[pv.figure]; previewBank[pv.figure] = fig; }
  // a previewed figure with the PAINTED face (face-paint-rig.js `paintTex`) hides its static textured face with the solid,
  // so the textured meshes carry their group's name as the plain ones do (absent ⇒ the same bytes)
  const previewPainted = previewList.some((pv) => pv.hide && previewBank[pv.figure]?.paintTex);
  // …and any previewed figure hides its static TEXTURED faces with the solid (a barked staff, a printed board in its
  // hand): the textured meshes carry their group's name whenever the hidden group has textured faces; before, only a
  // painted face's did, and a hero holding a barked staff stood beside a frozen copy of it while its clips played
  // (absent ⇒ the same bytes: a page with no preview, or no textured face in the hidden group)
  const previewTextured = previewPainted || previewList.some((pv) => pv.hide && faces.some((f) => f && f.texture && (f.group === pv.hide || String(f.group).startsWith(pv.hide + ':'))));
  // DRAW LAYERS (channels/draw-layers.js): a page whose render groups carry a face `layer`, or whose previewed figure's
  // parts carry `ranges` (the same layers on the rig pack), draws the stencil rules — the layers block, the stencil
  // buffer, the toon hulls' tests and the preview's layered parts. The hair rule is on when some face or part is hair.
  // Absent ⇒ every one of them is '' or its old text.
  const layeredGroups = groups.filter((g) => g.layer);
  const previewParts = previewList.flatMap((pv) => (previewBank[pv.figure]?.parts || []).filter((p) => p && p.ranges));
  const layered = layeredGroups.length > 0 || previewParts.length > 0;
  const layersBlock = layered ? drawLayersScript({ hair: layeredGroups.some((g) => g.layer === 'hair') || previewParts.some((p) => p.ranges.hair), groups: layeredGroups.map((g) => g.name) }) : '';
  // A preview carrying `ink` (the layered kind's character ink) outlines its moving parts with the toon setup's builders
  // and hides the static outline with the static solid; the channel only sees the ink cfg then (absent ⇒ same bytes).
  const rigPreviewBlock = previewList.length ? rigPreviewChannelScript(previewList, previewBank, { ...(toonInkCfg && previewList.some((pv) => pv.ink) ? { toonInk: toonInkCfg } : {}), ...(layered ? { layers: true } : {}) }) : '';
  // stroke overlay channel (stroke-affordances S3): drawing on a layered solid's page; an input channel that hands
  // the stroke back as an update_sketch patch. Present only when the layered manifest opts in ⇒ else zero bytes.
  const strokeOverlayBlock = strokeOverlay && typeof strokeOverlay === 'object' && strokeOverlay.views ? strokeOverlayChannelScript(strokeOverlay) : '';
  // cars channel (the driver-ants sibling of walkers): each car names a baked mesh in `carMeshes` and
  // carries a lane path; only the meshes actually driven are embedded. Absent/empty ⇒ '' ⇒ a car-free
  // world is byte-identical (same discipline as walkers).
  const carList = (Array.isArray(cars) ? cars : []).filter((c) =>
    c && typeof c.car === 'string' && carMeshes[c.car] && Array.isArray(c.path) && c.path.length > 1);
  const carBank = {};
  for (const c of carList) carBank[c.car] = carMeshes[c.car];
  // a signalised city hands `signals` + `trafficLanes` (world-kinds attachCityCars): the cars then run
  // the shared traffic model; without them the legacy constant-speed script is emitted, byte-identical
  const trafficSpec = Array.isArray(signals) && signals.length && Array.isArray(trafficLanes) ? { lanes: trafficLanes, signals, T: trafficConstants || undefined } : null;
  const carsBlock = carList.length ? carsChannelScript(carList, carBank, { cast: castsActors, traffic: trafficSpec }) : '';
  // a metro's traffic (channels/flow.js): its lanes stepped and its vehicles drawn near the camera; none ⇒ ''
  // (a played page with a car to get into: the traffic gives way to it and stands in its way, flow.js `play`)
  // a played city's map (channels/map-channel.js): a radar in the corner and the map on M, on mana-ui in the HUD's look; none ⇒ ''
  // (a planned map's carries its own look, `theme`: on a page whose HUD is not mana-ui's it mounts mana-ui of its own)
  const mapBlock = cityMap && (manaHud || cityMap.theme !== undefined) && !capture ? mapScript(cityMap, manaHud ? manaHud.theme ?? null : cityMap.theme, manaShared ? { shared: manaShared } : {}) : '';
  // what the hero carries as a screen (channels/bag-channel.js): the inventory on I, on mana-ui in the HUD's look; none ⇒ ''
  const bagBlock = bagUi && manaHud && !capture ? bagScript(bagUi, manaHud.theme ?? null, manaShared ? { shared: manaShared } : {}) : '';
  // (the hero's trees as a screen on T, mana-ui's skill tree, where the world has them)
  const treesBlock = trees && typeof trees === 'object' && !capture ? treesScript(trees, manaHud?.theme ?? null, manaShared ? { shared: manaShared } : {}) : '';
  // the hero's phone (channels/phone-channel.js): the givers met and their threads on P, on mana-ui in the HUD's look; none ⇒ ''
  const phoneBlock = phoneUi && manaHud && !capture ? phoneScript(phoneUi, manaHud.theme ?? null, manaShared ? { shared: manaShared } : {}) : '';
  // the city's cars as bodies (channels/cab-pool.js): a cab drawn from the pooled templates, one taken from the traffic; none ⇒ ''
  // (their paint under a clear coat, channels/car-paint.js: the sky by Fresnel and the sun's glint, on a page out of doors
  // whose finish asks to reflect; any other page draws them as it did)
  const coatEnv = hasPool && (flow || entityList.some((e) => e.mount && e.mount.cab)) && finish && finish.reflect && !PL.indoor ? skyEnv(PL.sky) : null;
  const carPaintBlock = coatEnv ? carPaintScript(coatEnv, PL.toLight) : '', coat = !!carPaintBlock;
  const cabPoolBlock = hasPool && entityList.some((e) => e.mount && e.mount.cab && (e.mount.pool || e.mount.spare)) ? cabPoolScript({ kinds: flow?.kinds, ...(coat ? { coat } : {}), mayhem: hasEvents && events.reactions.some((r) => r && typeof r.on === 'string' && r.on.startsWith('mayhem:')), patrol: entityList.some((e) => e.carBody), ...(entityList.some((e) => e.mount && e.mount.pool && e.mount.pool.gate) ? { gate: true } : {}), ...(flow && Number.isFinite(flow.witness) ? { witness: flow.witness } : {}) }) : '';
  // what happens at a played city's jobs' stops (channels/job-stops.js): bins tipped into the truck, a passenger in and
  // out, a parcel handed over; none ⇒ ''
  const jobStopsBlock = jobStops && !capture ? jobStopsScript(jobStops) : '';
  // (a district's infra requests worked in place, channels/fix-sites.js: none ⇒ not a byte)
  const fixSitesBlock = fixSites && !capture ? fixSitesScript(fixSites) : '';
  // a played city's operated machines (channels/operate.js): a site's excavator under the operator's levers; none ⇒ ''
  const operateBlock = operate && Array.isArray(operate.machines) && operate.machines.length ? operateScript(operate) : '';
  const flowSpec = readFlow(flow), flowBlock = flowSpec && hasPool ? flowChannelScript(flowSpec, { play: entityList.some((e) => e.mount && e.mount.cab), ...(coat ? { coat } : {}), ...(liveShadows && liveShadows.actors ? { cast: true } : {}), ...(hasHubs ? { hubs: true } : {}) }) : '';
  // a city's aviation lights (channels/beacons.js): blinking over its tallest on the world clock; none ⇒ ''
  const beaconsSpec = readBeacons(beacons), beaconsBlock = beaconsSpec ? beaconsChannelScript(beaconsSpec) : '';
  // effects[] block (U3): one fullscreen premultiplied quad per layer, each camera-fed and stacked
  // above fog (renderOrder 100001+i). Same shape as the fog quad, so fog stays byte-identical and
  // glow/wisp layers ride beside it. uTime rides window.__mojClock (pinned by frame()/step()).
  const effectsBlock = effectsList.length ? `
// ---- effects layers (game UI language U3): stacked raymarch overlays over the world ----${fxDepth ? `
// depth prepass for the layers that clip at the scene (effects depthClip): every effect quad (and fog) hidden, the
// scene's depth rendered to a texture the layers read as uDepth
const __fxDT = new THREE.DepthTexture(), __fxRT = new THREE.WebGLRenderTarget(1, 1, { depthTexture: __fxDT }), __fxQuads = [];
const __fxPrepass = () => {
  const __ps = renderer.getSize(new THREE.Vector2()), __pd = renderer.getPixelRatio();
  const __pw = Math.max(1, Math.round(__ps.x * __pd)), __ph = Math.max(1, Math.round(__ps.y * __pd));
  if (__fxRT.width !== __pw || __fxRT.height !== __ph) __fxRT.setSize(__pw, __ph);
  const __fq = typeof __fogQuad !== 'undefined' ? __fogQuad : null; if (__fq) __fq.visible = false;
  for (const q of __fxQuads) q.visible = false;
  renderer.setRenderTarget(__fxRT); renderer.render(scene, camera); renderer.setRenderTarget(null);
  for (const q of __fxQuads) q.visible = true; if (__fq) __fq.visible = true;
};` : ''}
${effectsList.map((layer, i) => `{
const __eU${i} = { uCamPos:{value:new THREE.Vector3()}, uCamBasis:{value:new THREE.Matrix3()}, uRes:{value:new THREE.Vector2()}, uTime:{value:0}, uFov:{value:1}, ${layer.depthClip && fxDepth ? 'uDepth:{value:__fxDT}, uNear:{value:0.1}, uFar:{value:4000}, ' : ''}${overlayExtras(layer)} };
const __eMat${i} = new THREE.ShaderMaterial({ uniforms: __eU${i}, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: ${safeJson(layer.frag)}, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
const __eQuad${i} = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __eMat${i});
__eQuad${i}.frustumCulled = false; __eQuad${i}.renderOrder = ${100001 + i};
const __efw${i} = new THREE.Vector3(), __efr${i} = new THREE.Vector3(), __efu${i} = new THREE.Vector3(), __efs${i} = new THREE.Vector2();
__eQuad${i}.onBeforeRender = (rnd, scn, cam) => {
  cam.getWorldDirection(__efw${i}); __efr${i}.crossVectors(__efw${i}, cam.up).normalize(); __efu${i}.crossVectors(__efr${i}, __efw${i}).normalize();
  __eU${i}.uCamBasis.value.set(__efr${i}.x, __efu${i}.x, __efw${i}.x, __efr${i}.y, __efu${i}.y, __efw${i}.y, __efr${i}.z, __efu${i}.z, __efw${i}.z);
  __eU${i}.uCamPos.value.copy(cam.position);
  __eU${i}.uFov.value = cam.fov * Math.PI / 180;
  rnd.getSize(__efs${i}); const __dpr = rnd.getPixelRatio(); __eU${i}.uRes.value.set(__efs${i}.x * __dpr, __efs${i}.y * __dpr);
  __eU${i}.uTime.value = (window.__mojClock != null ? window.__mojClock : (typeof performance !== 'undefined' ? performance.now() : 0)) / 1000;${layer.depthClip && fxDepth ? `
  __eU${i}.uNear.value = cam.near; __eU${i}.uFar.value = cam.far;` : ''}
};
scene.add(__eQuad${i});${fxDepth ? ` __fxQuads.push(__eQuad${i});` : ''}
}`).join('\n')}
` : '';
  // directional contact-shadow key (arena-atmosphere worlds): when the payload carries a baked
  // light AND opts into contact shadows, the live blobs elongate along the light's ground cast —
  // same down-probe, oriented ellipse (see suitShadowBlock). No light (or a sun at/below the
  // horizon) ⇒ null ⇒ the emitted channel is byte-identical.
  const shadowKey = (() => {
    if (!shadows || !light || !Array.isArray(light.toLight)) return null;
    const [tx, ty, tz] = light.toLight;
    const horiz = Math.hypot(tx, ty);
    if (!(horiz > 1e-6) || !(tz > 0.05)) return null;
    const dir = [-tx / horiz, -ty / horiz];
    return { dir, rot: Math.atan2(dir[1], dir[0]), stretch: Math.min(4.5, horiz / tz) };
  })();
  // a level's pettable fauna (channels/fauna-pet.js: a herd's `interact: 'pet'`), riding the controllable runtime;
  // none ⇒ no bytes
  const faunaPets = Object.fromEntries(entityList.filter((e) => e.pet && typeof e.id === 'string').map((e) => [e.id, e.pet]));
  const faunaPetBlock = hasControllable && Object.keys(faunaPets).length ? faunaPetScript({ pets: faunaPets }) : '';
  // a level's MOUNTS (channels/mount-ride.js: a horse's `mount`), its reach and its getting on and off; none ⇒ no bytes
  // (a horse that comes when called, `mount.call`: the whistle and its name, mount-ride.js; else as it was)
  const callable = entityList.find((e) => e && e.mount && e.mount.call);
  const mountRideBlock = hasControllable && entityList.some((e) => e && e.mount) ? mountRideScript({ ...(entityList.some((e) => e && e.mount && e.mount.cab) ? { cab: true } : {}), ...(callable ? { call: { name: callable.mount.name ?? null } } : {}) }) : '';
  // a body in the form render (gen-7: a figure's `form`) is lit along the world's sun, the live light's own travel
  const formSun = Object.values(packedFigures || {}).some((f) => f && f.rig && f.form)
    ? shadowToLight(PL, shadows && typeof shadows === 'object' ? shadows : null) : null;
  // a page with party battles: the fight's clearing (__mojClip), whatever its stage (rpg-channel.js), emitted only for it
  const arenaClip = !!(hasEvents && fightPage);
  // THE PIXEL BUDGET: a page played live (the controllable channel: its pilot is the page's own pick), never a capture
  // (its frame is its size), a headset's (its own) or the pixel look's (its own density). Every other page keeps its bytes
  const pixelBudget = !!(hasControllable && !capture && !xrCfg && !pixel);
  const compileAhead = !!(hasControllable && !capture && !xrCfg);   // (a game's shaders built before its first frame: __mojLoop)
  const windSource=liveGrass?.wind || terrain?.wind || sway?.wind;
  const wakeKinds={plant:!!(grassBlock||terrain?.wind),cloth:!!swayBlock,water:!!(liquidMesh||shallowsBlock||seawayBlock||surfaces?.some(s=>s?.aqua))};
  const animalFigures=Object.keys(figures||{}).filter(k=>{
    const f=figures[k];return f && (f.kind==='animal'||f.fauna||f.species);
  });
  const useWake=(hasControllable||hasEvents||capture||walkerList.length) && Object.values(wakeKinds).some(Boolean);
  const useMemory=(hasEvents && (events.cast===true || events.fxStyle)) || ((hasControllable||walkerList.length) && (snowPrintsBlock || softGroundBlock || grassBlock || rupa?.pools?.length));
  const wakeBlock=useWake ? sceneryWakeScript({...wakeKinds,animals:animalFigures,wind:Number.isFinite(windSource?.speed) && Number.isFinite(windSource.dir) ?
    [windSource.speed*Math.cos(windSource.dir),windSource.speed*Math.sin(windSource.dir)] : [0,0]}) : '';
  const elementalContacts = hasEvents && events.cast === true && (
    (events.reactions || []).some(r => r?.op === 'beam' || (r?.op === 'puff' && ['ignite','freeze','thunder','sparks'].includes(r.is))) ||
    events.rpg?.juice?.fx?.puffs?.some(k => ['ignite','freeze','thunder','sparks'].includes(k)) ||
    Object.keys(events.rpg?.juice?.fx?.beams || {}).length > 0);
  const controllableBlock = hasControllable ? controllableChannelScript(entityList, camera, packedFigures, { gForce: !!(gForce && bloomOn), vehicleBloom: !!bloomOn, elementalContacts, exposeBodies: !!capture || pixelLens || talkFaces || !!fxNorm || !!(fire && Array.isArray(fire.sources) && fire.sources.some((x) => x.follow && Number.isFinite(x.char))) || (hasEvents && events.cast === true && (statusElements(events).length > 0 || transitKinds(events).length > 0 || bodiesWanted(events))) || (hasEvents && (events.wreck === true || events.layer0 === true || Array.isArray(events.arrive))), pilot, spectate, ai, colliders, breakables, breakPieces, ...(loose ? { loose } : {}), ...(heave ? { heave } : {}), ...(drivers ? { drivers } : {}), ...(shipSea ? { shipSea } : {}), ...(rupa ? { rupa } : {}), hangar, match, shadows, smoke, wreckExplodes, tutorial, aiDifficulty, lock, commander, key: shadowKey, toonInk: toonInkCfg, driveSurface, ...(screen ? { touch: true, ...(courseTouch ? { courseTouch } : {}), ...(manaHudBlock ? { touchView: 'mana' } : {}) } : {}), ...(runner ? { runner } : {}), ...(roll ? { roll, rollWaits: !!game } : {}), ...(seats ? { seats, ...(hasEvents && Array.isArray(events.sources) && events.sources.some((x) => x && x.seatUse) ? { seatUses: true } : {}) } : {}), gearGranted: !!(game && game.powers && Object.values(game.powers.grants || {}).some((g) => g && g.gear)), ...(game && game.powers && Object.values(game.powers.grants || {}).some((g) => g && g.vayo) ? { vayoGranted: true } : {}), ...(formSun ? { formSun, ...(form && form.land ? { formLand: true } : {}) } : {}), ...(form && form.land && form.land.lean ? { landHold: true } : {}), ...(tempo ? { tempo } : {}), ...(keying ? { keying } : {}), ...(styleMeter ? { styleMeter } : {}), ...(xrCfg ? { xr: true } : {}), ...(hasEvents && events.rpg && typeof events.rpg === 'object' ? { acts: true } : {}), ...(hasEvents && events.rpg && typeof events.rpg === 'object' && events.rpg.rules?.stage === 'backdrop' ? { backdrop: true } : {}), ...(hasEvents && triggersIn(events) ? { trigger: true } : {}), ...(hasEvents && walksFinding(events) ? { routeFind: true } : {}), ...(hasEvents && glides(events) ? { glide: true } : {}), ...(!capture && Object.values(packedFigures || {}).some((f) => f && f.wake) ? { wake: { air: !(form && form.land && form.land.sky && form.land.sky.void) } } : {}), ...(hasEvents && events.fxStyle && typeof events.fxStyle === 'object' && events.fxStyle.flow ? { flow: true } : {}), ...(fire && fire.gusts && Array.isArray(fire.sources) && fire.sources.length ? { gusts: true } : {}), ...(knock ? { knock } : carriesKnock(entityList, events, game) ? { knock: { attacks: true } } : {}), ...(stillBodies ? { stills: true } : {}), ...(form && form.room && form.room.place ? { place: form.room.place } : {}), ...(Array.isArray(veils) && veils.length ? { veils } : {}), ...(Array.isArray(barriers) && barriers.length ? { barriers } : {}), ...(heldGates && typeof heldGates === 'object' ? { heldGates } : {}), ...(trees && typeof trees === 'object' ? { trees } : {}), ...(explored && typeof explored === 'object' ? { explored } : {}), ...(stairZones ? { stairs: stairZones } : {}), ...(form && form.room && form.room.figures ? { roomLit: true } : {})  }) : '';
  // the headset: on a page with a controllable channel it drives the pilot (channels/xr.js `ctrl`), else it walks
  // (and on a pilot whose figure carries its hands, hero-xr-hands.js, the hands on the controllers)
  // (a page with a mana-ui surface, a party's battles: its screens on a panel in the headset, the controllers its own)
  const xrBlock = xrCfg ? xrModeScript(controllableBlock ? xrConfig(xr, walkCfg, { ctrl: true }) : xrCfg, { ctrl: !!controllableBlock, hands: !!controllableBlock && Object.values(figures || {}).some((f) => f && f.xrHands), mana: !!(hasEvents && events.rpg && typeof events.rpg === 'object') }) : '';
  // bespoke channels hand their finished blocks into the registry-ordered runtime section
  chBlocks.physics = physicsBlock;
  chBlocks.actions = actionsBlock;
  chBlocks.events = eventsBlock;
  chBlocks.controllable = controllableBlock;
  // a fleet's hull kibble (hull-kibble.js): its blocks' plating detail in parallax layers; absent ⇒ nothing
  const kibbleOn = readKibble(kibble);
  // the setup/post blocks hand theirs into the SETUP_CHANNELS-ordered sections (S3):
  // the registry owns splice order per anchor; the template interpolates one section call
  // per anchor instead of a hand-wired run of block variables.
  // Coat splats: the gaussians surfaceSplats grows off a
  // polygonizer field. Purely additive presentation — a coat declares no surface, so it
  // never reaches the printable set, the closure audit, or the world-contract tiers. An
  // empty list emits ZERO bytes (the row carries sep:'' and the char net pins it).
  const splatList = Array.isArray(splats)
    ? splats.filter((sp) => sp && Array.isArray(sp.c) && Array.isArray(sp.t1) && Array.isArray(sp.t2) && Array.isArray(sp.scale))
    : [];
  const splatBlock = splatList.length ? splatChannelScript(splatList) : '';

  // toon ink (toon-shading Phase 2): the outline block, emitted only when the toon dial asks for
  // ink AND some group packed ink buffers. `width` is a fraction of the largest ink geometry's
  // bounding radius (`widthAbs` = world units instead); `crease` the EdgesGeometry angle.
  const toonBlock = toonInk && (groups.some((g) => g.ink) || hasControllable) ? toonInkScript(toonInkCfg, layered ? { layers: true } : undefined) : '';

  // crystal (crystal-shine S4): emitted only when some group carries crystal faces — the live response for those
  // groups, and each stone's print traced once here (crystal-prints.js). Absent → zero bytes.
  const cryGroups = groups.filter((g) => g.crystal);
  const crystalBlock = cryGroups.length ? (() => {
    const toL = crystalSun(PL.toLight);
    const gems = Object.fromEntries([...new Set(cryGroups.flatMap((g) => g.crystal.gems))].map((name) => [name, shineOptics(name)]));
    // a crystal group a mover drives throws its print live (re-traced on the page as it turns); the rest bake here
    const moving = new Set((chLists.movers || []).map((mv) => mv.group).filter((g) => cryGroups.some((cg) => cg.name === g)));
    return crystalChannelScript({ toLight: toL, gems, prints: crystalPrintsFor(expanded, toL, undefined, moving.size ? { skip: moving } : {}), pools: crystalGlowPools(expanded), ambient: light && Number.isFinite(light.ambient) ? light.ambient : 0.4,
      ...(moving.size ? { live: crystalLivePrints(expanded, moving) } : {}) });
  })() : '';
  // crystal light (crystal-rig R2): lamps through the page's crystals, each gem an operator, re-solved every frame.
  // Present only when the payload's `crystalLight` resolves against its faces; groups a mover drives are raycast live
  // (the static rest is one occluder grid). Absent → zero bytes.
  const cryRig = crystalLight ? crystalRigFor(expanded, crystalLight) : null;
  const crystalLightBlock = cryRig ? crystalLightChannelScript({ ...cryRig,
    dynamic: [...new Set((chLists.movers || []).map((mv) => mv.group).filter((g) => typeof g === 'string' && !cryRig.stones.some((st) => st.group === g)))] }) : '';
  // fire (flame-depiction): live flames on their props, embers and smoke, lighting the world's basic materials. Present only
  // with a resolved `fire` (fire/fire.js resolveFire); after the terrain block so it can read the wind. Absent → zero bytes.
  const fireBlock = fire && Array.isArray(fire.sources) && fire.sources.length ? fireChannelScript(bloomOn ? { ...fire, hot: true } : fire, receivesCurrent('fire')) : '';
  // metal (metal-surfaces S3): emitted only when some group carries metal faces — one studio, one lookup texture and
  // one program for every metal surface on the page, the studio's dome tinted by the scene's sky when it has one.
  // Absent → zero bytes.
  // (and a rigged figure's bone parts that carry metal: a hero wearing its cube's materials, rig-bake.js `metal`)
  const rigMetal = Object.values(packedFigures).flatMap((f) => (f && f.rig === true && Array.isArray(f.parts) ? f.parts.flatMap((p) => (p && p.metal ? p.metal.surfaces : [])) : []));
  const metKeys = [...new Set([...groups.filter((g) => g.metal).flatMap((g) => g.metal.surfaces), ...rigMetal])].sort();
  const metalBlock = metKeys.length ? metalChannelScript({ toLight: PL.toLight,
    inputs: metalChannelInputs(metKeys, { sky: skyDome && !skyDome.space ? skyDome : null, unit: metersPerUnit,
      // a cube's contrast with its `metal` term: the metal multiplies in the occlusion its faces carry, over the cube's ground
      ...(vertexContrast && vertexContrast.metal > 0 ? { shade: true, ground: vertexContrast.ground, air: vertexContrast.sky } : {}) }) }) : '';
  const setupBlocks = {
    sky: skyBlock + hazeBlock, water: blendBlock + waterBlock, shadowDecal: shadowBlock, inkDecal: inkBlock,
    glow: glowBlock, specular: specBlock, pick: pickBlock, castShadow: castShadowBlock || liveShadowBlock,
    splats: splatBlock, layers: layersBlock, toon: toonBlock, crystal: crystalBlock, metal: metalBlock,
    creases: creasesCfg || occlusionCfg ? creasesChannelScript(creasesCfg, { metersPerUnit, ...(occlusionCfg ? { occlusion: occlusionCfg } : {}), ...(occlusionCfg && lightTier && lightTier.ao === 0.5 ? { aoHalf: true } : {}) }) : '',
    // the live light's budget (channels/cast-shadows.js liveBudgetScript): a page world-scene gave a tier counts what it draws
    lightBudget: lightTier && (liveShadows || occlusionCfg) ? liveBudgetScript(lightTier) : '',
    fx: fxBlock, spriteSfx: spriteSfxBlock, marks: marksBlock, shoot: shootBlock, shootSet: shootSetBlock, audio: audioBlock, game: gameBlock, versus: versusBlock, brawl: brawlBlock, board: boardBlock, meet: meetBlock, court: courtBlock, turns: turnsBlock, pitch: pitchBlock, holo: holoBlock, match3: match3Block, innings: inningsBlock, broadcasts: broadcastsBlock, mission: missionBlock, damageRing: damageRingBlock, briefing: briefingBlock, lesson: lessonBlock, seatLobby: seatLobbyBlock, speedfx: speedfxBlock,
  };

  return `<!doctype html>
<html lang="en"${screen ? ` data-screen="${escapeHtml(String(screen.pole))}" data-orientation="${screen.portrait ? 'portrait' : 'landscape'}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1${screen ? ', viewport-fit=cover' : ''}">
<title>${escapeHtml(title)}</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;background:#0b1220;color:#cfe3ff;font:13px/1.4 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center}${backdropUrl ? `
  body{background:#04070d url("${backdropUrl}") center/cover no-repeat fixed}
  #wrap{background:transparent}` : ''}
  #wrap{position:relative;width:${W}px;height:${H}px;max-width:100%;aspect-ratio:${W} / ${H};overflow:hidden}
  #wrap .mana-root{position:absolute}
${spin || reviewFrame ? `  /* ?spin=1 is the EMBED read (a preview pane iframes this page): fill whatever viewport
     the host gives instead of holding the authored studio pixel size — a short pane would
     otherwise clip the canvas bottom (and skew the camera aspect the fit is computed at). */
  #wrap{width:100vw;height:100vh}
` : ''}${sync === true && !hasTour ? `  /* a framed STATE (exhibit/states.js, channels/sync.js) fills its frame, as a toured page fills its window */
  html,body{height:100%}#wrap{width:100vw;height:100vh;height:100dvh;max-width:none;aspect-ratio:auto}
` : ''}${hasTour ? `  /* a TOUR (exhibit/tour.js) is an exhibit: it fills the window it is shown in, a phone's or a kiosk's, so its plate is
     always on screen (an authored studio size taller than a phone would put the plate below the fold) */
  html,body{height:100%}#wrap{width:100vw;height:100vh;height:100dvh;max-width:none;aspect-ratio:auto}
` : ''}${match3Block ? `  /* a MATCH-3 board (channels/match3.js) is played: the page fills the window, a phone's too, and the view strip never
     shows (the board owns the camera; its own panels are the HUD) */
  html,body{height:100%;overflow:hidden}#wrap{width:100vw;height:100vh;height:100dvh;max-width:none;aspect-ratio:auto}#hud{display:none}
` : ''}${(mission || framePlayed || grammarHud) && !capture && !screen ? `  /* a MISSION (channels/mission.js) is played, and its HUD and screens are laid over the window: the page fills it, as
     a toured page does, where its game names no screen of its own (a screen holds its own frame, below) */
  html,body{height:100%;overflow:hidden}#wrap{width:100vw;height:100vh;height:100dvh;max-width:none;aspect-ratio:auto}
` : ''}${screen ? `  /* the SCREEN the game is made for (game/screen.js): the page fills its window and #wrap holds the frame inside
     it (screenFit below), bars past its reach; the safe area is the notch's and the home bar's */
  :root{--safe-t:env(safe-area-inset-top,0px);--safe-r:env(safe-area-inset-right,0px);--safe-b:env(safe-area-inset-bottom,0px);--safe-l:env(safe-area-inset-left,0px)}
  html,body{height:100%;overflow:hidden}
  body{background:#000;justify-content:center;height:100dvh}
  #wrap{max-width:none;aspect-ratio:auto;flex:none}
${SCREEN_ZONES_CSS}
` : ''}${captureCss}  canvas{display:block;width:100%;height:100%}
  .hud{position:absolute;left:8px;top:8px;display:flex;gap:6px;flex-wrap:wrap}
  .hud button{color:#9cc4ff;background:rgba(11,18,32,.6);border:1px solid #24324a;border-radius:5px;padding:4px 10px;cursor:pointer;font:inherit}
  .hud button.on{background:#1b2740;color:#fff}
  .hud button.off{opacity:.45;text-decoration:line-through}${hud ? '' : `
  /* hud:false (?hud=0 — e.g. a game-shell level iframe): the dev-chrome strip (view cams,
     wireframe, fly/walk, reverse view, AI attack) stays in the DOM so every channel keeps
     appending to it and the keyboard twins (V/G/…) keep working, but it never shows. The
     speaker button hides with it — the shell's settings panel owns audio over the sidecar. */
  .hud,.moj-audio-btn{display:none}`}${!hud || chrome !== false ? '' : `
  /* chrome:false (a page that is one picture, a science world): the view-cam and wireframe strip and the corner hint
     never show; the keyboard twins keep working and the page's own panels stay */
  .hud,.hint{display:none}`}
  .hint{position:absolute;right:8px;bottom:8px;color:#6f86ad;font-size:11px;user-select:none}
  .moj-readout{position:absolute;left:8px;bottom:8px;background:rgba(11,18,32,.82);border:1px solid #24324a;border-radius:6px;padding:7px 10px;font-size:12px;color:#cfe3ff;display:flex;flex-direction:column;gap:2px;font-variant-numeric:tabular-nums;pointer-events:none;z-index:4}
  .moj-readout b{color:#fff;margin-bottom:2px}
  .moj-readout .v{color:#7ee2a6}
  .moj-readout .a{color:#ff9b80}
  .mol-popup{position:absolute;min-width:120px;max-width:240px;background:rgba(11,18,32,.93);border:1px solid #2c3e5c;border-radius:7px;padding:8px 10px;font-size:12px;color:#cfe3ff;pointer-events:none;box-shadow:0 6px 22px rgba(0,0,0,.45);z-index:5}
  .mol-popup .pk-label{font-weight:600;color:#fff;margin-bottom:4px}
  .mol-popup .pk-row{display:flex;justify-content:space-between;gap:12px;line-height:1.5}
  .mol-popup .pk-row .pk-k{color:#7f9bc4}${hasSigns ? `
  .moj-signs{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:6}
  .moj-sign{position:absolute;pointer-events:auto;max-width:240px;box-sizing:border-box;line-height:1.4;transition:opacity .18s ease}
  .moj-sign--popup{width:210px}
  .moj-sign-track.moj-sign--popup,.moj-sign-track.moj-sign--toast,.moj-sign-pt.moj-sign--popup,.moj-sign-pt.moj-sign--toast{transform:translate(-50%,calc(-100% - 10px))}
  .moj-sign-track.moj-sign--tooltip,.moj-sign-pt.moj-sign--tooltip{transform:translate(-50%,-50%)}
  .moj-slot-top{left:50%;top:12px;transform:translateX(-50%)}
  .moj-slot-top-left{left:12px;top:12px}.moj-slot-top-right{right:12px;top:12px}
  .moj-slot-center{left:50%;top:50%;transform:translate(-50%,-50%)}
  .moj-slot-bottom{left:50%;bottom:12px;transform:translateX(-50%)}
  .moj-slot-bottom-left{left:12px;bottom:12px}.moj-slot-bottom-right{right:12px;bottom:12px}
  .moj-sign--toast{opacity:0;text-align:center}.moj-sign--toast.show{opacity:1}
  .moj-sign--tooltip{cursor:pointer}
  .moj-dot{display:block;width:11px;height:11px;border-radius:50%;box-shadow:0 0 8px rgba(0,0,0,.4)}
  .moj-tip{position:absolute;left:50%;bottom:calc(100% + 7px);transform:translateX(-50%);white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s ease}
  .moj-sign--tooltip:hover .moj-tip,.moj-sign--tooltip:focus .moj-tip,.moj-sign--tooltip.tapped .moj-tip{opacity:1}
  .moj-pages{overflow:hidden}.moj-pg{display:none}.moj-pg.on{display:block}
  .moj-pg-down{margin-top:6px;color:inherit;background:rgba(255,255,255,.12);border:none;border-radius:5px;padding:2px 8px;cursor:pointer;font:inherit}` : ''}
</style></head><body>
  <div id="wrap"><canvas id="c"></canvas>
    <div class="hud" id="hud"></div>
    ${earthMatter || game || versusBlock || brawlBlock || boardBlock || meetBlock || courtBlock || turnsBlock || pitchBlock || holoBlock || match3Block || inningsBlock ? '' : `<div class="hint">${hintText}</div>`}
    ${hasPicks ? '<div class="mol-popup" id="molPopup" hidden></div>' : ''}
    ${hasSigns ? '<div class="moj-signs" id="mojSigns"></div>' : ''}
  </div>
<script type="importmap">${importmap}</script>
<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

${particleStyle ? 'const __mojParticles = ' + safeJson(particleStyle) + ';\n' : ''}const GROUPS = ${safeJson(groups)};
const CAMS = ${safeJson(cams)};
const BG = ${safeJson(bg)};
const TEXTURES = ${hasTextures ? safeJson(fieldTextures || textures) : '{}'};${fieldTextures ? plankFieldScript : ''}${resampled ? resampleScript(resampled) : ''}${movedTex ? `\nconst __MOVED = ${safeJson(Object.fromEntries([...movedGroups].map((g) => [g, 1])))};` : ''}${cutKeys.length ? `\nconst __CUT = ${safeJson(Object.fromEntries(cutKeys.map((k) => [k, 1])))};` : ''}${softKeys.length ? `\nconst __SOFT = ${safeJson(Object.fromEntries(softKeys.map((k) => [k, 1])))};` : ''}
const WIREFRAME0 = ${wireframe ? 'true' : 'false'};   // start in construction-wireframe mode?
${manaPrelude}function decodeF32(s){ const bin=atob(s); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new Float32Array(u.buffer); }${hasCompact ? `\nfunction __q16(s, b){ const bin=atob(s); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); const q=new Int16Array(u.buffer), o=new Float32Array(q.length); for(let i=0;i<q.length;i++){ const k=i%3; o[i]=b[k]+(q[i]+32768)*b[3+k]; } return o; }\nfunction __c8(s){ const bin=atob(s); const o=new Float32Array(bin.length); for(let i=0;i<bin.length;i++){ const v=bin.charCodeAt(i)/255; o[i]=v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4); } return o; }` : ''}
function decodeU8(s){ const bin=atob(s); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u; }${pack ? "\nconst __SRGB_LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });" : ''}

const wrap = document.getElementById('wrap'), canvas = document.getElementById('c'), hud = document.getElementById('hud');
// logarithmicDepthBuffer: the world camera spans near 0.05 → far 8000 (close interiors
// up to whole cities), and proud "decal" faces (arched windows/iwans, signage, balconies)
// sit only a few cm in front of their wall. A linear depth buffer starves that gap of
// precision and the decals z-fight (shimmer). The log buffer restores precision across
// the range so the proud faces win cleanly from any orbit distance.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: ${pixel ? 'false' : 'true'}, logarithmicDepthBuffer: true${backdropUrl || hasTour ? ', alpha: true' : ''}${layered || (hasControllable && form && form.room && form.room.figures) ? ', stencil: true' : ''} });
${pixelLens ? pixelLensBlock(pixel.lens) : pixel ? `// THE PIXEL LOOK (cosmos reality.medium=pixel): drawn at a ${Math.round(Number(pixel.scale))}th of the page's size and blown up
// without smoothing, so each drawn pixel is a block on screen
renderer.setPixelRatio(1 / ${Math.round(Number(pixel.scale))}); canvas.style.imageRendering = 'pixelated';` : pixelBudget ? `// THE PIXEL BUDGET (a game page): the screen's density capped at 1.5, then held to the frame's time: a second of slow
// frames (over 24 ms) takes it down a quarter, to three quarters at the least; a few seconds of quick ones (under 13 ms)
// give it back, to the cap (the pixels a frame shades are what a laptop's screen costs it, not what the eye misses)
// (its verdict is taken at a frame's start: changing the density resizes the canvas, which empties it, so the change comes
// before the frame is drawn and never after)
const __dprCap = Math.min(window.devicePixelRatio || 1, ${Number.isFinite(density) && density >= 0.75 && density <= 2 ? density : 1.5});
const __mojBudget = window.__mojBudget = { dpr: __dprCap, ms: 0, n: 0, sum: 0, since: 0, last: 0 };
renderer.setPixelRatio(__dprCap);
function __budget(t) {
  const B = __mojBudget, d = B.last ? t - B.last : 0; B.last = t;
  if (!(d > 0 && d < 250)) return;
  B.n++; B.sum += d;
  if (t - B.since < 1000) return;
  B.ms = B.sum / B.n; B.n = 0; B.sum = 0;
  const down = B.ms > 24 && B.dpr > 0.75, up = B.ms < 13 && B.dpr < __dprCap && t - B.since > 3000;
  if (down || up) { B.dpr = Math.round((down ? Math.max(0.75, B.dpr - 0.25) : Math.min(__dprCap, B.dpr + 0.25)) * 100) / 100; renderer.setPixelRatio(B.dpr); }
  B.since = t;
}` : 'renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));'}

const scene = new THREE.Scene();
${useMask ? `const __industrialMask = ${maskExpr};\n` : ''}${worksite}${wakeBlock}${taijiBlock}${useMemory ? memoryScript(animalFigures) : ''}${wakeBlock || useMemory ? '\n' : ''}${backdropUrl ? `scene.background = null; renderer.setClearColor(0x000000, 0);   // backdrop: the page's image shows through` : `scene.background = new THREE.Color(BG);`}${airEarly}${seaEarly}${frameEarly}

// One mesh per render group. Hideable groups (walls/ceiling) get a transparent material so
// they can fade; static groups (furniture, floor, whole cities) stay opaque.
const meshes = {}, hideable = [], solids = [], xrayGroups = [];   // solids: every opaque fill mesh, for the wireframe toggle
${pack ? `// a packed group (packGroupArrays): its positions off a uint16 grid, its colours off sRGB bytes, to the same arrays
function __grpPos(g) { if (!g.q) return decodeF32(g.pos); const b = atob(g.q), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const q = new Uint16Array(u.buffer), p = new Float32Array(q.length); for (let i = 0; i < q.length; i += 3) { p[i] = g.o[0] + q[i] * g.s[0]; p[i + 1] = g.o[1] + q[i + 1] * g.s[1]; p[i + 2] = g.o[2] + q[i + 2] * g.s[2]; } return p; }
function __grpCol(g) { if (!g.c8) return decodeF32(g.col); const c8 = decodeU8(g.c8), lin = new Float32Array(c8.length); for (let i = 0; i < c8.length; i++) lin[i] = __SRGB_LIN[c8[i]]; return lin; }
` : ''}for (const grp of GROUPS) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(${pack ? '__grpPos(grp)' : 'decodeF32(grp.pos)'}, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(${pack ? '__grpCol(grp)' : 'decodeF32(grp.col)'}, 3));${liveShadows ? `
  if (grp.sun) geo.setAttribute('aSun', new THREE.BufferAttribute(decodeF32(grp.sun), 1));   // the baked sun's share (live light)` : ''}${litPack ? `
  if (grp.lt) geo.setAttribute('aLit', new THREE.BufferAttribute(decodeF32(grp.lt), 3));   // the baked light (the form render indoors)` : ''}
  geo.computeBoundingSphere();
  const translucent = typeof grp.alpha === 'number' && grp.alpha < 1;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: ${hasSingleSide ? 'grp.singleSide ? THREE.FrontSide : THREE.DoubleSide' : 'THREE.DoubleSide'}, transparent: grp.hideable || translucent, opacity: translucent ? grp.alpha : 1, depthWrite: !translucent });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = (grp.hideable || translucent) ? 1 : 0;
  m.userData.g = grp.name;   // group name → pick lookup (PICK_META); inert when no picks emitted${creasesCfg ? `
  if (grp.crease) m.userData.crease = grp.crease === 'land' ? 0.5 : 1;   // its class in the crease mask` : ''}
  scene.add(m); meshes[grp.name] = m;
  if (grp.hideable) hideable.push(grp);
  // X-ray group (outer walls): render an EdgesGeometry cage you can see through, with
  // the solid fill hidden by default. The 'x-ray' HUD button flips between the two.
  // Kept OUT of the solids set so the global wireframe toggle manages it via xrayGroups only.
  if (grp.wireframe) {
    const cage = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), new THREE.LineBasicMaterial({ color: 0x9fc0ea }));
    cage.renderOrder = 2; scene.add(cage);
    m.visible = false;
    xrayGroups.push({ name: grp.name, fill: m, cage, on: true });
  } else ${softKeys.length ? 'if (!__SOFT[grp.name]) ' : ''}{ solids.push(m); }
  // textured label-wrap sub-meshes: a MeshBasicMaterial({ map }) per texture key (the can/box label).
  for (const t of (grp.tex || [])) {
    const url = TEXTURES[t.key]; if (!url${fieldTextures ? ' && !t.plank' : ''}) continue;
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(decodeF32(t.pos), 3));
    tg.setAttribute('uv', new THREE.BufferAttribute(decodeF32(t.uv), 2));${liveShadows ? `
    if (t.sun) tg.setAttribute('aSun', new THREE.BufferAttribute(decodeF32(t.sun), 1));` : ''}${litPack ? `
    if (t.lt) tg.setAttribute('aLit', new THREE.BufferAttribute(decodeF32(t.lt), 3));` : ''}${pack ? `
    if (t.c8) { const c8 = decodeU8(t.c8), lin = new Float32Array(c8.length); for (let i = 0; i < c8.length; i++) lin[i] = __SRGB_LIN[c8[i]]; t.col = null; tg.setAttribute('color', new THREE.BufferAttribute(lin, 3)); const ib = decodeU8(t.idx); tg.setIndex(new THREE.BufferAttribute(t.wide ? new Uint32Array(ib.buffer) : new Uint16Array(ib.buffer), 1)); }` : ''}
    // MULTIPLY-lit textures (textureLit faces, e.g. asphalt roads/ground) carry the baked
    // per-vertex colour so the GPU does texel * bakedLight. lit ONLY controls that multiply;
    // biaxial RepeatWrapping is set for every textured face so a small tile repeats across a
    // large quad on both axes (label wraps keep V in [0,1], so wrapT is a no-op for them).
    if (t.lit${pack ? ' && t.col' : ''}) tg.setAttribute('color', new THREE.BufferAttribute(decodeF32(t.col), 3));
    tg.computeBoundingSphere();
    const tex = ${fieldTextures ? 't.plank ? null : ' : ''}new THREE.TextureLoader().load(url);
    ${fieldTextures ? 'if (tex) { ' : ''}tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;${fieldTextures ? ' }' : ''}
    const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: tex, vertexColors: !!t.lit, side: THREE.DoubleSide${cutOpt} }));
    ${fieldTextures ? 'if (t.plank) __livePlank(tm.material, t.plank);\n    ' : ''}tm.renderOrder = 0.6; // over the form, under additive glow${resampled ? `
    if (__RESAMPLE[t.key]) __resample(tm.material, __RESAMPLE[t.key]);   // (read again so it does not repeat: channels/resample.js)` : ''}
    ${swayBlock || grassBlock || toneBlock || previewTextured || formBlock || formLandBlock || skyBlock2 || cone || arenaClip || (Array.isArray(footless) && footless.length) || capture ? 'tm.userData.g = grp.name; ' : ''}${formBlock || leafBlock ? 'tm.userData.key = t.key; ' : ''}${creasesCfg ? "if (grp.crease) tm.userData.crease = grp.crease === 'land' ? 0.5 : 1; " : ''}${movedTex ? '(__MOVED[grp.name] ? m : scene).add(tm); ' : 'scene.add(tm); '}${cutKeys.length ? 'if (!__CUT[t.key]) ' : ''}solids.push(tm);${breakables ? " if (grp.name.indexOf('break:') === 0) (m.userData.tex || (m.userData.tex = [])).push(tm);   // a breakable's textured faces hide with it" : ''}${cutKeys.length ? ' // a cutout (leaves) is walked through, not into' : ''}
  }
}

${arenaClip ? `// THE FIGHT'S CLEARING (a party battle, on the map where it was met or solved onto it): every group that is not the land (its
// trees, rocks, grass, scree) discards what stands inside the fight's cleared boxes (its footprint, and the corridor from
// the camera to it), set by the fight and emptied after. Patched as the page settles, over whatever patch a material
// already carries (a one-time recompile, with nothing cut till a fight sets its boxes): a box k is A (its centre x, y and its axis) and
// B (its half length along the axis, half width across it, and its floor and ceiling)
const __clipU = { uClipN: { value: 0 }, uClipA: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uClipB: { value: [new THREE.Vector4(), new THREE.Vector4()] } };
const __CLIP_LAND = /(ground|trail|cliff|core|ridge|cloud|terrain|land|water|sky|road|floor|path)$/;
let __clipOn = false;
function __clipPatch() {
  if (__clipOn) return; __clipOn = true;
  // (each group's fill, and its textured faces beside it: a room's brick walls are those)
  const own = Object.keys(meshes).map((name) => [name, meshes[name]]);
  scene.traverse((o) => { if (o.isMesh && o.userData && typeof o.userData.g === 'string' && meshes[o.userData.g] !== o) own.push([o.userData.g, o]); });
  for (const [name, m] of own) {
    const mat = m && m.material;
    if (__CLIP_LAND.test(name) || !mat || mat.__clip) continue;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      Object.assign(sh.uniforms, __clipU);
      // (an instanced group, a repeat's rocks and scree, each copy where its own matrix stands it)
      sh.vertexShader = 'varying vec3 vClipW;\\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\\n#ifdef USE_INSTANCING\\n  vClipW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\\n#else\\n  vClipW = (modelMatrix * vec4(transformed, 1.0)).xyz;\\n#endif');
      sh.fragmentShader = 'varying vec3 vClipW;\\nuniform int uClipN;\\nuniform vec4 uClipA[2];\\nuniform vec4 uClipB[2];\\n' + sh.fragmentShader.replace('void main() {', 'void main() {\\n  for (int k = 0; k < 2; k++) { if (k >= uClipN) break; vec2 d = vClipW.xy - uClipA[k].xy; float a = dot(d, uClipA[k].zw), b = dot(d, vec2(-uClipA[k].w, uClipA[k].z)); if (abs(a) < uClipB[k].x && abs(b) < uClipB[k].y && vClipW.z > uClipB[k].z && vClipW.z < uClipB[k].w) discard; }');
    };
    mat.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|clip'; };
    mat.__clip = true; mat.needsUpdate = true;
  }
}
// (the boxes are kept, \`boxes\`: the flora reads them, form-flora.js, and leaves out every plant whose crown reaches one;
// \`hits(x, y, r)\` a footprint of radius r in one; \`onChange\` its readers, told as they change)
// (patched as the page settles, not at the first fight: the one-time recompile is the page's loading, never a stall
// under the fight's opening frames)
setTimeout(__clipPatch, 0);
window.__mojClip = {
  boxes: [], onChange: [],
  set(boxes) { __clipPatch(); const B = (boxes || []).slice(0, 2); B.forEach((b, k) => { __clipU.uClipA.value[k].set(b.c[0], b.c[1], b.u[0], b.u[1]); __clipU.uClipB.value[k].set(b.half[0], b.half[1], b.z[0], b.z[1]); }); __clipU.uClipN.value = B.length; this.boxes = B; this.onChange.forEach((f) => f()); },
  clear() { __clipU.uClipN.value = 0; this.boxes = []; this.onChange.forEach((f) => f()); },
  hits(x, y, r) { return this.boxes.some((b) => { const dx = x - b.c[0], dy = y - b.c[1], a = dx * b.u[0] + dy * b.u[1], c = -dx * b.u[1] + dy * b.u[0]; return Math.abs(a) < b.half[0] + r && Math.abs(c) < b.half[1] + r; }); },
};
` : ''}// ---- instanced repeats (renderer-ladder P4): one geometry upload, N transforms ----
// Each entry is one InstancedMesh: baked template colours per vertex, per-instance matrix
// (translate + yaw about +Z + uniform scale), optional per-instance tint multiplier.
// Pushed into solids: walk collision + pick occlusion + the wireframe toggle see instances
// exactly like expanded geometry (three raycasts InstancedMesh per instance).
const REPEATS = ${safeJson(packedRepeats)};
${hasNear ? `// NEAR repeats: an entry with \`near\` is cut into square tiles of its instances, each its own InstancedMesh on the
// shared geometry, shown only while the camera stands within \`near\` of the tile (checked before each render, so a
// capture, a frozen frame and the live loop agree): a street's kit and paint drawn where they are seen, none far off;
// a textured template's faces (a tree's bark) tiled the same, on their own material
const __nearTiles = [];
const __nearRepeat = (r, geo, material = null) => {
  const T = ${hasConeTiles ? `r.cone && r.cone !== 'kit' ? ${CITY_CONE.tile} : ` : ''}Math.max(16, r.near / 2), tiles = new Map();
  r.t.forEach((t, i) => { const k = Math.floor(t[0] / T) + ':' + Math.floor(t[1] / T); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(i); });
  const mat = material || new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3(), S = new THREE.Vector3();
  for (const [k, ids] of tiles) {
    const im = new THREE.InstancedMesh(geo, mat, ids.length);
    let cx = 0, cy = 0;${hasConeTiles ? '\n    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, h = 0;' : ''}
    ids.forEach((i, j) => {
      const t = r.t[i]; cx += t[0] / ids.length; cy += t[1] / ids.length;${hasConeTiles ? '\n      x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1]); z0 = Math.min(z0, t[2]); z1 = Math.max(z1, t[2]); h = Math.max(h, 2 * r.radius * Math.max(t[4], t[6] ?? t[4]));' : ''}
      Q.setFromAxisAngle(UP, t[3]); P.set(t[0], t[1], t[2]); ${hasAxisScale ? 'S.set(t[4], t[5] ?? t[4], t[6] ?? t[4]);' : 'S.set(t[4], t[4], t[4]);'} M.compose(P, Q, S);${slopeShear('i')} im.setMatrixAt(j, M);
      if (r.tint) im.setColorAt(j, new THREE.Color(r.tint[i][0], r.tint[i][1], r.tint[i][2]));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.userData.g = r.name; im.visible = false;
    scene.add(im); solids.push(im); if (!meshes[r.name]) meshes[r.name] = im;
    __nearTiles.push({ im, x: cx, y: cy, r: r.near + T * 0.75${hasConeTiles ? `, ${CITY_CONE_TILE}` : ''} });
  }
};
const __nearBR = scene.onBeforeRender;
scene.onBeforeRender = function (rd, sc, cam, rt) {
  __nearBR.call(this, rd, sc, cam, rt);
  const p = cam.position;
  ${hasConeTiles ? cityConeRule() : 'for (const n of __nearTiles) n.im.visible = (n.x - p.x) * (n.x - p.x) + (n.y - p.y) * (n.y - p.y) < n.r * n.r;'}
};
` : ''}${hasPool ? '// POOLS: a template the flow channel instances by its key (its vehicles moving), drawn here where it stands too\nconst __POOLS = {};\n' : ''}${hasHubs ? `const __HUBS = {};${hubDiscSource()}` : ''}for (const r of REPEATS) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(${hasCompact ? 'r.q ? __q16(r.q, r.qb) : ' : ''}decodeF32(r.pos), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(${hasCompact ? 'r.c8 ? __c8(r.c8) : ' : ''}decodeF32(r.col), 3));${hasRepLit ? `
  if (r.lt) geo.setAttribute('aLit', new THREE.BufferAttribute(decodeF32(r.lt), 3));   // (a template baked for the form render)
  if (r.sun) geo.setAttribute('aSun', new THREE.BufferAttribute(decodeF32(r.sun), 1));` : ''}
  geo.computeBoundingSphere();
  ${hasPool ? `if (r.pool) { __POOLS[r.pool] = geo;${hasHubs ? " if (r.hubs) __HUBS[r.pool.split('|')[0]] = r.hubs;" : ''} if (!r.t.length) continue; }\n  ` : ''}${hasNear ? 'if (r.near) { __nearRepeat(r, geo); continue; }\n  ' : ''}const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), r.t.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3(), S = new THREE.Vector3();
  r.t.forEach((t, i) => {
    Q.setFromAxisAngle(UP, t[3]);
    P.set(t[0], t[1], t[2]); ${hasAxisScale ? 'S.set(t[4], t[5] ?? t[4], t[6] ?? t[4]);' : 'S.set(t[4], t[4], t[4]);'}
    M.compose(P, Q, S);${slopeShear('i')}
    im.setMatrixAt(i, M);
    if (r.tint) im.setColorAt(i, new THREE.Color(r.tint[i][0], r.tint[i][1], r.tint[i][2]));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.userData.g = r.name;${creasesCfg ? " if (r.crease) im.userData.crease = r.crease === 'land' ? 0.5 : 1;" : ''}
  scene.add(im); solids.push(im); meshes[r.name] = im;
}
${hasRepeatTextures ? `// textured template faces (a grown plant's bark, a palm's trunk): per repeat and texture key, one InstancedMesh with
// the repeat's transforms and tints, drawing texel × the baked light (vertex colours) with the tile repeating
const REP_TEX = {};
for (const r of REPEATS) for (const t of (r.tex || [])) {
  const url = TEXTURES[t.key]; if (!url) continue;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(decodeF32(t.pos), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(decodeF32(t.uv), 2));
  if (t.lit) g.setAttribute('color', new THREE.BufferAttribute(decodeF32(t.col), 3));
  g.computeBoundingSphere();
  let tex = REP_TEX[t.key];
  if (!tex) { tex = REP_TEX[t.key] = new THREE.TextureLoader().load(url); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8; }
  ${hasNear ? 'if (r.near) { __nearRepeat(r, g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: !!t.lit, side: THREE.DoubleSide' + cutOpt + ' })); continue; }\n  ' : ''}const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: !!t.lit, side: THREE.DoubleSide${cutOpt} }), r.t.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3(), S = new THREE.Vector3();
  r.t.forEach((q, i) => {
    Q.setFromAxisAngle(UP, q[3]); P.set(q[0], q[1], q[2]); S.set(q[4], q[4], q[4]); M.compose(P, Q, S); im.setMatrixAt(i, M);
    if (r.tint) im.setColorAt(i, new THREE.Color(r.tint[i][0], r.tint[i][1], r.tint[i][2]));
  });
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.userData.g = r.name;${creasesCfg ? " if (r.crease) im.userData.crease = r.crease === 'land' ? 0.5 : 1;" : ''} scene.add(im); ${cutKeys.length ? 'if (!__CUT[t.key]) ' : ''}solids.push(im);
}
` : ''}
${Array.isArray(footless) && footless.length ? `// FOOTLESS (a walked map's, level/grid-scene.js): the groups a walker never stands on (a tree's crown, its leaves), so
// the ground probe passes through them to the land; their trunks are colliders
const __FOOTLESS = ${safeJson(footless.filter((g) => typeof g === 'string'))};
scene.traverse((m) => { const g = m.userData && m.userData.g; if ((m.isMesh || m.isInstancedMesh) && typeof g === 'string' && __FOOTLESS.some((p) => g === p || (p.endsWith(':') && g.indexOf(p) === 0))) m.raycast = function () {}; });
for (const [n, m] of Object.entries(meshes)) if (__FOOTLESS.some((p) => n === p || (p.endsWith(':') && n.indexOf(p) === 0))) { m.raycast = function () {}; m.traverse((k) => { k.raycast = function () {}; }); }
` : ''}const camera = new THREE.PerspectiveCamera(CAMS[0].vfov, wrap.clientWidth / wrap.clientHeight, 0.1, 8000);
camera.up.set(0, 0, 1); // world is z-up
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
${spin ? `// ?spin=1 — the showcase turntable: the orbit slowly self-rotates until the user grabs it.
controls.autoRotate = true; controls.autoRotateSpeed = 1.5;
controls.addEventListener('start', () => { controls.autoRotate = false; });
` : ''}

${screen ? `let __camAt = 0;
` : ''}function applyCam(i${walkerFollow ? ', pin = false' : ''}){
${walkerFollow ? '  if (pin) __releaseWalkerFollow();\n' : ''}  const c = CAMS[i];${screen ? ' __camAt = i;' : ''}
  camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
  controls.target.set(c.target[0], c.target[1], c.target[2]);
  camera.fov = ${screen ? 'screenFov(c.vfov)' : 'c.vfov'}; camera.updateProjectionMatrix();
${spin || reviewFrame ? `  // showcase FIT (?spin=1): the preset shots frame tight (and target high) for the studio
  // read — re-center on the SUBJECT's true bounds and back off far enough that the whole
  // machine sits in frame at this pane's aspect, keeping the preset's viewing direction.
  // The scene arrives as ONE merged mesh (floor grid included), so the subject is separated
  // at the VERTEX level: the studio floor hugs the lowest slice of the z-range — fit what
  // stands above it, then drop the box floor back down so the ground contact stays in frame.
  let zMin = Infinity, zMax = -Infinity;
  const geos = [];
  for (const s of solids) {
    const p = s.geometry && s.geometry.attributes && s.geometry.attributes.position;
    if (!p || !p.array) continue;
    geos.push(p.array);
    for (let k = 2; k < p.array.length; k += 3) { const z = p.array[k]; if (z < zMin) zMin = z; if (z > zMax) zMax = z; }
  }
  if (zMax > zMin) {
    const zCut = zMin + (zMax - zMin) * 0.04;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, seen = false;
    for (const a of geos) {
      for (let k = 0; k < a.length; k += 3) {
        if (a[k + 2] <= zCut) continue;
        seen = true;
        if (a[k] < x0) x0 = a[k]; if (a[k] > x1) x1 = a[k];
        if (a[k + 1] < y0) y0 = a[k + 1]; if (a[k + 1] > y1) y1 = a[k + 1];
      }
    }
    if (seen) {
      const ctr = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (zMin + zMax) / 2);
      const rad = Math.max(x1 - x0, y1 - y0, zMax - zMin) * ${reviewFrame === 'portrait' ? '0.16' : '0.5'};${reviewFrame === 'portrait' ? '\n      ctr.z = zMax - rad;' : ''}
      const dir = camera.position.clone().sub(controls.target).normalize();
      const vf = camera.fov * Math.PI / 180;
      const hf = 2 * Math.atan(Math.tan(vf / 2) * (camera.aspect || 1));
      const dist = Math.max(rad / Math.tan(vf / 2), rad / Math.tan(hf / 2)) * 1.12;
      controls.target.copy(ctr);
      camera.position.copy(ctr).add(dir.multiplyScalar(dist));
    }
  }
` : ''}  controls.update();
  [...hud.children].forEach((b, k) => b.classList.toggle('on', k === i));
}
CAMS.forEach((c, i) => { const b = document.createElement('button'); b.textContent = c.name; b.onclick = () => applyCam(i${walkerFollow ? ', true' : ''}); hud.appendChild(b); });

// Wireframe (construction) mode: hide the lit fills, show feature-edge lines built per group with
// EdgesGeometry — coplanar quad diagonals are dropped (a clean ring/profile cage, not triangle
// soup), and interpenetration / floating monomers that flat shading hides read straight off the
// edges. The edge meshes are built lazily on first toggle (no cost / no perf hit for worlds never
// switched to wire). Available in every World; it's the workbench object study that leans on it.
let wireframeOn = false, wiresBuilt = false; const wires = [];
const wireBtn = document.createElement('button'); wireBtn.textContent = 'wireframe';
function buildWires() {
  for (const s of solids) {
    const w = new THREE.LineSegments(new THREE.EdgesGeometry(s.geometry, 1), new THREE.LineBasicMaterial({ color: 0xa9c7ee }));
    w.renderOrder = 2; scene.add(w); wires.push(w);
  }
  wiresBuilt = true;
}
function setWireframe(on) {
  wireframeOn = on;
  if (on && !wiresBuilt) buildWires();
  for (const s of solids) s.visible = !on;
  for (const w of wires) w.visible = on;
  // x-ray fill stays hidden when EITHER global wireframe or x-ray is on; cage shows for either
  for (const g of xrayGroups) { g.fill.visible = !on && !g.on; g.cage.visible = on || g.on; }
  wireBtn.classList.toggle('on', on);
}
wireBtn.onclick = () => setWireframe(!wireframeOn);
hud.appendChild(wireBtn);

// X-ray outer walls: flip the envelope between a see-through edge cage and solid fill.
if (xrayGroups.length) {
  const xb = document.createElement('button'); xb.textContent = 'x-ray'; xb.classList.add('on');
  xb.onclick = () => {
    const on = !xrayGroups[0].on;
    for (const g of xrayGroups) { g.on = on; g.fill.visible = !on && !wireframeOn; g.cage.visible = on || wireframeOn; }
    xb.classList.toggle('on', on);
  };
  hud.appendChild(xb);
}

// Immersive room cutaway: per-wall toggles + auto-hide (hide a wall once the camera sits on
// its outward side, i.e. between camera and room). No hideable groups (city/figure) → no UI.
let autoCut = true; const manualHidden = new Set();
if (hideable.length) {
  const sep = document.createElement('span'); sep.textContent = 'walls:'; sep.style.cssText = 'align-self:center;opacity:.5;margin-left:6px'; hud.appendChild(sep);
  const ab = document.createElement('button'); ab.textContent = 'auto'; ab.classList.add('on');
  ab.onclick = () => { autoCut = !autoCut; ab.classList.toggle('on', autoCut); };
  hud.appendChild(ab);
  for (const grp of hideable) {
    const b = document.createElement('button');
    b.textContent = grp.name.replace('shell:', '').replace('Wall', '').replace('ceiling', 'roof');
    b.onclick = () => { manualHidden.has(grp.name) ? manualHidden.delete(grp.name) : manualHidden.add(grp.name); b.classList.toggle('off', manualHidden.has(grp.name)); };
    hud.appendChild(b);
  }
}
function updateCutaway() {
  for (const grp of hideable) {
    const m = meshes[grp.name], n = grp.normal;
    const dx = camera.position.x - grp.center[0], dy = camera.position.y - grp.center[1], dz = camera.position.z - grp.center[2];
    const camOutside = -(dx * n[0] + dy * n[1] + dz * n[2]) > 0; // camera on the wall's outward side
    // Focus outranks the cutaway: an isolated wall holds full opacity from any
    // angle, its siblings dim to the focus floor rather than auto-hiding to zero.
    const target = __focusGroup
      ? (grp.name === __focusGroup ? 1 : 0.08)
      : (autoCut ? (camOutside ? 0 : 1) : (manualHidden.has(grp.name) ? 0 : 1));
    m.material.opacity += (target - m.material.opacity) * 0.18;
    m.visible = !wireframeOn && m.material.opacity > 0.02;   // wireframe owns fill visibility
  }
}

${screen ? `// THE SCREEN (game/screen.js fitScreen): #wrap is the frame, longer along its long axis up to the reach, barred past
// it; a portrait frame grown taller keeps its horizontal fov, so its vertical one opens by frame / shown
const SCREEN = ${JSON.stringify({ aspect: screen.aspect, portrait: !!screen.portrait, reach: screen.reach, ...(Number.isFinite(screen.v0) ? { v0: screen.v0 } : {}) })};
let __fovK = 1;
function screenFit(){
  const W = window.innerWidth || 1, H = window.innerHeight || 1, a = W / H, A = SCREEN.aspect;
  const shown = Math.min(SCREEN.portrait ? A : A * SCREEN.reach, Math.max(SCREEN.portrait ? A / SCREEN.reach : A, a));
  wrap.style.width = (shown < a ? H * shown : W) + 'px'; wrap.style.height = (shown > a ? W / shown : H) + 'px';
  __fovK = SCREEN.portrait && shown < A ? A / shown : 1;
}
// (the frame's own vertical fov when the screen names one, the camera table's for an upright frame: in place of the level's)
const screenFov = (v) => 2 * Math.atan(Math.tan((SCREEN.v0 ?? v) * Math.PI / 360) * __fovK) * 180 / Math.PI;
` : ''}function resize(){
${screen ? `  screenFit();
` : ''}  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;${screen ? ' camera.fov = screenFov(CAMS[__camAt].vfov);' : ''} camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
applyCam(0);
if (WIREFRAME0) setWireframe(true);   // deep-link / baked still can open straight in wire

// ---- view-cube protocol (view-cube-contract.js): a parent pane's preset strip ----
// Same {moj} dialect as the game shell's pause sidecar below; inert for a world
// that is never embedded. The subject is separated from the studio floor exactly
// the way the ?spin=1 showcase fit does it: the floor hugs the lowest slice of
// the z-range, so fit what stands above the cut and keep the full z for centring.
function __viewBounds() {
  let zMin = Infinity, zMax = -Infinity;
  const geos = [];
  for (const s of solids) {
    const p = s.geometry && s.geometry.attributes && s.geometry.attributes.position;
    if (!p || !p.array) continue;
    geos.push(p.array);
    for (let k = 2; k < p.array.length; k += 3) { const z = p.array[k]; if (z < zMin) zMin = z; if (z > zMax) zMax = z; }
  }
  if (!(zMax > zMin)) return null;
  const zCut = zMin + (zMax - zMin) * 0.04;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, seen = false;
  for (const a of geos) {
    for (let k = 0; k < a.length; k += 3) {
      if (a[k + 2] <= zCut) continue;
      seen = true;
      if (a[k] < x0) x0 = a[k]; if (a[k] > x1) x1 = a[k];
      if (a[k + 1] < y0) y0 = a[k + 1]; if (a[k + 1] > y1) y1 = a[k + 1];
    }
  }
  if (!seen) return null;
  return {
    ctr: new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (zMin + zMax) / 2),
    rad: (Math.max(x1 - x0, y1 - y0, zMax - zMin) * 0.5) || 1,
  };
}
const VIEW_DIRS = ${safeJson(VIEW_DIRS)};
function applyView(name) {
  const d = VIEW_DIRS[name];
  if (!d) return;
  if (typeof walkMode !== 'undefined' && walkMode) return;   // walk owns the camera; presets are an orbit affordance
  const b = __viewBounds();
  if (!b) return;
  controls.autoRotate = false;   // a ?spin=1 showcase stops turning once a view is asked for
  const dir = new THREE.Vector3(d[0], d[1], d[2]).normalize();
  const vf = camera.fov * Math.PI / 180;
  const hf = 2 * Math.atan(Math.tan(vf / 2) * (camera.aspect || 1));
  const dist = Math.max(b.rad / Math.tan(vf / 2), b.rad / Math.tan(hf / 2)) * 1.15;
  controls.target.copy(b.ctr);
  camera.position.copy(b.ctr).add(dir.multiplyScalar(dist));
  controls.update();
  [...hud.children].slice(0, CAMS.length).forEach((btn) => btn.classList.remove('on'));   // no authored cam is active now
}
// Focus (the protocol's second verb): isolate one render group by dimming every
// other group mesh. Hideable walls are driven per-frame by updateCutaway, which
// reads __focusGroup itself; everything else is set once here and restored from
// the captured originals on clear. Textured label sub-meshes and glow sprites
// ride outside the group dict and stay lit — stated, not hidden.
let __focusGroup = null; const __focusOrig = new Map();
function applyFocus(name) {
  __focusGroup = name && meshes[name] ? name : null;
  for (const [gname, m] of Object.entries(meshes)) {
    if (!__focusOrig.has(gname)) __focusOrig.set(gname, { transparent: m.material.transparent, opacity: m.material.opacity, depthWrite: m.material.depthWrite });
    if (hideable.some((g) => g.name === gname)) continue;   // updateCutaway owns these every frame
    const o = __focusOrig.get(gname);
    if (!__focusGroup || gname === __focusGroup) {
      m.material.transparent = o.transparent; m.material.opacity = o.opacity; m.material.depthWrite = o.depthWrite;
    } else {
      m.material.transparent = true; m.material.opacity = 0.08; m.material.depthWrite = false;
    }
  }
}
window.addEventListener('message', (e) => {
  const d = e.data;
  if (!d) return;
  if (d.moj === '${MSG_VIEW}') applyView(d.view);
  else if (d.moj === '${MSG_FOCUS}') applyFocus(d.group ?? null);
});
try { window.parent.postMessage({ moj: '${MSG_VIEW_READY}', groups: Object.keys(meshes) }, '*'); } catch (err) { /* opaque or no parent */ }
${sunProbe}${formBlock}${hydraulics && (Array.isArray(hydraulics.mists) || Array.isArray(hydraulics.impacts)) ? hydraulicsScript(hydraulics,receivesCurrent('fountain')) : ''}${Array.isArray(flames) && flames.length ? flamesScript(flames, { hot: !!bloomOn }) : ''}${channelSetupSection('pre-runtime', setupBlocks)}
${channelRuntimeSection(chBlocks)}${manaHudBlock}${walkersBlock}${rigPreviewBlock}${strokeOverlayBlock}${carsBlock}${carPaintBlock}${flowBlock}${cabPoolBlock}${jobStopsBlock}${fixSitesBlock}${operateBlock}${mapBlock}${bagBlock}${treesBlock}${phoneBlock}${beaconsBlock}${xrBlock}${streamBlock}${terrainBlock}${crystalLightBlock}${doorsBlock}${swayBlock}${ambientBlock}${flickerBlock}${screensBlock}${motesBlock}${shaftsBlock}${faunaBlock}${faunaPetBlock}${mountRideBlock}${wetRoadBlock}${airBlock}${seaBlock}${marineBlock}${weatherBlock}${toneBlock}${fabricBlock}${leafBlock}${grassBlock}${mapDecor ? mapDecorScript(mapDecor) : ''}${fireBlock}${shallowsBlock}${seawayBlock}${jetBlock}${wetSandBlock}${softGroundBlock}${guide && Array.isArray(guide.steps) ? guideScript(guide, guideMana ? { host: true } : {}) : ''}${Array.isArray(finds) && finds.length && !capture ? findRevealScript(finds) : ''}${Array.isArray(plumes) && plumes.length && !capture ? plumeScript(plumes) : ''}${comms && comms.lines && !capture ? commsScript(comms) : ''}${calls && calls.calls && !capture ? callsScript(calls) : ''}${guideMana ? guideManaScript(manaHud.theme ?? null, manaShared ? { shared: manaShared } : {}) : ''}${events && events.grammar ? hudGrammarScript(events.grammar, events.hud) : ''}${hasTour ? tourScript(tour, { capture }) : ''}${sync === true ? syncScript() : ''}${snowPrintsBlock}${scienceBlock}${formLandBlock}${skyBlock2}${coneBlock}${kibbleOn ? hullKibbleScript(kibbleOn) : ''}
// Frozen-frame deep link: ?t=<ms> renders ONE static frame at that simulation time (every animated
// channel stepped to t) instead of running the rAF loop — a deterministic still/thumbnail that doesn't
// depend on how long the page has been open (and doesn't fight headless virtual-time budgets). Orbit
// still works: the camera re-renders on control change. No ?t → the normal live loop, unchanged.
${fxNorm ? 'let stepFx = () => {};\n' : ''}${spriteSfxList.length ? 'let stepSpriteSfx = () => {};\n' : ''}${marksList.length ? 'let stepMarks = () => {};\n' : ''}${shootBlock ? 'let stepShoot = () => {}, __shClock = (t) => t;\n' : ''}${shootSetBlock ? 'let stepShootSet = () => {}, __shSetShot = 0, __shSetT = null;\n' : ''}${versusBlock ? 'let stepFight = () => {};\n' : ''}${brawlBlock ? 'let stepBrawlPage = () => {};\n' : ''}${boardBlock ? 'let stepBoard = () => {};\n' : ''}${meetBlock ? 'let stepContest = () => {};\n' : ''}${courtBlock ? 'let stepCourt = () => {};\n' : ''}${turnsBlock ? 'let stepTurnSport = () => {};\n' : ''}${pitchBlock ? 'let stepPitch = () => {};\n' : ''}${holoBlock ? 'let stepHolo = () => {};\n' : ''}${match3Block ? 'let stepMatch3 = () => {};\n' : ''}${inningsBlock ? 'let stepInnings = () => {};\n' : ''}${broadcastsBlock ? 'let stepBroadcasts = () => {};\n' : ''}function __mojStep(t) { ${mojStepCalls(taijiBlock ? '{const w=window.__mojCtrl?.world;stepWorldTaiji(w?.time ?? t/1000,w);}' : '')}${weatherBlock ? ' stepWeather(t);' : ''}${walkersBlock ? ' stepWalkers(t);' : ''}${useMemory ? ' {const w=window.__mojCtrl?.world;window.__mojMemory.tick(w?.time ?? t/1000,w);}' : ''}${useWake ? ' {const w=window.__mojCtrl?.world;window.__mojWake.tick(w?.time ?? t/1000,w);}' : ''}${rigPreviewBlock ? ' stepRigPreview(t);' : ''}${carsBlock ? ' stepCars(t);' : ''}${mapDecor ? ' stepMapDecor(t);' : ''}${worksite ? ' __site.sample(t);' : ''}${flowBlock ? ' stepFlow(t);' : ''}${beaconsBlock ? ' stepBeacons(t);' : ''}${crystalLightBlock ? ' stepCrystalLight(t);' : ''}${doorsBlock ? ' stepDoors(t);' : ''}${shallowsBlock ? ' stepShallows(t);' : ''}${seawayBlock ? ' stepSeaway(t);' : ''}${jetBlock ? ' stepJets(t);' : ''}${wetSandBlock ? ' stepWetSand(t);' : ''}${softGroundBlock ? ' stepSoftGround(t);' : ''}${snowPrintsBlock ? ' stepSnowPrints(t);' : ''}${fireBlock ? ' stepFire(t);' : ''}${scienceBlock ? ' stepScience(t);' : ''}${fxNorm ? ' stepFx(t);' : ''}${spriteSfxList.length ? ' stepSpriteSfx(t);' : ''}${marksList.length ? ' stepMarks(t);' : ''}${shootBlock ? ' stepShoot(t);' : ''}${shootSetBlock ? ' stepShootSet(t);' : ''}${versusBlock ? ' stepFight(t);' : ''}${brawlBlock ? ' stepBrawlPage(t);' : ''}${boardBlock ? ' stepBoard(t);' : ''}${meetBlock ? ' stepContest(t);' : ''}${courtBlock ? ' stepCourt(t);' : ''}${turnsBlock ? ' stepTurnSport(t);' : ''}${pitchBlock ? ' stepPitch(t);' : ''}${holoBlock ? ' stepHolo(t);' : ''}${match3Block ? ' stepMatch3(t);' : ''}${inningsBlock ? ' stepInnings(t);' : ''}${broadcastsBlock ? ' stepBroadcasts(t);' : ''} }
${channelSetupSection('post-step', setupBlocks)}${earthMatter ? earthScript(earthMatter) : ''}${fog ? `
// ---- effects layer: volumetric fog composited over the rasterized world ----
const __fogU = { uCamPos:{value:new THREE.Vector3()}, uCamBasis:{value:new THREE.Matrix3()}, uRes:{value:new THREE.Vector2()}, uTime:{value:0}, uFov:{value:1}, ${fogExtras} };
const __fogMat = new THREE.ShaderMaterial({ uniforms: __fogU, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: ${safeJson(fog.frag)}, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
const __fogQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __fogMat);
__fogQuad.frustumCulled = false; __fogQuad.renderOrder = 100000;
const __ff = new THREE.Vector3(), __fr = new THREE.Vector3(), __fu = new THREE.Vector3(), __fsz = new THREE.Vector2();
__fogQuad.onBeforeRender = (rnd, scn, cam) => {
  cam.getWorldDirection(__ff); __fr.crossVectors(__ff, cam.up).normalize(); __fu.crossVectors(__fr, __ff).normalize();
  __fogU.uCamBasis.value.set(__fr.x, __fu.x, __ff.x, __fr.y, __fu.y, __ff.y, __fr.z, __fu.z, __ff.z);   // cols = right, up, forward
  __fogU.uCamPos.value.copy(cam.position);
  __fogU.uFov.value = cam.fov * Math.PI / 180;
  rnd.getSize(__fsz); const __dpr = rnd.getPixelRatio(); __fogU.uRes.value.set(__fsz.x * __dpr, __fsz.y * __dpr);
  // capture/traversal runs pin the clock (window.__mojClock, ms) so baked fog is reproducible;
  // live viewing keeps wall-clock drift.
  __fogU.uTime.value = (window.__mojClock != null ? window.__mojClock : (typeof performance !== 'undefined' ? performance.now() : 0)) / 1000;${fog.depthClip ? `
  __fogU.uNear.value = cam.near; __fogU.uFar.value = cam.far;` : ''}
};
scene.add(__fogQuad);
${fog.depthClip ? `// depth prepass (fog depthClip): render the scene's depth to a texture before each frame so the
// fog march clamps at foreground meshes (rigged suits, walkers) the box-field SDF doesn't carry.
const __fogDT = new THREE.DepthTexture();
const __fogRT = new THREE.WebGLRenderTarget(1, 1, { depthTexture: __fogDT });
__fogU.uDepth = { value: __fogDT }; __fogU.uNear = { value: 0.1 }; __fogU.uFar = { value: 4000 };
const __fogPrepass = () => {
  const __ps = renderer.getSize(new THREE.Vector2()), __pd = renderer.getPixelRatio();
  const __pw = Math.max(1, Math.round(__ps.x * __pd)), __ph = Math.max(1, Math.round(__ps.y * __pd));
  if (__fogRT.width !== __pw || __fogRT.height !== __ph) __fogRT.setSize(__pw, __ph);
  __fogQuad.visible = false;
  renderer.setRenderTarget(__fogRT); renderer.render(scene, camera); renderer.setRenderTarget(null);
  __fogQuad.visible = true;
};
` : ''}` : ''}${effectsBlock}${channelSetupSection('post-overlays', setupBlocks)}
const _freezeRaw = new URLSearchParams(location.search).get('t');
const _freeze = _freezeRaw !== null && Number.isFinite(+_freezeRaw) ? +_freezeRaw : null;
const _capture = ${capture ? 'true' : 'false'};${channelSetupSection('post-capture', setupBlocks)}
// ---- pause sidecar (game-shell menu): freeze the sim + clocked channels, reply with a
// controls legend derived from the LIVE input mode so the shell's pause menu teaches exactly
// the keys this world answers to. Presentation-only, unversioned (like the audio sidecar);
// a world outside a shell never receives it. Live rAF mode only — capture drivers own time.
let __mojPaused = false, __pausedAt = null, __pauseOffset = 0;
// practice-mode AI switch (game-ai sidecar): the pause reply advertises the switch + its live
// state ONLY when the world is a practice bout with ai seats — the shell renders the options
// row from this, so a scored match never grows the control.
function __aiSwitchInfo() {
  const W = (typeof __world !== 'undefined') ? __world : null;
  if (!W || !W.match || !W.match.practice) return null;
  const hasAi = W.entities.some((e) => (e.ambientRule && e.ambientRule.type === 'ai') || (e.rule && e.rule.type === 'ai'));
  return hasAi ? { on: W.aiEnabled !== false } : null;
}
function __controlRows() {
  const rows = [];
  const W = (typeof __world !== 'undefined') ? __world : null;
  const pil = W && W.pilotId && W.byId ? W.byId[W.pilotId] : null;
  if (pil && typeof __ctlLegend === 'function') {
    // the controllable channel reads its legend off the live bindings (controls/schemes.js)
    rows.push(...__ctlLegend(pil));
  } else if (typeof walkMode !== 'undefined') {
    rows.push(['W A S D / arrows', 'move']);
    rows.push(['mouse drag', 'look']);
    rows.push(['Space / Shift', 'fly up / down']);
  } else {
    rows.push(['mouse drag', 'orbit']);
    rows.push(['scroll', 'zoom']);
  }
  return rows;
}
// THE MENU ASKED FOR from inside a level a shell plays (level-contract.js MSG_MENU): Esc pressed here, or the captured
// mouse let go by it (the browser takes that press and says only that the capture ended). Not while paused, nor while
// one of the level's own menus is up (its Esc closes that)
if (window.parent !== window) {
  let __mojHadLock = false;
  const __askMenu = () => { const up = document.querySelector('.moj-menu-hud'); if (__mojPaused || (up && up.firstChild)) return; try { window.parent.postMessage({ moj: '${GAME_MSG_MENU}' }, '*'); } catch (err) { /* opaque parent */ } };
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.repeat) __askMenu(); });
  document.addEventListener('pointerlockchange', () => { const on = !!document.pointerLockElement; if (!on && __mojHadLock) __askMenu(); __mojHadLock = on; });
}
window.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || d.moj !== '${GAME_MSG_PAUSE}') return;
  __mojPaused = !!d.on;
  if (__mojPaused) {
    // release the captured mouse (its raw moves would pile into the look accumulators under
    // the shell's overlay) and answer with the legend for the shell's Controls panel.
    if (document.pointerLockElement) document.exitPointerLock();
    if (typeof __fireDown !== 'undefined') __fireDown = false;
    if (typeof window.__mojWcHide === 'function') window.__mojWcHide();   // drop the RB weapon selector under the overlay
    try { window.parent.postMessage({ moj: '${GAME_MSG_CONTROLS}', rows: __controlRows(), ai: __aiSwitchInfo() }, '*'); } catch (err) { /* opaque parent */ }
  } else if (typeof __lookDX !== 'undefined') { __lookDX = 0; __lookDY = 0; }   // drop paused-drift
});
if (_capture) {
  // Headless frame-capture mode (forge_motion world subjects): no rAF loop. Two drivers share
  // the one WebGL context (lib/motion/world-frames.js):
  //   frame(spec) — CAMERA-driven: set pos/target/fov + sim-time, render. A camera flying over
  //                 a world whose animation is a function of time.
  //   step(spec)  — INPUT-driven (renderer-ladder P3, traversals): advance the LIVE channels
  //                 one fixed tick with a normalized input snapshot, then render. A camera
  //                 ENTITY (follow/FPV) owns the view via stepControllable; else the camera
  //                 stays where frame()/the initial framing put it. window.__mojClock pins
  //                 every clocked visual (fog) to the traversal clock so replays are exact.
  //   probe()     — the assertion surface: entity transforms + HUD/bus vars + physics bodies.
  controls.update(); updateCutaway(); __mojStep(0); ${prePass}renderer.render(scene, camera);
  let __capT = 0;   // traversal clock, ms
  ${capture ? "const __hoverRay = new THREE.Raycaster(), __hoverDown = new THREE.Vector3(0, 0, -1);   // the hover bot's cast, down onto the world\n  " : ''}window.${CAPTURE_GLOBAL} = {
    ${CAPTURE_READY}: true,
    ${CAPTURE_FRAME}(spec) {
      spec = spec || {};
      if (Array.isArray(spec.pos)) camera.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      if (Array.isArray(spec.target)) controls.target.set(spec.target[0], spec.target[1], spec.target[2]);
      if (Number.isFinite(spec.vfov)) { camera.fov = spec.vfov; camera.updateProjectionMatrix(); }
      controls.update();
      ${shootPlan && capture ? "if (Number.isFinite(spec.roll) && spec.roll) camera.rotateZ(-spec.roll * Math.PI / 180);   // a shoot plan's roll\n      " : ''}${shootSetBlock && capture ? "if (Number.isInteger(spec.shot)) __shSetShot = spec.shot;   // the shot this frame plays: its set pieces show\n      " : ''}${scienceBlock && capture ? "if (Number.isInteger(spec.shot)) __sciShot = spec.shot;   // the shot this frame plays: a science film tags its slow motion\n      " : ''}${(capture && (hasOverlay || formClocked)) ? 'window.__mojClock = Number.isFinite(spec.t) ? spec.t : 0;   // U3: pin the overlay clock so raymarch effects (fog/glow/wisps) bake deterministically under camera frames\n      ' : ''}__mojStep(Number.isFinite(spec.t) ? spec.t : 0);
      updateCutaway();
      ${prePass}renderer.render(scene, camera);
    },
    ${CAPTURE_STEP}(spec) {
      spec = spec || {};
      const dt = Number.isFinite(spec.dt) && spec.dt > 0 ? spec.dt : 1 / 24;
      __capT += dt * 1000;
      window.__mojClock = __capT;
      if (__ctrlActive) stepControllable(dt, spec.input || {});   // entities + camera entity
      // camera override for worlds with no camera entity (chase shots authored per-tick)
      if (!__ctrlOwnsCamera) {
        if (Array.isArray(spec.pos)) camera.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        if (Array.isArray(spec.target)) controls.target.set(spec.target[0], spec.target[1], spec.target[2]);
        controls.update();
      }
      __mojStep(__capT);   // clocked channels + physics + events ride the same tick clock
      updateCutaway();
      // (a walk being compiled draws nothing: its ticks are the rules', not pictures; the scene's transforms kept as a
      // draw would keep them, for what casts rays at them)
      if (spec.draw === false) scene.updateMatrixWorld();
      else { ${prePass}renderer.render(scene, camera); }
    },
    ${CAPTURE_PROBE}() {
      const out = { t: __capT, entities: null, hud: null, bodies: null };
      if (window.__mojCtrl) {
        out.entities = {};
        for (const e of window.__mojCtrl.world.entities) {
          out.entities[e.id] = {
            pos: e.transform.pos.slice(), heading: e.transform.heading, pitch: e.transform.pitch || 0,
            vel: (e.vel || []).slice(), moving: !!e.moving, locomotion: e.locomotion || null, gaitPhase: e.gaitPhase || 0,
            hp: e.body && Number.isFinite(e.body.hp) ? e.body.hp : null, hpMax: e.hpMax || null, hits: e.hits || 0,
            downed: !!e.downed, invincible: !!e.invincible,
          };
        }
        // match layer (mobile-suit-arena.plan.md): surfacing the bout state makes a traversal a
        // MATCH audit — kills credited, respawns, the winner — beside the game envelope below.
        const mm = window.__mojCtrl.world.match;
        if (mm) out.match = { kills: JSON.parse(JSON.stringify(mm.kills)), over: !!mm.over, winner: mm.winner || null, feed: mm.feed.length };
        // spectate (ai-battle-spectator.plan.md): pilotId null + the whole cast on ai — surfaced so a
        // traversal can audit "nobody flies; the camera is the only thing WASD drives".
        out.pilotId = window.__mojCtrl.world.pilotId || null;
        out.spectate = !!window.__mojCtrl.world.spectate;
      }
      if (typeof __busState !== 'undefined' && __busState && __busState.vars) out.hud = JSON.parse(JSON.stringify(__busState.vars));
      if (window.__mojSim) out.bodies = window.__mojSim.state.bodies.map((b) => ({ id: b.id, position: b.position.slice(), velocity: (b.velocity || []).slice() }));
      // game channel outcome (game-metacontext.plan.md, G4): a level's __mojGame bridge lands its
      // ONE outcome envelope here; surfacing it in the probe makes a traversal a COMPLETABILITY
      // audit, the walkability audit's generalization. ended flips when the level calls end()
      // (goal bus mapping, or the level's own logic); result is 'success' on a beaten level.
      if (window.__mojGame) {
        const env = window.__mojGame.envelope;
        out.game = {
          levelRef: (window.__mojGame.contract && window.__mojGame.contract.levelRef) || null,
          ended: !!env,
          result: env ? env.result : null,
          events: env ? env.events.length : 0,
          // the score-screen payload, summarized: the pilot + row count is enough for an audit
          // to pin "stats rode the envelope" without dumping the table into every probe.
          stats: env && env.stats ? { pilot: env.stats.pilot, rows: (env.stats.rows || []).length } : null,
        };
      }
      return out;
    },
    ${capture ? `// view()    — the camera as rendered (a follow camera's wall pull-in included): where the eye is, where it looks.
    // Emitted on a capture page only (the first-frame check reads it), so a live page carries not one byte of it.
    ${CAPTURE_VIEW}() {
      const d = camera.getWorldDirection(new THREE.Vector3());
      // bg: the level's own background (its sky colour, a space level's black), the look a first frame is judged against
      const bg = scene.background && scene.background.isColor ? '#' + scene.background.getHexString() : null;
      return { eye: camera.position.toArray(), dir: d.toArray(), fov: camera.fov, aspect: camera.aspect, bg };
    },
    // ground(x, y, from?) — the HOVER BOT's (scene/hover-bot.js): the highest surface the world draws under (x, y), cast
    // down from \`from\` (else the sky: under a tree's crown, from a person's headroom) past whatever cannot be stood on (a
    // footless group's, a hidden one's): { z, group, nz } or null (a hole)
    ${CAPTURE_GROUND}(x, y, from) {
      const top = Number.isFinite(from) ? from : 5000;
      __hoverRay.set(new THREE.Vector3(x, y, top), __hoverDown); __hoverRay.far = top + 5000; __hoverRay.camera = camera;   // (a sprite's cast reads the camera)
      scene.updateMatrixWorld();
      // (the world's solids, what a walk collides with, where the page keeps them)
      for (const h of __hoverRay.intersectObjects(${/* (on a form page its land too, the only ground it sends: 'form:land') */ ''}${form && form.land ? `(typeof solids !== 'undefined' ? solids : []).concat((window.__formMeshes || []).filter((m) => !m.geometry.isInstancedBufferGeometry))` : `typeof solids !== 'undefined' && solids.length ? solids : scene.children`}, true)) {
        let seen = true;
        for (let o = h.object; o; o = o.parent) if (o.visible === false) { seen = false; break; }
        const g = ${form && form.land ? `window.__formMeshes && window.__formMeshes.indexOf(h.object) >= 0 ? 'form:land' : ` : ''}h.object.userData && h.object.userData.g;
        if (!seen || typeof g !== 'string') continue;
        const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null;
        return { z: h.point.z, group: g, nz: n ? n.z : null };
      }
      // (cast from a height and nothing under it: a rise past it, cast again from the sky)
      return Number.isFinite(from) ? this.${CAPTURE_GROUND}(x, y) : null;
    },
    // hover(spec) — the bot's eye its height over the surface at its point (or at its pos outright), looking at its look or
    // along its heading (radians, 0 along +x) and pitch, rendered: { eye, ground, triangles, calls }; render: false casts only
    ${CAPTURE_HOVER}(spec) {
      spec = spec || {};
      const at = spec.at || (spec.pos ? spec.pos.slice(0, 2) : [camera.position.x, camera.position.y]), g = this.${CAPTURE_GROUND}(at[0], at[1], spec.from);
      const eye = Array.isArray(spec.pos) ? spec.pos.slice() : [at[0], at[1], (g ? g.z : 0) + (Number.isFinite(spec.height) ? spec.height : 1.7)];
      if (spec.render === false) return { eye, ground: g };
      const h = Number.isFinite(spec.heading) ? spec.heading : 0, p = Number.isFinite(spec.pitch) ? spec.pitch : 0;
      const target = Array.isArray(spec.look) ? spec.look : [eye[0] + Math.cos(h) * Math.cos(p) * 20, eye[1] + Math.sin(h) * Math.cos(p) * 20, eye[2] + Math.sin(p) * 20];
      this.${CAPTURE_FRAME}({ pos: eye, target, vfov: spec.vfov, t: spec.t });
      const info = renderer.info.render;
      return { eye, ground: g, triangles: info.triangles, calls: info.calls };
    },
    ` : ''}// WAYPOINT COMPILER (renderer-convergence step 3): compile "walk to [x,y]" into the tick
    // script Phase-3 traversals replay. Greedy closed-loop steering against the LIVE rule —
    // each tick reads the entity's real heading/position, aims, steps, records the input. The
    // returned ticks ARE the recipe (replaying them from a fresh load reproduces this run
    // byte-for-byte), so every Phase-3 guarantee holds by construction. NOTE: compiling STEPS
    // the live world — replay/record on a fresh page load. No pathfinding in v1: pure seek +
    // the rule's own wall slide; a blocked target returns { stuck: true } instead of looping.
    // Deterministic: sign auto-calibration (rules disagree on turn sign) keys off the first
    // turning tick's measured response, never a random probe.
    ${CAPTURE_COMPILE_WALK_TO}(spec) {
      spec = spec || {};
      if (!window.__mojCtrl) return { ticks: [], arrived: false, stuck: true, reason: 'no controllable world' };
      const world = window.__mojCtrl.world;
      const ent = spec.id ? world.entities.find((x) => x.id === spec.id)
        : world.entities.find((x) => x.rule && (x.rule.type === 'walk' || x.rule.type === 'platform'));
      const tgt = spec.target;
      if (!ent || !Array.isArray(tgt) || tgt.length < 2) return { ticks: [], arrived: false, stuck: true, reason: 'no entity/target' };
      const dt = Number.isFinite(spec.dt) && spec.dt > 0 ? spec.dt : 1 / 24;
      const maxTicks = Number.isFinite(spec.maxTicks) ? spec.maxTicks : 600;
      const arrive = Number.isFinite(spec.arrive) ? spec.arrive : 0.6;
      const wrapA = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
      const ticks = [];
      let sign = 1, signLocked = false;
      let lastPos = ent.transform.pos.slice(), sinceMoved = 0;
      for (let k = 0; k < maxTicks; k++) {
        const p = ent.transform.pos;
        const dx = tgt[0] - p[0], dy = tgt[1] - p[1];
        // arrival = within radius ON STABLE FOOTING: a platform/walk entity that reaches the
        // XY while falling (walked off the world / unclimbable target) has NOT arrived — the
        // rules have no lateral wall collision, so footing is what "reachable" means here.
        if (Math.hypot(dx, dy) < arrive && ent.grounded !== false) return { ticks, arrived: true, at: p.slice(), ticksUsed: k };
        const diff = wrapA(Math.atan2(dy, dx) - ent.transform.heading);
        // a body that moves in the world's frame or the camera's (rules-platform.js move 'world' | 'camera': the stick
        // is a direction in that frame, its turn the sideways part, the body turning to where it goes): the target's
        // direction as that frame's forward and side, read each tick; a body steered by its own heading turns to it
        const R = ent.rule || {}, framed = (R.move === 'camera' || R.move === 'world') && !R.lane;
        const my = framed ? (R.move === 'camera' ? (world.cameraYaw != null ? world.cameraYaw : ent.transform.heading) : (R.moveYaw != null ? R.moveYaw : Math.PI / 2)) : 0;
        const dn = Math.hypot(dx, dy) || 1;
        const turn = framed ? (dx * Math.sin(my) - dy * Math.cos(my)) / dn : Math.max(-1, Math.min(1, diff * 2 * sign));
        const forward = framed ? (dx * Math.cos(my) + dy * Math.sin(my)) / dn : Math.abs(diff) > 1.2 ? 0.15 : 1;      // face the target before committing speed
        const h0 = ent.transform.heading;
        const input = { forward, turn };
        this.${CAPTURE_STEP}({ dt, input, draw: false });
        ticks.push(input);
        if (!framed && !signLocked && Math.abs(turn) > 0.05) {
          const dh = wrapA(ent.transform.heading - h0);
          if (Math.abs(dh) > 1e-7) { if (dh * (diff * sign) < 0) sign = -sign; signLocked = true; }
        }
        // stuck: a second of committed forward with no ground progress → report, don't loop
        sinceMoved += 1;
        if (Math.hypot(p[0] - lastPos[0], p[1] - lastPos[1]) > 0.05) { lastPos = p.slice(); sinceMoved = 0; }
        else if (sinceMoved >= Math.round(1 / dt) && (framed || forward === 1)) {
          return { ticks, arrived: false, stuck: true, at: p.slice(), atTick: k };
        }
      }
      return { ticks, arrived: false, stuck: true, at: ent.transform.pos.slice(), atTick: maxTicks };
    },
  };
} else if (_freeze !== null) {
  controls.update();
  __mojStep(${shootBlock ? '__shClock(_freeze)' : '_freeze'});
  updateCutaway(); ${prePass}renderer.render(scene, camera);
  ${prePass ? `controls.addEventListener('change', () => { ${prePass}renderer.render(scene, camera); });` : "controls.addEventListener('change', () => renderer.render(scene, camera));"}
} else ${compileAhead ? '__mojLoop' : 'renderer.setAnimationLoop'}((t) => {
  // paused (shell menu): hold the last frame; the clocked channels resume where they froze
  // (__pauseOffset rebases __mojStep's clock so movers/effects don't jump the gap).
  if (__mojPaused) { if (__pausedAt === null) __pausedAt = t; ${prePass}renderer.render(scene, camera); return; }
  if (__pausedAt !== null) { __pauseOffset += t - __pausedAt; __pausedAt = null; walkPrevT = t; }
  const dt = walkPrevT ? Math.min((t - walkPrevT) / 1000, 0.05) : 0; walkPrevT = t;${pixelBudget ? `
  __budget(t);   // (before the frame is drawn: a density changed after it empties the frame just drawn, and the page shows that)` : ''}${hasControllable ? `
  const __cA = performance.now();   // (what a frame costs, by side: channels/controllable/index.js __mojCost)` : ''}
  ${xrBlock ? 'if (__xrOn) __xrStep(dt);\n  else ' : ''}if (walkOn) stepWalk(dt);
  else {
    if (__ctrlActive) stepControllable(${timedDelivery ? 'window.__mojWaitInit ? 0 : dt' : 'dt'});                 // step entities (clock/walk/glide/follow)
    if (!__ctrlOwnsCamera) controls.update();               // OrbitControls unless a camera entity owns the view
  }
  __mojStep(${shootBlock ? '__shClock(t - __pauseOffset)' : 't - __pauseOffset'});${hasControllable ? `
  const __cB = performance.now();` : ''}
  updateCutaway(); ${splitScreen ? `__splitViews(() => { ${prePass}renderer.render(scene, camera); });   // (a view a seat: channels/controllable/index.js)` : `${prePass}renderer.render(scene, camera);`}${hasControllable ? `
  window.__mojCost.tick(__cB - __cA, performance.now() - __cB);` : ''}
});${compileAhead ? `
// COMPILED AHEAD: a game's world is whole by here, so its shaders are built before its first frame and off the page's
// thread, where that frame built every one on the thread at once and a slow driver held the page past the browser's
// patience (its "page unresponsive"). Every program is asked for at once (three's compile) and polled until done with
// the browser's parallel compile. Without it the loop starts as it always did: the first link asked about waits on every
// program queued before it, the page's thread held as long as the first frame would hold it, and longer (a software
// GL's). A compile not done in 20 s starts the loop and draws the rest as it comes
// The world steps from its first frame all the same, only its drawing held until then (what waits on it, a script or a
// test, finds it stepping); the shell's veil waits for a drawn frame (window.__mojCompiling: channels/game.js warmWatch)
function __mojLoop(fn) {
  const par = renderer.extensions.has('KHR_parallel_shader_compile') ? renderer.extensions.get('KHR_parallel_shader_compile') : null;
  if (!par) { renderer.setAnimationLoop(fn); return; }
  const draw = renderer.render; let left, on = false; window.__mojCompiling = true;
  // (held, a render asked for is none; a channel that wraps the render meanwhile wraps the hold, which draws once done)
  const hold = function () { if (on) return draw.apply(this, arguments); };
  renderer.render = hold;
  const go = () => { if (!on) { on = true; if (renderer.render === hold) renderer.render = draw; window.__mojCompiling = false; } };
  renderer.setAnimationLoop(fn);
  try { left = [...renderer.compile(scene, camera)]; } catch (e) { go(); return; }
  const gl = renderer.getContext(), t0 = performance.now();
  const prog = (m) => { const p = renderer.properties.get(m).currentProgram; return p && p.program; };
  (function poll() {
    left = left.filter((m) => { const p = prog(m); return !!p && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR); });
    if (!left.length || performance.now() - t0 > 20000) go(); else setTimeout(poll, 10);
  })();
}` : ''}
</script>
</body></html>
`;
}

// Pack one frame's faces into a COMPACT payload: 4 quantised corners per face
// (Uint16 over a shared bound) + ONE linear colour per face (Uint8). This exploits
// the figure's flat shading + fixed topology — the naive triangle-soup encoding
// (6 Float32 verts/face, colour duplicated per vertex) is ~5× larger and, at the
// figure's real density (~17k faces), blows a 24-frame loop past 75MB (proven in
// figure-world.spike.test.js). The browser re-expands corners → two tris and
// fans the per-face colour onto all 6 verts.
function packFigureFrames(frames) {
  const all = frames.map((fr) => expandSurfaceCards(fr.faces || []).filter((f) => f && f.corners && f.corners.length >= 4));
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const ff of all) for (const f of ff) for (const c of f.corners) for (let k = 0; k < 3; k++) {
    if (c[k] < mn[k]) mn[k] = c[k]; if (c[k] > mx[k]) mx[k] = c[k];
  }
  if (!Number.isFinite(mn[0])) { mn[0] = mn[1] = mn[2] = 0; mx[0] = mx[1] = mx[2] = 1; }
  const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
  const scale = 65000 / ext;                 // Uint16 fixed-point over the shared bound
  // Correspondence probe (renderer-ladder P2 rung 1): the browser may LERP corner positions
  // between adjacent frames, but that is only valid when face index i is the same chip in every
  // frame. FK-posed builders keep that ordering (median inter-frame displacement ≈ 0.01 of figure
  // height — measured on mega-boy); the protoform render pipeline re-orders chips per frame
  // (median ≈ 0.2 — a mid-lerp pose shreds). The worst adjacent-pair MEDIAN displacement of
  // corner 0, relative to figure height, is the gate; the consumer snaps frames when it's high.
  let lerpMedian = 0;
  if (all.length > 1) {
    const figH = (mx[2] - mn[2]) || ext;
    for (let i = 0; i < all.length; i++) {
      const a = all[i], b = all[(i + 1) % all.length];   // wrap: the clip cycles
      const n = Math.min(a.length, b.length);
      if (!n) continue;
      const d = new Float64Array(n);
      for (let f = 0; f < n; f++) {
        const p = a[f].corners[0], q = b[f].corners[0];
        d[f] = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / figH;
      }
      d.sort();
      if (d[n >> 1] > lerpMedian) lerpMedian = d[n >> 1];
    }
  }
  const pos = [], col = [];
  for (const ff of all) {
    const p = new Uint16Array(ff.length * 4 * 3);
    const c = new Uint8Array(ff.length * 3);
    let pi = 0, ci = 0;
    for (const f of ff) {
      for (const corner of f.corners) for (let k = 0; k < 3; k++) p[pi++] = Math.round((corner[k] - mn[k]) * scale);
      const [lr, lg, lb] = faceColorLinear(f);
      c[ci++] = Math.round(lr * 255); c[ci++] = Math.round(lg * 255); c[ci++] = Math.round(lb * 255);
    }
    pos.push(b64(p)); col.push(b64(c));
  }
  const center = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
  const radius = 0.5 * Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
  return { pos, col, origin: mn, invScale: 1 / scale, center, radius, lerpMedian };
}

// Gate for the in-page frame-pair lerp: FK-posed clips measure ~0.01, re-ordered protoform bakes
// ~0.2 — an order of magnitude apart, so the cut sits comfortably between them.
const FIG_LERP_MEDIAN_MAX = 0.05;
