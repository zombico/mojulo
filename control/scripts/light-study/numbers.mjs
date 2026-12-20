// A plate built of solids, drawn, numbered and painted in styles. From control:
//   node scripts/light-study/numbers.mjs <out-dir> [light|all] [style|all]
// The drawing (the lines) is the plate's and is made once. Each light gives its own numbers: the
// lit picture, the printed sheet, and the sheet filled in each style.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { drawLines, numberPicture, numberSheet } from '../../lib/graph/paint-2d/numbers.js';
import { STYLES, paintByNumbers } from '../../lib/graph/paint-2d/styles.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { mission } from './mission.js';

export const LIGHTS = {
  afternoon: [{ az: -118, el: 30 }, {}],
  evening: [{ az: 112, el: 11 }, {}],
  against: [{ at: [236, 258] }, { key: .13 }],
};
const out = process.argv[2] || 'numbers-out', only = process.argv[3] === 'all' ? undefined : process.argv[3], which = process.argv[4] === 'all' ? undefined : process.argv[4];
mkdirSync(out, { recursive: true });
const png = (name, rgb, w, h) => writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(rgb.buffer), w, h));
let t = performance.now();
const scene = mission();
console.log(`form plate ${scene.W}x${scene.H}: ${scene.solids.length} solids of ${scene.parts.length} named parts, ${scene.standers.length - scene.solids.length} drawn flat, ${Math.round(performance.now() - t)} ms`);
t = performance.now();
const lines = drawLines(scene), drawing = new Uint8ClampedArray(3 * lines.w * lines.h);
let outlined = 0, featured = 0;
for (let k = 0; k < lines.w * lines.h; k++) {
  const ink = Math.min(1, lines.outline[k] + .55 * lines.feature[k]);
  outlined += lines.outline[k] > 0; featured += lines.feature[k] > 0;
  for (let c = 0; c < 3; c++) drawing[3 * k + c] = [253, 251, 244][c] + ([37, 55, 68][c] - [253, 251, 244][c]) * ink;
}
png('drawing', drawing, lines.w, lines.h);
console.log(`drawing: ${outlined} samples of outline, ${featured} of feature, ${Math.round(performance.now() - t)} ms`);
for (const [name, [light, eye]] of Object.entries(LIGHTS)) {
  if (only && only !== name) continue;
  t = performance.now();
  const picture = resolveLight(scene, light, eye);
  png(name, picture.rgb, picture.w, picture.h);
  const kit = numberPicture(scene, picture, { lines }), sheet = numberSheet(kit);
  png(`${name}-sheet`, sheet.rgb, sheet.w, sheet.h);
  console.log(`${name}: sun ${picture.light.elevation.toFixed(1)} deg, ${kit.paints.length} pots, ${kit.regions.length} shapes, ${Math.round(performance.now() - t)} ms`);
  for (const r of picture.reads.things) console.log(`   ${r.name.padEnd(10)} lit ${r.lit === null ? '  -  ' : r.lit.toFixed(2)}  shade ${r.shade === null ? '  -  ' : r.shade.toFixed(2)}  sunlit ${(100 * r.sunlit).toFixed(0)}%`);
  for (const style of Object.keys(STYLES)) {
    if (which && which !== style) continue;
    t = performance.now();
    const painted = paintByNumbers(scene, picture, { style, seed: 12, lines });
    png(`${name}-${style}`, painted.rgb, painted.w, painted.h);
    console.log(`   ${style.padEnd(6)} ${STYLES[style].says}: ${painted.numbers.paints.length} pots, ${painted.numbers.regions.length} shapes, ${Math.round(performance.now() - t)} ms`);
  }
}
