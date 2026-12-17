// Emitted only on pages with a solar cast. Local art units are centimetres.
// Paint the vector engraving once per active group of casts. Moving elements
// have world depth and share the page's ordinary depth test.
import { traceSwirl } from './swirl-channel.js';
export function solarChannel(T3, scene, document, camera, trace = traceSwirl) {
  const live = new Map(),
    pi = Math.PI,
    T = pi * 2;
  const { sin, cos, abs, max, min } = Math;
  const smooth = (x) => {
    x = min(1, max(0, x));
    return x * x * (3 - 2 * x);
  };
  const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const gold = '#ffbd45',
    ice = '#fff7b4',
    amber = '#ff7426';
  function texture(size, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.scale(size / 1400, size / 1400);
    ctx.translate(700, 700);
    draw(ctx);
    if (size === 256) {
      const fade = ctx.createLinearGradient(0, -700, 0, 700);
      for (const [u, a] of [
        [0, 0],
        [0.035, 0.38],
        [0.15, 1],
        [0.982, 1],
        [1, 0],
      ])
        fade.addColorStop(u, 'rgba(255,255,255,' + a + ')');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(-700, -700, 1400, 1400);
      ctx.globalCompositeOperation = 'source-over';
    }
    // Bake a warm fringe into the two high-frequency maps once. Each cast
    // then samples it with its core, without a fullscreen bloom pass.
    if (size >= 512 && 'filter' in ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-over';
      ctx.filter = 'blur(' + Math.round(size / 145) + 'px) saturate(220%)';
      ctx.drawImage(canvas, 0, 0);
    }
    const map = new T3.CanvasTexture(canvas);
    map.colorSpace = T3.SRGBColorSpace;
    return map;
  }
  function engrave(ctx) {
    const P = (x, y) => [x, y],
      pol = (r, a) => P(r * cos(a), r * sin(a));
    const path = (points, c, w = 1, f = 'none') => {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      if (f !== 'none') {
        ctx.closePath();
        ctx.fillStyle = f;
        ctx.fill();
      }
      if (c !== 'none') {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.stroke();
      }
    };
    const fill = (p, c) => path(p, 'none', 0, c);
    const arc = (r, a, b, c, w) =>
      path(
        range(257, (i) => pol(r, a + ((b - a) * i) / 256)),
        c,
        w,
      );

    for (let [idx, r] of [
      78, 95, 111, 216, 227, 237, 277, 289, 292, 478, 487, 536, 561, 574, 588, 596,
    ].entries()) {
      arc(r, 0, T, idx % 3 ? gold : ice, idx % 4 == 1 ? 2.6 : 1.5);
    }
    for (let [r, count, len] of [
      [99, 36, 98],
      [224, 72, 10],
      [280, 64, 15],
      [483, 112, 10],
      [562, 72, 23],
    ]) {
      for (let i = 0; i < count; i++) {
        let a = (i * T) / count,
          q = (l, y) => pol(r + y, a + l / r);

        let x = ((r * T) / count) * 0.38,
          y = len * (i % 2 ? 0.55 : 1);
        if (r === 99) {
          path([q(-x, 0), q(0, y), q(x, 0), q(0, 9)], ice, 1.2, gold);
          fill([q(0, y), q(x, 0), q(0, 9)], ice);
        } else {
          path([q(-x, 0), q(-x * 0.6, y * 0.41), q(-x, y), q(x, y), q(0.65 * x, 0.55 * y), q(x, 0)], gold, 1.1);
          fill(
            [q(-x * 0.45, y * 0.55), q(0, y * 0.9), q(0.45 * x, y * 0.55), q(0, y * 0.18)],
            i % 3 ? amber : ice,
          );
          path([q(x * 1.22, 0), q(x * 1.22, len)], ice, 1);
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      let a = (T * i) / 8,
        b = (x, y) => pol(357 + x, a + y / 420);

      path(
        range(40, (j) => b(32 * sin(j * 0.077), j * 6 - 107)),
        ice,
        2,
      );
      for (let j = 0; j < 11; j++)
        for (let sign of [-1, 1]) {
          let h = j * 19 - 99,
            x = 32 * sin((h + 107) * 0.0128),
            l = (1 - j * 0.038) * (sign > 0 ? 86 : 61),
            p = b(x, h),
            q = b(x + sign * l, h + 69 - j),
            curve = range(17, (k) => {
              let u = k / 16;
              return b(x + sign * l * (u + 0.19 * sin(pi * u)), h + u * (69 - j));
            });
          let feather = curve.concat(
            range(16, (k) => {
              let u = 1 - k / 16;
              return b(
                x + sign * (l * (u + 0.16 * sin(pi * u)) - 14 * sin(pi * u)),
                h + u * (69 - j) + 10 * sin(pi * u),
              );
            }),
          );
          path(feather, '#a13719', 0.8, j % 2 ? ice : gold);
          path([p, b(x + sign * l * 0.52, h + 30), q], amber, 0.78);
        }
      let sun = (x, y) => P((519 + x) * cos(a) - y * sin(a), (519 + x) * sin(a) + y * cos(a));
      for (let j = 0; j < 16; j++) {
        let a = (j * T) / 16;
        let v = (d, k = 0) => sun(d * cos(a) - k * sin(a), d * sin(a) + k * cos(a));
        path([v(16, -5), v(j % 4 ? 51 : 129), v(16, 5), v(25)], gold, 1.5, j % 4 ? gold : '#9a211e');
        fill([v(19, -2), v(j % 4 ? 46 : 118), v(24, 2)], ice);
      }
      for (let r of [66, 61, 56, 21])
        path(
          range(65, (j) => sun(r * cos((T * j) / 64), r * sin((T * j) / 64))),
          ice,
          r === 61 ? 2.8 : 1.4,
          r === 21 ? ice : 'none',
        );
      let d = (i * T) / 8;
      path([pol(172, d), pol(258, d - 0.058), pol(323, d), pol(258, d + 0.058)], ice, 1.8, '#c43a12');
      fill([pol(193, d), pol(260, d + 0.034), pol(301, d), pol(258, d - 0.006)], gold);
    }
  }
  let maps, lastUse;
  function makeMaps() {
    const seal = texture(1536, engrave);
    const glow = texture(128, (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 700);
      for (const [u, color] of [
        [0, '#fffbd7'],
        [0.13, '#ffb833'],
        [0.48, '#ff50057f'],
        [1, '#ff210000'],
      ])
        g.addColorStop(u, color);
      c.fillStyle = g;
      c.fillRect(-700, -700, 1400, 1400);
    });
    // A curved quill with swept, separated vanes. The same contour vocabulary
    // is used on the small folded leaves, in their own stem coordinates.
    function blade(c, fn, color) {
      c.beginPath();
      for (const side of [-1, 1])
        for (let j = 0; j <= 32; j++) {
          const u = side === 1 ? 1 - j / 32 : j / 32;
          const [x, y] = fn(u, side * Math.pow(max(0, sin(pi * u)), 0.8));
          c.lineTo(x, y);
        }
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    const brush = texture(512, (c) => {
      const quill = (u) => 120 * sin(1.84 * pi * u - 0.36) - 42;
      blade(c, (u, d) => [1360 * u - 680, quill(u) + d * 312 * (1 - 0.56 * u)], '#ff611137');
      // Long filaments leave the spine, sweep back and dissolve into points.
      for (const side of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          const start = 0.035 + j * 0.093 + (side > 0 ? 0.032 : 0);
          const reach = (0.19 + 0.13 * sin(pi * start)) * (1 - 0.024 * j);
          const arch = (side > 0 ? 514 : 386) * Math.pow(sin(pi * start), 0.62) * (0.91 + 0.09 * cos(1.9 * j));
          function plume(u, d) {
            const r = start + reach * u;
            const lift = arch * (1.67 * u - 0.76 * u * u + 0.017 * sin(T * u)) + d * arch * 0.153;
            return [1360 * r - 680, quill(r) + side * lift];
          }
          blade(c, (u, d) => plume(u, d * 1.38), '#fc320936');
          blade(c, plume, j % 3 === 0 ? '#ff5918c9' : '#ff97129e');
          blade(c, (u, d) => plume(u, d * 0.175 - 0.48 * sin(pi * u)), j % 3 === 1 ? '#ffffbe' : '#ffca48');
        }
        for (let j = 0; j < 2; j++) {
          blade(
            c,
            (u, d) => {
              const r = 0.095 + 0.11 * j + u * (0.88 - 0.113 * j);
              return [
                1360 * r - 680,
                quill(r) + side * ((490 + 75 * j) * sin(pi * u) * (0.88 + 0.1 * cos(4 * u + j)) + d * 4),
              ];
            },
            j % 2 ? '#ffae348e' : '#ff60228e',
          );
        }
      }
      for (const [width, color] of [
        [80, '#ff521382'],
        [37, '#ff9c10'],
        [12, '#fffdc7'],
      ]) {
        blade(c, (u, d) => [1360 * u - 680, quill(u) + d * width * (1.25 - u)], color);
      }
      // A single bright lance establishes the direction of travel.
      blade(c, (u, d) => [540 * u - 695, quill(0.39 * u) + d * (1 - u) * 155], '#ffb631');
      blade(c, (u, d) => [461 * u - 695, quill(0.34 * u) + d * (1 - u) * 78], '#fffbc7');
    });
    const leaf = texture(128, (c) => {
      for (const side of [-1, 1]) {
        blade(
          c,
          (u, d) => [side * (255 + 220 * d) * sin(pi * u), 1320 * u - 660],
          side < 0 ? '#ff7017df' : '#ffd35cf5',
        );
        for (let j = 0; j < 5; j++) {
          blade(
            c,
            (u, d) => [side * (u * (432 - 40 * abs(j - 2)) + 13 * d), -392 + 170 * j + 254 * u + 47 * sin(pi * u)],
            '#fff6a8',
          );
        }
      }
      blade(c, (u, d) => [d * 37, 1370 * u - 685], '#ffffde');
    });
    // The core, inner gold, amber skirt and haze sample this same falloff.
    // More gradient samples cost no extra scene draws. Feather the leading
    // and trailing ends too, so a rising shaft never has a flat lid.
    const shaft = texture(256, (c) => {
      const g = c.createLinearGradient(-700, 0, 700, 0);
      for (let i = 0; i <= 64; i++) {
        const x = i / 32 - 1;
        g.addColorStop(
          i / 64,
          'rgba(255,255,255,' + (Math.exp(-5 * x * x) - Math.exp(-5)) / (1 - Math.exp(-5)) + ')',
        );
      }
      c.fillStyle = g;
      c.fillRect(-700, -700, 1400, 1400);
    });
    return { seal, glow, brush, leaf, shaft };
  }
  function mount(m) {
    maps ??= makeMaps();
    const root = new T3.Group();
    root.position.fromArray(m.at);
    root.position.z += 0.035;
    root.scale.setScalar(0.01);
    scene.add(root);
    const seed = m.spec.solarSeed ^ Math.round(m.t0 * 1000);
    function random(i) {
      let h = Math.imul(seed + i, 0x7feb352d);
      h = Math.imul(h ^ (h >>> 16), 0x846ca68b);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }
    const phase = T * random(0);
    function mesh(geometry, map, color = 0xffffff, count = 0, add = true) {
      const mat = new T3.MeshBasicMaterial({
        map,
        color,
        transparent: true,
        depthWrite: false,
        blending: add ? T3.AdditiveBlending : T3.NormalBlending,
        side: T3.DoubleSide,
        toneMapped: false,
      });
      mat.forceSinglePass = true;
      const obj = count ? new T3.InstancedMesh(geometry, mat, count) : new T3.Mesh(geometry, mat);
      obj.frustumCulled = false;
      obj.raycast = () => {};
      root.add(obj);
      return obj;
    }
    const plane = (size, map) => mesh(new T3.PlaneGeometry(size, size), map);
    // Share a single engraving. Three moving apertures uncover it at its
    // finished size. Each arc uses its own angular origin and direction.
    const bands = [
      [0, 205, 0.08, 0.7, 6.04],
      [205, 463, 0.44, 1.04, 5.78],
      [463, 700, 0.98, 1.25, 5.44],
    ].map(([inner, outer, start, span, release], i) => {
      const geo = new T3.RingGeometry(inner, outer, 256, 1);
      const { position, uv } = geo.attributes;
      for (let j = 0; j < position.count; j++)
        uv.setXY(j, 0.5 + position.getX(j) / 1400, 0.5 + position.getY(j) / 1400);
      const arc = mesh(geo, maps.seal);
      const pen = plane(94, maps.glow);
      const direction = i === 1 ? -1 : 1;
      return { arc, pen, start, span, release, direction, r: [108, 289, 574][i] };
    });
    const pool = plane(1550, maps.glow);
    const ember = mesh(new T3.OctahedronGeometry(1), null, 0xffe29b);
    const halo = plane(1, maps.glow);
    halo.rotation.x = pi / 2;
    const rings = range(3, () => mesh(new T3.RingGeometry(0.993, 1, 128), null, 0xffdc7a));
    // Bend the mesh as well as the engraving. The two halves meet at
    // a raised midrib so the leaf keeps a silhouette when seen edge-on.
    const vane = new T3.PlaneGeometry(1, 1, 2, 16);
    for (let j = 0; j <= 16; j++) {
      const u = j / 16,
        bow = sin(pi * u);
      for (let k = 0; k < 3; k++) {
        const side = k - 1;
        vane.attributes.position.setXYZ(
          j * 3 + k,
          13 * bow + side * 33 * Math.pow(max(0, bow), 0.65),
          98 * (0.5 - u),
          8 * bow * (1 - abs(side)) + side * 10 * sin(T * u) + 6 * u * u,
        );
      }
    }
    const leaves = mesh(vane, maps.leaf, 0xffffff, 23);
    leaves.name = 'solar-feathers';
    const sparkCount = m.spec.sparkCount ?? 300;
    const sparks = mesh(new T3.PlaneGeometry(1, 1), maps.glow, 0xfff1cf, Math.max(1, sparkCount));
    sparks.count = sparkCount;
    const rocks = mesh(new T3.IcosahedronGeometry(1), null, 0x653128, 36, false);
    const temp = new T3.Object3D();
    function place(obj, i, r, a, z, x, y, h, tilt, bank = 0, yaw = 0) {
      temp.position.set(r * cos(a), r * sin(a), z);
      temp.rotation.set(tilt, 0, a, 'ZXY');
      if (bank) temp.rotateY(bank);
      if (yaw) temp.rotateZ(yaw);
      if (obj === sparks) {
        if (camera?.quaternion) temp.quaternion.copy(camera.quaternion);
        else temp.rotation.set(pi / 2, 0, 0);
        temp.scale.set(x * (3.4 + fine), h * (2.6 + fine), 1);
      } else temp.scale.set(x, y, h);
      temp.updateMatrix();
      obj.setMatrixAt(i, temp.matrix);
    }
    // Fineness controls edge width and temporal diffusion independently
    // of world scale, random streams, duration and impact time.
    const fine = m.spec.fineness ?? 0.8;
    const pillar = [0xfffee9, 0xffcb65, 0xff801c, 0xff4813].map((color) => {
      const o = mesh(new T3.PlaneGeometry(1, 1, 1, 12).rotateX(pi / 2), maps.shaft, color);
      o.name = 'solar-shaft';
      return o;
    });
    // Each strip has a persistent vertex buffer. The two inner coils rise
    // in opposite positions, the outer four skim the feather orbit.
    const strips = range(8, (i) =>
      mesh(new T3.PlaneGeometry(1, 1, 160, 1), i < 6 ? maps.brush : null, i < 6 ? 0xffffff : 0xffe195),
    );
    function step(t) {
      // Everything is evaluated at absolute age. Scrubbing, dropped frames and
      // replay have the same choreography. Keep the gameplay reveal at 2.68.
      const ramp = (at, len) => smooth((t - at) / len);
      const envelope = (at, len, end, tail) => ramp(at, len) * (1 - ramp(end, tail));
      const rise = envelope(1.32, 1.1, 4.56, 1.13);
      const hush = envelope(2.09, 0.39, 2.56 - 0.08 * fine, 0.13 + 0.24 * fine);
      const pulse = (width) => Math.exp(-(((t - 2.68) / width) ** 2));
      const flash = (1 - 0.75 * fine) * pulse(0.095) + 0.37 * fine * pulse(0.19) + 0.13 * fine * pulse(0.37);
      const charge = envelope(0.14, 1.97, 2.57, 0.18 + 0.17 * fine);
      const sustain = envelope(2.6, 0.32 + 0.19 * fine, 4.74, 1.05);
      // One spark leaves the centre, contracts just before the release, and
      // the flash opens the column. The ground outlasts the rising material.
      const size = (3 + 17 * charge) * (1 - 0.81 * hush) + 24 * flash;
      ember.position.z = 12 + 102 * charge + 26 * hush;
      ember.rotation.set(0, t * 2, t * 3);
      ember.scale.set(size, size, size * 1.6);
      ember.material.opacity = envelope(0.04, 0.24, 2.65, 0.16);
      halo.position.copy(ember.position);
      halo.scale.setScalar(size * 9);
      halo.material.opacity = ember.material.opacity * 0.86;
      pool.scale.setScalar(0.08 + 0.62 * ramp(0.15, 2.03) - 0.51 * hush + 0.3 * sustain);
      pool.material.opacity =
        (0.43 + 0.22 * sustain + 0.94 * flash - 0.15 * fine * sustain) * envelope(0, 0.46, 5.62, 1.29);
      bands.forEach(({ arc, pen, start, span, release, direction, r }, i) => {
        const u = ramp(start, span),
          v = ramp(release, 0.86);
        const n = Math.round(256 * (u - v));
        arc.visible = n > 0;
        arc.geometry.setDrawRange(0, 6 * n);
        const angle = phase + i * 2.39 + direction * (0.12 * t + 0.24 * sustain + T * v);
        arc.rotation.z = angle + (direction < 0 ? -T * (u - v) : 0);
        arc.material.opacity =
          (0.83 - 0.16 * fine - 0.49 * hush + 0.17 * flash) * envelope(start, 0.16, release, 0.86);
        const tip = angle + direction * T * (u - v);
        pen.position.set(r * cos(tip), r * sin(tip), 3);
        pen.material.opacity = 1.35 * sin(pi * u);
        pen.visible = pen.material.opacity > 0.001;
      });
      rings.forEach((o, i) => {
        const u = ramp([0.11, 1.14, 2.68][i], [0.64, 0.87, 0.78][i]);
        o.visible = u > 0 && u < 1;
        o.scale.setScalar(9 + [205, 491, 755][i] * (1 - (1 - u) ** 2));
        o.material.opacity = sin(pi * Math.sqrt(u)) * (i === 2 ? 1 : 0.65);
      });
      // Vertical planes turn around the world up axis. The outer light
      // arrives later, dims sooner and travels farther than the core.
      const facing = camera ? Math.atan2(camera.position.x - m.at[0], m.at[1] - camera.position.y) : 0;
      halo.rotation.set(pi / 2, 0, facing, 'ZXY');
      pillar.forEach((o, i) => {
        const start = 2.55 + i * 0.07 - 0.05 * fine;
        const head = ramp(start, 0.24 + 0.13 * i + 0.16 * fine),
          foot = ramp(5.09 - i * 0.21, 0.72 + 0.14 * fine);
        const width =
          (0.12 + 0.88 * ramp(start, 0.28 + i * 0.09 + 0.12 * fine)) *
          (1 - 0.93 * ramp(4.3 - i * 0.14, 0.95)) *
          (1 + 0.035 * sin(t * 6 - i));
        o.rotation.z = facing;
        o.scale.set([41, 113, 260, 518][i] * width * (1 + fine * 0.35), 1, 1500 * max(0.0001, head - foot));
        o.position.z = 750 * (head + foot);
        o.visible = head > foot;
        o.material.opacity =
          envelope(start, 0.15 + 0.26 * fine, 5.08 - i * 0.21, 0.59 + 0.15 * fine) *
          [1, 0.58, 0.275, 0.125][i] *
          (1 - 0.29 * fine) *
          (0.93 + flash * 0.84);
      });
      for (let i = 0; i < 23; i++) {
        // Peel off the drawing ring. Vary travel, bank and recovery without
        // changing the cue time or allocating a mesh per feather.
        const u = i / 23,
          bias = random(1230 + i),
          beat = random(1270 + i) * T;
        const lift = envelope(1.09 + 1.18 * u, 0.48 + 0.21 * bias, 4.76 + 0.68 * u, 0.64);
        const glide = ramp(1.13 + 1.18 * u, 1.19);
        const a =
          phase +
          4.78 +
          T * u +
          0.12 * t -
          glide * (t - 1.42 - u) * (0.42 + 0.18 * bias) +
          0.08 * sin(beat + t * 1.6);
        const scale = 0.001 + lift * (1 - 0.42 * hush) * (0.59 + 0.68 * bias);
        const bank = 0.66 * sin(beat + t * 2.15) + 0.23 * cos(a * 3 - t);

        place(
          leaves,
          i,
          596 + lift * (38 + 47 * sin(beat + t * 1.32)) - 86 * hush,
          a,
          8 + lift * (102 + 48 * sin(3 * a + 2 * t) + 28 * cos(beat + t * 2.5)),
          scale,
          scale,
          scale,
          0.36 * sin(t * 2 + beat),
          bank + 0.55,
          0.23 * sin(beat + t),
        );
      }
      leaves.material.opacity = envelope(1.09, 0.21, 5.52, 0.54) * (1 - 0.55 * hush);
      for (let i = 0; i < sparkCount; i++) {
        const u = (random(i + 18) + t * (m.spec.driftRate ?? 1) * (0.16 + 0.27 * random(i + 331))) % 1;
        const drift = envelope(0.22 + random(i + 712) * 2.34, 0.38, 5.23 + random(i + 970) * 1.13, 0.63);
        // A staggered spiral feeds the ember. The outward wave follows
        // the flash instead of ejecting every mote on the same frame.
        const lag = random(i + 44);
        const pull = envelope(1.55 + 0.64 * lag, 0.84 - 0.34 * lag, 2.64 + 0.19 * lag, 0.4 + 0.25 * lag);
        const s = max(0.001, drift * sin(pi * u) * (0.72 + random(i + 15) * 2.22) * (1 - 0.7 * pull));
        place(
          sparks,
          i,
          (55 + random(i + 55) * 632) * (1 - 0.976 * pull),
          random(i + 641) * T - t * 0.34 - 3.2 * pull,
          u * u * (180 + random(i) * 445) * (0.14 + 0.86 * sustain) * (1 - pull) +
            pull * (ember.position.z + 16 * sin(11 * u + i)),
          s,
          s,
          s * (i % 9 ? 2 : 4),
          0.18,
        );
      }
      sparks.material.opacity = envelope(0.22, 0.52, 6.28, 0.71);
      for (let i = 0; i < 36; i++) {
        const h = envelope(2.69 + random(i) * 0.62, 0.81, 4.17 + random(i + 42) * 0.96, 0.53);
        const s = max(0.001, (5 + random(i + 145) * 15) * h);
        place(
          rocks,
          i,
          545 + 190 * random(i + 11),
          i * 2.4 - t * 0.14 + phase,
          h * (47 + random(i + 88) * 270 + 22 * sin(3 * t + i)),
          s,
          s * 0.8,
          s * 0.6,
          t + i,
        );
      }
      for (const o of [rocks, leaves, sparks]) o.instanceMatrix.needsUpdate = true;
      strips.forEach((o, i) => {
        const outer = i < 4,
          coil = i >= 6;
        // Move the leading edge along each path. The tail follows it out.
        const start = outer ? 1.32 + i * 0.19 : coil ? 2.81 + (i - 6) * 0.18 : 3.02 + (i - 4) * 0.28;
        const end = outer ? 4.25 + i * 0.23 : coil ? 4.95 + (i - 6) * 0.27 : 4.18 + (i - 4) * 0.32;
        const draw = outer ? 0.87 : 1.12,
          fade = outer ? 0.82 : 1.17;
        o.material.opacity =
          envelope(start, 0.33 + 0.17 * fine, end + 0.28, 0.6 + 0.12 * fine) *
          (outer ? (0.89 - 0.71 * hush - 0.09 * fine) * (1 - 0.48 * ramp(3.01, 1.02)) : 1 - 0.21 * fine);
        trace(o, t, start, draw, end - start - draw, fade, (u, f, v, span) => {
          const a =
            phase +
            (outer
              ? (i * pi) / 2 - t * 0.92 + u * 1.39
              : pi * i + (coil ? u * 22 - t * 3 : u * (i % 2 ? 4.7 : 3.62) - t * 1.54));
          const r = outer
            ? 625 - 132 * hush + 43 * sin(t * 2 + i) + 13 * sin(u * 7 + i + t * 2)
            : coil
              ? 58 + u * 86
              : 95 + u * (i % 2 ? 290 : 417);
          const z = outer
            ? (1 - u) ** 2 * (84 + 98 * rise) + 18 + 16 * sin(4 * u + t + i)
            : coil
              ? u * 630
              : 47 + u * (i % 2 ? 856 : 764) + 23 * sin(u * 6);
          const w = coil ? 1.4 : (outer ? 89 : 50) * (0.84 + 0.32 * random(i + 999)) * (1 + 0.18 * sin(3 * t + i));
          f.angle = a;
          f.radius = r;
          f.width = w;
          f.bank = coil ? 0.33 : (outer ? 1.08 : 0.47) + 0.39 * sin(5.6 * u - 2.3 * t + 1.7 * i);
          f.z = outer ? Math.hypot(z, w * 0.67 * span) : z;
        });
      });
    }
    return {
      step,
      drop() {
        scene.remove(root);
        for (const obj of root.children) {
          obj.geometry.dispose();
          obj.material.dispose();
          if (obj.isInstancedMesh) obj.dispose();
        }
      },
    };
  }
  return (moments, now) => {
    const seen = new Set();
    for (const m of moments) {
      if (m.spec?.solarSeed === undefined || now < m.t0 || now >= m.t0 + m.spec.dur) continue;
      const key = [m.spec.solarSeed, m.t0, ...m.at].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      if (!live.has(key)) live.set(key, mount(m));
      live.get(key).step(now - m.t0);
    }
    for (const [key, cast] of live)
      if (!seen.has(key)) {
        cast.drop();
        live.delete(key);
      }
    // Reuse the five shared maps for nearby recasts. Mesh lifetimes stay per cast.
    if (live.size) lastUse = now;
    if (!live.size && maps && (now < lastUse || now - lastUse >= 15)) {
      for (const tex of Object.values(maps)) tex.dispose();
      maps = null;
    }
  };
}
