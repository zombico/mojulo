// Draw the interval of a parametric stroke between its moving tail and head.
// All clocks are normalized. Geometry and timing can be sampled in any order.
export function effectArt(kind, paint, time = 0.58) {
  const pi = Math.PI,
    tau = 2 * pi,
    sin = Math.sin,
    cos = Math.cos;
  const unit = (x) => Math.min(1, Math.max(0, x)),
    ease = (x) => ((x = unit(x)), x * x * (3 - 2 * x));
  const beat = (start, length) => ease((time - start) / length);
  const polar = (a, r) => [128 + r * cos(a), 128 + r * sin(a)];
  const pt = ([x, y]) => x.toFixed(2) + ' ' + y.toFixed(2);
  function stroke(curve, head, tail, color, width, alpha = 1, angle = 0, fill = false) {
    if (head <= tail || alpha <= 0.001) return;
    let d = 'M' + pt(curve(tail));
    const steps = Math.ceil(28 * (head - tail));
    for (let i = 1; i <= steps; i++) d += ' L' + pt(curve(tail + ((head - tail) * i) / steps));
    paint(d + (fill ? 'Z' : ''), color, fill ? 0 : width, alpha, angle);
  }
  function glow(curve, h, t, c, w, k, angle = 0) {
    stroke(curve, h, t, c, w * 4, 0.16 * k, angle);
    stroke(curve, h, t, c, w, 0.86 * k, angle);
    stroke(curve, h, t, '#fff', w * 0.37, k, angle);
  }
  if (kind === 'ward') {
    // Point-up cell inside the hex distance field. A pair of leading
    // corners meets the trailing pair, then a short inner bevel catches light.
    for (let j = 0; j < 6; j++) {
      const a = -pi / 2 + (j * pi) / 3,
        b = a + pi / 3;
      const edge = (r) => (u) => [
        128 + r * ((1 - u) * cos(a) + u * cos(b)),
        128 + r * ((1 - u) * sin(a) + u * sin(b)),
      ];
      const d = 0.088 * Math.min(j, 5 - j);
      stroke(edge(116), beat(d, 0.32), 0, '#fff', 3.7, 0.97);
      stroke(edge(106), 0.23 * beat(0.22 + d, 0.35), 0, '#fff', 2.2, 0.65);
      stroke(edge(106), 1, 1 - 0.23 * beat(0.22 + d, 0.35), '#fff', 2.2, 0.65);
    }
  } else if (kind === 'heal') {
    const h = beat(0, 0.46),
      t = beat(0.68, 0.32);
    const mid = (u) => [40 + 169 * u - 14 * sin(tau * u), 225 - 197 * u - 18 * sin(tau * u)];
    glow(mid, h, t, '#ffc75e', 4, 1);
    for (const side of [-1, 1]) {
      const open = beat(side > 0 ? 0.19 : 0.11, 0.4),
        close = beat(0.63, 0.32);
      const edge = (u) => {
        const [x, y] = mid(u),
          b = side * (side > 0 ? 32 : 22) * sin(pi * u) * open * (1 - 0.44 * close);
        return [x + b, y + b * 0.77];
      };
      const front = Math.min(h, open);
      stroke(
        (u) => (u < 0.5 ? edge(2 * u) : mid(2 - 2 * u)),
        1,
        0,
        '#ffad48',
        0,
        0.38 * open * (1 - close),
        0,
        true,
      );
      glow(edge, front, close, '#ffbd50', 2.9, 0.95);
      for (let j = 1; j <= 3; j++) {
        let f = 0.18 * j + 0.04;
        const [x, y] = mid(f),
          [a, b] = edge(f + 0.17);
        stroke(
          (u) => [x + (a - x) * u, y + (b - y) * u - 4 * sin(u * pi)],
          beat(0.21 + j * 0.078, 0.19),
          0,
          '#fff3b4',
          1.7,
          0.9 * (1 - close),
        );
      }
    }
    const star = sin(pi * beat(0.43, 0.45));
    for (let j = 0; j < 4; j++)
      stroke(
        (u) => [72 + cos((j * pi) / 2) * 21 * u, 63 + sin((j * pi) / 2) * 32 * u],
        star,
        0,
        '#fffee0',
        3,
        star,
      );
  } else if (kind === 'shock') {
    // Each branch starts at an exact knot on the trunk, after the leader arrives.
    const trunk = [
      [31, 234],
      [89, 177],
      [69, 174],
      [139, 116],
      [110, 121],
      [171, 65],
      [155, 61],
      [205, 19],
    ];
    const path = (points) => (u) => {
      const f = u * (points.length - 1),
        i = Math.min(points.length - 2, Math.floor(f));
      return points[i].map((x, k) => x + (points[i + 1][k] - x) * (f - i));
    };
    const h = unit(time / 0.48),
      t = beat(0.53, 0.45);
    const arc = (c, a, b, w, k) => {
      stroke(c, a, b, '#603aff', w * 4, 0.23 * k);
      glow(c, a, b, '#57caff', w, k);
      stroke(c, a, Math.max(b, a - 0.12), '#ffffff', w * 0.78, k);
    };
    arc(path(trunk), h, t, 6, 1);
    for (const [i, ...points] of [
      [1, [117, 189], [157, 150]],
      [3, [183, 104], [167, 102], [224, 52]],
      [4, [120, 83], [132, 82], [101, 45]],
      [5, [164, 34], [178, 21]],
    ]) {
      const at = (0.48 * i) / 7 + 0.026;
      arc(path([trunk[i], ...points]), beat(at, 0.24), beat(0.52 + i * 0.04, 0.25), 2.6, 0.88);
    }
    arc(path(trunk), beat(0.48, 0.18), beat(0.64, 0.22), 3, 0.73);
  } else if (kind === 'burst') {
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12,
        r = [114, 74, 93, 62][j % 4],
        d = 0.038 * (j % 3);
      const h = beat(d, 0.29),
        tail = beat(0.23 + d, 0.58);
      const ray = (u) => polar(a + 0.085 * sin(u * pi), r * u);
      glow(ray, h, tail, '#ff6329', 9, 0.92 * (1 - tail));
      stroke(
        (u) => polar(a - 0.08, r * u * 0.85),
        beat(0.09 + d, 0.28),
        beat(0.34 + d, 0.46),
        '#ffdf78',
        2.7,
        1 - tail,
      );
    }
  } else if (kind === 'wave') {
    for (let j = 0; j < 6; j++) {
      const d = (j % 2) * 0.11;
      for (let k = 0; k < 2; k++) {
        const r = (100 - 10 * k) * (0.55 + 0.45 * beat(0, 0.88));
        glow(
          (u) => polar(((j + u * 0.96) * tau) / 6, r + 2 * sin(u * pi)),
          beat(d + k * 0.15, 0.38),
          beat(0.4 + d + k * 0.1, 0.39),
          '#ff8044',
          k ? 1.7 : 4,
          1 - beat(0.52, 0.47),
        );
      }
    }
  }
}
export function effectPrints(T, scene, camera, art, doc, Path) {
  const cache = new Map();
  return function mount(kind, seed) {
    if (!Path) return null;
    if (!cache.has(kind)) {
      const cv = doc.createElement('canvas');
      cv.width = cv.height = 768;
      const x = cv.getContext('2d');
      // 36 cells. Burst shares its atlas with the delayed floor echo.
      for (let f = 0; f < 36; f++) {
        const echo = kind === 'burst' && f >= 18;
        x.save();
        x.translate(128 * (f % 6), 128 * Math.floor(f / 6));
        x.scale(0.5, 0.5);
        art(
          echo ? 'wave' : kind,
          (d, c, w, k, a) => {
            const path = new Path(d);
            x.save();
            x.translate(128, 128);
            x.rotate((a * Math.PI) / 180);
            x.translate(-128, -128);
            x.globalAlpha = k;
            x.strokeStyle = x.fillStyle = c;
            x.lineJoin = 'round';
            x.lineCap = 'round';
            if (w) {
              x.lineWidth = w;
              x.stroke(path);
            } else x.fill(path);
            x.restore();
          },
          kind === 'burst' ? (f % 18) / 17 : f / 35,
        );
        x.restore();
      }
      const map = new T.CanvasTexture(cv);
      map.generateMipmaps = false;
      map.minFilter = T.LinearFilter;
      if (kind !== 'ward') map.colorSpace = T.SRGBColorSpace;
      cache.set(kind, { map, refs: 0 });
    }
    const entry = cache.get(kind);
    entry.refs++;
    function release() {
      if (--entry.refs === 0) {
        entry.map.dispose();
        cache.delete(kind);
      }
    }
    if (kind === 'ward') return { map: entry.map, dispose: release };
    const heal = kind === 'heal',
      shock = kind === 'shock',
      count = heal ? 11 : shock ? 5 : 2;
    const m = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: entry.map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
      count,
    );
    const clock = new T.InstancedBufferAttribute(new Float32Array(count), 1);
    m.geometry.setAttribute('strokeTime', clock);
    m.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float strokeTime; varying float vStroke;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStroke=strokeTime;');
      shader.fragmentShader =
        'varying float vStroke;\nvec2 stamp(float f,vec2 q){return (vec2(mod(f,6.),5.-floor(f/6.))+.01+.98*q)/6.;}\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
       float frame0=floor(vStroke);
       diffuseColor*=mix(texture2D(map,stamp(frame0,vMapUv)),texture2D(map,stamp(min(35.,frame0+1.),vMapUv)),fract(vStroke));`,
        );
    };
    m.frustumCulled = false;
    m.raycast = () => {};
    m.renderOrder = 9;
    scene.add(m);
    const obj = new T.Object3D(),
      col = new T.Color(),
      tau = 2 * Math.PI,
      frac = (x) => x - Math.floor(x);
    function draw(cc, t, fade, show) {
      m.visible = show && fade > 0 && t >= 0;
      if (!m.visible) return;
      m.position.fromArray(cc);
      for (let i = 0; i < count; i++) {
        const a = seed + i * 2.4;
        obj.quaternion.copy(camera.quaternion);
        let gain;
        if (heal) {
          const u = frac(Math.max(0, t - i * 0.135) / 2.05),
            angle = a + u * 3.5,
            r = 0.44 + 0.21 * Math.sin(Math.PI * u);
          clock.setX(i, 35 * u);
          obj.position.set(r * Math.cos(angle), r * Math.sin(angle), 0.06 + 1.97 * u);
          obj.rotateZ(0.55 * Math.sin(angle * 2) - 0.38);
          obj.rotateY(0.96 * Math.sin(a + t * 3));
          obj.scale.setScalar(0.25 + 0.16 * frac(a));
          gain = Math.sin(Math.PI * u) ** 1.3 * Math.min(1, t / 0.55);
        } else if (shock) {
          const u = frac(Math.max(0, t - i * 0.11) / 0.81),
            angle = a + 0.86 * Math.floor(Math.max(0, t - i * 0.11) / 0.81);
          clock.setX(i, 35 * u);
          obj.position.set(0.68 * Math.cos(angle), 0.68 * Math.sin(angle), 0.95 + 0.48 * Math.sin(a * 3));
          obj.rotateZ(0.62 + Math.sin(angle) * 0.94);
          if (i % 2) obj.rotateY(Math.PI);
          obj.scale.set(0.81, 1.12, 1);
          gain = 0.34 + 0.66 * Math.sin(Math.PI * u);
        } else {
          const u = Math.min(1, Math.max(0, (frac(t / 0.7) - i * 0.16) / (i ? 0.84 : 0.72)));
          clock.setX(i, 18 * i + 17 * u);
          obj.position.set(0, 0, i ? 0.05 : 0.81);
          if (i) obj.quaternion.identity();
          obj.rotateZ(a + 0.23 * u);
          obj.scale.setScalar((i ? 3.55 : 2.62) * (0.58 + 0.42 * (1 - (1 - u) ** 4)));
          gain = 1 - 0.6 * u;
        }
        obj.updateMatrix();
        m.setMatrixAt(i, obj.matrix);
        m.setColorAt(i, col.setScalar(gain * fade));
      }
      clock.needsUpdate = m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    return {
      draw,
      dispose() {
        scene.remove(m);
        m.dispose();
        m.geometry.dispose();
        m.material.dispose();
        release();
      },
    };
  };
}
