// Open apertures leave the animated eyes and painted lashes visible.
// Width and height are relative to the neutral eye, wire gauge to head width.
export const ANIME_FRAMES = Object.freeze({
  roundGlasses: { reads: 'round brass wire', colour: '#88542b', width: 1.29, height: 1.20, power: 1, gauge: 0.006 },
  rectangularGlasses: { reads: 'slim rectangular acetate', colour: '#252137', width: 1.39, height: 0.79, power: 0.46, gauge: 0.009 },
  halfRimGlasses: { reads: 'open lower rims with a strong upper arc', colour: '#35435d', width: 1.32, height: 0.86, power: 0.69, gauge: 0.009, half: true },
  oversizedGlasses: { reads: 'oversized soft square frames', colour: '#633349', width: 1.56, height: 1.37, power: 0.76, gauge: 0.011 },
  catEyeGlasses: { reads: 'upswept outer corners', colour: '#9d2044', width: 1.38, height: 0.93, power: 0.86, gauge: 0.009, flare: 0.45 },
  browlineGlasses: { reads: 'dark upper bar and thin metal lower rim', colour: '#38261f', width: 1.38, height: 1.03, power: 0.7, gauge: 0.006, brow: true },
});

// Sweep a closed six-sided wire along a ring or an open centreline.
// The rim bends in XZ, the arms turn toward the ears in XY.
function wire(path, radius, group, loop = false, arm = false) {
  const points = [], faces = [], n = path.length, sides = 6;
  for (let i = 0; i < n; i++) {
    const a = path[i - 1] ?? path[loop ? n - 1 : 0], b = path[i + 1] ?? path[loop ? 0 : n - 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const d = Math.hypot(dx, arm ? dy : dz);
    const r = typeof radius === 'function' ? radius(i) : radius;
    for (let j = 0; j < sides; j++) {
      const angle = 2 * Math.PI * j / sides, u = r * Math.cos(angle) / d, v = r * Math.sin(angle);
      const offset = arm ? [-dy * u, dx * u, v] : [-dz * u, -v, dx * u];
      points.push(path[i].map((x, k) => x + offset[k]));
      if (i || loop) {
        const prev = ((i + n - 1) % n) * sides, cur = i * sides, k = (j + 1) % sides;
        faces.push([prev + j, prev + k, cur + j], [cur + j, prev + k, cur + k]);
      }
    }
  }
  if (!loop) for (let j = 1, end = (n - 1) * sides; j < sides - 1; j++) {
    faces.push([0, j + 1, j], [end, end + j, end + j + 1]);
  }
  return { points, faces, groups: faces.map(() => group) };
}

export function animeEyewear(word, landmarks, measures) {
  const f = ANIME_FRAMES[word];
  if (!f) throw new Error('Unknown anime frame ' + word);
  const { eyeR: [x, y, z], noseTip, earR } = landmarks;
  const w = measures.face_m, gauge = w * f.gauge;
  const span = Math.max(measures.eyeWidth_m, w * 0.236);
  const rx = Math.min(x * 0.86, span * f.width / 2);
  const rz = Math.max(measures.eye_m * 0.68, span * f.height / 2);
  const front = Math.max(y + w * 0.076, noseTip[1] - w * 0.028);
  const shape = t => Math.sign(t) * Math.abs(t) ** f.power;
  const parts = {}, steps = 32;
  for (const side of [-1, 1]) {
    const id = side > 0 ? 'R' : 'L';
    const rim = Array.from({ length: steps }, (_, i) => {
      const angle = i * 2 * Math.PI / steps, u = shape(Math.cos(angle)), v = shape(Math.sin(angle));
      const wing = (f.flare ?? 0) * Math.max(0, u) ** 3;
      return [side * (x + rx * (u + wing * 0.46)), front - w * 0.052 * (u + 1) / 2,
        z + rz * (v + wing - 0.08)];
    });
    const arc = rim.slice(0, steps / 2 + 1);
    if (f.brow) {
      parts['frameLower' + id] = wire([...rim.slice(steps / 2), rim[0]], gauge * 0.76, 'EyeTrim');
      parts['frameRim' + id] = wire(arc, gauge * 2.1, 'EyeFrame');
    } else parts['frameRim' + id] = wire(f.half ? arc : rim, gauge, 'EyeFrame', !f.half);
    const hinge = rim[1], temple = earR[0] * 0.96;
    // Turn the hinge back promptly. A straight extension past the rim
    // would project as a spur on the far side in three-quarter views.
    parts['frameArm' + id] = wire([hinge,
      [hinge[0] + side * w * 0.022, hinge[1] - w * 0.015, hinge[2]],
      [side * temple, hinge[1] - w * 0.245, hinge[2]],
      [side * temple, earR[1], earR[2] + w * 0.115],
      [side * (temple - w * 0.018), earR[1] - w * 0.073, earR[2] + w * 0.048]], gauge, 'EyeFrame', false, true);
  }
  const inner = x - rx;
  parts.frameBridge = wire([-1, -0.6, 0, 0.6, 1].map(t =>
    [inner * t, front + w * 0.01 * (1 - t * t), z + rz * (0.25 - 0.33 * t * t)]), gauge, f.brow ? 'EyeTrim' : 'EyeFrame');
  return parts;
}
