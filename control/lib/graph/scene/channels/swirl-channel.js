// The shared drawing operation accepts a curve that returns a cylindrical
// centreline and a banked half-width. Units belong to the caller's parent.
export function traceSwirl(mesh, t, delay, draw, hold, fade, sample) {
  const ease = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  const head = ease((t - delay) / draw),
    tail = ease((t - delay - draw - hold) / fade);
  mesh.visible = head > tail && mesh.material.opacity > 0;
  if (!mesh.visible) return;
  const pos = mesh.geometry.attributes.position,
    n = pos.count / 2,
    span = Math.sqrt(head - tail);
  const frame = {};
  for (let j = 0; j < n; j++) {
    const v = j / (n - 1),
      u = tail + (head - tail) * v;
    sample(u, frame, v, span);
    const { angle, radius, z, bank, width } = frame;
    const x = Math.cos(angle),
      y = Math.sin(angle),
      dr = width * span * Math.cos(bank),
      dz = width * span * Math.sin(bank);
    pos.setXYZ(j, (radius - dr) * x, (radius - dr) * y, z - dz);
    pos.setXYZ(j + n, (radius + dr) * x, (radius + dr) * y, z + dz);
  }
  pos.needsUpdate = true;
}

// A single generated alpha map is shared by every live layer. A graded cross-section moves
// with each surface. Timings are independent of the seed and frame rate.
export function swirlChannel(T, scene, trace) {
  const live = new Map();
  let glow,
    users = 0;
  function profile() {
    // Move the highlight across the stroke. A much finer reflected edge
    // follows a different curve, giving a fold without painting parallel lines.
    const pixels = new Uint8Array(128 * 128 * 4);
    for (let j = 0; j < 128; j++)
      for (let i = 0; i < 128; i++) {
        const u = i / 127,
          v = j / 127,
          peak = (x, w) => Math.exp(-(((v - x) / w) ** 2));
        const ridge = 0.24 + 0.125 * Math.sin(7 * u),
          echo = 0.65 + 0.18 * Math.sin(5 * u + 2.1);
        const a =
          0.64 * peak(ridge + 0.1, 0.215) +
          0.76 * peak(ridge, 0.036) +
          0.48 * peak(echo, 0.042) +
          0.16 * peak(echo - 0.08, 0.18);
        const feather = Math.min(1, v * 8, (1 - v) * 8);
        pixels.set([255, 255, 255, Math.round(255 * Math.min(1, a) * feather)], 4 * (j * 128 + i));
      }
    const map = new T.DataTexture(pixels, 128, 128);
    map.magFilter = map.minFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
  }
  function mount(m) {
    glow ??= profile();
    users++;
    const group = new T.Group();
    group.position.fromArray(m.at);
    scene.add(group);
    const layers = m.spec.swirl.layers.map((s, i) => {
      const n = Math.max(48, Math.ceil(Math.abs(s.turns) * 96));
      const geo = new T.PlaneGeometry(1, 1, n, 1);
      const mat = new T.MeshBasicMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        map: glow,
        toneMapped: false,
        blending: T.AdditiveBlending,
      });
      mat.forceSinglePass = true;
      const o = new T.Mesh(geo, mat);
      o.frustumCulled = false;
      o.raycast = () => {};
      group.add(o);
      let hash = Math.imul(m.spec.swirl.seed ^ Math.round(1000 * m.t0) ^ Math.imul(i + 1, 2654435761), 0x7feb352d);
      const phase = (((hash ^ (hash >>> 16)) >>> 0) / 4294967296) * 2 * Math.PI;
      const color = new T.Color(s.color);
      return { s, o, phase, color };
    });
    function step(t, at, gain = 1) {
      if (at) group.position.fromArray(at);
      for (const { s, o, phase, color } of layers) {
        const elapsed = t - s.delay,
          cycle = s.draw + s.hold + s.fade;
        const local = at && elapsed > 0 ? elapsed % cycle : elapsed,
          angle = s.phase + elapsed * s.spin;
        const envelope = Math.min(
          1,
          Math.max(0, local / s.draw),
          Math.max(0, (s.draw + s.hold + s.fade - local) / s.fade),
        );
        o.material.opacity = gain * s.opacity * Math.sqrt(envelope);
        o.material.color.copy(color);
        trace(o, local, 0, s.draw, s.hold, s.fade, (u, f, v) => {
          const flow = phase + u * 2 * Math.PI + local * 2.1;
          f.angle = angle + u * 2 * Math.PI * s.turns;
          f.radius = s.radius * (1 + 0.06 * Math.sin(flow));
          f.bank = s.bank + s.twist * Math.sin(flow * 0.7) * 0.58;
          f.z = s.z + s.rise * u + s.wave * Math.sin(flow);
          f.width =
            0.5 * s.width * Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.68) * (0.9 + 0.12 * Math.cos(flow * 2));
        });
      }
    }
    return {
      step,
      drop() {
        scene.remove(group);
        if (--users === 0) {
          glow.dispose();
          glow = null;
        }
        for (const { o } of layers) {
          o.geometry.dispose();
          o.material.dispose();
        }
      },
    };
  }
  function tick(moments, now) {
    const keep = new Set();
    for (const m of moments) {
      if (!m.spec?.swirl || now < m.t0 || now >= m.t0 + m.spec.dur) continue;
      const key = JSON.stringify([m.at, m.t0, m.spec.swirl]);
      if (keep.has(key)) continue;
      keep.add(key);
      if (!live.has(key)) live.set(key, mount(m));
      live.get(key).step(now - m.t0);
    }
    for (const [k, v] of live)
      if (!keep.has(k)) {
        v.drop();
        live.delete(k);
      }
  }
  tick.attach = (swirl) => mount({ at: [0, 0, 0], spec: { swirl }, t0: 0 });
  return tick;
}
