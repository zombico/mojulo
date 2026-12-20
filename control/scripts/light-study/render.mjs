// One form plate under several lights. From control: node scripts/light-study/render.mjs <out-dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture } from '../../lib/graph/paint-2d/painter.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { mesa } from './mesa.js';

export const LIGHTS = {
  dusk: [{ at: [760, 396] }, { key: .11 }],
  afternoon: [{ az: 128, el: 40 }, {}],
  'low-from-left': [{ az: -72, el: 8 }, {}],
  moon: [{ at: [250, 112], power: .004, tint: [.82, .9, 1.08], disc: 0, soft: .5 }, { key: .06 }],
};
const out = process.argv[2] || 'light-out', only = process.argv[3], POOL = 14000;
mkdirSync(out, { recursive: true });
let t = performance.now();
const scene = mesa();
console.log(`form plate ${scene.W}x${scene.H}, ${scene.standers.length} standing things, ${Math.round(performance.now() - t)} ms`);
const fmt = v => v === null ? '  -  ' : v.toFixed(2);
for (const [name, [light, eye]] of Object.entries(LIGHTS)) {
  if (only && only !== name) continue;
  t = performance.now();
  const p = resolveLight(scene, light, { tooth: 5, ...eye });
  writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(p.rgb.buffer), p.w, p.h));
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ light, sun: p.light.sun, elevation: p.light.elevation, gain: p.gain, reads: p.reads }, null, 1));
  console.log(`${name}: sun ${p.light.elevation.toFixed(1)} deg, colour ${p.light.sun.map(v => v.toFixed(3))}, gain ${p.gain.toFixed(1)}, zones ${p.reads.zones.map(z => z.toFixed(2))}, ${Math.round(performance.now() - t)} ms`);
  t = performance.now();
  const painted = paintPicture(scene, resolveLight(scene, light, eye), { seed: 38, sand: { n: POOL } });
  writeFileSync(`${out}/${name}-painted.png`, encodePng(Buffer.from(painted.rgb.buffer), painted.w, painted.h));
  // Where the pool went: the grains laid in each tile, brighter for more.
  const { tiles, cols, rows } = painted.sand, most = Math.max(1, ...tiles), map = Buffer.alloc(3 * cols * rows);
  for (let k = 0; k < cols * rows; k++) map.fill(Math.round(255 * Math.sqrt(tiles[k] / most)), 3 * k, 3 * k + 3);
  writeFileSync(`${out}/${name}-pool.png`, encodePng(map, cols, rows));
  console.log(`   painted in ${painted.strokes} strokes and ${painted.sand.laid} of ${painted.sand.pool} grains, ${Math.round(performance.now() - t)} ms`);
  console.log(`   stands off by ${painted.sand.score.map(v => v.toFixed(4)).join(' ')} (strokes alone, the even seating, then each re-seating)`);
  for (const r of [p.reads.ground, p.reads.water, ...p.reads.things]) console.log(`   ${r.name.padEnd(10)} lit ${fmt(r.lit)}  shade ${fmt(r.shade)}  sunlit ${(100 * r.sunlit).toFixed(0)}%`);
}
