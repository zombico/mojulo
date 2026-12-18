// AN UPRIGHT RACCOON IN A FLIGHT SUIT, CONSTRUCTED — the shape the sand is seated on before a picture corrects it.
//
// Built the way skull.mjs builds a skull: a field of named parts (head with muzzle, cheek ruffs and ears; a torso
// with collar and belt; arms with mitten hands; legs with flat feet; a tail), surface-netted. The measures are read
// off one picture of the character by eye, as proportions of its height. It is a blockout: it says roughly where each
// part is and that left mirrors right, and nothing finer.
//
//   node control/scripts/webgpu-geocube/raccoon.mjs <out-dir> [--cells 144]
//
// Metres at a height of one, x to the character's right, y out of the face, z up, the feet on z = 0.
import { resolve } from 'node:path';
import { sphere, ellipsoid, capsule, roundCone, box, smoothUnion, union } from '../../lib/graph/polygonizer/field-terms.js';
import { emitShape } from './shape-emit.mjs';

const args = process.argv.slice(2), OUT = resolve(args.find((a) => !a.startsWith('--')) || '.');
const CELLS = +(args[args.indexOf('--cells') + 1] || 144) || 144;

export const RACCOON = {
  head: { c: [0, 0, 0.83], r: [0.118, 0.108, 0.09] },
  muzzle: { a: [0, 0.07, 0.81], b: [0, 0.2, 0.795], ra: 0.058, rb: 0.02 },
  ruff: { c: [0.105, 0.0, 0.8], r: [0.06, 0.05, 0.04] },
  ear: { a: [0.075, -0.01, 0.9], b: [0.098, -0.015, 0.995], ra: 0.04, rb: 0.01 },
  neck: { a: [0, 0, 0.7], b: [0, 0, 0.76], r: 0.042 },
  collar: { a: [0, -0.005, 0.69], b: [0, -0.01, 0.755], ra: 0.062, rb: 0.092 },
  chest: { c: [0, 0, 0.6], r: [0.125, 0.085, 0.115] },
  waist: { c: [0, 0, 0.46], r: [0.11, 0.085, 0.1] },
  belt: { c: [0, 0, 0.49], size: [0.235, 0.185, 0.032], round: 0.012 },
  arm: { shoulder: [0.152, 0, 0.665], elbow: [0.178, -0.01, 0.5], wrist: [0.182, 0.02, 0.385], r: [0.043, 0.04], hand: { c: [0.182, 0.03, 0.33], r: [0.034, 0.036, 0.05] } },
  leg: { hip: [0.062, 0, 0.4], knee: [0.066, 0, 0.22], ankle: [0.066, 0, 0.06], r: [0.06, 0.053], foot: { c: [0.068, 0.05, 0.024], r: [0.046, 0.082, 0.026] } },
  tail: { path: [[0, -0.07, 0.36], [0, -0.2, 0.27], [0, -0.36, 0.2], [0, -0.5, 0.2], [0, -0.58, 0.25]], r: [0.045, 0.08, 0.1, 0.095, 0.07] },
};
const R = RACCOON, side = (p, s) => (s > 0 ? p : [-p[0], p[1], p[2]]);
let head = smoothUnion(ellipsoid({ center: R.head.c, radii: R.head.r }), roundCone(R.muzzle), 0.03);
let torso = smoothUnion(ellipsoid({ center: R.chest.c, radii: R.chest.r }), ellipsoid({ center: R.waist.c, radii: R.waist.r }), 0.04);
torso = smoothUnion(torso, box({ center: R.belt.c, size: R.belt.size, round: R.belt.round }), 0.006);
torso = smoothUnion(torso, capsule({ a: R.neck.a, b: R.neck.b, radius: R.neck.r }), 0.02);
torso = smoothUnion(torso, roundCone(R.collar), 0.012);
let arms = null, legs = null;
for (const s of [1, -1]) {
  head = smoothUnion(head, ellipsoid({ center: side(R.ruff.c, s), radii: R.ruff.r }), 0.03);
  head = smoothUnion(head, roundCone({ a: side(R.ear.a, s), b: side(R.ear.b, s), ra: R.ear.ra, rb: R.ear.rb }), 0.012);
  let arm = smoothUnion(capsule({ a: side(R.arm.shoulder, s), b: side(R.arm.elbow, s), radius: R.arm.r[0] }), capsule({ a: side(R.arm.elbow, s), b: side(R.arm.wrist, s), radius: R.arm.r[1] }), 0.01);
  arm = smoothUnion(arm, ellipsoid({ center: side(R.arm.hand.c, s), radii: R.arm.hand.r }), 0.008);
  let leg = smoothUnion(capsule({ a: side(R.leg.hip, s), b: side(R.leg.knee, s), radius: R.leg.r[0] }), capsule({ a: side(R.leg.knee, s), b: side(R.leg.ankle, s), radius: R.leg.r[1] }), 0.01);
  leg = smoothUnion(leg, ellipsoid({ center: side(R.leg.foot.c, s), radii: R.leg.foot.r }), 0.012);
  arms = arms ? union(arms, arm) : arm; legs = legs ? union(legs, leg) : leg;
}
let tail = null; for (let i = 0; i + 1 < R.tail.path.length; i++) { const seg = roundCone({ a: R.tail.path[i], b: R.tail.path[i + 1], ra: R.tail.r[i], rb: R.tail.r[i + 1] }); tail = tail ? smoothUnion(tail, seg, 0.02) : seg; }
let whole = smoothUnion(torso, head, 0.006); whole = smoothUnion(whole, arms, 0.012); whole = smoothUnion(whole, legs, 0.02); whole = smoothUnion(whole, tail, 0.02);
emitShape({
  out: OUT, name: 'upright raccoon, constructed', cells: CELLS, whole, reach: [0.02, 0.05, 0.1],
  parts: [{ name: 'head', term: head }, { name: 'torso', term: torso }, { name: 'arms', term: arms }, { name: 'legs', term: legs }, { name: 'tail', term: tail }],
  bounds: { min: { x: -0.26, y: -0.7, z: -0.03 }, max: { x: 0.26, y: 0.25, z: 1.04 } },
  extra: { marks: {
    nose: { at: R.muzzle.b }, earRight: { at: R.ear.b }, earLeft: { at: side(R.ear.b, -1) }, handRight: { at: R.arm.hand.c }, handLeft: { at: side(R.arm.hand.c, -1) },
    footRight: { at: [R.leg.foot.c[0], R.leg.foot.c[1] + R.leg.foot.r[1], 0.02] }, footLeft: { at: [-R.leg.foot.c[0], R.leg.foot.c[1] + R.leg.foot.r[1], 0.02] }, buckle: { at: [0, R.belt.size[1] / 2, R.belt.c[2]] },
  } },
});
