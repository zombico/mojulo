// A clump is a curved, closed loft with a broad root, a ridged outer face
// and a fine tip. Pin the whole clump to its carrier so rig weights and
// jaw motion come from the same surface that supports it.
import { add, sub, mul, cross, dot, unit } from './vec.js';
import { compileLayered, pinFrame } from '../polygonizer/station-loft.js';
import { surfaceLocalOffset } from '../polygonizer/surface-pin.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { loftParts } from '../polygonizer/station-loft-detail.js';

const section = [[1, 0], [.52, .62], [-.12, 1], [-.79, .46], [-1, 0], [-.36, -.62], [.52, -.51]];
const mix = (a, b, t) => add(a, mul(sub(b, a), t));

const tapered = [[0, .61], [.28, 1], [.59, .69], [.83, .28]];
const rounded = [[0, .65], [.37, 1], [.73, .95], [.93, .62]];
const toeSection = [[1,0],[.88,.54],[.52,.88],[0,1],[-.52,.88],[-.88,.54],[-1,0],[-.86,-.49],[-.49,-.73],[.49,-.73],[.86,-.49]];
function lock(root, tip, normal, width, depth, arch, round) {
  const delta = sub(tip, root), across = unit(cross(normal, delta)), out = unit(cross(delta, across));
  if (dot(out, out) < .99) throw new Error('pelage: growth direction parallel to surface normal');
  const rings = (round ? rounded : tapered).map(([t, w]) => {
    const center = add(mix(root, tip, t), mul(out, 4 * arch * t * (1 - t)));
    return (round === 'toe' ? toeSection : section).map(([x, y]) => add(center, add(mul(across, x * width * w), mul(out, y * depth * w))));
  });
  return loftParts(rings, mix(root, tip, -.14), tip);
}

function rootPin(parent, surface, root) {
  let best = Infinity, pin;
  for (const [face, tri] of Object.entries(surface.faces)) {
    const [a, b, c] = tri.map(v => surface.points[v]);
    const d = sub(root, mul(add(add(a, b), c), 1 / 3));
    const score = dot(d, d);
    if (score >= best) continue;
    best = score;
    pin = { parent, face, weights: [1 / 3, 1 / 3, 1 / 3], tangentEdge: tri.slice(0, 2), handedness: 1 };
  }
  return pin;
}

// Fields are in the resolved animal's metre frame. Each row describes the
// right half. A lock on the midline is present once.
export function wearPelage(plan, fields) {
  const surfaces = compileLayered(expandPlan(plan), {}, { details: false, creases: false }).parts;
  const parts = {};
  for (const [field, carrier, normal, locks] of fields) {
    locks.forEach(([a, b, width, depth, arch, group, round], i) => {
      for (const side of (a[0] || b[0] ? ['R', 'L'] : ['R'])) {
        const flip = ([x, y, z]) => [side === 'R' ? x : -x, y, z];
        const parent = carrier.replace('$', side), surface = surfaces[parent];
        const pin = rootPin(parent, surface, flip(a)), frame = pinFrame(surface, pin);
        const mesh = lock(a, b, normal, width, depth, arch, round);
        const offsets = Object.fromEntries(Object.entries(mesh.points).map(([key, p]) =>
          [key, surfaceLocalOffset(frame, flip(p)).map(x => Math.round(x * 1e6) / 1e6)]));
        const faces = Object.fromEntries(mesh.faces.map((f, j) => ['f' + j, side === 'R' ? f : [...f].reverse()]));
        parts['fur.' + field + i + side] = { layer: 2, closure: 'closed', group, pin, offsets, faces };
      }
    });
  }
  plan.include = [...(plan.include || []), { name: 'pelage', parts, shift: [0, 0, 0] }];
  return plan;
}
