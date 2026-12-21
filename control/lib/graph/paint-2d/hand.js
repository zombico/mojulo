// A hand: how a style restates the form. A medium (styles.js) decides what happens inside a shape;
// a hand decides what the shapes are. It works at the three places a form is stated, each where
// the statement is true:
//   in the solid    proportions are restated in the solid's own field (taller, tapered, leaning,
//                   swollen, rough) and parts too small for the tool are left out, before the plate
//                   is traced, so the light and every shadow are the redrawn form's own
//   on the plate    faces are cut to a few planes, as a carver or a painter blocking in turns a
//                   round form with flats: the light then falls in facets and the corners are lines
//   in the picture  no shape of value is finer than the tool, and the whole drawing wanders a
//                   little, as a line does that is drawn and not ruled
// And before any of it, a hand may arrange the whole picture (arrange.js): where it stands, how it
// divides the sheet, where the chief thing sits and how far the rest may be carried to suit it.
// A hand states proportions, never metres: the same row redraws a church and a jar.
import { composeFieldTerms, shapeFromSpec } from '../polygonizer/field-terms.js';
import { readArrangement } from './arrange.js';

export const HANDS = Object.freeze({
  plain: Object.freeze({ says: 'the form as it was built' }),
  broad: Object.freeze({ says: 'says less: nothing smaller than its brush, under a wide sky', omit: 5, tool: 4, arrange: Object.freeze({ horizon: .64, seat: .36, licence: .2, clear: .012 }) }),
  hewn: Object.freeze({ says: 'cut in planes, looked down on from far back', planes: 18, omit: 4, tool: 3, arrange: Object.freeze({ high: 3, press: 1.5, horizon: .3, seat: .6, fill: .66, licence: .12, clear: .012 }) }),
  soft: Object.freeze({ says: 'swollen and hand-made, as if of clay', swell: .012, rough: .008, omit: 4, wander: 1.2 }),
  leaning: Object.freeze({ says: 'drawn up tall, narrowing and leaning, from a low seat', tall: 1.14, taper: .74, lean: 9, twist: .012, wander: 2.4, arrange: Object.freeze({ high: .65, horizon: .72, seat: .56, fill: .72, licence: .15, clear: .012 }) }),
});
const KEYS = ['says', 'tall', 'taper', 'lean', 'twist', 'swell', 'rough', 'omit', 'planes', 'tool', 'wander', 'arrange'];

export function readHand(hand) {
  const row = hand === undefined || hand === null ? HANDS.plain : typeof hand === 'string' ? HANDS[hand] : hand;
  if (!row || typeof row !== 'object' || Object.keys(row).some(k => !KEYS.includes(k))) throw Error('hand: a hand is ' + Object.keys(HANDS).join(', ') + ' or a row of ' + KEYS.slice(1).join(', '));
  const { tall = 1, taper = 1, lean = 0, twist = 0, swell = 0, rough = 0, omit = 0, planes = 0, tool = 0, wander = 0 } = row;
  if (!(tall > .2 && tall < 5) || !(taper > .1 && taper < 5) || !(Math.abs(lean) < 45) || !(Math.abs(twist) < .5) || !(swell >= 0 && swell < .5) || !(rough >= 0 && rough < .5) ||
      !(omit >= 0) || ![0, 6, 14, 18, 26].includes(planes) || !(tool >= 0 && tool <= 12) || !(wander >= 0 && wander <= 12)) throw Error('hand: tall, taper, lean (degrees), twist (turns), swell, rough, omit, planes (6, 14, 18 or 26), tool and wander are out of range');
  return { tall, taper, lean, twist, swell, rough, omit, planes, tool, wander, arrange: readArrangement(row.arrange) };
}
// Whether a hand changes the solid's field at all, and so needs a careful walk.
export const warps = hand => hand.tall !== 1 || hand.taper !== 1 || hand.lean !== 0 || hand.twist !== 0 || hand.swell > 0 || hand.rough > 0;

// The recipe restated: small parts dropped, then the hand's proportions appended in the field's own
// words. `across` is how many picture samples a metre of the solid covers where it stands.
export function restate(terms, hand, across = 1) {
  const h = readHand(hand);
  let out = terms;
  if (h.omit > 0) {
    // A tool cannot say what is thinner than itself: a rod by its width, anything else by its least extent.
    const thin = t => {
      if (t.shape.kind === 'capsule' || t.shape.kind === 'sweep' || t.shape.kind === 'sphere') return 2 * t.shape.radius * across;
      const b = shapeFromSpec(t.shape).bounds;
      return Math.min(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) * across;
    };
    const kept = terms.filter((t, i) => i === 0 || !t.shape || (t.op !== 'add' && t.op !== 'subtract') || thin(t) >= h.omit);
    if (kept.length !== terms.length) out = kept;
  }
  if (!warps(h)) return out;
  const b = composeFieldTerms(out).bounds, height = Math.max(1e-6, b.max.z - Math.max(0, b.min.z)), said = out.slice();
  // A long low thing narrows, leans and turns less than an upright one: a wall stays a wall.
  const slender = Math.sqrt(Math.min(1, height / Math.max(1e-6, b.max.x - b.min.x, b.max.y - b.min.y)));
  if (h.swell > 0) said.push({ op: 'round', radius: h.swell * height });
  if (h.rough > 0) said.push({ op: 'displace', noise: { amplitude: h.rough * height, scale: .22 * height, octaves: 2, seed: 7 } });
  // Taller keeps its bulk: what goes up comes off the sides.
  if (h.tall !== 1) said.push({ op: 'transform', scale: [1 / Math.sqrt(h.tall), 1 / Math.sqrt(h.tall), h.tall] });
  if (h.taper !== 1) said.push({ op: 'taper', axis: 'z', from: 1, to: 1 + (h.taper - 1) * slender });
  if (h.twist !== 0) said.push({ op: 'twist', axis: 'z', turns: h.twist * slender });
  if (h.lean !== 0) said.push({ op: 'bend', axis: 'z', radius: height * h.tall / (h.lean * slender * Math.PI / 180) });
  return said;
}

// The same proportions said of a mesh (mesh.js), which has no field to restate: its points are
// moved as the field operators above move a solid's surface, in the same order. `points` and
// `normals` are x, y, z runs in the mesh's own space (z up); a new run is returned.
const lattice = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295 * 2 - 1; };
function bumps(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), ease = t => t * t * (3 - 2 * t), u = ease(x - i), v = ease(y - j), w = ease(z - k);
  let sum = 0;
  for (let c = 0; c < 8; c++) sum += lattice(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2)) * (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w);
  return sum;
}
export function restatePoints(points, normals, hand) {
  const h = readHand(hand);
  if (!warps(h)) return points;
  const out = Float64Array.from(points), n = out.length / 3, span = () => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = 0; k < out.length; k++) { const c = k % 3; if (out[k] < b[c]) b[c] = out[k]; if (out[k] > b[c + 3]) b[c + 3] = out[k]; }
    return b;
  };
  const b = span(), height = Math.max(1e-6, b[5] - Math.max(0, b[2])), slender = Math.sqrt(Math.min(1, height / Math.max(1e-6, b[3] - b[0], b[4] - b[1])));
  if (h.swell > 0 || h.rough > 0) for (let k = 0; k < n; k++) {
    const grain = .22 * height, push = h.swell * height + (h.rough > 0 ? h.rough * height * bumps(out[3 * k] / grain, out[3 * k + 1] / grain, out[3 * k + 2] / grain) : 0);
    for (let c = 0; c < 3; c++) out[3 * k + c] += normals[3 * k + c] * push;
  }
  if (h.tall !== 1) for (let k = 0; k < n; k++) { out[3 * k] /= Math.sqrt(h.tall); out[3 * k + 1] /= Math.sqrt(h.tall); out[3 * k + 2] *= h.tall; }
  if (h.taper !== 1 || h.twist !== 0) {
    const s = span(), lo = s[2], L = Math.max(s[5] - lo, 1e-9), to = 1 + (h.taper - 1) * slender, rate = h.twist * slender * Math.PI * 2 / L;
    for (let k = 0; k < n; k++) {
      const t = Math.max(0, Math.min(1, (out[3 * k + 2] - lo) / L)), sc = 1 + (to - 1) * t, x = out[3 * k] * sc, y = out[3 * k + 1] * sc, a = rate * (out[3 * k + 2] - lo), c = Math.cos(a), si = Math.sin(a);
      out[3 * k] = x * c - y * si; out[3 * k + 1] = x * si + y * c;
    }
  }
  if (h.lean !== 0) {
    // The field bends its space; a point is carried the other way, found by a few rounds.
    const bend = h.lean * slender * Math.PI / 180 / (height * h.tall);
    for (let k = 0; k < n; k++) {
      const qx = out[3 * k], qz = out[3 * k + 2];
      let z = qz;
      for (let round = 0; round < 8; round++) z = Math.cos(bend * z) * qz + Math.sin(bend * z) * qx;
      out[3 * k] = -Math.sin(bend * z) * qz + Math.cos(bend * z) * qx; out[3 * k + 2] = z;
    }
  }
  return out;
}

// The few ways a cut face may look: along the solid's own axes, then its corners, then its edges.
export function planeSet(planes) {
  const set = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const order = Math.abs(x) + Math.abs(y) + Math.abs(z);
    if (order === 1 || (order === 3 && (planes === 14 || planes === 26)) || (order === 2 && planes >= 18)) set.push([x, y, z].map(v => v / Math.sqrt(order)));
  }
  return set;
}
