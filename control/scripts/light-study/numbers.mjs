// A plate built of solids, drawn, numbered and painted in styles. From control:
//   node scripts/light-study/numbers.mjs <out-dir> [light|all] [style|all] [hand|all]
// With no hand named, each style draws with its own usual hand (STYLES[style].hand) and writes
// <light>-<style>.png. With a hand named, every style asked for is drawn by that hand and writes
// <light>-<style>-<hand>.png. A hand restates the solids, so each hand has a plate of its own: its
// drawing, and for each light its lit picture and its printed sheet.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { drawLines, numberPicture, numberSheet } from '../../lib/graph/paint-2d/numbers.js';
import { STYLES, paintByNumbers } from '../../lib/graph/paint-2d/styles.js';
import { HANDS } from '../../lib/graph/paint-2d/hand.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { mission } from './mission.js';

export const LIGHTS = {
  afternoon: [{ az: -118, el: 30 }, {}],
  evening: [{ az: 112, el: 11 }, {}],
  against: [{ at: [236, 258] }, { key: .13 }],
};
const [out = 'numbers-out', lightArg, styleArg, handArg] = process.argv.slice(2);
const lights = Object.keys(LIGHTS).filter(l => !lightArg || lightArg === 'all' || lightArg === l);
const styles = Object.keys(STYLES).filter(s => !styleArg || styleArg === 'all' || styleArg === s);
// Which hand draws which style, and what the file is called.
const jobs = handArg
  ? Object.keys(HANDS).filter(h => handArg === 'all' || handArg === h).flatMap(hand => styles.map(style => ({ style, hand, tag: `${style}-${hand}` })))
  : styles.map(style => ({ style, hand: STYLES[style].hand, tag: style }));
if (!lights.length || !jobs.length) throw Error(`nothing to paint: lights are ${Object.keys(LIGHTS).join(', ')}; styles ${Object.keys(STYLES).join(', ')}; hands ${Object.keys(HANDS).join(', ')}`);
mkdirSync(out, { recursive: true });
const png = (name, rgb, w, h) => writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(rgb.buffer), w, h));
const named = (base, hand) => hand === 'plain' ? base : `${base}-${hand}`;

for (const hand of [...new Set(jobs.map(j => j.hand))]) {
  let t = performance.now();
  const scene = mission({ hand });
  console.log(`${hand} (${HANDS[hand].says}): plate ${scene.W}x${scene.H}, ${scene.solids.length} solids of ${scene.parts.length} named parts, ${Math.round(performance.now() - t)} ms`);
  const lines = drawLines(scene), drawing = new Uint8ClampedArray(3 * lines.w * lines.h);
  let outlined = 0, featured = 0;
  for (let k = 0; k < lines.w * lines.h; k++) {
    const ink = Math.min(1, lines.outline[k] + .55 * lines.feature[k]);
    outlined += lines.outline[k] > 0; featured += lines.feature[k] > 0;
    for (let c = 0; c < 3; c++) drawing[3 * k + c] = [253, 251, 244][c] + ([37, 55, 68][c] - [253, 251, 244][c]) * ink;
  }
  png(named('drawing', hand), drawing, lines.w, lines.h);
  console.log(`   drawing: ${outlined} samples of outline, ${featured} of feature`);
  for (const name of lights) {
    const [light, eye] = LIGHTS[name];
    t = performance.now();
    const picture = resolveLight(scene, light, eye);
    png(named(name, hand), picture.rgb, picture.w, picture.h);
    const kit = numberPicture(scene, picture, { lines }), sheet = numberSheet(kit);
    png(named(`${name}-sheet`, hand), sheet.rgb, sheet.w, sheet.h);
    console.log(`   ${name}: sun ${picture.light.elevation.toFixed(1)} deg, ${kit.paints.length} pots, ${kit.regions.length} shapes, ${Math.round(performance.now() - t)} ms`);
    for (const r of picture.reads.things) console.log(`      ${r.name.padEnd(10)} lit ${r.lit === null ? '  -  ' : r.lit.toFixed(2)}  shade ${r.shade === null ? '  -  ' : r.shade.toFixed(2)}  sunlit ${(100 * r.sunlit).toFixed(0)}%`);
    for (const job of jobs.filter(j => j.hand === hand)) {
      t = performance.now();
      const painted = paintByNumbers(scene, picture, { style: job.style, seed: 12, lines });
      png(`${name}-${job.tag}`, painted.rgb, painted.w, painted.h);
      console.log(`      ${job.style.padEnd(6)} ${STYLES[job.style].says}: ${painted.numbers.paints.length} pots, ${painted.numbers.regions.length} shapes, ${Math.round(performance.now() - t)} ms`);
    }
  }
}
