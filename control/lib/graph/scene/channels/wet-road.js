import { safeJson } from '../emit-util.js';

export const WET_ROAD_TARGET = [640, 360];
const DEFAULT_REFLECTION = '#999999';
const finitePoint = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const rgb = (v, fallback) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && n >= 0 && n <= 255) ? v : fallback;

/** Existing wetRoad.quads still bound the surface. A road triangle may repeat its last point as a fourth. */
export function prepareWetRoad(cfg, metersPerUnit) {
  const m = Number.isFinite(metersPerUnit) && metersPerUnit > 0 ? metersPerUnit : 1;
  const lift = 0.02 / m;
  const patches = [], planes = new Map();
  for (const q of Array.isArray(cfg?.quads) ? cfg.quads : []) {
    if (!Array.isArray(q) || q.length !== 4 || !q.every(finitePoint)) continue;
    const [a, b, c] = q;
    const u = b.map((p, i) => p - a[i]), v = c.map((p, i) => p - a[i]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const length = Math.hypot(...n);
    if (!(length > 1e-10) || !Number.isFinite(length)) continue;
    const normal = n.map((p) => p / (n[2] < 0 ? -length : length));
    if (normal[2] < 0.45) continue; // not a puddle support surface
    const plane = normal.reduce((sum, p, i) => sum + p * a[i], 0) + lift;
    const key = normal.map((p) => Math.round(p * 1000)).concat(Math.round(plane * m * 100)).join(',');
    let row = planes.get(key);
    if (!row) {
      row = { id: planes.size, normal, plane, min: [Infinity,Infinity,Infinity], max: [-Infinity,-Infinity,-Infinity] };
      planes.set(key, row);
    }
    const raised = q.map((p) => p.map((x, i) => x + normal[i] * lift));
    for (const p of raised) for (let i = 0; i < 3; i++) {
      row.min[i] = Math.min(row.min[i], p[i]);
      row.max[i] = Math.max(row.max[i], p[i]);
    }
    patches.push([row.id, raised]);
  }
  const reflection = cfg?.reflection;
  const origin = reflection?.origin;
  return {
    patches, planes: [...planes.values()], meters: m, reflect: reflection !== false,
    origin: Array.isArray(origin) && origin.length === 2 && origin.every(Number.isFinite) ? origin : [0, 0],
    color: typeof reflection?.color === 'string' && /^#[0-9a-f]{6}$/i.test(reflection.color) ? reflection.color : DEFAULT_REFLECTION,
    zenith: rgb(cfg?.zenith, [120,150,200]), horizon: rgb(cfg?.horizon, [190,205,225]),
  };
}

// Astra Rain Market: one shared projected mirror image, broken up by the original
// deterministic pool mask and spatial distortion. Flat/coplanar patches share one
// plane. On a sloped road or multi-level deck only the nearest visible plane gets
// the live pass; other surfaces retain a cheap Fresnel sky sheen with the same mask.
// No change to road geometry, collisions, weather, the sea, or non-wet pages.
export function wetRoadScript(cfg, metersPerUnit) {
  const wet = prepareWetRoad(cfg, metersPerUnit);
  if (!wet.patches.length) return '';
  return `
 // --- wet road: patterned puddles and planar scene reflections ---
(function () {
  const W = ${safeJson(wet)};
  const pos = [], layers = [];
  for (const [id, quad] of W.patches) for (const k of [0,1,2,0,2,3]) {
    pos.push(...quad[k]); layers.push(id);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aWetLayer', new THREE.Float32BufferAttribute(layers, 1));
  const target = W.reflect ? new THREE.WebGLRenderTarget(${WET_ROAD_TARGET[0]}, ${WET_ROAD_TARGET[1]}, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: 0,
  }) : null;
  const srgb = (c) => new THREE.Color().setRGB(c[0]/255, c[1]/255, c[2]/255, THREE.SRGBColorSpace);
  const U = {
    tDiffuse: { value: target?.texture ?? null }, textureMatrix: { value: new THREE.Matrix4() },
    selectedLayer: { value: -1 }, uOrigin: { value: new THREE.Vector2(...W.origin) }, meters: { value: W.meters },
    wetTint: { value: new THREE.Color(W.color) }, uZen: { value: srgb(W.zenith) }, uHor: { value: srgb(W.horizon) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: \`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform mat4 textureMatrix;
      attribute float aWetLayer;
      varying vec3 vW;
      varying vec4 vUv;
      varying float vLayer;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz; vUv = textureMatrix * w; vLayer = aWetLayer;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }\`,
    fragmentShader: \`
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D tDiffuse;
      uniform float selectedLayer, meters;
      uniform vec2 uOrigin;
      uniform vec3 wetTint, uZen, uHor;
      varying vec3 vW;
      varying vec4 vUv;
      varying float vLayer;
      float overlay(float a, float b) { return a < 0.5 ? 2.0*a*b : 1.0-2.0*(1.0-a)*(1.0-b); }
      void main() {
        #include <logdepthbuf_fragment>
        vec2 p = (vW.xy - uOrigin) * meters;
        float pool=sin(p.x*3.6+p.y*.5)+cos(p.y*3.)+.48*sin(p.x*5.+p.y*5.)+.23*sin(p.x*17.+p.y*11.);
        float puddle=${cfg.authored ? '(.88 + .08*sin(p.x*3.+p.y*2.))' : 'smoothstep(.6,.69,pool)'};
        vec2 off=vec2(sin(p.y*61.+p.x*8.),sin(p.x*74.+sin(p.y*45.)*3.))*mix(.012,.002,puddle);
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
        if (N.z < 0.0) N = -N;
        float F = 0.02 + 0.98 * pow(1.0-clamp(dot(N,V),0.,1.),5.);
        vec3 R = reflect(-V,N);
        vec3 col = mix(uHor,uZen,clamp(R.z*1.6,0.,1.));
        float alpha = (.14+puddle*.48) * (.2+F*.8);
        if (abs(vLayer-selectedLayer) < .5 && vUv.w > .00001) {
          vec2 uv=vUv.xy/vUv.w + off;
          vec3 reflected=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;
          col=vec3(overlay(reflected.r,wetTint.r),overlay(reflected.g,wetTint.g),overlay(reflected.b,wetTint.b));
          alpha=.14+puddle*.48;
        }
        gl_FragColor=vec4(col,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }\`,
  });
  const film = new THREE.Mesh(g, mat);
  film.renderOrder = 0.8;
  scene.add(film);
  if (!target) return;
  const rows = W.planes.map(row => ({
    ...row, n: new THREE.Vector3(...row.normal),
    box: new THREE.Box3(new THREE.Vector3(...row.min),new THREE.Vector3(...row.max)),
  }));
  const mirrored = new THREE.PerspectiveCamera();
  const plane = new THREE.Plane(), clip = new THREE.Vector4(), invCorner = new THREE.Vector4();
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3();
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
  const bias = new THREE.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);

  // Mirrored camera and oblique near-plane clipping adapted from Three.js Reflector
  // (MIT, see public/vendor/three/LICENSE). One shared target and pass, never one per puddle.
  film.onBeforeRender = (r, s, cam, geo, material) => {
    if (material !== mat) return;
    U.selectedLayer.value = -1;
    if (cam !== camera || !cam.isPerspectiveCamera || r.xr.isPresenting) return;
    eye.setFromMatrixPosition(cam.matrixWorld);
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    let best = null, score = Infinity;
    for (const row of rows) {
      if (eye.dot(row.n)-row.plane < .0001 || !frustum.intersectsBox(row.box)) continue;
      const d = row.box.distanceToPoint(eye);
      if (d < score) { best = row; score = d; }
    }
    if (!best) return;
    const { n, plane: elevation } = best;
    mirrored.position.copy(eye).addScaledVector(n, -2*(eye.dot(n)-elevation));
    look.set(0,0,-1).transformDirection(cam.matrixWorld).reflect(n).add(mirrored.position);
    up.set(0,1,0).transformDirection(cam.matrixWorld).reflect(n);
    mirrored.up.copy(up);
    mirrored.lookAt(look);
    mirrored.far = cam.far;
    mirrored.layers.mask = cam.layers.mask;
    mirrored.updateMatrixWorld();
    mirrored.projectionMatrix.copy(cam.projectionMatrix);
    U.textureMatrix.value.copy(bias).multiply(mirrored.projectionMatrix).multiply(mirrored.matrixWorldInverse);
    plane.set(n,-elevation).applyMatrix4(mirrored.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const p = mirrored.projectionMatrix.elements;
    invCorner.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
    const den = clip.dot(invCorner);
    if (Math.abs(den)<.00001) return;
    clip.multiplyScalar(2/den);
    p[2]=clip.x; p[6]=clip.y; p[10]=clip.z+1; p[14]=clip.w;
    mirrored.projectionMatrixInverse.copy(mirrored.projectionMatrix).invert();

    const saved = r.getRenderTarget(), face=r.getActiveCubeFace(), mip=r.getActiveMipmapLevel();
    const xr = r.xr.enabled, update = r.shadowMap.autoUpdate;
    film.visible = false;
    try {
      r.xr.enabled = false;
      r.shadowMap.autoUpdate = false;
      r.setRenderTarget(target);
      r.state.buffers.depth.setMask(true);
      if (!r.autoClear) r.clear();
      r.render(s,mirrored);
      U.selectedLayer.value = best.id;
    } finally {
      film.visible = true;
      r.xr.enabled = xr;
      r.shadowMap.autoUpdate = update;
      r.setRenderTarget(saved,face,mip);
      if (cam.viewport) r.state.viewport(cam.viewport);
    }
  };
})();
`;
}
