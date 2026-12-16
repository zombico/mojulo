/**
 * foot-plant.js — a figure's feet set on the ground under them (the page's FEET ON THE GROUND in controllable/index.js,
 * which inlines these functions by their source, so they close over nothing). The view only: the rule stands the body
 * on the ground under its middle (rules-platform.js), and a clip's feet are drawn for level ground; on a slope or a step
 * one foot would sink and the other hang. Here each foot is lifted or lowered to the ground under it, the hips let down
 * by as much as the lower foot needs, and each leg bent to reach (a two-bone reach, its knee kept in the plane the clip
 * bent it in). Nothing it does reaches the rule, the recipe or a pin of a body that does not ask it.
 *
 *   plantOf(dL, dR, max) → { drop, t: [tL, tR] }: from each foot's ground, metres above (+) or below (−) the ground under
 *                          the body's middle, the hips' drop (the lower foot's, never a rise, never past `max`) and each
 *                          foot's lift over where the clip put it once the hips have dropped (each held within `max`)
 *   legReach(H, K, A, T) → { knee, ankle }: a leg hip H, knee K, ankle A (each [x, y, z]) bent so its ankle reaches T,
 *                          the thigh and shin their own lengths, the knee following the clip's bend plane; a T
 *                          out of reach is reached toward as far as the leg goes
 */
export function plantOf(dL, dR, max) {
  const c = (v) => Math.max(-max, Math.min(max, Number.isFinite(v) ? v : 0));
  const a = c(dL), b = c(dR), drop = Math.min(0, a, b);
  return { drop, t: [a - drop, b - drop] };
}

export function legReach(H, K, A, T, gait = false) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const len = (p) => Math.sqrt(dot(p, p));
  const l1 = len(sub(K, H)), l2 = len(sub(A, K)), HT = sub(T, H), dT = len(HT);
  if (!(l1 > 1e-9) || !(l2 > 1e-9) || !(dT > 1e-9)) return { knee: K.slice(), ankle: A.slice() };
  // (held a hair inside full stretch, and outside full fold, so the knee is always somewhere)
  const d = Math.max(Math.abs(l1 - l2) + 1e-6, Math.min(l1 + l2 - 1e-6, dT));
  const u = [HT[0] / dT, HT[1] / dT, HT[2] / dT];
  // Derive the pole before moving the ankle. Projecting K directly against
  // HT flips the knee when the planted target passes across the clip's knee.
  // Transport the pole by the shortest rotation from HA to HT.
  const axis = sub(A, H), span = len(axis), v = span > 1e-9 ? axis.map((x) => x / span) : u;
  const HK = sub(K, H), along = dot(HK, v);
  let b = HK.map((x, i) => x - v[i] * along);
  // An almost straight gait leg can briefly lose its forward pole at heel strike.
  if (len(b) < 1e-6 || (gait && len(b) < 0.045 * (l1 + l2) && b[1] < 0.35 * len(b))) {
    const forward = Math.abs(v[1]) < 0.99 ? [0, 1, 0] : [0, 0, 1];
    const parallel = dot(forward, v);
    b = forward.map((x, i) => x - v[i] * parallel);
  }
  const denom = 1 + dot(v, u);
  if (denom > 1e-8) {
    const turn = dot(b, u) / denom;
    b = b.map((x, i) => x - turn * (v[i] + u[i]));
  }
  const bl = len(b);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const knee = [0, 1, 2].map((i) => H[i] + u[i] * a + (b[i] / bl) * h);
  const ankle = [0, 1, 2].map((i) => H[i] + u[i] * d);
  return { knee, ankle };
}

// A skinned rig's support samples, once per actor. Bound the work per frame
// by keeping the bottom of each small cell, including the toe and heel.
export function soleSamples(meshes, side, height) {
  const cells = new Map(), step = height / 36;
  for (const mesh of meshes) {
    if (!mesh.isSkinnedMesh) continue;
    const { position, skinIndex } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const bone = skinIndex.getX(i);
      if (bone !== side.foot && bone !== side.toes) continue;
      const key = Math.round(position.getX(i) / step) + ',' + Math.round(position.getY(i) / step);
      const z = position.getZ(i), old = cells.get(key);
      if (!old || old.z > z) cells.set(key, { mesh, i, z });
    }
  }
  return Array.from(cells.values());
}

// Each lock remembers a horizontal world point. The ankle keeps its clip
// rotation so the heel can roll during takeoff. All distances below are in
// rig space, scaled by the rest hip height. A stationary crouch can have both
// soles well above the authored floor. A running flight must stay airborne.
export function stancePlan(state, legs, root, yaw, scale, height, moving, dt) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const smooth = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  const locks = state.locks || (state.locks = [{}, {}]);
  let drop = 0;
  const targets = legs.map(({ hip, knee, ankle, sole, ground, point = ankle, previous = point }, i) => {
    const lock = locks[i], [x, y, z] = ankle;
    const wx = root.x + scale * (x * c - y * s), wy = root.y + scale * (x * s + y * c);
    // Follow the same material point for one step. When contact rolls onto
    // another part of the sole, transfer the lock without a horizontal jump.
    const px = root.x + scale * (previous[0] * c - previous[1] * s);
    const py = root.y + scale * (previous[0] * s + previous[1] * c);
    const gap = sole / height;
    const contact = 1 - smooth((gap - (moving ? 0.024 : 0.075)) / 0.042);
    // A heel can pass close to the ground while still swinging forward.
    // Wait until the foot slows in world space before fixing its position.
    const speed = dt > 0 && lock.last ? Math.hypot(wx - lock.last[0], wy - lock.last[1]) / (height * scale * dt) : 0;
    lock.last = [wx, wy];
    if (!contact || dt > 0.15 || speed > 1.3) lock.anchor = null;
    if (!lock.anchor && contact > 0.8 && speed < 0.8) lock.anchor = [px, py];
    let dx = 0, dy = 0;
    if (lock.anchor) {
      const u = (lock.anchor[0] - px) / scale, v = (lock.anchor[1] - py) / scale;
      // Fade out on toe-off, a sharp turn, or an incompatible travel speed.
      const miss = Math.hypot(u, v) / height;
      const weight = contact * (1 - smooth((miss - 0.14) / 0.08));
      dx = (u * c + v * s) * weight;
      dy = (v * c - u * s) * weight;
    }
    // Release over several frames instead of snapping back to the raw swing.
    // Discard old offsets entirely after discontinuities such as teleporting.
    if (lock.offset && dt <= 0.15 && speed < 12) {
      const release = smooth((speed - 0.68) / 0.62);
      const decay = Math.exp(-dt * 20);
      dx += (lock.offset[0] * decay - dx) * release;
      dy += (lock.offset[1] * decay - dy) * release;
      const ex = dx - lock.offset[0], ey = dy - lock.offset[1];
      const fraction = Math.min(1, height * dt * 1.3 / (Math.hypot(ex, ey) || 1));
      dx = lock.offset[0] + ex * fraction;
      dy = lock.offset[1] + ey * fraction;
    }
    if (lock.anchor) {
      const ax = point[0] + dx, ay = point[1] + dy;
      lock.anchor = [root.x + scale * (ax * c - ay * s), root.y + scale * (ax * s + ay * c)];
    }
    lock.offset = [dx, dy];
    // A descending heel is not yet supporting the body. Delay the
    // downward pull so it cannot straighten the knee before touchdown.
    const settle = moving ? 1 - smooth((gap - 0.018) / 0.027) : contact;
    const dz = ground - Math.max(-0.12 * height, sole) * settle;
    const length = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
    const extended = length(hip, knee) + length(knee, ankle);
    const reach = extended - Math.min(height * 0.035, (extended - length(hip, ankle)) * 0.65);
    const horizontal = Math.hypot(x+dx-hip[0], y+dy-hip[1]);
    const available = Math.sqrt(Math.max(0, reach * reach - horizontal * horizontal));
    // Share the vertical shortfall between both legs before two-bone IK.
    if (contact > 0) drop = Math.min(drop, z + dz + available - hip[2]);
    return { target: [x + dx, y + dy, z + dz], contact, limit: hip[2] - available };
  });
  const previous = state.lower || 0;
  const goal = Math.max(-height * 0.12, drop);
  // A short-lived reach deficit should not jerk the entire pelvis down.
  state.lower = moving ? previous + (goal - previous) * (1 - Math.exp(-dt * 16))
    : Math.min(goal, previous + height * dt * 0.55);
  for (const { target, contact, limit } of targets) {
    target[2] -= state.lower * contact;
    if (moving && contact > 0) target[2] = Math.max(target[2], limit);
  }
  return { drop: state.lower, targets: targets.map((t) => t.target) };
}

// Sole heights are sampled before IK. Use the hip and shoulder centres as
// a mass proxy and fill only the balance missing from the authored walk.
// Positive x is the actor's right. Positive Y rotation lowers that shoulder.
export function walkBalance(state, legs, shoulders, height, walking, dt) {
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const support = (z) => {
    const t = clamp((0.066 - z / height) / 0.048);
    return t * t * (3 - 2 * t);
  };
  const load = walking ? walking * (support(legs[1].sole) - support(legs[0].sole)) : 0;
  const [left, right] = legs.map((leg) => leg.hip);
  const [a, b] = shoulders;
  const center = (0.6 * (left[0] + right[0]) + 0.4 * (a[0] + b[0])) / 2;
  const sign = Math.sign(load);
  const residual = (value, goal) => clamp(1 - sign * value / goal);
  const shift = load * height * 0.014 * residual(center, height * 0.046);
  const pelvis = -load * 0.019 * residual(Math.atan2(right[2] - left[2], right[0] - left[0]), 0.055);
  const chest = load * 0.029 * residual(Math.atan2(a[2] - b[2], b[0] - a[0]), 0.045);
  // Ease through double support. Paused frames retain their exact pose.
  const alpha = state.shift === undefined ? 1 : 1 - Math.exp(-18 * Math.max(0, dt));
  state.shift = (state.shift || 0) * (1 - alpha) + shift * alpha;
  state.pelvis = (state.pelvis || 0) * (1 - alpha) + pelvis * alpha;
  state.chest = (state.chest || 0) * (1 - alpha) + chest * alpha;
  return state;
}

// Radians in rig space (+Y forward). Ease a high leading toe and delay
// heel rise only while the toe is counter-bending against the floor.
// Derive both from the blended pose so different cadences need no timers.
export function walkRoll(pitch, toePitch, stride) {
  const smooth = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  if (pitch > 0) {
    const lower = Math.min(0.16, pitch * 0.36) * smooth((stride - 0.09) / 0.17);
    return [-lower, -lower];
  }
  const bend = Math.min(-pitch, Math.max(0, toePitch - pitch));
  const delay = bend * 0.40 * (1 - smooth((-pitch - 0.2) / 0.42)) * smooth(-stride / 0.06);
  return [delay, 0];
}

// The swinging ankle can trail the knee with the toes pointing almost
// straight down. Unwind that pitch as the ankle passes under the hip.
// Stride and clearance are in units of rest hip height.
export function swingPitch(pitch, stride) {
  const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  return 0.38 * smooth((-pitch - 0.85) / 0.55) * smooth((stride + 0.34) / 0.26);
}

// Trim only surplus clearance. Ease in above contact and taper before
// terminal extension so the knee never has to snap straight to land.
export function swingDrop(gap, stride) {
  const u = Math.max(0, gap - 0.046);
  const t = Math.max(0, Math.min(1, (0.37 - stride) / 0.19));
  return 0.87 * Math.min(0.10, u) * u / (u + 0.018) * t * t * (3 - 2 * t);
}

// Sagittal angles in radians, measured from the hanging arm. Keep the
// clip's timing and a softer version of its wrist lag. Do not open an
// already straight elbow or pull a raised hand out of a deliberate pose.
export function walkArm(upper, lower, palm) {
  const bend = lower - upper;
  if (bend <= 0 || bend >= 1.4 || Math.abs(upper) >= 1) return [0, 0];
  const fade = Math.min(1, (1.4 - bend) / 0.4, (1 - Math.abs(upper)) / 0.35);
  const rest = 0.22 + Math.max(0, upper + 0.25) * 0.35;
  // Bound the correction as a deeply bent jogging elbow crosses into the walk.
  const elbow = -Math.min(0.28, Math.max(0, bend - rest) * 0.84) * fade;
  const wrist = -Math.min(0.32, Math.max(0, palm - lower - 0.04) * 0.74) * fade;
  return [elbow, wrist];
}

// The controller advances one distance clock across walk and run. Keep
// both clips on it and retain the visible mixture if a fade is interrupted.
// Only the planted rig uses this. Action clips retain the ordinary fade.
export function paceBlend(state, mix, w) {
  const { mode, prevMode, phase } = mix;
  const gait = (name) => name === 'walk' || name === 'jog' || name === 'forward' || name === 'idle';
  if (!gait(mode) || (prevMode && !gait(prevMode))) {
    state.mode = state.weights = null;
    return null;
  }
  if (mode === 'idle') state.idle = phase;
  else state.step = phase;
  if (!prevMode) {
    state.mode = mode;
    state.weights = null;
    return null;
  }
  if (state.mode !== mode || !state.from) {
    state.from = state.weights || { [prevMode]: 1 };
    state.mode = mode;
    state.others = Object.keys(state.from).filter((key) => key !== mode && state.from[key] > 0)
      .sort((a, b) => state.from[b] - state.from[a]);
  }
  const weights = { [mode]: w + (1 - w) * (state.from[mode] || 0) };
  const phaseOf = (key) => (key === 'idle' ? state.idle : state.step) ?? mix.prevPhase;
  for (const key of state.others) weights[key] = state.from[key] * (1 - w);
  state.weights = weights;
  const previous = state.others[0] || prevMode;
  mix.prevMode = previous;
  mix.prevPhase = phaseOf(previous);
  const pair = weights[mode] + (weights[previous] || 0);
  return { walk: weights.walk || 0, w: pair ? weights[mode] / pair : 1,
    extra: state.others.slice(1).map((key) => ({ key, phase: phaseOf(key), weight: weights[key] })) };
}

// Project changes of the controller's world velocity onto the facing axis.
// Filtering the acceleration lets the body settle after the drive reaches zero.
export function driveResponse(state, drive, heading, dt) {
  if (!drive || dt > 0.15 || state.vx === undefined) {
    state.vx = drive?.[0];
    state.vy = drive?.[1];
    state.force = 0;
  } else if (dt > 0) {
    const delta = (drive[0] - state.vx) * Math.cos(heading) + (drive[1] - state.vy) * Math.sin(heading);
    const target = Math.max(-1, Math.min(1, delta / (10 * dt)));
    state.force += (target - state.force) * (1 - Math.exp(-dt * 15));
    state.vx = drive[0];
    state.vy = drive[1];
  }
  return Math.abs(state.force) < 0.001 ? 0 : state.force;
}

// During the fade to idle, let each foot take a turn gathering under the
// hips. Estimate its remaining travel from the smoothstep clip blend.
export function gatherStep(t, lead, travel, height) {
  const u = Math.max(0, Math.min(1, 2 * t - (lead ? 1 : 0)));
  const w = t * t * (3 - 2 * t);
  const stride = Math.max(-0.28, Math.min(0.28, travel / ((w || 1) * height)));
  return {
    lift: height * Math.min(0.06, Math.abs(stride) * 0.45) * Math.sin(Math.PI * u) ** 2,
    reach: height * stride * (u * u * (3 - 2 * u) - w),
  };
}

// Lateral components of unit limb directions, measured after pitch.
// Keep some elbow clearance and limit the pull on a bent jogging arm.
export function armPlane(upper, lower, hand) {
  const spread = Math.max(-0.12, Math.min(0.12, (upper - lower) * 0.34));
  const wrist = Math.max(-0.16, Math.min(0.16, (hand - lower - spread) * 0.72));
  return [spread, wrist];
}

// Translate an entire joint group in rig space without changing orientation.
export function pinJoint(meshes, ids, tail, head) {
  const dx = tail.x - head.x, dy = tail.y - head.y, dz = tail.z - head.z;
  for (const i of ids) {
    const m = meshes[i].matrix.elements;
    m[12] += dx; m[13] += dy; m[14] += dz;
  }
}
