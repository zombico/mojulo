import { safeJson } from '../emit-util.js';

// In-page script: LIGHT SHAFTS (a room stage's great windows: era/stage.js `plot.<room>.window`). Each a beam of the
// window's light falling through the room's air to its pool on the floor: a frustum from the window's opening (its
// width and height at the wall) to a wider patch of floor, drawn additive and double-sided, its light strongest at the
// window and fading to the floor (the corners' colours), soft at its edges (a gradient across each side), breathing a
// little as the air moves. It lights nothing: it is the air the light shows (the pool and the backdrop are the stage's
// own light). Plain materials, as the page draws its other glows: a form page's pipeline keeps no custom shader here.
// The clock is window.__mojClock when a capture pins it.
// Absent `shafts` ⇒ NOT emitted.
// `list`: [{ a: [[x,y,z] ×4] (the opening: lower left, lower right, upper right, upper left), b: [[x,y,z] ×4] (its
// patch of floor, in the same order), color: [r, g, b], alpha, cast? }]
//
// CAST (a shaft's `cast`, its window's: era/stage.js): what stands in its light throws its shadow on the floor, live.
// The shaft's light falls parallel (every corner of its opening carried down the same way), so its shadow is an
// orthographic depth map along that fall, drawn just before its patch is: every opaque thing in the room that stands in
// the beam (a column, a frame, the figures as they move) and nothing on the wall's far side (the drawing clipped at the
// wall's face, so the wall, the opening's glow and the sky beyond it stop no light). The patch of floor then MULTIPLIES
// what is under it, darker where the map says the light is blocked, soft at its edges: the bake's light is the floor's,
// and a shadow is what the beam takes out of it. Only a page with a cast shaft carries this code.
// (`lift`: the patch a few centimetres over the floor; the page's depth is logarithmic, written per pixel, so no polygon
// offset reaches it)
const CAST = Object.freeze({ size: 1024, bias: 0.06, dark: 0.62, lift: 0.05 });
export function shaftsScript(list) {
  const cast = list.some((sh) => sh.cast);
  return `
// --- shafts: a great window's light through the air, to its pool on the floor ---
(function () {
  const S = ${safeJson(list)};
  // the soft edge: a gradient across each side, clear at its edges, full in its middle
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4;
  const cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.25, 'rgba(255,255,255,1)'); gr.addColorStop(0.75, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 64, 4);
  const edge = new THREE.CanvasTexture(cv);
  const clock = () => (window.__mojClock != null ? window.__mojClock : performance.now()) / 1000;
  const mats = [];${cast ? castScript() : ''}
  for (const sh of S) {
    const A = sh.a, B = sh.b, C = sh.color, far = 0.12, pos = [], uv = [], col = [];
    // the four sides of the frustum: each a quad from an edge of the opening to the same edge of the floor patch, its
    // window end the light's colour and its floor end a little of it
    for (let k = 0; k < 4; k++) {
      const a0 = A[k], a1 = A[(k + 1) % 4], b0 = B[k], b1 = B[(k + 1) % 4];
      pos.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      const w = C, f = [C[0] * far, C[1] * far, C[2] * far];
      col.push(...w, ...w, ...f, ...w, ...f, ...f);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshBasicMaterial({ map: edge, vertexColors: true, transparent: true, opacity: sh.alpha, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true });
    // (light in the air, never footing: the ground's probe takes no ray off it, controllable/ground-index.js)
    const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3; mesh.frustumCulled = false; mesh.raycast = function () {}; scene.add(mesh);
    mats.push({ mat, a: sh.alpha });${cast ? `
    if (sh.cast) castShaft(sh);` : ''}
  }
  (function tick() { const t = clock(); for (const M of mats) M.mat.opacity = M.a * (0.9 + 0.1 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1.3)); requestAnimationFrame(tick); })();
})();
`;
}

// the cast shaft's depth map and its patch of floor (CAST above), emitted inside the shafts' closure
function castScript() {
  return `
  // (a cast shaft: its fall's depth map, drawn just before its patch is, and the patch that darkens the floor under it)
  const CAST = ${JSON.stringify(CAST)};
  const castShaft = (sh) => {
    const V = (p) => new THREE.Vector3(p[0], p[1], p[2]), A = sh.a.map(V), B = sh.b.map(V);
    // the fall (into the room and down), the opening's up, and the wall's normal into the room
    const fall = B[0].clone().sub(A[0]).normalize(), up = A[3].clone().sub(A[0]).normalize();
    const into = fall.clone().addScaledVector(up, -fall.dot(up)).normalize();
    const cA = A.reduce((c, p) => c.add(p), new THREE.Vector3()).multiplyScalar(0.25);
    const run = Math.max(...A.map((p, k) => p.distanceTo(B[k]))), back = 4;
    const cam = new THREE.OrthographicCamera();
    cam.up.copy(up); cam.position.copy(cA).addScaledVector(fall, -back); cam.lookAt(cA.clone().add(fall)); cam.updateMatrixWorld();
    // (its box: the opening and its patch seen down the fall, a little over, so the beam's edge is inside it)
    const inv = cam.matrixWorldInverse, box = new THREE.Box2();
    for (const p of [...A, ...B]) { const q = p.clone().applyMatrix4(inv); box.expandByPoint(new THREE.Vector2(q.x, q.y)); }
    box.expandByScalar(0.5);
    Object.assign(cam, { left: box.min.x, right: box.max.x, bottom: box.min.y, top: box.max.y, near: 0.05, far: back + run + 4 });
    cam.updateProjectionMatrix();
    const rt = new THREE.WebGLRenderTarget(CAST.size, CAST.size, { depthBuffer: true });
    rt.depthTexture = new THREE.DepthTexture(CAST.size, CAST.size); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
    // (drawn as depth alone, and only what is on the room's side of the wall's face)
    const wallCut = new THREE.Plane(into.clone(), -(into.dot(A[0]) + 0.04));
    const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, clippingPlanes: [wallCut] });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.flatMap((p) => [p.x + up.x * CAST.lift, p.y + up.y * CAST.lift, p.z + up.z * CAST.lift]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uD: { value: rt.depthTexture }, uSh: { value: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }, uNF: { value: new THREE.Vector2(cam.near, cam.far) }, uTx: { value: 1 / CAST.size }, uBias: { value: CAST.bias }, uK: { value: CAST.dark } },
      vertexShader: '#include <common>\\n#include <logdepthbuf_pars_vertex>\\nuniform mat4 uSh;\\nvarying vec4 vS;\\nvarying vec2 vUv;\\nvoid main() {\\n  vec4 w = modelMatrix * vec4( position, 1.0 );\\n  vS = uSh * w; vUv = uv;\\n  gl_Position = projectionMatrix * viewMatrix * w;\\n  #include <logdepthbuf_vertex>\\n}',
      fragmentShader: '#include <common>\\n#include <logdepthbuf_pars_fragment>\\nuniform sampler2D uD;\\nuniform vec2 uNF;\\nuniform float uTx;\\nuniform float uBias;\\nuniform float uK;\\nvarying vec4 vS;\\nvarying vec2 vUv;\\nfloat lin( float z ) { return uNF.x + z * ( uNF.y - uNF.x ); }\\nvoid main() {\\n  #include <logdepthbuf_fragment>\\n  vec3 p = vS.xyz / vS.w * 0.5 + 0.5;\\n  float me = lin( p.z ) - uBias, sh = 0.0;\\n  for ( int i = -1; i <= 1; i++ ) for ( int j = -1; j <= 1; j++ ) sh += me > lin( texture2D( uD, p.xy + vec2( float( i ), float( j ) ) * uTx ).r ) ? 1.0 : 0.0;\\n  float e = smoothstep( 0.0, 0.18, vUv.x ) * smoothstep( 0.0, 0.18, 1.0 - vUv.x ) * smoothstep( 0.0, 0.1, vUv.y ) * smoothstep( 0.0, 0.1, 1.0 - vUv.y );\\n  gl_FragColor = vec4( vec3( 1.0 - uK * ( sh / 9.0 ) * e ), 1.0 );\\n}',
      transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    });
    const pool = new THREE.Mesh(g, mat); pool.renderOrder = 2; pool.frustumCulled = false; pool.raycast = function () {};
    const hidden = [];
    // (the map drawn just before the patch: its own render into the map, the patch, the glows and the air left out)
    pool.onBeforeRender = (r, sc) => {
      if (pool.__drawing) return;
      pool.__drawing = true;
      sc.traverseVisible((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && (o === pool || !o.isMesh || [].concat(o.material).some((m) => !m || m.transparent || m.blending !== THREE.NormalBlending))) hidden.push(o); });
      for (const o of hidden) o.visible = false;
      const was = { rt: r.getRenderTarget(), ov: sc.overrideMaterial, au: r.shadowMap.autoUpdate, nu: r.shadowMap.needsUpdate, ac: r.autoClear, lc: r.localClippingEnabled };
      r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.autoClear = true; r.localClippingEnabled = true;
      sc.overrideMaterial = depthMat;
      r.setRenderTarget(rt); r.render(sc, cam);
      sc.overrideMaterial = was.ov; r.shadowMap.autoUpdate = was.au; r.shadowMap.needsUpdate = was.nu; r.autoClear = was.ac; r.localClippingEnabled = was.lc;
      r.setRenderTarget(was.rt);
      for (const o of hidden) o.visible = true;
      hidden.length = 0;
      pool.__drawing = false;
    };
    scene.add(pool);
    (window.__mojShafts = window.__mojShafts || { cast: [] }).cast.push({ cam, rt, pool });
  };`;
}
