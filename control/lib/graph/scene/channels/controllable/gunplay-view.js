// In-page script: the GUNPLAY view (gameworld/arms-kit.js, worlds/controllable/gunplay.js) — what a shooter sees and
// presses with its carried arms. Emitted only into a page whose world has a gunplay rule, after the controllable
// channel's own script (it wraps __readInput and stepControllable, so every other page keeps every byte).
//
//   INPUT   the right mouse aims down the sights (held), Shift steadies a scope (held), R reloads (it no longer cycles
//           here: the wheel and 1–5 switch), the wheel steps the slots that are held; with a look camera A and D
//           strafe (the mouse turns).
//   VIEW    the camera closes to the sight's power as the sights come up (the field of view divided by it), the climb
//           of a spray lifts the view, a scope up shows its picture (the black round, the crosshair and its marks) and
//           hides the gun; the breath held is a bar under it, red while the body wants air.
//   THE GUN IN HAND (first person, a camera that rides the eye): the arm as its parts' boxes (arm-kit's view) in the
//           right hand below the eye, brought to the eye along its sight line as the sights come up (the rear sight at
//           its eye relief); it bobs with the stride, lags the look, kicks back with each round, dips and turns to
//           reload, and switches as two halves (the outgoing lowered out of view over its swapOut, the incoming raised
//           over its swapIn); a bow is drawn with the button held (the string back by the draw, an arrow on it while one
//           is nocked), and its arrows fly as shafts along their flight.
//   THE GUN IN THE HERO'S HANDS (a camera off the eye: over the shoulder, a chase): the same arm in its own frame,
//           carried by the body: the chest side-on to the line, a long gun's butt in the right shoulder's pocket and a
//           pistol out at the arms' reach, at a low ready until the sights come up or a round goes, each hand closed on
//           its station (the kit's view.hands, arms/handling.js); laid over the rig's pose each time it is posed.
//   THE HANDS (first person): gloved hands and sleeves closed on the gun's stations, the support hand to the magazine
//           through a reload, a knife drawn in it and cut on V (a quick knife, rule.knife), a reach and a grab for what
//           is picked up or used.
// The viewmodel draws over the world (its depth cleared before it), so it never sinks into a wall.
import { viewHand } from '../../../equipment/arms/view-hand.js';

export function gunplayScript({ held = false } = {}) {
  return `
// ── GUNPLAY ──
const __GP = { aim: false, breath: false, reload: false, wheel: 0, kick: 0, shots: {}, slot: -1, prev: -1, views: {}, bob: 0, lag: [0, 0], lastH: null, lastP: null, fov0: null, fovSet: null, arrows: new Map(), scene: false };
__canvas.addEventListener('mousedown', (ev) => { if (ev.button === 2) __GP.aim = true; });
window.addEventListener('mouseup', (ev) => { if (ev.button === 2) __GP.aim = false; });
__canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
__canvas.addEventListener('wheel', (ev) => { __GP.wheel += ev.deltaY > 0 ? 1 : -1; ev.preventDefault(); }, { passive: false });
window.addEventListener('keydown', (ev) => { if (ev.code === 'KeyV' && !ev.repeat && __world.camera && __world.camera.rule && __world.camera.rule.type === 'eye') __GP.melee = true; if (ev.code === 'KeyR' && !ev.repeat) __GP.reload = true; if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') __GP.breath = true; });
window.addEventListener('keyup', (ev) => { if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') __GP.breath = false; });
window.addEventListener('blur', () => { __GP.aim = false; __GP.breath = false; });
const __gpRead0 = __readInput;
__readInput = function () {
  const inp = __gpRead0(), p = __world.pilotId && __world.byId[__world.pilotId];
  const lo = p && p.rule && p.rule.gunplay && Array.isArray(p.rule.loadout) ? p.rule.loadout : null;
  if (!lo) { __GP.wheel = 0; __GP.reload = false; return inp; }
  if (__held.KeyR) inp.cycle = 0;   // R reloads in a gunplay world; the wheel and 1-5 switch
  // a look camera's A and D strafe (a shooter moves and strafes with the sights up), the mouse turns
  if (__MOUSELOOK && inp.turn && !inp.strafe) { inp.strafe = inp.turn; inp.turn = 0; }
  if (__GP.wheel) { const n = lo.length, H = p.loadoutHeld, d = __GP.wheel > 0 ? 1 : -1; let i = p.loadoutIdx || 0; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!H || H[i]) break; } if (i !== (p.loadoutIdx || 0)) inp.slot = i + 1; }
  __GP.wheel = 0;
  inp.aim = __GP.aim ? 1 : 0; inp.breath = __GP.breath ? 1 : 0; inp.reload = __GP.reload ? 1 : 0; __GP.reload = false;
  if (__GP.melee) { inp.melee = 1; __GP.melee = false; }
  return inp;
};
// the scope's picture and the breath's bar
const __gpScope = document.createElement('div');
__gpScope.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;z-index:6;background:radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 0 33vmin, rgba(0,0,0,0.55) 33.6vmin, #000 35vmin)';
__gpScope.innerHTML = '<svg viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid meet" style="position:absolute;inset:0;width:100%;height:100%"><g stroke="#111" stroke-width="0.35" fill="none"><line x1="-66" y1="0" x2="-3" y2="0"/><line x1="3" y1="0" x2="66" y2="0"/><line x1="0" y1="-66" x2="0" y2="-3"/><line x1="0" y1="3" x2="0" y2="66"/><line x1="-66" y1="0" x2="-30" y2="0" stroke-width="1.6"/><line x1="30" y1="0" x2="66" y2="0" stroke-width="1.6"/><line x1="0" y1="30" x2="0" y2="66" stroke-width="1.6"/></g><g fill="#111">' + [-24, -16, -8, 8, 16, 24].map((k) => '<circle cx="' + k + '" cy="0" r="0.7"/><circle cx="0" cy="' + k + '" r="0.7"/>').join('') + '</g><circle r="0.45" fill="#c22"/></svg><div style="position:absolute;left:50%;top:calc(50% + 37vmin);width:18vmin;height:0.8vmin;margin-left:-9vmin;background:rgba(255,255,255,0.15)"><div data-breath style="height:100%;width:100%;background:#cfe8ff"></div></div>';
document.body.appendChild(__gpScope);
const __gpBreath = __gpScope.querySelector('[data-breath]');
const __gpD = Math.PI / 180;
// the arm's view: its parts' boxes, item frame (x across, y up, z along the bore, cm) turned onto the camera's (the bore
// along -z, up +y: a half turn about y); \`held\`, the item's own frame in metres, for a body to carry (__gpHold)
// THE VIEW'S MATERIAL: on a page drawn as form (the seventh generation: channels/form.js hands its light, \`__mojForm.light\`)
// the gun and the hands are lit by the room's own light, the live lamps nearest the eye and the ambient, each face by
// the way it looks (its normal from the surface itself), a metal's highlight on the gun and a cloth's on the hands; on a
// painted page they are the paint they were, shaded by which way each face looks. \`lit\`: whether a colour is laid unshaded
function __gpLit() { return !!(window.__mojForm && window.__mojForm.light); }
function __gpMatOf(kind, side) {
  const FL = window.__mojForm && window.__mojForm.light;
  if (!FL) return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, ...(side ? { side } : {}) });
  const K = FL.K, U = FL.U, sp = kind === 'metal' ? [0.5, 42] : [0.05, 8];
  return new THREE.ShaderMaterial({ vertexColors: true, transparent: true, ...(side ? { side } : {}),
    uniforms: { uFLp: U.uFLp, uFLk: U.uFLk, uFLr: U.uFLr, uFFall: U.uFFall, uFAmb: U.uFAmb, uGpSpec: { value: new THREE.Vector2(sp[0], sp[1]) } },
    vertexShader: ['varying vec3 vC;', 'varying vec3 vV;', '#include <common>', '#include <logdepthbuf_pars_vertex>',
      'void main() { vC = color; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vV = mv.xyz; gl_Position = projectionMatrix * mv;', '#include <logdepthbuf_vertex>', '}'].join('\\n'),
    fragmentShader: ['uniform vec3 uFLp[' + K + '];', 'uniform vec3 uFLk[' + K + '];', 'uniform float uFLr[' + K + '];', 'uniform float uFFall;', 'uniform vec3 uFAmb;', 'uniform vec2 uGpSpec;',
      'varying vec3 vC;', 'varying vec3 vV;', '#include <common>', '#include <logdepthbuf_pars_fragment>', 'void main() {', '#include <logdepthbuf_fragment>',
      '  vec3 N = normalize( cross( dFdx( vV ), dFdy( vV ) ) ), V = normalize( - vV ); if ( dot( N, V ) < 0.0 ) N = - N;',
      // (the ambient mostly by its level, a little by its hue: a blue sky's fill does not paint a black gun blue; and a
      // floor under it, as an eye held on a thing in its own hands still makes it out in a dim room)
      '  float la = dot( uFAmb, vec3( 0.2126, 0.7152, 0.0722 ) ); vec3 amb = mix( vec3( la ), uFAmb, 0.3 );',
      '  vec3 sum = ( amb * 1.5 + vec3( 0.22 ) ) * ( 0.85 + 0.25 * N.y ), spec = vec3( 0.0 );',
      '  for ( int i = 0; i < ' + K + '; i++ ) { vec3 d = uFLp[ i ] - vV; float r = length( d ); vec3 L = d / max( r, 1e-3 );',
      // (a lamp's live reach is the relief's, a few metres: what is held at the eye stands in the room's whole light,
      // its bounce with it, so a lamp reaches it from 2.2 times as far)
      '    float t = clamp( 1.0 - max( r, 1.1 ) / ( uFLr[ i ] * 2.2 ), 0.0, 1.0 ); vec3 c = uFLk[ i ] * pow( t * t, uFFall ); float nl = max( dot( N, L ), 0.0 );',
      '    sum += c * nl; spec += c * nl * uGpSpec.x * pow( max( dot( N, normalize( L + V ) ), 0.0 ), uGpSpec.y ); }',
      '  float fr = pow( 1.0 - max( dot( N, V ), 0.0 ), 4.0 );',
      '  gl_FragColor = vec4( pow( vC, vec3( 2.2 ) ) * sum * 1.6 + spec + amb * fr * uGpSpec.x * 0.6, 1.0 );',
      '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\\n') });
}
function __gpBuild(g, held) {
  const f = held ? 1 : -1;
  const grp = new THREE.Group(), mats = new Map();
  // (the world's faces carry their light baked: a box is shaded the same way, by which way each face looks)
  const LIT = __gpLit(), mat = () => { if (!mats.has(0)) mats.set(0, __gpMatOf('metal')); return mats.get(0); };
  const shade = (geo, c) => {
    const base = new THREE.Color(c), n = geo.attributes.normal, col = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const k = LIT ? 1 : n.getY(i) > 0.5 ? 1.25 : n.getY(i) < -0.5 ? 0.55 : Math.abs(n.getX(i)) > 0.5 ? 0.85 : 1.0; col[3 * i] = Math.min(1, base.r * k + 0.04); col[3 * i + 1] = Math.min(1, base.g * k + 0.04); col[3 * i + 2] = Math.min(1, base.b * k + 0.05); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
  };
  const slab = (s, at, c, into) => { const m = new THREE.Mesh(shade(new THREE.BoxGeometry(s[0], s[1], s[2]), c), mat()); m.position.set(at[0], at[1], at[2]); (into || grp).add(m); return m; };
  const box = (lo, hi, c, into) => slab([0, 1, 2].map((i) => Math.max(0.15, hi[i] - lo[i]) / 100), [f * (lo[0] + hi[0]) / 200, (lo[1] + hi[1]) / 200, f * (lo[2] + hi[2]) / 200], c, into);
  const V = { grp, kind: g.view.kind, behind: [] };
  if (g.view.kind === 'bow') {
    // a bow before the eye, canted, left of the line: the riser, two limbs swept back to their tips, the string, an arrow
    const L = (g.view.length || 1.5) / 2, bow = new THREE.Group(); grp.add(bow); bow.rotation.z = -0.32;
    slab([0.028, 0.16, 0.035], [0, 0, 0], '#6a4a2e', bow);
    for (const s of [1, -1]) { const limb = new THREE.Group(); limb.position.set(0, s * 0.08, 0); limb.rotation.x = s * 0.1; bow.add(limb); slab([0.016, L, 0.012], [0, s * L / 2, 0], '#7b5a38', limb); }
    V.tips = [new THREE.Vector3(0, 0.08 + L * Math.cos(0.1), L * Math.sin(0.1)), new THREE.Vector3(0, -(0.08 + L * Math.cos(0.1)), L * Math.sin(0.1))];
    V.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V.tips[0], new THREE.Vector3(0, 0, 0.16), V.tips[1]]), new THREE.LineBasicMaterial({ color: '#e8e2d0' }));
    bow.add(V.string);
    V.arrow = slab([0.006, 0.006, 0.74], [0, 0, 0], '#b8965f', bow); V.bow = bow;
    V.hip = [-0.12, -0.04, -0.62]; V.ads = [-0.03, 0.005, -0.62]; V.brace = 0.16;
  } else {
    // THE ARM ITSELF (opt-in, view.mesh: gameworld/arms-kit.js withArmMeshes): each part the arms library's own faces
    // (its quads, in the item's centimetres, each its own lit colour lifted to read against a wall), a mesh a part about
    // the part's middle, so what moves a part's box moves its mesh (the magazine through a reload). The optic is drawn
    // from the hip and gives way to its hood at the sights (a solid optic would blind the eye behind it)
    const MS = g.view.mesh || null, drawn = {};
    if (MS) {
      const pal = MS.cols.map((c) => { const k = new THREE.Color(c); return [Math.min(1, k.r * 1.7 + 0.07), Math.min(1, k.g * 1.7 + 0.07), Math.min(1, k.b * 1.7 + 0.08)]; });
      const armMat = __gpMatOf('metal', THREE.DoubleSide);
      for (const P of MS.parts) {
        const n = P.ci.length, pos = new Float32Array(n * 18), col = new Float32Array(n * 18), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (let i = 0; i < P.q.length; i += 3) for (let a = 0; a < 3; a++) { if (P.q[i + a] < lo[a]) lo[a] = P.q[i + a]; if (P.q[i + a] > hi[a]) hi[a] = P.q[i + a]; }
        const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], TRI = [0, 1, 2, 0, 2, 3];
        for (let j = 0; j < n; j++) {
          const c = pal[P.ci[j]];
          for (let t = 0; t < 6; t++) {
            const s = j * 12 + TRI[t] * 3, o = j * 18 + t * 3;
            pos[o] = f * (P.q[s] - mid[0]) / 100; pos[o + 1] = (P.q[s + 1] - mid[1]) / 100; pos[o + 2] = f * (P.q[s + 2] - mid[2]) / 100;
          }
          // (shaded by which way the face looks, as a box of the proxy is: a key from above and the eye's side, so the
          // rail's flats, the receiver's chamfers and the handguard's facets read apart)
          const o = j * 18, ux = pos[o + 3] - pos[o], uy = pos[o + 4] - pos[o + 1], uz = pos[o + 5] - pos[o + 2], vx = pos[o + 6] - pos[o], vy = pos[o + 7] - pos[o + 1], vz = pos[o + 8] - pos[o + 2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
          const k = LIT ? 1 : 0.6 + 0.55 * Math.max(0, -0.37 * nx + 0.74 * ny + 0.56 * nz) + 0.14 * Math.max(0, ny);
          for (let t = 0; t < 6; t++) { col[o + t * 3] = Math.min(1, c[0] * k); col[o + t * 3 + 1] = Math.min(1, c[1] * k); col[o + t * 3 + 2] = Math.min(1, c[2] * k); }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const m = new THREE.Mesh(geo, armMat);
        m.position.set(f * mid[0] / 100, mid[1] / 100, f * mid[2] / 100); grp.add(m); drawn[P.part] = m;
        if (P.part === 'stock' || P.part === 'buttpad' || P.part === 'cheek' || P.part === 'optic') V.behind.push(m);
        if (P.part === 'magazine') V.mag = m;
      }
    }
    for (const [lo, hi, c, part] of g.view.boxes) {
      let m;
      // (a part the arm's own mesh draws needs no box; the optic's hood stands for it at the sights)
      if (drawn[part] && part !== 'optic') continue;
      if (part === 'optic') {
        // an optic is a hood round its window, open along the sight line (a solid box would blind the eye behind it)
        const t = 0.25, o = new THREE.Group(); grp.add(o); m = o;
        box([lo[0], lo[1], lo[2]], [lo[0] + t, hi[1], hi[2]], c, o); box([hi[0] - t, lo[1], lo[2]], [hi[0], hi[1], hi[2]], c, o);
        box([lo[0], hi[1] - t, lo[2]], [hi[0], hi[1], hi[2]], c, o); box([lo[0], lo[1], lo[2]], [hi[0], lo[1] + t, hi[2]], c, o);
        if (drawn.optic) { V.hood = o; o.visible = false; }
      } else m = box(lo, hi, c);
      // (the stock and its pad run back past the eye to the shoulder: drawn from the hip, gone at the sights)
      if (part === 'stock' || part === 'buttpad' || part === 'cheek') V.behind.push(m);
      if (part === 'magazine') V.mag = m;
    }
    const gp = g.view.grip, s = g.view.sight, hand = g.view.kind === 'handgun';
    // the hip: the fist below and right of the eye; the sights: the rear sight on the eye's line at its relief
    const fist = hand ? [0.12, -0.13, -0.42] : [0.13, -0.15, -0.3];
    V.hip = [fist[0] + gp[0] / 100, fist[1] - gp[1] / 100, fist[2] + gp[2] / 100];
    const eye = g.view.relief ? g.view.relief / 100 : hand ? 0.42 : 0.17;
    V.ads = [0, -s.y / 100, -eye + s.rear / 100];
  }
  // (carried, it is never footing, cover or a mark: no ray finds it)
  if (held) { grp.matrixAutoUpdate = false; grp.visible = false; grp.traverse((o) => { o.raycast = function () {}; }); return V; }
  // (drawn after the whole world, its glass and its glows too: a material that is not transparent is drawn before every
  // transparent one whatever its order, so the gun's are marked transparent, opaque as they are, to sort with them; else
  // the depth it clears is cleared under the world's panes, and they are drawn through every wall)
  grp.traverse((o) => { if (o.isMesh || o.isLine) { o.renderOrder = 1e6; o.frustumCulled = false; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) m.transparent = true; } });
  let first = null; grp.traverse((o) => { if (!first && o.isMesh) first = o; });
  if (first) { first.renderOrder = 1e6 - 1; first.onBeforeRender = (r) => r.clearDepth(); }
  grp.visible = false; camera.add(grp);
  return V;
}
function __gpEase(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
// THE HANDS (first person): two gloved hands and their forearms, drawn with the gun in the view. A hand is a palm, a
// block of four fingers hinged at the knuckles and a thumb, curled by how closed it is; its sleeve runs from the wrist
// back toward an elbow below and behind the eye, out of the frame. Each frame a hand is posed in the camera's frame (the
// fist's centre, its long axis, its index side, its curl) by what the hands are doing: closed on the gun's stations
// (the kit's view.hands), the support hand to the magazine and back through a reload (the magazine in it), the knife
// drawn in it and cut (rule.knife: a slash, then a thrust, by turns), a reach and a grab for what is picked up or used.
const __gpHands = { R: null, L: null, knife: null, grabT: -1, reserve: null, uses: null, magK: null };
function __gpShadeBox(s, c, at, into) {
  const geo = new THREE.BoxGeometry(s[0], s[1], s[2]), base = new THREE.Color(c), n = geo.attributes.normal, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) { const k = __gpLit() ? 1 : n.getY(i) > 0.5 ? 1.2 : n.getY(i) < -0.5 ? 0.6 : Math.abs(n.getX(i)) > 0.5 ? 0.85 : 1.0; col[3 * i] = Math.min(1, base.r * k + 0.03); col[3 * i + 1] = Math.min(1, base.g * k + 0.03); col[3 * i + 2] = Math.min(1, base.b * k + 0.035); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // (the hands sort with the gun, after the world's glass: see where the gun's order is set)
  const m = new THREE.Mesh(geo, __gpMatOf('cloth'));
  m.position.set(at[0], at[1], at[2]); m.renderOrder = 1e6; m.frustumCulled = false; m.raycast = function () {}; into.add(m); return m;
}
// a hand's own frame: +x its index side, +y wrist to knuckles, the palm toward +z (the right's) or -z (the left's).
// THE HAND IS THE FIGURES' OWN (polygonizer/hero-hand.js, through equipment/arms/view-hand.js): a palm and five jointed
// digits, one mesh, carried at a run of curls from open to a fist; the page blends between two of them, so the fingers
// close as the hand's own rule closes them and nothing is solved here. The left is the right mirrored through its palm
const __GP_HAND = ${JSON.stringify(viewHand())};
function __gpHandBuild(side) {
  const ps = side === 'R' ? 1 : -1, GLOVE = '#8d7656', SLEEVE = '#58604c', D = __GP_HAND;
  const hand = new THREE.Group(), geo = new THREE.BufferGeometry(), pos = new Float32Array(D.n * 3), col = new Float32Array(D.n * 3);
  for (let i = 0; i < D.n; i++) { pos[3 * i] = D.curls[0][3 * i]; pos[3 * i + 1] = D.curls[0][3 * i + 1]; pos[3 * i + 2] = ps * D.curls[0][3 * i + 2]; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(D.tris); geo.computeVertexNormals();
  // (a painted page shades it by which way each part looks, as it shades the gun: the back of the hand lighter)
  const base = new THREE.Color(GLOVE), nn = geo.attributes.normal;
  for (let i = 0; i < D.n; i++) { const k = __gpLit() ? 1 : 0.86 - 0.28 * ps * nn.getZ(i) + 0.1 * nn.getX(i); col[3 * i] = Math.min(1, base.r * k + 0.03); col[3 * i + 1] = Math.min(1, base.g * k + 0.03); col[3 * i + 2] = Math.min(1, base.b * k + 0.035); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, __gpMatOf('cloth', THREE.DoubleSide));
  mesh.renderOrder = 1e6; mesh.frustumCulled = false; mesh.raycast = function () {}; hand.add(mesh);
  // (the sleeve: a cuff no wider than the wrist it ends at, so the hand past it is seen, and the forearm behind it)
  const arm = new THREE.Group(); __gpShadeBox([0.06, 0.3, 0.044], SLEEVE, [0, 0.15, 0], arm); __gpShadeBox([0.078, 0.7, 0.064], SLEEVE, [0, 0.65, 0], arm);
  hand.visible = false; arm.visible = false; camera.add(hand); camera.add(arm);
  // (the elbow the forearm runs toward, in the camera's frame: below, out to the side, beside the eye)
  return { hand, mesh, arm, ps, curl: -1, elbow: side === 'R' ? new THREE.Vector3(0.26, -0.4, 0.04) : new THREE.Vector3(-0.27, -0.38, -0.02) };
}
// the hand closed by its curl (0 open to 1 a fist): its points between the two curls it falls between
function __gpHandCurl(H, curl) {
  const c = Math.max(0, Math.min(1, curl));
  if (Math.abs(c - H.curl) < 0.004) return;
  H.curl = c;
  const D = __GP_HAND, t = c * (D.curls.length - 1), i = Math.min(D.curls.length - 2, Math.floor(t)), f = t - i, A = D.curls[i], B = D.curls[i + 1], P = H.mesh.geometry.attributes.position, a = P.array;
  for (let k = 0; k < a.length; k += 3) { a[k] = A[k] + (B[k] - A[k]) * f; a[k + 1] = A[k + 1] + (B[k + 1] - A[k + 1]) * f; a[k + 2] = H.ps * (A[k + 2] + (B[k + 2] - A[k + 2]) * f); }
  P.needsUpdate = true;
}
// a hand posed: the fist's centre, its long axis and index side (camera frame), how closed (0 open to 1 a fist)
function __gpHandPose(H, fist, a, c, curl) {
  const A = a.clone().normalize(), C = c.clone().addScaledVector(A, -c.dot(A)).normalize(), Z = C.clone().cross(A);
  H.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(C, A, Z));
  const palm = Z.clone().multiplyScalar(H.ps);
  // (the fist's centre is where the fingers close: short of the knuckles, off the palm)
  const W = fist.clone().addScaledVector(A, -0.086).addScaledVector(palm, -0.03);
  H.hand.position.copy(W);
  __gpHandCurl(H, curl);
  // the sleeve from the wrist toward its elbow, a forearm's length
  const back = H.elbow.clone().sub(W), L = Math.min(0.3, back.length());
  H.arm.position.copy(W); H.arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), back.normalize()); H.arm.scale.set(1, L, 1);
  H.hand.visible = true; H.arm.visible = true;
}
function __gpHandsHide() { for (const k of ['R', 'L']) if (__gpHands[k]) { __gpHands[k].hand.visible = false; __gpHands[k].arm.visible = false; } }
// a key pose of the free hand in the camera's frame: the fist, its long axis, its index side (the knife's blade)
const __gpK = (p, a, c) => ({ p: new THREE.Vector3(p[0], p[1], p[2]), a: new THREE.Vector3(a[0], a[1], a[2]), c: new THREE.Vector3(c[0], c[1], c[2]) });
const __gpCuts = [
  // a slash, high on the left across to low on the right, the blade forward and out across the view
  [[0.2, __gpK([-0.24, 0.02, -0.36], [0.5, 0.75, 0.4], [0.55, 0.45, -0.7])], [0.42, __gpK([-0.03, -0.08, -0.52], [0.9, 0.2, 0.4], [0.35, -0.1, -0.93])], [0.66, __gpK([0.2, -0.22, -0.42], [0.5, -0.6, 0.6], [0.6, -0.45, -0.65])]],
  // a thrust, drawn back low with the point up, driven out along the line
  [[0.2, __gpK([-0.1, -0.18, -0.28], [0.15, 0.85, 0.5], [0.3, 0.5, -0.8])], [0.42, __gpK([-0.03, -0.09, -0.7], [0.1, 0.9, 0.4], [0.18, 0.28, -0.94])], [0.66, __gpK([-0.08, -0.14, -0.42], [0.15, 0.85, 0.5], [0.25, 0.4, -0.88])]],
];
function __gpLerpPose(A, B, t) { const k = __gpEase(t); return { p: A.p.clone().lerp(B.p, k), a: A.a.clone().lerp(B.a, k), c: A.c.clone().lerp(B.c, k) }; }
function __gpKnifeBuild(view) {
  const g = new THREE.Group(), it = new THREE.Group();
  // (the blade satin steel, the handle and guard as the kernel finishes them, so the blade reads against the ground)
  for (const [lo, hi, c, part] of view.boxes) __gpShadeBox([0, 1, 2].map((i) => Math.max(0.15, hi[i] - lo[i]) / 100), /^blade/.test(part) ? '#a3a8ad' : c, [0, 1, 2].map((i) => (lo[i] + hi[i]) / 200), it);
  // the item's frame onto the hand's: its z (the blade) the index side, its y the long axis, its x the back of the hand
  it.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)));
  const h = view.hold.at; it.position.copy(new THREE.Vector3(h[0], h[1], h[2]).multiplyScalar(-0.01).applyQuaternion(it.quaternion));
  g.add(it); g.visible = false; return g;
}
// the hands posed for this frame (V the gun's view, its gunplay SG, its reload's progress k or null, the knife's state)
function __gpHandsPose(p, w, V, SG, dt) {
  const hands = SG.view && SG.view.hands;
  if (!hands || V.kind === 'bow') { __gpHandsHide(); return; }
  const R = __gpHands.R || (__gpHands.R = __gpHandBuild('R')), Lh = __gpHands.L || (__gpHands.L = __gpHandBuild('L'));
  V.grp.updateMatrix();
  const M = V.grp.matrix, q = V.grp.quaternion;
  const at = (v) => new THREE.Vector3(-v[0] / 100, v[1] / 100, -v[2] / 100).applyMatrix4(M);
  const dir = (v) => new THREE.Vector3(-v[0], v[1], -v[2]).applyQuaternion(q);
  const pose = (s) => ({ p: at(s.at), a: dir(s.a), c: dir(s.c) });
  // the strong hand never leaves the grip
  const strong = pose(hands.strong);
  __gpHandPose(R, strong.p, strong.a, strong.c, 1);
  // the support hand: on its station (a pistol's wraps the strong one), else what it is doing
  const sup = hands.support ? pose(hands.support) : { p: strong.p.clone().add(new THREE.Vector3(-0.05, -0.02, 0.02)), a: strong.a.clone(), c: strong.c.clone() };
  let L = sup, curl = 0.85, knifeOn = false;
  // a pickup or a use: the hand reaches low and out, closes, and comes back
  if (__gpHands.reserve != null && w.reserve > __gpHands.reserve && !w.reloading) __gpHands.grabT = 0;
  __gpHands.reserve = w.reserve;
  const uses = window.__mojCtrl && window.__mojCtrl.interacts ? window.__mojCtrl.interacts() : 0;
  if (__gpHands.uses != null && uses > __gpHands.uses) __gpHands.grabT = 0;
  __gpHands.uses = uses;
  if (p.knifeT != null) {
    // the knife: drawn from the support station into the cut's keys, and back
    const keys = __gpCuts[(p.knifeCount || 1) % 2], k = p.knifeT;
    const seq = [[0, sup], ...keys.map(([t, P]) => [t, P]), [1, sup]];
    let i = 0; while (i < seq.length - 2 && k > seq[i + 1][0]) i++;
    L = __gpLerpPose(seq[i][1], seq[i + 1][1], (k - seq[i][0]) / Math.max(1e-6, seq[i + 1][0] - seq[i][0]));
    curl = 1; knifeOn = k > 0.06 && k < 0.94;
  } else if (w.reloading && w.reload > 0 && V.mag && SG.view.mag) {
    // the reload: to the magazine's well, the magazine drawn down and away, a fresh one brought up and seated, back
    const k = 1 - w.reloadT / w.reload, well = { p: at(SG.view.mag), a: dir([0, -0.3, 1]), c: dir([0, 1, 0.2]) };
    const out = __gpK([-0.13, -0.25, -0.36], [0.2, -0.3, -0.9], [0.1, 0.95, -0.2]);
    const seq = [[0, sup], [0.22, well], [0.42, out], [0.62, out], [0.78, well], [1, sup]];
    let i = 0; while (i < seq.length - 2 && k > seq[i + 1][0]) i++;
    L = __gpLerpPose(seq[i][1], seq[i + 1][1], (k - seq[i][0]) / Math.max(1e-6, seq[i + 1][0] - seq[i][0]));
    curl = k > 0.15 && k < 0.85 ? 1 : 0.85;
    __gpHands.magK = k > 0.22 && k < 0.78 ? L.p : null;
  } else if (__gpHands.grabT >= 0) {
    const k = __gpHands.grabT, reach = __gpK([-0.1, -0.2, -0.5], [0.1, 0.35, -0.93], [0.95, 0.3, 0.1]);
    L = k < 0.4 ? __gpLerpPose(sup, reach, k / 0.4) : k < 0.55 ? reach : __gpLerpPose(reach, sup, (k - 0.55) / 0.45);
    curl = k < 0.35 ? 0.1 : k < 0.55 ? 1 : 0.85;
    __gpHands.grabT += dt / 0.6; if (__gpHands.grabT >= 1) __gpHands.grabT = -1;
  }
  __gpHandPose(Lh, L.p, L.a, L.c, curl);
  // the magazine rides the hand while it is out of the gun
  if (V.mag) {
    if (V.mag0 == null) V.mag0 = V.mag.position.clone();
    if (w.reloading && __gpHands.magK) V.mag.position.copy(new THREE.Vector3(0, 0.03, Lh.ps * -0.03).applyQuaternion(Lh.hand.quaternion).add(Lh.hand.position).applyMatrix4(M.clone().invert()));
    else V.mag.position.copy(V.mag0);
    V.mag.visible = true;
  }
  // the knife in the support hand while it cuts
  const K = p.rule && p.rule.knife;
  if (K && K.view) {
    if (!__gpHands.knife) { __gpHands.knife = __gpKnifeBuild(K.view); Lh.hand.add(__gpHands.knife); __gpHands.knife.position.set(0, 0.046, -0.012); }
    __gpHands.knife.visible = knifeOn;
  }
}
function __gpFrame(dt) {
  const p = __world.pilotId && __world.byId[__world.pilotId];
  const lo = p && p.rule && p.rule.gunplay && Array.isArray(p.rule.loadout) ? p.rule.loadout : null;
  const idx = p ? p.loadoutIdx || 0 : 0, S = lo ? lo[idx] : null, g = S && S.gunplay, w = p && p.weapon;
  for (const k in __GP.views) __GP.views[k].grp.visible = false;
  __gpHandsHide();
  if (!g || !w) { __gpScope.style.display = 'none'; __GP.scoped = false; return; }
  if (!__GP.scene) { scene.add(camera); if (camera.near > 0.03) { camera.near = 0.03; camera.updateProjectionMatrix(); } __GP.scene = true; }
  const G = p.gp || { aim: 0 }, a = __gpEase(G.aim);
  // (a drawn bow is its own sign of the charge: no charge ring at its muzzle)
  if (typeof __chgRings !== 'undefined' && __chgRings[p.id]) __chgRings[p.id].ring.visible = false;
  // the view's power: the page's own field of view, divided by the sight's power as it comes up
  if (__GP.fovSet == null || Math.abs(camera.fov - __GP.fovSet) > 1e-6) __GP.fov0 = camera.fov;
  const z = 1 + (g.ads.zoom - 1) * a, fov = 2 * Math.atan(Math.tan(__GP.fov0 * __gpD / 2) / z) / __gpD;
  if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
  __GP.fovSet = camera.fov;
  // the climb of a spray lifts the view (the round already leaves along it): part of it, and through a scope all of it,
  // so the scope's crosshair is where the next round goes while the rifle settles
  const scoped = !!g.ads.scope && a > 0.92;
  __GP.scoped = scoped;
  if (w.kickNow) camera.rotateX(w.kickNow * (scoped ? 1 : 0.6) * __gpD);
  const fp = !!(__world.camera && __world.camera.rule && __world.camera.rule.type === 'eye');
  __gpScope.style.display = scoped ? 'block' : 'none';
  if (scoped) { const b = G.tired > 0 ? 1 : (G.breath || 0) / 4; __gpBreath.style.width = Math.round((1 - b) * 100) + '%'; __gpBreath.style.background = G.tired > 0 ? '#e55' : '#cfe8ff'; }
  if (fp && window.__mojMuzzle) __gpMz(p.id, null);
  if (!fp || scoped) return;
  // (a thrown weapon, a hand grenade, has no gun to draw before the eye: its throw is the body's)
  if (g.view && g.view.kind === 'throw') return;
  // the switch: the outgoing lowered over its swapOut, the incoming raised over its swapIn
  if (__GP.slot !== idx) { __GP.prev = __GP.slot; __GP.slot = idx; }
  let show = idx, low = 0;
  if ((p.readyT || 0) > 0 && p.readyMax > 0) {
    const k = 1 - p.readyT / p.readyMax, sw = g.swap || { out: 0.3, in: 0.4 }, cut = sw.out / Math.max(1e-6, sw.out + sw.in);
    if (k < cut && __GP.prev >= 0 && lo[__GP.prev] && lo[__GP.prev].gunplay) { show = __GP.prev; low = __gpEase(k / cut); }
    else low = 1 - __gpEase((k - cut) / Math.max(1e-6, 1 - cut));
  }
  const SG = lo[show].gunplay, key = String(show);
  const V = __GP.views[key] || (__GP.views[key] = __gpBuild(SG));
  // the stride's bob, the look's lag, the round's kick, the reload's dip
  const pos = p.transform.pos, sp = __GP.lastP && dt > 0 ? Math.min(8, Math.hypot(pos[0] - __GP.lastP[0], pos[1] - __GP.lastP[1]) / dt) : 0;
  __GP.lastP = [pos[0], pos[1]];
  __GP.bob += dt * (2 + sp * 1.6);
  const dh = __GP.lastH == null ? 0 : Math.atan2(Math.sin(p.transform.heading - __GP.lastH), Math.cos(p.transform.heading - __GP.lastH));
  __GP.lastH = p.transform.heading;
  const lagK = Math.min(1, dt * 12); __GP.lag[0] += (Math.max(-0.05, Math.min(0.05, dh * 0.6)) - __GP.lag[0]) * lagK; __GP.lag[1] += (0 - __GP.lag[1]) * lagK;
  if (__GP.shots[key] !== undefined && w.shots > __GP.shots[key] && show === idx) __GP.kick = 1;
  __GP.shots[key] = show === idx ? w.shots : __GP.shots[key] ?? 0;
  __GP.kick = Math.max(0, __GP.kick - dt * 9);
  const hipK = 1 - 0.85 * a, mv = Math.min(1, sp / 4);
  const re = w.reloading && w.reload > 0 ? Math.sin(Math.PI * (1 - w.reloadT / w.reload)) : 0;
  const bobX = 0.011 * Math.sin(__GP.bob) * mv * hipK, bobY = 0.008 * Math.abs(Math.cos(__GP.bob)) * mv * hipK + 0.002 * Math.sin(__GP.bob * 0.35) * hipK;
  // (a bow drawn comes onto the line as the sights do)
  const up = V.kind === 'bow' ? Math.max(a, __gpEase(G.draw || 0)) : a;
  const P = [0, 1, 2].map((i) => V.hip[i] + (V.ads[i] - V.hip[i]) * up);
  // (while the knife cuts the strong hand carries the gun aside and down, out of the free hand's way)
  const kn = p.knifeT != null ? Math.min(__gpEase(p.knifeT / 0.15), __gpEase((1 - p.knifeT) / 0.2)) : 0;
  // (a reload tilts the gun over to the right and draws it in, its magazine well toward the support hand)
  const rl = V.kind === 'bow' ? 0 : re;
  V.grp.position.set(P[0] + bobX - __GP.lag[0] * hipK + 0.07 * kn - 0.05 * rl, P[1] - bobY - 0.32 * low - (V.kind === 'bow' ? 0.06 * re : 0.01 * rl) - 0.1 * kn, P[2] + 0.035 * __GP.kick + 0.05 * kn + 0.04 * rl);
  V.grp.rotation.set(-0.9 * low + 0.05 * __GP.kick + (V.kind === 'bow' ? 0.35 * re : 0.12 * rl) + 0.25 * kn, -__GP.lag[0] * 2 * hipK - 0.3 * kn + 0.15 * rl, (V.kind === 'bow' ? 0.45 * re : -0.55 * rl) + 0.05 * Math.sin(__GP.bob) * mv * hipK - 0.35 * kn);
  __gpHandsPose(p, w, V, SG, dt);
  for (const m of V.behind) m.visible = a < 0.3;
  if (V.hood) V.hood.visible = a >= 0.3;
  if (V.kind === 'bow') {
    // the string drawn back by the draw, the arrow on it while one is nocked
    const d = G.draw || 0, nockZ = V.brace + 0.5 * d;
    V.string.geometry.setFromPoints([V.tips[0], new THREE.Vector3(0, 0, nockZ), V.tips[1]]);
    V.arrow.visible = w.ammo > 0 && !w.reloading; V.arrow.position.set(0.012, 0, nockZ - 0.37);
  }
  V.grp.visible = true;
  if (V.kind !== 'bow') { camera.updateMatrixWorld(true); __gpMz(p.id, V.grp.localToWorld(new THREE.Vector3(0, 0, -(SG.view.muzzle || 0) / 100))); }
}
// the bow's arrows: shafts along their flight (the round's own ball drawn small: fxScale)
function __gpArrows() {
  const p = __world.pilotId && __world.byId[__world.pilotId], live = new Set();
  for (const r of __world.projectiles || []) {
    if (!p || r.owner !== p.id || r.smokeTrail) continue;
    live.add(r.id);
    let m = __GP.arrows.get(r.id);
    if (!m) { m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.75, 6), new THREE.MeshStandardMaterial({ color: '#a88a5c' })); scene.add(m); __GP.arrows.set(r.id, m); }
    m.position.set(r.pos[0], r.pos[1], r.pos[2]);
    const v = new THREE.Vector3(r.vel[0], r.vel[1], r.vel[2]); if (v.lengthSq() > 1e-9) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  }
  for (const [id, m] of __GP.arrows) if (!live.has(id)) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); __GP.arrows.delete(id); }
}
// THE GUN IN THE HERO'S HANDS (a camera off the eye: over the shoulder, a chase): the arm drawn in its own frame and
// carried by the body as a shooter carries it. The upper body turns side-on to the line (a long gun's butt in the right
// shoulder's pocket, a pistol out at the arms' reach), the gun points along the look (dipped at a low ready until the
// sights come up or a round goes), and each hand closes on its station (arms/handling.js, the kit's view.hands): the
// fist's centre, its index side, its long axis; the arm reached to it in two bones, the elbow down. Laid over the rig's
// pose each time the rig is posed (its sync wrapped), never accumulated; a rig without the bones carries nothing.
const __gpHeld = {}, __gpV = () => new THREE.Vector3();
// where a drawn gun's muzzle stands in the world, by its holder (the channel's shot effects start there)
const __gpMz = (id, v) => { const M = window.__mojMuzzle || (window.__mojMuzzle = {}); if (v) M[id] = [v.x, v.y, v.z]; else delete M[id]; };
const __gpT = { a: __gpV(), b: __gpV(), c: __gpV(), d: __gpV(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), m2: new THREE.Matrix4(), one: new THREE.Vector3(1, 1, 1), z: new THREE.Vector3(0, 0, 1) };
const __gpA = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function __gpHoldRig(rig) {
  if (rig.__hold !== undefined) return rig.__hold;
  const B = rig.fig.bones, ix = (id) => B.findIndex((b) => b.id === id);
  const side = (s) => {
    const up = ix('upperArm' + s), fo = ix('foreArm' + s) >= 0 ? ix('foreArm' + s) : ix('forearm' + s), hand = ix('hand' + s);
    if (up < 0 || fo < 0 || hand < 0) return null;
    const fingers = []; B.forEach((b, i) => { if (/^(thumb|index|middle|ring|little)[0-9]/.test(b.id) && b.id.slice(-1) === s) fingers.push(i); });
    // the digits as chains from the knuckle out, each with the axis it bends about toward the palm (rest frame)
    const chains = ['thumb', 'index', 'middle', 'ring', 'little'].map((d) => ({ d, bones: [1, 2, 3].map((k) => ix(d + k + s)).filter((i) => i >= 0) })).filter((c) => c.bones.length);
    const h = B[hand], i1 = ix('index1' + s), l1 = ix('little1' + s);
    const a0 = __gpA(h.tail).sub(__gpA(h.head)), hl = a0.length(); a0.normalize();
    const c0 = i1 >= 0 && l1 >= 0 ? __gpA(B[i1].head).sub(__gpA(B[l1].head)) : new THREE.Vector3(0, 1, 0);
    c0.addScaledVector(a0, -c0.dot(a0)).normalize();
    // (the palm: inward on either hand, so the right's is c × a and the left's a × c)
    const palm = s === 'R' ? c0.clone().cross(a0) : a0.clone().cross(c0);
    return { up, fo, hand, fingers, chains, ef: ix('elbowFold' + s), ec: ix('elbowCrease' + s), clav: ix('clavicle' + s), sf: ix('shoulderFold' + s), a0, c0, palm, hl, la: __gpA(B[up].tail).distanceTo(__gpA(B[up].head)), lb: __gpA(B[fo].tail).distanceTo(__gpA(B[fo].head)) };
  };
  const R = side('R'), L = side('L'), lumbar = ix('lumbar') >= 0 ? ix('lumbar') : ix('pelvis'), neck = ix('neck'), head = ix('head');
  if (!R || !L || lumbar < 0 || head < 0) return (rig.__hold = null);
  // the lower body keeps the stride; the rest turns about the spine, the neck and head back to the line
  const lower = new Set(), top = new Set([head]);
  B.forEach((b, i) => { if (/^(pelvis|lumbar|thigh|shank|foot|toes|hipFold|kneeFold)/.test(b.id)) lower.add(i); if (/^(jaw|eye|brow|lid|hair)/.test(b.id)) top.add(i); });
  // (the strong eye at rest, by the head's own length: a little to its right, forward of the skull's base and above it,
  // where a sight is brought to)
  const hb = B[head], hl = __gpA(hb.tail).distanceTo(__gpA(hb.head)), eye = [hb.head[0] + 0.24 * hl, hb.head[1] + 0.65 * hl, hb.head[2] + 1.1 * hl];
  return (rig.__hold = { R, L, lumbar, neck, head, lower, top, eye, torso: ix('torso'), pivot: __gpA(B[lumbar].head), ready: 0, last: -1e9, shots: -1, kick: 0, slot: -1, prev: -1 });
}
// a frame turning rest vectors (a0 exactly, b0 as near as square allows) onto posed ones (a1, b1)
function __gpAlign(a0, b0, a1, b1, q) {
  const basis = (a, b, m) => { const x = a.clone().normalize(), z = x.clone().cross(b).normalize(), y = z.clone().cross(x); return m.makeBasis(x, y, z); };
  const M1 = basis(a1, b1, new THREE.Matrix4()), M0 = basis(a0, b0, new THREE.Matrix4());
  return q.setFromRotationMatrix(M1.multiply(M0.transpose()));
}
// a bone's pose in the rig's frame: head' + q·(v − restHead)
function __gpPut(rig, bi, q, at) {
  const rh = rig.fig.bones[bi].head, mesh = rig.boneMeshes[bi]; if (!mesh) return;
  __gpT.d.set(rh[0], rh[1], rh[2]).applyQuaternion(q);
  mesh.matrix.compose(__gpT.c.copy(at).sub(__gpT.d), q, __gpT.one);
}
const __gpQOf = (rig, bi, q) => { const m = rig.boneMeshes[bi]; return m ? q.setFromRotationMatrix(m.matrix) : q.identity(); };
const __gpHeadOf = (rig, bi, v) => { const h = rig.fig.bones[bi].head, m = rig.boneMeshes[bi]; v.set(h[0], h[1], h[2]); return m ? v.applyMatrix4(m.matrix) : v; };
// a rigid turn about a point, laid over a bone's pose
function __gpTurn(rig, bi, q, at) { const m = rig.boneMeshes[bi]; if (!m) return; __gpT.m.makeRotationFromQuaternion(q); __gpT.m2.makeTranslation(-at.x, -at.y, -at.z); __gpT.m.multiply(__gpT.m2); __gpT.m2.makeTranslation(at.x, at.y, at.z); m.matrix.premultiply(__gpT.m.premultiply(__gpT.m2)); }
// one arm closed on a station: the hand turned onto it, the wrist where the fist's centre lands, the arm reached in two
// bones with the elbow toward its pole, the elbow's fold between the two, the digits closed (by curl)
function __gpReach(rig, A, fist, a1, c1, pole, curl = 1) {
  const qh = __gpAlign(A.a0, A.c0, a1, c1, new THREE.Quaternion());
  const W = fist.clone().sub(A.a0.clone().multiplyScalar(0.5 * A.hl).addScaledVector(A.palm, 0.015).applyQuaternion(qh));
  const S = __gpHeadOf(rig, A.up, __gpV()), d0 = W.clone().sub(S), n = d0.clone().normalize();
  const d = Math.max(Math.abs(A.la - A.lb) + 1e-3, Math.min(A.la + A.lb - 1e-4, d0.length()));
  const x = (A.la * A.la - A.lb * A.lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A.la * A.la - x * x));
  const pd = pole.clone().addScaledVector(n, -pole.dot(n)); if (pd.lengthSq() < 1e-8) pd.set(0, 0, -1); pd.normalize();
  const E = S.clone().addScaledVector(n, x).addScaledVector(pd, h), Wr = S.clone().addScaledVector(n, d);
  A.miss = W.distanceTo(Wr);   // (how far the wrist fell short of where the fist closes: 0 when it reaches)
  const B = rig.fig.bones, dir = (bi) => __gpA(B[bi].tail).sub(__gpA(B[bi].head)).normalize();
  // the upper arm swung from where the stride had it (its twist kept), the forearm twisted with the hand
  const qu0 = __gpQOf(rig, A.up, new THREE.Quaternion()), cur = dir(A.up).applyQuaternion(qu0);
  const qu = new THREE.Quaternion().setFromUnitVectors(cur, E.clone().sub(S).normalize()).multiply(qu0);
  const qf = __gpAlign(dir(A.fo), A.c0, Wr.clone().sub(E), A.c0.clone().applyQuaternion(qh), new THREE.Quaternion());
  __gpPut(rig, A.up, qu, S); __gpPut(rig, A.fo, qf, E);
  if (A.ef >= 0) __gpPut(rig, A.ef, qu.clone().slerp(qf, 0.5), E);
  // (and the elbow's crease, a later hero's bone: the sleeve's ring there goes with the arm, where it stayed with the stride's)
  if (A.ec >= 0) __gpPut(rig, A.ec, qu.clone().slerp(qf, 0.5), E);
  __gpPut(rig, A.hand, qh, Wr);
  // the digits closed round the station: each joint bent toward the palm (the fingers about the line across the
  // knuckles, the thumb across the palm, less), laid out from the hand as the hand now stands; the stride's own finger
  // pose is not kept (a hand on a gun is closed)
  const hr = B[A.hand].head;
  for (const ch of A.chains) {
    const thumb = ch.d === 'thumb', b0 = B[ch.bones[0]], d0 = __gpA(b0.tail).sub(__gpA(b0.head)).normalize();
    const ax = d0.clone().cross(A.palm).normalize().applyQuaternion(qh), bend = thumb ? [0.25, 0.35, 0.3] : [0.95 * curl, 1.05 * curl, 0.7 * curl];
    let q = qh.clone(), at = __gpA(b0.head).sub(__gpA(hr)).applyQuaternion(qh).add(Wr), prev = null;
    ch.bones.forEach((bi, k) => {
      if (prev !== null) at = at.clone().add(__gpA(B[bi].head).sub(__gpA(B[prev].head)).applyQuaternion(q));
      q = new THREE.Quaternion().setFromAxisAngle(ax, bend[k] || 0).multiply(q);
      __gpPut(rig, bi, q, at); prev = bi;
    });
  }
}
function __gpHold(e, m, rig, dt) {
  for (const k in __gpHeld) __gpHeld[k].grp.visible = false;
  if (e.id === __world.pilotId && window.__mojMuzzle) __gpMz(e.id, null);
  const camR = __world.camera && __world.camera.rule;
  if (!camR || camR.handsFree || camR.type === 'eye' || e.id !== __world.pilotId) return;
  const lo = e.rule && e.rule.gunplay && Array.isArray(e.rule.loadout) ? e.rule.loadout : null, w = e.weapon;
  const idx = e.loadoutIdx || 0, S0 = lo && lo[idx];
  if (!S0 || !S0.gunplay || !w || e.swingT != null || e.dodgeT != null || e.staggerT != null || e.tumble || e.downed || e.dead) return;
  const H = __gpHoldRig(rig); if (!H) return;
  // the switch (the outgoing lowered over its swapOut, the incoming raised over its swapIn), as the eye's view has it
  if (H.slot !== idx) { H.prev = H.slot; H.slot = idx; }
  let show = idx, low = 0;
  if ((e.readyT || 0) > 0 && e.readyMax > 0) {
    const k = 1 - e.readyT / e.readyMax, sw = S0.gunplay.swap || { out: 0.3, in: 0.4 }, cut = sw.out / Math.max(1e-6, sw.out + sw.in);
    if (k < cut && H.prev >= 0 && lo[H.prev] && lo[H.prev].gunplay) { show = H.prev; low = __gpEase(k / cut); }
    else low = 1 - __gpEase((k - cut) / Math.max(1e-6, 1 - cut));
  }
  const g = lo[show].gunplay, hands = g.view && g.view.hands;
  if (!hands || g.view.kind === 'bow') return;
  const V = __gpHeld[show] || (__gpHeld[show] = __gpBuild(g, true));
  if (V.grp.parent !== m) m.add(V.grp);
  // the ready: up while the sights are, a round went in the last second, or a burst runs; down at a sprint
  if (H.shots >= 0 && w.shots > H.shots) { H.last = __world.time; H.kick = 1; }
  H.shots = w.shots || 0; H.kick = Math.max(0, H.kick - dt * 9);
  const a = __gpEase((e.gp && e.gp.aim) || 0), want = e.sprinting ? 0 : a > 0.05 || __world.time - H.last < 1 || (w.burstLeft || 0) > 0 ? 1 : 0;
  H.ready += (want - H.ready) * Math.min(1, dt * 10);
  const re = w.reloading && w.reload > 0 ? Math.sin(Math.PI * (1 - w.reloadT / w.reload)) : 0;
  const pistol = g.view.kind === 'handgun';
  // the sight picture: how far the sights are at the eye (the aim up, not stowing, not reloading)
  const sk = a * (1 - low) * (1 - re);
  // the gun's frame: along the look, dipped at a low ready, lower still while stowed, rolled to reload; a round flips its
  // muzzle up (a pistol's more, in the wrists), and it settles as the kick does
  const pitch = (e.transform.pitch || 0) - (1 - H.ready) * (pistol ? 0.7 : 0.5) - low * 0.9 - re * 0.25 + H.kick * (pistol ? 0.16 : 0.05);
  const F = new THREE.Vector3(0, Math.cos(pitch), Math.sin(pitch)), U = new THREE.Vector3(0, -Math.sin(pitch), Math.cos(pitch)), L = new THREE.Vector3(-1, 0, 0);
  if (re) { const qr = new THREE.Quaternion().setFromAxisAngle(F, -0.5 * re); U.applyQuaternion(qr); L.applyQuaternion(qr); }
  const item = (p, o) => o.clone().addScaledVector(L, p[0] / 100).addScaledVector(U, p[1] / 100).addScaledVector(F, p[2] / 100);
  const along = (v) => L.clone().multiplyScalar(v[0]).addScaledVector(U, v[1]).addScaledVector(F, v[2]).normalize();
  // the joints as the stride left them, turned about the spine by a blade
  const P = H.pivot, SR0 = __gpHeadOf(rig, H.R.up, __gpV()), SL0 = __gpHeadOf(rig, H.L.up, __gpV()), N0 = __gpHeadOf(rig, H.neck >= 0 ? H.neck : H.head, __gpV());
  const about = (v, q) => v.clone().sub(P).applyQuaternion(q).add(P);
  // (the stride's own twist of the chest, taken out: a shooter's chest holds still over running legs)
  let swing = 0;
  if (H.torso >= 0) { const v = new THREE.Vector3(1, 0, 0).applyQuaternion(__gpQOf(rig, H.torso, new THREE.Quaternion())); swing = Math.atan2(v.y, v.x); }
  const sp = hands.support, reachL = H.L.la + H.L.lb + 0.5 * H.L.hl;
  // where the gun stands for a blade: a long gun's butt in the right shoulder's pocket (in from the joint, a little
  // forward and down, turned with the chest), a pistol's grip out on the line at the arms' reach, drawn in at the ready;
  // through a reload drawn in toward the chest; and where the support hand closes on it (the nearer station if the far
  // will not reach, the magazine's well through a reload)
  // (the strong eye as the stride holds the head, which the blade does not turn)
  const EYE = __gpV().set(H.eye[0], H.eye[1], H.eye[2]); if (rig.boneMeshes[H.head]) EYE.applyMatrix4(rig.boneMeshes[H.head].matrix);
  // (the sight's rear; off the bore's side where it is: a bazooka's beside its tube, where the eye goes)
  const rear = item([g.view.sight.x || 0, g.view.sight.y, g.view.sight.rear], __gpV()), reachR = H.R.la + H.R.lb + 0.5 * H.R.hl, LIFT = 0.25;
  const place = (blade, pull = 0) => {
    const q = new THREE.Quaternion().setFromAxisAngle(__gpT.z, -blade - swing);
    let O;
    if (hands.butt && !pistol) O = about(SR0, q).add(new THREE.Vector3(-0.07, 0.05, -0.04).applyQuaternion(q)).sub(item(hands.butt, __gpV()));
    else O = about(N0, q).add(new THREE.Vector3(0.05, 0, -0.2)).addScaledVector(F, 0.28 + 0.12 * H.ready).sub(item(hands.strong.at, __gpV()));
    // AIMED, the sights on the strong eye's line along the look: a long gun's butt kept in the shoulder's pocket and
    // lifted a share of the way toward the line (LIFT; the head comes down onto the stock for the rest, below); a pistol
    // pushed out along it to the arms' reach (the sights 0.6 m from the eye, nearer only where the strong arm would not
    // reach), so the gun is on the line the round flies and, over the shoulder, in the frame
    if (sk > 0) {
      let Oa;
      if (hands.butt && !pistol) { const off = EYE.clone().sub(O).sub(rear); Oa = O.clone().addScaledVector(off.addScaledVector(F, -off.dot(F)), LIFT); }
      else {
        const SR = about(SR0, q);
        for (let d = 0.6; d >= 0.3; d -= 0.03) { Oa = EYE.clone().addScaledVector(F, d).sub(rear); if (SR.distanceTo(item(hands.strong.at, Oa)) <= reachR * 0.97) break; }
      }
      O.lerp(Oa, sk);
    }
    O.addScaledVector(F, -0.035 * H.kick - 0.14 * re - pull).addScaledVector(L, 0.06 * re);
    const SL = about(SL0, q);
    let s = sp, fist = null;
    if (sp) {
      if (sp.alt && SL.distanceTo(item(sp.at, O)) > reachL * 0.98) s = sp.alt;
      fist = item(s.at, O);
      if (re && g.view.mag) fist.lerp(item(g.view.mag, O), re);
    }
    return { q, O, s, fist, short: fist ? SL.distanceTo(fist) - reachL * 0.97 : 0 };
  };
  // the upper body side-on to the line (a long gun bladed, a pistol nearly square), and further while the support hand
  // would not reach (the stride swings the left shoulder back; a reload brings the hand to the well)
  let blade = pistol ? 0.18 : 0.62, at = place(blade);
  for (let k = 0; k < 5 && at.short > 0; k++) { blade += 0.08; at = place(blade); }
  // (and last, the gun drawn back along its line, the butt off the pocket and under the arm, as a low ready carries it)
  for (let pull = 0.03; pull <= 0.18 && at.short > 0; pull += 0.03) at = place(blade, pull);
  const B = rig.fig.bones;
  for (let bi = 0; bi < B.length; bi++) {
    if (H.lower.has(bi) && bi !== H.lumbar) continue;
    const k = bi === H.lumbar ? 0.4 : bi === H.neck ? 0.5 : H.top.has(bi) ? 0 : 1;
    if (k) __gpTurn(rig, bi, k === 1 ? at.q : __gpT.q2.setFromAxisAngle(__gpT.z, -(blade + swing) * k), P);
  }
  const O = at.O;
  // THE CHEEK ON THE STOCK (a long gun aimed): what is left between the eye and the sight line once the butt has risen
  // its share, the head takes, turned down and over about the top of the neck (to a limit), so the eye looks down the
  // sights with the stock under the cheek, where the gun brought up to the eye ran its stock through the head
  if (sk > 0 && hands.butt && !pistol) {
    const sp = item([0, g.view.sight.y, g.view.sight.rear], O), res = sp.sub(EYE); res.addScaledVector(F, -res.dot(F));
    const Hp = __gpHeadOf(rig, H.head, __gpV()), r0 = EYE.clone().sub(Hp), r1 = r0.clone().add(res.multiplyScalar(sk));
    const qh = new THREE.Quaternion().setFromUnitVectors(r0.normalize(), r1.normalize()), ang = 2 * Math.acos(Math.min(1, Math.abs(qh.w)));
    if (ang > 0.45) qh.slerp(new THREE.Quaternion(), 1 - 0.45 / ang);
    for (const bi of H.top) __gpTurn(rig, bi, qh, Hp);
  }
  V.grp.matrix.makeBasis(L, U, F).setPosition(O); V.grp.visible = true;
  if (V.mag) V.mag.visible = re < 0.85;
  m.updateMatrixWorld(true); __gpMz(e.id, V.grp.localToWorld(new THREE.Vector3(0, 0, (g.view.muzzle || 0) / 100)));
  // the hands: the strong one on its grip, the support one where it closes
  __gpReach(rig, H.R, item(hands.strong.at, O), along(hands.strong.a), along(hands.strong.c), new THREE.Vector3(0.6, -0.2, -0.8));
  if (at.fist) {
    // still short: the support shoulder reaches forward, the collarbone turned about its root toward the hand (to a limit)
    const A = H.L;
    if (at.short > 0 && A.clav >= 0) {
      const C = __gpHeadOf(rig, A.clav, __gpV()), SL = __gpHeadOf(rig, A.up, __gpV()), r = SL.distanceTo(C);
      const ax = SL.clone().sub(C).cross(at.fist.clone().sub(SL)).normalize(), th = Math.min(0.5, at.short / Math.max(0.05, r));
      if (ax.lengthSq() > 0.5) { const qc = new THREE.Quaternion().setFromAxisAngle(ax, th); for (const bi of [A.clav, A.sf, A.up, A.fo, A.hand, A.ef, A.ec, ...A.fingers]) if (bi >= 0) __gpTurn(rig, bi, qc, C); }
    }
    __gpReach(rig, A, at.fist, along(at.s.a), along(at.s.c), new THREE.Vector3(-0.25, 0, -1), 0.8);
  }
  H.blade = blade;
}
if (typeof __syncRigEntity === 'function') {
  const __gpSync0 = __syncRigEntity;
  __syncRigEntity = function (e, m, rig, dt) { __gpSync0(e, m, rig, dt); if (e.rule && e.rule.gunplay) __gpHold(e, m, rig, dt || 0); };
}
// (what the hands show, for a page's check: each hand drawn, the knife out)
window.__mojCtrl.hands = () => ({ R: !!(__gpHands.R && __gpHands.R.hand.visible), L: !!(__gpHands.L && __gpHands.L.hand.visible), knife: !!(__gpHands.knife && __gpHands.knife.visible && __gpHands.L.hand.visible) });
const __gpStep0 = stepControllable;
stepControllable = (dt, inputOverride) => { __gpStep0(dt, inputOverride); __gpFrame(dt || 0); __gpArrows(); };
${held ? heldScript() : ''}`;
}

// THE GUN IN A WATCHER'S HANDS (a body with a mind whose rule says `armHeld`, its slot's `gunplay` view the arm it
// carries: gameworld/infiltration-room.js): the same arm, the same reach of the hands and turn of the chest as the
// hero's, its posture read off the watcher's alert (worlds/controllable/alert.js `e.alert.up`) rather than a trigger.
//   calm      the patrol carry: the butt in the shoulder's pocket, the muzzle down and across the body, the chest
//             little turned, over the walk
//   search    a high ready: the muzzle a little under the line, the chest turned
//   combat    the attack stance: shouldered, the chest side-on to the line, the gun on the mind's own aim (its heading
//             and its pitch at the target's chest), kicking with each round; its rounds leave from its muzzle
// A body without an alert carries by its trigger: up while it fires and a second after. Emitted only into a page that
// has such a body, so every other page keeps every byte.
function heldScript() {
  return `
const __gpMindHeld = {};
function __gpHoldMind(e, m, rig, dt) {
  const lo = Array.isArray(e.rule.loadout) ? e.rule.loadout : null, S0 = lo && lo[e.loadoutIdx || 0], g = S0 && S0.gunplay, w = e.weapon;
  const V0 = __gpMindHeld[e.id];
  if (V0) V0.grp.visible = false;
  if (window.__mojMuzzle) __gpMz(e.id, null);
  if (!g || !w || !g.view || !g.view.hands || g.view.kind === 'bow' || e.downed || e.dead || e.gone || e.tumble || e.staggerT != null || e.swingT != null || e.takenDown) return;
  const H = __gpHoldRig(rig); if (!H) return;
  const V = V0 || (__gpMindHeld[e.id] = __gpBuild(g, true)), hands = g.view.hands, pistol = g.view.kind === 'handgun';
  if (V.grp.parent !== m) m.add(V.grp);
  // the posture: the alert's weapon up (0 the carry, 1 the stance), else up while it fires
  if (H.shots >= 0 && (w.shots || 0) > H.shots) { H.last = __world.time; H.kick = 1; }
  H.shots = w.shots || 0; H.kick = Math.max(0, H.kick - dt * 9);
  const want = e.alert ? e.alert.up : __world.time - H.last < 1 ? 1 : 0;
  H.ready += (want - H.ready) * Math.min(1, dt * 8);
  const r = __gpEase(H.ready), re = w.reloading && w.reload > 0 ? Math.sin(Math.PI * (1 - w.reloadT / w.reload)) : 0;
  // the gun's frame: on the mind's aim as it comes up, down and across the body as it goes down, rolled to reload
  const pitch = (e.transform.pitch || 0) * r - (1 - r) * (pistol ? 1.0 : 0.85) - re * 0.25, yaw = (1 - r) * (pistol ? 0.2 : 0.5);
  const F = new THREE.Vector3(0, Math.cos(pitch), Math.sin(pitch)), U = new THREE.Vector3(0, -Math.sin(pitch), Math.cos(pitch)), L = new THREE.Vector3(-1, 0, 0);
  const qy = new THREE.Quaternion().setFromAxisAngle(__gpT.z, yaw); F.applyQuaternion(qy); U.applyQuaternion(qy); L.applyQuaternion(qy);
  if (re) { const qr = new THREE.Quaternion().setFromAxisAngle(F, -0.5 * re); U.applyQuaternion(qr); L.applyQuaternion(qr); }
  const item = (p, o) => o.clone().addScaledVector(L, p[0] / 100).addScaledVector(U, p[1] / 100).addScaledVector(F, p[2] / 100);
  const along = (v) => L.clone().multiplyScalar(v[0]).addScaledVector(U, v[1]).addScaledVector(F, v[2]).normalize();
  const P = H.pivot, SR0 = __gpHeadOf(rig, H.R.up, __gpV()), SL0 = __gpHeadOf(rig, H.L.up, __gpV()), N0 = __gpHeadOf(rig, H.neck >= 0 ? H.neck : H.head, __gpV());
  const about = (v, q) => v.clone().sub(P).applyQuaternion(q).add(P);
  let swing = 0;
  if (H.torso >= 0) { const v = new THREE.Vector3(1, 0, 0).applyQuaternion(__gpQOf(rig, H.torso, new THREE.Quaternion())); swing = Math.atan2(v.y, v.x); }
  const sp = hands.support, reachL = H.L.la + H.L.lb + 0.5 * H.L.hl;
  const place = (blade, pull = 0) => {
    const q = new THREE.Quaternion().setFromAxisAngle(__gpT.z, -blade - swing);
    let O;
    if (hands.butt && !pistol) O = about(SR0, q).add(new THREE.Vector3(-0.07, 0.05, -0.04).applyQuaternion(q)).sub(item(hands.butt, __gpV()));
    else O = about(N0, q).add(new THREE.Vector3(0.05, 0, -0.2)).addScaledVector(F, 0.28 + 0.12 * r).sub(item(hands.strong.at, __gpV()));
    O.addScaledVector(F, -0.035 * H.kick - 0.14 * re - pull).addScaledVector(L, 0.06 * re);
    const SL = about(SL0, q);
    let s = sp, fist = null;
    if (sp) {
      if (sp.alt && SL.distanceTo(item(sp.at, O)) > reachL * 0.98) s = sp.alt;
      fist = item(s.at, O);
      if (re && g.view.mag) fist.lerp(item(g.view.mag, O), re);
    }
    return { q, O, s, fist, short: fist ? SL.distanceTo(fist) - reachL * 0.97 : 0 };
  };
  // (the chest little turned at the carry, side-on to the line in the stance)
  let blade = pistol ? 0.18 : 0.3 + 0.32 * r, at = place(blade);
  for (let k = 0; k < 5 && at.short > 0; k++) { blade += 0.08; at = place(blade); }
  for (let pull = 0.03; pull <= 0.18 && at.short > 0; pull += 0.03) at = place(blade, pull);
  const B = rig.fig.bones;
  for (let bi = 0; bi < B.length; bi++) {
    if (H.lower.has(bi) && bi !== H.lumbar) continue;
    const k = bi === H.lumbar ? 0.4 : bi === H.neck ? 0.5 : H.top.has(bi) ? 0 : 1;
    if (k) __gpTurn(rig, bi, k === 1 ? at.q : __gpT.q2.setFromAxisAngle(__gpT.z, -(blade + swing) * k), P);
  }
  const O = at.O;
  V.grp.matrix.makeBasis(L, U, F).setPosition(O); V.grp.visible = true;
  if (V.mag) V.mag.visible = re < 0.85;
  m.updateMatrixWorld(true); __gpMz(e.id, V.grp.localToWorld(new THREE.Vector3(0, 0, (g.view.muzzle || 0) / 100)));
  __gpReach(rig, H.R, item(hands.strong.at, O), along(hands.strong.a), along(hands.strong.c), new THREE.Vector3(0.6, -0.2, -0.8));
  if (at.fist) {
    const A = H.L;
    if (at.short > 0 && A.clav >= 0) {
      const C = __gpHeadOf(rig, A.clav, __gpV()), SL = __gpHeadOf(rig, A.up, __gpV()), rr = SL.distanceTo(C);
      const ax = SL.clone().sub(C).cross(at.fist.clone().sub(SL)).normalize(), th = Math.min(0.5, at.short / Math.max(0.05, rr));
      if (ax.lengthSq() > 0.5) { const qc = new THREE.Quaternion().setFromAxisAngle(ax, th); for (const bi of [A.clav, A.sf, A.up, A.fo, A.hand, A.ef, A.ec, ...A.fingers]) if (bi >= 0) __gpTurn(rig, bi, qc, C); }
    }
    __gpReach(rig, A, at.fist, along(at.s.a), along(at.s.c), new THREE.Vector3(-0.25, 0, -1), 0.8);
  }
}
if (typeof __syncRigEntity === 'function') {
  const __gpSyncM = __syncRigEntity;
  __syncRigEntity = function (e, m, rig, dt) { __gpSyncM(e, m, rig, dt); if (e.rule && e.rule.armHeld && e.id !== __world.pilotId) __gpHoldMind(e, m, rig, dt || 0); };
}
// (what each watcher's gun shows, for a page's check: its posture, 0 the carry to 1 the stance, and whether it is drawn)
window.__mojCtrl.held = () => Object.fromEntries(Object.entries(__gpMindHeld).map(([id, V]) => [id, { drawn: V.grp.visible, ready: (__bodies[id] && __bodies[id].userData.rigFig && __bodies[id].userData.rigFig.__hold && __bodies[id].userData.rigFig.__hold.ready) || 0 }]));
`;
}
