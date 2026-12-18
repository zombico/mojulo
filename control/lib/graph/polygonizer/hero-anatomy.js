/** Rest measurements for motion consumers. No bone indices or recipe writes.
 * Coordinates are metres in model space (+Y forward, +Z up). Foot offsets
 * are vectors from the ankle. Pads are the grip solver's neutral contacts.
 */
import { len, sub } from './body-relational-vec.js';
import { validateRig } from './station-loft-rig.js';
import { handBox, digitGeometry } from './hero-digits.js';
import { legGirths } from './hero-stride.js';

function freezeTree(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeTree(child);
    Object.freeze(value);
  }
  return value;
}

function footOffsets(parts, side, ankle, base, tip) {
  let heel = null, floor = Infinity;
  for (const part of ['foot', 'toes']) for (const row of parts?.[part + side]?.stations || []) {
    for (const p of Object.values(row.points)) {
      if (part === 'foot' && (!heel || p[1] < heel[1])) heel = p;
      floor = Math.min(floor, p[2]);
    }
  }
  return {
    heel: heel && sub(heel, ankle), soleZ: Number.isFinite(floor) ? floor - ankle[2] : null,
    toeBase: sub(base, ankle), toeTip: sub(tip, ankle),
  };
}

function pads(R, side, female) {
  const digits = R.hands?.[side]?.digits;
  if (!digits?.index || !['wrist', 'middlePip', 'middleMcp', 'indexMcp', 'ringMcp', 'littleMcp']
    .every(name => R.joints[name + side])) return null;
  const box = handBox(R, side, { female });
  const thumb = digits.thumb?.links.length === 3 && digits.thumb.links[2].joints.length
    ? digitGeometry(R, box, 'thumb', 0).pad : null;
  return { palm: { at: box.places.centre, n: box.N }, thumb, breadth: box.breadth, length: box.palmLen };
}

/** Pass the expanded recipe and optionally a validated rig. Missing surfaces
 * or unsupported hands have null measures. Radii are [segment fraction, m].
 * Copy before freezing so neither the rig nor handFrame's cache is frozen.
 */
export function measureAnatomy(recipe, { female = false, rig: R = validateRig(recipe.rig) } = {}) {
  const radii = legGirths(recipe, R), sides = {}, J = R.joints;
  for (const side of ['R', 'L']) {
    const leg = R.legs?.[side];
    const data = sides[side] = { shoulder: J['shoulder' + side] ?? null, hand: pads(R, side, female), leg: null };
    if (!leg) continue;
    const hip = J[leg.hip], knee = J[leg.knee], ankle = J[leg.hock];
    data.leg = {
      hip, knee, ankle, thighLength: len(sub(knee, hip)), shankLength: len(sub(ankle, knee)),
      foot: footOffsets(recipe.parts, side, ankle, J[leg.toeBase], J[leg.toeTip]),
      radii: radii?.[side] ?? null,
    };
  }
  return freezeTree(structuredClone(sides));
}
