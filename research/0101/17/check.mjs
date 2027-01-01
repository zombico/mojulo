import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {revisionOf} from '../../../control/lib/machine/working-set.mjs';
import {exportDuel} from '../../../control/lib/world/duel/export.mjs';
import {inheritMaple} from '../../../control/lib/world/duel/inherit.mjs';
import {ironGuard} from '../../../control/lib/world/duel/guard.mjs';
import {rehearseGuard} from '../../../control/lib/world/duel/rehearse-guard.mjs';
import {startSwordGame,rehearseSwordGame} from '../../../control/lib/world/sword-game.js';
import {composeLive} from '../../../control/lib/graph/worlds/controllable/compose.js';

const read = name => JSON.parse(readFileSync(new URL(name,import.meta.url)));
const visit=read('visit.json'), parent=read('../16/visit.json');
assert.equal(visit.length,7);
assert.ok(visit[6].sealed);
assert.deepEqual(visit[1].request.trials,visit[2].request.trials);
const recipe=visit[0].reply.view.anchor;
const {html:old}=await exportDuel(recipe);
assert.equal(revisionOf(old),parent.at(-1).reply.artifact);
const {html}=inheritMaple(old);
assert.throws(()=>inheritMaple(old+' '),/unmodified/);
for(const call of visit.slice(3))assert.equal(call.reply.artifact,revisionOf(html));
if(process.argv[2])assert.equal(readFileSync(process.argv[2],'utf8'),html);
const trials=visit[1].request.trials;
const baseline=rehearseSwordGame({...recipe,trials});
const challenge=rehearseGuard({...recipe,trials});
assert.equal(revisionOf(baseline),visit[1].reply.digest);
assert.equal(revisionOf(challenge),visit[2].reply.digest);
assert.equal(baseline.results[0].outcome,'win');
assert.equal(challenge.results[0].outcome,'loss');
assert.equal(challenge.results[0].trace.at(-1).enemy,6);
assert.equal(challenge.results[2].outcome,'win');
assert.equal(challenge.results[2].trace.at(-1).hp,21);
assert.equal(challenge.results[3].trace.at(-1).remaining,0);
assert.equal(challenge.results[3].trace.at(-1).enemy,6);
assert.equal(challenge.results[4].trace.at(-1).evades,0);
assert.equal(challenge.results[5].trace.at(-1).evades,1);
assert.throws(()=>rehearseGuard({...recipe,trials:['F'.repeat(25)]}));
assert.throws(()=>rehearseGuard({...recipe,trials:Array(13).fill('R')}));
assert.throws(()=>rehearseGuard({...recipe,trials:['~']}));

// Only evaluate locally rebuilt, verified sources. Compare the emitted
// stepper, including both inherited variants, at each 60 Hz update.
const section=page=>page.split('import * as T from "three";')[1].split('// Scene coordinates')[0];
assert.equal(section(html),section(old));
const guard=html.slice(html.indexOf('function ironGuard('),html.indexOf('// Presentation reads the reaction clock'));
const browser=new Function(section(html)+guard+';return {startSwordGame,ironGuard,live,setups}')();
const engine=composeLive();
let frames=0,plays=0;
for(const i of [0,1,2]){
  const r=browser.setups[i===2?0:i].recipe;
  for(const tape of [...trials,'WWWW','SSSS','AAAA','DDDD','J..........','WWF..F..F..F..F..F..F..F']){
    const a=i===2?ironGuard(startSwordGame,engine,r):startSwordGame(r);
    const b=i===2?browser.ironGuard(browser.startSwordGame,browser.live,r):browser.startSwordGame(r);
    const first=a.read();
    let active=true;
    for(const key of tape){
      for(let j=0;j<6 && active;j++){
        const command={forward:+(key==='W')-+(key==='S'),strafe:+(key==='D')-+(key==='A'),jump:key==='J'&&!j,
          jumpHeld:key==='J',fire:key==='F'&&!j,roll:key==='R'&&!j};
        const outcome=a.step(command);
        assert.equal(b.step(command),outcome);
        assert.deepEqual(a.read(),b.read());
        frames++;active=outcome==='open';
      }
    }
    assert.deepEqual(b.restart().read(),first);
    plays++;
  }
}
console.log({plays,frames,parent:Buffer.byteLength(old),revision:Buffer.byteLength(html)});
