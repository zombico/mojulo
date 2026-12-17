import { tank } from './finish.js';
import * as T from '../../public/vendor/three/three.module.min.js';
const $ = (id) => document.getElementById(id);
const gl = new T.WebGLRenderer({ canvas: $('scene'), antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFSoftShadowMap;
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 10);
camera.up.set(0, 0, 1);
const scene = new T.Scene(),
  hemi = new T.HemisphereLight(0xfff9f3, 0xb4c2d0, 1.25);
scene.add(hemi);
function lamp(c, p, s) {
  const l = new T.DirectionalLight(c, s);
  l.position.set(...p);
  l.target.position.set(0, 0, 1.28);
  scene.add(l, l.target);
  return l;
}
const key = lamp(0xfffaf4, [-2, 3, 4], 2.05),
  rim = lamp(0xc0deff, [2, -2, 3], 2.2);
key.castShadow = true;
Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 9 });
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.00015;
key.shadow.normalBias = 0.002;
async function assets() {
  const raw = Uint8Array.from(atob($('data').textContent), (x) => x.charCodeAt(0));
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
const loader = new T.TextureLoader();
function b(s, C) {
  const a = Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
  return new C(a.buffer);
}
async function make(d) {
  const body = new T.Group();
  if (d.fit.v.length !== d.groups.top.v.length) throw Error('Incompatible tank surface');
  const [map, normalMap, orm] = await Promise.all(
    [d.atlas, d.normal, d.orm].map(async (u) => {
      if (!u) return null;
      const m = await loader.loadAsync(u);
      m.anisotropy = 4;
      return m;
    }),
  );
  map.colorSpace = T.SRGBColorSpace;
  for (const [kind, a] of Object.entries(d.groups)) {
    const geo = new T.BufferGeometry();
    for (const [k, n, c, C] of [
      ['v', 'position', 3, Float32Array],
      ['n', 'normal', 3, Int8Array],
      ['t', 'tangent', 4, Int8Array],
      ['uv', 'uv', 2, Float32Array],
      ['c', 'color', 3, Uint8Array],
    ]) {
      if (!a[k]) continue;
      let arr = b(a[k], C);
      if (k === 'c') arr = Float32Array.from(arr, (x) => Math.pow(x / 255, 2.2));
      if (k === 't') for (let i = 3; i < arr.length; i += 4) arr[i] *= -1;
      geo.setAttribute(n, new T.BufferAttribute(arr, c, C === Int8Array));
    }
    const options = { vertexColors: true, side: T.DoubleSide, roughness: 0.85 };
    if (kind !== 'solid')
      Object.assign(options, {
        map,
        normalMap,
        roughnessMap: orm,
        roughness: orm ? 1 : 0.85,
        aoMap: orm,
        alphaTest: 0.48,
      });
    const mat = new T.MeshStandardMaterial(options),
      o = new T.Mesh(geo, mat);
    if (kind === 'top') {
      body.top = o;
      body.plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide });
      body.full = mat;
      body.original = geo;
      o.geometry = body.fitted = geo.clone();
      o.geometry.setAttribute('position', new T.BufferAttribute(b(d.fit.v, Float32Array), 3));
      o.geometry.setAttribute('normal', new T.BufferAttribute(b(d.fit.n, Int8Array), 3, true));
      tank(o, d);
    }
    o.castShadow = o.receiveShadow = true;
    body.add(o);
  }
  body.data = d;
  scene.add(body);
  return body;
}
let bodies = [],
  which = 0,
  angle = 0.42,
  zoom = 1,
  lighting = 0,
  same = 0;
function render() {
  if (!bodies.length) return;
  const m = bodies[which],
    d = m.data;
  bodies.forEach((o) => (o.visible = o === m));
  $('grade').textContent = 'Tank grade   ' + d.grade.code + ' cm';
  const w = $('stage').clientWidth,
    h = $('stage').clientHeight,
    stack = w < 640,
    sw = stack ? w : Math.floor(w / 2),
    sh = stack ? Math.floor(h / 2) : h;
  const z = d.shoulder[2],
    low = d.hip[2],
    span = z - low;
  const half = zoom < 1 ? Math.max(z * 0.73, (0.45 * sh) / sw) : Math.max(span * 1.04, (0.36 * sh) / sw) / zoom,
    mid = zoom < 1 ? z * 0.62 : (z + low) / 2 + span * 0.2 + (zoom - 1) * 0.15;
  Object.assign(camera, { left: (-half * sw) / sh, right: (half * sw) / sh, top: half, bottom: -half });
  camera.position.set(Math.sin(angle) * 3, Math.cos(angle) * 3, mid + 0.065);
  camera.lookAt(0, 0, mid);
  camera.updateProjectionMatrix();
  key.position.set(...(lighting ? [3, 0.8, 2.2] : [-2, 3, 4]));
  hemi.intensity = lighting ? 0.94 : 1.25;
  gl.setSize(w, h, false);
  gl.setScissorTest(true);
  for (let i = 0; i < 2; i++) {
    const x = stack ? 0 : i * sw,
      y = stack ? (1 - i) * sh : 0;
    gl.setScissor(x, y, sw, sh);
    gl.setViewport(x, y, sw, sh);
    m.top.geometry = i || same ? m.fitted : m.original;
    m.top.material = i ? m.full : same ? m.top.cutOnly : m.plain;
    m.top.customDepthMaterial = i || same ? m.top.depth : undefined;
    gl.render(scene, camera);
  }
}
window.onresize = render;
for (const button of document.querySelectorAll('button'))
  button.onclick = () => {
    const g = button.parentNode;
    for (const e of g.querySelectorAll('button')) e.classList.toggle('on', e === button);
    const v = +button.value;
    if (g.id === 'build') which = v;
    if (g.id === 'zoom') zoom = v;
    if (g.id === 'angle') angle = v;
    if (g.id === 'mode') {
      same = v;
      $('before').textContent = same ? '01   Fitted · plain' : '01   Original top';
    }
    if (g.id === 'light') lighting = v;
    render();
  };
const el = $('scene');
let last;
el.onpointerdown = (e) => {
  last = e.clientX;
  el.setPointerCapture(e.pointerId);
};
el.onpointermove = (e) => {
  if (!el.hasPointerCapture(e.pointerId)) return;
  angle += (e.clientX - last) * 0.012;
  last = e.clientX;
  render();
};
assets()
  .then((a) => Promise.all(a.map(make)))
  .then((a) => {
    bodies = a;
    render();
    $('load').remove();
    window.ready = true;
  });
