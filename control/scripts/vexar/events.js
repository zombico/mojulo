import * as T from '../../public/vendor/three/three.module.min.js';
import { sampleContact, sampleContact3D } from '../../lib/graph/rupa/contact.js';
import { eventLights } from '../../lib/graph/scene/event-light.js';
import { worldToSand } from '../../lib/graph/polygonizer/house-light.js';

const cues = {
  torch: { kind: 'torch', pos: [0.94, 1.47, -0.62], sway: [0.085, 0.04, 0.02], t: 0.47, power: 4.2 },
  orb: {
    kind: 'orb',
    pos: [-2.53, 1.28, 0.94],
    to: [2.7, 1.05, 0.9],
    arc: [0, 0.43, -0.26],
    radius: 0.185,
    charge: 1.25,
    travel: 3.3,
    t: 0.2,
    color: [0.055, 0.54, 1],
    power: 4.25,
  },
  door: {
    kind: 'door',
    pos: [-2.23, 1.18, -1.39],
    span: [1.25, 0, 0],
    t: 0.22,
    travel: 1.28,
    hold: 1.75,
    color: [1, 0.7, 0.36],
    power: 9,
  },
  lightning: { kind: 'lightning', pos: [-1.63, 2.48, -1.35], t: 1.73, color: [0.47, 0.67, 1], power: 74 },
};
export function eventsFor(mode, impact) {
  if (mode === 'impact')
    return impact ? [{ ...impact, kind: 'impact', material: 'steel', mass: 6, offset: [0, 0.14, 0] }] : [];
  return cues[mode] ? [cues[mode]] : [];
}
const unit = new T.BoxGeometry(),
  bead = new T.IcosahedronGeometry(1, 1);
const Y = new T.Vector3(0, 1, 0);
export function makeEffects() {
  const scene = new T.Scene(),
    pool = [];
  let cursor = 0;
  function piece(geo, pos, scale, color, emit = false) {
    let mesh = pool[cursor++];
    if (!mesh) {
      mesh = new T.Mesh(geo, new T.MeshStandardMaterial());
      pool.push(mesh);
      scene.add(mesh);
    }
    mesh.visible = true;
    mesh.geometry = geo;
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(0, 0, 0);
    mesh.material.color.set(color);
    mesh.material.emissive.set(emit ? color : 0);
    mesh.material.userData.fieldKind = emit ? 4 : 0;
    return mesh;
  }
  function line(p, d, w, color) {
    const v = new T.Vector3(...d);
    if (v.length() < 1e-6) return;
    const mesh = piece(
      unit,
      p.map((x, i) => x + 0.5 * d[i]),
      [w, v.length(), w],
      color,
      true,
    );
    mesh.quaternion.setFromUnitVectors(Y, v.normalize());
  }
  return function sample(events, time, sky) {
    cursor = 0;
    const { lights, samples } = eventLights(events, time, sky);
    let exposure = 1;
    for (const e of events) {
      const s = samples.find((x) => x.event === e);
      if (e.kind === 'impact' && s) {
        sampleContact3D(sampleContact, s.response, s.age, 79, [0, 0, 1], [1, 0, 0], (p, d, w, c) => {
          const offset = worldToSand(p);
          line(
            e.pos.map((x, i) => x + offset[i]),
            worldToSand(d),
            w,
            c,
          );
        });
      }
      if (e.kind === 'torch') {
        const [x, y, z] = e.pos;
        piece(unit, [x, 0.6, z], [0.065, 1.2, 0.065], 0x604633);
        for (const [h, r] of [
          [0.045, 0.36],
          [0.12, 0.21],
          [1.18, 0.18],
          [1.245, 0.255],
        ])
          piece(unit, [x, h, z], [r, 0.08, r], 0xad7943);
        if (s)
          for (let j = 0; j < 15; j++) {
            const a = j * 2.4,
              t = (s.age * 1.65 + j / 15) % 1,
              r = 0.082 * (1 - t) * s.flame;
            if (r < 0.003) continue;
            piece(
              bead,
              [
                x + 0.057 * Math.cos(a) + 0.09 * t * Math.sin(6.4 * s.age),
                1.31 + t * 0.38 * s.flame,
                z + 0.052 * Math.sin(a),
              ],
              [r, r * 1.95, r],
              j % 3 ? 0xff9f21 : 0xffeb92,
              true,
            );
          }
      }
      if (e.kind === 'orb' && s?.radius > 0.001) {
        const r = s.radius;
        piece(bead, s.pos, [r, r, r], 0xc4fcff, true);
        for (let j = 0; j < 25; j++) {
          const a = j * 2.4 + time * 4;
          piece(
            bead,
            s.pos.map(
              (x, i) => x + r * 1.42 * [Math.cos(a), Math.sin(a) * Math.cos(j), Math.sin(a) * Math.sin(j)][i],
            ),
            [0.017, 0.017, 0.017],
            0x3adfff,
            true,
          );
        }
      }
      if (e.kind === 'door' || e.kind === 'lightning') {
        const x = -1.605,
          z = -1.55;
        const storm = e.kind === 'lightning',
          flash = s?.flash ?? 0;
        if (storm) exposure = s?.recovery ?? 1;
        for (const side of [-1, 1]) piece(unit, [x + 0.68 * side, 1.23, z], [0.11, 2.46, 0.17], 0x65503a);
        piece(unit, [x, 2.49, z], [1.52, 0.15, 0.2], 0x907354);
        piece(
          unit,
          [x, 1.24, z - 0.076],
          [1.26, 2.39, 0.018],
          storm ? new T.Color(0.025 + 0.43 * flash, 0.058 + 0.63 * flash, 0.119 + flash) : 0xffdb90,
          true,
        );
        if (storm) {
          for (const k of [-1, 0, 1]) piece(unit, [x + k * 0.33, 1.23, z], [0.028, 2.38, 0.035], 0x4c433b);
          if (flash > 0.035)
            for (let j = 0; j < 11; j++) {
              const px = (k) => x + 0.23 * Math.sin(k * 2.4) * 0.53 + 0.18 - k * 0.033;
              line(
                [px(j), 2.41 - j * 0.21, z - 0.045],
                [px(j + 1) - px(j), -0.21, 0],
                0.012 + 0.024 * flash,
                0xdce9ff,
              );
            }
        } else {
          const left = x - 0.625 + 1.25 * (s?.open ?? 0);
          for (let k = 0; k < 8; k++)
            piece(
              unit,
              [left + 0.078 + 0.15625 * k, 1.23, z + 0.025],
              [0.153, 2.4, 0.052],
              k % 2 ? 0x774830 : 0x653922,
            );
          for (const h of [0.32, 1.19, 2.13])
            piece(unit, [left + 0.625, h, z + 0.066], [1.25, 0.065, 0.045], 0x493626);
        }
      }
    }
    for (let i = cursor; i < pool.length; i++) pool[i].visible = false;
    return { lights, scene, exposure };
  };
}
