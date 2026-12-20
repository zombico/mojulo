// The mission's base sketch covered in sand and carried up in size. The plate of solids and
// meshes is only a sketch: flat faces, a rough stand-in for shadow, ground with nothing on it.
// Sand is what covers it, twice over. On the plate, grains are form: the far rock is worn into
// beds and gullies, rubble lies at the feet of what stands, grit covers the near ground. On the
// picture, a pool of grains is dealt by score to wherever the brushed picture still stands off
// from the lit one. And because the picture is a recipe, a larger one is not an enlargement: the
// same recipe is read again on a sheet `sheet` times the size, so every grain is smaller against
// the picture and says more. From control:
//   node scripts/light-study/sanded.mjs <out-dir> [light|all] [sheet] [keep]
// `keep` (1 unless said) is how much of the plate's fine detail the pool is scored against, past
// the painter's massing: 0 is the massed motif alone.
// Writes, for each light, <light>-sketch.png (the bare plate lit, at the usual size),
// <light>-sanded.png (the sanded plate lit, at `sheet` times the size) and <light>-painted.png
// (that picture brushed and then covered by the scored pool).
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolveLight } from '../../lib/graph/paint-2d/light.js';
import { paintPicture } from '../../lib/graph/paint-2d/painter.js';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
import { mission, LIGHTS } from './mission.js';

const [out = 'sanded-out', lightArg, sheetArg = '2', keepArg = '1'] = process.argv.slice(2), sheet = Number(sheetArg), KEEP = Number(keepArg);
const lights = Object.keys(LIGHTS).filter(l => !lightArg || lightArg === 'all' || lightArg === l);
if (!lights.length || !Number.isInteger(sheet) || sheet < 1 || sheet > 3) throw Error(`nothing to cover: lights are ${Object.keys(LIGHTS).join(', ')}; a sheet is 1, 2 or 3`);
mkdirSync(out, { recursive: true });
const png = (name, p) => writeFileSync(`${out}/${name}.png`, encodePng(Buffer.from(p.rgb.buffer), p.w, p.h));
let t = performance.now();
const sketch = mission(), scene = mission({ sheet, sand: true, scale: sheet > 1 ? 1 : 2 });
console.log(`sketch ${sketch.w}x${sketch.h}; sanded ${scene.w}x${scene.h} on a plate ${scene.W}x${scene.H}, ${Math.round(performance.now() - t)} ms`);
for (const name of lights) {
  const [spec, eye] = LIGHTS[name], on = s => (spec.at ? [{ ...spec, at: s.plan.far(spec.at.map(v => v * s.w / sketch.w)) }, eye] : [spec, eye]);
  t = performance.now();
  png(`${name}-sketch`, resolveLight(sketch, ...on(sketch)));
  const lit = resolveLight(scene, ...on(scene));
  png(`${name}-sanded`, lit);
  const painted = paintPicture(scene, lit, { seed: 38, sand: { n: 60000 * sheet * sheet, keep: KEEP } });
  png(`${name}-painted`, painted);
  console.log(`${name}: brushed in ${painted.strokes} strokes, then ${painted.sand.laid} of ${painted.sand.pool} grains laid; stands off by ${painted.sand.score.map(v => v.toFixed(4)).join(' ')} (strokes alone, the even seating, then each re-seating), ${Math.round(performance.now() - t)} ms`);
}
