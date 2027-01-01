import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {exportDuel} from '../../../control/lib/world/duel/export.mjs';
import {startSwordGame,rehearseSwordGame} from '../../../control/lib/world/sword-game.js';

const load = f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
const visits=load('../15c/visits.json'), source=visits.find(v=>v.mode==='focus');
const recipe=source.saved.recipe;
assert.deepEqual(recipe,visits[0].saved.recipe);
const tight=await exportDuel(recipe,{budget:96,measure:()=>({rss:38,available:5000})});
assert.equal(tight.status,'deferred');assert.equal(tight.html,undefined);
const {html}=await exportDuel(recipe);
if(process.argv[2])assert.equal(readFileSync(process.argv[2],'utf8'),html);
assert.ok(!html.includes('/*game*/')&&!html.includes('<script src='));
const emitted=html.split('import * as T from "three";')[1].split('// Scene coordinates')[0];
// Execute only the freshly compiled engine from the checkout.
const {start,setups}=new Function(emitted+'; return {start:startSwordGame,setups}')();
assert.deepEqual(setups[0].recipe,recipe);
const trials=source.events.filter(e=>e.request?.run?.health===recipe.health).flatMap(e=>e.request.run.trials);
const extra=['WWWW','SSSS','J..........','.R..F..F..F..F..F..F..F','WWF..F..F..F..F..F..F..F'];
let frames=0;
for(const {recipe:r} of setups)for(const tape of [...trials,...extra]){
 const native=startSwordGame(r), shipped=start(r);
 const expected=rehearseSwordGame({...r,trials:[tape]}).results[0];
 let outcome='open',trace=[shipped.read()];
 for(const key of tape){
  for(let j=0;j<6&&outcome==='open';j++){
   const input={forward:+(key==='W')-+(key==='S'),strafe:+(key==='D')-+(key==='A'),jump:key==='J'&&!j,
     jumpHeld:key==='J',fire:key==='F'&&!j,roll:key==='R'&&!j};
   outcome=shipped.step(input);
   assert.equal(native.step(input),outcome);
   assert.deepEqual(shipped.read(),native.read());
   frames++;
  }
  trace.push(shipped.read());
  if(outcome!=='open')break;
 }
 assert.deepEqual({keys:tape,outcome,trace},expected);
 assert.deepEqual(shipped.restart().read(),expected.trace[0]);
}
console.log({trials:2*(trials.length+extra.length),frames,bytes:Buffer.byteLength(html)});
