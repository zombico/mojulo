// Groundfall. Z up, +Y forward. Stick coordinates in mm, gameplay distances in metres.
// One grounded four-beat rehearsal. Rebuild the contact plan after movement resolution.
const sides = ['L', 'R'],
  add = (a, b) => a.map((x, j) => x + b[j]),
  sub = (a, b) => a.map((x, j) => x - b[j]);
const mul = (a, t) => a.map((x) => x * t),
  len = (a) => Math.hypot(...a),
  dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
const mix = (a, b, t) => add(a, mul(sub(b, a), t)),
  unit = (a) => mul(a, 1 / (len(a) || 1));
const sat = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
const reject = (v, n) => sub(v, mul(n, dot(n, v)));
const lift = (u) => Math.sin(Math.PI * sat(u)) ** 2;
export function knee(h, a, pole, upper, lower) {
  const v = sub(a, h),
    d = len(v),
    n = unit(v);
  if (d > upper + lower + 0.01 || d <= Math.abs(upper - lower)) throw Error('Step beyond leg reach');
  const b = (upper ** 2 - lower ** 2 + d * d) / (2 * d);
  const bend = unit(reject(pole, n));
  return add(add(h, mul(n, b)), mul(bend, Math.sqrt(Math.max(0, upper ** 2 - b * b))));
}
// Resolve one advance with the collision controller before placing any feet.
// Sample the returned root in gameplay once. Do not integrate extra velocity on top.
export function groundfall(
  frames,
  {
    spatial = false,
    travel = 0.24,
    stepTime = 1 / 3,
    clearance = 0.075,
    heightAt = () => 0,
    resolveDistance = (d) => d,
  } = {},
) {
  if (
    frames.length !== 240 ||
    !(travel >= 0 && travel <= 0.32 && stepTime >= 0.2 && stepTime <= 1 / 3 && clearance >= 0.03 && clearance <= 0.14)
  )
    throw RangeError('Expected 240 frames and combat shuffle tuning');
  const allowed = resolveDistance(travel);
  if (!Number.isFinite(allowed) || allowed < 0 || allowed > travel) throw RangeError('Invalid resolved travel');
  travel = allowed;
  const rest = frames[0],
    span = 30 * stepTime;
  const kicks = Array.from({ length: 4 }, (_, k) => {
    const start = 60 * k,
      p = frames[start + 27];
    const s = sides.find((s) => Math.min(p['heel' + s][2], p['toe' + s][2]) > 200);
    if (!s) return null;
    const up = frames
      .slice(start, start + 60)
      .map((f, i) => (Math.min(f['heel' + s][2], f['toe' + s][2]) > 38 ? i : -1))
      .filter((i) => i >= 0);
    return {
      s,
      start: Math.max(k === 1 || k === 3 ? 10 : 0, up[0] - 4),
      end: Math.min(k === 0 || k === 2 ? 50 : 60, up.at(-1) + 5),
    };
  });
  const anchors = {},
    bones = {};
  for (const s of sides) {
    const [x, y] = rest['toe' + s];
    anchors[s] = [spatial ? (s === 'L' ? -139 : 139) : x, Math.max(-285, Math.min(424, y)), 0];
    bones[s] = ['hip', 'knee'].map((k, j) => len(sub(rest[k + s], rest[['knee', 'ankle'][j] + s])));
  }
  const result = frames
    .map((p, i) => {
      const kick = kicks[Math.floor(i / 60)],
        u = i % 60;
      const free = kick ? ease((u - kick.start) / 5) * ease((kick.end - u) / 5) : 0;
      const contacts = {},
        feet = {};
      const step = (s) => {
        const f = (i - (s === 'L' ? 60 - span : 60)) / span,
          b = (i - (s === 'R' ? 180 - span : 180)) / span;
        const dy = travel * 1000 * (ease(f) - ease(b));
        const dz = travel ? 1000 * clearance * (lift(f) + lift(b)) : 0;
        return [dy, dz];
      };
      const root = (step('L')[0] + step('R')[0]) / 2;
      const offset = [0, root, 0];
      // Filter the desired pelvis across the chamber before solving the leg constraints.
      for (const s of sides) {
        const [dy, dz] = step(s),
          [x, y] = anchors[s],
          z = 1000 * heightAt(x / 1000, (y + dy) / 1000);
        if (!Number.isFinite(z)) throw Error('Missing terrain height');
        const toe = [x, y + dy, z + dz];
        const moving = kick?.s === s ? free : 0;
        const dir = sub(p['ankle' + s], p['toe' + s]);
        const flat = Math.hypot(...dir.slice(0, 2)) < 1 ? [0, -1, 0] : unit([dir[0], dir[1], 0]);
        if (spatial) {
          // Open the rear foot and retain the original turn during a kick.
          const a = (s === 'R' ? -0.38 : 0.05) * (1 - free);
          const x = flat[0],
            y = flat[1];
          flat[0] = x * Math.cos(a) - y * Math.sin(a);
          flat[1] = x * Math.sin(a) + y * Math.cos(a);
        }
        const ground = 1000 * heightAt((x + flat[0] * 135) / 1000, (y + dy + flat[1] * 135) / 1000);
        if (!Number.isFinite(ground) || Math.abs(ground - z) > 70) throw RangeError('Foot needs a new foothold');
        const heel = Math.max(ground - z, Math.min(105, Math.max(0, dir[2])));
        const v = add(mul(flat, Math.sqrt(135 ** 2 - heel ** 2)), [0, 0, heel]);
        feet[s] = { toe, v, moving, z };
        contacts[s] = !moving && dz < 0.001;
        if (free && !moving) {
          // Turn about the ball of the supporting foot. Do not drag the plant with the pelvis.
          const shift = sub(toe, add(p['toe' + s], [0, root, 0]));
          // Gather the hips above the pivot instead of swinging them around the entire stance radius.
          const gain = free * 0.28;
          offset[0] += gain * shift[0];
          offset[1] += gain * shift[1];
          offset[1] += free * 0.72 * (toe[1] - root - p.pelvisHub[1] - (s === 'R' ? 35 : 180));
        }
      }
      offset[2] = (feet.L.z + feet.R.z) / 2;
      return { offset, feet, contacts, root, p };
    })
    .map(({ feet, contacts, root, p }, i, plan) => {
      const target = {};
      const offset = [0, 0, 0];
      for (let j = -4; j <= 4; j++) {
        const q = plan[(i + j + 240) % 240];
        for (let k = 0; k < 3; k++)
          offset[k] += ((5 - Math.abs(j)) * (q.offset[k] + q.p.pelvisHub[k] - p.pelvisHub[k])) / 25;
      }
      // Solve pelvis height against the reachable sphere of each planted leg first.
      for (const s of sides) {
        const f = feet[s],
          ankle = add(f.toe, f.v),
          hip = add(p['hip' + s], offset);
        const [a, b] = bones[s],
          r = a + b - 1;
        const swing = add(p['ankle' + s], offset);
        const dest = mix(ankle, swing, f.moving);
        const [dx, dy] = sub(hip, dest);
        if (f.moving < 1) {
          const excess = hip[2] - dest[2] - Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy));
          if (excess > 0) offset[2] -= excess * (1 - f.moving);
        }
      }
      for (const k in p) target[k] = add(p[k], offset);
      for (const s of sides) {
        const { toe, v, moving } = feet[s],
          h = target['hip' + s];
        const [a, b] = bones[s];
        let t = mix(toe, target['toe' + s], moving);
        const dir = mul(unit(mix(v, sub(p['ankle' + s], p['toe' + s]), moving)), 135);
        const floor = (q) => 1000 * heightAt(q[0] / 1000, q[1] / 1000);
        t[2] += Math.max(0, floor(t) - t[2], floor(add(t, dir)) - t[2] - dir[2]);
        let ankle = add(t, dir);
        const d = sub(ankle, h);
        if (len(d) > a + b && moving) {
          ankle = add(h, mul(unit(d), a + b - 0.01));
          t = sub(ankle, dir);
        }
        const raw = sub(p['knee' + s], p['hip' + s]);
        const axis = unit(sub(p['ankle' + s], p['hip' + s]));
        const bend = reject(raw, axis);
        const pole = add(bend, mul([-dir[0], -dir[1], 0], 1.15 * (1 - moving)));
        target['knee' + s] = knee(h, ankle, pole, a, b);
        target['ankle' + s] = target['heel' + s] = ankle;
        target['toe' + s] = t;
      }
      const world = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, add(v, [0, root, 0])]));
      return { target, world, contacts, root };
    });
  return result.map((frame, i) => ({
    ...frame,
    gameplay: {
      forward: frame.root / 1000,
      delta: (frame.root - result[(i + 239) % 240].root) / 1000,
      landed: sides.filter((s) => frame.contacts[s] && !result[(i + 239) % 240].contacts[s]),
    },
  }));
}
