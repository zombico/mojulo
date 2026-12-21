// A photograph beside a form plate. From control:
//   node scripts/light-study/photo.mjs <photograph> <reading.json> <out-dir>
// The reading is what somebody who looked at the photograph says is in it: a horizon, the things
// standing, their distances and matter. The photograph gives the outlines (its skyline), then the
// light and the matter are fitted to it, and the sand's pool is scored against its particulars.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture } from '../../lib/graph/paint-2d/painter.js';
import { readPhoto, fitLight, fitMatter, particulars, readRelief, relight } from '../../lib/graph/paint-2d/photo.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { plateOf } from './reading.js';

const [,, file, readingFile, out = 'photo-out'] = process.argv;
if (!file || !readingFile) { console.error('usage: node scripts/light-study/photo.mjs <photograph> <reading.json> <out-dir>'); process.exit(1); }
const reading = JSON.parse(readFileSync(readingFile, 'utf8')), [w, h] = reading.size, POOL = 60000;
mkdirSync(out, { recursive: true });
const photo = readPhoto(await sharp(file).resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer(), w, h);
const save = (name, rgb, pw = w, ph = h) => writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(rgb.buffer ?? rgb), pw, ph));

const plate = plateOf(reading, photo);

let t = performance.now();
const found = fitLight(plate, photo);
console.log(`light: sun from ${found.light.az.toFixed(0)} deg round, ${found.light.el.toFixed(0)} deg up, key ${found.eye.key}; masses stand ${found.apart.toFixed(4)} apart; ${found.tried.length} guesses, ${Math.round(performance.now() - t)} ms`);
const scene = plate(w);
for (let round = 0; round < 3; round++) fitMatter(scene, resolveLight(scene, found.light, { ...found.eye, bloom: 0 }), photo);
save('photo', photo.rgb);
const lit = resolveLight(scene, found.light, found.eye);
save('lit', lit.rgb);
const detail = particulars(photo, lit.seen.owner, { leave: reading.leave });
// Painted three ways under the photograph's own light: the brush alone, the pool scored against
// the plate, the pool scored against the photograph's particulars.
for (const [name, sand] of [['brush', null], ['plate-sand', { n: POOL }], ['photo-sand', { n: POOL, particulars: detail }]]) {
  t = performance.now();
  const painted = paintPicture(scene, lit, { seed: 38, sand });
  save(`painted-${name}`, painted.rgb);
  console.log(`${name}: ${painted.strokes} strokes${painted.sand ? `, ${painted.sand.laid} of ${painted.sand.pool} grains, lacks ${painted.sand.score.map(v => v.toFixed(4)).join(' ')}` : ''}, ${Math.round(performance.now() - t)} ms`);
  if (painted.sand) { const { tiles, cols, rows } = painted.sand, most = Math.max(1, ...tiles), map = Buffer.alloc(3 * cols * rows); for (let k = 0; k < cols * rows; k++) map.fill(Math.round(255 * Math.sqrt(tiles[k] / most)), 3 * k, 3 * k + 3); save(`pool-${name}`, map, cols, rows); }
}
// The same plate under lights the photograph never saw. The particulars are first read for what
// made them, so the relief among them is lit by the new sun and not left as the old one drew it.
t = performance.now();
const relief = readRelief(scene, lit, detail, found.light, { eye: found.eye });
console.log(`relief: lit by the photograph's sun it agrees ${relief.agrees.toFixed(2)} with the particulars, ${Math.round(performance.now() - t)} ms`);
for (const [own, m] of relief.things) console.log(`  ${own === 1 ? 'ground' : scene.standers.find(st => st.id === own)?.name ?? own}: ${m.depth ? `relief ${m.depth.toFixed(2)} deep, agrees ${m.agrees.toFixed(2)}` : `kept as matter (agrees ${m.agrees.toFixed(2)})`}`);
{ const back = relight(scene, relief, found.light, found.eye).particulars; let off = 0; for (let k = 0; k < back.length; k++) off += Math.abs(back[k] - detail[k]); console.log(`  lit again by the photograph's sun, the parts are ${(off / back.length).toFixed(4)} from the particulars`); }
{ let high = 1e-6; for (const v of relief.height) high = Math.max(high, Math.abs(v)); const map = Buffer.alloc(3 * w * h); for (let k = 0; k < w * h; k++) map.fill(Math.round(127.5 + 127.5 * relief.height[k] / high), 3 * k, 3 * k + 3); save('relief', map); }
{ const map = Buffer.alloc(3 * w * h); for (let k = 0; k < w * h; k++) map.fill(Math.round(255 * relief.cavity[k]), 3 * k, 3 * k + 3); save('cavity', map); }
for (const [name, light, eye] of [['low-left', { az: -115, el: 14 }, {}], ['low-right', { az: 115, el: 14 }, {}], ['dusk', { at: [760, 470] }, { key: .11 }]]) {
  const { picture, particulars: anew } = relight(scene, relief, light, eye);
  for (const [kind, parts] of [['relit', anew], ['unread', detail]]) {
    const painted = paintPicture(scene, picture, { seed: 38, sand: { n: POOL, particulars: parts } });
    save(`${kind}-${name}`, painted.rgb);
    console.log(`${kind} ${name}: ${painted.sand.laid} grains, lacks ${painted.sand.score.map(v => v.toFixed(4)).join(' ')}`);
  }
}
