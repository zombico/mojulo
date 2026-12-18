// One indexed surface per shell. The narrow samples catch the folded lip.
// Kept self-contained so the status and moment channels can emit the same code.
export function silkOnion(T, scene, O, oi, B) {
  const N = 28,
    across = [0, 0.08, 0.14, 0.18, 0.23, 0.38, 0.62, 0.83, 0.93, 1],
    profile = [0, 0.18, 0.46, 1, 0.54, 0.28, 0.13, 0.09, 0.15, 0],
    W = across.length;
  const g = new T.BufferGeometry(),
    count = O.petals * (N + 1) * W;
  const p = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const c = new T.BufferAttribute(new Float32Array(count * 4), 4);
  const idx = [];
  for (let j = 0; j < O.petals; j++)
    for (let i = 0; i < N; i++)
      for (let v = 0; v < W - 1; v++) {
        const a = (j * (N + 1) + i) * W + v;
        idx.push(a, a + 1, a + W, a + 1, a + 1 + W, a + W);
      }
  g.setAttribute('position', p);
  g.setAttribute('color', c);
  g.setIndex(idx);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
  });
  mat.forceSinglePass = true;
  mat.userData.__fire = true;
  const m = new T.Mesh(g, mat);
  m.frustumCulled = false;
  m.raycast = () => {};
  m.visible = false;
  m.renderOrder = 6;
  scene.add(m);
  const tau = 2 * Math.PI,
    smooth = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
  const rows = Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N;
    return {
      s,
      r: (Math.sin(Math.PI * s ** 0.72) * (1 - s) ** 0.3) / 0.876,
      weight: Math.sin(Math.PI * s) ** 0.38,
    };
  });
  const tint = B[1];
  m.userData.drawSilk = (cc, t, k, a, ex, ey) => {
    let n = 0;
    const scale = k * (1 + O.pulse * Math.sin(tau * (O.hz * t + O.phase)));
    const start = 0.115 * oi;
    for (let j = 0; j < O.petals; j++) {
      const phase = j * 2.4 + oi,
        open = smooth((t - start - 0.055 * (1 + Math.sin(phase))) / 0.56);
      const root = tau * (O.phase + j / O.petals + O.turn * t);
      for (const { s, r, weight } of rows) {
        const wave = Math.sin(s * 5.6 - t * 3.2 + phase);
        const theta = root + tau * O.twist * s + 0.32 * wave * s;
        const radius = O.r * scale * r * (0.8 + 0.2 * open + 0.12 * wave);
        const z =
          cc[2] + O.z * k + O.h * scale * s * (0.48 + 0.52 * open) * (0.97 + 0.046 * Math.sin(phase + t * 2));
        // Grazing angles carry the silhouette. The near wall clears the face.
        const d = Math.cos(theta) * ex + Math.sin(theta) * ey;
        const side = 1 - d * d,
          clear = 1 - 0.93 * smooth((d + 0.04) / 0.74);
        const gain = open * weight * clear * (0.62 + 0.38 * side) * (0.72 + 0.28 * wave);
        const half = ((Math.PI * O.width) / O.petals) * (1.14 + 0.36 * wave);
        for (let v = 0; v < W; v++, n++) {
          const u = across[v],
            angle = theta + half * (2 * u - 1);
          p.setXYZ(n, cc[0] + radius * Math.cos(angle), cc[1] + radius * Math.sin(angle), z);
          const lip = profile[v],
            white = 0.63 * lip * lip;
          c.setXYZW(
            n,
            tint[0] + white * (1 - tint[0]),
            tint[1] * (0.16 + 0.54 * u) + white * (1 - tint[1]),
            tint[2] * u + white * (1 - tint[2]),
            Math.min(1, (2.45 * lip - 1.25 * lip * lip) * gain),
          );
        }
      }
    }
    p.needsUpdate = c.needsUpdate = true;
    mat.opacity = a;
  };
  return m;
}
