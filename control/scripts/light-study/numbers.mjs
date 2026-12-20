// A plate built of solids, drawn, numbered and painted in styles. From control:
//   node scripts/light-study/numbers.mjs <out-dir> [light|all] [style|all] [hand|all]
// With no hand named, each style draws with its own usual hand (STYLES[style].hand) and writes
// <light>-<style>.png. With a hand named, every style asked for is drawn by that hand and writes
// <light>-<style>-<hand>.png. A hand arranges the picture and restates the solids, so each hand has
// a plate of its own: its arrangement as boxes on the sheet (the recipe's own in grey, the hand's
// in ink, the chief in red), its drawing, and for each light its lit picture and its printed sheet.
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
// The arrangement to look at: each thing's reach on the sheet before and after, and the horizon.
function thumbnail(plan) {
  const { w, h } = plan.view, rgb = new Uint8ClampedArray(3 * w * h).fill(250);
  const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) for (let n = 0; n < 3; n++) rgb[3 * (y * w + x) + n] = c[n]; };
  const box = (r, c, t) => { for (let k = 0; k < t; k++) { for (let x = r.x0; x <= r.x1; x++) { dot(x, r.y0 + k, c); dot(x, r.y1 - k, c); } for (let y = r.y0; y <= r.y1; y++) { dot(r.x0 + k, y, c); dot(r.x1 - k, y, c); } } };
  for (let x = 0; x < w; x++) { if (x % 6 < 3) dot(x, plan.built.horizon * h, [190, 190, 190]); dot(x, plan.reads.horizon * h, [37, 55, 68]); }
  for (const r of plan.built.rects) box(r, [200, 200, 200], 1);
  for (const r of plan.reads.rects) if (!r.out) box(r, r.name === plan.reads.chief ? [170, 60, 40] : [37, 55, 68], 2);
  return rgb;
}
const measured = r => `${r.chief} sits ${r.seat.toFixed(2)} across and fills ${r.fill.toFixed(2)}, horizon ${r.horizon.toFixed(2)} down, ${(100 * r.covered).toFixed(0)}% of it covered, the rest ${(100 * r.tangled).toFixed(0)}% hidden by each other, lever ${r.lever.toFixed(3)}, ${r.tangents} outlines a hair apart, cut by the edge [${r.cut.join(', ')}]${r.left.length ? ', left out [' + r.left.join(', ') + ']' : ''}`;

for (const hand of [...new Set(jobs.map(j => j.hand))]) {
  let t = performance.now();
  const scene = mission({ hand });
  console.log(`${hand} (${HANDS[hand].says}): plate ${scene.W}x${scene.H}, ${scene.solids.length} solids of ${scene.parts.length} named parts, ${Math.round(performance.now() - t)} ms`);
  const plan = scene.plan;
  console.log(`   as built: ${measured(plan.built)}`);
  if (plan.reads.rects.some((r, i) => r.x0 !== plan.built.rects[i].x0 || r.y0 !== plan.built.rects[i].y0)) {
    console.log(`   arranged: ${measured(plan.reads)}; eye ${plan.view.eye.toFixed(2)} m${plan.gave > 1 ? ' (it gave way and rose x' + plan.gave.toFixed(2) + ')' : ''}, ${plan.back.toFixed(1)} m back, lens x${plan.lens.toFixed(2)}`);
    for (const m of plan.moved) console.log(`      ${m.name.padEnd(10)} carried ${m.across.toFixed(2)} m across${m.back ? ', ' + m.back.toFixed(2) + ' m back' : ''}`);
    png(named('arranged', hand), thumbnail(plan), plan.view.w, plan.view.h);
  }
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
    const [said, eye] = LIGHTS[name];
    // A sun placed on the sheet is a direction: the same direction on the sheet as arranged.
    const light = said.at ? { ...said, at: plan.far(said.at) } : said;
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
