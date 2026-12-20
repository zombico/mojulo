// One form plate under several lights. From control:
//   node scripts/light-study/render.mjs <out-dir> [light|all] [learned.score] [bare] [ground=<word>]
// With a score (scripts/light-study/learn.mjs makes one) the plate is also given particulars
// nobody stated: imagined once from the lessons, read for hollows and height, lit by each light.
// `bare` leaves the plate's own grains and gullies out, so what the score brings is seen alone;
// `ground=playa` tells the ground another word, and the same plate is given another matter.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture } from '../../lib/graph/paint-2d/painter.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { readHollows, relight } from '../../lib/graph/paint-2d/photo.js';
import { readScore, imagine } from '../../lib/graph/paint-2d/score.js';
import { mesa } from './mesa.js';

export const LIGHTS = {
  dusk: [{ at: [760, 396] }, { key: .11 }],
  afternoon: [{ az: 128, el: 40 }, {}],
  'low-from-left': [{ az: -72, el: 8 }, {}],
  moon: [{ at: [250, 112], power: .004, tint: [.82, .9, 1.08], disc: 0, soft: .5 }, { key: .06 }],
};
const out = process.argv[2] || 'light-out', only = process.argv[3] === 'all' ? undefined : process.argv[3], scoreFile = process.argv[4], rest = process.argv.slice(5), bare = rest.includes('bare'), groundWord = rest.find(a => a.startsWith('ground='))?.slice(7), POOL = 14000, LEARNED_POOL = 40000;
mkdirSync(out, { recursive: true });
let t = performance.now();
const scene = mesa({ sand: !bare });
if (groundWord) scene.words.set(1, groundWord);
console.log(`form plate ${scene.W}x${scene.H}, ${scene.standers.length} standing things, ${Math.round(performance.now() - t)} ms`);
const fmt = v => v === null ? '  -  ' : v.toFixed(2);
const png = (name, rgb, w, h) => writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(rgb.buffer ?? rgb), w, h));
let hollows = null;
if (scoreFile) {
  // Imagined once: the particulars are the plate's, whatever light it is under.
  t = performance.now();
  const any = resolveLight(scene, LIGHTS.afternoon[0], { bloom: 0 }), dreamt = imagine(readScore(new Uint8Array(readFileSync(scoreFile))), scene, any, { kinds: own => scene.words.get(own), seed: 5 });
  hollows = readHollows(any, dreamt.particulars);
  const map = Buffer.alloc(3 * any.w * any.h);
  for (let k = 0; k < map.length; k++) map[k] = Math.max(0, Math.min(255, Math.round(127.5 * dreamt.particulars[k])));
  png('imagined', map, any.w, any.h);
  console.log(`imagined: ${[...dreamt.laid].map(([word, n]) => `${n} patches of ${word}`).join(', ')}, ${Math.round(performance.now() - t)} ms`);
}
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
  if (hollows) {
    t = performance.now();
    const { picture, particulars } = relight(scene, hollows, light, eye, { through: true }), learned = paintPicture(scene, picture, { seed: 38, sand: { n: LEARNED_POOL, particulars } });
    png(`${name}-learned`, learned.rgb, learned.w, learned.h);
    // The motif the sand was scored against, unpainted: the light's picture bearing the particulars.
    const bare = new Uint8Array(picture.rgb.length);
    for (let k = 0; k < bare.length; k++) bare[k] = Math.min(255, Math.round(255 * ((picture.rgb[k] / 255) ** 2.2 * particulars[k]) ** (1 / 2.2)));
    png(`${name}-imagined`, bare, picture.w, picture.h);
    console.log(`   learned: ${learned.sand.laid} of ${learned.sand.pool} grains, stands off by ${learned.sand.score.map(v => v.toFixed(4)).join(' ')}, ${Math.round(performance.now() - t)} ms`);
  }
  for (const r of [p.reads.ground, p.reads.water, ...p.reads.things]) console.log(`   ${r.name.padEnd(10)} lit ${fmt(r.lit)}  shade ${fmt(r.shade)}  sunlit ${(100 * r.sunlit).toFixed(0)}%`);
}
