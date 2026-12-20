// A photograph beside a form plate. From control:
//   node scripts/light-study/photo.mjs <photograph> <reading.json> <out-dir>
// The reading is what somebody who looked at the photograph says is in it: a horizon, the things
// standing, their distances and matter. The photograph gives the outlines (its skyline), then the
// light and the matter are fitted to it, and the sand's pool is scored against its particulars.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { newScene } from '../../lib/graph/paint-2d/form.js';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture } from '../../lib/graph/paint-2d/painter.js';
import { readPhoto, skyline, cutOut, fitLight, fitMatter, particulars, readRelief, relight } from '../../lib/graph/paint-2d/photo.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';

const [,, file, readingFile, out = 'photo-out'] = process.argv;
if (!file || !readingFile) { console.error('usage: node scripts/light-study/photo.mjs <photograph> <reading.json> <out-dir>'); process.exit(1); }
const reading = JSON.parse(readFileSync(readingFile, 'utf8')), [w, h] = reading.size, POOL = 60000;
mkdirSync(out, { recursive: true });
const photo = readPhoto(await sharp(file).resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer(), w, h), line = skyline(photo);
const save = (name, rgb, pw = w, ph = h) => writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(rgb.buffer ?? rgb), pw, ph));

const cuts = new Map();
// The plate at any width: the reading's numbers scaled, the outlines from the photograph's skyline.
function plate(width) {
  const s = width / w, at = ([x, y]) => [x * s, y * s], S = newScene({ w: width, h: Math.round(h * s), horizon: reading.horizon * s, eye: reading.eye, focal: reading.focal * s, scale: width === w ? 2 : 1 });
  S.ground({ albedo: reading.ground });
  for (const m of reading.marks ?? []) S.mark('ground', m.points.map(at), { albedo: m.albedo, alpha: m.alpha ?? 1 });
  for (const t of [...reading.things].sort((a, b) => b.distance - a.distance)) {
    let points = t.points;
    if (t.span) {
      // Up the left foot, along the photograph's skyline, down to the right foot.
      points = [t.feet[0]];
      for (let x = t.span[0]; x <= t.span[1]; x += 2) if (line[x] < reading.horizon - 2) points.push([x, line[x]]);
      points.push(t.feet[1]);
    }
    if (t.cut) {
      // Cut from the photograph: one thin strip for each run of each row the plate will sample.
      const mask = cuts.get(t.name) ?? cuts.set(t.name, cutOut(photo, t.cut.box, t.cut)).get(t.name), [x0, y0, x1, y1] = t.cut.box, tall = 1 / s;
      points = [];
      for (let y = y0; y < y1; y += tall) for (let x = x0, from = -1; x <= x1; x++) {
        const on = x < x1 && mask[Math.floor(y) * w + x];
        if (on && from < 0) from = x;
        if (!on && from >= 0) { points.push([[from, y], [x, y], [x, y + tall], [from, y + tall]]); from = -1; }
      }
    }
    const flat = t.cut ? points.flat() : points, base = Math.max(...flat.map(p => p[1])), thing = S.stand(t.cut ? points.map(part => part.map(at)) : points.map(at), { albedo: t.albedo, distance: t.distance, base: base * s, facing: t.facing, round: t.round ?? 0, bevel: t.bevel && t.bevel * s, shadow: t.shadow ?? true, name: t.name });
    if (t.apron) {
      // Below the cliff the rock's own rubble lies back at the angle it can hold, falling away to each side.
      const [l, r] = t.feet, strips = 12, wide = (r[0] - l[0]) / strips;
      for (let i = 0; i < strips; i++) S.face(thing, [[l[0] + i * wide, t.apron], [l[0] + (i + 1) * wide, t.apron], [l[0] + (i + 1) * wide, base + 2], [l[0] + i * wide, base + 2]].map(at), { facing: { az: -48 + 96 * (i + .5) / strips, tilt: 52 } });
    }
    for (const f of t.faces ?? []) S.face(thing, f.points.map(at), { facing: f.facing });
  }
  return S;
}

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
