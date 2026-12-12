// GALAXY CRUSH SEEN (worlds/controllable/crush.js, Galaxy Boy's chest armor's super): a BLACK HOLE opens on the hero while
// it plays, he floating at its heart, and bursts at its beat, the nuke that strikes every foe on the screen. Read off the
// world each frame (`e.crush`: on, t, burst, at), so what is seen keeps the runtime's time:
//   • the GROWTH (0 → beat): the hole opens behind him from the camera's side (he a silhouette before it): its EVENT
//     HORIZON a black disc, a hot PHOTON RING at its edge, an ACCRETION DISK swirling round it tilted toward the camera,
//     the STARS of the screen streaking in and spiralling down into it, and a DARKNESS closing in round it
//   • the BURST (the beat): a white flash, a violet SHOCKWAVE racing out across the screen, the hole at its largest
//   • the COLLAPSE (beat → end): the hole falling in on itself, the disk spun down, the stars gone
// Emitted only into a page whose world has a body whose rule carries `crush`: every other page keeps every byte.

/** The black hole's look: its horizon's radius at the burst (m), the disk out to `disk` × it, its colours, the stars
 *  drawn in (`stars`, from `from` m out), the darkness `dark` × the horizon, the shockwave's reach (m) and life (s). */
export const CRUSH_LOOK = Object.freeze({ r: 1.25, disk: 3.1, back: 1.6, hot: '#fff4e0', ring: '#d9c8ff', glow: '#9b7bff', outer: '#ff8a4a',
  stars: 160, from: 11, dark: 5, wave: 22, waveLife: 0.55, flash: 0.1, flashA: 0.6 });

/** The page's script (its source): one shared black hole, shown while a body's Crush plays. */
export function crushViewScript(L = CRUSH_LOOK) {
  return `// GALAXY CRUSH SEEN (crush-view.js): a black hole while a hero's Crush plays, bursting at its beat
(function __crushView() {
  const L = ${JSON.stringify(L)};
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const add = (m, o) => { m.frustumCulled = false; m.raycast = function () {}; m.renderOrder = o; g.add(m); return m; };
  const quad = new THREE.PlaneGeometry(2, 2);
  // (each pass writes the page's logarithmic depth, as its other shaders do, so the hero stands before the hole)
  const LD = '#include <common>\\n#include <logdepthbuf_pars_vertex>\\n', LF = '#include <common>\\n#include <logdepthbuf_pars_fragment>\\n';
  const glsl = (frag, uni, more) => new THREE.ShaderMaterial(Object.assign({ uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: LD + 'varying vec2 vQ;\\nvoid main() { vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\\n#include <logdepthbuf_vertex>\\n}',
    fragmentShader: LF + frag.replace('void main() {', 'void main() {\\n#include <logdepthbuf_fragment>\\n') }, more || {}));
  const C3 = (h) => new THREE.Color(h);
  // the DARKNESS round it: a black falloff over the world behind and round the hole (the light it takes)
  const dark = add(new THREE.Mesh(quad, glsl('uniform float uA;\\nvarying vec2 vQ;\\nvoid main() { float d = length(vQ); gl_FragColor = vec4(0.0, 0.0, 0.02, uA * (1.0 - smoothstep(0.15, 1.0, d))); }', { uA: { value: 0 } })), 1);
  // the ACCRETION DISK: banded and swirling, white-hot within, violet and ember toward its edge, its inner side cut by the horizon
  const disk = add(new THREE.Mesh(quad, glsl('uniform float uT, uA, uIn;\\nuniform vec3 uHot, uGlow, uOut;\\nvarying vec2 vQ;\\n'
    + 'float h(float x) { return fract(sin(x * 91.17) * 43758.5); }\\n'
    + 'void main() { float r = length(vQ), a = atan(vQ.y, vQ.x); if (r > 1.0 || r < uIn) discard; float q = (r - uIn) / (1.0 - uIn);\\n'
    + '  float sw = a + 6.0 * (1.0 - q) * (1.0 - q) - uT * (3.0 + 5.0 * (1.0 - q));\\n'
    + '  float band = 0.55 + 0.45 * sin(sw * 3.0 + q * 18.0) * sin(sw * 7.0 - q * 9.0 + 1.3);\\n'
    + '  vec3 c = mix(uHot, uGlow, smoothstep(0.0, 0.45, q)); c = mix(c, uOut, smoothstep(0.45, 1.0, q));\\n'
    + '  float al = band * (1.0 - smoothstep(0.7, 1.0, q)) * smoothstep(0.0, 0.06, q);\\n'
    + '  gl_FragColor = vec4(c * (1.4 - q), al * uA); }', { uT: { value: 0 }, uA: { value: 0 }, uIn: { value: 0.32 }, uHot: { value: C3(L.hot) }, uGlow: { value: C3(L.glow) }, uOut: { value: C3(L.outer) } }, { blending: THREE.AdditiveBlending })), 2);
  // the EVENT HORIZON: black, and the PHOTON RING hugging it, a thin hot line with its glow
  const hole = add(new THREE.Mesh(quad, glsl('uniform float uA;\\nvarying vec2 vQ;\\nvoid main() { float d = length(vQ); if (d > 1.0) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, uA * smoothstep(1.0, 0.94, d)); }', { uA: { value: 0 } })), 3);
  const ring = add(new THREE.Mesh(quad, glsl('uniform float uA, uT;\\nuniform vec3 uRing, uGlow;\\nvarying vec2 vQ;\\nvoid main() { float d = length(vQ), a = atan(vQ.y, vQ.x);\\n'
    + '  float line = exp(-pow((d - 0.5) / 0.018, 2.0)), glow = exp(-pow((d - 0.5) / 0.09, 2.0)) * 0.55, beam = 0.75 + 0.25 * sin(a * 2.0 - uT * 4.0);\\n'
    + '  gl_FragColor = vec4(mix(uGlow, uRing, line) * (line * 1.6 + glow) * beam, (line + glow) * uA); }', { uA: { value: 0 }, uT: { value: 0 }, uRing: { value: C3(L.ring) }, uGlow: { value: C3(L.glow) } }, { blending: THREE.AdditiveBlending })), 4);
  // the SHOCKWAVE at the burst: a violet ring racing out across the screen, and the white FLASH
  const wave = add(new THREE.Mesh(quad, glsl('uniform float uA;\\nuniform vec3 uGlow;\\nvarying vec2 vQ;\\nvoid main() { float d = length(vQ); float w = exp(-pow((d - 0.92) / 0.05, 2.0)) + 0.25 * exp(-pow((d - 0.8) / 0.12, 2.0));\\n'
    + '  gl_FragColor = vec4(mix(uGlow, vec3(1.0), 0.35) * w, w * uA); }', { uA: { value: 0 }, uGlow: { value: C3(L.glow) } }, { blending: THREE.AdditiveBlending })), 5);
  const flash = add(new THREE.Mesh(quad, glsl('uniform float uA;\\nvoid main() { gl_FragColor = vec4(1.0, 0.97, 1.0, uA); }', { uA: { value: 0 } }, { depthTest: false })), 6);
  // the STARS drawn in: each from its own place round the hole (fixed dice, no Math.random), spiralling down into it
  const N = L.stars, seed = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const sp = new Float32Array(N * 3), sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xe8e6ff, size: 0.14, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })), 3);
  const cam = new THREE.Vector3(), at = new THREE.Vector3(), toCam = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
  const ease = (x) => x * x * (3 - 2 * x);
  function show(e) {
    const C = e.crush, R = e.rule.crush, secs = Math.max(0.2, R.seconds || 1.6), beat = Math.max(0.05, Math.min(0.95, R.beat || 0.45)) * secs, t = C.t;
    // (where: behind him from the camera's side, at his middle, so he stands before it)
    camera.getWorldPosition(cam); at.set(C.at[0], C.at[1], C.at[2] + Math.max(0.9, L.r + 0.2)); toCam.copy(cam).sub(at).normalize();
    at.addScaledVector(toCam, -L.back);
    up.set(0, 0, 1); rt.crossVectors(up, toCam).normalize(); up.crossVectors(toCam, rt).normalize();
    // (how big: open to the burst, held a breath, then fallen in)
    const grow = t < beat ? ease(Math.min(1, t / beat)) : t < beat + 0.15 ? 1 : Math.max(0, 1 - ease(Math.min(1, (t - beat - 0.15) / Math.max(0.05, secs - beat - 0.15))));
    const r = L.r * (0.08 + 0.92 * grow), face = (m, s) => { m.position.copy(at); m.quaternion.copy(camera.quaternion); m.scale.setScalar(s); };
    face(dark, r * L.dark); dark.material.uniforms.uA.value = 0.82 * grow;
    // The saber pilot uses the shared vignette, but her cuts replace the singularity.
    const astral = !!(e.rule.starSaber && typeof __combat !== 'undefined' && __combat.power);
    hole.visible = ring.visible = disk.visible = stars.visible = !astral;
    face(hole, r); hole.material.uniforms.uA.value = Math.min(1, grow * 3);
    face(ring, r * 2.02); ring.material.uniforms.uA.value = grow; ring.material.uniforms.uT.value = t;
    // (the disk tilted toward the camera, its far side up over the hole)
    disk.position.copy(at); disk.quaternion.copy(camera.quaternion); disk.rotateX(-1.15); disk.rotateZ(t * 0.6); disk.scale.setScalar(r * L.disk);
    disk.material.uniforms.uA.value = grow; disk.material.uniforms.uT.value = t; disk.material.uniforms.uIn.value = 1 / L.disk;
    // (the stars: in from their places, faster as they near, gone into the horizon; only while it draws)
    const pull = t < beat ? t / beat : 1;
    for (let i = 0; i < N; i++) {
      const a0 = seed(i, 1) * Math.PI * 2, d0 = L.from * (0.35 + 0.65 * seed(i, 2)), ph = (seed(i, 3) + pull * (1.2 + seed(i, 4))) % 1;
      const d = Math.max(r * 0.95, d0 * Math.pow(1 - ph, 1.6)), a = a0 + 2.6 * ph * ph + t * 0.8;
      tmp.copy(at).addScaledVector(rt, Math.cos(a) * d).addScaledVector(up, Math.sin(a) * d * 0.8);
      sp[i * 3] = tmp.x; sp[i * 3 + 1] = tmp.y; sp[i * 3 + 2] = tmp.z;
    }
    sGeo.attributes.position.needsUpdate = true; stars.material.opacity = t < beat ? 0.9 * Math.min(1, t / 0.2) : Math.max(0, 0.9 * (1 - (t - beat) / 0.2));
    // (the burst: the shockwave out from the hole, the flash over the screen)
    const b = t - beat, wl = L.waveLife;
    wave.visible = !astral && b >= 0 && b < wl; if (wave.visible) { face(wave, 0.5 + L.wave * ease(b / wl)); wave.material.uniforms.uA.value = 1 - b / wl; }
    flash.visible = b >= 0 && b < L.flash; if (flash.visible) { flash.position.copy(cam).addScaledVector(toCam, -0.5); flash.quaternion.copy(camera.quaternion); flash.scale.setScalar(4); flash.material.uniforms.uA.value = (astral ? 0.18 : L.flashA) * (1 - b / L.flash); }
    // (the grade's moment where the page grades: the edges darkened toward the hole as it draws, an inverted flash at the burst)
    if (window.__mojGrade && window.__mojGrade.moment) window.__mojGrade.moment({ vignette: 0.8, zoom: 0.25 }, 0.9 * grow, [at.x, at.y, at.z]);
  }
  let showing = false;
  function tick() {
    const e = (__world.entities || []).find((x) => x && x.crush && x.crush.on && x.rule && x.rule.crush);
    g.visible = !!e;
    if (e) { show(e); showing = true; }
    else if (showing) { showing = false; if (window.__mojGrade && window.__mojGrade.moment) window.__mojGrade.moment(null); }
  }
  window.__mojCrush = { tick };
  (function loop() { requestAnimationFrame(loop); tick(); })();
})();
`;
}
