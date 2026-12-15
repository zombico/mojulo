// Sagittal hip reference and Law 90 bind profile. Coordinates in the pelvis frame (+Z up,
// +Y forward). Apply after skinning, before reconstructing surface normals.
// The caller selects lower body vertices and supplies flexion in radians.
const smooth = x => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

// Both the study and the skeletal approximation follow this profile.
export function hipArc(rest, hip, span) {
  const [x, y, z] = rest;
  const down = (hip[2] - z) / span;
  const rear = (hip[1] - y) / span;
  const lateral = smooth(Math.abs(x) / (0.56 * Math.abs(hip[0])));
  const influence = smooth((down + 0.48) / 0.48) * smooth((1.55 - down) / 0.55) * lateral;
  const back = smooth((rear + 0.08) / 0.55);
  const arc = smooth((down + 0.1) / (0.62 + 0.54 * back));
  return { down, rear, lateral, influence, back, arc };
}

export function hipRotor(rest, posed, hip, span, flex, tissue = false, seated = tissue) {
  const [x] = rest;
  const { down, rear, back, arc, influence: share } = hipArc(rest, hip, span);
  const influence = share * smooth(flex / 0.65);
  if (!influence) return posed;

  // Interpolate angles around the socket instead of interpolating the
  // endpoints of a chord. Carry the back of the seat along a longer arc.
  const theta = flex * arc;
  const s = Math.sin(theta), c = Math.cos(theta);
  const ry = down * s - rear * c, rz = -rear * s - down * c;
  const strength = tissue ? smooth(flex / 2.1) * 4 * arc * (1 - arc) : 0;
  const radius = 1 + strength * (0.035 * back - 0.16 * (1 - back));
  const target = [x * (1 + 0.05 * strength), hip[1] + span * (ry * radius - 0.115 * back * strength), hip[2] + span * rz * radius];
  const rotated = posed.map((v, i) => v + influence * (target[i] - v));
  return seated ? hipRoot(rest, rotated, hip, span, flex) : rotated;
}

// Share forward flexion with one pelvic frame. Angles in radians, relative
// to the upper trunk. The unloaded leg counter-rotates to retain its heading.
// The coupling and cap are study controls, not anatomical limits.
export function lumbarHipPose(hip, span, right, left, limit = 16 * Math.PI / 180) {
  const drive = angle => smooth((angle - Math.PI / 6) / (Math.PI / 2));
  const tilt = Math.max(0, limit) * (drive(right) + drive(left)) / 2;
  const top = hip[2] + 1.25 * span, length = 0.9 * span;
  const axis = -0.16 * span;
  // Bend the lumbar centreline into an arc of unchanged length. Continue
  // its final tangent through the rigid pelvis and both local hip rotors.
  // Use rest height so a lifted knee never samples a lumbar transform.
  function place(rest, local) {
    if (tilt === 0 || rest[2] >= top) return local;
    const depth = Math.min(length, top - rest[2]);
    const angle = tilt * depth / length;
    const c = Math.cos(angle), s = Math.sin(angle);
    const y = local[1] - axis, z = local[2] - top + depth;
    const radius = length / tilt;
    return [
      local[0],
      axis + 2 * radius * Math.sin(angle / 2) ** 2 + c * y - s * z,
      top - radius * s + s * y + c * z,
    ];
  }
  return { tilt, right: right - tilt, left: left - tilt, place };
}

// Keep the proximal thigh seated during deep flexion. Express the inner
// bend as a short bridge from the lower abdomen to the rotated quadriceps.
// Both overlapping shells sample the same rest-space coordinates.
export function hipRoot(rest, rotated, hip, span, flex) {
  const [x, y, z] = rest;
  const d = (hip[2] - z) / span;
  const f = (y - hip[1]) / span;
  const load = smooth((flex - 0.65) / 1.05) * smooth(Math.abs(x / hip[0]) / 0.65);
  if (!load || d <= -0.42 || d >= 1.55) return rotated;
  const front = smooth((f + 0.18) / 0.44);
  const root = smooth((d + 0.42) / 0.48) * smooth((1.15 - d) / 0.85);
  const quad = smooth((d - 0.42) / 0.53) * smooth((1.55 - d) / 0.42);
  const s = Math.sin(flex), c = Math.cos(flex);
  const rise = (0.115 - 0.095 * d) * root * front - 0.038 * quad * front;
  const lateral = smooth(Math.abs(x / hip[0]) - 0.55);
  const width = lateral * (0.062 * root - 0.021 * quad);
  return [
    rotated[0] + Math.sign(x) * span * load * width,
    rotated[1] + span * load * (rise * c - 0.115 * smooth((d + 0.05) / 0.45) * smooth((1.22 - d) / 0.8) * front),
    rotated[2] + span * load * rise * s,
  ];
}

// Absolute pelvic pitch for the bilateral squat study. All angles are
// radians. Positive target pitch tips the underside towards the heels.
// Keep the baseline socket centre fixed, tapering the extra rotation
// through the lumbar band so the upper trunk retains its position.
export function squatHipPose(hip, span, lift, lean, anterior) {
  const base = lumbarHipPose(hip, span, lift + lean, lift + lean);
  if (anterior == null) return base;
  const correction = lean - anterior - base.tilt;
  const pivot = base.place(hip, hip);
  function place(rest, local) {
    const q = base.place(rest, local);
    const share = smooth((hip[2] + 1.25 * span - rest[2]) / span);
    if (!share || !correction) return q;
    const a = share * correction, c = Math.cos(a), s = Math.sin(a);
    const y = q[1] - pivot[1], z = q[2] - pivot[2];
    return [q[0], pivot[1] + c * y - s * z, pivot[2] + s * y + c * z];
  }
  return { tilt: lean - anterior, right: lift + anterior, left: lift + anterior, place };
}
