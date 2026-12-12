import { bevelBoxFaces } from '../form/bevel-box.js';
import { litFactor, makeLight, scaleHex } from '../polygonizer/vexar.js';
import * as dm from '../../util/dmath.js';

const mag = (x, y, z) => dm.hypot(x, y, z) || 1;
const unit = (x, y, z) => { const len = mag(x, y, z); return [x / len, y / len, z / len]; };
const STEEL_KEY = makeLight({ direction: unit(0.52, 0.57, -0.64), ambient: 0.61, diffuse: 0.38 });

// Bake the broad shading from the analytic normals, then let the live renderer
// add a restrained highlight. The same geometry and baked color travel to GLB.
const PLATE_KEY = makeLight({ direction: [0.52, 0.57, -0.64], ambient: 0.86, diffuse: 0.18 });

export function finishStreetFace(face, color, light, spec) {
  const normals = face.cornerNormals;
  return { ...face, fill: scaleHex(color, litFactor(face.outNormal, light)),
    cornerFills: normals.map(n => scaleHex(color, litFactor(n, light))),
    ...(spec ? { spec, smoothSpec: true } : {}) };
}

export function streetBevel(center, size, radius, color, { light = PLATE_KEY, group, spec, segments = 2 } = {}) {
  return bevelBoxFaces({ center, size, radius, segments, face: group ? { group } : {} })
    .map(f => finishStreetFace(f, color, light, spec));
}

const RING = Array.from({ length: 16 }, (_, i) => {
  const t = i * Math.PI / 8;
  return [dm.cos(t), dm.sin(t)];
});

// The profile is ordered bottom to top, with the outward meridian normal
// alongside each ring. Split into physical components at the collar and mount;
// shared normals only occur inside one continuous turned surface.
export function signPostFaces(x, y, z, m, group) {
  const faces = [];
  const point = ([r, h], [c, s]) => [x + r * c * m, y + r * s * m, z + h * m];
  const normal = ([, , up], [c, s]) => unit(c, s, up);
  const turn = (profile, tint, cap = false) => {
    const spec = [0.16, 32];
    for (let k = 1; k < profile.length; k++) {
      const a = profile[k - 1], b = profile[k];
      for (let i = 0; i < RING.length; i++) {
        const p = RING[i], q = RING[(i + 1) % RING.length];
        const corners = [point(a, p), point(a, q), point(b, q), point(b, p)];
        const cornerNormals = [normal(a, p), normal(a, q), normal(b, q), normal(b, p)];
        faces.push(finishStreetFace({ corners, cornerNormals, outNormal: unit(...cornerNormals[0].map((v, i) => v + cornerNormals[1][i] + cornerNormals[2][i] + cornerNormals[3][i])), group }, tint, STEEL_KEY, spec));
      }
    }
    if (cap) {
      const ring = profile.at(-1), tip = [x, y, z + ring[1] * m], n = [0, 0, 1];
      for (let i = 0; i < RING.length; i++) faces.push(finishStreetFace({
        corners: [tip, point(ring, RING[i]), point(ring, RING[(i + 1) % RING.length])],
        outNormal: n, cornerNormals: [n, n, n], group,
      }, tint, STEEL_KEY, spec));
    }
  };
  turn([[0.064, -0.01, 0], [0.064, 0.025, 0], [0.062, 0.055, 0.35], [0.052, 0.083, 0.65], [0.042, 0.105, 0.3]], '#8a9592');
  turn([[0.043, 0.085, 0.004], [0.034, 2.148, 0.004], [0.031, 2.163, 0.33], [0.020, 2.178, 0.68]], '#a6b0ab');
  turn([[0.017, 2.153, 0], [0.017, 2.759, 0], [0.015, 2.774, 0.43], [0.011, 2.78, 0.9]], '#a6b0ab', true);
  return faces;
}
