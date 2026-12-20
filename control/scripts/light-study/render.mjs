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
const out = process.argv[2] || 'light-out', only = process.argv[3];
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
  const painted = paintPicture(scene, resolveLight(scene, light, eye), { seed: 38 });
  writeFileSync(`${out}/${name}-painted.png`, encodePng(Buffer.from(painted.rgb.buffer), painted.w, painted.h));
  console.log(`   painted in ${painted.strokes} strokes, ${Math.round(performance.now() - t)} ms`);
  for (const r of [p.reads.ground, p.reads.water, ...p.reads.things]) console.log(`   ${r.name.padEnd(10)} lit ${fmt(r.lit)}  shade ${fmt(r.shade)}  sunlit ${(100 * r.sunlit).toFixed(0)}%`);
}
