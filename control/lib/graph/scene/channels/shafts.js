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
// patch of floor, in the same order), color: [r, g, b], alpha }]
export function shaftsScript(list) {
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
  const mats = [];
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
    mats.push({ mat, a: sh.alpha });
  }
  (function tick() { const t = clock(); for (const M of mats) M.mat.opacity = M.a * (0.9 + 0.1 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1.3)); requestAnimationFrame(tick); })();
})();
`;
}
