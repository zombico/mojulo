// A HUMAN SKULL, CONSTRUCTED — the shape the sand is seated on before a photograph corrects it.
//
// mojulo has animal skulls and human heads but no human skull, so this is one built the way the polygonizer builds
// anything: a signed field composed of a few named primitives (a braincase, a face block, cheekbones and their
// arches, brow, sockets and a nose opening cut away, two rows of teeth, a jaw), surface-netted into faces. It is a
// construction from proportions, not a scan and not anatomy to measure against: its job is to say roughly where bone
// is, which parts are the jaw, where the hollows are, and that left mirrors right.
//
//   node control/scripts/webgpu-geocube/skull.mjs <out-dir> [--cells 128]
//
// Writes <out-dir>/shape.bin and shape.json. Per triangle corner: place (3 floats), normal (3), openness (1: how
// much sky a point sees, low inside a socket). Per triangle: its part (0 cranium, 1 upper teeth, 2 jaw, 3 lower
// teeth). Metres, x to the skull's right, y out of the face, z up, the origin in the middle of the braincase.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { sphere, ellipsoid, capsule, sweepField, smoothUnion, smoothSubtract, union } from '../../lib/graph/polygonizer/field-terms.js';
import { surfaceNetFaces } from '../../lib/graph/polygonizer/field-mesh.js';

const args = process.argv.slice(2), OUT = resolve(args.find((a) => !a.startsWith('--')) || '.');
const CELLS = +(args[args.indexOf('--cells') + 1] || 128) || 128;

// the measures, in metres: the dials a fit could turn
export const SKULL = {
  brain: { c: [0, -0.012, 0.03], r: [0.071, 0.092, 0.067] },
  base: { c: [0, -0.022, -0.018], r: [0.06, 0.072, 0.04] },                  // the underside the braincase sits on
  face: { c: [0, 0.058, -0.048], r: [0.043, 0.036, 0.046] },
  brow: { half: 0.046, y: 0.074, z: 0.014, r: 0.012 },
  cheek: { c: [0.05, 0.056, -0.03], r: [0.022, 0.02, 0.017] },
  arch: { to: [0.069, -0.008, -0.03], r: 0.006 },
  socket: { c: [0.033, 0.08, -0.006], r: [0.021, 0.03, 0.018] },
  nose: { c: [0, 0.094, -0.047], r: [0.0125, 0.03, 0.016], top: { c: [0, 0.094, -0.031], r: [0.007, 0.03, 0.014] } },
  temple: { c: [0.077, 0.03, -0.014], r: [0.015, 0.03, 0.022] },
  mastoid: { c: [0.057, -0.032, -0.046], r: 0.014 },
  arcade: { y: 0.046, rx: 0.027, ry: 0.036, teeth: 14, span: 80 },          // the dental arch, from above
  upper: { z: [-0.084, -0.096], r: 0.0041 },
  lower: { z: [-0.099, -0.109], r: 0.0038 },
  jaw: { z: [-0.112, -0.129], r: 0.009, grow: 1.12, chin: 0.013, angle: [0.047, 0.002, -0.118], joint: [0.051, -0.006, -0.046], ramus: 0.008, front: [0.049, 0.024, -0.112], coronoid: [0.052, 0.022, -0.052] },
};

const S = SKULL, mx = (p) => [-p[0], p[1], p[2]], both = (f) => [f(1), f(-1)];
const arc = (grow, z, steps = 20, span = 92) => Array.from({ length: steps + 1 }, (_, i) => { const a = (-span + 2 * span * i / steps) * Math.PI / 180; return [S.arcade.rx * grow * Math.sin(a), S.arcade.y + S.arcade.ry * grow * Math.cos(a), z]; });
const teeth = (row, grow = 1) => Array.from({ length: S.arcade.teeth }, (_, i) => { const a = (-S.arcade.span + 2 * S.arcade.span * (i + 0.5) / S.arcade.teeth) * Math.PI / 180, x = S.arcade.rx * grow * Math.sin(a), y = S.arcade.y + S.arcade.ry * grow * Math.cos(a); return capsule({ a: [x, y, row.z[0]], b: [x, y, row.z[1]], radius: row.r * (Math.abs(a) > 0.9 ? 1.25 : 1) }); }).reduce((a, b) => union(a, b));
const side = (p, s) => (s > 0 ? p : mx(p));

let cranium = ellipsoid({ center: S.brain.c, radii: S.brain.r });
cranium = smoothUnion(cranium, ellipsoid({ center: S.base.c, radii: S.base.r }), 0.02);
cranium = smoothUnion(cranium, ellipsoid({ center: S.face.c, radii: S.face.r }), 0.022);
cranium = smoothUnion(cranium, capsule({ a: [-S.brow.half, S.brow.y, S.brow.z], b: [S.brow.half, S.brow.y, S.brow.z], radius: S.brow.r }), 0.016);
for (const s of [1, -1]) {
  cranium = smoothUnion(cranium, ellipsoid({ center: side(S.cheek.c, s), radii: S.cheek.r }), 0.012);
  cranium = smoothSubtract(cranium, ellipsoid({ center: side(S.temple.c, s), radii: S.temple.r }), 0.008);
  cranium = smoothUnion(cranium, capsule({ a: side(S.cheek.c, s), b: side(S.arch.to, s), radius: S.arch.r }), 0.004);
  cranium = smoothUnion(cranium, sphere({ center: side(S.mastoid.c, s), radius: S.mastoid.r }), 0.01);
  cranium = smoothSubtract(cranium, ellipsoid({ center: side(S.socket.c, s), radii: S.socket.r }), 0.005);
}
cranium = smoothSubtract(cranium, ellipsoid({ center: S.nose.c, radii: S.nose.r }), 0.004);
cranium = smoothSubtract(cranium, ellipsoid({ center: S.nose.top.c, radii: S.nose.top.r }), 0.004);
// the gum line the upper teeth stand in
cranium = smoothUnion(cranium, sweepField({ path: arc(1, -0.08), radius: 0.0075 }), 0.008);
const upper = teeth(S.upper);
let jaw = smoothUnion(sweepField({ path: arc(S.jaw.grow, S.jaw.z[0]), radius: S.jaw.r }), sweepField({ path: arc(S.jaw.grow, S.jaw.z[1]), radius: S.jaw.r }), 0.006);
jaw = smoothUnion(jaw, sweepField({ path: arc(S.jaw.grow, (S.jaw.z[0] + S.jaw.z[1]) / 2), radius: S.jaw.r }), 0.006);
jaw = smoothUnion(jaw, sphere({ center: [0, S.arcade.y + S.arcade.ry * S.jaw.grow + 0.002, S.jaw.z[1]], radius: S.jaw.chin }), 0.008);
for (const s of [1, -1]) {
  const end = arc(S.jaw.grow, (S.jaw.z[0] + S.jaw.z[1]) / 2)[s > 0 ? 20 : 0];
  jaw = smoothUnion(jaw, capsule({ a: end, b: side(S.jaw.angle, s), radius: S.jaw.r + 0.003 }), 0.006);
  jaw = smoothUnion(jaw, capsule({ a: side(S.jaw.angle, s), b: side(S.jaw.joint, s), radius: S.jaw.ramus }), 0.008);
  // the ramus is a plate, not a rod: a second edge up its front, and the two joined
  jaw = smoothUnion(jaw, capsule({ a: side(S.jaw.front, s), b: side(S.jaw.coronoid, s), radius: S.jaw.ramus * 0.8 }), 0.02);
}
const lower = teeth(S.lower, 0.97);
const PARTS = [cranium, upper, jaw, lower];
const whole = union(smoothUnion(cranium, upper, 0.0015), smoothUnion(jaw, lower, 0.0015));
const d = (p) => whole.d(p);

const bounds = { min: { x: -0.095, y: -0.115, z: -0.145 }, max: { x: 0.095, y: 0.115, z: 0.11 } };
const t0 = Date.now(), faces = surfaceNetFaces(d, bounds, { cells: CELLS });
const E = 0.0006, grad = (p) => { const g = [d({ x: p.x + E, y: p.y, z: p.z }) - d({ x: p.x - E, y: p.y, z: p.z }), d({ x: p.x, y: p.y + E, z: p.z }) - d({ x: p.x, y: p.y - E, z: p.z }), d({ x: p.x, y: p.y, z: p.z + E }) - d({ x: p.x, y: p.y, z: p.z - E })], l = Math.hypot(...g) || 1; return g.map((x) => x / l); };
// openness: how far the field rises along the normal, against how far one walked (a socket's wall meets the other wall)
const open = (p, n) => [0.006, 0.014, 0.03].reduce((a, s) => a + Math.max(0, Math.min(1, d({ x: p.x + n[0] * s, y: p.y + n[1] * s, z: p.z + n[2] * s }) / s)), 0) / 3;
const cache = new Map(), corner = (p) => { const k = `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`; let v = cache.get(k); if (!v) { const n = grad(p); v = [p.x, p.y, p.z, ...n, open(p, n)]; cache.set(k, v); } return v; };
const tris = faces.length * 2, data = new Float32Array(tris * 21), part = new Uint8Array(tris);
let t = 0;
for (const f of faces) for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) {
  const cs = [f.corners[a], f.corners[b], f.corners[c]]; cs.forEach((p, i) => data.set(corner(p), t * 21 + i * 7));
  const m = { x: (cs[0].x + cs[1].x + cs[2].x) / 3, y: (cs[0].y + cs[1].y + cs[2].y) / 3, z: (cs[0].z + cs[1].z + cs[2].z) / 3 };
  let best = 0, bd = 1e9; PARTS.forEach((p, i) => { const v = Math.abs(p.d(m)); if (v < bd) { bd = v; best = i; } }); part[t++] = best;
}
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'shape.bin'), Buffer.concat([Buffer.from(data.buffer), Buffer.from(part.buffer)]));
writeFileSync(resolve(OUT, 'shape.json'), JSON.stringify({ name: 'human skull, constructed', triangles: tris, floatsPerCorner: 7, bounds, parts: ['cranium', 'upper teeth', 'jaw', 'lower teeth'], jaw: { joint: S.jaw.joint, parts: [2, 3] }, mirror: 'x', cells: CELLS,
  // named points a person can find on a photograph, each with whether the jaw carries it
  marks: { orbitRight: { at: [S.socket.c[0], S.socket.c[1] + 0.004, S.socket.c[2]] }, orbitLeft: { at: [-S.socket.c[0], S.socket.c[1] + 0.004, S.socket.c[2]] }, nose: { at: [0, S.nose.c[1], S.nose.c[2]] }, crown: { at: [0, S.brain.c[1], S.brain.c[2] + S.brain.r[2]] }, back: { at: [0, S.brain.c[1] - S.brain.r[1], S.brain.c[2]] }, upperTeeth: { at: [0, S.arcade.y + S.arcade.ry, S.upper.z[1]] }, chin: { at: [0, S.arcade.y + S.arcade.ry * S.jaw.grow + 0.012, S.jaw.z[1]], jaw: true } } }));
console.log(`${tris} triangles, ${cache.size} corners, parts ${[0, 1, 2, 3].map((i) => part.reduce((a, b) => a + (b === i), 0)).join(' / ')}, ${Date.now() - t0} ms → ${OUT}`);
