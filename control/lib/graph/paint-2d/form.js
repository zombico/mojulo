// A form plate: the picture before light. Every mark says what a thing is (its matter, the way it
// faces, how far it stands) and never what colour it looks. light.js answers it with one light.
// Picture space is x right, y down, in authoring units. Scene space is x right, y up, z away from
// the eye, in metres: the ground is y = 0 and the eye stands `eye` above it, looking level.
import { fillPolygon } from './raster.js';

const toLinear = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
export const matter = hex => {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) throw Error('form: a matter colour is #rrggbb');
  return [1, 3, 5].map(i => toLinear(parseInt(hex.slice(i, i + 2), 16)));
};
const FACING = { viewer: [0, 0], right: [90, 0], left: [-90, 0], away: [180, 0], up: [0, 90], down: [0, -90] };
// az turns about the vertical from the viewer (90 faces picture right); tilt lifts towards the sky.
function facingOf(facing = 'viewer') {
  const [az, tilt] = typeof facing === 'string' ? FACING[facing] ?? [] : [facing.az ?? 0, facing.tilt ?? 0];
  if (!Number.isFinite(az) || !Number.isFinite(tilt) || Math.abs(tilt) > 90) throw Error('form: facing is ' + Object.keys(FACING).join(', ') + ' or { az, tilt }');
  return [az * Math.PI / 180, tilt * Math.PI / 180];
}
const normalAt = (az, tilt) => [Math.sin(az) * Math.cos(tilt), Math.sin(tilt), -Math.cos(az) * Math.cos(tilt)];
const polygons = points => Array.isArray(points[0]?.[0]) ? points : [points];

export const SKY = 0, GROUND = 1, WATER = 2;

// Exact distance from each inside sample to the nearest outside one (Felzenszwalb and Huttenlocher).
function distanceInside(inside, w, h) {
  const FAR = 1e12, n = Math.max(w, h), f = new Float64Array(n), out = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const d = new Float64Array(w * h);
  function lower(len) {
    let k = 0;
    v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
      v[++k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) ** 2 + f[v[k]]; }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = inside[y * w + x] ? FAR : 0;
    lower(h);
    for (let y = 0; y < h; y++) d[y * w + x] = out[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = d[y * w + x];
    lower(w);
    for (let x = 0; x < w; x++) d[y * w + x] = Math.sqrt(out[x]);
  }
  return d;
}

export function newScene({ w, h, horizon, eye = 1.7, focal = w, scale = 2 }) {
  if (![w, h, scale].every(Number.isInteger) || w < 1 || h < 1 || scale < 1 || scale > 4 || w * h * scale * scale > 16777216 ||
      !(horizon > 0 && horizon < h) || !(eye > 0) || !(focal > 0)) throw Error('form: scene takes w, h, a horizon inside the picture, eye, focal and a scale of 1 to 4');
  const W = w * scale, H = h * scale, N = W * H;
  const albedo = new Float32Array(3 * N), normal = new Float32Array(3 * N), emit = new Float32Array(3 * N);
  const dist = new Float32Array(N).fill(Infinity), owner = new Uint16Array(N), thin = new Float32Array(N);
  const standers = [];
  const put = (buffer, k, v) => { buffer[3 * k] = v[0]; buffer[3 * k + 1] = v[1]; buffer[3 * k + 2] = v[2]; };
  const fill = (points, span) => fillPolygon(points.map(([x, y]) => [x * scale, y * scale]), W, H, span);
  const mine = target => {
    const ids = (Array.isArray(target) ? target : [target]).map(t => t === 'sky' ? SKY : t === 'ground' ? GROUND : t === 'water' ? WATER : t?.id);
    if (ids.some(id => !Number.isInteger(id))) throw Error('form: a mark lands on sky, ground, water or a standing thing');
    return ids.length === 1 ? k => owner[k] === ids[0] : k => ids.includes(owner[k]);
  };

  // The ground plane runs from under the eye to the horizon: distance follows from height in the picture.
  function ground({ albedo: hex }) {
    const a = matter(hex);
    for (let j = Math.ceil(horizon * scale - .5); j < H; j++) {
      const d = eye * focal / ((j + .5) / scale - horizon);
      if (!(d > 0)) continue;
      for (let i = 0; i < W; i++) {
        const k = j * W + i;
        owner[k] = GROUND; dist[k] = d; put(albedo, k, a); put(normal, k, [0, 1, 0]);
      }
    }
  }
  function water(points, { albedo: hex }) {
    const a = matter(hex);
    for (const p of polygons(points)) fill(p, (j, from, to) => {
      for (let k = j * W + from; k <= j * W + to; k++) if (owner[k] === GROUND) { owner[k] = WATER; put(albedo, k, a); }
    });
  }
  // A thing standing on the ground at one distance. Where it meets the ground gives that distance
  // unless it is said. The nearer thing covers the farther, whatever order they are drawn in.
  // `round` swells a flat shape into a form: its face turns away towards every edge, as a pillow's
  // does, over `bevel` picture units (or to its middle). A grounded shape does not turn under at its foot.
  function stand(points, { albedo: hex, distance, base, facing, round = 0, bevel, floats = false, shadow = true, translucent = 0, name = '' } = {}) {
    const a = matter(hex), [az, tilt] = facingOf(facing), parts = polygons(points);
    const foot = base ?? Math.max(...parts.flat().map(p => p[1]));
    const Z = distance ?? eye * focal / (foot - horizon);
    if (!(Z > 0) || !Number.isFinite(Z) || !(round >= 0 && round <= 1) || (bevel !== undefined && !(bevel > 0))) throw Error('form: a standing thing needs a foot below the horizon or a distance, a round of 0 to 1 and a bevel above 0');
    const id = 3 + standers.length;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (const p of parts) for (const [x, y] of p) {
      x0 = Math.min(x0, Math.floor(x * scale)); x1 = Math.max(x1, Math.ceil(x * scale));
      y0 = Math.min(y0, Math.floor(y * scale)); y1 = Math.max(y1, Math.ceil(y * scale));
    }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(H - 1, y1);
    const mw = Math.max(0, x1 - x0 + 1), mh = Math.max(0, y1 - y0 + 1), mask = new Uint8Array(mw * mh);
    const front = normalAt(az, tilt), right = [Math.cos(az), 0, Math.sin(az)], upward = [-Math.sin(az) * Math.sin(tilt), Math.cos(tilt), Math.cos(az) * Math.sin(tilt)];
    for (const p of parts) {
      const spans = [];
      let left = W, top = H, rightmost = -1, bottom = -1;
      fill(p, (j, from, to) => {
        spans.push(j, from, to);
        left = Math.min(left, from); rightmost = Math.max(rightmost, to); top = Math.min(top, j); bottom = Math.max(bottom, j);
      });
      if (!spans.length) continue;
      // Distance to the part's own edge, in a frame one sample wider than the part. Under a
      // grounded foot the shape is taken to go on into the earth.
      const pw = rightmost - left + 3, ph = bottom - top + 3, grounded = !floats && bottom >= Math.min(H - 1, foot * scale - 2);
      const inside = round ? new Uint8Array(pw * (grounded ? 2 * ph : ph)) : null;
      for (let q = 0; q < spans.length; q += 3) {
        const j = spans[q];
        for (let i = spans[q + 1]; i <= spans[q + 2]; i++) {
          mask[(j - y0) * mw + i - x0] = 1;
          if (inside) inside[(j - top + 1) * pw + i - left + 1] = 1;
        }
      }
      let depth = null, most = 1;
      if (inside) {
        const rows = inside.length / pw;
        if (grounded) for (let j = ph - 1; j < rows; j++) for (let i = 0; i < pw; i++) inside[j * pw + i] = inside[(ph - 2) * pw + i];
        depth = distanceInside(inside, pw, rows);
        for (let q = 0; q < depth.length; q++) if (depth[q] > most) most = depth[q];
        if (bevel) most = Math.min(most, bevel * scale);
      }
      for (let q = 0; q < spans.length; q += 3) {
        const j = spans[q];
        for (let i = spans[q + 1]; i <= spans[q + 2]; i++) {
          const k = j * W + i;
          if (Z >= dist[k]) continue;
          let n = front;
          if (depth) {
            const at = (j - top + 1) * pw + i - left + 1, gx = depth[at + 1] - depth[at - 1], gy = depth[at + pw] - depth[at - pw], g = Math.hypot(gx, gy);
            const lean = g ? round * (1 - Math.min(1, depth[at] / most)) : 0, ox = g ? -gx / g * lean : 0, oy = g ? gy / g * lean : 0, oz = Math.sqrt(1 - lean * lean);
            n = [0, 1, 2].map(c => right[c] * ox + upward[c] * oy + front[c] * oz);
          }
          owner[k] = id; dist[k] = Z; thin[k] = translucent; put(albedo, k, a); put(normal, k, n);
        }
      }
    }
    const thing = { id, name, Z, x0, y0, mw, mh, mask, shadow: Boolean(shadow) };
    standers.push(thing);
    return thing;
  }
  // A plane within a standing thing: the same matter turned another way.
  function face(thing, points, { facing, albedo: hex }) {
    const hit = mine(thing), n = normalAt(...facingOf(facing)), a = hex && matter(hex);
    for (const p of polygons(points)) fill(p, (j, from, to) => {
      for (let k = j * W + from; k <= j * W + to; k++) if (hit(k)) { put(normal, k, n); if (a) put(albedo, k, a); }
    });
  }
  // A change of matter only: a stratum, a stain, a darker scrub. `alpha` mixes it into what is there.
  function mark(target, points, { albedo: hex, alpha = 1 }) {
    const hit = mine(target), a = matter(hex);
    if (!(alpha >= 0 && alpha <= 1)) throw Error('form: alpha is 0 to 1');
    for (const p of polygons(points)) fill(p, (j, from, to) => {
      for (let k = j * W + from; k <= j * W + to; k++) if (hit(k)) for (let c = 0; c < 3; c++) albedo[3 * k + c] += (a[c] - albedo[3 * k + c]) * alpha;
    });
  }
  // Something that is light: a moon, a star, a window. Radiance is linear, in the sun's units.
  function glow(target, points, radiance) {
    const hit = mine(target);
    if (!Array.isArray(radiance) || radiance.length !== 3 || !radiance.every(v => v >= 0 && Number.isFinite(v))) throw Error('form: a glow takes three linear radiances');
    for (const p of polygons(points)) fill(p, (j, from, to) => {
      for (let k = j * W + from; k <= j * W + to; k++) if (hit(k)) put(emit, k, radiance);
    });
  }
  return { w, h, W, H, scale, horizon, eye, focal, albedo, normal, emit, dist, owner, thin, standers, ground, water, stand, face, mark, glow };
}
