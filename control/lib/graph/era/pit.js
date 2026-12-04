/**
 * THE PIT — a room made a fighting pit (a room's plot `pit`: era/stage.js): a colosseum cut in the rock. A floor of sand,
 * round, its stone kerb at its edge; round it a drum of stone TIERS stepping up and out to the walls (round however square
 * the room, its corners filled at the top tier's height), a colonnade on the top tier; a ring of BRAZIERS on the first
 * tier, the room's key, their flames live; a PASSAGE cut through the tiers from each doorway down to the sand, so the way
 * in still reaches the fight; and a room's focus may be its GATE (`focus: 'gate'`): an arched gate in the far tiers, its
 * portcullis raised, the dark behind it.
 *
 *   plot.<room>.pit  { r?, rows?, rise?, step?, braziers?, colonnade?, sand?, stone? }
 *                    r         the sand's radius (metres; the room's least half less its tiers, by default)
 *                    rows      the tiers (2–8), rise each one's height, step each one's depth
 *                    braziers  how many stand on the first tier (0–16), their light the room's key
 *                    colonnade true: a ring of columns and a beam on the top tier
 *                    sand      its colour ('#rrggbb'); stone the tiers' tint ('#rrggbb')
 *
 *   PIT              the defaults
 *   readPit(v, at)   → the pit's words checked (throws naming the fault)
 *   pitRadius(w, d, words) → the sand's radius in a room so wide and deep: where a fight laid in it keeps to
 *   pitOf(plan)      → { faces, colliders, braziers, rooms } for every room whose plot asks for a pit: its faces lit with
 *                      the room's (laid before the bake), its colliders (the tiers solid to walk into: each kept riser's
 *                      chord, and each passage's sides), its braziers (lights, fixture 'brazier', and their fire, each
 *                      keeping its own warm hue in a toned room: form/room-light.js `ownHue`)
 *
 * Its surfaces take the room's own groups (its tiers, kerb and colonnade its walls' stone, its sand the floor, its
 * rakes and stains the floor's marks), so a toned room colours them as it colours its own.
 *
 * Pure: the plan in, faces out; the angles a pit's segments take its own, no dice.
 */
import { P, r5, hexRgb } from './geom.js';

export const PIT = Object.freeze({ rows: 5, rise: 1.1, step: 1.25, braziers: 8, colonnade: true, sand: '#c9b089', stone: '#6a625c', segments: 64, passage: 4.4 });
const no = (m) => { throw new Error(`stage: ${m}`); };
const num = (v, lo, hi) => v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi);
const hex = (v) => v === undefined || (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v));

/** The pit's words checked (see the header). */
export function readPit(v, at) {
  const O = v === true ? {} : v;
  if (!O || typeof O !== 'object' || Array.isArray(O)) no(`${at} is true or { r?, rows?, rise?, step?, braziers?, colonnade?, sand?, stone? }`);
  for (const k of Object.keys(O)) if (!['r', 'rows', 'rise', 'step', 'braziers', 'colonnade', 'sand', 'stone'].includes(k)) no(`${at}.${k}: a pit takes r, rows, rise, step, braziers, colonnade, sand and stone`);
  if (!num(O.r, 4, 30)) no(`${at}.r: the sand's radius, 4–30 metres`);
  if (!(O.rows === undefined || (Number.isInteger(O.rows) && O.rows >= 2 && O.rows <= 8))) no(`${at}.rows: the tiers, 2–8`);
  if (!num(O.rise, 0.4, 2)) no(`${at}.rise: a tier's height, 0.4–2 metres`);
  if (!num(O.step, 0.6, 3)) no(`${at}.step: a tier's depth, 0.6–3 metres`);
  if (!(O.braziers === undefined || (Number.isInteger(O.braziers) && O.braziers >= 0 && O.braziers <= 16))) no(`${at}.braziers: 0–16`);
  if (!(O.colonnade === undefined || typeof O.colonnade === 'boolean')) no(`${at}.colonnade: true or false`);
  if (!hex(O.sand) || !hex(O.stone)) no(`${at}: sand and stone are colours, '#rrggbb'`);
  return O;
}

/** The sand's radius in a room of width `w` and depth `d` under a pit's words (its own `r`, else the room's least half less
 *  its tiers): what a fight laid in it keeps to (gameworld/tasks.js) */
export function pitRadius(w, d, words = {}) {
  const Pt = { ...PIT, ...(words === true ? {} : words) };
  return Pt.r ?? Math.max(4, Math.min(w, d) / 2 - Pt.rows * Pt.step - 0.5);
}

// a face of four (or three) corners, textured as the room's own surfaces are, its uv the plane it lies in
function quad(out, pts, n, surf, uvOf) {
  out.push({ corners: pts.map((p) => P(p)), normal: n.map(r5), outNormal: n.map(r5), texture: surf.key, textureLit: !!surf.key, uv: pts.map((p) => uvOf(p).map(r5)), tint: surf.tint, group: surf.group });
}

/** The pit of one room (see the header). */
function pitOfRoom(plan, r, O, focusGate) {
  const Pt = { ...PIT, ...O }, faces = [], colliders = [], braziers = [];
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, hx = (r.x1 - r.x0) / 2, hy = (r.y1 - r.y0) / 2, z0 = r.z0 ?? 0;
  const R0 = pitRadius(2 * hx, 2 * hy, O), n = Pt.segments, rows = Pt.rows, rise = Pt.rise, step = Pt.step;
  const lin = (h) => hexRgb(h).map((v) => r5(v));
  const trimT = plan.kit.tiles.trim, floorT = plan.kit.tiles.floor;
  const stone = { key: trimT && (trimT.family ? `${trimT.family}-a` : trimT.key), scale: (trimT && trimT.scale) || 1.6, tint: lin(Pt.stone), group: 'stage:wall' };
  const sand = { key: floorT && (floorT.family ? `${floorT.family}-a` : floorT.key), scale: (floorT && floorT.scale) || 2, tint: lin(Pt.sand), group: 'stage:floor' };
  const ang = (j) => (2 * Math.PI * j) / n, dir = (j) => [Math.cos(ang(j)), Math.sin(ang(j))];
  // (a ray from the middle to the room's walls: where the top tier meets them)
  const toWall = (j) => { const [dx, dy] = dir(j), t = Math.min(dx ? hx / Math.abs(dx) : Infinity, dy ? hy / Math.abs(dy) : Infinity); return t; };
  const at = (j, rad, z) => { const [dx, dy] = dir(j); return [cx + dx * rad, cy + dy * rad, z0 + z]; };
  // THE PASSAGES: from each doorway into the room (its way in and its ways on) straight to the middle, and from the far
  // side to its gate; a segment whose middle lies within half the passage's width of a passage's line, on its side, is cut
  const doors = plan.links.filter((L) => L.to === r.id || L.from === r.id).map((L) => {
    const mid = (L.lo + L.hi) / 2, p = L.wall.endsWith('y') ? [mid, L.at] : [L.at, mid];
    const d = [p[0] - cx, p[1] - cy], l = Math.hypot(d[0], d[1]) || 1;
    return { u: [d[0] / l, d[1] / l], inn: L.to === r.id };
  });
  const inn = doors.find((d) => d.inn) || doors[0] || { u: [0, -1] };
  const gate = focusGate ? { u: [-inn.u[0], -inn.u[1]], gate: true } : null;
  const ways = [...doors, ...(gate ? [gate] : [])], W = Pt.passage;
  const cut = (j, rad) => { const a = (ang(j) + ang(j + 1)) / 2, m = [Math.cos(a) * rad, Math.sin(a) * rad]; return ways.some((w) => m[0] * w.u[0] + m[1] * w.u[1] > 0 && Math.abs(m[0] * w.u[1] - m[1] * w.u[0]) < W / 2); };
  const uvH = (p) => [(p[0] + p[1]) / stone.scale, p[2] / stone.scale], uvTop = (p) => [p[0] / stone.scale, p[1] / stone.scale];
  // THE TIERS: each a ring of steps, its top and its riser; the last carried out to the walls; a cut segment's neighbours
  // closed with a side down to the floor
  for (let k = 1; k <= rows; k++) {
    const ri = R0 + (k - 1) * step, ro = R0 + k * step, z = k * rise, last = k === rows;
    for (let j = 0; j < n; j++) {
      const mid = (ri + ro) / 2;
      if (cut(j, mid)) continue;
      const outer = (jj) => (last ? toWall(jj) : ro);
      quad(faces, [at(j, ri, z), at(j + 1, ri, z), at(j + 1, outer(j + 1), z), at(j, outer(j), z)], [0, 0, 1], stone, uvTop);
      const nin = [-(Math.cos(ang(j)) + Math.cos(ang(j + 1))) / 2, -(Math.sin(ang(j)) + Math.sin(ang(j + 1))) / 2, 0], nl = Math.hypot(nin[0], nin[1]);
      quad(faces, [at(j, ri, z - rise), at(j + 1, ri, z - rise), at(j + 1, ri, z), at(j, ri, z)], [nin[0] / nl, nin[1] / nl, 0], stone, uvH);
      // (a passage's side: where the next segment or the one before is cut, a face down the radial edge to the floor)
      for (const [jj, sg] of [[j + 1, 1], [j, -1]]) {
        if (!cut(jj === j + 1 ? j + 1 : j - 1, mid)) continue;
        const tn = [-Math.sin(ang(jj)) * sg, Math.cos(ang(jj)) * sg, 0];
        quad(faces, [at(jj, ri, 0), at(jj, outer(jj), 0), at(jj, outer(jj), z), at(jj, ri, z)], tn, stone, uvH);
        // (and solid: the side of the passage a wall to walk along)
        const a = at(jj, ri, 0), b = at(jj, outer(jj), 0);
        colliders.push({ min: [r5(Math.min(a[0], b[0]) - 0.15), r5(Math.min(a[1], b[1]) - 0.15), z0], max: [r5(Math.max(a[0], b[0]) + 0.15), r5(Math.max(a[1], b[1]) + 0.15), r5(z0 + z)], of: `pit:${r.id}` });
      }
      // (solid: the first riser's chord, the whole drum behind it out of the fight)
      if (k === 1) { const a = at(j, ri, 0), b = at(j + 1, ri, 0); colliders.push({ min: [r5(Math.min(a[0], b[0]) - 0.15), r5(Math.min(a[1], b[1]) - 0.15), z0], max: [r5(Math.max(a[0], b[0]) + 0.15), r5(Math.max(a[1], b[1]) + 0.15), r5(z0 + rows * rise)], of: `pit:${r.id}` }); }
    }
  }
  // THE SAND: a disc at the floor, raked in three rings a shade darker, a few dark stains where blood soaked it; its kerb
  const ring = (rad, zz) => Array.from({ length: n }, (_, j) => at(j, rad, zz));
  const disc = ring(R0, 0.02);
  for (let j = 0; j < n; j++) quad(faces, [[cx, cy, z0 + 0.02], disc[j], disc[(j + 1) % n]], [0, 0, 1], sand, uvTop);
  const raked = { ...sand, tint: sand.tint.map((v) => r5(v * 0.82)), group: 'stage:crack' };
  for (const f of [0.32, 0.56, 0.8]) { const a = ring(R0 * f, 0.026), b = ring(R0 * f + 0.14, 0.026); for (let j = 0; j < n; j++) quad(faces, [a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]], [0, 0, 1], raked, uvTop); }
  const stain = { ...sand, tint: lin('#3a2620'), group: 'stage:earth' };
  for (const [fr, fa, sz] of [[0.2, 0.7, 1.1], [0.45, 2.9, 0.8], [0.62, 4.6, 1.3], [0.35, 5.6, 0.7]]) {
    const sx = cx + Math.cos(fa) * R0 * fr, sy = cy + Math.sin(fa) * R0 * fr, m = 9;
    const pts = Array.from({ length: m }, (_, q) => { const t = (2 * Math.PI * q) / m, w = sz * (0.7 + 0.3 * Math.sin(q * 2.3 + fa)); return [sx + Math.cos(t) * w, sy + Math.sin(t) * w * 0.7, z0 + 0.03]; });
    for (let q = 0; q < m; q++) quad(faces, [[sx, sy, z0 + 0.03], pts[q], pts[(q + 1) % m]], [0, 0, 1], stain, uvTop);
  }
  // (the kerb: a low ring of dressed stone at the sand's edge)
  for (let j = 0; j < n; j++) {
    if (cut(j, R0 - 0.2)) continue;
    const a = R0 - 0.45, b = R0, h = 0.28;
    quad(faces, [at(j, a, h), at(j + 1, a, h), at(j + 1, b, h), at(j, b, h)], [0, 0, 1], { ...stone, group: 'stage:wall' }, uvTop);
    const nin = [-Math.cos((ang(j) + ang(j + 1)) / 2), -Math.sin((ang(j) + ang(j + 1)) / 2), 0];
    quad(faces, [at(j, a, 0), at(j + 1, a, 0), at(j + 1, a, h), at(j, a, h)], nin, { ...stone, group: 'stage:wall' }, uvH);
  }
  // THE BRAZIERS: on the first tier, evenly round, none in a passage; each a stone pedestal and its fire, the room's key
  const nb = Pt.braziers, zb = rise;
  for (let q = 0; q < nb; q++) {
    const a = (2 * Math.PI * (q + 0.5)) / nb, j = Math.round((a / (2 * Math.PI)) * n) % n;
    if (cut(j, R0 + step / 2) || cut((j + n - 1) % n, R0 + step / 2)) continue;
    const pr = R0 + step * 0.5, px = cx + Math.cos(a) * pr, py = cy + Math.sin(a) * pr, w = 0.36, ph = 0.8;
    const ped = { ...stone, group: 'stage:wall' }, uvB = uvH;
    for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ux = -ny, uy = nx, c0 = [px + nx * w, py + ny * w];
      quad(faces, [[c0[0] - ux * w, c0[1] - uy * w, z0 + zb], [c0[0] + ux * w, c0[1] + uy * w, z0 + zb], [c0[0] + ux * w, c0[1] + uy * w, z0 + zb + ph], [c0[0] - ux * w, c0[1] - uy * w, z0 + zb + ph]], [nx, ny, 0], ped, uvB);
    }
    quad(faces, [[px - w, py - w, z0 + zb + ph], [px + w, py - w, z0 + zb + ph], [px + w, py + w, z0 + zb + ph], [px - w, py + w, z0 + zb + ph]], [0, 0, 1], ped, uvTop);
    braziers.push({ at: P([px, py, z0 + zb + ph + 0.22]), n: [r5(-Math.cos(a)), r5(-Math.sin(a)), 0], color: '#ff8a3c', intensity: 6, radius: r5(R0 * 1.9), fixture: 'brazier', size: 0.9, ownHue: true });
  }
  // THE COLONNADE: columns round the top tier, a beam on them
  if (Pt.colonnade) {
    const zt = rows * rise, rc = R0 + (rows - 0.5) * step, ch = Math.min(4.2, Math.max(2.4, (r.h ?? 10) - zt - 1.5)), cw = 0.32, col = { ...stone, group: 'stage:wall' };
    for (let j = 0; j < n; j += 4) {
      if (cut(j, rc)) continue;
      const [dx, dy] = dir(j), px = cx + dx * rc, py = cy + dy * rc;
      for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ux = -ny, uy = nx, c0 = [px + nx * cw, py + ny * cw]; quad(faces, [[c0[0] - ux * cw, c0[1] - uy * cw, z0 + zt], [c0[0] + ux * cw, c0[1] + uy * cw, z0 + zt], [c0[0] + ux * cw, c0[1] + uy * cw, z0 + zt + ch], [c0[0] - ux * cw, c0[1] - uy * cw, z0 + zt + ch]], [nx, ny, 0], col, uvH); }
    }
    for (let j = 0; j < n; j++) {
      if (cut(j, rc)) continue;
      const a = rc - 0.4, b = rc + 0.4, zb0 = zt + ch, zb1 = zt + ch + 0.55;
      quad(faces, [at(j, a, zb0), at(j + 1, a, zb0), at(j + 1, a, zb1), at(j, a, zb1)], [-Math.cos(ang(j + 0.5)), -Math.sin(ang(j + 0.5)), 0], col, uvH);
      quad(faces, [at(j, a, zb1), at(j + 1, a, zb1), at(j + 1, b, zb1), at(j, b, zb1)], [0, 0, 1], col, uvTop);
      quad(faces, [at(j, a, zb0), at(j, b, zb0), at(j + 1, b, zb0), at(j + 1, a, zb0)], [0, 0, -1], col, uvTop);
    }
  }
  // THE GATE (focus 'gate'): at the sand's edge opposite the way in, two piers and a lintel, its portcullis raised (iron
  // bars hanging from the lintel to a little under it), and the dark of the passage behind it to the wall
  if (gate) {
    const u = gate.u, s = [-u[1], u[0]], gw = W / 2 - 0.2, gh = Math.min(rows * rise + 0.8, 6.2), pw = 0.7, base = [cx + u[0] * (R0 + 0.3), cy + u[1] * (R0 + 0.3)];
    const g = { ...stone, tint: lin('#4a4440'), group: 'stage:focus' }, iron = { key: null, scale: 1, tint: lin('#1c1a18'), group: 'stage:focus-iron' };
    const blk = (s0, s1, f0, f1, zA, zB, sf) => {
      const c = (sv, fv, zv) => [base[0] + s[0] * sv + u[0] * fv, base[1] + s[1] * sv + u[1] * fv, z0 + zv];
      quad(faces, [c(s0, f0, zA), c(s1, f0, zA), c(s1, f0, zB), c(s0, f0, zB)], [-u[0], -u[1], 0], sf, uvH);
      quad(faces, [c(s1, f0, zA), c(s1, f1, zA), c(s1, f1, zB), c(s1, f0, zB)], [s[0], s[1], 0], sf, uvH);
      quad(faces, [c(s0, f1, zA), c(s0, f0, zA), c(s0, f0, zB), c(s0, f1, zB)], [-s[0], -s[1], 0], sf, uvH);
      quad(faces, [c(s0, f0, zB), c(s1, f0, zB), c(s1, f1, zB), c(s0, f1, zB)], [0, 0, 1], sf, uvTop);
      quad(faces, [c(s0, f0, zA), c(s0, f1, zA), c(s1, f1, zA), c(s1, f0, zA)], [0, 0, -1], sf, uvTop);
    };
    for (const sg of [-1, 1]) blk(sg > 0 ? gw : -gw - pw, sg > 0 ? gw + pw : -gw, 0, 1.2, 0, gh, g);
    blk(-gw - pw - 0.3, gw + pw + 0.3, -0.1, 1.3, gh, gh + 0.9, g);
    // (the portcullis, raised: its bars hanging a metre under the lintel, a crossbar along their feet)
    for (let b = -gw + 0.3; b <= gw - 0.3 + 1e-6; b += 0.45) blk(b - 0.05, b + 0.05, 0.5, 0.6, gh - 1.1, gh, iron);
    blk(-gw, gw, 0.48, 0.62, gh - 1.15, gh - 1.0, iron);
    // (the dark behind: the passage's end a void, nothing lit in it)
    const far = toWall(Math.round(((Math.atan2(u[1], u[0]) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * n) % n) - 0.05, e = [cx + u[0] * far, cy + u[1] * far];
    faces.push({ corners: [[e[0] - s[0] * gw, e[1] - s[1] * gw, z0], [e[0] + s[0] * gw, e[1] + s[1] * gw, z0], [e[0] + s[0] * gw, e[1] + s[1] * gw, z0 + gh], [e[0] - s[0] * gw, e[1] - s[1] * gw, z0 + gh]].map((p) => P(p)), normal: [-u[0], -u[1], 0].map(r5), outNormal: [-u[0], -u[1], 0].map(r5), tint: [0.01, 0.01, 0.01], fill: '#030303', group: 'stage:focus-void' });
  }
  return { faces, colliders, braziers };
}

/** Every room's pit that its plot asks for (see the header). */
export function pitOf(plan) {
  const out = { faces: [], colliders: [], braziers: [], rooms: [] };
  for (const [id, R] of Object.entries(plan.plot || {})) {
    if (!R || !R.pit) continue;
    const r = plan.rooms.find((q) => q.id === id);
    if (!r) continue;
    const one = pitOfRoom(plan, r, R.pit === true ? {} : R.pit, R.focus === 'gate');
    out.faces.push(...one.faces); out.colliders.push(...one.colliders); out.braziers.push(...one.braziers); out.rooms.push(id);
  }
  return out;
}
