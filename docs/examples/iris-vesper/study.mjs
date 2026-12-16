// From control run node ../docs/examples/iris-vesper/study.mjs /path/to/output
import { registerMojuloLoader } from '../../../control/scripts/register-loader.mjs';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

await registerMojuloLoader();
const { heroRecord, expandLayeredManifest, validateHeroSpec } = await import('@/lib/mcp/tools/layered.js');
const { resolveWorldScene } = await import('@/lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await import('@/lib/graph/scene/scene-three.js');
const { compileLayered, surfaceLocalOffset, auditLayered } = await import('@/lib/graph/polygonizer/station-loft.js');
const { poseLayered } = await import('@/lib/graph/polygonizer/hero-gesture.js');
const { flowRig, flowSimulation } = await import('@/lib/graph/polygonizer/hero-flow.js');

const out = process.argv[2];
if (!out) throw new Error('Supply an output directory for the two HTML studies.');
mkdirSync(out, { recursive: true });
const spec = JSON.parse(readFileSync(new URL('./hero.json', import.meta.url), 'utf8'));

// Capture one wind pose on a fresh recipe. Keep the fitted roots and
// original rig intact. A new hero expansion always starts at rest.
function windPose(recipe) {
  const mesh = compileLayered(recipe);
  const rig = flowRig(mesh, recipe, { hair: false });
  const sim = flowSimulation(rig);
  let pose;
  for (let i = 0; i < 28; i++) pose = sim.step({}, 1 / 30, [0, -5.8, 0]);
  const vertices = poseLayered(mesh, recipe, pose, rig).mesh.vertices;
  const moving = new Set(rig.strings.map(s => s.part));
  mesh.provenance.forEach(({ part, id }, i) => {
    if (!moving.has(part) || !recipe.parts[part].root) return;
    const local = id.slice(part.length + 1);
    recipe.parts[part].offsets[local] = surfaceLocalOffset(mesh.pins[part], vertices[i]);
  });
}

for (const state of ['still', 'wind']) {
  const input = structuredClone(spec);
  if (state === 'wind') input.hair.spine = { wind: { R: 1.22, dir: 0 } };
  const errors = validateHeroSpec(input);
  if (errors.length) throw new Error(errors.join('\n'));
  const manifest = expandLayeredManifest({ kind: 'layered', hero: heroRecord(input) });
  if (state === 'wind') windPose(manifest.recipe);
  const mesh = compileLayered(manifest.recipe);
  for (const [part, check] of Object.entries(auditLayered(mesh))) {
    if (part.startsWith('adorn.') && !check.pass) throw new Error('Invalid geometry in ' + part);
  }
  const { payload } = await resolveWorldScene({ manifest, ref: 'sk_iris', title: spec.name, kind: 'layered' });
  const page = emitThreeWorld({ ...payload, inline: true, spin: false, reviewFrame: 'full', walk: false, hud: false });
  writeFileSync(join(out, state + '.html'), page);
  console.log(state, mesh.faces.length, 'triangles');
}
