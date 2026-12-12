// Street-name blades are static city faces, not a renderer feature or a traffic control.
import { triangulateRings } from '../polygonizer/triangulate.js';
import { SIGN_CAP_HEIGHT, SIGN_GLYPHS, SIGN_SPACE } from './street-sign-outlines.js';

const KEYS = new Set(['mode', 'at', 'radius', 'limit']);
const STEMS = ['ASH', 'BAY', 'BIRCH', 'CEDAR', 'DOCK', 'ELM', 'FIR', 'GROVE', 'HARBOR', 'IVY', 'JUNIPER', 'LAKE', 'MAPLE', 'MILL', 'OAK', 'PINE', 'QUAY', 'REED', 'SALT', 'SHORE', 'UNION', 'WATER', 'WILLOW'];
const GROUP = 'city:street-sign';
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ordered = (a, b) => a - b;
const inside = (r, x, y, pad = 0) => x >= r.x0 + pad && x <= r.x1 - pad && y >= r.y0 + pad && y <= r.y1 - pad;
const bounds = (b) => ({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.d });

export function readStreetSigns(value) {
  if (value === undefined || value === false) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !KEYS.has(k))) {
    throw new Error('city: streetSigns must be false or { mode?, at, radius, limit? }');
  }
  const { mode = 'generated', at, radius, limit = 6 } = value;
  if (!['generated', 'numeric'].includes(mode) || !Array.isArray(at) || at.length !== 2 || !at.every(Number.isFinite) ||
      !Number.isFinite(radius) || radius <= 0 || !Number.isInteger(limit) || limit < 1 || limit > 12) {
    throw new Error('city: streetSigns needs mode generated or numeric, a finite [x,y] focus, positive radius and limit 1–12');
  }
  return { mode, at: [...at], radius, limit };
}

// Work from carriageways, not blocks or the furniture grid. Diagonals, T junctions and
// board edges are left alone until they have their own placement rule.
export function planSignCrossings(streets, frame) {
  const v = [], h = [];
  for (const s of streets) for (let i = 1; i < s.pts.length; i++) {
    const [a, b] = [s.pts[i - 1], s.pts[i]];
    const axis = a[0] === b[0] && a[1] !== b[1] ? 0 : a[1] === b[1] && a[0] !== b[0] ? 1 : -1;
    if (axis < 0 || s.source === 'edge') continue;
    const range = [a[1 - axis], b[1 - axis]].sort(ordered);
    (axis ? h : v).push({ at: a[axis], range, road: s.road, walk: s.walk });
  }
  const out = new Map();
  for (const X of v) for (const Y of h) {
    const x = X.at, y = Y.at, wx = X.road / 2, wy = Y.road / 2, dx = wx + X.walk, dy = wy + Y.walk;
    if (y - dy < X.range[0] || y + dy > X.range[1] || x - dx < Y.range[0] || x + dx > Y.range[1] ||
        x - dx < 0 || y - dy < 0 || x + dx > frame.W || y + dy > frame.D) continue;
    out.set(`${x},${y}`, { x, y, wx, wy, walkX: X.walk, walkY: Y.walk });
  }
  return [...out.values()];
}

export function fractalSignCrossings(grounds, ribbons, scale, boxes, metro) {
  // Legacy major junctions draw four road ribbons stopping at an explicit pavement patch.
  // Require all four ends, so clipped streets beside anchors don't acquire false crossings.
  const patches = grounds.filter(g => g.kind === 'junction');
  const straight = ribbons.filter(r => r.path.length > 1 && r.z0 < 0.04 * scale && r.width > scale)
    .map(r => [r.path[0], r.path.at(-1), r.width]);
  const tol = 0.002 * scale;
  const poles = boxes.filter(b => b.kind === 'street-sign' && b.z0 === 0);
  const blades = boxes.filter(b => b.kind === 'street-sign' && b.z0 > 0);
  const existingAt = (x, y) => {
    const pole = poles.find(b => Math.abs(b.x - x) < tol && Math.abs(b.y - y) < tol);
    const blade = pole && blades.find(b => Math.abs(b.x + b.w / 2 - x) < tol && Math.abs(b.y + b.d / 2 - y) < tol);
    return blade ? [{ x, y, replace: [pole, blade] }] : [];
  };
  return patches.flatMap(g => {
    const wx = g.w / 2, wy = g.d / 2, x = g.x + wx, y = g.y + wy;
    const reaches = (axis, sign, curb, width, cross) =>
      straight.some(([a, b, w]) => Math.abs(w - width) < tol && Math.abs(a[1 - axis] - cross) < tol &&
        Math.abs(b[1 - axis] - cross) < tol && Math.min(Math.abs(a[axis] - curb), Math.abs(b[axis] - curb)) < tol &&
        Math.max((a[axis] - curb) * sign, (b[axis] - curb) * sign) > 0.5 * scale);
    const o = metro ? wx + 0.35 * scale : scale;
    const existing = [...existingAt(x + o, y - o), ...existingAt(x - o, y + o)];
    return [-1, 1].every(s => reaches(0, s, x + s * wx, g.d, y) && reaches(1, s, y + s * wy, g.w, x))
      ? [{ x, y, wx, wy, walkX: scale, walkY: scale, existing }] : [];
  });
}

function labels(crossings, axis, seed, mode) {
  const lines = [...new Set(crossings.map(c => c[axis]))].sort(ordered);
  const suffix = axis === 'x' ? 'AVE' : 'ST';
  // A seeded rotation gives each grid its own vocabulary without consuming city dice.
  const offset = ((Math.imul((seed ?? 1) | 0, 2654435761) + (axis === 'x' ? 7 : 0)) >>> 0) % STEMS.length;
  return new Map(lines.map((n, i) => [n, mode === 'generated' && i < STEMS.length
    ? `${STEMS[(i + offset) % STEMS.length]} ${suffix}` : `${i + 1} ${suffix}`]));
}

/** Positions and clearance are in the calling plan's units. m converts metres into those units. */
export function placeStreetSigns(crossings, spec, { seed, m = 1, boxes = [], support, crop } = {}) {
  if (!spec) return [];
  const namedX = labels(crossings, 'x', seed, spec.mode), namedY = labels(crossings, 'y', seed, spec.mode);
  const solid = boxes.filter(b => b.z0 < 2.9 * m && b.z1 > 0.03 * m).map(b => ({ ...bounds(b), box: b }));
  const near = crossings.map(c => ({ c, d: Math.hypot(c.x - spec.at[0], c.y - spec.at[1]) }))
    .filter(({ d }) => d <= spec.radius).sort((a, b) => a.d - b.d || a.c.x - b.c.x || a.c.y - b.c.y);
  const out = [];
  for (const { c } of near) {
    if (out.length >= spec.limit) break;
    const xRoad = namedY.get(c.y), yRoad = namedX.get(c.x);
    if (c.existing?.length) {
      // Use the same corners, with a small move along the verge if the old kit
      // overlapped a signal or lamp. Don't add a second pole at that crossing.
      for (const p of c.existing) {
        if (out.length >= spec.limit) break;
        const sx = Math.sign(p.x - c.x), sy = Math.sign(p.y - c.y);
        for (const [dx, dy] of [[0, 0], [0.85, 0.85], [1.25, 0], [0, 1.25], [1.25, 1.25]]) {
          const x = p.x + sx * dx * m, y = p.y + sy * dy * m, z = support?.(x, y);
          if (!Number.isFinite(z) || solid.some(r => !p.replace.includes(r.box) && inside(r, x, y, -0.43 * m))) continue;
          out.push({ x, y, z, xRoad, yRoad, replace: p.replace });
          break;
        }
      }
      continue;
    }
    if (Math.min(c.walkX, c.walkY) < 1.15 * m) continue;
    // Try the curb corners in a stable order. A narrow pole is near the curb, not in
    // the middle of the sidewalk; the blade overhang is above pedestrian headroom.
    for (const [sx, sy] of CORNERS) {
      const x = c.x + sx * (c.wx + 0.56 * m), y = c.y + sy * (c.wy + 0.56 * m);
      const z = support ? support(x, y) : 0.03;
      if (!Number.isFinite(z) || (crop && !inside(crop, x, y, 0.75 * m)) ||
          solid.some(r => inside(r, x, y, -0.28 * m)) ||
          out.some(p => Math.hypot(p.x - x, p.y - y) < 2 * m)) continue;
      out.push({ x, y, z, xRoad, yRoad });
      break;
    }
  }
  return out;
}

export function sidewalkSupport(grounds, m) {
  const walks = grounds.filter(g => g.kind === 'sidewalk').map(g => ({ ...bounds(g), z: g.z ?? 0 }));
  const cuts = grounds.filter(g => g.kind === 'curb-cut').map(bounds);
  return (x, y) => cuts.some(r => inside(r, x, y, -0.12 * m)) ? undefined :
    walks.find(r => inside(r, x, y, 0.045 * m))?.z;
}

// Only the small uppercase/digit character set ships. Lay it out by true
// advances and tessellate each glyph once, keeping counters like O and 8 open.
const signGlyphMesh = new Map();
const TRACKING = 0.04;
function signInk(label, width, height, base) {
  const placed = [];
  let advance = 0;
  for (const ch of label) {
    const glyph = SIGN_GLYPHS[ch];
    if (glyph) {
      if (!signGlyphMesh.has(ch)) signGlyphMesh.set(ch, triangulateRings(glyph[1]));
      placed.push({ x: advance, triangles: signGlyphMesh.get(ch) });
    }
    advance += (glyph?.[0] ?? SIGN_SPACE) + TRACKING;
  }
  const run = Math.max(0, advance - TRACKING);
  const em = Math.min(0.145 / SIGN_CAP_HEIGHT, (width - 0.17) / (run || 1));
  const baseline = base + (height - SIGN_CAP_HEIGHT * em) / 2;
  return placed.flatMap(({ x, triangles }) => triangles.map(tri =>
    tri.map(([u, v]) => [(u + x - run / 2) * em, v * em + baseline])));
}

export function streetSignFaces(signs, m = 1) {
  const out = [];
  for (const { x, y, z, xRoad, yRoad } of signs) {
    const face = (corners, fill) => out.push({ corners: corners.map(([u, v, h]) => [x + u * m, y + v * m, z + h * m]), fill, group: GROUP });
    const box = (a, b, c, d, lo, hi, tint, dark = tint, top = tint) => {
      face([[a,b,lo],[c,b,lo],[c,b,hi],[a,b,hi]], tint);
      face([[c,b,lo],[c,d,lo],[c,d,hi],[c,b,hi]], dark);
      face([[c,d,lo],[a,d,lo],[a,d,hi],[c,d,hi]], tint);
      face([[a,d,lo],[a,b,lo],[a,b,hi],[a,d,hi]], dark);
      face([[a,b,hi],[c,b,hi],[c,d,hi],[a,d,hi]], top);
      face([[a,d,lo],[c,d,lo],[c,b,lo],[a,b,lo]], dark);
    };
    box(-0.065, -0.065, 0.065, 0.065, -0.01, 0.11, '#777f7d', '#616c6b', '#949d98');
    box(-0.037, -0.037, 0.037, 0.037, 0.10, 2.16, '#8b9291', '#626b6a', '#a9afac');
    // The blade stack carries a narrower spine, behind both reading surfaces.
    box(-0.016, -0.016, 0.016, 0.016, 2.16, 2.78, '#8b9291', '#626b6a', '#a9afac');
    for (const [axis, label, base] of [[0, xRoad, 2.19], [1, yRoad, 2.49]]) {
      const width = Math.max(0.84, label.length * 0.107 + 0.24), h = 0.235, t = 0.023;
      if (axis) box(-t, -width / 2, t, width / 2, base, base + h, '#295446', '#365f50');
      else box(-width / 2, -t, width / 2, t, base, base + h, '#365f50', '#295446');
      const ink = signInk(label, width, h, base);
      for (const side of [-1, 1]) {
        // A different winding AND reading direction on the reverse face.
        const p = (u, v, lift) => axis ? [side * lift, side * u, v] : [-side * u, side * lift, v];
        const rect = (a, b, c, d, fill, lift) => face([p(a,b,lift),p(c,b,lift),p(c,d,lift),p(a,d,lift)], fill);
        const trim = '#a6b7a2', w = width / 2 - 0.025;
        rect(-w, base + 0.024, w, base + 0.031, trim, t + 0.003);
        rect(-w, base + h - 0.031, w, base + h - 0.024, trim, t + 0.003);
        for (const u of [-w, w - 0.007]) rect(u, base + 0.031, u + 0.007, base + h - 0.031, trim, t + 0.003);
        for (const tri of ink) face(tri.map(([u, v]) => p(u, v, t + 0.003)), '#f2ecda');
      }
    }
  }
  return out;
}
