// Independent scoring after the six calls. The visitors never see this trace.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const kit=resolve(process.argv[2]);
const load=path=>import(pathToFileURL(resolve(kit,path)));
const {journeyGame}=await load('lib/world/journey/game.mjs');
const {settings}=await load('lib/world/journey/contract.mjs');
const {startSwordGame}=await load('lib/world/sword-game.js');
const fixture=JSON.parse(readFileSync(new URL('journey.json',import.meta.url),'utf8')).journey;
const trace=[];
for(const season of ['rain','winter']){
  const {world}=settings({...fixture,season});
  const game=journeyGame(world,fixture.checkpoint.identity,startSwordGame);
  game.restore(fixture.checkpoint);
  assert.equal(game.read().tick,303);
  game.apply(['W100']);
  assert.equal(game.read().tick,403);
  const hits=[];
  for(let i=0;i<80;i++){
    const before=game.read().hp;
    game.step('.');
    const {tick,hp,duel}=game.read();
    if(hp!==before)hits.push({tick,frame:duel.frame,hp});
    if([40,45,60].includes(i+1))assert.equal(hp,58);
  }
  assert.equal(hits.length,2);
  trace.push(hits);
}
assert.deepEqual(trace[0],trace[1]);
console.log(trace);
