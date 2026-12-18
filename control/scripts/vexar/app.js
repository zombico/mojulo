import { portraitUV } from '../../lib/graph/scene/anime-portrait.js';
import { portraitPresets, portraitSettings } from '../../lib/graph/scene/portrait-settings.js';
import { ensemble, roles } from '../../lib/graph/scene/depiction.js';
import { makeEffects, eventsFor } from './events.js';
import { native } from './gpu.js';
import * as T from '../../public/vendor/three/three.module.min.js';
import { applyHouseLight } from '../../lib/graph/scene/house-three.js';
import { plankGLSL } from '../../lib/graph/finishes/vexar-plank.js';
import { readVexar, vexarRegister } from '../../lib/graph/scene/vexar-recipe.js';
import { houseFrame } from '../../lib/graph/scene/house-frame.js';
import { decodeHouseSand } from '../../lib/graph/scene/house-sand.js';
import { sandToWorld } from '../../lib/graph/polygonizer/house-light.js';
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  { vase, figure, sand, worlds, actor } = window.fixture;
let render;
const effects = makeEffects(),
  cue = document.querySelector('#cue');
const scene = new T.Scene(),
  ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 60),
  perspective = new T.PerspectiveCamera(31, 1, 0.05, 60);
const key = new T.DirectionalLight(),
  sky = new T.HemisphereLight();
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 18 });
key.shadow.normalBias = 0.006;
key.shadow.bias = -0.00012;
scene.add(key, sky);
const channel = { value: 0 };
function material(color, roughness = 0.75, metalness = 0, wood = false, fieldKind = 0) {
  const mat = new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide });
  mat.userData.fieldKind = fieldKind;
  mat.customProgramCacheKey = () => (wood ? 'oak' : 'plain');
  mat.onBeforeCompile = (s) => {
    s.uniforms.channel = channel;
    let src = 'uniform int channel;\n#include <shadowmask_pars_fragment>\n';
    // Shadow functions depend on three's chunk order.
    src = s.fragmentShader.replace(
      '#include <shadowmap_pars_fragment>',
      '#include <shadowmap_pars_fragment>\n' + src,
    );
    if (wood) {
      src =
        plankGLSL +
        src
          .replace(
            '#include <map_fragment>',
            'float relief,finish; diffuseColor.rgb*=plank(vUv*vec2(5.,4.),relief,finish)/vec3(.33,.16,.065);',
          )
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=finish;')
          .replace(
            '#include <normal_fragment_maps>',
            `
       vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
       vec3 a=cross(dy,normal),b=cross(normal,dx);
       float det=dot(dx,a);
       normal=normalize(max(abs(det),1e-10)*normal-sign(det)*(dFdx(relief)*a+dFdy(relief)*b));`,
          );
    }
    s.fragmentShader = src.replace(
      '#include <opaque_fragment>',
      `
   if(channel==1) outgoingLight=diffuseColor.rgb;
   if(channel==2) outgoingLight=normalize(normal*mat3(viewMatrix))*.5+.5;
   if(channel==3) outgoingLight=vec3(getShadowMask());
   if(channel==4) outgoingLight=reflectedLight.directDiffuse;
   if(channel==5) outgoingLight=reflectedLight.indirectDiffuse;
   if(channel==6) outgoingLight=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
   #include <opaque_fragment>`,
    );
  };
  if (wood) mat.defines = { USE_UV: '' };
  return mat;
}
function put(g, m, x, y, z) {
  const mesh = new T.Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
const box = (x, y, z, w, h, d, m) => put(new T.BoxGeometry(w, h, d), m, x, y, z);
const stone = material(0x635e57, 0.75, 0, false, 2),
  trim = material(0xc0a270, 0.4, 0.43);
const oak = material(0xffffff, 0.5, 0, true);
for (const m of [stone, trim, oak]) m.userData.depictionRole = 'room';
box(0, -0.06, 1.55, 14, 0.12, 7, oak);
// Three open bays. The arch stones are actual blockers in the shadow and room passes.
for (const sign of [-1, 1]) {
  for (let j = 0; j < 10; j++) {
    let edge = 2.66;
    for (let i = 0; i < 5; i++) {
      const width = i === 0 && j % 2 === 1 ? 0.57 : 1.14;
      box(
        sign * (edge + width / 2),
        0.225 + 0.45 * j,
        -1.91,
        width - 0.005,
        0.445,
        0.53 + 0.018 * Math.cos(i * 2 + j),
        stone,
      );
      edge += width;
    }
  }
  for (const y of [0.26, 0.68, 2.09, 2.16]) box(sign * 4.7, y, -1.6, 4.1, 0.036, 0.094, trim);
}
for (const x of [-2.64, -0.88, 0.88, 2.64]) {
  box(x, 1.06, -1.86, 0.24, 2.12, 0.54, stone);
  for (const [y, w, h, m] of [
    [0.14, 0.43, 0.28, stone],
    [0.3, 0.39, 0.055, trim],
    [0.36, 0.32, 0.075, stone],
    [1.89, 0.29, 0.054, trim],
    [1.96, 0.36, 0.08, stone],
    [2.045, 0.43, 0.09, stone],
  ]) {
    box(x, y, -1.86, w, h, 0.68, m);
  }
  for (const sign of [-1, 1]) box(x + sign * 0.083, 1.12, -1.583, 0.017, 1.45, 0.034, trim);
}
for (const x of [-1.76, 0, 1.76]) {
  for (let i = 0; i < 23; i++) {
    const a = ((i + 0.5) * Math.PI) / 23;
    const arch = (radius, depth, height, z, m) => {
      const piece = box(
        x + radius * Math.cos(a),
        2.09 + radius * Math.sin(a),
        z,
        radius * 0.136,
        height,
        depth,
        m,
      );
      piece.rotation.z = a - Math.PI / 2;
    };
    arch(0.847, 0.55, i === 11 ? 0.255 : 0.2, -1.86, stone);
    arch(0.772, 0.032, 0.035, -1.566, trim);
    arch(0.921, 0.032, 0.021, -1.566, trim);
  }
  box(x, 0.31, -1.91, 1.58, 0.62, 0.32, stone);
  box(x, 0.65, -1.91, 1.58, 0.08, 0.46, trim);
  for (let j = -3; j <= 3; j++) box(x + j * 0.19, 0.365, -1.73, 0.06, 0.42, 0.1, trim);
}
for (const x of [-2.64, -0.88, 0.88, 2.64]) {
  // Fill the spandrels above the arches.
  for (let j = 0; j < 18; j++) {
    const dx = (0.88 * (j + 0.5)) / 18;
    const bottom = 2.09 + Math.sqrt(0.88 * 0.88 - (0.88 - dx) ** 2);
    for (const side of [-1, 1]) box(x + side * dx, (bottom + 3) / 2, -1.92, 0.05, 3 - bottom, 0.36, stone);
  }
}
box(0, 3.58, -1.9, 12, 1.16, 0.5, stone);
box(0, 3, -1.9, 12, 0.06, 0.57, trim);
function plinth(x, z, h, r) {
  for (const [y, rad, t, m] of [
    [h / 2, r * 0.9, h, stone],
    [0.055, r, 0.11, stone],
    [h - 0.09, r * 0.94, 0.03, trim],
    [h - 0.025, r, 0.05, stone],
  ]) {
    put(new T.CylinderGeometry(rad, rad, t, 72), m, x, y, z);
  }
}
const decode = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
function baked(data, m, x, y, z, size) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.BufferAttribute(
      Float32Array.from(new Int16Array(decode(data)), (v) => v / 5000),
      3,
    ),
  );
  g.computeVertexNormals();
  const obj = put(g, m, x, y, z);
  obj.scale.setScalar(size);
  return obj;
}
if (actor) {
  const eyes = [],
    faces = [];
  for (const { kind, points, indices, colour, group } of actor) {
    const g = new T.BufferGeometry();
    const coords = Float32Array.from(new Int16Array(decode(points)), (v) => v / 16000);
    g.setAttribute('position', new T.BufferAttribute(coords, 3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(decode(indices)), 1));
    g.computeVertexNormals();
    if (kind === 10) faces.push(g);
    if (kind === 5) {
      g.computeBoundingBox();
      eyes.push(g.boundingBox.getCenter(new T.Vector3()));
      const { min, max } = g.boundingBox,
        uv = [];
      for (let i = 0; i < coords.length; i += 3)
        uv.push((coords[i] - min.x) / (max.x - min.x), (coords[i + 1] - min.y) / (max.y - min.y));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    }
    const m = material(colour, kind === 3 ? 0.32 : 0.72, group === 'Buckle' ? 0.74 : 0, false, -kind);
    m.userData.depictionRole = 'cast';
    put(g, m, 0, 0, 0);
  }
  for (const g of faces)
    g.setAttribute('uv', new T.Float32BufferAttribute(portraitUV(g.attributes.position.array, eyes), 2));
} else {
  plinth(1.9, -0.53, 0.48, 0.56);
  baked(figure, material(0xe6d5b8), 1.7, 0.465, -0.53, 0.83).rotation.y = Math.PI - 0.56;
}
plinth(-2.73, -0.53, 0.57, 0.51);
const glaze = material(0x197974, 0.23);
baked(vase, glaze, -2.73, 0.57, -0.53, 1.04);

const { motion } = window.fixture;
const clips = Object.fromEntries(
  Object.entries(motion.clips).map(([name, b]) => [name, new Float32Array(decode(b))]),
);
const rows = new Float32Array(motion.count * 12);
const grains = decodeHouseSand(decode(sand), { mounted: true });
function fallback() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  const groups = new Map();
  for (let i = 0; i < grains.length; i += 16) {
    const k = 2 * grains[i + 3] + Number(grains[i + 11] > 0);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  }
  const parts = [];
  const geo = new T.PlaneGeometry(1, 1);
  const o = new T.Object3D(),
    n = new T.Vector3(),
    z = new T.Vector3(0, 0, 1);
  for (const [k, ids] of groups) {
    const i = ids[0];
    const mesh = new T.InstancedMesh(geo, material(0xffffff, grains[i + 14], grains[i + 11]), ids.length);
    ids.forEach((idx, j) => {
      o.position.fromArray(grains, idx);
      o.quaternion.setFromUnitVectors(z, n.fromArray(grains, idx + 4).normalize());
      o.scale.setScalar(0.022);
      o.updateMatrix();
      mesh.setMatrixAt(j, o.matrix);
      mesh.setColorAt(j, new T.Color().fromArray(grains, idx + 8));
    });
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    parts.push([mesh, 12 * Math.floor(k / 2)]);
  }
  const lamp = new T.PointLight();
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512);
  lamp.shadow.normalBias = 0.015;
  scene.add(lamp);
  return (camera, light, channel, split, fx) => {
    const point = fx.lights[0];
    lamp.intensity = point ? point.k * Math.PI : 0;
    if (point) {
      lamp.color.setRGB(...point.rgb);
      lamp.position.set(...point.pos);
    }
    if (!fx.scene.parent) scene.add(fx.scene);
    renderer.setSize(canvas.width, canvas.height, false);
    applyHouseLight(key, sky, light);
    key.intensity *= fx.exposure;
    sky.intensity *= fx.exposure;
    for (const [mesh, k] of parts) {
      mesh.matrix.set(...rows.subarray(k, k + 12), 0, 0, 0, 1);
      mesh.matrix.elements[12] -= 0.1;
      mesh.matrix.elements[13] += 1.08;
      mesh.matrix.elements[14] -= 0.3;
      mesh.matrixWorldNeedsUpdate = true;
    }
    renderer.render(scene, camera);
  };
}
const brass = material(0xe7a854, 0.25, 0.63);
put(new T.SphereGeometry(0.31, 80, 48), brass, -2.02, 0.31, 0.95);
const cloth = new T.PlaneGeometry(1.34, 1.7, 120, 120),
  p = cloth.attributes.position;
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
    v = 0.85 - p.getY(i),
    u = Math.max(0, v - 0.83);
  p.setXYZ(
    i,
    x,
    0.79 - u * 0.88 + 0.037 * Math.cos(24 * x + v * 3) + 0.012 * Math.sin(41 * x - v * 4),
    Math.min(0.83, v) + 0.08 * Math.sin(u * 2) + 0.05 * Math.cos(24 * x + v * 3) * u,
  );
}
cloth.computeVertexNormals();
box(1.74, 0.222, 0.7, 0.98, 0.444, 0.74, stone);
const textile = material(0x932c27, 0.87, 0, false, 3);
put(cloth, textile, 1.74, 0, 0.32).scale.set(0.8, 0.62, 0.94);
const az = $('#az'),
  el = $('#el'),
  buttons = [...document.querySelectorAll('nav button')];
let preset = 0,
  yaw = 0,
  distance = 1,
  playing = false;
const action = $('#action'),
  time = $('#time'),
  play = $('#play');
let running = false,
  clock = 0;
const hour = $('#hour'),
  surfaces = $('#surfaces'),
  atmosphere = $('#air'),
  castRim = $('#rim');
const palette = { stone, trim, floor: oak, accent: textile, water: glaze };
const original = Object.fromEntries(Object.entries(palette).map(([k, m]) => [k, m.color.toArray()]));
original.floor = [0.33, 0.16, 0.065];
let lastPalette;
const styles = [...document.querySelectorAll('#styles button')],
  wipe = $('#wipe');
const presets = ['continuous', 'animation', 'pigment', 'sculpt', ensemble, 'anime', 'cels'];
const controls = roles.map((role, i) => {
  const label = document.createElement('label');
  label.textContent = [actor ? 'Mira' : 'Knight', 'Props', 'Room', 'Vista'][i];
  const input = document.createElement('select');
  presets.slice(0, 4).forEach((key, j) => input.add(new Option(styles[j].textContent, key)));
  input.add(new Option('Afterglow', 'anime'));
  input.add(new Option('Cels', 'cels'));
  label.append(input);
  $('#roles').append(label);
  input.onchange = () => {
    $('#legacy').value = '0';
    sync();
    draw();
  };
  return input;
});
function sync() {
  styles.forEach((b, j) => {
    const selected =
      $('#legacy').value === '0' &&
      controls.every((c, i) => c.value === (j === 4 ? ensemble[roles[i]] : presets[j]));
    b.classList.toggle('active', selected);
    b.setAttribute('aria-pressed', String(selected));
  });
}
$('#legacy').onchange = () => {
  sync();
  draw();
};
function setRegister(i) {
  $('#legacy').value = '0';
  controls.forEach((c, j) => (c.value = i === 4 ? ensemble[roles[j]] : presets[i]));
  sync();
}
styles.forEach(
  (b, i) =>
    (b.onclick = () => {
      setRegister(i);
      draw();
    }),
);
const portraitPanel = $('#portrait');
let portrait = portraitSettings(),
  region = 'eyes';
function activeButton(button, selected) {
  button.classList.toggle('active', selected);
  button.setAttribute('aria-pressed', String(selected));
}
function showValues() {
  const values = portrait[region];
  for (const b of $('#looks').children) {
    const target = portraitPresets[region][b.dataset.look];
    activeButton(
      b,
      Object.keys(values).every((k) => values[k] === target[k]),
    );
  }
  for (const s of $('#tones').querySelectorAll('input')) {
    s.value = Math.round(values[s.dataset.tone] * 100);
    s.nextElementSibling.textContent = s.value + '%';
  }
}
const titleCase = (s) => s[0].toUpperCase() + s.slice(1);
function showRegion(key) {
  region = key;
  for (const b of $('#features').children) activeButton(b, b.dataset.feature === key);
  $('#tones').replaceChildren();
  for (const k of Object.keys(portrait[key])) {
    const label = document.createElement('label'),
      s = document.createElement('input');
    label.textContent = titleCase(k);
    s.type = 'range';
    s.min = 0;
    s.max = 100;
    s.style.width = '92px';
    s.dataset.tone = k;
    s.oninput = () => {
      portrait[key][k] = +s.value / 100;
      showValues();
      draw();
    };
    label.append(s, document.createElement('output'));
    $('#tones').append(label);
  }
  showValues();
}
function resetPortrait() {
  portrait = portraitSettings();
  if (portraitPanel) showValues();
}
if (portraitPanel) {
  for (const key of Object.keys(portrait)) {
    const b = document.createElement('button');
    b.dataset.feature = key;
    b.textContent = titleCase(key);
    b.onclick = () => showRegion(key);
    $('#features').append(b);
  }
  for (const name of Object.keys(portraitPresets.eyes)) {
    const b = document.createElement('button');
    b.dataset.look = name;
    b.textContent = titleCase(name);
    b.onclick = () => {
      portrait[region] = { ...portraitPresets[region][name] };
      showValues();
      draw();
    };
    $('#looks').append(b);
  }
  $('#restoreFace').onclick = () => {
    resetPortrait();
    draw();
  };
  showRegion(region);
}
const quiet = $('#quiet');
quiet.oninput = wipe.oninput = draw;
const shots = [
  [0.87, 1.484],
  [1.59, 1.27],
  [3.56, 0.86],
  [5.1, 0.88],
];
const frames = [...document.querySelectorAll('#frames button')];
const projection = $('#projection');
if (projection) projection.onchange = draw;
let framing = 0;
frames.forEach(
  (b, j) =>
    (b.onclick = () => {
      framing = j;
      distance = 1;
      draw();
    }),
);
function draw() {
  const sampling = actor && !$('#register').hidden ? 1.5 : 1;
  const w = Math.round(canvas.clientWidth * sampling),
    h = Math.round(canvas.clientHeight * sampling);
  if (!render) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const lens = projection?.value ?? 'auto';
  const camera = lens === 'flat' ? ortho : perspective;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const tall = action.value === 'Gravefall';
  frames.forEach((b, i) => b.classList.toggle('active', i === framing));
  const focus = actor ? shots[framing][1] : tall ? 1.22 : 1.04;
  const r =
    (actor
      ? shots[framing][0] * Math.max(1, 1.05 / camera.aspect)
      : Math.max(tall ? 7.48 : 5.96, 13.5 / camera.aspect)) * distance;
  if (camera === ortho) {
    const top = r * Math.tan((31 * Math.PI) / 360);
    Object.assign(camera, { left: -top * camera.aspect, right: top * camera.aspect, top, bottom: -top });
    camera.updateProjectionMatrix();
  }
  camera.position.set(Math.sin(yaw) * r, focus + (actor ? r * 0.042 : 0.12 + r * 0.21), Math.cos(yaw) * r);
  camera.lookAt(0, focus, 0);
  const layered =
    lens === 'layers' || (lens === 'auto' && controls[0].value === 'cels' && $('#legacy').value === '0');
  camera.userData.castDistance = layered ? Math.hypot(r, camera.position.y - focus) : 0;
  const a = (az.value * Math.PI) / 180,
    e = (el.value * Math.PI) / 180;
  for (const input of [az, el]) input.nextElementSibling.value = input.value + '°';
  const world = worlds[preset].hours[+hour.value];
  $('#hourValue').textContent = hour.value.padStart(2, '0') + ':00';
  const scheme = surfaces.value === 'auto' ? preset : +surfaces.value;
  const paint = surfaces.value === 'fixed' ? original : worlds[scheme].hours[0].bases;
  if (lastPalette !== paint) {
    for (const [role, m] of Object.entries(palette)) m.color.fromArray(paint[role]);
    lastPalette = paint;
  }
  scene.background = new T.Color().fromArray(world.air.horizon);
  const light = houseFrame({
    world,
    paint,
    airOn: atmosphere.checked,
    rimOn: castRim.checked,
    toLight: sandToWorld([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]),
  });
  const t = clock * motion.fps,
    i = Math.floor(t),
    off = i * rows.length,
    b = Math.min(5 * motion.fps, i + 1) * rows.length,
    clip = clips[action.value];
  for (let k = 0; k < rows.length; k++) rows[k] = clip[off + k] + (clip[b + k] - clip[off + k]) * (t - i);
  time.value = clock;
  $('#stamp').textContent = clock.toFixed(2) + ' s';
  const split = channel.value > 6 ? 0 : 1 - $('#compare').value / 100;
  $('#mode').textContent = split === 0 ? 'Field' : split === 1 ? 'Original' : 'Original left · Field right';
  $('#divider').style.left = split * 100 + '%';
  $('#divider').hidden = split === 0 || split === 1;
  const events = eventsFor(cue.value, motion.impacts[action.value]);
  const fx = effects(events, clock, light.house.ambient);
  if (!$('#spill').checked) {
    fx.lights = [];
    fx.exposure = 1;
  }
  const recipe = Object.fromEntries(roles.map((r, i) => [r, controls[i].value]));
  let register =
    controls.some((c) => c.value !== 'continuous') && channel.value === 0
      ? vexarRegister(worlds[preset].registers[1], {
          depiction: recipe,
          separation: +quiet.value / 100,
          ...(recipe.cast === 'cels' && portraitPanel ? { portrait } : {}),
        })
      : null;
  if (channel.value === 0 && $('#legacy').value !== '0') register = worlds[preset].registers[+$('#legacy').value];
  const anime =
    [recipe.room, recipe.props, recipe.vista].some((x) => x === 'anime' || x === 'cels') && register?.depiction;
  $('#depthControl').hidden = !anime;
  quiet.nextElementSibling.textContent = quiet.value + '%';
  if (portraitPanel) {
    portraitPanel.hidden = !(register?.depiction && recipe.cast === 'cels');
  }
  const cut = 1 - wipe.value / 100;
  [...styles, ...controls].forEach((b) => (b.disabled = channel.value !== 0));
  wipe.disabled = !register;
  $('#cut').hidden = !register || cut === 0 || cut === 1;
  $('#cut').style.left = cut * 100 + '%';
  return render(camera, light, channel.value, split, fx, register, cut);
}
function select(i) {
  preset = i;
  buttons.forEach((b, j) => b.classList.toggle('active', i === j));
  hour.value = worlds[i].start;
  setHour();
}
function setHour() {
  const [x, y, z] = worlds[preset].hours[+hour.value].light.toLight;
  az.value = (Math.atan2(x, -y) * 180) / Math.PI;
  angle = +az.value;
  el.value = (Math.asin(z) * 180) / Math.PI;
  draw();
}
hour.oninput = setHour;
surfaces.onchange = castRim.onchange = atmosphere.onchange = draw;
buttons.forEach((b, i) => (b.onclick = () => select(i)));
az.oninput = () => {
  angle = +az.value;
  draw();
};
el.oninput = window.onresize = draw;
$('select[aria-label=Channel]').onchange = (e) => {
  channel.value = e.target.selectedIndex;
  $('#compare').disabled = channel.value > 6;
  draw();
};
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    yaw = Math.max(-0.62, Math.min(0.62, yaw - e.movementX * 0.004));
    draw();
  }
};
canvas.onwheel = (e) => {
  e.preventDefault();
  distance = Math.min(1.28, Math.max(0.51, distance + e.deltaY * 0.001));
  draw();
};

let last = 0,
  angle = 0,
  pending = false;
function schedule(resume = false) {
  if (!pending && (running || playing)) {
    pending = true;
    if (!resume) last = performance.now();
    requestAnimationFrame(frame);
  }
}
async function frame(t) {
  const dt = Math.min(0.1, Math.max(0, t - last) * 0.001);
  last = t;
  if (playing) {
    angle = ((angle + 180 + dt * 26) % 360) - 180;
    az.value = angle;
  }
  if (running) {
    clock = Math.min(5, clock + dt);
    if (clock >= 5) {
      if ($('#loop').checked) clock = 0;
      else running = false;
    }
  }
  play.textContent = running ? 'Pause' : actor ? 'Play cue' : 'Play';
  await draw();
  pending = false;
  schedule(true);
}
function stop() {
  running = false;
  play.textContent = actor ? 'Play cue' : 'Play';
}
play.onclick = () => {
  if (running) stop();
  else {
    if (clock === 5) clock = 0;
    running = true;
    schedule();
  }
};
time.oninput = () => {
  stop();
  clock = +time.value;
  draw();
};
action.onchange = () => {
  if (cue.value === 'impact' && !motion.impacts[action.value]) cue.value = 'none';
  clock = 0;
  draw();
};
$('#orbit').onclick = () => {
  playing = !playing;
  angle = +az.value;
  $('#orbit').textContent = playing ? 'Pause light' : 'Orbit light';
  schedule();
};
$('#compare').oninput = draw;
$('#spill').onchange = draw;
function focusCue() {
  stop();
  const impact = motion.impacts[action.value];
  clock = { impact: (impact?.t ?? 0) + 0.052, torch: 1.64, orb: 2.9, door: 1.07, lightning: 1.755, none: 0 }[
    cue.value
  ];
  draw();
}
cue.onchange = () => {
  if (cue.value === 'impact') action.value = 'Gravefall';
  focusCue();
};
$('#peak').onclick = focusCue;
$('#reset').onclick = () => {
  surfaces.value = 'auto';
  castRim.checked = atmosphere.checked = true;
  if (projection) projection.value = 'perspective';
  resetPortrait();
  setRegister(0);
  quiet.value = 88;
  wipe.value = 100;
  cue.value = 'none';
  $('#spill').checked = true;
  $('#compare').value = 100;
  if (playing) $('#orbit').click();
  stop();
  action.selectedIndex = 0;
  clock = 0;
  yaw = 0;
  distance = 1;
  channel.value = $('select[aria-label=Channel]').selectedIndex = 0;
  $('#compare').disabled = false;
  select(0);
};
async function start() {
  try {
    if (location.hash === '#webgl') throw Error('Requested WebGL');
    render = await native(canvas, scene, grains, rows);
    $('#backend').textContent = 'WebGPU';
  } catch (err) {
    console.warn(String(err));
    render = fallback();
    $('#backend').textContent = 'WebGL2 · original';
    $('#register').hidden = true;
    $('#legacy').parentElement.hidden = true;
    atmosphere.parentElement.hidden = castRim.parentElement.hidden = true;
    $('#comparison').hidden = true;
    for (const o of [...$('select[aria-label=Channel]').options].slice(7)) o.disabled = true;
  }
  action.value = 'Sentinel';
  cue.value = 'torch';
  clock = 1.64;
  setRegister($('#register').hidden ? 0 : actor ? 6 : 5);
  const stored = readVexar(window.fixture.vexar);
  if (stored?.depiction && !$('#register').hidden) {
    const source = window.fixture.vexar.depiction;
    controls.forEach((c, i) => {
      const role = roles[i];
      const key = typeof source === 'string' ? source : source[role] ?? source.all ?? 'continuous';
      c.value = typeof stored.depiction[role] === 'string' ? stored.depiction[role] : key;
      if (!c.value) throw Error('Portrait selectors require named treatments for ' + role);
    });
    quiet.value = stored.separation * 100;
    if (stored.portrait) {
      portrait = stored.portrait;
      showValues();
    }
    sync();
  }
  distance = actor ? 1 : 0.88;
  if (actor) yaw = 0.16;
  select(1);
  window.study = async (t, clip = action.value) => {
    stop();
    clock = t;
    action.value = clip;
    await draw();
  };
}
start().catch((e) => ($('#error').textContent = e.message));
