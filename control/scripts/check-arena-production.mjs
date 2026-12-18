// Exercise the same module loader as the CLI, including direct filesystem assets.
import assert from 'node:assert/strict';
import {registerMojuloLoader} from './register-loader.mjs';
await registerMojuloLoader();
const {quickWorld,readQuick}=await import('../lib/graph/gameworld/quick.js');
const {runSteps}=await import('../lib/graph/gameworld/runner.js');
const {resolveWorldScene}=await import('../lib/graph/worlds/world-scene.js');
const {emitThreeWorld}=await import('../lib/graph/scene/scene-three.js');

const games={meet:{goal:'meet',event:'sprint'},court:{goal:'contest',sport:'tennis'},pitch:{goal:'contest',sport:'soccer'},holo:{goal:'tabletop',game:'chess'}};
for(const [type,game] of Object.entries(games)){

  const quick={...game,...(type==='holo'?{}:{athletes:false}),players:0,venue:{parts:{screens:2,crowd:0.75}},broadcast:{direction:'anime',commentary:true,highlights:type==='meet'}};
  const world=quickWorld({id:'coverage',seed:3,quick});
  const manifest=runSteps(world,{ref:'gw_direct'}).find(s=>s.order.manifest?.[type]).order.manifest;
  assert.equal(manifest.kind,'stadium');
  const {payload}=await resolveWorldScene({ref:'test',manifest,kind:manifest.kind});
  assert.equal(payload[type].programme.options.production.direction,'anime');
  const page=emitThreeWorld({...payload,inline:true});
  assert.equal(page.includes('"single":true'),true);

}

const {quickGoalCardById}=await import('../lib/graph/gameworld/gameworld-cards.js');
const {directed}=await import('../lib/graph/broadcast/production.js');


 assert.equal(directed({package:'network'}),false);
 assert.doesNotThrow(()=>readQuick({...games.meet,players:1,broadcast:{package:'network'}}));
 assert.throws(()=>readQuick({...games.meet,players:1,broadcast:{direction:'anime'}}),/players/);
 assert.throws(()=>readQuick({...games.holo,players:0,game:'checkers',broadcast:{highlights:true}}),/chess/);
 assert.throws(()=>readQuick({...games.court,players:0,broadcast:{crowd:'loud'}}),/adaptive/);
 for(const goal of ['meet','contest','tabletop'])assert.match(quickGoalCardById('gameworld-quick-'+goal).body,/commentary/);
