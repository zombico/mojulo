// A CONSTRUCTED SHAPE, WRITTEN OUT — what skull.mjs and raccoon.mjs share: a field of named parts in, the files the
// sand pages read out (shape.bin, shape.json).
//
// Per triangle corner: place (3 floats), normal (3), openness (1: how much sky a point sees, low inside a hollow).
// Per triangle: the index of the part whose own field it lies on. The JSON carries the parts' names, the named
// points a person can find on a picture (`marks`), an optional hinge (`jaw`: a joint and the parts it carries) and
// the mirror axis.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { surfaceNetFaces } from '../../lib/graph/polygonizer/field-mesh.js';

/** @param {{ out, name, parts: {name, term}[], whole: {d}, bounds, cells?, reach?: number[], extra?: object }} o
 *  `reach` are the distances openness walks along the normal (a hollow's own scale). */
export function emitShape({ out, name, parts, whole, bounds, cells = 128, reach = [0.006, 0.014, 0.03], extra = {} }) {
  const d = (p) => whole.d(p), t0 = Date.now(), faces = surfaceNetFaces(d, bounds, { cells });
  const E = Math.min(...reach) / 10, grad = (p) => { const g = [d({ x: p.x + E, y: p.y, z: p.z }) - d({ x: p.x - E, y: p.y, z: p.z }), d({ x: p.x, y: p.y + E, z: p.z }) - d({ x: p.x, y: p.y - E, z: p.z }), d({ x: p.x, y: p.y, z: p.z + E }) - d({ x: p.x, y: p.y, z: p.z - E })], l = Math.hypot(...g) || 1; return g.map((x) => x / l); };
  // openness: how far the field rises along the normal, against how far one walked (a hollow's wall meets the other wall)
  const open = (p, n) => reach.reduce((a, s) => a + Math.max(0, Math.min(1, d({ x: p.x + n[0] * s, y: p.y + n[1] * s, z: p.z + n[2] * s }) / s)), 0) / reach.length;
  const cache = new Map(), corner = (p) => { const k = `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`; let v = cache.get(k); if (!v) { const n = grad(p); v = [p.x, p.y, p.z, ...n, open(p, n)]; cache.set(k, v); } return v; };
  const tris = faces.length * 2, data = new Float32Array(tris * 21), part = new Uint8Array(tris);
  let t = 0;
  for (const f of faces) for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) {
    const cs = [f.corners[a], f.corners[b], f.corners[c]]; cs.forEach((p, i) => data.set(corner(p), t * 21 + i * 7));
    const m = { x: (cs[0].x + cs[1].x + cs[2].x) / 3, y: (cs[0].y + cs[1].y + cs[2].y) / 3, z: (cs[0].z + cs[1].z + cs[2].z) / 3 };
    let best = 0, bd = 1e9; parts.forEach((p, i) => { const v = Math.abs(p.term.d(m)); if (v < bd) { bd = v; best = i; } }); part[t++] = best;
  }
  const dir = resolve(out); mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'shape.bin'), Buffer.concat([Buffer.from(data.buffer), Buffer.from(part.buffer)]));
  writeFileSync(resolve(dir, 'shape.json'), JSON.stringify({ name, triangles: tris, floatsPerCorner: 7, bounds, parts: parts.map((p) => p.name), mirror: 'x', cells, ...extra }));
  console.log(`${name}: ${tris} triangles, ${cache.size} corners, parts ${parts.map((p, i) => `${p.name} ${part.reduce((a, b) => a + (b === i), 0)}`).join(' / ')}, ${Date.now() - t0} ms → ${dir}`);
}
