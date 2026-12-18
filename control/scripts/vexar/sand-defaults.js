import * as T from '../../public/vendor/three/three.module.min.js';
import { createHouseRenderer } from '../../lib/graph/scene/house-renderer.js';
import { decodeHouseSand } from '../../lib/graph/scene/house-sand.js';
import { houseFrame } from '../../lib/graph/scene/house-frame.js';
async function start() {
  const canvas = document.querySelector('canvas'),
    room = new T.Scene(),
    mixed = location.hash === '#mixed';
  const grains = decodeHouseSand(Uint8Array.from(atob(window.grains), (x) => x.charCodeAt(0)).buffer);
  const put = (geo, colour, x, y, z, kind = 0, metalness = 0) => {
    const mat = new T.MeshStandardMaterial({ color: colour, roughness: 0.53, metalness });
    mat.userData.fieldKind = kind;
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    room.add(mesh);
  };
  const box = (w, h, d, ...args) => put(new T.BoxGeometry(w, h, d), ...args);
  box(8, 0.12, 7, mixed ? 0x9a7048 : 0x8a93a0, 0, -0.06, 0, mixed ? 1 : 0);
  if (mixed) {
    for (const x of [-2, -0.9, 0.2, 1.3, 2.4, 3.5]) {
      box(0.25, 3, 0.32, 0xbca58c, x, 1.5, -1.75, 2);
      for (const h of [0.08, 0.25, 1.72]) box(0.33, 0.08, 0.4, 0xbd803a, x, h, -1.75, 0, 0.68);
    }
    box(7, 0.18, 0.2, 0x624836, 0, 0.7, -1.8);
    for (let j = -12; j < 15; j++) box(0.045, 0.66, 0.05, 0x533927, j * 0.25, 0.33, -1.8);
    for (const x of [-1.5, 1.5]) {
      box(0.56, 0.72, 0.56, 0xc2ad91, x, 0.36, -0.74, 2);
      box(0.62, 0.07, 0.62, 0xc59047, x, 0.75, -0.74, 0, 0.65);
      put(
        new T.LatheGeometry(
          [
            [0, 0],
            [0.12, 0],
            [0.14, 0.06],
            [0.22, 0.25],
            [0.21, 0.32],
            [0.1, 0.49],
            [0.12, 0.55],
            [0.09, 0.55],
          ].map((v) => new T.Vector2(...v)),
          48,
        ),
        0x276779,
        x,
        0.79,
        -0.74,
        0,
        0.18,
      );
    }
  }
  const rows = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);
  const camera = new T.PerspectiveCamera(31, 1.6, 0.035, 60);
  camera.position.set(...(mixed ? [-2.45, 1.34, 3.04] : [-2.02, 1.03, 1.45]));
  camera.lookAt(0, mixed ? 0.62 : 0.51, 0.1);
  const render = await createHouseRenderer(T, canvas, room, grains, rows, { sandOrigin: [0, 0.5, 0] });
  const frame = houseFrame();
  const fx = { scene: new T.Scene(), lights: [], exposure: 1 };
  window.draw = (split) => render(camera, frame, 0, split, fx, null, 0);
}
start().catch((e) => {
  console.error(e);
  document.title = e.message;
});
