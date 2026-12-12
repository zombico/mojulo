/**
 * coverage — a scene SHOT as a director covers it: the camera setups and the cuts between them, from where the actors
 * stand and whom they face (scene.js), in the shoot plan's own shape (shoot/plan.js normalizeShoot: cameras keyed in
 * time, shots that cut between them), so whatever plays or exports a shoot plan takes a scene's coverage.
 *
 *   frameShot(frame, subjects, { side, lookH, fov, heading }) → { pos, poi, fov }   one framing (the scenes card's own
 *     geometry, worlds/controllable/rules-basic.js `shot`: FRAMES's room round the subjects, height and yaw off the
 *     facing; `over` the first seen past the second's shoulder), pure: points [x, y, z] in metres, z up, the heading in
 *     radians from +x
 *   coverScene(S) → { cameras, shots } the scene's coverage:
 *     an establishing WIDE on everyone; each line OVER the shoulder of the one it is spoken to onto the speaker, or
 *     CLOSE on the speaker where the line has a face of its own (a parenthetical); back to the WIDE on a cross; the
 *     cameras on one side of the line all scene (the 180° rule: the side the first wide stands on); a camera a setup
 *     (the wide, and an over and a close for each actor), re-keyed where its shot is
 *   coverScene(S, { grain }) also carries the scene's time (its slow motion and freezes, scene.js `time`) onto the shots
 *     they fall in, as each shot's time map (shoot/time.js: a stretch cut at the shot's edges, a freeze in the shot it
 *     lands in), and `grain` (2 | 3: the world on twos or threes, the camera on ones) onto every shot; neither, and the
 *     coverage is as it was
 *   coverScene(S, { sight }) keeps every camera where it SEES its subjects, on any set (fitSight: the world's faces
 *     as a line of sight); coverScene(S, { rooms }) keeps every camera inside the walled room its subjects stand in (fitRoom): a real room
 *     has four walls, so a wide stands at the far wall on a wider lens; a room with no `walled` is shot as it was
 *
 * Pure and deterministic.
 */

import { cinemaPlan } from '../shoot/cinema.js';
import { direct } from '../shoot/director.js';
import { cameraStyleOf, cameraStyleErrors } from './camera-styles.js';
import { solveFraming } from '../shoot/framing.js';
import { hfovForFocal } from '../shoot/lens.js';
import { readShake } from '../shoot/shake.js';
import { SIZES } from '../shoot/frame.js';

const SIZE_IDS = SIZES.map((z) => z.id);

/** the framings: room round the subjects (m), height over the look point (m), yaw off the facing (quarter turns): the
 * scenes card's (rules-basic.js FRAMES, held equal by coverage.test.js) */
export const FRAMES = Object.freeze({ wide: [5, 2.2, 0], low: [1.6, -0.8, 0], profile: [1.2, 0.2, 1], corner: [3, 3.5, 0.5], overhead: [2.5, 0, 0], two: [0.8, 0.35, 0], close: [0.35, 0.1, 0.25] });
/** the look point's height over the subjects' feet (m), the field of view (degrees), an over's place past the shoulder
 * (m back, m aside, m over the look point): the scenes card's */
export const LOOK_H = 1.4, FOV = 50, OVER = Object.freeze({ back: 1.1, aside: 0.45, up: 0.15 });
/** a close's look point over the feet (m): the eyes, not the chest */
export const CLOSE_LOOK = 1.52;
/** the film back the cameras' focal lengths are given for (mm: the shoot plan's), and the least time a shot holds (s) */
export const FILM = 36, LEAST = 1.2;
/** the establishing wide's hold at the scene's start (s, at most) */
export const ESTABLISH = 2.5;

const r3 = (v) => Math.round(v * 1000) / 1000;
const HALF_PI = Math.PI / 2;
const fwd = (y) => [Math.cos(y), Math.sin(y)], right = (y) => [Math.sin(y), -Math.cos(y)];

/** One framing (see the header) */
export function frameShot(frame, subjects, { side = 1, lookH = LOOK_H, fov = FOV, heading = 0 } = {}) {
  if (!subjects.length) throw new Error('coverage: a shot frames one subject at least');
  const P = subjects.map((p) => [p[0], p[1], p[2] ?? 0]);
  if (frame === 'over' && P.length >= 2) {
    const [A, B] = P, yaw = Math.atan2(B[1] - A[1], B[0] - A[0]), f = fwd(yaw), rt = right(yaw);
    return { pos: [B[0] + f[0] * OVER.back + rt[0] * OVER.aside * side, B[1] + f[1] * OVER.back + rt[1] * OVER.aside * side, B[2] + lookH + OVER.up].map(r3), poi: [A[0], A[1], A[2] + lookH].map(r3), fov };
  }
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length, cz = P.reduce((s, p) => s + p[2], 0) / P.length + lookH;
  const spread = Math.max(...P.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
  const [room, rise, off] = FRAMES[frame] ?? FRAMES.wide;
  const face = P.length >= 2 ? Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]) - HALF_PI * side : heading;
  const yaw = face + off * HALF_PI * side, dist = Math.max(1.2, (spread + room) / Math.tan((fov * Math.PI) / 360)), f = fwd(yaw);
  const pos = frame === 'overhead' ? [cx + f[0] * dist * 0.3, cy + f[1] * dist * 0.3, cz + dist] : [cx + f[0] * dist, cy + f[1] * dist, cz + rise];
  return { pos: pos.map(r3), poi: [cx, cy, cz].map(r3), fov };
}

/** a field of view (degrees, horizontal) as a focal length on FILM */
export const focalOf = (fov) => r3(FILM / (2 * Math.tan((fov * Math.PI) / 360)));

/** The scene's cuts, before any camera is set up: [{ t, end, frame, on, why?, side }] in time order, each framing and
 * the side of the line its camera stands on as it cuts (frameShot's `side`: what coverScene sets its camera with, and
 * what a directing `shot` rule takes to stand on the same side). What a game plays a scene's coverage by (its runner
 * frames the shots live); coverScene keys a camera for each */
export function sceneCuts(S) {
  const C = cutsOf(S);
  return C.kept.map((c, i) => {
    const t = r3(c.t), side = c.frame === 'over' ? C.overSide(c.on[0], c.on[1], c.t) : c.frame === 'close' ? C.closeSide(c.on[0], c.t) : C.wideSide(c.t);
    return { t, end: r3(C.kept[i + 1]?.t ?? S.seconds), frame: c.frame, on: [...c.on], ...(c.why ? { why: c.why } : {}), side };
  });
}

// the cuts and the geometry they are framed by (coverScene's and sceneCuts' one source)
function cutsOf(S) {
  const names = Object.keys(S.actors), smooth = (u) => u * u * (3 - 2 * u), wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  const placeAt = (w, s) => { const K = S.actors[w].root; if (s <= K[0].t) return K[0]; for (let k = 1; k < K.length; k++) if (s <= K[k].t) { const a = K[k - 1], c = K[k], u = (s - a.t) / Math.max(1e-6, c.t - a.t); return { x: a.x + (c.x - a.x) * u, y: a.y + (c.y - a.y) * u, yaw: a.yaw + wrap(c.yaw - a.yaw) * smooth(u) }; } return K.at(-1); };
  const pt = (w, s) => { const P = placeAt(w, s); return [P.x, P.y, 0]; };
  const heading = (w, s) => ((90 - placeAt(w, s).yaw) * Math.PI) / 180;   // (the actor's yaw, 0 facing +y, as a heading from +x)
  // THE SIDE OF THE LINE, kept all scene (the 180° rule): the side the first wide stands on, the side of the first two
  // actors' line the set opens to (−y, where a first camera stands with no other word); carried as the line turns (an
  // actor crosses), so each shot stands on the same side of the line as it is then
  const n0 = (() => { if (names.length < 2) return [0, -1]; const a = pt(names[0], 0), b = pt(names[1], 0), d = [b[0] - a[0], b[1] - a[1]], p = [-d[1], d[0]]; return p[1] <= 0 ? p : [-p[0], -p[1]]; })();
  const sideAt = (s) => { if (names.length < 2) return n0; const a = pt(names[0], s), b = pt(names[1], s), d = [b[0] - a[0], b[1] - a[1]], p = [-d[1], d[0]], l = Math.hypot(...p) || 1; return (p[0] * n0[0] + p[1] * n0[1] >= 0 ? [p[0] / l, p[1] / l] : [-p[0] / l, -p[1] / l]); };
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
  // (each framing's own ±: the one that puts its camera on the scene's side)
  const wideSide = (s) => { if (names.length < 2) return 1; const a = pt(names[0], s), b = pt(names[1], s), f = (sd) => fwd(Math.atan2(b[1] - a[1], b[0] - a[0]) - HALF_PI * sd); return dot(f(1), sideAt(s)) >= 0 ? 1 : -1; };
  const overSide = (A, B, s) => { const a = pt(A, s), b = pt(B, s); return dot(right(Math.atan2(b[1] - a[1], b[0] - a[0])), sideAt(s)) >= 0 ? 1 : -1; };
  const closeSide = (w, s) => { const h = heading(w, s), turn = (sd) => fwd(h + FRAMES.close[2] * HALF_PI * sd); return dot(turn(1), sideAt(s)) >= dot(turn(-1), sideAt(s)) ? 1 : -1; };
  // ─── the cuts: a wide to open, a line's over or close, the wide again on a cross ────────────────────────────────────
  const cuts = [{ t: 0, frame: 'wide', on: names }];
  const crosses = names.flatMap((w) => S.actors[w].walks.map((x) => ({ who: w, start: x.start, end: x.end })));
  const events = [
    ...S.turns.map((T) => ({ t: T.at, T })),
    ...crosses.map((c) => ({ t: c.start - 0.6, cross: c })),
  ].sort((a, b) => a.t - b.t);
  for (const e of events) {
    if (e.cross) { cuts.push({ t: Math.max(0, e.t), frame: 'wide', on: names, why: `${e.cross.who} crosses` }); continue; }
    const T = e.T, to = S.actors[T.who] && names.find((w) => w !== T.who && S.actors[w]) ? addresseeOf(S, T) : null;
    // (the opening wide holds a while before the first line cuts in)
    const t = cuts.length === 1 ? Math.min(Math.max(T.at, ESTABLISH), T.end) : T.at;
    cuts.push(T.face || !to ? { t, frame: 'close', on: [T.who], why: T.face ? `${T.who}, ${T.face}` : T.who } : { t, frame: 'over', on: [T.who, to], why: `${T.who} to ${to}` });
  }
  // (a cut that would hold less than LEAST is folded into the one before; the same framing twice in a row is one shot)
  const kept = [];
  for (const c of cuts.sort((a, b) => a.t - b.t)) {
    const last = kept.at(-1);
    if (last && (c.t - last.t < LEAST || (c.frame === last.frame && c.on.join() === last.on.join()))) { if (c.t - last.t < LEAST && c.frame !== last.frame) Object.assign(last, { ...c, t: last.t }); continue; }
    kept.push({ ...c });
  }
  return { names, kept, pt, heading, wideSide, overSide, closeSide };
}

/** how near a wall a camera stands in a walled room (m), and the widest a lens opens to keep its framing from there
 * (degrees, horizontal: about an 18 mm lens on FILM) */
export const WALL_OFF = 0.3, WIDEST = 90;
/** how far a camera keeps off a tall piece standing in the room (m) */
export const SOLID_OFF = 0.15;

/**
 * A framing kept inside the walled room its subjects stand in: a camera past a wall is brought back along its own line
 * of sight to WALL_OFF inside it, and its lens opened to hold the framing it had (to WIDEST at most; past that the shot
 * is tighter than asked). `rooms` are [{ min: [x, y], max: [x, y], walled, solids?: [{ min, max }] }] in the scene's metres (actor/set.js),
 * `solids` what stands in a room taller than a camera (the camera stops before one on its line of sight);
 * a framing in no walled room, or already inside one, is returned as it was.
 */
export function fitRoom(f, rooms) {
  const R = (rooms ?? []).find((r) => r?.walled && f.poi[0] >= r.min[0] && f.poi[0] <= r.max[0] && f.poi[1] >= r.min[1] && f.poi[1] <= r.max[1]);
  if (!R) return f;
  const d = [f.pos[0] - f.poi[0], f.pos[1] - f.poi[1], f.pos[2] - f.poi[2]];
  let u = 1;
  for (const i of [0, 1]) {
    // (the look point may itself be nearer a wall than WALL_OFF: the camera stops at the wall's face then)
    const lo = Math.min(R.min[i] + WALL_OFF, f.poi[i]), hi = Math.max(R.max[i] - WALL_OFF, f.poi[i]);
    if (d[i] > 1e-9) u = Math.min(u, (hi - f.poi[i]) / d[i]);
    else if (d[i] < -1e-9) u = Math.min(u, (lo - f.poi[i]) / d[i]);
  }
  // (what stands tall in the room, a bookcase, a chimney breast: the camera stops before it, never in or behind it)
  for (const B of R.solids ?? []) {
    let t0 = 0, t1 = u, hit = true;
    for (const i of [0, 1]) {
      const lo = B.min[i] - SOLID_OFF, hi = B.max[i] + SOLID_OFF;
      if (Math.abs(d[i]) < 1e-9) { if (f.poi[i] <= lo || f.poi[i] >= hi) hit = false; continue; }
      const a = (lo - f.poi[i]) / d[i], b = (hi - f.poi[i]) / d[i];
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    }
    if (hit && t0 < t1 && t0 > 0) u = Math.min(u, t0);
  }
  if (u >= 1) return f;
  u = Math.max(u, 0.05);
  const fov = Math.min(WIDEST, (Math.atan(Math.tan((f.fov * Math.PI) / 360) / u) * 360) / Math.PI);
  return { pos: [0, 1, 2].map((i) => r3(f.poi[i] + d[i] * u)), poi: f.poi, fov: r3(fov) };
}

/** how far past what stood in its way a camera is brought (m), the nearest it comes to what it looks at (m), and how
 * near its subject the last of its line of sight is left unasked (the subject's own ground and body are there) */
export const SIGHT_OFF = 0.25, SIGHT_NEAR = 0.9, SIGHT_REACH = 0.9;

/**
 * A framing that SEES what it looks at, on any set: where the world stands between the camera and its subject, the
 * camera is brought along its own line of sight to SIGHT_OFF past the last thing in the way, and its lens opened to
 * hold the framing it had (to WIDEST at most), as fitRoom does at a wall. `sight(p, q)` is the world's line of sight
 * (shoot/clearance.js faceSight): how far along p→q the first face stands, -1 when clear. A clear framing, or a
 * world with no faces, is returned as it was.
 */
export function fitSight(f, sight) {
  if (typeof sight !== 'function') return f;
  const d = [f.pos[0] - f.poi[0], f.pos[1] - f.poi[1], f.pos[2] - f.poi[2]], len = Math.hypot(...d);
  if (!(len > SIGHT_NEAR)) return f;
  const at = (u) => [0, 1, 2].map((i) => f.poi[i] + d[i] * u), end = at(1 - SIGHT_REACH);
  let u = 1;
  // (one thing after another may stand in the way: a hedge, then a wall)
  for (let n = 0; n < 8; n++) {
    const p = at(u), h = sight(p, end);
    if (h < 0) break;
    // the hit is h of the way from p to `end`: bring the camera just past it
    const hit = u - h * (u - (1 - SIGHT_REACH)), next = hit - SIGHT_OFF / len;
    if (next * len <= SIGHT_NEAR) { u = Math.min(u, SIGHT_NEAR / len); break; }
    u = next;
  }
  if (u >= 1) return f;
  const fov = Math.min(WIDEST, (Math.atan(Math.tan((f.fov * Math.PI) / 360) / u) * 360) / Math.PI);
  return { pos: at(u).map(r3), poi: f.poi, fov: r3(fov) };
}

/**
 * The scene's coverage (see the header). With `style` (camera-styles.js: a card's id or a word for one) the same cuts
 * are shot as the card says (coverStyled); none, or `classical`, is the coverage as it always was.
 */
export function coverScene(S, opts = {}) {
  if (opts.cinematic !== undefined) {
    const { pt, heading } = cutsOf(S);
    const beats = direct(opts.cinematic, Object.keys(S.actors));
    const cameras = [], shots = [];
    let t = 0;
    for (const [i, { shot, for: hold }] of beats.entries()) {
      const id = 'intent-' + i;
      const end = i === beats.length - 1 ? S.seconds : r3(t + hold * S.seconds / (opts.cinematic.duration ?? 8));
      const key = (time, distance) => {
        const f = frameShot(shot.frame, shot.on.map(w => pt(w, time)), { ...shot, heading: heading(shot.on[0], time) });
        f.pos = f.pos.map((v,k) => r3(f.poi[k] + (v - f.poi[k]) * distance));
        const fit = fitSight(fitRoom(f, opts.rooms), opts.sight);
        return { t: time, pos: fit.pos, poi: fit.poi, focal_mm: focalOf(fit.fov) };
      };
      const last = r3(end - 0.001);
      const change = shot.move === 'push' ? 0.86 : shot.move === 'pull' ? 1.15 : 1;
      const times = new Set([t, last]);
      for (const w of shot.on) for (const p of S.actors[w].root) if (p.t > t && p.t < last) times.add(p.t);
      const keys = [...times].sort((a, b) => a - b).map(s => key(s, 1 + (change - 1) * (s - t) / (last - t)));
      cameras.push({ id, name: shot.frame, type: 'two_node', film_mm: FILM, path: 'linear', keys });
      shots.push({ name: shot.frame + ' on ' + shot.on.join(', '), camera: id, span: [t, end], ...(opts.grain > 1 ? { grain: opts.grain } : {}) });
      t = end;
    }
    const { accent, seed = 0 } = opts.cinematic;
    if (accent) {
      const [start, end] = shots[1].span;
      const cinema = cinemaPlan({ seed: seed >>> 0, style: 'graphic', sakuga: { impactFrames: accent === 'ink' },
        events: [{ at: (start + end) / 2, point: cameras[1].keys[0].poi }] });
      return { fps: 24, cameras, shots, cinema };
    }
    return { fps: 24, cameras, shots };
  }
  const card = opts.style != null ? cameraStyleOf(opts.style) : null;
  if (opts.style != null && !card) throw new Error(cameraStyleErrors(opts.style, 'coverage style')[0]);
  return card && card.id !== 'classical' ? coverStyled(S, card, opts) : coverClassical(S, opts);
}

/** a figure's height the singles are framed on (m): an actor's eyes are scene.js EYES (1.55) at 0.93 of it */
export const FIGURE = 1.67;
/** how often a style's single on a walking actor is keyed through its shot (s) */
export const RIDE = 0.5;
/** the frame a scene is filmed in: the film shot in mojulo's and the Blender pack's (film/native.js NATIVE, 16:9); the
 * styled framings are solved in it, so a close-up framed here is a close-up on the film */
export const FILM_ASPECT = 16 / 9;

/**
 * The scene's cuts shot in a camera style (camera-styles.js): each cut of the scene (cutsOf) read as the card's setup
 * (a wide, an over, a two, a single at a size, a push), held at least the card's `least` (a sooner cut is let go), the
 * same setup twice in a row one shot; singles framed in words (shoot/framing.js) on the speaker where it stands and
 * faces, on the scene's side of the line unless the card crosses it; every framing kept in the room and in sight as the
 * classical one is. A `oner` is one camera gliding to each framing in a short shot of its own and holding it.
 */
export function coverStyled(S, card, { grain = null, rooms = null, sight = null } = {}) {
  const { names, kept, pt, heading, wideSide, overSide, closeSide } = cutsOf(S);
  const lens = card.lens ?? {}, sizes = card.sizes ?? {};
  const other = (w) => names.find((n) => n !== w) ?? w;
  const first = S.turns[0]?.who ?? names[0];
  // ─── each cut as the card shoots it ─────────────────────────────────────────────────────────────────────────────
  const setupOf = (c, i) => {
    if (c.frame === 'wide') {
      if (i === 0 && card.establish === 'none') return { kind: 'single', on: [first], size: sizes.single ?? 'ms' };
      const mover = c.why ? names.find((n) => c.why.startsWith(`${n} `)) : null;
      if (mover && card.cross === 'follow') return { kind: 'single', on: [mover], size: sizes.follow ?? 'mls' };
      if (mover && card.cross === 'hold') return null;
      return { kind: 'wide', on: names };
    }
    const line = (who, to) => (card.dialogue === 'over' && to !== who ? { kind: 'over', on: [who, to] } : card.dialogue === 'two' && names.length > 1 ? { kind: 'two', on: [who, to] } : { kind: 'single', on: [who], size: sizes.single ?? 'ms' });
    if (c.frame === 'over') return line(c.on[0], c.on[1]);
    if (card.turn === 'close') return { kind: 'single', on: c.on, size: sizes.close ?? 'cu', close: true };
    if (card.turn === 'push') return { kind: 'push', on: c.on, sizes: sizes.push ?? ['mcu', 'cu'] };
    return line(c.on[0], other(c.on[0]));
  };
  // (a close, and a push that ends on one, keep the classical id: the notes find a close by it)
  const idOf = (u) => (card.oner ? 'master' : u.kind === 'wide' || u.kind === 'two' ? u.kind : u.close || u.kind === 'push' ? `close-${u.on[0]}` : u.kind === 'single' ? `${u.size}-${u.on[0]}` : `${u.kind}-${u.on[0]}`);
  // (a framing holds the card's `least`: a cut sooner waits until it has, and is let go if the next cut comes first; the
  //  same setup twice in a row is one shot)
  // (a card's `react`: a line longer than it is broken by a cut to its listener, a beat past its middle)
  const listenerOf = (T) => addresseeOf(S, T);
  const beats = card.react ? S.turns.filter((T) => T.end - T.at > card.react && listenerOf(T)).map((T) => ({ t: r3(T.at + (T.end - T.at) * 0.55), frame: 'react', on: [listenerOf(T)], why: `${listenerOf(T)} listens` })) : [];
  const all = [...kept, ...beats].sort((a, b) => a.t - b.t);
  const cuts = [];
  all.forEach((c, i) => {
    const u = c.frame === 'react' ? { kind: 'single', on: c.on, size: sizes.single ?? 'ms' } : setupOf(c, kept.indexOf(c));
    if (!u) return;
    const id = `${u.kind}:${u.kind === 'two' ? [...u.on].sort().join('/') : u.on.join('/')}:${u.size ?? ''}`, last = cuts.at(-1);
    if (last && last.key === id) return;
    // (the same actor again in a single within a size of the last is no new shot: the cut would jump; it holds)
    const one = (x) => (x.kind === 'push' ? x.sizes[0] : x.size), k = (z) => SIZE_IDS.indexOf(z);
    if (last && card.oner !== true && (u.kind === 'single' || u.kind === 'push') && (last.setup.kind === 'single' || last.setup.kind === 'push') && u.on[0] === last.setup.on[0] && Math.abs(k(one(u)) - k(one(last.setup))) <= 1) return;
    const t = last ? Math.max(c.t, last.t + card.least) : c.t, next = all[i + 1]?.t ?? S.seconds;
    if (last && (t >= next || S.seconds - t < Math.min(card.least, 1))) return;
    cuts.push({ t: r3(t), setup: u, key: id, why: c.why });
  });
  // ─── the framings ─────────────────────────────────────────────────────────────────────────────────────────────────
  const rise = (f) => (card.rise == null ? f : { ...f, pos: [f.pos[0], f.pos[1], r3(f.poi[2] + card.rise)] });
  const single = (w, size, s, close = false) => {
    const side = (card.side ?? 40) * (card.line ? closeSide(w, s) : 1);
    const glass = (close ? lens.close : null) ?? lens.single;
    const r = solveFraming({ size, angle: card.angle ?? 'eye', side, place: card.place ?? 'lead', ...(glass ? { lens: glass } : {}) }, { pos: pt(w, s), heading: heading(w, s), height: FIGURE }, { aspect: FILM_ASPECT });
    return { pos: r.pos.map(r3), poi: r.poi.map(r3), fov: r3(hfovForFocal(r.focal_mm)) };
  };
  const fovOf = (mm) => (mm ? hfovForFocal(mm) : FOV);
  // (a two: the pair framed in words as one figure at their middle, square to the line between them on the scene's side)
  const two = (u, s) => {
    const [A, B] = names.filter((w) => u.on.includes(w)).map((w) => pt(w, s)), side = wideSide(s);
    const face = Math.atan2(B[1] - A[1], B[0] - A[0]) - (Math.PI / 2) * side, glass = lens.two ?? lens.single;
    const r = solveFraming({ size: sizes.two ?? 'fs', angle: card.angle ?? 'eye', side: 'front', place: 'centre', ...(glass ? { lens: glass } : {}) }, { pos: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0], heading: face, height: FIGURE }, { aspect: FILM_ASPECT });
    return { pos: r.pos.map(r3), poi: r.poi.map(r3), fov: r3(hfovForFocal(r.focal_mm)) };
  };
  const frame = (u, s, size = u.size) => fitSight(fitRoom(
    u.kind === 'wide' ? rise(frameShot('wide', names.map((w) => pt(w, s)), { side: wideSide(s), fov: fovOf(lens.wide) }))
      : u.kind === 'two' ? two(u, s)
        : u.kind === 'over' ? frameShot('over', [pt(u.on[0], s), pt(u.on[1], s)], { side: overSide(u.on[0], u.on[1], s), fov: fovOf(lens.over) })
          : single(u.on[0], size, s, u.close), rooms), sight);
  const nameOf = (u) => (u.kind === 'wide' ? 'the wide' : u.kind === 'two' ? 'the two' : u.kind === 'over' ? `over on ${u.on[0]}` : u.kind === 'push' ? `push on ${u.on[0]}` : `${u.size} on ${u.on[0]}`);
  // ─── the setups keyed where their shots are ──────────────────────────────────────────────────────────────────────
  const cams = new Map(), shots = [], g = grain ?? card.grain ?? null;
  const camOf = (id, name) => { if (!cams.has(id)) cams.set(id, { id, name, type: 'two_node', film_mm: FILM, path: 'linear', keys: [], ...(card.shake ? { shake: readShake({ style: card.shake, amount: card.amount ?? 1, seed: id }).shake } : {}) }); return cams.get(id); };
  // (a single's keys say whom they frame, so a frame read takes the actor from the key, not from where the camera looks)
  let about = null;
  const key = (f, t, ease) => ({ t: r3(t), pos: f.pos, poi: f.poi, focal_mm: focalOf(f.fov), ...(ease ? { ease } : {}), ...(about ? { about } : {}) });
  const timeOf = (t0, t1, isLast) => (S.time ?? []).flatMap((m) => {
    if (m.at !== undefined) return m.at >= t0 && (m.at < t1 || (isLast && m.at <= t1)) ? [m] : [];
    const a = Math.max(t0, m.span[0]), b = Math.min(t1, m.span[1]);
    return b > a ? [{ span: [r3(a), r3(b)], speed: m.speed }] : [];
  });
  const shot = (name, camera, t0, t1, isLast) => { const time = timeOf(t0, t1, isLast); shots.push({ name, camera, span: [r3(t0), r3(t1)], ...(time.length ? { time } : {}), ...(g > 1 ? { grain: g } : {}) }); };
  let prev = null;
  cuts.forEach((c, i) => {
    const t0 = r3(c.t), t1 = r3(cuts[i + 1]?.t ?? S.seconds), isLast = i === cuts.length - 1, u = c.setup;
    about = u.kind === 'single' || u.kind === 'push' ? `actor:${u.on[0]}` : null;
    const label = `${i + 1} ${u.kind === 'single' ? u.size : u.kind}${c.why ? `: ${c.why}` : ''}`;
    const a = u.kind === 'push' ? frame(u, t0, u.sizes[0]) : frame(u, t0), b = u.kind === 'push' ? frame(u, t1, u.sizes[1]) : frame(u, t1);
    const cam = camOf(idOf(u), card.oner ? 'the long take' : nameOf(u)), end = r3(Math.max(t0 + 0.001, t1 - 0.001));
    if (card.oner && prev) {
      // the glide: from where the camera was to the new framing, a shot of its own, then the framing held
      const arrive = r3(Math.min(t1 - 0.002, t0 + Math.min(card.glide ?? 1.2, (t1 - t0) / 2)));
      // (the glide's two keys say so, shoot/frame.js reads no composition between them: the camera is on its way)
      const glide = (k) => ({ ...k, framing: { move: 'glide' } }), from = cam.keys.at(-1);
      cam.keys.push(glide({ ...from, t: t0 }), glide(key(frame(u, arrive), arrive, 'easy_ease')), key(b, end));
      shot(`${label} (glide)`, cam.id, t0, arrive, false);
      shot(label, cam.id, arrive, t1, isLast);
    } else {
      cam.keys.push(key(a, t0, u.kind === 'push' || card.oner ? 'easy_ease' : null));
      // (a single on someone who walks is keyed through its shot, every RIDE seconds, so it keeps them framed)
      const walking = u.kind === 'single' && S.actors[u.on[0]]?.walks?.some((x) => x.start < t1 && x.end > t0);
      if (walking) for (let t = t0 + RIDE; t < end - RIDE / 2; t += RIDE) cam.keys.push(key(frame(u, t), t));
      cam.keys.push(key(b, end, u.kind === 'push' ? 'easy_ease' : null));
      shot(label, cam.id, t0, t1, isLast);
    }
    prev = u;
  });
  return { fps: 24, style: card.id, cameras: [...cams.values()], shots };
}

/** The classical coverage: the cuts as cutsOf makes them, a camera a setup */
function coverClassical(S, { grain = null, rooms = null, sight = null } = {}) {
  const { names, kept, pt, heading, wideSide, overSide, closeSide } = cutsOf(S);
  // ─── the setups: one camera each, keyed where its shots are ───────────────────────────────────────────────────────
  const cams = new Map(), shots = [];
  kept.forEach((c, i) => {
    const t0 = r3(c.t), t1 = r3(kept[i + 1]?.t ?? S.seconds), mid = (t0 + t1) / 2;
    const id = c.frame === 'wide' ? 'wide' : `${c.frame}-${c.on[0]}`;
    const at = (s) => fitSight(fitRoom(c.frame === 'over' ? frameShot('over', [pt(c.on[0], s), pt(c.on[1], s)], { side: overSide(c.on[0], c.on[1], s) })
      : c.frame === 'close' ? frameShot('close', [pt(c.on[0], s)], { heading: heading(c.on[0], s), side: closeSide(c.on[0], s), lookH: CLOSE_LOOK })
        : frameShot('wide', names.map((w) => pt(w, s)), { side: wideSide(s) }), rooms), sight);
    // (a wide over a cross keeps everyone in frame from where it starts to where it ends; another holds where it cut)
    const a = at(t0), b = c.frame === 'wide' ? at(t1) : a;
    const cam = cams.get(id) ?? { id, name: c.frame === 'wide' ? 'the wide' : `${c.frame} on ${c.on[0]}`, type: 'two_node', film_mm: FILM, path: 'linear', keys: [] };
    cam.keys.push({ t: t0, pos: a.pos, poi: a.poi, focal_mm: focalOf(a.fov) }, { t: r3(Math.max(t0 + 0.001, t1 - 0.001)), pos: b.pos, poi: b.poi, focal_mm: focalOf(b.fov) });
    cams.set(id, cam);
    const last = i === kept.length - 1, time = (S.time ?? []).flatMap((m) => {
      if (m.at !== undefined) return m.at >= t0 && (m.at < t1 || (last && m.at <= t1)) ? [m] : [];
      const a = Math.max(t0, m.span[0]), b = Math.min(t1, m.span[1]);
      return b > a ? [{ span: [r3(a), r3(b)], speed: m.speed }] : [];
    });
    shots.push({ name: `${i + 1} ${c.frame}${c.why ? `: ${c.why}` : ''}`, camera: id, span: [t0, t1], ...(time.length ? { time } : {}), ...(grain > 1 ? { grain } : {}) });
    void mid;
  });
  return { fps: 24, cameras: [...cams.values()], shots };
}

/** whom a line is spoken to (scene.js's rule: the next line's speaker, else the last's, else the first other) */
function addresseeOf(S, T) {
  const i = S.turns.indexOf(T), nx = S.turns.slice(i + 1).find((x) => x.who !== T.who), pv = S.turns.slice(0, i).reverse().find((x) => x.who !== T.who);
  return nx?.who ?? pv?.who ?? Object.keys(S.actors).find((w) => w !== T.who);
}
