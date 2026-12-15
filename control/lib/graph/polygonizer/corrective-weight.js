import * as bv from './body-relational-vec.js';

/** A CORRECTIVE's weight at posed nodes (a sliced recipe's, body-relational-correctives.js correctiveRest): the smoothstep
 * of its driver bone's raise (joint → to, its angle in degrees from the trunk's down, navel from neckHub) between `from`
 * and `full`, or, a driver naming `bend`, of the joint's flexion (bend → joint against joint → to); 0 when a node is
 * missing. */
export function correctiveWeight(driver, nodes) {
  const a = nodes[driver.joint], b = nodes[driver.to];
  // (a BEND driver, `bend` the joint before: the joint's flexion, the angle between the bone into it and the bone out of
  // it, 0 straight; musculature/'s squash and stretch)
  if (driver.bend) {
    const h = nodes[driver.bend]; if (!a || !b || !h) return 0;
    const flex = (Math.acos(Math.max(-1, Math.min(1, bv.dot(bv.unit(bv.sub(a, h)), bv.unit(bv.sub(b, a)))))) * 180) / Math.PI;
    const y = Math.max(0, Math.min(1, (flex - driver.from) / (driver.full - driver.from))); return y * y * (3 - 2 * y);
  }
  if (!a || !b || !nodes.navel || !nodes.neckHub) return 0;
  const raise = (Math.acos(Math.max(-1, Math.min(1, bv.dot(bv.unit(bv.sub(b, a)), bv.unit(bv.sub(nodes.navel, nodes.neckHub)))))) * 180) / Math.PI;
  const y = Math.max(0, Math.min(1, (raise - driver.from) / (driver.full - driver.from))); return y * y * (3 - 2 * y);
}
