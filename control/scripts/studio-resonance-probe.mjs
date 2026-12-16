// Inspect compiled orders only. No saved books, rendering or interactive play.
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
const { composeGameworld, runSteps } = await import('../lib/graph/gameworld/index.js');
const { cubeOfWorld } = await import('../lib/graph/gameworld/intent.js');
const { resonanceCheck, latentOf } = await import('../lib/graph/gameworld/resonance.js');

function inspect(world) {
  const { cube, from } = cubeOfWorld(world);
  const orders = runSteps(world, { ref: 'g' }).map(s => s.order);
  const escorts = orders.filter(o => o?.manifest?.game).map(o =>
    (o.manifest.entities ?? []).filter(e => e.rule?.mind?.motivation === 'escort')
      .map(e => ({ id: e.id, target: e.rule.escort })));
  console.log(JSON.stringify({ from, latent: latentOf(cube), checked: resonanceCheck(cube, orders), escorts }));
}

for (const prompt of [
  'a couch co-op platformer to play with my brother',
  'a stealth game sneaking past guards in a castle',
  'a jrpg where a party of heroes battles monsters across the wilds',
]) {
  const world = composeGameworld({ prompt, seed: 1, levels: 1 });
  inspect(world);
  if (cubeOfWorld(world).from === 'jrpg') {
    const cube = world.intent?.cube ?? {};
    inspect({ ...world, intent: { ...world.intent, cube: { ...cube, mind: { ...cube.mind, motivation: 'escort' } } } });
  }
}
