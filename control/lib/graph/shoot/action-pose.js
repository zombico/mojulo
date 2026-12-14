// Blocking in a subject's local frame (+x forward, +y left, z up).
// Segment directions are normalized so each card uses the same bone lengths.
// Spine, shoulder yaw, hips above floor, left and right thigh/shin then upper/forearm.
// Staged paired beats share the same footprint.
const stance = [
  [
    [0.65, 0.25, -1],
    [-0.08, 0.12, -1],
  ],
  [
    [-0.16, -0.28, -1],
    [-0.56, -0.08, -1],
  ],
];
const raised = [
  [0.6, -0.4, -0.9],
  [0.35, 0.3, 1],
];
const cards = {
  ready: [
    0.16,
    -0.35,
    0.85,
    ...stance,
    [
      [0.84, 0.32, -0.65],
      [0.62, -0.24, 1],
    ],
    raised,
  ],
  reach: [
    0.34,
    -0.72,
    0.85,
    ...stance,
    [
      [1, 0.08, 0.22],
      [1, -0.12, 0.12],
    ],
    raised,
  ],
  cover: [
    -0.1,
    0.24,
    0.85,
    ...stance,
    [
      [0.65, 0.3, -0.56],
      [0.24, -0.28, 1],
    ],
    [
      [0.92, -0.22, -0.24],
      [0.18, 0.42, 1],
    ],
  ],
  recoil: [
    -0.42,
    0.58,
    0.85,
    ...stance,
    [
      [0.36, 0.6, -1],
      [0.95, 0.2, 0.4],
    ],
    [
      [0.32, -0.61, -1],
      [0.93, 0.02, 0.57],
    ],
  ],
  return: [
    0.27,
    0.6,
    0.85,
    ...stance,
    [
      [0.75, 0.46, -0.45],
      [0.32, -0.28, 1],
    ],
    [
      [1, -0.16, 0.06],
      [1, 0.22, 0.48],
    ],
  ],

  sprint: [
    0.34,
    0.36,
    0.89,
    [
      [0.88, 0, -0.66],
      [0.42, 0, -1],
    ],
    [
      [-0.8, 0, -1],
      [-1, 0, 0.23],
    ],
    [
      [-1, 0.28, -0.24],
      [0.04, 0.18, -1],
    ],
    [
      [0.75, -0.15, -0.68],
      [0.65, 0, 1],
    ],
  ],
  anticipation: [
    0.88,
    -0.18,
    0.55,
    [
      [1, 0.3, -0.34],
      [-0.54, 0, -1],
    ],
    [
      [0.23, -0.31, -1],
      [-1, 0, -0.35],
    ],
    [
      [-1, 0.2, -0.32],
      [-1, 0.15, -0.68],
    ],
    [
      [-0.9, -0.44, -0.32],
      [-1, -0.1, -0.28],
    ],
  ],
  leap: [
    0.23,
    0.3,
    1.18,
    [
      [1, 0, 0.28],
      [0.86, 0, -0.52],
    ],
    [
      [-1, 0, -0.24],
      [-1, 0, -0.15],
    ],
    [
      [-1, 0.38, -0.35],
      [-0.92, 0.2, -0.5],
    ],
    [
      [0.86, -0.16, 0.62],
      [0.6, -0.12, 0.85],
    ],
  ],
  twist: [
    0.53,
    1.13,
    1.15,
    [
      [0.7, 0.75, 0.3],
      [-0.45, 0.12, -1],
    ],
    [
      [-0.45, -0.62, -1],
      [-1, 0, 0.25],
    ],
    [
      [-1, 0.55, 0.16],
      [-0.9, 0.6, 0.5],
    ],
    [
      [1, -0.28, -0.42],
      [0.55, 0.76, -0.45],
    ],
  ],
  landing: [
    1.19,
    -0.26,
    0.49,
    [
      [0.92, 0.42, 0.04],
      [-0.28, 0.05, -1],
    ],
    [
      [-0.65, -0.44, -0.86],
      [-1, -0.08, -0.1],
    ],
    [
      [-0.9, 0.55, 0.12],
      [-1, 0.34, 0.6],
    ],
    [
      [0.06, -0.12, -1],
      [0.01, -0.08, -1],
    ],
  ],
  recovery: [
    1.02,
    0,
    0.84,
    [
      [0.42, 0.11, -1],
      [-0.38, 0.02, -1],
    ],
    [
      [0.28, -0.14, -1],
      [-0.52, -0.03, -1],
    ],
    [
      [0.05, 0.04, -1],
      [-0.8, 0, -1],
    ],
    [
      [0.05, -0.06, -1],
      [-0.7, 0, -1],
    ],
  ],
};
export const poses = Object.keys(cards);
const add = (p, d, k = 1) => p.map((x, i) => x + k * d[i]);
const unit = (d) => d.map((x) => x / (Math.hypot(...d) || 1));
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
export const chains = [
  ['hips', 'chest', 'head'],
  ...['left', 'right'].flatMap((s) => [
    [s + 'UpperLeg', s + 'LowerLeg', s + 'Foot', s + 'Toes'],
    [s + 'UpperArm', s + 'LowerArm', s + 'Hand'],
  ]),
];
export function joints(pose, height = 1.75) {
  if (typeof pose === 'object' && pose) {
    const points = {};
    for (const name of chains.flat()) {
      const p = pose[name];
      if (!Array.isArray(p) || p.length !== 3 || !p.every((x) => Number.isFinite(x) && Math.abs(x) <= 4))
        throw new Error('pose needs ' + name + ' in standing-height units');
      points[name] = p.map((x) => x * height);
    }
    return points;
  }
  if (!poses.includes(pose)) throw new Error('unknown action pose: ' + pose);
  const [lean, yaw, z, ...limbs] = cards[pose];
  const spine = [Math.sin(lean), 0, Math.cos(lean)],
    lateral = [-Math.sin(yaw), Math.cos(yaw), 0];
  const hips = [0, 0, z],
    chest = add(hips, spine, 0.51),
    head = add(chest, [Math.sin(0.58 * lean), 0, Math.cos(0.58 * lean)], 0.245);
  const out = { hips, chest, head };
  for (const [i, s] of ['left', 'right'].entries()) {
    const sign = i ? -1 : 1;
    const hip = add(hips, [0, 0.102 * sign, 0]),
      shoulder = add(chest, lateral, 0.196 * sign);
    const knee = add(hip, unit(limbs[i][0]), 0.43),
      foot = add(knee, unit(limbs[i][1]), 0.43);
    const elbow = add(shoulder, unit(limbs[i + 2][0]), 0.312),
      hand = add(elbow, unit(limbs[i + 2][1]), 0.296);
    Object.assign(out, {
      [s + 'UpperLeg']: hip,
      [s + 'LowerLeg']: knee,
      [s + 'Foot']: foot,
      [s + 'Toes']: add(foot, [0.168, 0, -0.035]),
      [s + 'UpperArm']: shoulder,
      [s + 'LowerArm']: elbow,
      [s + 'Hand']: hand,
    });
  }
  const lift = ['leap', 'twist'].includes(pose) ? 0 : 0.08 - Math.min(out.leftFoot[2], out.rightFoot[2]);
  return Object.fromEntries(
    Object.entries(out).map(([name, p]) => [name, add(p, [0, 0, lift]).map((x) => (x * height) / 1.75)]),
  );
}

export function placed(p, { pos, heading }) {
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return add(pos, [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]);
}

// Tapered sleeves, joint bearings and head. Geometry is independent of camera.
export function dummyFaces(points, state, height, fill = '#ff9741') {
  const faces = [],
    scale = height / 1.75;
  function tube(a, b, radii, colour) {
    const axis = unit(b.map((x, i) => x - a[i]));
    const u = unit(cross(axis, Math.abs(axis[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])),
      v = cross(axis, u);
    let last;
    for (const [f, r] of radii) {
      const ring = Array.from({ length: 12 }, (_, i) => {
        const theta = (i * Math.PI) / 6,
          dir = add(
            u.map((x) => x * Math.cos(theta)),
            v,
            Math.sin(theta),
          );
        return placed(
          add(
            a.map((x, k) => x * (1 - f) + b[k] * f),
            dir,
            r * scale,
          ),
          state,
        );
      });
      if (last)
        ring.forEach((p, i) => {
          const j = (i + 1) % 12;
          const light = 0.76 + 0.24 * Math.cos(((i + 0.5) * Math.PI) / 6);
          const tint =
            '#' +
            colour
              .slice(1)
              .match(/../g)
              .map((x) =>
                Math.round(parseInt(x, 16) * light)
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join('');
          faces.push({ corners: [last[i], last[j], ring[j], p], fill: tint });
        });
      last = ring;
    }
  }
  const dark = '#243448',
    white = '#ffedc9';
  function ball(p, r, col) {
    tube(
      add(p, [0, 0, -r * scale]),
      add(p, [0, 0, r * scale]),
      [
        [0, 0],
        [0.12, 0.66 * r],
        [0.5, r],
        [0.88, 0.66 * r],
        [1, 0],
      ],
      col,
    );
  }
  const { hips, chest, head } = points;
  tube(
    hips,
    chest,
    [
      [-0.16, 0],
      [0, 0.145],
      [0.34, 0.112],
      [0.78, 0.185],
      [1, 0.154],
      [1.1, 0],
    ],
    fill,
  );
  tube(
    chest,
    head,
    [
      [0, 0.073],
      [1, 0.063],
    ],
    dark,
  );
  ball(head, 0.124, white);
  ball(add(head, [0.067 * scale, 0, 0]), 0.083, dark);
  for (const [i, chain] of chains.slice(1).entries()) {
    const [a, b, c, d] = chain.map((n) => points[n]),
      r = i % 2 ? 0.061 : 0.083;
    const col = i < 2 ? fill : white;
    for (const [p, q, k] of [
      [a, b, 1],
      [b, c, 0.81],
    ]) {
      tube(
        p,
        q,
        [
          [0, 0],
          [0.09, r * k],
          [0.32, r * k * 1.1],
          [0.89, r * k * 0.7],
          [1, 0],
        ],
        col,
      );
    }
    ball(a, r, dark);
    ball(b, r * 0.78, dark);
    ball(c, 0.055, dark);
    if (d)
      tube(
        c,
        d,
        [
          [-0.29, 0],
          [0, 0.071],
          [0.84, 0.052],
          [1.25, 0],
        ],
        dark,
      );
  }
  return faces;
}

// Interpolate torso and arms with planted feet, retaining the source bone lengths.
export function tweenUpperBody(a, b, u) {
  const mix = (p, q) => p.map((x, i) => x * (1 - u) + q[i] * u);
  const out = { ...a };
  const sub = (p, q) => p.map((x, i) => x - q[i]);
  for (const chain of [chains[0], ...chains.filter((c) => c[0].endsWith('Arm')).map((c) => ['chest', ...c])]) {
    for (let i = 1; i < chain.length; i++) {
      const p = chain[i - 1],
        q = chain[i],
        v = sub(a[q], a[p]),
        w = sub(b[q], b[p]);
      const d = mix(v, w),
        length = Math.hypot(...d),
        scale = length > 1e-8 ? Math.hypot(...v) / length : 0;
      out[q] = out[p].map((x, i) => x + (scale ? d[i] * scale : v[i]));
    }
  }
  return out;
}
