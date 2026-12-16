// Local proof of the recipe -> manifest -> Three page path, without a store or an HTML rewrite.
// Pass a path to create a standalone chapter, or --capture to emit the headless test variant.
import { writeFile } from 'node:fs/promises';
import { registerMojuloLoader } from './register-loader.mjs';

const [file, flag] = process.argv.slice(2);
if (!file?.endsWith('.html') || (flag && flag !== '--capture')) {
  throw new Error('Usage: node scripts/survey-preview.mjs output.html [--capture]');
}
await registerMojuloLoader();
const { warlordsOfMarsStart } = await import('../lib/graph/gameworld/warlords-of-mars.js');
const { runSteps } = await import('../lib/graph/gameworld/runner.js');
const { resolveWorldScene } = await import('../lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await import('../lib/graph/scene/scene-three.js');
const world = { id: 'wom', ...warlordsOfMarsStart({}, { levels: 1 }).world };
const level = runSteps(world, { ref: world.id }).find(step => step.key.startsWith('level-'));
const { payload } = await resolveWorldScene({ id: 'wom', name: 'The Survey', manifest: level.order.manifest });
const html = emitThreeWorld({ ...payload, inline: true, walk: true, hud: false, capture: flag === '--capture' });
await writeFile(file, html, { flag: 'wx' });
