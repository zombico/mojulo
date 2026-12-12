// Flat-colour previsualization. Use the wire renderer's depth test, with near
// clipping here because a world (unlike a single solid) surrounds the eye.
import { dummyFaces } from './action-pose.js';
import { rasterDepth } from '../scene/depth-raster.js';
import { worldFramingCamera } from '../scene/wire-svg.js';
import { frameOf } from './sample.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((x, i) => x - b[i]);
function clip(points, cam) {
  const out = [];
  let a = points.at(-1),
    da = dot(sub(a, cam.position), cam.R[2]) - 1e-4;
  for (const b of points) {
    const db = dot(sub(b, cam.position), cam.R[2]) - 1e-4;
    if (da > 0 !== db > 0) out.push(a.map((x, i) => x + ((b[i] - x) * da) / (da - db)));
    if (db > 0) out.push(b);
    a = b;
    da = db;
  }
  return out;
}

function colour(fill) {
  const n = /^#[0-9a-f]{6}$/i.test(fill) ? parseInt(fill.slice(1), 16) : 0x82919b;
  return [n >> 16, (n >> 8) & 255, n & 255];
}

// A faceted blocking dummy for subjects drawn only by the live channels.
function proxy(subject, t, height, fill) {
  const { pos, heading } = subject.at(t);
  const c = Math.cos(heading),
    s = Math.sin(heading),
    out = [];
  const person = ['walker', 'entity', 'figure'].includes(subject.kind);
  const rings = person
    ? [
        [0, 0.07],
        [0.48, 0.095],
        [0.78, 0.14],
        [0.82, 0.06],
        [0.86, 0.05],
        [0.89, 0.07],
        [0.97, 0.065],
        [1, 0.03],
      ]
    : [
        [0, 0.42],
        [0.12, 0.5],
        [0.6, 0.5],
        [1, 0.34],
      ];
  let prev;
  for (const [z, r] of rings) {
    const ring = Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6,
        x = r * Math.cos(a) * (person ? height * 0.72 : (subject.box?.len ?? height));
      const y = r * Math.sin(a) * (person ? height : (subject.box?.wid ?? height));
      return [pos[0] + c * x - s * y, pos[1] + s * x + c * y, pos[2] + z * height];
    });
    if (prev)
      ring.forEach((p, i) => {
        const j = (i + 1) % ring.length;
        out.push({ corners: [prev[i], prev[j], ring[j], p], fill });
      });
    prev = ring;
  }
  out.push({ corners: prev, fill });
  return out;
}

export function boardFrame(camera, t, { faces, subject, height, group, aspect, fill, points, cast }, res = 96) {
  const width = Math.max(1, Math.round(res * Math.min(1, aspect)));
  const h = Math.max(1, Math.round(res * Math.min(1, 1 / aspect)));
  const cam = worldFramingCamera({ ...frameOf(camera), viewBox: { width, height: h } });
  const vertices = [],
    polygons = [],
    colours = [],
    own = [];
  function add(f, target) {
    if (!f.corners || f.corners.length < 3) return;
    const points = clip(f.corners, cam);
    if (points.length < 3) return;
    polygons.push(points.map((p) => vertices.push(p) - 1));
    colours.push(colour(f.fill));
    own.push(target);
  }
  if (cast) {
    for (const f of cast) add(f, true);
  } else if (points) {
    for (const f of dummyFaces(points, subject.at(t), height, fill)) add(f, true);
  } else if (!group) for (const f of proxy(subject, t, height, fill || '#ff9045')) add(f, true);
  for (const f of faces) add(f, !!group && f.group === group);
  const { face, depth } = rasterDepth({ vertices, faces: polygons }, cam, res);
  const rgb = Buffer.alloc(width * h * 3),
    mask = new Uint8Array(width * h);
  const light = new Float32Array(width * h);
  const distance = Math.hypot(...sub(subject.at(t).pos, cam.position));
  let count = 0,
    foreground = 0,
    clutter = 0,
    edges = 0,
    contrast = 0,
    separated = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x,
        k = y * res + x,
        id = face[k];
      const sky = [140 + (80 * y) / h, 186 + (40 * y) / h, 208 + (22 * y) / h];
      const base = colours[id] || sky;
      const mist = Math.min(0.68, Math.max(0, (depth[k] / distance - 1) * 0.07));
      for (let j = 0; j < 3; j++) rgb[3 * i + j] = base[j] * (1 - mist) + sky[j] * mist;
      light[i] = (0.2126 * rgb[3 * i] + 0.7152 * rgb[3 * i + 1] + 0.0722 * rgb[3 * i + 2]) / 255;
      if (own[id]) {
        mask[i] = 1;
        count++;
      } else if (depth[k] < distance * 0.75 && (x < width * 0.18 || x > width * 0.82)) foreground++;
      for (const j of [x ? i - 1 : -1, y ? i - width : -1]) {
        if (j < 0) continue;
        const delta = Math.abs(light[i] - light[j]);
        if (mask[i] !== mask[j]) {
          edges++;
          contrast += delta;
          if (delta > 0.1) separated++;
        } else if (!mask[i] && delta > 0.14) clutter++;
      }
    }
  const area = width * h;
  const metrics = {
    coverage: count / area,
    separation: separated / (edges || 1),
    contrast: contrast / (edges || 1),
    clutter: clutter / (2 * area),
    foreground: foreground / area,
  };
  return { rgb, width, height: h, metrics };
}
