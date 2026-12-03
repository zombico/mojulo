/**
 * In-page script: A DRAGGED FLAIL (a figure's `drag`: its weapon's chain and ball the page's, the haft's own end an
 * iron eye, equipment/heads.js `eye`). From the haft's end a chain of links hangs to a spiked ball, swung by the hand
 * as it moves (a rope of points under gravity, each link its length), lying on the floor where the hand is low enough
 * and dragged behind the body as it walks; where the ball scrapes the floor at pace it throws sparks (hot motes thrown up
 * and falling, fading orange), and where it is brought down hard on the floor a burst of them. It lights nothing and
 * strikes nothing: the blow is the director's, its hazard and its hit (worlds/controllable/boss.js); this is what the
 * eye sees the weapon do.
 *
 *   figure.drag  { hand: 'L' | 'R', ball? (the ball's radius, metres on the figure), slack? (the chain's length over the
 *                eye's height above the floor at the first frame: over 1 the ball lies on the floor), links?, iron?
 *                (the chain's and ball's colour), spark? (the sparks' colour) }
 *                or { hand, tip: true, dust?, spark? }: no chain, the held weapon's own point (a blade's, a hammer's head): where
 *                it runs near the floor at pace it kicks sand (`dust`, its colour) up behind it, and where it is driven
 *                down a burst of it, embers thrown up out of the burst where it says `spark` (their colour)
 *
 * The haft's end is found once on the figure's own geometry: of the corners its hand's bone carries alone (the hand and
 * what it holds), the farthest from the hand's joint, in the rest frame; each frame the hand's bone carries it.
 * Emitted only when some figure says `drag` (controllable/index.js); absent, not a byte of it.
 */
export function flailDragScript() {
  return `
// --- a dragged flail: a chain and a spiked ball from a held haft's end, swung, dragged on the floor, sparking ---
const __fdV = new THREE.Vector3(), __fdG = 9.8;
let __fdSeed = 0x5eed1;
const __fdRnd = () => { __fdSeed = (Math.imul(__fdSeed, 1664525) + 1013904223) >>> 0; return __fdSeed / 4294967296; };
let __fdSparkTex = null;
const __fdSparks = [];
function __fdTex() {
  if (__fdSparkTex) return __fdSparkTex;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return (__fdSparkTex = new THREE.CanvasTexture(c));
}
function __fdSpark(at, v, col, s, floor) {
  let p = __fdSparks.find((q) => !q.on);
  if (!p) {
    if (__fdSparks.length >= 160) return;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: __fdTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    spr.raycast = function () {}; spr.renderOrder = 6; scene.add(spr); p = { spr }; __fdSparks.push(p);
  }
  p.on = true; p.age = 0; p.life = 0.25 + __fdRnd() * 0.35; p.pos = at.slice(); p.vel = v; p.s = s; p.floor = floor;
  p.spr.material.color.set(col); p.spr.visible = true; p.spr.position.set(at[0], at[1], at[2]);
}
function __fdSparksTick(dt, col2) {
  for (const p of __fdSparks) {
    if (!p.on) continue;
    p.age += dt;
    if (p.age >= p.life) { p.on = false; p.spr.visible = false; continue; }
    p.vel[2] -= __fdG * dt;
    for (let k = 0; k < 3; k++) p.pos[k] += p.vel[k] * dt;
    if (p.pos[2] < p.floor) { p.pos[2] = p.floor; p.vel[2] *= -0.35; p.vel[0] *= 0.6; p.vel[1] *= 0.6; }
    const u = p.age / p.life;
    p.spr.position.set(p.pos[0], p.pos[1], p.pos[2]);
    p.spr.scale.setScalar(p.s * (1 - 0.6 * u));
    p.spr.material.opacity = 1 - u * u;
    if (u > 0.35) p.spr.material.color.set(col2);
  }
}
// the haft's end on the figure, in the rest frame (see the header): the farthest corner its hand's bone carries alone
function __fdTip(rig, hi) {
  const fig = rig.fig, h = fig.bones[hi].head, best = { d: -1, p: null };
  const look = (pos, idx, wgt) => {
    for (let i = 0; i < pos.count; i++) {
      if (idx && !(idx.getX(i) === hi && wgt.getX(i) > 0.95)) continue;
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), d = (x - h[0]) ** 2 + (y - h[1]) ** 2 + (z - h[2]) ** 2;
      if (d > best.d) { best.d = d; best.p = [x, y, z]; }
    }
  };
  const own = rig.boneMeshes[hi];
  if (own && own.isMesh && !own.isSkinnedMesh) look(own.geometry.getAttribute('position'), null, null);
  const group = own && own.parent;
  if (group) group.traverse((o) => { if (o.isSkinnedMesh && o.geometry.getAttribute('skinIndex')) look(o.geometry.getAttribute('position'), o.geometry.getAttribute('skinIndex'), o.geometry.getAttribute('skinWeight')); });
  return best.p;
}
function __fdBuild(D, sc) {
  const iron = new THREE.MeshLambertMaterial({ color: D.iron || '#4a5048', emissive: '#14161a' });
  const links = [], n = D.n, rb = (D.ball || 0.09) * sc;
  const linkG = new THREE.TorusGeometry(rb * 0.42, rb * 0.11, 5, 10);
  for (let i = 0; i < n; i++) { const l = new THREE.Mesh(linkG, iron); l.raycast = function () {}; scene.add(l); links.push(l); }
  const ball = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(rb, 1), iron); core.raycast = function () {}; ball.add(core);
  const spikeG = new THREE.ConeGeometry(rb * 0.28, rb * 0.75, 5);
  for (const [lat, nS, off] of [[-0.6, 6, 0], [0, 7, 0.45], [0.6, 6, 0], [-1.5708, 1, 0], [1.5708, 1, 0]]) for (let k = 0; k < nS; k++) {
    const az = off + (2 * Math.PI * k) / nS, d = new THREE.Vector3(Math.cos(lat) * Math.cos(az), Math.cos(lat) * Math.sin(az), Math.sin(lat));
    const sp = new THREE.Mesh(spikeG, iron); sp.raycast = function () {};
    sp.position.copy(d).multiplyScalar(rb * 1.1); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); ball.add(sp);
  }
  scene.add(ball);
  return { links, ball, rb };
}
// A BLADE'S TIP IN THE SAND (a figure's \`drag: { tip: true, dust? }\`): no chain, the held weapon's own point; where it
// runs near the floor at pace it kicks the sand up behind it, and where it is driven down onto the floor a burst of it
// (and, with \`spark\`, embers thrown up out of the burst: a hammer's head on stone)
const __fdDust = [];
function __fdPuff(at, v, col, s, life) {
  let p = __fdDust.find((q) => !q.on);
  if (!p) {
    if (__fdDust.length >= 120) return;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: __fdTex(), transparent: true, depthWrite: false, fog: true }));
    spr.raycast = function () {}; spr.renderOrder = 5; scene.add(spr); p = { spr }; __fdDust.push(p);
  }
  p.on = true; p.age = 0; p.life = life; p.pos = at.slice(); p.vel = v; p.s = s; p.spr.material.color.set(col); p.spr.visible = true;
}
function __fdDustTick(dt) {
  for (const p of __fdDust) {
    if (!p.on) continue;
    p.age += dt;
    if (p.age >= p.life) { p.on = false; p.spr.visible = false; continue; }
    p.vel[2] -= 0.6 * dt; for (let k = 0; k < 3; k++) { p.pos[k] += p.vel[k] * dt; p.vel[k] *= 1 - Math.min(1, dt * 1.6); }
    const u = p.age / p.life; p.spr.position.set(p.pos[0], p.pos[1], p.pos[2]); p.spr.scale.setScalar(p.s * (0.6 + 1.4 * u)); p.spr.material.opacity = 0.55 * (1 - u) * Math.min(1, u * 6);
  }
}
function __fdTipSand(e, m, rig, dt, S) {
  m.updateMatrixWorld(true);
  __fdV.set(S.tip[0], S.tip[1], S.tip[2]).applyMatrix4(rig.boneMeshes[S.hi].matrix); m.localToWorld(__fdV);
  const T = [__fdV.x, __fdV.y, __fdV.z], floor = e.transform.pos[2] - ((e.rule && e.rule.eye) || 0), h = T[2] - floor, col = S.D.dust || '#c9b089', sc = m.scale.x || 1;
  const L = S.last, step = dt || 0;
  if (L && step > 0 && !(e.gone || m.visible === false)) {
    const vx = (T[0] - L[0]) / step, vy = (T[1] - L[1]) / step, vz = (T[2] - L[2]) / step, sp = Math.hypot(vx, vy);
    // (dragged: near the floor at pace, sand kicked up behind the point)
    if (h < 0.35 && sp > 0.6) {
      S.acc += (sp - 0.6) * 10 * step;
      while (S.acc >= 1) { S.acc -= 1; __fdPuff([T[0], T[1], floor + 0.05], [-vx * 0.08 + (__fdRnd() - 0.5) * 0.6, -vy * 0.08 + (__fdRnd() - 0.5) * 0.6, 0.3 + __fdRnd() * 0.5], col, (0.25 + __fdRnd() * 0.2) * sc, 0.8 + __fdRnd() * 0.6); }
    }
    // (driven down: a burst where the point meets the floor)
    if (h < 0.25 && vz < -3 && __world.time - S.hit > 0.4) {
      S.hit = __world.time;
      for (let k = 0; k < 18; k++) { const a = __fdRnd() * Math.PI * 2, o = 0.8 + __fdRnd() * 1.6; __fdPuff([T[0], T[1], floor + 0.05], [Math.cos(a) * o, Math.sin(a) * o, 0.6 + __fdRnd() * 1.2], col, (0.35 + __fdRnd() * 0.3) * sc, 1 + __fdRnd() * 0.6); }
      // (a head of iron brought down on stone (\`spark\`): embers thrown up out of the burst, falling and bouncing)
      if (S.D.spark) for (let k = 0; k < 30; k++) { const a = __fdRnd() * Math.PI * 2, o = 0.8 + __fdRnd() * 2.4; __fdSpark([T[0], T[1], floor + 0.06], [Math.cos(a) * o, Math.sin(a) * o, 1.6 + __fdRnd() * 3.2], S.D.spark, (0.08 + __fdRnd() * 0.08) * sc, floor); }
    }
  }
  S.last = T;
  if (__fdDust.t !== __world.time) { __fdDust.t = __world.time; __fdDustTick(step); }
  if (S.D.spark && __fdSparks.t !== __world.time) { __fdSparks.t = __world.time; __fdSparksTick(step, '#ff6a20'); }
}
function __flailDrag(e, m, rig, dt) {
  const D0 = rig.fig.drag;
  if (!D0) return;
  let S = rig.__fd;
  if (S === null) return;
  if (!S) {
    const hi = rig.fig.bones.findIndex((b) => b.id === 'hand' + (D0.hand === 'R' || D0.hand === 'right' ? 'R' : 'L'));
    const tip = hi >= 0 ? __fdTip(rig, hi) : null;
    if (!tip) { rig.__fd = null; return; }
    const D = { ...D0, n: Math.max(4, Math.min(16, D0.links || 9)) };
    S = rig.__fd = D0.tip ? { D, hi, tip, last: null, hit: 0, acc: 0 } : { D, hi, tip, pts: null, prev: null, L: 0, seg: 0, ...__fdBuild(D, m.scale.x || 1), hit: 0 };
  }
  if (S.D.tip) { __fdTipSand(e, m, rig, dt, S); return; }
  const D = S.D, n = D.n;
  m.updateMatrixWorld(true);
  const bone = rig.boneMeshes[S.hi];
  __fdV.set(S.tip[0], S.tip[1], S.tip[2]).applyMatrix4(bone.matrix);
  m.localToWorld(__fdV);
  const A = [__fdV.x, __fdV.y, __fdV.z], floor = e.transform.pos[2] - ((e.rule && e.rule.eye) || 0) + S.rb, gone = e.gone || (m.visible === false);
  S.ball.visible = !gone; for (const l of S.links) l.visible = !gone;
  if (gone) return;
  if (!S.pts) {
    // (its length: the eye's height over the floor at its first frame, by its slack; laid down from the eye, then behind)
    S.L = Math.max(0.3, (A[2] - floor) * (D.slack || 1.3)); S.seg = S.L / n;
    const h = e.transform.heading || 0, bx = -Math.cos(h), by = -Math.sin(h);
    S.pts = []; for (let i = 0; i <= n; i++) { const t = (i * S.seg), down = Math.min(t, A[2] - floor), back = t - down; S.pts.push([A[0] + bx * back, A[1] + by * back, A[2] - down]); }
    S.prev = S.pts.map((p) => p.slice());
  }
  const h0 = Math.min(1 / 30, dt || 0), steps = 2, hs = h0 / steps;
  let scrape = 0, slam = 0;
  for (let st = 0; st < steps && hs > 0; st++) {
    // (a rope of points: each moves on by its own pace and falls; the first the eye's)
    for (let i = 1; i <= n; i++) {
      const p = S.pts[i], q = S.prev[i], on = p[2] <= floor + 0.002, k = on ? 0.82 : 0.995;
      const vx = (p[0] - q[0]) * k, vy = (p[1] - q[1]) * k, vz = (p[2] - q[2]) * 0.995;
      q[0] = p[0]; q[1] = p[1]; q[2] = p[2];
      p[0] += vx; p[1] += vy; p[2] += vz - __fdG * hs * hs;
    }
    S.pts[0][0] = A[0]; S.pts[0][1] = A[1]; S.pts[0][2] = A[2];
    for (let it = 0; it < 8; it++) {
      for (let i = 0; i < n; i++) {
        const a = S.pts[i], b = S.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-6, f = (d - S.seg) / d;
        // (the eye held; the ball's end heavier than a link)
        const wa = i === 0 ? 0 : 0.5, wb = i === 0 ? 1 : 0.5;
        a[0] += dx * f * wa; a[1] += dy * f * wa; a[2] += dz * f * wa;
        b[0] -= dx * f * wb; b[1] -= dy * f * wb; b[2] -= dz * f * wb;
      }
      for (let i = 1; i <= n; i++) { const p = S.pts[i], fl = i === n ? floor : floor - S.rb * 0.8; if (p[2] < fl) p[2] = fl; }
    }
    const B = S.pts[n], Q = S.prev[n], vz = (B[2] - Q[2]) / hs, sp = Math.hypot(B[0] - Q[0], B[1] - Q[1]) / hs;
    if (B[2] <= floor + 0.003) { scrape = Math.max(scrape, sp); if (vz < -2.5) slam = Math.max(slam, -vz); }
  }
  // (drawn: each link on its stretch, turned along it and a quarter on the one before; the ball at the end)
  for (let i = 0; i < n; i++) {
    const a = S.pts[i], b = S.pts[i + 1], l = S.links[i];
    l.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    __fdV.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    l.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), __fdV);
    if (i % 2) l.rotateX(Math.PI / 2);
  }
  const B = S.pts[n], Bp = S.pts[n - 1];
  S.ball.position.set(B[0], B[1], B[2]);
  S.ball.rotation.z += (Math.hypot(B[0] - Bp[0], B[1] - Bp[1]) > 0 ? scrape * (dt || 0) * 2 : 0);
  // SPARKS: a ball scraping the floor at pace throws them up and back; one brought down hard, a burst
  const col = D.spark || '#ffc060', col2 = '#ff6a20', at = [B[0], B[1], floor - S.rb + 0.02];
  const rate = scrape > 0.3 ? (scrape - 0.3) * 44 : 0;
  S.acc = (S.acc || 0) + rate * (dt || 0);
  const burst = slam > 0 && (__world.time - S.hit > 0.25) ? Math.min(40, Math.round(slam * 4)) : 0;
  if (burst) S.hit = __world.time;
  let nS = Math.floor(S.acc) + burst; S.acc -= Math.floor(S.acc);
  const mv = [B[0] - S.prev[n][0], B[1] - S.prev[n][1]], ml = Math.hypot(mv[0], mv[1]) || 1;
  while (nS-- > 0) {
    const a = __fdRnd() * Math.PI * 2, up = 1.2 + __fdRnd() * 2.6, out = 0.6 + __fdRnd() * 1.8, back = burst ? 0 : -1.2;
    const v = [Math.cos(a) * out + (mv[0] / ml) * back, Math.sin(a) * out + (mv[1] / ml) * back, up];
    __fdSpark(at, v, col, (0.09 + __fdRnd() * 0.08) * (m.scale.x || 1), floor - S.rb);
  }
  // (the sparks move once a frame, whichever body threw them)
  if (__fdSparks.t !== __world.time) { __fdSparks.t = __world.time; __fdSparksTick(dt || 0, col2); }
}
`;
}
