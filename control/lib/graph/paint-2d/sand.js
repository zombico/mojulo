// Digital sand on a form plate. The rule is the sand page's (scripts/webgpu-geocube/sand.html),
// brought to a picture: a pool of grains is a budget that never grows; a grain has a seat, and
// its place, size, facing and matter all follow from the seat; the pool goes where the picture
// can use it. A polygon states a shape somebody drew. A grain states nothing but that matter
// lies here, turned this way, so many of them carry what a drawn shape cannot: the grit of near
// ground thinning to tone with distance, rubble lying at the foot of what shed it, a cliff face
// broken into blocks. Grains are form, not colour: the light decides what each one looks like.
import { mulberry32 } from '../city/plan/dice.js';
import { GROUND } from './form.js';

const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// Sizes follow a power law, as broken matter does: many small, few large.
const sized = (u, [least, most], slope = 1.7) => least * (1 - u * (1 - (least / most) ** slope)) ** (-1 / slope);

// The grain itself: a low dome, so it has a side towards the light and a side away from it.
function dome(scene, id, x, cy, r, ry, matter, lean) {
  const { W, H, albedo, normal, owner } = scene;
  for (let j = Math.max(0, Math.floor(cy - ry)); j <= Math.min(H - 1, Math.ceil(cy + ry)); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(W - 1, Math.ceil(x + r)); i++) {
    const u = (i + .5 - x) / r, v = (j + .5 - cy) / ry, q = u * u + v * v, k = j * W + i;
    if (q > 1 || owner[k] !== id) continue;
    const face = unit([u * .85 + .12 * Math.cos(lean), -v * .7 + .5, -Math.sqrt(1 - q) + .12 * Math.sin(lean)]);
    for (let c = 0; c < 3; c++) { albedo[3 * k + c] = matter[c]; normal[3 * k + c] = face[c]; }
  }
}

// Loose matter on the ground. `size` is a grain's width in metres, least and most; `finest` is
// the smallest a grain may be on the plate, in plate samples, before it is only tone and is not
// seated. `sheds` are standing things whose rubble lies at their feet, `heap` the share of the
// pool that is theirs.
export function seatSand(scene, { n = 40000, seed = 1, size = [.012, .3], finest = .6, sheds = [], heap = .25, vary = .22 } = {}) {
  const { W, H, scale, horizon, eye, focal, albedo, normal, owner } = scene;
  if (!Number.isInteger(n) || n < 0 || !(size[0] > 0 && size[1] >= size[0]) || !(finest > 0) || !(heap >= 0 && heap <= 1)) throw Error('sand: a pool takes a count, a size of least and most in metres, a finest above 0 and a heap of 0 to 1');
  const rnd = mulberry32(seed), F = focal * scale, cx = W / 2, near = eye * F / (H - horizon * scale);
  const feet = sheds.map(thing => {
    // Where the thing meets the ground, and how big it is in the world.
    const columns = [];
    for (let i = 0; i < thing.mw; i++) if (thing.mask[(thing.mh - 1) * thing.mw + i] || thing.mask[Math.max(0, thing.mh - 3) * thing.mw + i]) columns.push(thing.x0 + i);
    return { thing, columns, tall: thing.mh * thing.Z / F, wide: thing.mw * thing.Z / F };
  }).filter(f => f.columns.length);
  const grains = [];
  for (let g = 0; g < n; g++) {
    let s, X, Z, from = null;
    if (feet.length && rnd() < heap) {
      // Rubble: shed by a standing thing, lying within a reach of its foot, coarser the taller it is.
      const f = feet[Math.floor(rnd() * feet.length)], reach = .35 * Math.min(f.tall, f.wide);
      s = sized(rnd(), [Math.max(size[0], .01 * f.tall), Math.max(size[1], .12 * f.tall)]);
      X = (f.columns[Math.floor(rnd() * f.columns.length)] + .5 - cx) * f.thing.Z / F + (rnd() - .5) * reach;
      Z = f.thing.Z - (.04 * f.tall - Math.log(1 - rnd()) * reach * .5);
      from = f.thing;
    } else {
      // Loose grains lie evenly on the world's ground, out to where the eye can still tell one.
      s = sized(rnd(), size);
      const most = s * F / (2 * finest);
      if (most <= near) continue;
      Z = Math.sqrt(near * near + rnd() * (most * most - near * near));
      X = (rnd() * 2 - 1) * cx * Z / F * 1.05;
    }
    if (!(Z > near * .98)) continue;
    const x = cx + X * F / Z, y = horizon * scale + eye * F / Z, r = s * F / Z / 2;
    if (r < finest || x < -r || x > W + r || y > H + r) continue;
    grains.push({ x, y, r, squat: .45 + .5 * rnd(), turn: rnd() * 6.2832, tone: 1 + (rnd() * 2 - 1) * vary, warm: (rnd() * 2 - 1) * vary * .35, from });
  }
  // Far grains first, so a nearer one lies over a farther.
  grains.sort((a, b) => a.y - b.y || a.x - b.x);
  let seated = 0;
  for (const grain of grains) {
    const { x, y, r, squat, tone, warm, from } = grain, sx = Math.round(x), sy = Math.min(H - 1, Math.round(y));
    if (sx < 0 || sx >= W || sy < 0 || owner[sy * W + sx] !== GROUND) continue;
    // Its matter is its seat's, or that of the thing that shed it.
    const seat = 3 * (sy * W + sx), base = [0, 1, 2].map(c => albedo[seat + c]);
    if (from) {
      const mx = Math.min(from.mw - 1, Math.max(0, sx - from.x0));
      for (let j = from.mh - 1; j >= 0; j--) if (from.mask[j * from.mw + mx] && owner[(from.y0 + j) * W + from.x0 + mx] === from.id) { const k = 3 * ((from.y0 + j) * W + from.x0 + mx); for (let c = 0; c < 3; c++) base[c] = albedo[k + c]; break; }
    }
    const matter = [base[0] * tone * (1 + warm), base[1] * tone, base[2] * tone * (1 - warm)].map(v => Math.min(1, Math.max(0, v)));
    const ry = Math.max(.5, r * squat), cy = y - ry * .75;
    // Under it the ground is closed to the sky: the crevice a stone sits in.
    if (r > 1.5) for (let j = Math.max(0, Math.floor(y - ry * .2)); j <= Math.min(H - 1, Math.ceil(y + ry * .45)); j++) for (let i = Math.max(0, Math.floor(x - r * 1.1)); i <= Math.min(W - 1, Math.ceil(x + r * 1.1)); i++) {
      const u = (i + .5 - x) / (r * 1.1), v = (j + .5 - y - ry * .1) / (ry * .4), k = j * W + i;
      if (u * u + v * v > 1 || owner[k] !== GROUND) continue;
      for (let c = 0; c < 3; c++) albedo[3 * k + c] *= .55 + .45 * (u * u + v * v);
    }
    dome(scene, GROUND, x, cy, r, ry, matter, grain.turn);
    seated++;
  }
  return { pool: n, seated };
}

// A standing thing's face, worn. Grains are let go on the rock and run down it. Each one keeps
// to the deepest way below it and cuts a little as it passes, more through a soft bed than a hard
// one, so the ways join into gullies, the hard beds are left standing proud as ledges, and what
// was cut comes to rest at the foot as a heap no steeper than sand can lie. Nothing here is
// placed: the gullies are where the grains went.
// `beds` is about how many layers the rock was laid down in, `depth` how far the deepest cut goes
// back (in parts of the thing's height), `apron` how high the heap at its foot may stand.
export function wearFace(scene, thing, { n = 20000, seed = 1, beds = 12, depth = .05, apron = .16, pull = 9, repose = .7 } = {}) {
  const { W, albedo, normal, owner } = scene, { x0, y0, mw, mh, mask, id } = thing;
  if (!Number.isInteger(n) || n < 0 || !(beds >= 1) || !(depth >= 0) || !(apron >= 0 && apron < 1) || !(repose > 0)) throw Error('sand: a worn face takes a count, beds of 1 or more, a depth, an apron under 1 and a repose above 0');
  const rnd = mulberry32(seed), cut = new Float32Array(mw * mh), soft = new Float32Array(mh), weak = new Float32Array(mw).fill(1);
  // The rock was laid down in beds, some hard and some soft, and cracked from top to bottom.
  for (let j = 0; j < mh;) { const thick = Math.max(2, Math.round(mh / beds * (.3 + 1.5 * rnd()))), s = rnd() < .4 ? .08 + .15 * rnd() : .55 + .45 * rnd(); for (let t = 0; t < thick && j < mh; t++) soft[j++] = s; }
  for (let i = Math.floor(rnd() * mw / beds); i < mw; i += Math.max(3, Math.round(mw / beds * (.4 + 1.4 * rnd())))) weak[i] = 2 + 2 * rnd();
  const top = new Int32Array(mw).fill(-1), foot = new Int32Array(mw).fill(-1), pile = new Float32Array(mw);
  for (let i = 0; i < mw; i++) for (let j = 0; j < mh; j++) if (mask[j * mw + i]) { if (top[i] < 0) top[i] = j; foot[i] = j; }
  const columns = [];
  for (let i = 0; i < mw; i++) if (top[i] >= 0) columns.push(i);
  if (!columns.length) return { pool: n, rested: 0 };
  for (let g = 0; g < n; g++) {
    // Rain lands on the top; seepage comes out of the face lower down.
    let i = columns[Math.floor(rnd() * columns.length)], j = top[i] + (rnd() < .35 ? Math.floor(rnd() * (foot[i] - top[i])) : 0);
    let way = rnd() < .5 ? -1 : 1;
    for (; j < mh - 1; j++) {
      if (!mask[j * mw + i]) continue;
      // A hard bed turns a grain aside: it runs along the ledge until a crack lets it down.
      if (soft[j + 1] < .25 && soft[j] >= .25) for (let run = Math.floor(-Math.log(1 - rnd()) * mw / 24); run > 0 && weak[i] < 1.5; run--) {
        const c = i + way;
        if (c < 0 || c >= mw || !mask[j * mw + c]) { way = -way; break; }
        i = c; cut[j * mw + i] += .5 * soft[j];
      }
      const wear = soft[j] * weak[i];
      cut[j * mw + i] += wear;
      // A gully widens as it deepens.
      if (cut[j * mw + i] > 6) { if (i > 0) cut[j * mw + i - 1] += .4 * wear; if (i < mw - 1) cut[j * mw + i + 1] += .4 * wear; }
      let best = -1, at = i;
      for (const di of [0, -1, 1]) {
        const c = i + di;
        if (c < 0 || c >= mw || !mask[(j + 1) * mw + c]) continue;
        const score = cut[(j + 1) * mw + c] * pull / (1 + cut[j * mw + i]) + rnd() * 1.3 + (di ? 0 : .2) + .08 * weak[c];
        if (score > best) { best = score; at = c; }
      }
      i = at;
    }
    pile[i]++;
  }
  // Soft beds also weather back on their own, away from any gully.
  let most = 1e-6;
  const sorted = Float32Array.from(cut).sort();
  most = Math.max(most, sorted[Math.floor(sorted.length * .995)]);
  const deep = depth * mh, d = new Float32Array(mw * mh), tmp = new Float32Array(mw * mh);
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) d[j * mw + i] = deep * (.75 * Math.min(1, cut[j * mw + i] / most) ** .6 + .25 * soft[j]);
  const blur = (from, to, r) => {
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) { let sum = 0, count = 0; for (let o = -r; o <= r; o++) { const c = i + o; if (c >= 0 && c < mw && mask[j * mw + c]) { sum += from[j * mw + c]; count++; } } tmp[j * mw + i] = count ? sum / count : from[j * mw + i]; }
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) { let sum = 0, count = 0; for (let o = -r; o <= r; o++) { const c = j + o; if (c >= 0 && c < mh && mask[c * mw + i]) { sum += tmp[c * mw + i]; count++; } } to[j * mw + i] = count ? sum / count : tmp[j * mw + i]; }
  };
  const smooth = new Float32Array(mw * mh), wide = new Float32Array(mw * mh);
  blur(d, smooth, 1); blur(smooth, wide, Math.max(3, Math.round(mh / 40)));
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
    const k = (y0 + j) * W + x0 + i, q = j * mw + i;
    if (!mask[q] || owner[k] !== id) continue;
    const at = (a, b) => (a >= 0 && a < mw && b >= 0 && b < mh && mask[b * mw + a] ? smooth[b * mw + a] : smooth[q]);
    const gx = (at(i + 1, j) - at(i - 1, j)) / 2, gy = (at(i, j + 1) - at(i, j - 1)) / 2;
    // The face's own right and up, so a cut turns the surface the way it is really turned.
    const n0 = [normal[3 * k], normal[3 * k + 1], normal[3 * k + 2]], flat = Math.hypot(n0[0], n0[2]);
    const right = flat > .05 ? [-n0[2] / flat, 0, n0[0] / flat] : [1, 0, 0], up = [right[1] * n0[2] - right[2] * n0[1], right[2] * n0[0] - right[0] * n0[2], right[0] * n0[1] - right[1] * n0[0]];
    const face = unit([0, 1, 2].map(c => n0[c] + (right[c] * gx - up[c] * gy) * .55));
    // A cut deeper than its surroundings is closed to the sky.
    const closed = Math.min(1, Math.max(0, (smooth[q] - wide[q]) / (deep * .35 + 1e-6)));
    for (let c = 0; c < 3; c++) { normal[3 * k + c] = face[c]; albedo[3 * k + c] *= 1 - .4 * closed; }
  }
  // What was cut lies at the foot: more under a gully, and nowhere steeper than it can lie.
  const heap = new Float32Array(mw), reach = Math.max(2, Math.round(mw / 16));
  let peak = 1e-6;
  for (let i = 0; i < mw; i++) { let sum = 0; for (let o = -reach; o <= reach; o++) sum += pile[Math.min(mw - 1, Math.max(0, i + o))]; heap[i] = sum; peak = Math.max(peak, sum); }
  for (let i = 0; i < mw; i++) heap[i] = apron * mh * Math.sqrt(heap[i] / peak);
  for (let i = 1; i < mw; i++) heap[i] = Math.max(heap[i], heap[i - 1] - repose);
  for (let i = mw - 2; i >= 0; i--) heap[i] = Math.max(heap[i], heap[i + 1] - repose);
  const mean = [0, 0, 0], lie = Math.atan(repose);
  let count = 0, rested = 0;
  for (let q = 0; q < mw * mh; q += 7) { const k = (y0 + Math.floor(q / mw)) * W + x0 + q % mw; if (mask[q] && owner[k] === id) { for (let c = 0; c < 3; c++) mean[c] += albedo[3 * k + c]; count++; } }
  if (count && apron) for (let i = 0; i < mw; i++) {
    if (foot[i] < 0) continue;
    const slope = (heap[Math.min(mw - 1, i + reach)] - heap[Math.max(0, i - reach)]) / (2 * reach), face = unit([-slope * .8, Math.cos(lie), -Math.sin(lie)]);
    for (let j = Math.max(0, Math.round(foot[i] - heap[i] + (rnd() - .5) * 3)); j <= foot[i]; j++) {
      const k = (y0 + j) * W + x0 + i;
      if (!mask[j * mw + i] || owner[k] !== id) continue;
      const dust = 1.04 + .08 * rnd();
      for (let c = 0; c < 3; c++) { albedo[3 * k + c] = Math.min(1, mean[c] / count * dust); normal[3 * k + c] = face[c]; }
      rested++;
    }
  }
  // The heap is rubble: blocks of the same rock, the largest having rolled farthest down.
  if (count && apron) for (let g = 0, blocks = Math.round(mw * apron * 6); g < blocks; g++) {
    const i = columns[Math.floor(rnd() * columns.length)], low = rnd() ** .6, y = foot[i] - heap[i] * (1 - low), r = Math.max(.6, sized(rnd(), [.004, .03]) * mh * (.6 + .8 * low)), tone = .82 + .36 * rnd();
    if (heap[i] < 2) continue;
    dome(scene, id, x0 + i + .5, y0 + y - r * .4, r, r * (.5 + .4 * rnd()), [0, 1, 2].map(c => Math.min(1, mean[c] / count * tone)), rnd() * 6.2832);
  }
  return { pool: n, rested };
}
