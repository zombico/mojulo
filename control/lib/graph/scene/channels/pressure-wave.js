// Emitted into the page. One indexed surface per ground wave. Each tapered
// stroke has a narrow crest and a broad transparent skirt on either side.
export function pressureWave(T, mode) {
  const water = mode === 'water', inward = mode === 'inward';
  const arcs = water ? 5 : 7, steps = 16, bands = 5;
  const count = arcs * 2 * (steps + 1) * bands;
  const g = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const tint = new T.BufferAttribute(new Float32Array(count * 4), 4);
  const indices = [];
  for (let i = 0; i < count; i += bands) {
    if ((i / bands) % (steps + 1) === steps) continue;
    for (let j = i; j < i + bands - 1; j++)
      indices.push(j, j + 1, j + bands, j + 1, j + bands + 1, j + bands);
  }
  g.setIndex(indices);
  g.setAttribute('position', pos);
  g.setAttribute('color', tint);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide,
    forceSinglePass: true, blending: T.AdditiveBlending,
  }));
  mesh.frustumCulled = false;
  const offsets = [-1, -.18, 0, .13, .58], weights = [0, .24, 1, .37, 0];
  const ease = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));
  mesh.userData.wave = u => {
    let idx = 0;
    for (let layer = 0; layer < 2; layer++) for (let j = 0; j < arcs; j++) {
      const delay = layer * (water ? .19 : .105) + ((j * 3) % arcs) * .012;
      const t = Math.max(0, (u - delay) / (1 - delay));
      const head = ease(t / (water ? .36 : .21));
      const tail = ease((t - .42 - .03 * (j % 3)) / .58);
      const r = inward ? 1 - t * t : 1 - Math.pow(1 - t, water ? 1.7 : 3.4);
      const alpha = ease(t * 12) * (1 - ease((t - (inward ? .8 : .22)) / (inward ? .2 : .78)));
      for (let k = 0; k <= steps; k++) {
        const v = k / steps, s = tail + v * (head - tail);
        const taper = Math.sin(Math.PI * v);
        const a = (j + .43 * layer + s * .985 + (inward ? t * .76 : -.13 * t)) * 2 * Math.PI / arcs;
        const x = Math.cos(a), y = Math.sin(a);
        const mid = r * (1 - layer * .115 + (water ? .038 : .014) * Math.sin(3 * a + 5 * t)
          + (inward ? .09 * (s - .5) : 0));
        const width = Math.min(mid * .48, (water ? .115 : .165) * (layer ? .48 : 1) * taper);
        for (let b = 0; b < bands; b++, idx++) {
          const radius = mid + offsets[b] * width;
          pos.setXYZ(idx, radius * x, radius * y, 0);
          tint.setXYZW(idx, water ? .27 : inward ? .62 : 1, inward ? .32 : .84,
            water || inward ? 1 : .54, alpha * weights[b] * taper * (layer ? .57 : 1));
        }
      }
    }
    pos.needsUpdate = tint.needsUpdate = true;
  };
  return mesh;
}
