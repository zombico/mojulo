// Exercise real producers through the level handoff and standalone packer.
import assert from 'node:assert/strict';
import { registerMojuloLoader } from '../register-loader.mjs';
await registerMojuloLoader();
const { webgpuPage } = await import('../../lib/graph/scene/webgpu-page.js');
const { WORKBOT_IDS } = await import('../../lib/graph/workbots/index.js');
const { VEHICLE_IDS, VEHICLES } = await import('../../lib/graph/boss/vehicles.js');
const { DRAGON_IDS } = await import('../../lib/graph/boss/dragons.js');
const figures = {
  beast: { beastBoss: VEHICLE_IDS.find(k=>VEHICLES[k].figure) },
  dragon: { dragon: { id: DRAGON_IDS[0], form: 'primary' } },
  crowd: { hero: { cast: 'male', register: 'lowpoly' }, crowd: true },

  hero: { hero: { cast: 'male', register: 'lowpoly' } },
  proto: { proto: { sex: 'male' }, delivery: 'rig', keys: 8 },
  boy: { asset: 'megaboy', delivery: 'rig' },
  walker: { mecha: { archetype: 'siegeWalker' } },
  gnat: { unit: { kind: 'gnat', form: true } },
  worker: { workbot: { card: WORKBOT_IDS[0] } },
  racer: { racer: { facets: { archetype: 'ruler' }, seed: 3, shade: 'gloss' } },
};
const entities = Object.keys(figures).map((figure,i) => ({
  id: 'body'+i, pilotable: figure==='hero', rule: { type:'walk' },
  body: { type:'figure-rig', figure }, transform: { pos:[i*6,0,0] },
}));
const { stats } = await webgpuPage({ ref:'sk_cast', title:'Cast', manifest:{
  kind:'controllable', figures, entities,
  faces:[{ group:'floor', fill:'#81929e', corners:[[-8,-8,0],[72,-8,0],[72,8,0],[-8,8,0]] }],
}});
console.table(stats.figures);
assert.deepEqual(stats.figures.map(f=>f.figure).sort(),Object.keys(figures).sort());
assert.equal(stats.skipped,0);
