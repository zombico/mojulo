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

// The few ways a cut face may look: along the solid's own axes, then its corners, then its edges.
export function planeSet(planes) {
  const set = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const order = Math.abs(x) + Math.abs(y) + Math.abs(z);
    if (order === 1 || (order === 3 && (planes === 14 || planes === 26)) || (order === 2 && planes >= 18)) set.push([x, y, z].map(v => v / Math.sqrt(order)));
  }
  return set;
}
