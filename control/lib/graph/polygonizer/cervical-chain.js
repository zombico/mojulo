// Law 90. The three neck spans share the old neck's input. Keep the skull
// as a separate fourth pivot so a raw head nod never bends the column.
const spans = ['neckHub', 'cervicalLow', 'cervicalHigh', 'headBase'];
const axes = ['neckForward', 'lowForward', 'highForward'];
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function cervicalRig(rig) {
  if (!rig?.cervical || rig.segmentedNeck) return rig;
  const joints = { ...rig.joints };
  const a = joints.neckHub.at, b = joints.headBase.at;
  if (!Array.isArray(a) || !Array.isArray(b) || b[2] <= a[2]) return rig;
  const bones = [...rig.bones], index = bones.findIndex(v => v.id === 'neck');
  if (index < 0 || !bones.some(v => v.id === 'torso')) return rig;
  for (let i = 0; i < 3; i++) {
    const at = a.map((v, j) => v + (b[j] - v) * i / 3);
    if (i) joints[spans[i]] = { at };
    joints[axes[i]] = { at: [at[0], at[1] + 0.03, at[2]] };
    const bone = { id: ['neck', 'neckMiddle', 'neckUpper'][i],
      head: spans[i], tail: spans[i + 1], aux: [spans[i], axes[i]] };
    if (i) bones.push(bone);
    else bones[index] = bone;
  }
  return { ...rig, joints, bones, segmentedNeck: true };
}

// Interpolate full orientations along the shortest quaternion arc. The
// forward references carry twist, including when all three spans are vertical.
export function placeCervical(rest, nodes, trunk, neck, rotate) {
  const sign = trunk.reduce((s, v, i) => s + v * neck[i], 0) < 0 ? -1 : 1;
  const step = rest.headBase.map((v, i) => (v - rest.neckHub[i]) / 3);
  const end = nodes.headBase;
  // Resolve extension relative to the chest so a torso lean cannot trigger
  // it. Roll the upper spans back to let the skull settle into the nape.
  const forward = rotate(trunk, [0, 1, 0]);
  const up = rotate(neck, [0, 0, 1]);
  const lift = smooth(0, 0.52, -up.reduce((s, v, i) => s + v * forward[i], 0));
  for (const [i, amount] of [0.08, 0.34 + 0.12 * lift, 0.87 + 0.18 * lift].entries()) {
    const q = trunk.map((v, j) => v * (1 - amount) + sign * amount * neck[j]);
    const norm = Math.hypot(...q), unit = q.map(v => v / norm);
    const origin = nodes[spans[i]];
    const point = delta => rotate(unit, delta).map((v, j) => v + origin[j]);
    nodes[axes[i]] = point([0, 0.03, 0]);
    nodes[spans[i + 1]] = point(step);
  }
  const shift = nodes.headBase.map((v, j) => v - end[j]);
  for (const key of ['headTop', 'headFaceSwing', 'headFace']) {
    if (nodes[key]) nodes[key] = nodes[key].map((v, j) => v + shift[j]);
  }
  return [...axes, ...spans.slice(1, 3)];
}

// Ease the rear attachment higher than the underside of the jaw. Keep
// front jaw-open weights and the torso share at the base of the column.
export function cervicalWeights(p, entries, R, skin) {
  const B = R.boneIndex, hub = R.joints.neckHub, height = R.joints.headBase[2] - hub[2];
  const x = Math.abs(p[0] - hub[0]) / height, y = (p[1] - hub[1]) / height;
  const z = (p[2] - hub[2]) / height;
  const rear = skin ? smooth(-0.09, 0.24, -y) * (1 - smooth(0.26, 0.48, x)) : 0;
  if (!entries.some(([i]) => i === B.neck || (rear && (i === B.head || i === B.jaw) && z < 1.35))) return null;
  const acc = {};
  const add = (i, w) => { if (w > 0) acc[i] = (acc[i] || 0) + w; };
  const upper = smooth(0.46, 0.88, z), middle = smooth(0.09, 0.52, z);
  const chin = skin ? smooth(0.34, 0.65, z) * smooth(0.23, 0.58, y) * (1 - smooth(0.3, 0.46, x)) : 0;
  // The throat shares the lift below the jaw. Preserve the mouth opening
  // channel and taper out before the chin, side of the jaw and collar.
  const throat = skin ? 0.70 * smooth(0.05, 0.24, y) * (1 - smooth(0.40, 0.60, y))
    * (1 - smooth(0.32, 0.48, x)) * smooth(0.16, 0.36, z) * (1 - smooth(0.60, 0.83, z)) : 0;
  for (const [bone, weight] of entries) {
    const support = [B.neck, B.torso, B.head].includes(bone) ? weight * throat : 0;
    const w = weight - support;
    if (support) {
      const follow = smooth(0.12, 0.79, z);
      const low = 1 - smooth(0.06, 0.45, z);
      add(B.neck, support * (1 - follow) * low);
      add(B.neckMiddle, support * (1 - follow) * (1 - low));
      add(B.head, support * follow);
    }
    // The lower ring still carries torso influence where the first free
    // ring above it can be all head. Use the same height law on both.
    // The jaw envelope can extend behind the ears. Fade that spill
    // into the nape without touching the jaw in front of the hub.
    const share = bone === B.jaw ? rear * smooth(0, 0.15, -y)
      : [B.torso, B.neck, B.head].includes(bone) ? rear : 0;
    if (share) {
      const column = w * share * smooth(0.02, 0.57, z);
      const low = 1 - smooth(0.06, 0.51, z);
      const high = smooth(0.38, 1.12, z);
      const skull = smooth(0.69, 1.35, z);
      add(B.torso, w * share - column);
      add(B.neck, column * low);
      add(B.neckMiddle, column * (1-low) * (1-high));
      add(B.neckUpper, column * (1-low) * high * (1-skull));
      add(B.head, column * (1-low) * high * skull);
    }
    if (bone !== B.neck) { add(bone, w * (1-share)); continue; }
    add(B.head, chin * w * (1-share));
    const v = (1 - chin) * w * (1-share);
    add(B.neckUpper, v * upper);
    add(B.neckMiddle, v * (1 - upper) * middle);
    add(B.neck, v * (1 - upper) * (1 - middle));
  }
  return acc;
}
