import { segmentShape } from './station-loft-plan.js';

// Modern anime adult graybox. Work on the freshly built plan, before
// dressing, in fractions of its own radii. Preserve the ring IDs, joint
// centres, fold bindings and the shared waist seam.
const pair = ([x,y], width, depth = width) => [x * width, y * depth];
const radius = (ring, ...factors) => { ring.r = pair(ring.r, ...factors); };

// Segment ends extend by a multiple of the radius. Preserve that distance
// so the intermediate rings keep the addresses used by dials and clothing.
function endRadius(segment, end, width, depth) {
  const key = end ? 'rB' : 'rA';
  const old = segment[key], next = pair(old, width, depth);
  segment.over = [...segment.over];
  segment.over[end] *= Math.max(...old) / Math.max(...next);
  segment[key] = next;
}

export function contourAnimeBody(plan, female, version = 1) {
  const part = name => plan.segments.find(s => s.name === name);
  const torso = part('torso'), pelvis = part('pelvis');
  // Simpler registers lack the named hip rings and lateral chest slots.
  if (torso.slots !== 'ring12') return;
  const rings = seg => Object.fromEntries(seg.stations.map(st => [st.id, st]));
  const chest = rings(torso), hip = rings(pelvis);
  // Move the shoulder break out from the neck. Follow the existing
  // sternal notch down so its front slots stay above the chest.
  const shoulder = chest.st3, trap = chest.st3_st4_50, collar = chest.st4;
  const rise = collar.z - shoulder.z;
  trap.z -= rise * .13;
  collar.z -= rise * (female ? .35 : .22);
  torso.caps.tip[2] -= rise * (female ? .35 : .22);
  for (const ring of [trap, collar]) {
    ring.push = Object.fromEntries(Object.entries(ring.push ?? {}).map(([slot,[x,y,z]]) =>
      [slot, [x, y, z * (female ? .62 : .74)]]));
  }
  radius(trap, female ? 1.16 : 1.06, 1.06);
  radius(collar, female ? 1.08 : .84, 1);
  radius(shoulder, female ? 1.08 : 1.03, 1.03);
  radius(chest.st2_st3_50, female ? 1.06 : .98, 1.04);
  radius(chest.st2, female ? 1.01 : 1.035, female ? 1 : 1.06);
  // Narrow the lower rib arc before the waist widens to the hip.
  radius(chest.st1_st2_50, female ? .94 : .925, .98);
  radius(chest.st1, female ? .99 : .925, .97);
  const seam = female ? .995 : .955;
  radius(chest.st0, seam, 1);
  radius(hip.st5, seam, 1);
  radius(hip.st6, seam, 1);
  radius(hip.st4, female ? 1.015 : .97, 1);
  radius(hip.st3, female ? 1.04 : .99, female ? .98 : 1);
  radius(hip.st2, female ? .99 : 1, female ? .96 : 1);

  // Round the shoulder cap, separate it from the upper arm, then lead
  // the forearm mass toward the elbow. Keep the wrist and cuff seats.
  const arm = part('upperArmR'), fore = part('foreArmR');
  endRadius(arm, 0, 1.19, 1.13);
  arm.rMid = pair(arm.rMid, female ? 1.04 : 1.09, 1.055);
  for (const st of arm.shape) radius(st, st.at < .5 ? .985 : 1.06, 1.03);
  endRadius(arm, 1, .94, .97);
  if (version === 2) shapeShoulder(plan, arm, torso, chest, female);
  if (version === 2 && female) softenChest(part('bustR'));
  endRadius(fore, 0, .96, .97);
  fore.rMid = pair(fore.rMid, 1.075, 1.08);
  for (const st of fore.shape) radius(st, .90, .95);

  // Full upper thigh, light knee and a high calf reversing into a long
  // ankle taper. Keep the pelvis attachment and foot unchanged.
  const thigh = part('thighR').stations, calf = part('shankR');
  radius(thigh[2], female ? 1.085 : 1.08, 1.09);
  radius(thigh[3], 1.045, 1.05);
  radius(thigh[4], .94, .98);
  radius(thigh[5], .94, .97);
  endRadius(calf, 0, .94, .97);
  calf.rMid = pair(calf.rMid, 1.075, 1.075);
  for (const st of calf.shape) {
    radius(st, st.at < .5 ? 1.03 : .89, st.at < .5 ? 1.05 : .93);
    if (st.at < .5) st.yc = (st.yc ?? 0) - .055 * st.r[1];
  }
}

// Give the deltoid a crown above the pivot and keep a collar of volume
// around the socket as the arm turns. Fade clavicle influence into the arm.
function shapeShoulder(plan, arm, torso, chest, female) {
  const root = arm.rA;
  arm.rA = pair(root, .72, .78);
  arm.over[0] = .92;
  arm.cap = [.37, arm.cap[1]];
  arm.shape.unshift(
    { at: 0, r: pair(root, 1.06, 1.12) },
    { at: .13, r: pair(root, female ? 1.17 : 1.23, 1.24), xc: root[0] * .06 },
  );
  const [socket, belly] = segmentShape(plan.joints[arm.from], plan.joints[arm.to], arm.rA, arm.rB, arm);
  Object.assign(arm.bind.blend, {
    back: { upperArmR: 1 },
    st0: { clavicleR: .12, upperArmR: .88 },
    [socket.id]: { clavicleR: .08, upperArmR: .92 },
    [belly.id]: { clavicleR: .04, upperArmR: .96 },
  });

  const fold = chest.st2_st3_50;
  const [w, d] = root;
  function offset(ring, slot, x, y, z) {
    const delta = [x * w, y * d, z * w];
    ring.push[slot] = delta.map((v,i) => v + (ring.push[slot]?.[i] ?? 0));
  }
  offset(chest.st3, 'sideR', .13, 0, .1);
  offset(chest.st3, 'frontSideR', .07, .10, .14);
  offset(fold, 'sideR', .26, 0, -.22);
  offset(fold, 'frontSideR', .18, .14, -.14);
  offset(fold, 'backSideR', .08, -.08, -.08);
  // Lift the outside of the chest with the clavicle. Only the low
  // edge of the fold borrows arm rotation, leaving the sternum still.
  for (const side of ['R', 'L']) {
    const clavicle = 'clavicle' + side;
    for (const edge of ['frontSide', 'backSide']) {
      torso.bind.blend['st3.' + edge + side] = { torso: .32, [clavicle]: .68 };
      torso.bind.blend[fold.id + '.' + edge + side] = { torso: .68, [clavicle]: .32 };
    }
    torso.bind.blend[fold.id + '.side' + side] = { torso: .38, [clavicle]: .48, ['upperArm' + side]: .14 };
    torso.bind.blend['st3.side' + side] = { torso: .04, [clavicle]: .96 };
    torso.bind.blend['st3_st4_50.side' + side] = { torso: .14, [clavicle]: .86 };
  }
}

// Lengthen the upper arc into the ribcage. Keep the attachment at the
// back recessed so its upper rim cannot break through under the collar.
function softenChest(bust) {
  if (!bust) return;
  const top = bust.caps.tip[2], height = top - bust.caps.back[2];
  function lift(p) {
    const u = Math.max(0, (p[2] - top) / height + .56) / .56;
    p[2] += height * u * .19;
    p[1] -= height * u * u * .21;
    p[0] += height * u * .075;
  }
  for (const ring of bust.stations) Object.values(ring.points).forEach(lift);
  lift(bust.caps.tip);
}
