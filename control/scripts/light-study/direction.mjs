// Blind rehearsal. Only --reveal writes images. Each run prints JSON lines.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { mission } from './mission.js';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture, LAYERS } from '../../lib/graph/paint-2d/painter.js';
import { readEmphasis } from '../../lib/graph/paint-2d/emphasis.js';
import { linToOklab } from '../../lib/graph/color-theorist/oklab.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';

const briefs = JSON.parse(readFileSync(new URL('direction.json', import.meta.url)));
const [out, round = 'all', ...flags] = process.argv.slice(2);
const replay = flags.includes('--replay'), reveal = flags.includes('--reveal');
const seed = replay ? 87 : 5, sheet = replay ? 1 : .5;
const scene = mission({ scale: 1, sheet });
const names = ['church', 'horse', 'oven'];
const linear = Array.from({length:256}, (_, i) => {
  const x = i / 255;
  return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
});

function measure(plate, painting, subject) {
  const { rgb, w, h } = painting;
  const id = scene.standers.find(s => s.name === subject).id;
  let sum = 0, squares = 0, yellow = 0, rest = 0, light = 0, colour = 0;
  const edges = Object.fromEntries(names.map(s => [s, readEmphasis(scene, plate, painting, s)]));
  const { pixels, pairs, deltaL, separation } = edges[subject];
  if (names.some(s => !edges[s].pairs)) throw Error('missing visible boundary');
  for (let k = 0; k < w*h; k++) {
    const i = k*3;
    const [L,a,b] = linToOklab([linear[rgb[i]], linear[rgb[i+1]], linear[rgb[i+2]]]);
    light += L;
    colour += Math.hypot(a,b);
    if (plate.seen.owner[k] === id) {
      sum += L;
      squares += L*L;
      yellow += b;
    } else rest += b;
  }
  const b = yellow / pixels, blue = rest / (w*h - pixels);
  const lead = separation - Math.max(...names.filter(s => s !== subject).map(s => edges[s].separation));
  return { pixels, pairs, deltaL, separation, lead, oven: edges.oven.separation,
    b, blue, warmth: b - blue, spread: Math.sqrt(Math.max(0, squares/pixels - (sum/pixels)**2)),
    key: light/(w*h), chroma: colour/(w*h) };
}

mkdirSync(out, { recursive: true });
for (const [name, { subject, goals, takes }] of Object.entries(briefs)) {
  for (const [index, take] of takes.entries()) {
    if (round !== 'all' && Number(round) !== index) continue;
    const { light, key, lift, warmth, quiet, layers = 5, wrap } = take;
    const plate = resolveLight(scene, light, { key, wrap });
    const first = { subject, lift, warmth, quiet };
    const painting = paintPicture(scene, plate, { seed, layers: LAYERS.slice(0,layers), emphasis: take.after ? [first, take.after] : first });
    const values = measure(plate, painting, subject);
    const missed = Object.keys(goals).filter(k => !(values[k] >= goals[k][0] && values[k] <= goals[k][1]));
    const metrics = Object.fromEntries(Object.entries(values).map(([k,v]) => [k, +v.toFixed(5)]));
    const stem = name + '-' + index;
    const line = JSON.stringify({ name, index, seed, sheet, missed, metrics });
    writeFileSync(out + '/' + stem + '.json', line + '\n');
    console.log(line);
    if (reveal) writeFileSync(out + '/' + stem + '.png', encodePng(Buffer.from(painting.rgb), painting.w, painting.h));
  }
}
