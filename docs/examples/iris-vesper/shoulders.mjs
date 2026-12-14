// From control run node ../docs/examples/iris-vesper/shoulders.mjs /path/to/output
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerMojuloLoader } from '../../../control/scripts/register-loader.mjs';

await registerMojuloLoader();
const { heroRecord, expandLayeredManifest, validateHeroSpec } = await import('@/lib/mcp/tools/layered.js');
const { resolveWorldScene } = await import('@/lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await import('@/lib/graph/scene/scene-three.js');
const { compileLayered, auditLayered } = await import('@/lib/graph/polygonizer/station-loft.js');

const { ANIME_WAVE, WAVE_TWIST, withWaveHand } = await import('@/lib/graph/polygonizer/hero-form.js');

const out = process.argv[2];
if (!out) throw new Error('Supply an output directory.');
mkdirSync(out, { recursive: true });
const original = JSON.parse(readFileSync(new URL('./hero.json', import.meta.url), 'utf8'));
const outfit = structuredClone(original);
outfit.paint = ['leggings', 'gloves'];
outfit.palette.Top = '#483677';
outfit.outfit.language.top = { neckline: 'strapless', sleeve: 'none', collar: false, fit: 'fitted' };
outfit.outfit.pieces = outfit.outfit.pieces.filter(piece => piece.kind !== 'shoulderYoke');
outfit.outfit.pieces.find(piece => piece.kind === 'detachedSleeve').gap = 0.019;

writeFileSync(join(out, 'Iris-Shoulders.json'), JSON.stringify(outfit, null, 2) + '\n');
for (const [name, input] of [
  ['Original', original],
  ['Strapless', outfit],
  // The outward wave key keeps the elbow bend open enough to show the cuff.
  ['Greeting pose', { ...outfit, gesture: ['relaxed', withWaveHand(ANIME_WAVE, WAVE_TWIST.anime)[2]] }],
]) {
  const errors = validateHeroSpec(input);
  if (errors.length) throw new Error(errors.join('\n'));
  const manifest = expandLayeredManifest({ kind: 'layered', hero: heroRecord(input) });
  const mesh = compileLayered(manifest.recipe);
  for (const [part, report] of Object.entries(auditLayered(mesh))) {
    if (/^(top_torso|adorn\.(detachedSleeve|standCollar))/.test(part) && !report.pass)
      throw new Error('Invalid geometry in ' + part);
  }
  const { payload } = await resolveWorldScene({ manifest, ref: 'sk_iris', title: name, kind: 'layered' });
  const view = emitThreeWorld({ ...payload, inline: true, spin: false, reviewFrame: 'portrait', walk: false, hud: false, bg: '#eae5df' });
  writeFileSync(join(out, name + '.html'), view);
  console.log(name, mesh.faces.length, 'triangles');
}
