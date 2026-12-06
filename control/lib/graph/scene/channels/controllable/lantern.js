/**
 * In-page script: A LANTERN HUNG BEHIND A SHOULDER (a figure's `lantern`: gameworld/foes.js, a foe entry's `lantern`).
 * From a hook behind the bearer's shoulder (the one away from the weapon hand, so its swings never meet it) a small iron
 * lantern hangs on a short chain down its back and swings as the body moves, a light of its colour burning in it and a
 * soft glow round it. When its bearer falls the lantern breaks: it is gone, and its light goes up out of it in motes of
 * its colour, fading as they rise. It lights nothing and strikes nothing: what the light inside is (Ramba, in Ceres's
 * drowned ruins) is the story's.
 *
 *   figure.lantern  { colour: '#rrggbb', side: 'L' | 'R' }   (the shoulder it hangs behind)
 *
 * The hook is found once on the figure's own rig, in the rest frame (z up, the front +y): behind the side's shoulder joint
 * by most of the shoulder's breadth and a little over it, carried by the torso's bone; each frame the torso carries it.
 * Emitted only when some figure says `lantern` (controllable/index.js); absent, not a byte of it.
 */
export function lanternScript() {
  return `
// --- a lantern hung behind a shoulder: swung on its chain, glowing, broken into motes when its bearer falls ---
const __lnV = new THREE.Vector3(), __lnG = 9.8, __lnMotes = [];
let __lnSeed = 0x1a7e5, __lnTexC = null;
const __lnRnd = () => { __lnSeed = (Math.imul(__lnSeed, 1664525) + 1013904223) >>> 0; return __lnSeed / 4294967296; };
function __lnTex() {
  if (__lnTexC) return __lnTexC;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (__lnTexC = new THREE.CanvasTexture(c));
}
// the hook behind the shoulder, in the rest frame (see the header), and the torso's bone that carries it
function __lnHook(rig, side) {
  const B = rig.fig.bones, at = (id) => B.findIndex((b) => b.id === id);
  const ti = at('torso') >= 0 ? at('torso') : at('lumbar'), ui = at('upperArm' + side);
  if (ti < 0 || ui < 0) return null;
  const u = B[ui].head, w = Math.abs(u[0]);
  return { bi: ti, p: [u[0] * 0.8, u[1] - w * 0.9, u[2] + w * 0.25] };
}
// the lantern: an iron cage (a cap, a floor, four bars), its light a bright core, a glow round it; and its chain
function __lnBuild(col, sc) {
  const iron = new THREE.MeshLambertMaterial({ color: '#3b3a38', emissive: '#121212' });
  const L = new THREE.Group(), w = 0.07 * sc, hh = 0.11 * sc;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, hh * 0.45, 4), iron); cap.rotation.x = Math.PI / 2; cap.rotation.y = Math.PI / 4; cap.position.z = hh * 0.62; L.add(cap);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w * 1.3, w * 1.3, hh * 0.12), iron); floor.position.z = -hh * 0.5; L.add(floor);
  const barG = new THREE.BoxGeometry(w * 0.14, w * 0.14, hh);
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const b = new THREE.Mesh(barG, iron); b.position.set(x * w * 0.55, y * w * 0.55, 0); L.add(b); }
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(w * 0.42, 1), new THREE.MeshBasicMaterial({ color: col, fog: false })); L.add(core);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, w, hh * 0.9), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, depthWrite: false, fog: false })); L.add(glass);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: __lnTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.scale.setScalar(0.75 * sc); glow.renderOrder = 6; L.add(glow);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * sc, 0.006 * sc, 1, 4), iron); chain.rotation.x = Math.PI / 2;
  const chainP = new THREE.Group(); chainP.add(chain);
  L.traverse((o) => { o.raycast = function () {}; }); chain.raycast = function () {};
  scene.add(L); scene.add(chainP);
  return { L, chainP, chain, glow, hh };
}
function __lnMote(at, col, s) {
  let p = __lnMotes.find((q) => !q.on);
  if (!p) {
    if (__lnMotes.length >= 80) return;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: __lnTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    spr.raycast = function () {}; spr.renderOrder = 6; scene.add(spr); p = { spr }; __lnMotes.push(p);
  }
  const a = __lnRnd() * Math.PI * 2, o = 0.3 + __lnRnd() * 0.9;
  p.on = true; p.age = 0; p.life = 1.2 + __lnRnd() * 1.4; p.pos = at.slice(); p.vel = [Math.cos(a) * o, Math.sin(a) * o, 0.6 + __lnRnd() * 1.4]; p.s = s;
  p.spr.material.color.set(col); p.spr.visible = true; p.spr.position.set(at[0], at[1], at[2]);
}
function __lnMotesTick(dt) {
  for (const p of __lnMotes) {
    if (!p.on) continue;
    p.age += dt;
    if (p.age >= p.life) { p.on = false; p.spr.visible = false; continue; }
    const k = Math.max(0, 1 - dt * 1.2); p.vel[0] *= k; p.vel[1] *= k; p.vel[2] = p.vel[2] * k + 0.5 * dt;
    for (let i = 0; i < 3; i++) p.pos[i] += p.vel[i] * dt;
    const u = p.age / p.life;
    p.spr.position.set(p.pos[0], p.pos[1], p.pos[2]); p.spr.scale.setScalar(p.s * (1 - 0.5 * u)); p.spr.material.opacity = (1 - u) * Math.min(1, u * 8);
  }
}
function __lantern(e, m, rig, dt) {
  const D = rig.fig.lantern;
  if (!D) return;
  let S = rig.__ln;
  if (S === null) return;
  if (!S) {
    const hook = __lnHook(rig, D.side === 'R' || D.side === 'right' ? 'R' : 'L');
    if (!hook) { rig.__ln = null; return; }
    const sc = m.scale.x || 1;
    S = rig.__ln = { hook, col: D.colour || '#8cc8ff', len: 0.1 * sc, p: null, q: null, broken: false, ...__lnBuild(D.colour || '#8cc8ff', sc) };
  }
  if (S.broken) { if (__lnMotes.t !== __world.time) { __lnMotes.t = __world.time; __lnMotesTick(dt || 0); } return; }
  m.updateMatrixWorld(true);
  const H = S.hook.p;
  __lnV.set(H[0], H[1], H[2]).applyMatrix4(rig.boneMeshes[S.hook.bi].matrix); m.localToWorld(__lnV);
  const A = [__lnV.x, __lnV.y, __lnV.z];
  const down = e.gone || e.downed || (e.body && e.body.hp <= 0) || e.hp <= 0;
  // (its bearer fallen: the lantern breaks, its light up out of it in motes of its colour)
  if (down) {
    S.broken = true; S.L.visible = false; S.chainP.visible = false;
    const at = S.p || A;
    for (let k = 0; k < 36; k++) __lnMote([at[0] + (__lnRnd() - 0.5) * 0.1, at[1] + (__lnRnd() - 0.5) * 0.1, at[2] + (__lnRnd() - 0.5) * 0.1], S.col, (0.12 + __lnRnd() * 0.14) * (m.scale.x || 1));
    return;
  }
  const hidden = m.visible === false;
  S.L.visible = !hidden; S.chainP.visible = !hidden;
  if (hidden) return;
  // (on its chain: a point that moves on by its own pace and falls, held at the chain's length from the hook)
  if (!S.p) { S.p = [A[0], A[1], A[2] - S.len]; S.q = S.p.slice(); }
  const h = Math.min(1 / 30, dt || 0), p = S.p, q = S.q;
  const vx = (p[0] - q[0]) * 0.97, vy = (p[1] - q[1]) * 0.97, vz = (p[2] - q[2]) * 0.97;
  q[0] = p[0]; q[1] = p[1]; q[2] = p[2];
  p[0] += vx; p[1] += vy; p[2] += vz - __lnG * h * h;
  const dx = p[0] - A[0], dy = p[1] - A[1], dz = p[2] - A[2], d = Math.hypot(dx, dy, dz) || 1e-6;
  p[0] = A[0] + (dx / d) * S.len; p[1] = A[1] + (dy / d) * S.len; p[2] = A[2] + (dz / d) * S.len;
  // (the lantern hung under its point, its top toward the chain; the chain from the hook to its top)
  __lnV.set(A[0] - p[0], A[1] - p[1], A[2] - p[2]).normalize();
  S.L.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), __lnV);
  S.L.position.set(p[0] - __lnV.x * S.hh * 0.62, p[1] - __lnV.y * S.hh * 0.62, p[2] - __lnV.z * S.hh * 0.62);
  S.chainP.position.set((A[0] + p[0]) / 2, (A[1] + p[1]) / 2, (A[2] + p[2]) / 2);
  S.chainP.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), __lnV); S.chain.scale.y = S.len;
  // (the light breathes a little)
  S.glow.material.opacity = 0.85 + 0.15 * Math.sin(__world.time * 5.3);
}
`;
}
