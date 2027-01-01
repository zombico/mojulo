/**
 * versus arena (the World page's fight) — the fight drawn on a scapeshift arena in 3D (inlined as text by
 * scene/channels/versus.js inside one block, never imported). Under a fight's register it also turns on the page
 * renderer's shadows (`renderer.shadowMap`), for the rig's key to cast them.
 *
 * The pure modules and the runtime (versus-runtime.client.js) come first in the block; `VERSUS_ARENA` (the plane,
 * the walls, the roster, the rules, the level wire's names) is injected. From the page it uses only what a channel
 * may: `THREE`, `scene`, `camera`, `controls`, `wrap`, and `__ctrlOwnsCamera` (it owns the camera from the start).
 *
 * The fight's plane is the arena's: sim x (mm) is world x / 1000 about the room's middle, sim y the height off the
 * floor, all at the plane's y. Every body is the fighter in 3D (versus-figure.js): the vajra's skeleton posed from the
 * sim's figure, bladed toward the camera with the lead on the far side, turning into its strikes, its side view the
 * sim's own. A stick fighter is drawn on it as solid limbs (a fill and a black hull for the ink, a joint ball at each
 * bend, the far side darker). The camera stands square to the
 * plane on the open side, keeps both fighters in frame (closer as they close in) and stops at the walls. Health,
 * timer, banners, sparks and fireballs are the runtime's overlay, on a canvas over the picture.
 *
 * A character made with create_character (its `character` ref, its body in `VERSUS_ARENA.bodies`) fights in its own
 * body: its rig's rigid parts on its own skeleton, each riding its segment of the figure, relit by the arena's key as
 * it turns (the pack's baked rest light taken back out) and inked.
 * One the arena has no body for (a game's roster grown since the arena was made) is the stick figure.
 *
 * As a level: hosted in a versus game's frame it posts READY, fights the picks INIT brings (fighters as recipes,
 * names, colours, schemes, mode), and posts OUTCOME at the end (its result for player 1; quitting from pause is an
 * abort). On its own it fights the arena's first two fighters, player 1 against the CPU, and offers another.
 */

/* global VERSUS_ARENA, castKit, THREE, scene, camera, controls, wrap, renderer, makeFightFx, FX_SKINS, compileFighter, rigJoints, weaponLine, RT, VS_DUMMY,
   figureBase, characterBase, figurePose, figureSegments, segmentOf, decodeF32, decodeU8, installVersusInput, hostedRules, menuInput, endInputFrame, newMatch, stepMatch, poseOf, drawnPose, drawEffects, drawHud, vsText, vsOutlined, pushBox, moveList, signedFrames, manaUi, VERSUS_LAB */

const AV = VERSUS_ARENA;
const hosted = window.parent !== window;
// THE LANE (versus-lane.js): where the level says the fight runs. Everything the fight draws lives in the lane's own
// frame, a group set at the lane's centre on its floor and turned by its heading: the sim's x along the lane, the far
// side +y, the camera's side −y, heights above the lane's floor. A stored arena's lane is its plane at heading 0, so the
// group only lifts it where it always stood.
const LANE = AV.lane || { at: [0, AV.plane], heading: 0, half: AV.half, floor: AV.floor || 0 };
const HEADING = (LANE.heading * Math.PI) / 180;
const STAGE = new THREE.Group();
STAGE.position.set(LANE.at[0], LANE.at[1], LANE.floor);
STAGE.rotation.z = HEADING;
scene.add(STAGE);
STAGE.updateMatrixWorld(true);
const PLANE = 0, FLOOR = 0;

// ── the overlay and the camera ───────────────────────────────────────────────────────────────────────────────

const ov = document.createElement('canvas');
ov.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6';
wrap.appendChild(ov);
const g2 = ov.getContext('2d');
let OW = 0, OH = 0, ODPR = 1;
function fitOverlay() {
  ODPR = Math.min(2, window.devicePixelRatio || 1);
  OW = wrap.clientWidth || window.innerWidth; OH = wrap.clientHeight || window.innerHeight;
  ov.width = Math.round(OW * ODPR); ov.height = Math.round(OH * ODPR);
}
window.addEventListener('resize', fitOverlay);
fitOverlay();

controls.enabled = false;
__ctrlOwnsCamera = true;   // the page's loop leaves the camera to the fight
const VFOV = 38;
const cam = { x: 0, dist: 4.6, lift: 0 };
/** THE FIGHT'S FRAME: the camera in close, the fighters' feet near the foot of the picture (little floor between the
 * lens and the lane), the frame lifting after a jump so a body in the air stays in the picture */
const FIGHT_FRAME = Object.freeze({ feet: 0.86, near: [3.6, 6, 2.2], far: [4.6, 9, 2.8], rise: 0.6 });

// ── bodies ───────────────────────────────────────────────────────────────────────────────────────────────────

// the fighter in 3D (versus-figure.js): its nodes in the figure's frame (metres, facing +y, its right +x) placed on
// the plane, facing its foe: +y along the plane toward the foe, its right toward the camera when it faces +x
const worldOf = (p, n, out) => out.set(p.x / 1000 + p.face * n[1], PLANE - p.face * n[0], FLOOR + p.y / 1000 + n[2]);
// how far the body stands bladed: all the way on its feet, half when hit, not at all falling or down
const BLADE_OF = { fall: 0, ko: 0, down: 0, thrown: 0, rise: 0.4, hit: 0.5, burst: 0.6 };
const bladeOf = (p) => BLADE_OF[p.st] ?? 1;
const poseFigure = (base, p, F, { pose, J }) => ({
  pose,
  N: figurePose(base, J, {
    face: p.face, air: !!pose.air, blade: bladeOf(p), stance: F.stance,
    twist: pose.twist ?? 0, sway: pose.sway ?? 0, tilt: pose.tilt ?? 0, spin: pose.spin ?? 0, bank: pose.bank ?? 0, lie: !!pose.lie,
    ...(pose.hands ? { hands: pose.hands } : {}), ...(pose.feet ? { feet: pose.feet } : {}),
  }),
});

// a unit cylinder along +y with its light baked into vertex colours (the page draws unlit), and a ball
function shadedGeometry(geo) {
  const n = geo.attributes.normal, c = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const k = 0.5 + 0.5 * Math.max(0, n.getX(i) * -0.35 + n.getY(i) * 0.55 + n.getZ(i) * -0.75);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
const CYL = shadedGeometry(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2));
const BALL = shadedGeometry(new THREE.SphereGeometry(1, 14, 10));
const INK = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
// the stick figure in the round: [from, to, width] on each side (S: the figure's L or R), the trunk, the girdles
const LIMBS = [
  ['pelvisHub', 'neckHub', 1.7], ['shoulderL', 'shoulderR', 0.9], ['hipL', 'hipR', 0.9],
  ...['L', 'R'].flatMap((S) => [[`shoulder${S}`, `elbow${S}`, 1], [`elbow${S}`, `fist${S}`, 1], [`hip${S}`, `knee${S}`, 1.15], [`knee${S}`, `ankle${S}`, 1], [`ankle${S}`, `toe${S}`, 0.8]]),
];
const JOINTS = [['pelvisHub', 1.6], ...['L', 'R'].flatMap((S) => [[`shoulder${S}`, 1.2], [`elbow${S}`, 1], [`fist${S}`, 1.5], [`knee${S}`, 1.1], [`ankle${S}`, 1]])];
// the far side (the lead, versus-figure.js) in the darker shade
const farOf = (name, face) => { const S = name.slice(-1); return (S === 'L' && face > 0) || (S === 'R' && face < 0); };

function makeBody(color, F) {
  // (under the fight's register the stick figure is lit as every body is: the rig's light and its shadows)
  const coat = RIG ? bodyCoat() : null;
  const near = RIG ? RIG.material({ color }, coat) : new THREE.MeshBasicMaterial({ color, vertexColors: true });
  const far = RIG ? RIG.material({ color: new THREE.Color(color).multiplyScalar(0.55) }, coat) : new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.55), vertexColors: true });
  const group = new THREE.Group();
  const part = (geo, mat) => {
    const fill = new THREE.Mesh(geo, mat), ink = new THREE.Mesh(geo, INK);
    if (RIG) { fill.castShadow = true; fill.receiveShadow = true; }
    group.add(fill, ink);
    return { fill, ink };
  };
  const limbs = LIMBS.map(([a, b, w]) => ({ a, b, w, ...part(CYL, near) }));
  const joints = JOINTS.map(([j, w]) => ({ j, w, ...part(BALL, near) }));
  const head = part(BALL, near);
  // a weapon: one more inked cylinder, the blade's own colour, from the grip hand
  const blade = F && F.weapon ? part(CYL, new THREE.MeshBasicMaterial({ color: F.weapon.color, vertexColors: true })) : null;
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: RIG ? 0.2 : 0.32, depthWrite: false }));
  STAGE.add(group, shadow);
  return { group, limbs, joints, head, blade, shadow, near, far, base: figureBase(F.body), coat };
}

const vA = new THREE.Vector3(), vB = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), vD = new THREE.Vector3();
function cylinderAt(mesh, a, b, r) {
  vD.subVectors(b, a);
  const len = vD.length() || 0.001;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, vD.normalize());
  mesh.scale.set(r, r, len);
}
function placeBody(B, p, F, drawn) {
  const { N } = poseFigure(B.base, p, F, drawn);
  B.N = N;
  const r = F.body.limbR / 1000;
  for (const L of B.limbs) {
    worldOf(p, N[L.a], vA); worldOf(p, N[L.b], vB);
    L.fill.material = farOf(L.a, p.face) && farOf(L.b, p.face) ? B.far : B.near;
    cylinderAt(L.fill, vA, vB, r * L.w);
    cylinderAt(L.ink, vA, vB, r * L.w * 1.32);
  }
  for (const Jn of B.joints) {
    worldOf(p, N[Jn.j], vA);
    Jn.fill.material = farOf(Jn.j, p.face) ? B.far : B.near;
    for (const [mesh, k] of [[Jn.fill, 1.05], [Jn.ink, 1.32]]) { mesh.position.copy(vA); mesh.scale.setScalar(r * Jn.w * k); }
  }
  if (B.blade) {
    // the blade along the sim's line (weaponLine), from the grip hand's depth
    const L = weaponLine(drawn.J, F.weapon);
    const grip = F.weapon.grip === 'B' ? (p.face > 0 ? 'R' : 'L') : (p.face > 0 ? 'L' : 'R');
    const depth = N[`wrist${grip}`][0];
    worldOf(p, [depth, L.butt[0] / 1000, L.butt[1] / 1000], vA);
    worldOf(p, [depth, L.tip[0] / 1000, L.tip[1] / 1000], vB);
    const wr = (F.weapon.width / 1000) * 0.55;
    cylinderAt(B.blade.fill, vA, vB, wr);
    cylinderAt(B.blade.ink, vA, vB, wr * 1.6);
  }
  // the head: a ball between the head's base and top
  worldOf(p, N.headBase, vA); worldOf(p, N.headTop, vB);
  vA.add(vB).multiplyScalar(0.5);
  const hr = F.body.head / 1000;
  B.head.fill.position.copy(vA); B.head.fill.scale.setScalar(hr);
  B.head.ink.position.copy(vA); B.head.ink.scale.setScalar(hr * 1.12);
  B.shadow.position.set(p.x / 1000, PLANE, FLOOR + 0.01);
  B.shadow.scale.setScalar((F.body.bodyR / 1000) * (RIG ? 1.25 : 1.8) * Math.max(0.4, 1 - p.y / 1600));
}

// a character's own body: one mesh per bone part riding its segment of the figure (versus-figure.js), relit by the
// world's key as it turns (the rest light the pack baked in, taken back out by the face's rest normal) and inked
const SKINS = {};
function skinOf(ref) {
  const pack = ref && AV.bodies && AV.bodies[ref];
  if (!pack) return null;
  // (a posed body rides the figure's segments; a played one samples its clips, and rides the segments where it has no
  // clip for what the fight is doing: its hands, the fingers' and the wrist's, kept as its guard holds them)
  return SKINS[ref] || (SKINS[ref] = { pack, base: characterBase(pack.bones, { chest: pack.chest }), seg: pack.bones.map((b) => segmentOf(b.id)), ...(pack.played ? { hand: pack.bones.map((b) => /^foreArm[LR]$/.test(segmentOf(b.id)) && !/^(foreArm|elbowFold)[LR]?$/.test(b.id)) } : {}) });
}
const REST_KEY = new THREE.Vector3(0.35, -0.55, 0.75).normalize();     // the pack's baked light (station-loft-rig.js)
// the arena's: from the camera's side, above (the lane's frame turned into the world's: the shader's normals are world)
const WORLD_KEY = new THREE.Vector3(-0.35, -0.6, 0.72).normalize().applyAxisAngle(new THREE.Vector3(0, 0, 1), HEADING);
const INK_WIDTH = 0.011;
// smooth normals over a triangle soup (corners at one place share theirs)
function smoothNormals(pos) {
  const acc = new Map(), n = new Float32Array(pos.length), key = (i) => `${Math.round(pos[i] * 2e4)},${Math.round(pos[i + 1] * 2e4)},${Math.round(pos[i + 2] * 2e4)}`;
  for (let i = 0; i < pos.length; i += 9) {
    const ax = pos[i + 3] - pos[i], ay = pos[i + 4] - pos[i + 1], az = pos[i + 5] - pos[i + 2];
    const bx = pos[i + 6] - pos[i], by = pos[i + 7] - pos[i + 1], bz = pos[i + 8] - pos[i + 2];
    const f = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    for (let k = 0; k < 9; k += 3) { const kk = key(i + k), v = acc.get(kk) || [0, 0, 0]; v[0] += f[0]; v[1] += f[1]; v[2] += f[2]; acc.set(kk, v); }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const v = acc.get(key(i)), l = Math.hypot(v[0], v[1], v[2]) || 1;
    n[i] = v[0] / l; n[i + 1] = v[1] / l; n[i + 2] = v[2] / l;
  }
  return n;
}
function litMaterial() {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uKey = { value: WORLD_KEY };
    sh.vertexShader = 'attribute float restShade;\nuniform vec3 uKey;\nvarying float vRelight;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n  vec3 wn = normalize(mat3(modelMatrix) * normal);\n  vRelight = (0.55 + 0.45 * max(0.0, dot(wn, uKey))) / max(0.4, restShade);');
    sh.fragmentShader = 'varying float vRelight;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vRelight;');
  };
  return mat;
}
function inkMaterial() {
  const mat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n  transformed += normalize(normal) * ${INK_WIDTH.toFixed(4)};`);
  };
  return mat;
}
/** THE TOON STEP (a played body in the character light, versus-character.js toonBody): each corner carries its lit tone
 * (the vertex colour) and its shade tone (`colorShade`), the character light's own swatches; the fragment takes the lit
 * one where the surface faces the arena's key past the step, over a narrow band so the line holds without stairs. The
 * key is the world's, so both fighters are lit from the camera's side whichever way they face */
const TOON_STEP = 0.05;
function toonMaterial(opts) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...opts });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uKey = { value: WORLD_KEY };
    sh.uniforms.uStep = { value: TOON_STEP };
    sh.vertexShader = 'attribute vec3 colorShade;\nvarying vec3 vShade;\nvarying vec3 vWorldN;\n' + sh.vertexShader.replace('#include <fog_vertex>',
      '#include <fog_vertex>\n  vShade = colorShade;\n  vWorldN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform vec3 uKey;\nuniform float uStep;\nvarying vec3 vShade;\nvarying vec3 vWorldN;\n' + sh.fragmentShader.replace('#include <color_fragment>',
      '#if defined( USE_COLOR )\n  float lit = smoothstep(uStep - 0.03, uStep + 0.03, dot(normalize(vWorldN) * (gl_FrontFacing ? 1.0 : -1.0), uKey));\n  diffuseColor.rgb *= mix(vShade, vColor.rgb, lit);\n#endif');
  };
  return mat;
}
function makeCharacter(skin) {
  // (under the fight's register a posed body is drawn its one way too, as a played one is: the rig's material over its
  // albedo, casting and taking the key's shadows, coated, no ink hull; without one, relit by its baked light and inked)
  const coat = RIG ? bodyCoat() : null;
  const group = new THREE.Group(), lit = RIG ? RIG.material({ vertexColors: true }, coat) : litMaterial(), ink = RIG ? null : inkMaterial();
  const meshes = skin.pack.parts.map((part) => {
    if (!part) return null;
    const pos = decodeF32(part.pos), nrm = smoothNormals(pos), rest = new Float32Array(pos.length / 3);
    for (let i = 0; i < rest.length; i++) rest[i] = 0.55 + 0.45 * Math.max(0, nrm[i * 3] * REST_KEY.x + nrm[i * 3 + 1] * REST_KEY.y + nrm[i * 3 + 2] * REST_KEY.z);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(decodeU8(part.col), 3, true));
    geo.setAttribute('restShade', new THREE.BufferAttribute(rest, 1));
    geo.computeBoundingSphere();
    const fill = new THREE.Mesh(geo, lit), hull = ink ? new THREE.Mesh(geo, ink) : null;
    if (RIG) { fill.castShadow = true; fill.receiveShadow = true; }
    for (const m of [fill, hull]) if (m) { m.matrixAutoUpdate = false; m.frustumCulled = false; group.add(m); }   // matrices change every frame
    return { fill, hull };
  });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: RIG ? 0.2 : 0.32, depthWrite: false }));
  STAGE.add(group, shadow);
  return { group, shadow, skin, meshes, coat };
}
const M4 = new THREE.Matrix4();
function placeCharacter(B, p, F, drawn) {
  const { N } = poseFigure(B.skin.base, p, F, drawn);
  B.N = N;
  const S = figureSegments(B.skin.base, N);
  // the figure faces +y in its own frame: turned to face its foe along the plane, its feet on the fight's ground
  B.group.position.set(p.x / 1000, PLANE, FLOOR + p.y / 1000);
  B.group.rotation.set(0, 0, p.face > 0 ? -Math.PI / 2 : Math.PI / 2);
  for (let i = 0; i < B.meshes.length; i++) {
    const m = B.meshes[i];
    if (!m) continue;
    // v' = R (v − from) + at
    const { R, from, at } = S[B.skin.seg[i]];
    const tx = at[0] - (R[0][0] * from[0] + R[0][1] * from[1] + R[0][2] * from[2]);
    const ty = at[1] - (R[1][0] * from[0] + R[1][1] * from[1] + R[1][2] * from[2]);
    const tz = at[2] - (R[2][0] * from[0] + R[2][1] * from[1] + R[2][2] * from[2]);
    M4.set(R[0][0], R[0][1], R[0][2], tx, R[1][0], R[1][1], R[1][2], ty, R[2][0], R[2][1], R[2][2], tz, 0, 0, 0, 1);
    m.fill.matrix.copy(M4); if (m.hull) m.hull.matrix.copy(M4);
  }
  B.shadow.position.set(p.x / 1000, PLANE, FLOOR + 0.01);
  B.shadow.scale.setScalar((F.body.bodyR / 1000) * (RIG ? 1.25 : 1.8) * Math.max(0.4, 1 - p.y / 1600));
}

// ── a character PLAYED in its own body (versus-character.js `played`: a fighter throwing its own strikes) ───────────
// One skinned mesh of its parts, bound at the rest, its painted skin over it, as the World page plays a hero; each
// frame its bones are set from its own clips at the moment the sim's state names (playedClip), so what lands is the
// clip the character was made with, timed by the fight's frame data.
/** THE FIGHT'S LOOK (its `register`, one a game, versus-levels.js FIGHT_REGISTERS): every body drawn the one way,
 * under one light that casts its shadows, so the form reads on every frame.
 *   - 'western': lit, as an engine lights it (its albedo, its relief, its roughness), the shadows soft
 *   - 'anime': cel, three tones stepped from the same light, the shadows stepped with them and the shade cool
 * The rig is the CAST RIG (color-theorist/cast-rig.js, with no cube its card: these numbers): a warm KEY from the
 * camera's side and above (the level's own sun where it bakes one, a greybox's, so the room and the bodies share it)
 * that casts: onto the floor (a shadow catcher over the lane's floor) and across the body itself (an arm over the
 * chest); a sky over a dark ground with the low cool fill in it, and a RIM that cuts the figure from the room, both in
 * the body's own shader (scene/channels/cast-rig.js) and none of them a light. The key follows the fight along the
 * lane, its shadow's box tight round the fighters. An arena made before the register carries none and lights its
 * bodies as it always did. */
const REGISTER = AV.register === 'anime' || AV.register === 'western' ? AV.register : null;
const KEY_TO = new THREE.Vector3(), KEY_DIR = new THREE.Vector3();
function fightRig(register) {
  const toon = register === 'anime';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = toon ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const g = new THREE.Group();
  // (the key's direction in the lane's frame: the level's sun, turned out of the world's, else the camera's side above)
  if (AV.sun) KEY_DIR.set(AV.sun[0], AV.sun[1], AV.sun[2]).normalize().applyAxisAngle(new THREE.Vector3(0, 0, 1), -HEADING);
  else KEY_DIR.set(-0.35, -0.6, 0.72).normalize();
  // THE CAST RIG (color-theorist/cast-rig.js, the arena's `cast`; the kit: scene/channels/cast-rig.js): the key is the
  // one light, its colour and level the rig's; the sky over the ground and the rim are in each body's own shader, so
  // they light nothing but the bodies. The room is painted and unlit, so the key lights the bodies alone
  const CAST = AV.cast, CU = castKit.uniforms(CAST), kl = CAST.key.linear, km = Math.max(kl[0], kl[1], kl[2], 1e-9);
  const key = new THREE.DirectionalLight(new THREE.Color().setRGB(kl[0] / km, kl[1] / km, kl[2] / km, THREE.LinearSRGBColorSpace), Math.PI * km);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera; sc.left = -3.6; sc.right = 3.6; sc.top = 3.6; sc.bottom = -3.6; sc.near = 0.5; sc.far = 24;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  if (!toon) key.shadow.radius = 3;
  g.add(key, key.target);
  // the floor takes the key's shadow (the room's own surfaces are baked): a catcher a hair over the lane's floor
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(2 * LANE.half + 12, 14), new THREE.ShadowMaterial({ color: toon ? 0x1c1830 : 0x000000, opacity: toon ? 0.6 : 0.55 }));
  catcher.position.set(0, 1, 0.004); catcher.receiveShadow = true; catcher.renderOrder = 1;
  g.add(catcher);
  STAGE.add(g);
  // (the cel's three tones: the shadow side, the turn, the light; nearest, so they step)
  const ramp = toon ? castKit.ramp(CAST.bands) : null;
  return {
    toon, ramp, key,
    // the key and its shadow's box over the fight's middle
    follow(x) { KEY_TO.set(x, 0, 1); key.target.position.copy(KEY_TO); key.position.copy(KEY_TO).addScaledVector(KEY_DIR, 10); },
    // a body's surface in the register, coated by its `coat` (bodyCoat: the body's own uniforms) when it has one, the
    // rig laid over both
    material(o, coat) {
      const m = toon ? new THREE.MeshToonMaterial({ side: THREE.DoubleSide, gradientMap: ramp, ...o })
        : new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62, metalness: 0, ...o });
      if (coat) coatMaterial(m, coat, toon);
      return castKit.patch(m, CU, { register, surface: 'paint' });
    },
  };
}
/** THE COAT: light laid on the figure itself, a fresnel rim on its own surface (as a status look's coat is,
 * playscape/elements), the whole figure or a portion of it: no shape drawn over it. Two coats a body:
 *   - its ELEMENT's (versus-fx.js), gathered round the limbs that carry it (up to four points, `uElReach` metres),
 *     flickering at its own rate, flaring as the limb strikes
 *   - a BLOW's, on the body it lands on: round where it landed (`uHitReach`), or the whole figure (reach 0), fading
 * A dark coat (a void, a spark) darkens what it coats, its colour only at the very rim. The cel register steps the
 * rim in bands. */
function bodyCoat() {
  const v3 = () => ({ value: new THREE.Vector3(0, 0, -99) });
  return {
    uElCol: { value: new THREE.Color(0, 0, 0) }, uElK: { value: 0 }, uElReach: { value: 0.25 }, uElHz: { value: 8 }, uElDark: { value: 0 },
    uElPts: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, -99)) },
    uHitCol: { value: new THREE.Color(0, 0, 0) }, uHitK: { value: 0 }, uHitReach: { value: 0 }, uHitDark: { value: 0 }, uHitAt: v3(),
    uCoatTime: { value: 0 },
  };
}
function coatMaterial(m, coat, toon) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, coat);
    sh.vertexShader = 'varying vec3 vCoatW;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  vCoatW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vCoatW;
uniform vec3 uElCol, uHitCol, uHitAt; uniform vec3 uElPts[4];
uniform float uElK, uElReach, uElHz, uElDark, uHitK, uHitReach, uHitDark, uCoatTime;
` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {
    float facing = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
    float fres = pow(1.0 - facing, 2.2), edge = pow(1.0 - facing, 5.0);
    ${toon ? 'fres = step(0.42, fres) * 0.55 + step(0.7, fres) * 0.45; edge = step(0.6, edge);' : ''}
    float near = 0.0;
    for (int i = 0; i < 4; i++) near = max(near, 1.0 - smoothstep(uElReach * 0.3, uElReach, distance(vCoatW, uElPts[i])));
    float flick = 0.72 + 0.28 * sin(uCoatTime * uElHz + vCoatW.z * 11.0) * sin(uCoatTime * uElHz * 0.61 + vCoatW.x * 9.0);
    float hit = uHitReach > 0.0 ? 1.0 - smoothstep(uHitReach * 0.3, uHitReach, distance(vCoatW, uHitAt)) : 1.0;
    float el = uElK * near * flick, bl = uHitK * hit;
    // (a dark coat darkens what it coats, its colour at the very rim; a bright one lights the rim)
    diffuseColor.rgb *= 1.0 - clamp(uElDark * el * (0.35 + fres) + uHitDark * bl * (0.4 + fres), 0.0, 0.85);
    totalEmissiveRadiance += uElCol * el * mix(fres, edge, uElDark) + uHitCol * bl * mix(fres, edge * 1.5, uHitDark);
  }`);
  };
  m.customProgramCacheKey = () => (toon ? 'fight-coat-cel' : 'fight-coat');
}
const RIG = REGISTER ? fightRig(REGISTER) : null;
if (RIG) RIG.follow(0);
// THE FIGHT'S EFFECTS (versus-fx.client.js), drawn in the round under a register: what happens told apart at a glance,
// the elements on the limbs that carry them; the overlay keeps its words
const FX = RIG ? makeFightFx({ stage: STAGE, skin: FX_SKINS[REGISTER], wrap, sparkStop: (AV.rules && AV.rules.sparkStop) || 14 }) : null;
/** where a body's fists and feet are this frame (the lane's frame), whatever draws it: the stick figure's nodes, a
 * posed character's, a played one's bones (its hands' and its toes' middles) */
const FX_V = new THREE.Vector3();
function limbPoints(B, p) {
  const out = {};
  if (B.played) {
    const pack = B.skin.pack;
    if (!B.ends) {
      const find = (...ids) => ids.map((id) => pack.bones.findIndex((b) => b.id === id)).find((i) => i >= 0);
      B.ends = { fistL: find('handL'), fistR: find('handR'), footL: find('toesL', 'footL'), footR: find('toesR', 'footR') };
    }
    B.group.updateMatrix();
    for (const [k, bi] of Object.entries(B.ends)) {
      if (bi === undefined) continue;
      const b = pack.bones[bi];
      out[k] = new THREE.Vector3((b.head[0] + b.tail[0]) / 2, (b.head[1] + b.tail[1]) / 2, (b.head[2] + b.tail[2]) / 2).applyMatrix4(B.bones[bi].matrix).applyMatrix4(B.group.matrix);
    }
  } else if (B.N) {
    const N = B.N, from = { fistL: N.fistL, fistR: N.fistR, footL: N.toeL, footR: N.toeR };
    if (B.skin) { B.group.updateMatrix(); for (const [k, v] of Object.entries(from)) if (v) out[k] = new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(B.group.matrix); }
    else for (const [k, v] of Object.entries(from)) if (v) out[k] = worldOf(p, v, new THREE.Vector3());
  }
  return out;
}
const FX_LIMB_WORD = { fist: 'fist', toe: 'foot', ankle: 'foot' };
/** what an effect needs of a body: its coat, its element and its limbs' points (the coat gathers round them), the limb
 * striking now (about its active frames) */
function limbsOf(B, p, F) {
  if (!B.coat) return null;
  const points = F.element ? limbPoints(B, p) : {};
  let striking = null;
  if (p.mv) {
    const m = F.moves[p.mv], word = m && FX_LIMB_WORD[m.limb.replace(/[FB]$/, '')];
    if (word && p.mf >= m.startup - 1 && p.mf < m.startup + m.active + 2) striking = `${word}${(m.limb.endsWith('F') ? p.face > 0 : p.face < 0) ? 'L' : 'R'}`;
  }
  return { points, element: F.element ?? null, striking, coat: B.coat, toWorld: (v) => STAGE.localToWorld(v.clone()) };
}
/** THE FIGHTERS' LIGHTS (a lit body's, once): a warm key from the camera's side above, a cool fill from the other, a rim
 * from behind and a sky over the floor, as the hero's own viewer lights it. The room's surfaces are baked, so only the
 * fighters (and a set's lit pieces) take them */
let LIT = null;
function fighterLights() {
  if (RIG) return null;
  if (LIT) return LIT;
  LIT = new THREE.Group();
  const key = new THREE.DirectionalLight(0xfff1e0, 1.7), fill = new THREE.DirectionalLight(0xc9dcff, 0.55), rim = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(-1.6, PLANE - 3.4, FLOOR + 4.2); fill.position.set(2.6, PLANE - 2.2, FLOOR + 1.6); rim.position.set(0.4, PLANE + 3.2, FLOOR + 2.8);
  for (const L of [key, fill, rim]) { L.target.position.set(0, PLANE, FLOOR + 1); LIT.add(L, L.target); }
  LIT.add(new THREE.HemisphereLight(0xdfe6ee, 0x3a332e, 0.55));
  STAGE.add(LIT);
  return LIT;
}
/** THE RING (an arena's `set: 'ring'`, versus-arena.js ARENA_SETS): a raised canvas on the plane, its apron, four corner
 * posts with their pads, the ropes on three sides (the camera's side open, as a ring is shot), the light on the ring
 * (a spot over the canvas) and the hall round it fallen into the dark; built once, the arena's own */
function buildRing() {
  // (in the lane's frame: the canvas is the lane's floor (z 0), the apron runs down to the level's ground H below it)
  const h = LANE.half + 0.45, H = LANE.floor, g = new THREE.Group();
  // (under the fight's register the ring's pieces take the rig as the bodies do: its sky and its rim are no lights)
  const mat = (color, rough = 0.85) => (RIG ? RIG.material({ color, roughness: rough, side: THREE.FrontSide }) : new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
  const box = (w, d, t, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, d, t), m); b.position.set(x, y, z); g.add(b); return b; };
  box(2 * h + 0.5, 2 * h + 0.5, 0.08, 0, PLANE, FLOOR - 0.04, mat(0xd8d2c4, 0.95));                       // the canvas
  box(2 * h + 0.5, 2 * h + 0.5, H - 0.08, 0, PLANE, FLOOR - 0.08 - (H - 0.08) / 2, mat(0x17264f, 0.7));  // the apron
  const post = mat(0xbfc4cc, 0.35), pad = mat(0xb3262a, 0.6), ropeM = [mat(0xe8e8e8, 0.5), mat(0xb3262a, 0.5), mat(0x2047a6, 0.5)];
  const corners = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (const [x, y] of corners) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 12), post); c.rotation.x = Math.PI / 2; c.position.set(x, PLANE + y, FLOOR + 0.72); g.add(c);
    box(0.2, 0.2, 0.95, x, PLANE + y, FLOOR + 0.78, pad);
  }
  // ropes: the far side and the two ends (the near side open to the camera)
  const rope = (a, b, z, m) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, L, 8), m); r.position.set((a[0] + b[0]) / 2, PLANE + (a[1] + b[1]) / 2, z); r.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; g.add(r); };
  [0.42, 0.8, 1.18].forEach((dz, k) => { for (const [a, b] of [[corners[2], corners[3]], [corners[1], corners[2]], [corners[3], corners[0]]]) rope(a, b, FLOOR + dz, ropeM[k]); });
  // the light on the ring, and the hall fallen into the dark: its surfaces are baked and take no fog, so a dark veil
  // hangs behind the ring's far ropes, the crowd and the walls seen through it as the shapes in the dark past the light
  const spot = new THREE.SpotLight(0xfff4e6, 2.4, 16, 0.62, 0.55, 1); spot.position.set(0, PLANE - 0.6, FLOOR + 6.5); spot.target.position.set(0, PLANE, FLOOR); g.add(spot, spot.target);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshBasicMaterial({ color: 0x05060a, transparent: true, opacity: 0.68, depthWrite: false, side: THREE.DoubleSide }));
  // (the veil at 12 m above the level's ground, where it always hung)
  veil.rotation.x = Math.PI / 2; veil.position.set(0, PLANE + h + 0.9, 12 - H); veil.renderOrder = 2; g.add(veil);
  STAGE.add(g);
  fighterLights();
  return g;
}
const RING = AV.set === 'ring' ? buildRing() : null;
// the camera near (a ring, or a level whose view is near, versus-levels.js: the training ground): a fighter near two
// thirds of the picture, shown as it was made
const NEAR = !!RING || AV.view === 'near';
function makePlayed(skin) {
  const pack = skin.pack, group = new THREE.Group();
  const bones = pack.bones.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; group.add(o); return o; });
  // (an INDEXED part, a body brought in from a file (versus-character.js modelBody): its corners shared, its triangles an
  // index; a part without one is its triangles' corners in turn)
  const indexed = pack.parts.some((P) => P && P.idx);
  const P32 = pack.parts.map((P) => (P ? decodeF32(P.pos) : null));
  let n = 0; for (const pp of P32) if (pp) n += pp.length / 3;
  const index = indexed ? new Uint32Array(pack.parts.reduce((t, P) => t + (P ? P.faces * 3 : 0), 0)) : null;
  let io = 0;
  const painted = !!(pack.paintTex && pack.parts.some((P) => P && P.uv));
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 3), jnt = new Uint16Array(n * 4), wgt = new Float32Array(n * 4), uv = painted ? new Float32Array(n * 2) : null;
  // (a LIT body, the export's: each corner's normal, and the relief's tangent where it has its normal map)
  const lit = !!pack.lit, nrm = lit ? new Float32Array(n * 3) : null, relief = !!(lit && pack.normalTex && pack.parts.every((P) => !P || P.tan));
  const tan = relief ? new Float32Array(n * 4) : null;
  // (a TOON body, the character light's: each corner's lit tone and its shade tone, stepped by the arena's key)
  const toon = !!pack.toon && pack.parts.every((P) => !P || P.colShade), colS = toon ? new Uint8Array(n * 3) : null;
  let o = 0;
  for (const [pi, P] of pack.parts.entries()) {
    if (!P) continue;
    const pp = P32[pi], c = decodeU8(P.col), j = decodeU8(P.jnt), w = decodeF32(P.wgt), m = pp.length / 3;
    if (index) { if (P.idx) { const ix = new Uint32Array(decodeU8(P.idx).buffer); for (let k = 0; k < ix.length; k++) index[io++] = o + ix[k]; } else for (let k = 0; k < m; k++) index[io++] = o + k; }
    pos.set(pp, o * 3); col.set(c, o * 3); jnt.set(j, o * 4); wgt.set(w, o * 4);
    if (colS) colS.set(decodeU8(P.colShade), o * 3);
    if (nrm && P.nrm) nrm.set(decodeF32(P.nrm), o * 3);
    if (tan) tan.set(decodeF32(P.tan), o * 4);
    if (uv) { if (P.uv) uv.set(decodeF32(P.uv), o * 2); else for (let k = 0; k < m; k++) { uv[(o + k) * 2] = pack.paintTex.white[0]; uv[(o + k) * 2 + 1] = pack.paintTex.white[1]; } }
    o += m;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(jnt, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
  if (index) geo.setIndex(new THREE.BufferAttribute(index, 1));
  if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (nrm) geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  if (tan) geo.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  if (toon) {
    geo.setAttribute('colorShade', new THREE.BufferAttribute(colS, 3, true));
    if (!nrm) geo.setAttribute('normal', new THREE.BufferAttribute(smoothNormals(pos), 3));
  }
  geo.computeBoundingSphere();
  let map = null;
  if (painted) { map = new THREE.TextureLoader().load(pack.paintTex.url); map.colorSpace = THREE.SRGBColorSpace; }
  const alpha = map && pack.paintTex.alphaMask ? { alphaTest: 0.4 } : {};
  // (lit, as an engine draws it: its albedo under the fighters' lights, its relief and its roughness from its maps; else
  // its baked light as the page packs it)
  const tex = (t) => { const x = new THREE.TextureLoader().load(t.url); x.colorSpace = THREE.NoColorSpace; return x; };
  // (under the fight's register every body is drawn its one way: the cel's tones or the lit, from its albedo)
  if (RIG && !geo.attributes.normal) geo.setAttribute('normal', new THREE.BufferAttribute(smoothNormals(pos), 3));
  const coat = RIG ? bodyCoat() : null;
  const material = RIG
    ? RIG.material({ vertexColors: true, ...(map ? { map } : {}), ...alpha, ...(!RIG.toon && relief ? { normalMap: tex(pack.normalTex) } : {}), ...(!RIG.toon && pack.ormTex ? { roughness: 1, roughnessMap: tex(pack.ormTex) } : {}) }, coat)
    : toon
    ? toonMaterial({ ...(map ? { map } : {}), ...alpha })
    : lit
      ? new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: pack.ormTex ? 1 : 0.62, metalness: 0, ...(map ? { map } : {}), ...alpha,
        ...(relief ? { normalMap: tex(pack.normalTex) } : {}), ...(pack.ormTex ? { roughnessMap: tex(pack.ormTex) } : {}) })
      : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...(map ? { map } : {}), ...alpha });
  if (lit && !toon) fighterLights();
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.frustumCulled = false;
  if (RIG) { mesh.castShadow = true; mesh.receiveShadow = true; }
  group.add(mesh); STAGE.add(group);
  group.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: RIG ? 0.2 : 0.32, depthWrite: false }));
  STAGE.add(shadow);
  return { group, shadow, skin, played: true, bones, mesh, coat };
}
/** the clip and its phase (0 … 1) a fighter's state shows: its move's own clip at the frame's share of it; a blow taken
 * or blocked in its guard through the stun; its knockdown; otherwise its guard, held. null: it has no clip of it (a
 * tradition's move, a throw, a special; a tradition's fighter's every state), and the fight's own pose drives its body */
function playedClip(p, F, clips) {
  const has = (k) => !!clips[k];
  if (p.mv) {
    const mv = F.moves[p.mv], fr = mv && mv.frames[Math.max(1, Math.min(p.mf, mv.total))];
    if (mv && mv.hero && has(mv.id)) return [mv.id, fr && fr.u !== undefined ? fr.u : p.mf / mv.total];
    // (a move it has no clip of, a tradition's, a throw or a special: the fight's own pose, on its body)
    return null;
  }
  const r = p.rx || { k: 'hit', h: 1 }, stunT = p.sf / Math.max(1, p.sf + (p.stun || 0));
  switch (p.st) {
    case 'hit': {
      const k = r.k === 'crush' ? 'guardStagger' : p.low || r.h === 2 ? 'guardHitLow' : r.h === 0 ? 'guardHitHigh' : 'guardHitBody';
      if (has(k)) return [k, stunT];
      break;
    }
    case 'block': { const k = p.low && has('blockBody') ? 'blockBody' : 'block'; if (has(k)) return [k, stunT]; break; }
    case 'fall': case 'ko': if (has('knockedOutDown')) return ['knockedOutDown', Math.min(1, p.sf / 40)]; break;
    case 'down': if (has('knockedOutDown')) return ['knockedOutDown', 1]; break;
    case 'rise': if (has('knockedOutUp')) return ['knockedOutUp', Math.min(1, p.sf / 20)]; break;
    default: break;
  }
  // (its guard held where it was made with its own strikes; a tradition's fighter stands, walks and falls as the fight
  // poses it)
  return has('guard') && Object.values(F.moves).some((m) => m.hero) ? ['guard', 1] : null;
}
const PQ = new THREE.Quaternion(), PQ2 = new THREE.Quaternion(), PV = new THREE.Vector3(), PH = new THREE.Vector3(), PONE = new THREE.Vector3(1, 1, 1);
/** one bone's rotation and head from a clip at a phase (its keys' frame pair, as the World page samples a hero's) */
function playedBone(pack, clip, phase, bi, outQ, outP) {
  const bone = pack.bones[bi];
  if (!clip) { outQ.set(0, 0, 0, 1); outP.set(bone.head[0], bone.head[1], bone.head[2]); return; }
  const nb = pack.bones.length, K = clip.k, B = clip.b;
  let i0, i1, t;
  if (clip.once) { const kf = Math.min(1, Math.max(0, phase)) * (K - 1); i0 = Math.min(K - 1, Math.floor(kf)); i1 = Math.min(K - 1, i0 + 1); t = kf - i0; }
  else { const kf = (((phase % 1) + 1) % 1) * K; i0 = Math.floor(kf) % K; i1 = (i0 + 1) % K; t = kf - Math.floor(kf); }
  const o0 = (i0 * nb + bi) * 7, o1 = (i1 * nb + bi) * 7;
  const sg = (B[o0] * B[o1] + B[o0 + 1] * B[o1 + 1] + B[o0 + 2] * B[o1 + 2] + B[o0 + 3] * B[o1 + 3]) < 0 ? -1 : 1;
  outQ.set(B[o0] + (sg * B[o1] - B[o0]) * t, B[o0 + 1] + (sg * B[o1 + 1] - B[o0 + 1]) * t, B[o0 + 2] + (sg * B[o1 + 2] - B[o0 + 2]) * t, B[o0 + 3] + (sg * B[o1 + 3] - B[o0 + 3]) * t).normalize();
  outP.set(B[o0 + 4] + (B[o1 + 4] - B[o0 + 4]) * t, B[o0 + 5] + (B[o1 + 5] - B[o0 + 5]) * t, B[o0 + 6] + (B[o1 + 6] - B[o0 + 6]) * t);
}
// (the clips whose root travel the fight carries itself: a knockdown is flown by the sim's fall, so its clip's slide
// across the floor, which ends at its origin and so starts 0.8 m ahead, inside the opponent, is taken off)
const PINNED = { knockedOutDown: 1, knockedOutUp: 1 };
const PR = new THREE.Vector3();
const GM = new THREE.Matrix4(), GF = new THREE.Matrix4(), GQ = new THREE.Quaternion(), GH = new THREE.Vector3(), GV = new THREE.Vector3();
/** a bone's clip transform as a matrix (M·v = head' + q·(v − restHead)) */
function clipMatrix(pack, clip, phase, bi, out) {
  playedBone(pack, clip, phase, bi, GQ, GH);
  const h = pack.bones[bi].head;
  GV.set(h[0], h[1], h[2]).applyQuaternion(GQ);
  return out.compose(GV.set(GH.x - GV.x, GH.y - GV.y, GH.z - GV.z), GQ, PONE);
}
/** a played body POSED BY THE FIGHT (a move or a state it has no clip of): each bone riding its segment of the figure
 * (versus-figure.js), as the posed character's parts do, skinned; a hand's bones (the wrist's, the fingers') as its
 * guard clip holds them on its forearm, so a fist stays a fist */
function placeFromPose(B, p, F, drawn) {
  const pack = B.skin.pack, S = figureSegments(B.skin.base, poseFigure(B.skin.base, p, F, drawn).N, pack.swing ? { swing: true } : undefined), guard = pack.clips.guard;
  const fore = {};
  if (guard) for (let bi = 0; bi < B.bones.length; bi++) if (/^foreArm[LR]$/.test(pack.bones[bi].id)) fore[pack.bones[bi].id] = clipMatrix(pack, guard, 1, bi, new THREE.Matrix4()).invert();
  for (let bi = 0; bi < B.bones.length; bi++) {
    const sg = B.skin.seg[bi], { R, from, at } = S[sg];
    const tx = at[0] - (R[0][0] * from[0] + R[0][1] * from[1] + R[0][2] * from[2]);
    const ty = at[1] - (R[1][0] * from[0] + R[1][1] * from[1] + R[1][2] * from[2]);
    const tz = at[2] - (R[2][0] * from[0] + R[2][1] * from[1] + R[2][2] * from[2]);
    const M = B.bones[bi].matrix.set(R[0][0], R[0][1], R[0][2], tx, R[1][0], R[1][1], R[1][2], ty, R[2][0], R[2][1], R[2][2], tz, 0, 0, 0, 1);
    // (the hand on its forearm as the guard has it: posed forearm · guard forearm⁻¹ · guard hand)
    const inv = B.skin.hand[bi] && fore[sg];
    if (inv) M.multiply(GF.copy(inv).multiply(clipMatrix(pack, guard, 1, bi, GM)));
  }
}
function placePlayed(B, p, F, drawn) {
  const pack = B.skin.pack, pick = playedClip(p, F, pack.clips);
  B.group.position.set(p.x / 1000, PLANE, FLOOR + p.y / 1000);
  B.group.rotation.set(0, 0, p.face > 0 ? -Math.PI / 2 : Math.PI / 2);
  if (!pick || !pack.clips[pick[0]]) {
    placeFromPose(B, p, F, drawn);
    B.group.updateMatrixWorld(true);
    B.shadow.position.set(p.x / 1000, PLANE, FLOOR + 0.01);
    B.shadow.scale.setScalar((F.body.bodyR / 1000) * (RIG ? 1.25 : 1.8) * Math.max(0.4, 1 - p.y / 1600));
    return;
  }
  const [name, phase] = pick, clip = pack.clips[name];
  let rx = 0, ry = 0;
  if (PINNED[name]) { playedBone(pack, clip, phase, 0, PQ, PR); rx = PR.x - pack.bones[0].head[0]; ry = PR.y - pack.bones[0].head[1]; }
  for (let bi = 0; bi < B.bones.length; bi++) {
    playedBone(pack, clip, phase, bi, PQ, PH);
    PH.x -= rx; PH.y -= ry;
    // M·v = head' + q·(v − restHead)
    const h = pack.bones[bi].head;
    PV.set(h[0], h[1], h[2]).applyQuaternion(PQ);
    B.bones[bi].matrix.compose(PV.set(PH.x - PV.x, PH.y - PV.y, PH.z - PV.z), PQ, PONE);
  }
  B.group.updateMatrixWorld(true);
  B.shadow.position.set(p.x / 1000, PLANE, FLOOR + 0.01);
  B.shadow.scale.setScalar((F.body.bodyR / 1000) * (RIG ? 1.25 : 1.8) * Math.max(0.4, 1 - p.y / 1600));
}
const placeFighter = (B, p, F, drawn) => (B.played ? placePlayed(B, p, F, drawn) : B.skin ? placeCharacter(B, p, F, drawn) : placeBody(B, p, F, drawn));

// ── the fight ────────────────────────────────────────────────────────────────────────────────────────────────

const ROSTER = AV.roster.map((r) => ({ ...r, F: compileFighter(r.recipe) }));
let match = null, bodies = [], phase = 'wait', waited = 0, pauseIx = 0, pauseBy = 0, lastParams = null;

installVersusInput((code) => {
  if (code === 'KeyR' && match && match.mode === 'training') RT.dummy = (RT.dummy + 1) % VS_DUMMY.length;
  // (the lab's frame meter, on and off: F)
  if (code === 'KeyF' && LAB && match && match.mode === 'training') LAB.state.lab.showFrames = !LAB.state.lab.showFrames;
});

// THE LAB (versus-lab.js, under a fight game's register): mana-ui over the fight in the register's look. In training,
// the first player's inputs along the foot (each a run: its direction, its buttons, the frames it was held) and, on F,
// the frame meter of their last move over them (startup, active, recovery as marks, what it left on hit or block); in any
// mode the pause's move list (versus-movelist.js), the pausing player's fighter in their scheme, moved by their stick.
const LAB_ARROWS = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '•', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
const LAB_BUTTONS = [[1, 'L'], [2, 'M'], [4, 'H'], [8, 'S'], [16, 'T']];
const LAB = typeof VERSUS_LAB !== 'undefined' && VERSUS_LAB ? (() => {
  const style = document.createElement('style');
  style.textContent = VERSUS_LAB.css;
  document.head.appendChild(style);
  const state = { lab: { training: false, inputs: [], frames: [], advantage: '', showFrames: false, moves: [] } };
  const el = document.createElement('div');
  document.body.appendChild(el);
  const rt = manaUi.runtime(VERSUS_LAB.spec, { read: (p) => manaUi.readPath(state, p), now: () => performance.now() / 1000 });
  // (what each of the move list's actions is called: the fight's own keys, a pad's d-pad and buttons)
  rt.glyphs({ keys: { up: 'W', down: 'S', tabPrev: 'A', tabNext: 'D', back: 'Esc', accept: 'J' }, pad: { xbox: { up: '↑', down: '↓', tabPrev: '←', tabNext: '→', back: 'B', accept: 'A' } } });
  rt.input('keys');
  const view = manaUi.mount(el, rt, { auto: true });
  // (a press moves the screen at once: the auto loop repaints only on the clock's changes)
  const press = (action) => { rt.press(action); view.paint(); };
  return { state, rt, view, press, runs: [], key: null, move: null, connect: null };
})() : null;
// the lab's feed, a fight frame: the inputs as runs, the last move's frames and what it left
function labTick() {
  if (!LAB || !match) return;
  const L = LAB.state.lab, s = match.s, p = s.p[0];
  L.training = match.mode === 'training';
  if (!L.training) return;
  const e = p.hist[p.hist.length - 1] ?? 5, dir = e & 15, held = (p.held ?? 0) & 31, key = dir * 64 + held;
  const last = LAB.runs[LAB.runs.length - 1];
  if (last && LAB.key === key) last.n++;
  else { LAB.runs.push({ dir, held, n: 1 }); if (LAB.runs.length > 10) LAB.runs.shift(); LAB.key = key; }
  L.inputs = LAB.runs.map((r) => ({ text: `${LAB_ARROWS[r.dir] ?? '•'}${LAB_BUTTONS.filter(([b]) => r.held & b).map(([, w]) => ` ${w}`).join('')}  ${r.n > 99 ? '99+' : r.n}` }));
  // (the move's frames once, as it starts; what it left once it connects)
  const F = match.ctx.fighters[0], m = p.mv ? F.moves[p.mv] : null;
  if (m && m !== LAB.move) {
    LAB.move = m; LAB.connect = null;
    const total = Math.min(60, m.total ?? m.startup + m.active - 1 + (m.recovery ?? 0));
    L.frames = Array.from({ length: total }, (_, k) => {
      const f = k + 1, variant = f < m.startup ? 'muted' : f < m.startup + m.active ? 'strong' : 'plain';
      return { value: f === 1 || f === m.startup || f === m.startup + m.active ? String(f) : '', variant };
    });
    L.advantage = '';
  }
  for (const ev of s.events) if (ev.p === 0 && (ev.t === 'hit' || ev.t === 'block' || ev.t === 'counter') && LAB.move) {
    LAB.connect = ev.t === 'block' ? 'block' : 'hit';
    const adv = LAB.move.adv ? LAB.move.adv[LAB.connect] : null;
    L.advantage = adv === null || adv === undefined ? '' : signedFrames(adv);
  }
}
// the pause's items: resume, the move list (with the lab), then quit or restart
const pauseItems = () => ['Resume', ...(LAB ? ['Move list'] : []), hosted ? 'Quit to character select' : 'Restart'];
// (the fight's sound starts on a person's first key or touch, as a click on the world starts it: the page's audio channel
// unlocks there, when the arena carries one; a browser plays nothing before a person acts)
const fightUnlock = () => { if (typeof __beatsUnlock === 'function') __beatsUnlock(); };
addEventListener('keydown', fightUnlock); addEventListener('pointerdown', fightUnlock);

function defaults() {
  const a = ROSTER[0], b = ROSTER[Math.min(1, ROSTER.length - 1)];
  return { fighters: [a.recipe, b.recipe], names: [a.name, b.name], colors: [a.color, a.id === b.id ? '#e8e8e8' : b.color], characters: [a.character || null, b.character || null], schemes: ['modern', 'modern'], mode: 'cpu', level: 1, seed: 1 };
}

// a body's key: the same pick is the same body, kept across a select's moves and into its fight
const bodyKey = (params, i) => `${(params.characters && params.characters[i]) || ''}|${params.colors[i]}|${params.fighters[i].id}`;
function dropBody(B) {
  STAGE.remove(B.group, B.shadow);
  if (B.mesh) { B.mesh.geometry.dispose(); B.mesh.material.dispose(); }
}
function makeFinishLines() {
  // Marks live in lane coordinates and follow the actual scoring limit.
  const rail=new THREE.Group();STAGE.add(rail);
  const line=(x,y,z,w,d,h,c)=>{
    const obj=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),new THREE.MeshBasicMaterial({color:c}));
    obj.position.set(x,y,z);rail.add(obj);
  };
  for(const side of [-1,1]){
    const x=side*1.8;
    line(x,0,.006,.116,3.2,.009,0x241d29);
    line(x,0,.013,.068,3.2,.006,0xffca30);
    line(x,1.54,.41,.1,.1,.82,0x241d29);
    line(x,1.54,.79,.112,.112,.18,0xffca30);
  }
  return rail;
}
let finishLines = null;
function setFinishLines(edge) {
  if (edge && !finishLines) finishLines = makeFinishLines();
  if (!finishLines) return;
  finishLines.visible = !!edge;
  if (edge) finishLines.scale.x = edge / 1800;
}

let shown = false;
function begin(params) {
  lastParams = params;
  // SELECT (a versus game's character and stage select, versus-play.client.js): the two picks stood on the lane, idling
  // under the fight's light, framed as the select frames them; no fight is stepped and the shell keeps the keys
  const select = params.mode === 'select';
  const keys = params.colors.map((_, i) => bodyKey(params, i));
  bodies.forEach((B, i) => { if (B.key !== keys[i]) dropBody(B); });
  const fighters = params.fighters.map((r) => compileFighter(r));
  const rules = hostedRules(AV.rules, params.rules, Math.round(LANE.half * 1000));
  match = newMatch({ fighters, names: params.names, colors: params.colors, schemes: params.schemes, mode: select ? 'versus' : params.mode, level: params.level, cpu: params.cpu, rules, seed: params.seed ?? 1 });
  setFinishLines(select ? null : match.s.rules.edge);
  if (FX) match.noSparks = true;
  // (the lab draws training's readouts: the canvas keeps the dummy's line)
  if (LAB) { match.lab = true; LAB.runs = []; LAB.key = null; LAB.move = null; Object.assign(LAB.state.lab, { inputs: [], frames: [], advantage: '' }); }
  bodies = params.colors.map((c, i) => {
    if (bodies[i] && bodies[i].key === keys[i]) return bodies[i];
    const skin = skinOf(params.characters && params.characters[i]);
    const B = skin ? (skin.pack.played ? makePlayed(skin) : makeCharacter(skin)) : makeBody(c, fighters[i]);
    B.key = keys[i];
    return B;
  });
  shown = false;
  phase = select ? 'select' : 'fight';
  if (select && Array.isArray(params.portraits)) portraitAsk = params.portraits.filter((a) => a && a.character && !portraitDone.has(a.character));
}

/** THE SELECT'S FRAME: the camera square to the lane and level, the taller pick's feet 70% down the picture and its head
 * 14% from the top (a body over half the picture, as a fighting game's select shows its fighters), the two picks each at
 * the middle of its half, facing each other; nearer where the level leaves the camera less room behind it */
const SELECT_FRAME = Object.freeze({ feet: 0.7, head: 0.14, spread: 0.5 });
function selectFrame() {
  const aspect = (OW || 16) / (OH || 9), t = Math.tan((VFOV * Math.PI) / 360), S = SELECT_FRAME;
  const tall = (Math.max(...match.ctx.fighters.map((F) => (F.body && F.body.height) || 1800)) / 1000) * 1.04;
  let d = tall / (2 * (S.feet - S.head)) / t;
  if (LANE.back) d = Math.min(d, LANE.back - 0.3);
  const dt = d * t;
  return { d, eye: (2 * S.feet - 1) * dt, x: Math.min(dt * aspect * S.spread, LANE.half - 0.4) };
}
function frameSelect() {
  const f = selectFrame();
  match.s.p[0].x = -f.x * 1000; match.s.p[1].x = f.x * 1000;
  if (RIG) RIG.follow(0);
  if (camera.fov !== VFOV) { camera.fov = VFOV; camera.updateProjectionMatrix(); }
  camera.position.copy(STAGE.localToWorld(CAM_AT.set(0, PLANE - f.d, FLOOR + f.eye)));
  camera.lookAt(STAGE.localToWorld(CAM_TO.set(0, PLANE, FLOOR + f.eye)));
}

function post(msg) { if (hosted) window.parent.postMessage(msg, '*'); }

/** THE ROSTER'S PORTRAITS (the select's tiles, versus-play.client.js): each character the shell asks for in select
 * (`params.portraits`: its `character` and `recipe`) stood in its guard, its head seen from its front
 * three-quarter under the select's light, alone on a clear ground (the tile's colour shows through); one a frame, drawn by the page's own renderer into a
 * target of its own (never a second context), read back and said to the shell
 * (VERSUS_PORTRAIT). `px` its side, `span` the height it shows (m), `at` how far up the head its middle is, `turn` off the face toward the camera's side (deg), `grade` a canvas filter, `arms` the sitter's arms (let down) */
const PORTRAIT = Object.freeze({ px: 160, fov: 24, span: 0.4, at: 0.1, turn: 28, lift: 0.03, grade: 'contrast(1.18) saturate(1.2) brightness(0.94)', arms: Object.freeze({ armF: [10, 16], armB: [6, 12] }) });
const PCAM = new THREE.PerspectiveCamera(PORTRAIT.fov, 1, 0.05, 400);
PCAM.up.set(0, 0, 1);
const portraitDone = new Set();
let portraitAsk = [], PRT = null;
// a body's head, posed, in the world: its head bone's two ends (a played body's), or the top of its box
function portraitHead(B) {
  const ids = B.played ? B.skin.pack.bones.map((b) => b.id) : [], hi = ids.indexOf('head');
  if (hi >= 0) {
    const H = B.skin.pack.bones[hi], at = (v) => new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(B.bones[hi].matrix).applyMatrix4(B.group.matrixWorld);
    return { base: at(H.head), top: at(H.tail) };
  }
  const box = new THREE.Box3().setFromObject(B.group, true), c = box.getCenter(new THREE.Vector3()), h = box.max.z - box.min.z;
  return { base: new THREE.Vector3(c.x, c.y, box.max.z - h * 0.13), top: new THREE.Vector3(c.x, c.y, box.max.z) };
}
// a character to portray, its body made and kept out of sight until its pictures (its skin's maps) have loaded: a map
// not yet loaded draws nothing where its cut-outs are kept
function sitter(ask) {
  const skin = skinOf(ask.character);
  if (!skin || !ask.recipe) return null;
  const F = compileFighter(ask.recipe);
  const m = newMatch({ fighters: [F, F], names: ['', ''], colors: ['#888888', '#888888'], schemes: ['modern', 'modern'], mode: 'versus', rules: hostedRules(AV.rules, {}, Math.round(LANE.half * 1000)), seed: 1 });
  const B = skin.pack.played ? makePlayed(skin) : makeCharacter(skin);
  B.group.visible = false;
  if (B.shadow) B.shadow.visible = false;
  return { ask, F, m, B, waited: 0 };
}
const sitterReady = (S) => {
  const mats = S.B.mesh ? [].concat(S.B.mesh.material) : [];
  return mats.every((mt) => ['map', 'normalMap', 'roughnessMap'].every((k) => !mt[k] || mt[k].version > 0));
};
function shootPortrait(S) {
  const { F, m, B } = S, p = m.s.p[0];
  const hid = bodies.map((b) => [b, b.group.visible]);
  for (const [b] of hid) { b.group.visible = false; if (b.shadow) b.shadow.visible = false; }
  B.group.visible = true;
  // (its guard, the arms let down: a high guard, peekaboo's, would cover the face the tile shows)
  const guard = drawnPose(m, 0), pose = { ...guard.pose, ...PORTRAIT.arms };
  placeFighter(B, p, F, { pose, J: rigJoints(F.body, pose) });
  if (B.shadow) B.shadow.visible = false;
  B.group.updateMatrixWorld(true);
  const { base, top } = portraitHead(B), up = new THREE.Vector3(0, 0, 1), L = base.distanceTo(top);
  const centre = base.clone().addScaledVector(up, L * PORTRAIT.at), q = STAGE.getWorldQuaternion(new THREE.Quaternion()), a = (PORTRAIT.turn * Math.PI) / 180;
  const dir = new THREE.Vector3(Math.cos(a) * (p.face > 0 ? 1 : -1), -Math.sin(a), 0).applyQuaternion(q);
  const dist = PORTRAIT.span / 2 / Math.tan((PORTRAIT.fov * Math.PI) / 360);
  PCAM.position.copy(centre).addScaledVector(dir, dist).addScaledVector(up, PORTRAIT.lift);
  PCAM.lookAt(centre);
  // (into a target of its own, twice its side, tone-mapped and encoded as the canvas is (the frame pass's mark: three does
  // so for a target only when it is an XR one), read back and halved)
  const n = PORTRAIT.px * 2, bound = renderer.getRenderTarget();
  PRT = PRT || Object.assign(new THREE.WebGLRenderTarget(n, n), { isXRRenderTarget: true });
  PRT.texture.colorSpace = THREE.SRGBColorSpace;
  // (the sitter alone on a clear ground: everything drawn but its body put out of sight, the lights kept; no sky, no fog)
  const away = [];
  scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) away.push(o); });
  B.group.traverse((o) => { const k = away.indexOf(o); if (k >= 0) away.splice(k, 1); });
  for (const o of away) o.visible = false;
  const sky = scene.background, fog = scene.fog, clear = renderer.getClearColor(new THREE.Color()), clearA = renderer.getClearAlpha();
  scene.background = null; scene.fog = null;
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(PRT);
  renderer.render(scene, PCAM);
  const px = new Uint8Array(n * n * 4);
  renderer.readRenderTargetPixels(PRT, 0, 0, n, n, px);
  renderer.setRenderTarget(bound);
  renderer.setClearColor(clear, clearA);
  scene.background = sky; scene.fog = fog;
  for (const o of away) o.visible = true;
  const big = document.createElement('canvas');
  big.width = big.height = n;
  const img = big.getContext('2d').createImageData(n, n);
  // (the target's rows run up from the bottom)
  for (let r = 0; r < n; r++) img.data.set(px.subarray((n - 1 - r) * n * 4, (n - r) * n * 4), r * n * 4);
  big.getContext('2d').putImageData(img, 0, 0);
  const cv = document.createElement('canvas');
  cv.width = cv.height = PORTRAIT.px;
  const cg = cv.getContext('2d');
  cg.imageSmoothingQuality = 'high';
  // (the frame's grade is the frame pass's, which a target of its own does not take: a little of it laid back)
  if ('filter' in cg) cg.filter = PORTRAIT.grade;
  cg.drawImage(big, 0, 0, PORTRAIT.px, PORTRAIT.px);
  dropBody(B);
  for (const [b, v] of hid) { b.group.visible = v; if (b.shadow) b.shadow.visible = true; }
  return cv.toDataURL('image/png');
}
// one asked portrait at a time, once the picks stand: its sitter made, then shot once its maps have loaded (or after
// four seconds, as it is)
let posing = null;
function nextPortrait() {
  if (!posing) {
    const ask = portraitAsk.shift();
    if (!ask || portraitDone.has(ask.character)) return;
    portraitDone.add(ask.character);
    try { posing = sitter(ask); } catch (e) { posing = null; }
    return;
  }
  if (!sitterReady(posing) && ++posing.waited < 240) return;
  const S = posing;
  posing = null;
  let url = null;
  try { url = shootPortrait(S); } catch (e) { url = null; dropBody(S.B); }
  if (url) post({ moj: VERSUS_PORTRAIT, ref: S.ask.character, url });
}

if (hosted) {
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || typeof d !== 'object' || d.moj !== AV.wire.init || d.contractVersion !== AV.wire.version) return;
    if (d.params && d.params.versus) begin(d.params.versus);
  });
  post({ moj: AV.wire.ready, contractVersion: AV.wire.version, levelRef: 'versus' });
}

function tick() {
  const inp = menuInput();
  const any = (k) => inp[0][k] || inp[1][k];
  if (phase === 'wait') {
    // hosted, a versus game sends its picks; on its own (or if none come) the arena's first two fight
    if (!hosted || ++waited > 90) begin(defaults());
    return;
  }
  // (the select's picks breathe in their stance: the clock runs, the fight does not)
  if (phase === 'select') { match.t++; return; }
  if (phase === 'paused') {
    // the menu is the seat's that opened it: only that player's controller moves it
    const own = (k) => inp[pauseBy][k], items = pauseItems();
    if (own('up')) pauseIx = (pauseIx + items.length - 1) % items.length;
    if (own('down')) pauseIx = (pauseIx + 1) % items.length;
    if (own('ok')) {
      const item = items[pauseIx];
      if (item === 'Resume') phase = 'fight';
      else if (item === 'Move list') { LAB.state.lab.moves = moveList(match.ctx.fighters[pauseBy], match.s.p[pauseBy].scheme); LAB.rt.open('moves'); LAB.view.paint(); phase = 'moves'; }
      else if (hosted) { post({ moj: AV.wire.outcome, envelope: { contractVersion: AV.wire.version, result: 'abort', events: [] } }); phase = 'done'; }
      else begin(lastParams);
    }
    return;
  }
  // the move list open (the lab's command list): the pausing player's stick moves it, back returns to the pause
  if (phase === 'moves') {
    const own = (k) => inp[pauseBy][k];
    if (own('up')) LAB.press('up');
    if (own('down')) LAB.press('down');
    if (own('left')) LAB.press('tabPrev');
    if (own('right')) LAB.press('tabNext');
    if (own('back') || own('pause')) { LAB.rt.close(); LAB.view.paint(); phase = 'paused'; }
    return;
  }
  if (phase === 'over') {
    if (any('ok')) begin(lastParams);
    return;
  }
  if (phase !== 'fight') return;
  if ((inp[0].pause || inp[1].pause) && match.s.phase !== 'matchEnd') { phase = 'paused'; pauseIx = 0; pauseBy = inp[0].pause ? 0 : 1; return; }
  if (match.slow > 0) { match.slow--; if (match.slow % 3) return; }
  stepMatch(match);
  labTick();
  // (each of the step's events to the effects, a KO at the fallen body; then the effects' own tick)
  if (FX) { for (const e of match.s.events) FX.onEvent(e, match, e.t === 'ko' && match.s.p[e.p] ? [match.s.p[e.p].x, 1100] : null); FX.tick(); }
  if (match.end === 150) {
    const s = match.s;
    if (hosted) {
      post({ moj: AV.wire.outcome, envelope: { contractVersion: AV.wire.version, result: s.winner === 0 ? 'success' : 'fail', events: [], stats: { versus: { winner: s.winner, wins: s.wins } } } });
      phase = 'done';
    } else phase = 'over';
  }
}

function frameCamera() {
  const s = match.s;
  const aspect = (OW || 16) / (OH || 9);
  const tanH = Math.tan((VFOV * Math.PI) / 360) * aspect;
  const sep = Math.abs(s.p[0].x - s.p[1].x) / 1000;
  // the genre's framing: a body near half the picture's height, both in frame with room to move (on a set, nearer: a
  // fighter near two thirds of it, shown as it was made)
  const [lo, hi, room] = NEAR ? FIGHT_FRAME.near : FIGHT_FRAME.far;
  const framed = Math.max(lo, Math.min(hi, (sep + room) / (2 * tanH)));
  // (never further back than the room the level leaves on the camera's side: a walled alley's camera comes in close)
  const want = LANE.back ? Math.min(framed, LANE.back - 0.3) : framed;
  cam.dist += (want - cam.dist) * 0.12;
  const halfView = cam.dist * tanH;
  const lim = Math.max(0, LANE.half + 0.8 - halfView);
  const mid = (s.p[0].x + s.p[1].x) / 2000;
  cam.x += (Math.max(-lim, Math.min(lim, mid)) - cam.x) * 0.15;
  if (RIG) RIG.follow(mid);
  const shake = match.shake > 0 ? Math.sin(match.t * 2.3) * match.shake * 0.006 : 0;
  if (camera.fov !== VFOV) { camera.fov = VFOV; camera.updateProjectionMatrix(); }
  // (framed in the lane's frame, then set in the world's)
  // (the look's height puts the lane's floor FIGHT_FRAME.feet down the picture; a body high in a jump lifts it)
  const air = Math.max(0, ...s.p.map((p) => p.y / 1000)) - 0.3;
  cam.lift += (Math.max(0, air) * FIGHT_FRAME.rise - cam.lift) * 0.12;
  const look = (2 * FIGHT_FRAME.feet - 1) * cam.dist * Math.tan((VFOV * Math.PI) / 360) + cam.lift;
  camera.position.copy(STAGE.localToWorld(CAM_AT.set(cam.x + shake, PLANE - cam.dist, FLOOR + look + 0.15 + cam.dist * 0.03)));
  camera.lookAt(STAGE.localToWorld(CAM_TO.set(cam.x + shake, PLANE, FLOOR + look)));
}
const CAM_AT = new THREE.Vector3(), CAM_TO = new THREE.Vector3();

const vP = new THREE.Vector3();
function toScreen(xmm, ymm) {
  STAGE.localToWorld(vP.set(xmm / 1000, PLANE, FLOOR + ymm / 1000)).project(camera);
  return [((vP.x + 1) / 2) * OW, ((1 - vP.y) / 2) * OH];
}

/** where each body is drawn: where the fight has it, but a body held in a throw (boxing's clinch) drawn back to where
 * the two push boxes touch, since the fight holds it a fixed 36 cm off the thrower's pelvis, inside a real body's chest */
function drawnAt(s, ctx) {
  const t = s.p.findIndex((p) => p.st === 'throwing');
  if (t < 0 || s.p[1 - t].st !== 'thrown') return s.p;
  const a = s.p[t], o = s.p[1 - t], pa = pushBox(a, ctx.fighters[t]), po = pushBox(o, ctx.fighters[1 - t]);
  const over = a.face > 0 ? pa[2] - po[0] : po[2] - pa[0];
  if (over <= 0) return s.p;
  const out = s.p.slice(); out[1 - t] = { ...o, x: o.x + a.face * over };
  return out;
}

function draw() {
  g2.setTransform(ODPR, 0, 0, ODPR, 0, 0);
  g2.clearRect(0, 0, OW, OH);
  if (!match) { vsOutlined(g2, 'GET READY', OW / 2, OH / 2, 40, '#fff'); return; }
  if (phase === 'select') {
    frameSelect();
    for (let i = 0; i < 2; i++) placeFighter(bodies[i], match.s.p[i], match.ctx.fighters[i], drawnPose(match, i));
    // (the shell draws its screen over the picture once the picks stand in it)
    if (!shown) { shown = true; post({ moj: VERSUS_SELECT_SHOWN }); } else if (portraitAsk.length || posing) nextPortrait();
    return;
  }
  frameCamera();
  const s = match.s;
  const at = drawnAt(s, match.ctx);
  for (let i = 0; i < 2; i++) placeFighter(bodies[i], at[i], match.ctx.fighters[i], drawnPose(match, i));
  if (FX) FX.draw([0, 1].map((i) => limbsOf(bodies[i], at[i], match.ctx.fighters[i])), (match.t || 0) / 60);
  const S = OH / (2 * cam.dist * Math.tan((VFOV * Math.PI) / 360)) / 1000;
  drawEffects(g2, match, toScreen, S);
  drawHud(g2, OW, OH, match);
  if (phase === 'paused') {
    g2.fillStyle = 'rgba(0,0,0,0.65)'; g2.fillRect(0, 0, OW, OH);
    vsOutlined(g2, 'PAUSED', OW / 2, OH * 0.3, 54, '#fff');
    pauseItems().forEach((it, k) => vsText(g2, it, OW / 2, OH * 0.45 + k * 50, 24, k === pauseIx ? '#ffd23a' : '#fff'));
  }
  // (the move list is the lab's: the fight dimmed under it)
  if (phase === 'moves') { g2.fillStyle = 'rgba(0,0,0,0.55)'; g2.fillRect(0, 0, OW, OH); }
  if (phase === 'over') vsOutlined(g2, 'PRESS START TO FIGHT AGAIN', OW / 2, OH * 0.62, 28, '#ffd23a');
}

// the page calls this from its frame step with its (pause-rebased) clock in MILLISECONDS (scene-three.js `__mojStep`, as
// fx reads it); the fight steps at 60 Hz (read as seconds, a frame's 16 ms had been capped at 0.1 s: six fight frames a
// drawn frame, the fight at six times its speed)
let fightAcc = 0, fightLast = null;
function stepArenaFight(ms) {
  const t = ms / 1000;
  if (fightLast === null) fightLast = t;
  fightAcc += Math.min(0.1, Math.max(0, t - fightLast));
  fightLast = t;
  let ticked = false;
  while (fightAcc >= 1 / 60) { fightAcc -= 1 / 60; tick(); ticked = true; }
  if (ticked) endInputFrame();
  draw();
}

window.__mojVersus = { get match() { return match; }, get phase() { return phase; }, get bodies() { return bodies; }, ROSTER, fx: FX };
