// An arrangement: where the picture's masses sit on the sheet. A recipe says what stands where, in
// metres; a painter then chooses where to stand, how to divide the sheet and where the chief thing
// sits, and takes a little licence with the rest. All of it is settled here, on boxes, before
// anything is traced, and all of it is done in the world: the eye moves, the lens changes, a thing
// is carried across the ground. The plate is traced afterwards, so every overlap, every face and
// every shadow belongs to the picture as arranged.
//   the standpoint   `high` lifts the eye, `press` steps back from the chief and lengthens the lens
//                    by as much (far things grow against near ones), `fill` is the share of the
//                    sheet the chief takes, `horizon` is where the sheet is divided. Nothing in
//                    the world moves: this is only where the painter stands and what they crop.
//   the licence      `seat` carries the chief across to its place on the sheet. `licence` is how
//                    far across the sheet a lesser thing may then be carried: the lesser things
//                    weigh against the chief, one that stands before the chief is carried off it,
//                    the lesser things are untangled from each other, a thing the sheet's edge
//                    would cut is brought on, and with `clear` no two outlines are left running
//                    closer than that.
// The chief is kept clear: how much of its seen surface nearer things hide is measured, the seat
// takes the side of the sheet where that is less, and no later step may hide more of it. If more
// is still hidden than `cover` allows (unsaid, what the recipe as built hides), the standpoint
// gives way: the eye rises, the least it must.
// Every word is a share of the sheet or a multiple of what was built, never metres or samples.
import { composeFieldTerms } from '../polygonizer/field-terms.js';
import { readHand, restate, warps } from './hand.js';
import { readFaces } from './mesh.js';

const KEYS = ['high', 'press', 'horizon', 'seat', 'fill', 'licence', 'clear', 'cover'];
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;

// Null when nothing is said: the picture is then the recipe's own.
export function readArrangement(row) {
  if (row === undefined || row === null) return null;
  if (typeof row !== 'object' || Object.keys(row).some(k => !KEYS.includes(k))) throw Error('arrange: an arrangement is a row of ' + KEYS.join(', '));
  const { high = 1, press = 1, horizon, seat, fill, licence = 0, clear = 0, cover } = row;
  const share = (v, lo, hi) => v === undefined || (v >= lo && v <= hi);
  if (!(high >= .2 && high <= 12) || !(press >= .2 && press <= 6) || !share(horizon, .04, .96) || !share(seat, 0, 1) || !share(fill, .05, 1.5) ||
      !(licence >= 0 && licence <= .5) || !(clear >= 0 && clear <= .1) || !share(cover, 0, 1)) throw Error('arrange: high and press are multiples; horizon, seat, fill, licence and clear are shares of the sheet, cover a share of the chief');
  if (high === 1 && press === 1 && horizon === undefined && seat === undefined && fill === undefined && !licence && cover === undefined) return null;
  return { high, press, horizon, seat, fill, licence, clear, cover };
}

// What of a solid can be seen, as points on its surface in its own space. A field's stated box is
// loose (a blend, a warp and a cut all pad it), so the field is asked: a grid is laid over the box
// and drawn in twice round the cells that hold any of the solid, then the middle of each cell that
// holds some surface is walked onto it. A placing may give a `box` instead: its corners are taken.
// A placing that names a `hand` is measured as that hand will restate it: taller, leaning, swollen.
function surfaceOf(p) {
  if (p.box) {
    const { min, max } = p.box, pts = [];
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) pts.push(x, y, z);
    return { pts: Float64Array.from(pts), nrm: new Float64Array(pts.length), field: null };
  }
  const how = p.hand === undefined ? null : readHand(p.hand), { tall, taper, lean, twist, swell, rough } = how ?? {};
  if (p.faces) {
    // A mesh (mesh.js) is its own surface: its points, thinned to a few thousand, each with the
    // rounded normal of the faces about it and the group it belongs to.
    const mesh = readFaces(p.faces, how && warps(how) ? { hand: { tall, taper, lean, twist, swell, rough } } : {}), n = mesh.points.length / 3, every = Math.ceil(n / 6000), pts = [], nrm = [], part = [];
    for (let v = 0; v < n; v += every) { pts.push(mesh.points[3 * v], mesh.points[3 * v + 1], mesh.points[3 * v + 2]); nrm.push(mesh.round[3 * v], mesh.round[3 * v + 1], mesh.round[3 * v + 2]); part.push(mesh.of[v] + 1); }
    return { pts: Float64Array.from(pts), nrm: Float64Array.from(nrm), field: null, part: Int32Array.from(part) };
  }
  const field = composeFieldTerms(how && warps(how) ? restate(p.terms, { tall, taper, lean, twist, swell, rough }) : p.terms), q = { x: 0, y: 0, z: 0 }, pts = [], nrm = [], T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  let { min, max } = field.bounds;
  for (const cells of [12, 12, 12, 28]) {
    const step = [(max.x - min.x) / cells, (max.y - min.y) / cells, (max.z - min.z) / cells], reach = Math.hypot(...step) / 2, last = cells === 28;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) for (let k = 0; k < cells; k++) {
      const c = [min.x + (i + .5) * step[0], min.y + (j + .5) * step[1], min.z + (k + .5) * step[2]];
      q.x = c[0]; q.y = c[1]; q.z = c[2];
      const d = field.d(q);
      if (d > reach || (last && d < -reach)) continue;
      if (!last) { for (let n = 0; n < 3; n++) { lo[n] = Math.min(lo[n], c[n] - step[n]); hi[n] = Math.max(hi[n], c[n] + step[n]); } continue; }
      // One step down the field's slope lands on the surface, or very near it.
      const e = reach * .05, g = [0, 0, 0];
      for (const t of T) { q.x = c[0] + t[0] * e; q.y = c[1] + t[1] * e; q.z = c[2] + t[2] * e; const f = field.d(q); for (let n = 0; n < 3; n++) g[n] += t[n] * f; }
      const gl = Math.hypot(...g) || 1;
      pts.push(c[0] - d * g[0] / gl, c[1] - d * g[1] / gl, c[2] - d * g[2] / gl); nrm.push(g[0] / gl, g[1] / gl, g[2] / gl);
    }
    if (!last && lo[0] <= hi[0]) { min = { x: Math.max(min.x, lo[0]), y: Math.max(min.y, lo[1]), z: Math.max(min.z, lo[2]) }; max = { x: Math.min(max.x, hi[0]), y: Math.min(max.y, hi[1]), z: Math.min(max.z, hi[2]) }; }
  }
  if (!pts.length) throw Error('arrange: a placing has no surface to see');
  return { pts: Float64Array.from(pts), nrm: Float64Array.from(nrm), field };
}
// What each point of a thing's surface is worth when it is hidden. A recipe names a thing's
// parts, and a part weighs as the root of its surface: the wall is worth more than the door in it,
// but a hidden door is not outvoted by the wall left showing round it.
function worthOf(surf) {
  const n = surf.pts.length / 3, named = (surf.field?.parts ?? []).filter(q => q.op === 'add' || q.op === 'subtract'), part = surf.part ?? new Int32Array(n), count = new Float64Array(surf.part ? Math.max(...surf.part) + 1 : named.length + 1), q = { x: 0, y: 0, z: 0 };
  for (let k = 0; k < n; k++) {
    let least = Infinity;
    for (let j = 0; j < named.length; j++) { q.x = surf.pts[3 * k]; q.y = surf.pts[3 * k + 1]; q.z = surf.pts[3 * k + 2]; const f = Math.abs(named[j].term.d(q)); if (f < least) { least = f; part[k] = j + 1; } }
    count[part[k]]++;
  }
  return Float64Array.from(part, j => 1 / Math.sqrt(count[j]));
}
// A thing as the eye has it: the points of its surface that face the eye and lie on the sheet.
function facing(view, p, surf, worth) {
  const { w, h, horizon, eye, focal } = view, a = (p.turn ?? 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), size = p.size ?? 1, lift = p.lift ?? 0, { pts, nrm } = surf;
  const x = [], y = [], z = [], worths = [];
  let total = 0;
  for (let n = 0; n < pts.length; n += 3) {
    const lx = pts[n], ly = pts[n + 1], X = p.at[0] - (co * lx - si * ly) * size, Y = lift + pts[n + 2] * size, Z = p.at[1] - (si * lx + co * ly) * size;
    if (!(Z > .05) || Y < 0 || X * -(co * nrm[n] - si * nrm[n + 1]) + (Y - eye) * nrm[n + 2] + Z * -(si * nrm[n] + co * nrm[n + 1]) > 0) continue;
    const sx = w / 2 + focal * X / Z, sy = horizon + focal * (eye - Y) / Z;
    if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
    x.push(sx); y.push(sy); z.push(Z); worths.push(worth[n / 3]); total += worth[n / 3];
  }
  return { x, y, z, worth: worths, total };
}
// A thing's outline, as how far across it reaches in each narrow band down the sheet.
function spansOf(view, p, pts, band) {
  const { w, horizon, eye, focal } = view, a = (p.turn ?? 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), size = p.size ?? 1, lift = p.lift ?? 0, seen = new Map();
  for (let n = 0; n < pts.length; n += 3) {
    const lx = pts[n], ly = pts[n + 1], X = p.at[0] - (co * lx - si * ly) * size, Y = Math.max(0, lift + pts[n + 2] * size), Z = p.at[1] - (si * lx + co * ly) * size;
    if (!(Z > .05)) continue;
    const x = w / 2 + focal * X / Z, b = Math.floor((horizon + focal * (eye - Y) / Z) / band), span = seen.get(b);
    if (!span) seen.set(b, [x, x]); else { if (x < span[0]) span[0] = x; if (x > span[1]) span[1] = x; }
  }
  if (!seen.size) return { b0: 0, lo: [], hi: [], Z: p.at[1] };
  const b0 = Math.min(...seen.keys()), b1 = Math.max(...seen.keys()), lo = [], hi = [];
  // A band no point fell in lies between two that hold some: it reaches as far as they do between them.
  for (let b = b0, last = b0; b <= b1; b++) {
    if (seen.has(b)) { last = b; lo.push(seen.get(b)[0]); hi.push(seen.get(b)[1]); continue; }
    let next = b; while (!seen.has(next)) next++;
    const t = (b - last) / (next - last), p0 = seen.get(last), p1 = seen.get(next);
    lo.push(p0[0] + (p1[0] - p0[0]) * t); hi.push(p0[1] + (p1[1] - p0[1]) * t);
  }
  return { b0, lo, hi, Z: p.at[1] };
}
// How much of the chief one thing hides when carried `s` across the sheet from where its spans were read.
function hiddenBy(F, S, band, s = 0, mark = null) {
  let hid = 0;
  for (let k = 0; k < F.x.length; k++) {
    const b = Math.floor(F.y[k] / band) - S.b0;
    if (b < 0 || b >= S.lo.length || S.Z >= F.z[k] || F.x[k] < S.lo[b] + s || F.x[k] > S.hi[b] + s) continue;
    if (mark) { if (!mark[k]) { mark[k] = 1; hid += F.worth[k]; } } else hid += F.worth[k];
  }
  return hid;
}
// A placing as the eye sees it: its reach across and down the sheet, and its nearest point. What
// lies under the ground is not seen.
function seenBox(view, p, pts) {
  const { w, horizon, eye, focal } = view, a = (p.turn ?? 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), size = p.size ?? 1, lift = p.lift ?? 0;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, near = Infinity;
  for (let n = 0; n < pts.length; n += 3) {
    const lx = pts[n], ly = pts[n + 1], X = p.at[0] - (co * lx - si * ly) * size, Y = Math.max(0, lift + pts[n + 2] * size), Z = p.at[1] - (si * lx + co * ly) * size;
    if (Z < near) near = Z;
    if (!(Z > .05)) continue;
    const x = w / 2 + focal * X / Z, y = horizon + focal * (eye - Y) / Z;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, x1, y0, y1, near };
}

// `view` is the scene as built ({ w, h, horizon, eye, focal }); a placing is what standSolid takes
// ({ terms, at, turn, size, lift, ... }) or what standFaces takes ({ faces, at, ... }), with `chief: true` on the thing the picture is of (else the
// largest on the sheet) and `fixed: true` on a thing no licence may move. Returns the view to make
// the scene with, the placings to stand, and what was measured before and after.
export function arrange(view, placings, arrangement) {
  const a = readArrangement(arrangement), { w, h } = view ?? {}, f0 = view?.focal ?? w;
  if (!(w > 0 && h > 0 && view.horizon > 0 && view.horizon < h && view.eye > 0 && f0 > 0) || !Array.isArray(placings) ||
      placings.some(p => !p || !Array.isArray(p.at) || !(p.at[1] > 0) || !Number.isFinite(p.at[0]) || !(p.box || Array.isArray(p.terms) || Array.isArray(p.faces)))) throw Error('arrange: takes a view of w, h, horizon and eye, and placings of field terms or faces with at [x, distance]');
  const built = { w, h, horizon: view.horizon, eye: view.eye, focal: f0 }, surfs = placings.map(surfaceOf), boxes = surfs.map(s => s.pts), m = .03 * h, hair = .012 * w, band = h / 100;
  const onSheet = r => Math.max(0, Math.min(r.x1, w) - Math.max(r.x0, 0)) * Math.max(0, Math.min(r.y1, h) - Math.max(r.y0, 0));
  const fillOf = r => Math.max((r.x1 - r.x0) / w, (r.y1 - r.y0) / h);
  // Two outlines that run a hair apart, or just touch, where the eye cannot tell which is in front.
  const kiss = (p, q, c) => Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) > 0 && onSheet(p) > 0 && onSheet(q) > 0 &&
    [p.x0 - q.x0, p.x0 - q.x1, p.x1 - q.x0, p.x1 - q.x1].some(d => Math.abs(d) < c);
  const before = placings.map((p, i) => seenBox(built, p, boxes[i]));
  let chief = placings.findIndex(p => p.chief);
  if (chief < 0) chief = before.reduce((best, r, i) => onSheet(r) > onSheet(before[best]) ? i : best, 0);
  const nameOf = (p, i) => p.name || p.kind || 'thing ' + i;
  const worths = surfs.map(worthOf);
  // The share of each thing's seen surface that nearer things stand in front of.
  function hiddenOf(v, list, out) {
    const spans = list.map((p, i) => out[i] ? null : spansOf(v, p, boxes[i], band));
    return list.map((p, i) => {
      if (out[i]) return 0;
      const F = facing(v, p, surfs[i], worths[i]), mark = new Uint8Array(F.x.length);
      let hid = 0;
      spans.forEach((S, j) => { if (S && j !== i) hid += hiddenBy(F, S, band, 0, mark); });
      return F.total ? hid / F.total : 0;
    });
  }
  const covered = (v, list, out) => list.length ? hiddenOf(v, list, out)[chief] : 0;
  function read(v, list, rects, out) {
    const here = rects.map((r, i) => !out[i]), c = rects[chief], hidden = hiddenOf(v, list, out), rest = hidden.filter((_, i) => i !== chief && here[i] && onSheet(rects[i]) > 0);
    let lever = 0, weight = 0, tangents = 0;
    const cut = [];
    rects.forEach((r, i) => {
      if (!here[i]) return;
      const mass = onSheet(r);
      lever += mass * ((clamp(r.x0, 0, w) + clamp(r.x1, 0, w)) / 2 - w / 2); weight += mass;
      if (mass > 0 && (r.x0 < 0 || r.x1 > w || r.y1 > h || r.y0 < 0)) cut.push(nameOf(list[i], i));
      for (let j = i + 1; j < rects.length; j++) if (here[j] && kiss(r, rects[j], hair)) tangents++;
    });
    return {
      chief: placings.length ? nameOf(list[chief], chief) : '', seat: c ? (c.x0 + c.x1) / 2 / w : .5, fill: c ? fillOf(c) : 0, horizon: v.horizon / h,
      covered: placings.length ? hidden[chief] : 0, tangled: rest.length ? rest.reduce((sum, share) => sum + share, 0) / rest.length : 0, lever: weight ? lever / (weight * w) : 0, tangents, cut, left: list.map(nameOf).filter((_, i) => out[i]),
      rects: rects.map((r, i) => ({ name: nameOf(list[i], i), x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, covered: hidden[i], out: Boolean(out[i]) })),
    };
  }
  const none = placings.map(() => false), asBuilt = read(built, placings, before, none);
  if (!a || !placings.length) {
    return { view: built, placings, lens: 1, back: 0, gave: 1, moved: [], built: asBuilt, reads: asBuilt, card: points => points, row: y => y, far: at => at };
  }
  const back = (a.press - 1) * placings[chief].at[1];

  // The whole picture settled for one height of eye: the standpoint, then the licence.
  function settle(high) {
  // The standpoint. The eye rises; the painter steps back from the chief and takes a longer lens.
  const v = { w, h, horizon: view.horizon, eye: view.eye * high, focal: f0 };
  const said = placings.map(p => ({ ...p, at: [p.at[0], p.at[1] + back] }));
  const seen = i => seenBox(v, said[i], boxes[i]);
  if (!(seen(chief).near > .3)) throw Error('arrange: the chief thing stands in front of the eye');
  const want = a.fill ?? (a.press !== 1 ? fillOf(before[chief]) : null);
  if (want !== null) v.focal = f0 * want / fillOf(seen(chief));
  // A horizon is said for the height said. If the eye has given way and risen, the ground below
  // the horizon is given as much more room, so what stood on the sheet still stands on it.
  if (a.horizon !== undefined) v.horizon = h - (1 - a.horizon) * h * high / a.high;
  // The horizon gives way before the chief is cut: its head, then its foot, stays on the sheet.
  const c = seen(chief);
  if (c.y0 < m) v.horizon += m - c.y0;
  else if (c.y1 > h - m && c.y1 - c.y0 <= h - 2 * m) v.horizon -= c.y1 - (h - m);
  v.horizon = clamp(v.horizon, .04 * h, .96 * h);
  const out = said.map((_, i) => !(seen(i).near > .3));
  const honest = said.map(p => p.at.slice());

  // The licence. First the chief to its seat, across the ground at its own distance. A seat is as
  // far from one side of the sheet as from the other: the side said, unless the chief is plainly
  // clearer of what stands before it on the other.
  if (a.seat !== undefined) {
    const sit = seat => { for (let n = 0; n < 4; n++) { const r = seen(chief); said[chief].at[0] += (seat * w - (r.x0 + r.x1) / 2) * said[chief].at[1] / v.focal; } };
    sit(a.seat);
    if (a.seat !== .5) {
      const there = said[chief].at[0], hid = covered(v, said, out);
      sit(1 - a.seat);
      if (!(covered(v, said, out) < hid - .02)) said[chief].at[0] = there;
    }
  }
  const lesser = said.map((_, i) => i).filter(i => i !== chief && !said[i].fixed && !out[i]);
  if (a.licence > 0 && lesser.length) {
    // A lesser thing is carried across the sheet (`off`, in sheet units) and, to bring its foot on,
    // straight back from the eye (`deep`, a multiple of its distance): never farther than the licence.
    const reach = a.licence * w, deepest = 1 + 2 * a.licence, off = said.map(() => 0), deep = said.map(() => 1);
    const place = i => { said[i].at = [(honest[i][0] + off[i] * honest[i][1] / v.focal) * deep[i], honest[i][1] * deep[i]]; };
    // They weigh against the chief: the middle of all the masses is drawn towards the sheet's middle.
    let lever = 0, weight = 0;
    said.forEach((_, i) => { if (!out[i]) { const r = seen(i); lever += onSheet(r) * ((r.x0 + r.x1) / 2 - w / 2); } });
    for (const i of lesser) weight += onSheet(seen(i));
    if (weight > 0) { const d = clamp(-lever / weight, -reach, reach); for (const i of lesser) { off[i] = d; place(i); } }
    // A lesser thing that stands before the chief is carried off it: to where it hides least, and of
    // places that hide alike, the nearest.
    const F = facing(v, said[chief], surfs[chief], worths[chief]);
    if (F.total > 0) for (const i of lesser) {
      const S = spansOf(v, said[i], boxes[i], band), r = seen(i), tried = [[0, hiddenBy(F, S, band)]];
      if (!(tried[0][1] > 0)) continue;
      for (let n = 1; n <= 24; n++) for (const s of [n * reach / 12, -n * reach / 12]) {
        if (Math.abs(off[i] + s) > reach || (r.x0 >= m && r.x0 + s < m) || (r.x1 <= w - m && r.x1 + s > w - m)) continue;
        tried.push([s, hiddenBy(F, S, band, s)]);
      }
      const least = Math.min(...tried.map(t => t[1])), to = tried.find(t => t[1] <= least + .005 * F.total)[0];
      if (to) { off[i] += to; place(i); }
    }
    // Then the lesser things are untangled from each other, the smallest first. Each is carried to
    // where the least is hidden of it and by it, taking every other thing's hidden share in turn, so
    // a jar leaves the oven's mouth and a post does not sprout from behind a dome. An overlap that
    // hides little of either is left: it is how the picture says which is nearer. Nothing here may
    // hide more of the chief.
    const about = said.map((_, i) => i).filter(i => !out[i]), order = lesser.filter(i => onSheet(seen(i)) > 0).sort((p, q) => onSheet(seen(p)) - onSheet(seen(q)) || p - q);
    const Fs = said.map((p, i) => out[i] ? null : facing(v, p, surfs[i], worths[i])), Ss = said.map((p, i) => out[i] ? null : spansOf(v, p, boxes[i], band));
    for (let round = 0; round < 2; round++) for (const i of order) {
      const r = seen(i), mine = Fs[i], before = F.total > 0 ? hiddenBy(F, Ss[i], band) : 0;
      const cost = s => {
        let c = 0;
        for (const j of about) {
          if (j === i) continue;
          if (j !== chief && Fs[j].total > 0) c += hiddenBy(Fs[j], Ss[i], band, s) / Fs[j].total;
          if (mine.total > 0) c += hiddenBy(mine, Ss[j], band, -s) / mine.total;
        }
        return c;
      };
      const tried = [[0, cost(0)]];
      if (!(tried[0][1] > 0)) continue;
      for (let n = 1; n <= 24; n++) for (const s of [n * reach / 12, -n * reach / 12]) {
        if (Math.abs(off[i] + s) > reach || (r.x0 >= m && r.x0 + s < m) || (r.x1 <= w - m && r.x1 + s > w - m)) continue;
        if (F.total > 0 && hiddenBy(F, Ss[i], band, s) > before + .005 * F.total) continue;
        tried.push([s, cost(s)]);
      }
      const least = Math.min(...tried.map(t => t[1])), to = tried.find(t => t[1] <= least + .01)[0];
      if (to) { off[i] += to; place(i); Fs[i] = facing(v, said[i], surfs[i], worths[i]); Ss[i] = spansOf(v, said[i], boxes[i], band); }
    }
    // What the edge of the sheet would cut is brought on, if it was on the sheet at all, unless
    // bringing it on would hide more of the chief: a thing may run off the sheet before that.
    const hides = i => F.total > 0 ? hiddenBy(F, spansOf(v, said[i], boxes[i], band), band) : 0;
    const keep = i => {
      const was = [off[i], deep[i]], hid = hides(i);
      bring(i);
      if (hides(i) > hid + .005 * F.total) { [off[i], deep[i]] = was; place(i); }
    };
    const bring = i => {
      for (let n = 0; n < 2; n++) {
        let r = seen(i);
        if (r.x1 <= 0 || r.x0 >= w || r.y0 >= h) return;
        if (r.y1 > h - m && h - m > v.horizon) { deep[i] = clamp(deep[i] * (r.y1 - v.horizon) / (h - m - v.horizon), 1, deepest); place(i); r = seen(i); }
        if (r.x1 - r.x0 <= w - 2 * m) { off[i] = clamp(off[i] + (r.x0 < m ? m - r.x0 : r.x1 > w - m ? w - m - r.x1 : 0), -reach, reach); place(i); }
      }
    };
    lesser.forEach(keep);
    // No two outlines left a hair apart: the lesser of the pair is carried the least way that either
    // overlaps the other plainly or stands plainly clear of it.
    if (a.clear > 0) {
      const gap = a.clear * w;
      for (let round = 0, any = true; round < 6 && any; round++) {
        any = false;
        for (const i of lesser) for (let j = 0; j < said.length; j++) {
          if (j === i || out[j]) continue;
          const p = seen(i), q = seen(j);
          if (lesser.includes(j) && (onSheet(q) < onSheet(p) || (onSheet(q) === onSheet(p) && j > i))) continue;
          if (!kiss(p, q, gap)) continue;
          let best = null;
          for (const pe of [p.x0, p.x1]) for (const qe of [q.x0, q.x1]) for (const s of [qe - pe + 1.1 * gap, qe - pe - 1.1 * gap]) {
            if ([p.x0 - q.x0, p.x0 - q.x1, p.x1 - q.x0, p.x1 - q.x1].some(d => Math.abs(d + s) < gap - 1e-6)) continue;
            if (Math.abs(off[i] + s) > reach || (p.x0 >= m && p.x0 + s < m) || (p.x1 <= w - m && p.x1 + s > w - m)) continue;
            if (best === null || Math.abs(s) < Math.abs(best)) best = s;
          }
          if (best !== null) { off[i] += best; place(i); any = true; }
        }
      }
    }
  }
  return { v, said, out, honest, seen, hid: covered(v, said, out) };
  }

  // The standpoint gives way before the chief is hidden. If, with the seat taken and the licence
  // spent, more of the chief is covered than may be (`cover`; unsaid, what the recipe as built
  // covers), the eye rises: to the first height at which the chief is clear enough, or failing that
  // to the lowest at which it is as clear as rising makes it. It rises to four times what was said
  // and no farther.
  const may = (a.cover ?? asBuilt.covered) + .005, tries = [[a.high, settle(a.high)]];
  for (let high = a.high * 1.1; tries.at(-1)[1].hid > may && high <= Math.min(12, a.high * 4) + 1e-9; high *= 1.1) tries.push([high, settle(high)]);
  const least = Math.min(...tries.map(t => t[1].hid)), [stood, { v, said, out, honest, seen }] = tries.find(t => t[1].hid <= Math.max(may, least + .005));

  const lens = v.focal / f0;
  // A drawn card was written on the built sheet, at a distance: where the same card is seen now.
  const point = ([x, y], D) => {
    const X = (x - w / 2) * D / f0, Y = view.eye - (y - view.horizon) * D / f0, Z = D + back;
    return [w / 2 + v.focal * X / Z, v.horizon + v.focal * (v.eye - Y) / Z];
  };
  return {
    view: v, placings: said.filter((_, i) => !out[i]), lens, back, gave: stood / a.high,
    moved: said.map((p, i) => ({ name: nameOf(p, i), across: p.at[0] - honest[i][0], back: p.at[1] - honest[i][1] })).filter((s, i) => !out[i] && (Math.abs(s.across) > 1e-9 || Math.abs(s.back) > 1e-9)),
    built: asBuilt, reads: read(v, said, said.map((_, i) => seen(i)), out),
    card: (points, distance) => Array.isArray(points[0]?.[0]) ? points.map(poly => poly.map(q => point(q, distance))) : points.map(q => point(q, distance)),
    row: (y, distance) => point([w / 2, y], distance)[1],
    // A direction (the sun's place in the sky, said on the built sheet) on the sheet as arranged.
    far: at => point(at, 1e12),
  };
}
