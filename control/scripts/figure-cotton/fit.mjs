import * as T from '../../public/vendor/three/three.module.min.js';
import fs from 'node:fs';
import v8 from 'node:v8';
const V = T.Vector3;
for (const cast of ['female', 'male']) {
  const { mesh: m, recipe: r } = v8.deserialize(fs.readFileSync(process.env.COTTON_DIR + '/' + cast + '.v8'));
  const [span, , z] = r.rig.joints.shoulderR.at,
    hip = r.rig.joints.hipR.at[2],
    P = m.vertices.map((q) => new V(...q)),
    part = (i) => m.provenance[i].part;
  const torso = [],
    ids = new Set(),
    faces = [];
  for (const f of m.faces) {
    if (['torso', 'pelvis'].includes(part(f[0])) && f.every((i) => ['torso', 'pelvis', 'neck'].includes(part(i))))
      torso.push(f.map((i) => P[i]));
    if (part(f[0]).startsWith('top')) {
      faces.push(f);
      f.forEach((i) => ids.add(i));
    }
  }
  const smooth = (t) => {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  };
  const near = new Map([...ids].map((i) => [i, new Set()]));
  for (const f of faces) for (const i of f) for (const j of f) if (i !== j) near.get(i).add(j);
  const goal = new Map(),
    floor = new Map(),
    o = new V(),
    v = new V(),
    h = new V(),
    ray = new T.Ray(o, v);
  const base = z - 0.46 * span;
  for (const i of ids) {
    const p = P[i];
    o.set(0, 0, Math.min(base, p.z));
    v.subVectors(p, o);
    const l = v.length();
    v.normalize();
    let far = 0;
    for (const [a, b, c] of torso) {
      if (p.z < base && (Math.min(a.z, b.z, c.z) > p.z || Math.max(a.z, b.z, c.z) < p.z)) continue;
      if (ray.intersectTriangle(a, b, c, false, h)) far = Math.max(far, h.distanceTo(o));
    }
    const t = smooth((p.z - base) / (0.5 * span)),
      gap = 0.004 + 0.005 * (1 - t);
    const dist = far > l * 0.46 && far < l * 1.4 ? far + gap : l;
    const q = o.clone().addScaledVector(v, dist);
    floor.set(i, { p: q, dir: v.clone() });
    goal.set(i, q.clone().lerp(p, (1 - t) * 0.2));
  }
  for (let k = 0; k < 22; k++) {
    const prev = new Map(goal);
    for (const i of ids) {
      const adj = near.get(i),
        { p, dir } = floor.get(i);
      const mean = new V();
      for (const j of adj) mean.add(prev.get(j));
      mean.multiplyScalar(1 / adj.size);
      const q = prev.get(i).clone().lerp(mean, 0.52);
      const shrink = q.clone().sub(p).dot(dir);
      if (shrink < 0) q.addScaledVector(dir, -shrink);
      q.z = T.MathUtils.lerp(q.z, P[i].z, 0.3 * (1 - smooth((P[i].z - base) / (0.4 * span))));
      goal.set(i, q);
    }
  }
  // Let cotton bridge a sharp prominence rather than following a single skin sample.
  const orig = new Map(goal);
  for (const i of ids) {
    const a = orig.get(i);
    const front = smooth(a.y / (0.47 * span)) * smooth((z - 0.11 * span - a.z) / (0.3 * span));
    const q = a.clone();
    if (front > 0) {
      let y = a.y;
      for (const b of orig.values()) {
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const cost = (dx * dx + dz * dz) / (span * 0.62);
        y = Math.max(y, b.y - cost);
      }
      q.y += (y - a.y) * front * 0.95;
    }
    // Seat the shoulder straps against the upper surface of the trapezius.
    const onShoulder =
      smooth((q.z - z + 0.1 * span) / (0.28 * span)) * smooth((0.45 * span - Math.abs(q.y)) / (0.23 * span));
    if (onShoulder > 0) {
      o.set(q.x, q.y, z + span);
      v.set(0, 0, -1);
      let top = -Infinity;
      for (const [a, b, c] of torso) if (ray.intersectTriangle(a, b, c, false, h)) top = Math.max(top, h.z);
      if (top > z - 0.16 * span) q.z -= onShoulder * Math.min(0.018, Math.max(0, q.z - top - 0.003));
    }
    const tuck = smooth((hip + span * 1.17 - q.z) / (0.29 * span));
    q.x *= 1 - 0.13 * tuck;
    q.y *= 1 - 0.12 * tuck;
    goal.set(i, q);
  }
  const normals = new Map([...ids].map((i) => [i, new V()]));
  for (const f of faces) {
    const [a, b, c] = f.map((i) => goal.get(i));
    const n = new V().crossVectors(b.clone().sub(a), c.clone().sub(a));
    for (const i of f) normals.get(i).add(n);
  }
  function data(v, C) {
    if (!v.every(Number.isFinite)) throw Error('Invalid tank vertex');
    return Buffer.from(C.from(v).buffer).toString('base64');
  }
  const corners = faces.flat();
  console.log(cast, corners.length / 3);
  fs.writeFileSync(
    process.env.COTTON_DIR + '/' + cast + '.fit',
    JSON.stringify({
      v: data(
        corners.flatMap((i) => goal.get(i).toArray()),
        Float32Array,
      ),
      n: data(
        corners.flatMap((i) =>
          normals
            .get(i)
            .normalize()
            .toArray()
            .map((t) => Math.round(t * 127)),
        ),
        Int8Array,
      ),
    }),
  );
}
