// Distances on the trunk are fractions of the half shoulder span.
// Keep the back, arm sockets and the neck's attachment row in place.
import { r6, unit, sub, cross, add, scl } from './body-relational-vec.js';

const bell = t => Math.max(0, 1 - t * t) ** 3;
const ease = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

export function shapeChest(recipe, female, definition, mass = 0) {
  const { torso } = recipe.parts, J = recipe.rig.joints;
  const span = Math.abs(J.shoulderR.at[0]), hub = J.neckHub.at[2];
  const slots = torso.slots, n = slots.length;
  let rows = torso.stations.map(row => slots.map(s => row.points[s]));
  // Ease the abrupt steps left by the field's sampling rays. Work on
  // a snapshot of each pass so both sides get the same neighbourhood.
  for (let pass = 0; pass < 4; pass++) {
    rows = rows.map((row, i) => !i || i === rows.length - 1 ? row : row.map((p, j) => {
      const x = Math.abs(p[0]) / span, z = (p[2] - hub) / span;
      const front = ease(p[1] / span / 0.34) * ease((1.01 - x) / 0.32);
      const upper = ease((z + (female ? 0.62 : 1.24)) / 0.32) * ease((0.16 - z) / 0.15);
      const bust = female ? mass * ease((z + 1.53) / 0.3) * ease((-z - 0.23) / 0.24) : 0;
      const w = front * Math.max(0.57 * upper, 0.48 * bust);
      if (!w) return p;
      const a = row[(j + n - 1) % n], b = row[(j + 1) % n], c = rows[i - 1][j], d = rows[i + 1][j];
      return p.map((v, k) => v + w * (k === 1 ? 1 : 0.7) * ((a[k] + b[k] + c[k] + d[k]) / 4 - v));
    }));
  }
  const stations = torso.stations.map((row, i) => {
    const points = {};
    slots.forEach((slot, j) => {
      const p = rows[i][j], x = Math.abs(p[0]) / span, z = (p[2] - hub) / span;
      const front = ease(p[1] / span / 0.33) * ease((1.01 - x) / 0.31);
      if (!front || z < -1.55 || z > 0.16) { points[slot] = p; return; }
      // The clavicle rises laterally. Round the clavicular head below
      // it, keeping the small hollow above and the notch at the midline.
      const arch = -0.113 + 0.17 * x - 0.043 * bell((x - 0.39) / 0.34);
      const collar = ease(x / 0.16) * (0.046 * bell((z - arch) / 0.155)
        - 0.017 * bell((z - arch - 0.14) / 0.18)) - 0.021 * bell(x / 0.16) * bell((z + 0.06) / 0.18);
      const pec = bell((x - 0.41) / 0.59) * bell((z + 0.64 - 0.29 * x) / 0.76);
      const groove = bell(x / 0.21) * bell((z + 0.57) / 0.55);
      const relief = collar * Math.min(1.15, definition) + (female ? 0.02 : 0.066) * pec
        - (female ? 0.013 : 0.021) * groove * Math.min(1.15, definition);
      const gain = span * front * ease((0.16 - z) / 0.16);
      // Distribute additional soft tissue along the lower pole and
      // outer chest. Keep the midline and existing bust controls independent.
      const envelope = mass * gain * bell((x - 0.43) / 0.61)
        * bell((z + (female ? 0.88 : 0.72)) / (female ? 0.84 : 0.72));
      const spread = Math.sign(p[0]) * ease(x / 0.35) * envelope;
      points[slot] = [
        r6(p[0] + spread * (female ? 0.047 : 0.02)),
        r6(p[1] + gain * relief + envelope * (female ? 0.119 : 0.038)),
        r6(p[2] - envelope * (female ? 0.071 : 0.035)),
      ];
    });
    return { ...row, points };
  });
  return { ...recipe, parts: { ...recipe.parts, torso: { ...torso, stations } } };
}

// Apply the same displacement to both sides of the throat seam.
// Scale distances against the jaw so the face keeps its own proportions.
export function carryWeight(recipe, mass) {
  if (!mass || !recipe.parts.neck?.sharedRim) return recipe;
  const { neck, headSkin } = recipe.parts, J = recipe.rig.joints;
  const chin = J.jawTip.at, hinge = J.jawHinge.at, h = hinge[2] - chin[2];
  const root = Math.max(...Object.values(neck.stations[0].points).map(p => p[2]));
  const shape = (p, round = r6) => {
    const x = Math.abs(p[0]) / h, y = (p[1] - hinge[1]) / h, z = (p[2] - chin[2]) / h;
    if (z >= 0.86 || p[2] <= root) return p;
    const side = ease((x - 0.2) / 0.33);
    const cheek = side * bell((z - 0.40) / 0.46) * bell((y - 0.40) / 0.93);
    const jaw = side * bell((z - 0.16) / 0.58) * bell((y - 0.29) / 0.94);
    const column = ease((p[2] - root) / (0.56 * h)) * ease((0.44 - z) / 0.66);
    const throat = column * ease((0.92 - y) / 0.4);
    const pad = bell((z + 0.095) / 0.26) * bell((y - 0.62) / 0.44) * bell(x / 0.58);
    const scale = mass * h * ease((p[2] - root) / (0.37 * h));
    const dx = 0.064 * cheek + 0.052 * jaw + 0.038 * throat * ease(x / 0.52);
    const dy = 0.030 * cheek + 0.045 * throat * Math.max(-1, Math.min(1, y * 2)) + 0.034 * pad;
    const drop = 0.014 * jaw + 0.05 * pad;
    if (!dx && !dy && !drop) return p;
    return [round(p[0] + Math.sign(p[0]) * dx * scale), round(p[1] + dy * scale), round(p[2] - drop * scale)];
  };
  const map = points => Object.fromEntries(Object.entries(points).map(([id, p]) => [id, shape(p)]));
  const stations = neck.stations.map(row => ({ ...row, points: map(row.points) }));
  const mesh = { ...headSkin.mesh, points: map(headSkin.mesh.points) };
  // Carry the authored normals through the deformation too. A cofactor
  // transform keeps the field shading on the fine facial detail.
  if (mesh.normals) {
    mesh.normals = { ...mesh.normals };
    const step = h * 0.001, exact = x => x;
    for (const [id, p] of Object.entries(headSkin.mesh.points)) {
      const normal = mesh.normals[id];
      if (!normal || mesh.points[id] === p) continue;
      const [a, b, c] = p.map((_, i) => {
        const sample = d => shape(p.map((v, k) => k === i ? v + d : v), exact);
        return sub(sample(step), sample(-step));
      });
      const n = add(add(scl(cross(b, c), normal[0]), scl(cross(c, a), normal[1])), scl(cross(a, b), normal[2]));
      mesh.normals[id] = unit(n).map(r6);
    }
  }
  return { ...recipe, parts: { ...recipe.parts, neck: { ...neck, stations }, headSkin: { ...headSkin, mesh } } };
}

// Broad paired planes across the rear rib cage. The blade rises towards
// the back of the arm, with a shallow channel between the lower traps.
export function shapeUpperBack(recipe, definition) {
  const { torso } = recipe.parts, J = recipe.rig.joints;
  const span = Math.abs(J.shoulderR.at[0]), hub = J.neckHub.at[2];
  const height = hub - J.navel.at[2];
  const gain = Math.min(1.2, definition);
  const stations = torso.stations.map(row => {
    const points = {};
    for (const slot of torso.slots) {
      const p = row.points[slot];
      const x = Math.abs(p[0]) / span, y = -p[1] / span, t = (hub - p[2]) / height;
      const mask = ease(y / 0.28) * ease((0.99 - x) / 0.24) * ease((t + 0.09) / 0.20);
      if (!mask) { points[slot] = p; continue; }
      const groove = bell(x / 0.25) * bell((t - 0.36) / 0.61);
      const blade = bell((x - 0.49) / 0.40) * bell((t - 0.36 + 0.31*(x - 0.49)) / 0.52);
      const ridge = bell((x - 0.28) / 0.22) * bell((t - 0.39 - 0.70*(x - 0.28)) / 0.45);
      const rear = bell((x - 0.75) / 0.30) * bell((t - 0.20) / 0.31);
      const relief = 0.041*blade + 0.012*ridge + 0.032*rear - 0.039*groove;
      points[slot] = [p[0], r6(p[1] - span * gain * mask * relief), p[2]];
    }
    return { ...row, points };
  });
  return { ...recipe, parts: { ...recipe.parts, torso: { ...torso, stations } } };
}

// Contract the lateral chest overlap into the socket. Move the dome to the
// humerus so it follows a reach. All distances are relative to the half span.
export function shapeShoulders(recipe, definition) {
  const parts = { ...recipe.parts }, J = recipe.rig.joints;
  const [span,,level] = J.shoulderR.at;
  const height = J.neckHub.at[2] - J.navel.at[2];
  const gain = Math.min(1.25, definition);
  for (const name of ['torso','neck','upperArmL','upperArmR']) {
    const part = parts[name];
    if (!part?.stations) continue;
    function fit(p, row) {
      const x = Math.abs(p[0])/span, y = p[1]/span, z = (p[2]-level)/span;
      if (name.startsWith('upperArm')) {
        if (row < 0) return z > -.15 ? [r6(p[0]-Math.sign(p[0])*.03*span),p[1],r6(level+.205*span)] : p;
        if (row >= 9) return p;
        // The closing fan needs a small first ring. The next rings describe
        // the round cap and fade into the existing biceps before the elbow.
        const width = [.35,.65,.84,.97,1.05,1.08,1.07,1.04,1.01][row];
        const lift = [.25,.245,.22,.18,.135,.09,.05,.023,.006][row];
        return [Math.sign(p[0])*r6(span*(1+(x-1)*width-.13*lift)),r6(p[1]*width),r6(p[2]+span*lift)];
      }
      if (name === 'neck' && (row !== 0 || part.stations.length < 2)) return p;
      const t = (J.neckHub.at[2]-p[2])/height;
      const back = ease(-y/.35);
      // Follow a continuous profile from the neck root into the rib cage.
      const profile = .396 + .30*(.42-z) - .075*x*x;
      const crown = ease((z+.63)/.52)*ease((.87-x)/.50)*Math.max(0,-y-profile);
      const column = bell((x-.15)/.17)*bell((t-.57)/.55);
      const lat = bell((x-.75+.78*(t-.32))/.35)*bell((t-.53)/.45);
      const blade = bell((x-.50)/.43)*bell((z-.21)/.52);
      const depth = back*(.87*crown-.078*blade-gain*(.026*column+.042*lat));
      const slope = .51-.345*x;
      const excess = Math.max(0,z-slope);
      const drop = .88*excess*ease((x-.28)/.36)*ease((1.22-x)/.28);
      const socket = ease((z+.76)/.52)*ease((x-.71)/.39);
      return [r6(p[0]-Math.sign(p[0])*span*.72*Math.max(0,x-.91)*socket),
        r6(p[1]*(1-.31*socket)+span*depth),r6(p[2]-span*drop)];
    }
    const mapPoints = (points,row) => Object.fromEntries(Object.entries(points).map(([id,p])=>[id,fit(p,row)]));
    parts[name] = { ...part, stations:part.stations.map((row,i)=>({ ...row, points:mapPoints(row.points,i) })),
      ...(part.caps ? {caps:mapPoints(part.caps,-1)} : {}) };
  }
  return { ...recipe, parts };
}
