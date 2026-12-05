/**
 * THE PIXEL LENS: a World page in the pixel look a pixel-art player would call right, over the same game (its sim, its
 * colliders and its camera untouched). The word is a gameworld's `style.pixel`; its two forms:
 *
 *   true | 2..8      the page drawn at 1/k of its size and blown up unsmoothed (scene-three's plain pixel look)
 *   { lines?, colors?, palette?, outline?, snap? }   the lens, every key defaulted ({} is the community's look):
 *     lines    the frame's height in drawn pixels (120-360, 180: the 320×180 base that scales whole to 720p, 1080p,
 *              1440p and 4K); the page draws at about that and scales up by a WHOLE number, so every drawn pixel is
 *              the same block of screen pixels (no mixels)
 *     colors   the palette's size (4-61, 32: the size of the palettes pixel artists use most)
 *     palette  'auto' (read from what the level draws, its second frame and its ninetieth, then held: a palette that
 *              moves reads as a bug; the set and the bodies cut apart, the PPU's background and sprite palettes: the
 *              set draws in its own colours, a body in its own and the set's, so a hero keeps its colours), 'world' (the color theorist's ramps of the world's style.palette at this size,
 *              written into the recipe by readStyle: for a world whose levels wear its palette), or the colours
 *              themselves ('#rrggbb' × 2-61)
 *     outline  a one-pixel outline round every body in the palette's darkest colour, the set left bare (true)
 *     snap     the camera moved in whole pixels on the play plane, so the level never shimmers as it scrolls (true)
 *
 * Colours are matched by eye (OKLab), with no dithering. The lens is a render, never a pinned artifact: GPUs differ.
 */

export const PIXEL_LENS_DEFAULTS = Object.freeze({ lines: 180, colors: 32, palette: 'auto', outline: true, snap: true });
const LENS_KEYS = Object.keys(PIXEL_LENS_DEFAULTS);
const isHex = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Read a `pixel` word: the scale form back as its whole number (true is 4), the lens form as a full lens (every key
 * present). Throws, naming `at`, on anything else.
 */
export function readPixelLook(v, at = 'pixel') {
  if (v === true) return 4;
  if (Number.isInteger(v) && v >= 2 && v <= 8) return v;
  if (!isObj(v)) throw new Error(`${at} is true, 2 to 8 (screen pixels a drawn one covers), or the lens { ${LENS_KEYS.join('?, ')}? }`);
  for (const k of Object.keys(v)) if (!LENS_KEYS.includes(k)) throw new Error(`${at}.${k} is not part of the pixel lens (${LENS_KEYS.join(', ')})`);
  const out = { ...PIXEL_LENS_DEFAULTS };
  if (v.lines !== undefined) {
    if (!(Number.isInteger(v.lines) && v.lines >= 120 && v.lines <= 360)) throw new Error(`${at}.lines is 120 to 360 (the frame's height in drawn pixels; 180 the 320×180 base)`);
    out.lines = v.lines;
  }
  if (v.colors !== undefined) {
    if (!(Number.isInteger(v.colors) && v.colors >= 4 && v.colors <= 61)) throw new Error(`${at}.colors is 4 to 61 (the palette's size)`);
    out.colors = v.colors;
  }
  if (v.palette !== undefined) {
    if (v.palette === 'auto' || v.palette === 'world') out.palette = v.palette;
    else if (Array.isArray(v.palette) && v.palette.length >= 2 && v.palette.length <= 61 && v.palette.every(isHex)) out.palette = v.palette.map((c) => c.toLowerCase());
    else throw new Error(`${at}.palette is 'auto', 'world' (the world's style.palette) or 2 to 61 '#rrggbb' colours`);
  }
  if (Array.isArray(out.palette) && v.colors === undefined) out.colors = out.palette.length;
  if (Array.isArray(out.palette) && out.palette.length > out.colors) throw new Error(`${at}.palette holds ${out.palette.length} colours, over its ${out.colors}`);
  for (const k of ['outline', 'snap']) {
    if (v[k] !== undefined) {
      if (typeof v[k] !== 'boolean') throw new Error(`${at}.${k} is true or false`);
      out[k] = v[k];
    }
  }
  return out;
}

/** True when a read `pixel` word is the lens (not the scale form). */
export const isPixelLens = (p) => isObj(p);

// sRGB '#rrggbb' → OKLab, the space the page matches colours in (the same maths as its shader)
function hexToLab(h) {
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/** The palette's darkest colour (OKLab lightness): the outline's ink. */
export function inkOf(palette) {
  let best = palette[0], lo = Infinity;
  for (const c of palette) { const L = hexToLab(c)[0]; if (L < lo) { lo = L; best = c; } }
  return best;
}

/**
 * The lens's page code, emitted by scene-three right after the renderer (`renderer`, `canvas`, `THREE` in scope; the
 * page's `scene`, `camera` and `wrap` are read at render time). It wraps renderer.render: a render of the page's own
 * scene to the screen is drawn to a low-resolution target, the bodies (window.__mojCtrl.bodies, on a layer of their
 * own) to a mask beside it, and the two composited to the screen: tone and colour space as the page's own, then the
 * outline and the palette snap. Every other render (a prepass, a target, another scene) passes through untouched.
 */
export function pixelLensBlock(lens) {
  const L = readPixelLook(lens);
  const fixed = Array.isArray(L.palette) ? L.palette : null;
  return `// THE PIXEL LENS (scene/pixel-lens.js): about ${L.lines} lines, scaled up by a whole number; one palette of ${L.colors}${fixed ? ' (the recipe’s own)' : ' (read from the level, then held)'};
// ${L.outline ? 'bodies outlined in its darkest colour' : 'no outline'}; ${L.snap ? 'the camera moved in whole pixels' : 'the camera free'}
const __pxL = window.__mojPixel = { lines: ${L.lines}, colors: ${L.colors}, k: 1, w: 0, h: 0, set: 0, palette: ${fixed ? JSON.stringify(fixed) : 'null'}, auto: ${fixed ? 'false' : 'true'}, frames: 0 };
canvas.style.imageRendering = 'pixelated';
const __pxRaw = renderer.render.bind(renderer), __pxLayer = 30, __pxN = 61;
// (the scene is drawn at twice the lens's size and each drawn pixel is the mean of its four, one linear tap at their
// shared corner: a fine texture, grass or gravel, reads as its colour instead of a speckle of every texel it aliases to)
const __pxRT = () => new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType });
const __pxScene = __pxRT(), __pxMask = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const __pxMaskMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const __pxU = { tScene: { value: __pxScene.texture }, tMask: { value: __pxMask.texture }, uSize: { value: new THREE.Vector2(1, 1) },
  uPal: { value: Array.from({ length: __pxN }, () => new THREE.Vector3()) }, uLab: { value: Array.from({ length: __pxN }, () => new THREE.Vector3()) },
  uN: { value: 0 }, uNs: { value: 0 }, uInk: { value: new THREE.Vector3() }, uSnap: { value: 0 }, uOutline: { value: ${L.outline ? 1 : 0} } };
const __pxComp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: __pxU, depthTest: false, depthWrite: false,
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: \`uniform sampler2D tScene; uniform sampler2D tMask; uniform vec2 uSize; uniform vec3 uPal[${61}]; uniform vec3 uLab[${61}];
uniform int uN; uniform int uNs; uniform vec3 uInk; uniform float uSnap; uniform float uOutline;
vec3 toLab(vec3 c){
  vec3 l = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
  vec3 lms = vec3(0.4122214708*l.r + 0.5363325363*l.g + 0.0514459929*l.b, 0.2119034982*l.r + 0.6806995451*l.g + 0.1073969566*l.b, 0.0883024619*l.r + 0.2817188376*l.g + 0.6299787005*l.b);
  lms = pow(max(lms, vec3(0.0)), vec3(1.0 / 3.0));
  return vec3(0.2104542553*lms.x + 0.793617785*lms.y - 0.0040720468*lms.z, 1.9779984951*lms.x - 2.428592205*lms.y + 0.4505937099*lms.z, 0.0259040371*lms.x + 0.7827717662*lms.y - 0.808675766*lms.z);
}
void main(){
  vec2 px = 1.0 / uSize, uv = gl_FragCoord.xy * px;
  gl_FragColor = vec4(texture2D(tScene, uv).rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  bool body = texture2D(tMask, uv).a > 0.5;
  if (uOutline > 0.5 && !body) {
    float n = max(max(texture2D(tMask, uv + vec2(px.x, 0.0)).a, texture2D(tMask, uv - vec2(px.x, 0.0)).a), max(texture2D(tMask, uv + vec2(0.0, px.y)).a, texture2D(tMask, uv - vec2(0.0, px.y)).a));
    if (n > 0.5) { gl_FragColor = vec4(uInk, 1.0); return; }
  }
  if (uSnap > 0.5) {
    vec3 q = toLab(clamp(gl_FragColor.rgb, 0.0, 1.0)), best = gl_FragColor.rgb; float bd = 1e9;
    int lim = body ? uN : uNs;
    for (int i = 0; i < ${61}; i++) { if (i >= lim) break; vec3 d = q - uLab[i]; float dd = dot(d, d); if (dd < bd) { bd = dd; best = uPal[i]; } }
    gl_FragColor = vec4(best, 1.0);
  }
}\` }));
__pxComp.frustumCulled = false;
const __pxCompScene = new THREE.Scene(); __pxCompScene.add(__pxComp);
const __pxCompCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// the palette: hex → the shader's sRGB and OKLab, its darkest the ink
const __pxLab = (r, g, b) => { const f = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); r = f(r); g = f(g); b = f(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
function __pxSetPalette(hex, ns) {
  __pxL.palette = hex.slice(0, __pxN); __pxL.set = Math.min(ns ?? __pxL.palette.length, __pxL.palette.length); let lo = 9;
  __pxL.palette.forEach((h, i) => { const c = [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16) / 255), q = __pxLab(c[0], c[1], c[2]);
    __pxU.uPal.value[i].set(c[0], c[1], c[2]); __pxU.uLab.value[i].set(q[0], q[1], q[2]); if (q[0] < lo) { lo = q[0]; __pxU.uInk.value.set(c[0], c[1], c[2]); } });
  __pxU.uN.value = __pxL.palette.length; __pxU.uNs.value = __pxL.set; __pxU.uSnap.value = 1;
}
${fixed ? '__pxSetPalette(__pxL.palette);' : `// the auto palette: a deterministic median cut (quantize.js's) of what the frame draws, pooled over the two frames
// read; the set and the bodies cut apart (the PPU's background and sprite palettes): the set draws in its own colours,
// a body in its own and the set's, so a hero keeps its colours and the set never takes them
const __pxPools = [new Map(), new Map()];
let __pxReads = 0, __pxNext = 2;
function __pxCut(pool, n) {
  const boxes = [[...pool].map(([k, c]) => [(k >> 16) & 255, (k >> 8) & 255, k & 255, c])];
  while (boxes.length < n) {
    let bi = -1, bs = 0, bc = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0, m = 0; for (const s of b) { lo = Math.min(lo, s[c]); hi = Math.max(hi, s[c]); m += s[3]; } const sc = (hi - lo) * m; if (sc > bs) { bs = sc; bi = i; bc = c; } } });
    if (bi < 0) break;
    const b = boxes[bi].sort((p, q) => p[bc] - q[bc] || p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
    let tot = 0; for (const s of b) tot += s[3]; let acc = 0, cut = 1;
    for (let i = 0; i < b.length - 1; i++) { acc += b[i][3]; if (acc >= tot / 2) { cut = i + 1; break; } }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }
  const hex = (v) => Math.round(v).toString(16).padStart(2, '0');
  return boxes.filter((b) => b.length).map((b) => { let r = 0, g = 0, bl = 0, m = 0; for (const s of b) { r += s[0] * s[3]; g += s[1] * s[3]; bl += s[2] * s[3]; m += s[3]; } return '#' + hex(r / m) + hex(g / m) + hex(bl / m); });
}
function __pxRead() {
  const gl = renderer.getContext(), w = __pxL.w, h = __pxL.h, px = new Uint8Array(w * h * 4), mk = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); renderer.readRenderTargetPixels(__pxMask, 0, 0, w, h, mk);
  const key = (i) => (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2];
  // (a frame of a few flat colours, the page loading or a fade, is not read: the next is tried ten frames on)
  const seen = new Set(); for (let i = 0; i < w * h && seen.size < 12; i += 7) seen.add(key(i));
  if (seen.size < 12) return false;
  for (let i = 0; i < w * h; i++) { const P = __pxPools[mk[i * 4 + 3] > 127 ? 1 : 0], k = key(i); P.set(k, (P.get(k) || 0) + 1); }
  const cb = __pxPools[1].size ? Math.max(3, Math.round(${L.colors} * 3 / 8)) : 0;
  const set = __pxCut(__pxPools[0], ${L.colors} - cb), bodies = cb ? __pxCut(__pxPools[1], cb) : [];
  __pxSetPalette([...set, ...bodies], set.length);
  return true;
}`}
// whole-number scale: k screen pixels a drawn one, the canvas sized so the blocks are exact
let __pxKey = '';
function __pxFit() {
  const el = renderer.domElement.parentElement || renderer.domElement, cw = el.clientWidth || 1, ch = el.clientHeight || 1, dpr = window.devicePixelRatio || 1, key = cw + 'x' + ch + '@' + dpr;
  if (key === __pxKey && canvas.width === __pxL.w && canvas.height === __pxL.h) return; __pxKey = key;   // (a page resize() resets the canvas: fitted again)
  const k = Math.max(1, Math.round(ch * dpr / __pxL.lines)), w = Math.max(1, Math.floor(cw * dpr / k)), h = Math.max(1, Math.floor(ch * dpr / k));
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  canvas.style.width = (w * k / dpr) + 'px'; canvas.style.height = (h * k / dpr) + 'px';
  __pxScene.setSize(2 * w, 2 * h); __pxMask.setSize(w, h); __pxU.uSize.value.set(w, h);
  Object.assign(__pxL, { k, w, h });
  if (camera.isPerspectiveCamera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
const __pxV = new THREE.Vector3(), __pxR = new THREE.Vector3(), __pxUp = new THREE.Vector3(), __pxF = new THREE.Vector3(), __pxP = new THREE.Vector3();
renderer.render = function (s, c) {
  if (s !== scene || renderer.getRenderTarget() !== null) return __pxRaw(s, c);
  __pxFit();
  const bodies = (window.__mojCtrl && window.__mojCtrl.bodies) || {}, list = Object.values(bodies);
  // the camera moved in whole pixels on the play plane (the first body's depth; none, no snap)${L.snap ? '' : ' — off'}
  let moved = false;
  ${L.snap ? `const hero = bodies.hero || list[0];
  if (hero && (!c.parent || c.parent === s)) {
    c.updateMatrixWorld(); c.matrixWorld.extractBasis(__pxR, __pxUp, __pxF); hero.getWorldPosition(__pxV);
    const d = -__pxV.clone().sub(c.position).dot(__pxF);
    const size = c.isPerspectiveCamera ? 2 * d * Math.tan(c.fov * Math.PI / 360) / __pxL.h : (c.top - c.bottom) / c.zoom / __pxL.h;
    if (size > 1e-6 && Number.isFinite(size)) {
      const a = c.position.dot(__pxR), b = c.position.dot(__pxUp);
      __pxP.copy(c.position); c.position.addScaledVector(__pxR, Math.round(a / size) * size - a).addScaledVector(__pxUp, Math.round(b / size) * size - b);
      c.updateMatrixWorld(); moved = true;
    }
  }` : ''}
  renderer.setRenderTarget(__pxScene); renderer.clear(); __pxRaw(s, c);
  ${L.outline ? `// the bodies alone, flat, on their layer: the outline's mask
  for (const b of list) if (!b.userData.__px) { b.traverse((o) => o.layers.enable(__pxLayer)); b.userData.__px = 1; }
  const bg = s.background, fog = s.fog, om = s.overrideMaterial, cm = c.layers.mask, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  s.background = null; s.fog = null; s.overrideMaterial = __pxMaskMat; c.layers.set(__pxLayer); renderer.setClearColor(0, 0);
  renderer.setRenderTarget(__pxMask); renderer.clear(); __pxRaw(s, c);
  s.background = bg; s.fog = fog; s.overrideMaterial = om; c.layers.mask = cm; renderer.setClearColor(cc, ca);` : ''}
  renderer.setRenderTarget(null);
  if (moved) { c.position.copy(__pxP); c.updateMatrixWorld(); }
  __pxL.frames++;
  ${fixed ? '' : `if (__pxReads < 2 && __pxL.frames >= __pxNext) {
    const sn = __pxU.uSnap.value, ol = __pxU.uOutline.value; __pxU.uSnap.value = 0; __pxU.uOutline.value = 0; __pxRaw(__pxCompScene, __pxCompCam);
    const ok = __pxRead(); __pxU.uOutline.value = ol; __pxU.uSnap.value = ok || sn ? 1 : 0;
    if (ok) { __pxReads++; __pxNext = __pxL.frames + 90; } else __pxNext = __pxL.frames + 10;
  }
  `}__pxRaw(__pxCompScene, __pxCompCam);
};
`;
}
