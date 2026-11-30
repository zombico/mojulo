// In-page script: AN ASSAULT FRAME'S EDGE — the retractable titanium composite blade folded along its right forearm (the
// frame rule's `edge`, a figure's `edge`: assault-frame/figure.js). Hung off the forearm's bone, so it rides the arm
// through every clip; out of its housing as the frame cuts (`edgeOut` 0 to 1, rules-frame.js), along the arm past the
// fist, and folded away again; the cut's sweep (`edgeSwing`) a crescent of light thrown round the frame's front. Opt-in:
// a page whose figures carry no edge emits not one byte of it.
//
//   __edgeBuild(spec, bone, group, H)   → { holder, blade, sweep }   spec { bone, local, dir, len, width }; H the figure's
//                                        height (the sweep's reach and its height on the body)
//   __edgeStep(E, e)                     out by `edgeOut`, its sweep lit by `edgeSwing`

export const EDGE_LOOK = Object.freeze({
  // (the blade: brushed titanium, its composite spine darker; its edges honed bright)
  metal: '#a7b0b8', spine: '#4b535c', metalness: 0.92, roughness: 0.26,
  // (the cut's sweep: pale steel-blue, additive, across the frame's front from its right round to its left)
  sweep: '#d8ecff', from: -0.35, arc: 3.6, inner: 0.42, outer: 1.05, at: 0.55, glow: 0.85,
});

export function frameEdgeScript() {
  const K = EDGE_LOOK;
  return `
// AN ASSAULT FRAME'S EDGE (frame-edge.js): its forearm's titanium blade, out for a cut and folded away
function __edgeBuild(S, bone, group, H) {
  const loc = new THREE.Object3D(); loc.position.set(S.local[0], S.local[1], S.local[2]); bone.add(loc);
  const holder = new THREE.Object3D(); holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(S.dir[0], S.dir[1], S.dir[2]).normalize());
  holder.visible = false; holder.scale.set(1, 0.001, 1); loc.add(holder);
  // (the blade along +y from its root: a flat slab, its spine thicker than its two edges, narrowing to its point)
  const L = S.len, W = S.width, T = W * 0.2, ring = (y, k) => [[-W / 2 * k, y, 0], [0, y, T * k], [W / 2 * k, y, 0], [0, y, -T * k]];
  const R = [ring(0, 1), ring(L * 0.8, 0.72)], tip = [0, L, 0], P = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, a = R[0][i], b = R[0][j], c = R[1][j], d = R[1][i]; P.push(...a, ...b, ...c, ...a, ...c, ...d, ...d, ...c, ...tip); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals();
  const blade = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color('${K.metal}'), metalness: ${K.metalness}, roughness: ${K.roughness}, emissive: new THREE.Color('${K.spine}'), emissiveIntensity: 0.15, flatShading: true }));
  blade.raycast = function () {}; blade.frustumCulled = false; blade.castShadow = true; holder.add(blade);
  // (the cut's sweep: a crescent round the frame's front at its arm's height, lit as the blade goes across)
  const sg = new THREE.RingGeometry(H * ${K.inner}, H * ${K.outer}, 32, 1, ${K.from}, ${K.arc});
  const sweep = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: new THREE.Color('${K.sweep}'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  sweep.raycast = function () {}; sweep.frustumCulled = false; sweep.visible = false; sweep.position.set(0, 0, H * ${K.at}); group.add(sweep);
  return { holder, blade, sweep };
}
function __edgeStep(E, e) {
  const o = Math.max(0, Math.min(1, e.edgeOut || 0)), w = e.edgeSwing || 0;
  E.holder.visible = o > 0.01; E.holder.scale.y = Math.max(0.001, o);
  const lit = w > 0 && w < 1 ? Math.sin(Math.PI * w) : 0;
  E.sweep.visible = lit > 0.02; E.sweep.material.opacity = lit * ${K.glow};
}
`;
}
