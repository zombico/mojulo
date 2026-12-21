// A score learned from photographs. From control:
//   node scripts/light-study/learn.mjs <lessons.json> <photograph-dir> <out.score>
// A lesson is a photograph of one word at a known size, or a photograph with a reading, whose
// plate says which samples are which word and how far off each is. The photographs are not in
// the repository; the lessons file names where each came from.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { readPhoto } from '../../lib/graph/paint-2d/photo.js';
import { newScore, learn, packScore } from '../../lib/graph/paint-2d/score.js';
import { plateOf, wordsOf } from './reading.js';

const [,, lessonsFile, dir, out = 'light.score'] = process.argv;
if (!lessonsFile || !dir) { console.error('usage: node scripts/light-study/learn.mjs <lessons.json> <photograph-dir> <out.score>'); process.exit(1); }
const { lessons } = JSON.parse(readFileSync(lessonsFile, 'utf8')), score = newScore(), TAKE = 600;
for (const [i, lesson] of lessons.entries()) {
  const file = join(dir, lesson.file);
  if (!existsSync(file)) { if (lesson.optional) { console.log(`${lesson.file}: not there, left out`); continue; } throw Error(`no photograph ${file}`); }
  if (lesson.reading) {
    const reading = JSON.parse(readFileSync(join(dirname(lessonsFile), lesson.reading), 'utf8')), [w, h] = reading.size;
    const photo = readPhoto(await sharp(file).resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer(), w, h), scene = plateOf(reading, photo)(w), words = wordsOf(reading, scene);
    // The plate says whose each sample is and how far off it lies.
    const owner = new Int32Array(w * h), scale = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = Math.floor((y + .5) * scene.scale) * scene.W + Math.floor((x + .5) * scene.scale); owner[y * w + x] = scene.owner[k]; scale[y * w + x] = scene.dist[k] / scene.focal; }
    const left = (x, y) => (reading.leave ?? []).some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);
    for (const word of new Set(words.values())) {
      const mask = Uint8Array.from(owner, (own, k) => words.get(own) === word && !left(k % w, Math.floor(k / w)) ? 1 : 0);
      console.log(`${lesson.file} as ${word}: ${learn(score, photo, { word, scale, mask, take: TAKE, seed: 7 + i, source: lesson.source })} patches`);
    }
  } else {
    const whole = sharp(file).resize(lesson.width), [x0, y0, x1, y1] = lesson.box ?? [0, 0, lesson.width, Infinity];
    const { data, info } = await (lesson.box ? whole.extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }) : whole).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    console.log(`${lesson.file} as ${lesson.word}: ${learn(score, readPhoto(data, info.width, info.height), { word: lesson.word, scale: lesson.metres, take: TAKE, seed: 7 + i, source: lesson.source })} patches`);
  }
}
const bytes = packScore(score);
writeFileSync(out, bytes);
const filed = new Map();
for (const b of score.buckets.values()) (filed.get(b.word) ?? filed.set(b.word, []).get(b.word)).push(b);
for (const [word, list] of filed) { list.sort((a, b) => a.sigma - b.sigma); console.log(`${word}: ${list.map(b => `${(2 ** b.sigma).toPrecision(1)} m ${b.n}`).join(', ')}`); }
console.log(`${out}: ${bytes.length} bytes`);
