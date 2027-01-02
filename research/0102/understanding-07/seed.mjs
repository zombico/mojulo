import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs';
await registerMojuloLoader();
const [dest,medium]=process.argv.slice(2),sim=medium==='dispatch';
const home=resolve(dest,medium);
mkdirSync(home,{recursive:true});
Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),SQLITE_PATH:resolve(home,'game.sqlite'),MOJULO_KEPT:'off',MOJULO_UI_NO_FETCH:'1'});
const {modelWork}=await import('../../../control/lib/machine/model-work.mjs');
const {editionWork}=await import('../../../control/lib/machine/edition-work.mjs');
const {paintingEdition}=await import('../../../control/lib/graph/visual-development/edition.js');
const call=work=>sim?modelWork({work}):editionWork({work},{},paintingEdition);
const model={initial:{load:5,fee:3,paper:2,tape:1,packed:0,shipped:0,revenue:0,paperCost:0,tapeCost:0},
  next:{packed:'load',shipped:['+','shipped','packed'],revenue:['*','shipped','fee'],paperCost:['*','shipped','paper'],tapeCost:['*','tape',10]},
  steps:14,every:7};
const layer=(id,x,color,y=18,w=22)=>({id,marks:[{tool:'fill',color,points:[[x,y],[x+w,y],[x+w,y+w],[x,y+w]]}]});
const painting={w:160,h:96,finish:0,layers:[layer('beacon',40,'#ffaa00'),layer('tower',40,'#273c54'),layer('boat',116,'#038889'),
  layer('flag',70,'#118811',60,8),layer('cover',80,'#996677',60,8)]};
const keep=sim?['shipped','paperCost','tapeCost']:['visible.tower','visible.boat','visible.flag'];
const start=sim?{start:{model},observe:['packed','shipped','paperCost','revenue','tapeCost']}:{start:{rehearse:{study:'painting',painting}}};
const move=(layer,x)=>({move:{layer,by:[x,0]}});
let current=await call(start);
const checkpoints={},times=[],refs=[current.from];
const begun=performance.now();
for(let p=1;p<=100;p++){
  for(let i=1;i<=8;i++){
    let edit=sim?{set:{fee:i%2?6:4}}:move('beacon',i%2?1:-1);
    if(p===1&&i===1)edit={...sim?{set:{fee:4}}:move('beacon',22),watch:{keep,book:true}};
    if(p===1&&i===2)edit=sim?{set:{paper:3},once:{name:'paperCost',before:120,after:180,
      reason:'Use water-resistant labels for the ferry transfer. The dock rejected two rain-damaged manifests. The extra paper cost was accepted for this change only.'}}:
      {...move('tower',76),once:{name:'visible.tower',before:484,after:0,
      reason:'Hide the tower behind the boat for the opening shot. The pilot should discover the lighthouse only after the fog lifts. This staging exception was for one move.'}};
    if(i===3||i===4){
      const up=i===3;
      edit=sim?{set:{tape:up?2:1},once:{name:'tapeCost',before:up?10:20,after:up?20:10,reason:'Tape trial '+p+' '+(up?'started':'ended')+'. One rate adjustment.'}}:
        {...move('flag',up?10:-10),once:{name:'visible.flag',before:up?64:0,after:up?0:64,reason:'Flag test '+p+' '+(up?'under cover':'restored')+'. One layout adjustment.'}};
    }
    const before=performance.now();
    current=await call({from:current.from,...edit});
    times.push(performance.now()-before);
    refs.push(current.from);
    assert.equal(current.closedPeriods,i===8?p:p-1);
    if([1,100].includes(p)&&i>=6)(checkpoints[p]??=[]).push({from:current.from,edit});
  }
  if(p===1||p%20===0)console.log(medium,p,Math.round(performance.now()-begun));
}
writeFileSync(resolve(home,'seed.json'),JSON.stringify({checkpoints,refs,times}));
