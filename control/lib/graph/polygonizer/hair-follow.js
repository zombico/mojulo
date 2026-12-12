// Two shared followers per animated groom. Sample earlier head rotations, retaining
// the current pivot so locomotion never pulls a lock away from its attachment.
export function followFrames(flat, count, head, seconds, once) {
  const stride = count * 7, keys = flat.length / stride, out = [];
  const sample = k => {
    const i = (once ? Math.max(0, k) : (k % keys + keys) % keys) * stride + head * 7;
    return flat.slice(i, i + 7);
  };
  for (let k = 0; k < keys; k++) {
    out.push(...flat.slice(k * stride, (k + 1) * stride));
    const now = sample(k);
    for (const delay of [0.055, 0.125]) {
      const offset = delay * (once ? keys - 1 : keys) / seconds;
      const n = Math.floor(offset), fraction = offset - n;
      const q = [0, 0, 0, 0];
      // A short weighted history softens the reversal. Match quaternion hemispheres.
      for (const [back, weight] of [[0, 0.2], [n, 0.8 * (1 - fraction)], [n + 1, 0.8 * fraction]]) {
        const past = sample(k - back);
        const sign = q.reduce((s, _, i) => s + past[i] * now[i], 0) < 0 ? -1 : 1;
        for (let i = 0; i < 4; i++) q[i] += sign * weight * past[i];
      }
      const length = Math.hypot(...q);
      out.push(...q.map(v => Math.round(10000 * v / length) / 10000), ...now.slice(4));
    }
  }
  return out;
}

// Each loft records its first vertex, station count, ring size and flexibility.
// All points in a cross-section bend together, including the fan at each end.
export function followSkin(mesh, skin, first) {
  const { ranges, strength } = skin.hairFollow;
  const flex = [];
  if (!(strength > 0 && strength <= 1)) throw new Error("Invalid hair sway strength");
  for (const [base, rows, ring, scale] of ranges) {
    if (![base, rows, ring].every(Number.isSafeInteger) || base < 0 || rows < 2 || ring < 3 || base + rows * ring + 2 > mesh.provenance.length || !(scale > 0 && scale <= 1)) throw new Error("Invalid hair follow range");
    for (let j = 0; j < rows; j++) {
      const u = j / (rows - 1);
      for (let r = 0; r < ring; r++) flex[base + j * ring + r] = [u, scale];
    }
    flex[base + rows * ring + 1] = [1, scale];
  }
  const joints = skin.joints.slice(), weights = skin.weights.slice();
  mesh.provenance.forEach(({ part, id }, i) => {
    if (part !== 'hair') return;
    const f = flex[Number(id.slice(id.lastIndexOf('v') + 1))];
    if (!f || f[0] <= 0.25) return;
    const [u, scale] = f, t = (u - 0.25) / 0.75, w = strength * scale * t * t * (3 - 2 * t);
    const blend = Math.max(0, 2 * t - 1);
    const pairs = weights[i].map((v, j) => [joints[i][j], v * (1 - w)]);
    pairs.push([first, w * (1 - blend)], [first + 1, w * blend]);
    const top = pairs.sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = top.reduce((s, p) => s + p[1], 0);
    joints[i] = top.map(p => p[0]);
    weights[i] = top.map(p => p[1] / sum);
  });
  return { ...skin, joints, weights };
}
