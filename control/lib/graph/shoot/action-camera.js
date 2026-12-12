import { chains, joints, placed } from './action-pose.js';
import { basisOf, projectPoint } from './frame.js';

// Focal length, preferred elevation, preferred bearing, fractional margin, face priority.
export const actionStyles = {
  athletic: [48, 3, 79, 0.09, 0.08],
  kinetic: [26, -9, 58, 0.08, 0.11],
  heroic: [32, -17, 39, 0.105, 0.21],
  acrobatic: [42, 12, 74, 0.085, 0.04],
  impact: [28, -6, 54, 0.075, 0.13],
  spectacle: [24, 19, 74, 0.21, 0.04],
  intimate: [70, 6, 29, 0.07, 0.36],
  handheld: [35, 1, 51, 0.12, 0.16],
};
const rad = Math.PI / 180;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const length = (v) => Math.hypot(...v);
const add = (a, b, k) => a.map((x, i) => x + k * b[i]);

// Fit all joints and a padded outline in the perspective frustum, allowing
// extra room in the travel direction. Work in subject space until ray tests.
export function fit(points, height, aspect, az, el, mm, margin, leadRoom = 0.09) {
  const axis = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
  const { r, u } = basisOf({ pos: axis, look: [0, 0, 0] });
  const span = (v) => {
    const range = Object.values(points).map((p) => dot(p, v));
    return (Math.min(...range) + Math.max(...range)) / 2;
  };
  let look = add(
    add(
      axis.map((x) => x * span(axis)),
      r,
      span(r),
    ),
    u,
    span(u),
  );
  const tan = 18 / mm,
    safe = 1 - 2 * margin;
  const lead = Math.sign(r[0]) * leadRoom;
  let distance = 0;
  for (const [name, p] of Object.entries(points)) {
    const d = sub(p, look),
      pad = height * (name.endsWith('head') ? 0.084 : 0.057);
    const x = dot(d, r),
      y = dot(d, u);
    distance = Math.max(
      distance,
      dot(d, axis) +
        pad +
        Math.max((Math.abs(x) + pad) / (tan * (safe - Math.abs(lead))), ((Math.abs(y) + pad) * aspect) / (tan * safe)),
    );
  }
  look = add(look, r, lead * distance * tan);
  return { pos: add(look, axis, distance), look, hfov: (2 * Math.atan(tan)) / rad, roll: 0 };
}

function readPose(cam, points, aspect) {
  const basis = basisOf(cam);
  const screen = (p) => {
    const { u, v } = projectPoint(cam, p, { aspect, basis });
    return [u * aspect, v];
  };
  const uv = Object.fromEntries(Object.entries(points).map(([key, p]) => [key, screen(p)]));
  let extension = 0,
    n = 0;
  for (const chain of chains)
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1],
        b = chain[i],
        d = sub(points[a], points[b]);
      extension += Math.sqrt(Math.max(0, 1 - (dot(d, basis.f) / (length(d) || 1)) ** 2));
      n++;
    }
  const ends = [
    'leftHand',
    'rightHand',
    'leftFoot',
    'rightFoot',
    'leftLowerArm',
    'rightLowerArm',
    'leftLowerLeg',
    'rightLowerLeg',
    'head',
  ];
  const gaps = ends.map((a) => Math.min(1, ...ends.filter((b) => a !== b).map((b) => length(sub(uv[a], uv[b])) / 0.145)));
  const separation = gaps.reduce((a, b) => a + b) / gaps.length;
  // Gap from the chest centreline and the head to limbs, including
  // their midpoints. A free wrist alone can hide a whole upper arm.
  function gap(p, a, b) {
    const v = sub(b, a);
    const t = Math.min(1, Math.max(0, dot(sub(p, a), v) / (dot(v, v) || 1)));
    return length(sub(p, add(a, v, t)));
  }
  const torso = length(sub(uv.chest, uv.hips));
  const clearance = [],
    wrists = [];
  for (const chain of chains.slice(1)) {
    const [a, b, c] = chain.map((k) => uv[k]);
    wrists.push(Math.min(1, gap(c, uv.hips, uv.chest) / (torso * 0.57 + 0.001)));
    for (const p of [b, c, add(b, sub(c, b), 0.5)])
      clearance.push(Math.min(1, gap(p, uv.hips, uv.chest) / (torso * 0.48 + 0.001)));
    clearance.push(Math.min(1, gap(uv.head, a, b) / (torso * 0.42 + 0.001), gap(uv.head, b, c) / (torso * 0.42 + 0.001)));
  }
  const free = clearance.reduce((a, b) => a + b) / clearance.length;
  const line = length(sub(uv.head, uv.hips));
  return {
    free,
    extremities: Math.min(...wrists),
    extension: extension / n,
    separation,
    line,
    face: Math.max(0, -basis.f[0]),
  };
}

export function actionCamera({ pose, style = 'athletic', height, aspect, sign, subject, t, sight, preferred, previous }) {
  if (!Object.hasOwn(actionStyles, style)) throw new Error('unknown action style');
  const [mm, elevation, bearing, margin, faceWeight] = actionStyles[style];
  const points = joints(pose, height),
    state = subject.at(t);
  let best;
  for (const az of [20, 32, 44, 56, 68, 80, 92, 104, 116, 128, 140, 152])
    for (const delta of [0, -8, 8, -elevation]) {
      const el = elevation + delta,
        cam = fit(points, height, aspect, sign * az * rad, el * rad, mm, margin);
      if (cam.pos[2] < 0.045 * height) continue;
      const metrics = readPose(cam, points, aspect);
      const eye = placed(cam.pos, state);
      const blocked = [points.head, points.chest, points.hips].filter((p) => {
        const hit = sight(eye, placed(p, state));
        return hit >= 0 && hit < 0.94;
      }).length;
      const score =
        metrics.extremities * 0.28 +
        metrics.free * 0.95 +
        metrics.separation * 0.52 +
        metrics.extension * 0.39 +
        metrics.line * 0.18 +
        metrics.face * faceWeight -
        Math.abs(az - bearing) * 0.0032 -
        Math.abs(az - preferred) * 0.0016 -
        Math.abs(delta) * 0.002 -
        blocked -
        (previous != null && Math.abs(previous - az) < 30 ? 0.19 : 0);
      if (!best || score > best.score) best = { cam, score, metrics, az, el, blocked };
    }
  if (!best) throw new Error('no action view above ground');
  const { cam, ...read } = best;
  const ride = (offset) => ({ follow: subject.id, frame: 'subject', offset });
  return { read, key: { pos: ride(cam.pos), poi: ride(cam.look), focal_mm: mm, about: subject.id } };
}
