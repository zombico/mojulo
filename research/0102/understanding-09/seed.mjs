// All candidates have the same title and the same structural names per medium.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs';
await registerMojuloLoader();
const root=resolve(process.argv[2]),home=resolve(root,'studio');
mkdirSync(home,{recursive:true});
Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),SQLITE_PATH:resolve(home,'game.sqlite'),MOJULO_KEPT:'off',MOJULO_UI_NO_FETCH:'1'});
const {modelWork}=await import('../../../control/lib/machine/model-work.mjs');
const {editionWork}=await import('../../../control/lib/machine/edition-work.mjs');
const {paintingEdition}=await import('../../../control/lib/graph/visual-development/edition.js');
const run=work=>modelWork({work});
const draw=work=>editionWork({work},{},paintingEdition);
function model(title,paper='paper',tape='tape'){
  const p=paper+'Cost',t=tape+'Cost';
  return {title,start:{model:{initial:{load:5,fee:3,[paper]:2,[tape]:1,packed:0,shipped:0,revenue:0,[p]:0,[t]:0},
    next:{packed:'load',shipped:['+','shipped','packed'],revenue:['*','shipped','fee'],[p]:['*','shipped',paper],[t]:['*',tape,10]},
    steps:14,every:7}},observe:['packed','shipped',p,'revenue',t]};
}
const layer=(id,x,color,y=18,w=22)=>({id,marks:[{tool:'fill',color,points:[[x,y],[x+w,y],[x+w,y+w],[x,y+w]]}]});
function painting(title,tower='tower',flag='flag'){
  return {title,start:{rehearse:{study:'painting',painting:{w:160,h:96,finish:0,layers:[
    layer('beacon',40,'#ffaa00'),layer(tower,40,'#273c54'),layer('boat',116,'#038889'),
    layer('stripe',66,'#cc3377',60,8),layer(flag,70,'#118811',60,8),layer('cover',80,'#996677',60,8)]}}}};
}
const move=(layer,x)=>({move:{layer,by:[x,0]}});
async function build(sim){
  const call=sim?run:draw;
  const watch={keep:sim?['shipped','paperCost','tapeCost']:['visible.tower','visible.boat','visible.flag'],book:true};
  let current=await call(sim?model('Untitled'):painting('Untitled'));
  const refs=[current.from],prefix=[];
  for(let p=1;p<=100;p++)for(let i=1;i<=8;i++){
    let edit=sim?{set:{fee:i%2?6:4}}:move('beacon',i%2?1:-1);
    if(p===1&&i===1)edit={...(sim?{set:{fee:4}}:move('beacon',22)),watch};
    if(p===1&&i===2)edit=sim?{set:{paper:3},once:{name:'paperCost',before:120,after:180,
      reason:'A torn consignment forced us to switch to reinforced envelopes. The extra expense was allowed for this run only.'}}:
      {...move('tower',76),once:{name:'visible.tower',before:484,after:0,
      reason:'Keep the landmark out of sight until the rescue crew arrives at dusk. This staging exception was for one move only.'}};
    if(i===3||i===4){
      const up=i===3;
      edit=sim?{set:{tape:up?2:1},once:{name:'tapeCost',before:up?10:20,after:up?20:10,reason:'Tape trial '+p+' '+(up?'started':'ended')}}:
        {...move('flag',up?10:-10),once:{name:'visible.flag',before:up?64:0,after:up?0:64,reason:'Flag test '+p+' '+(up?'started':'ended')}};
    }
    if(p===100&&i>=7)prefix.push({from:current.from,edit});
    current=await call({from:current.from,...edit});
    refs.push(current.from);
    assert.equal(current.closedPeriods,i===8?p:p-1);
    if(i===8&&[1,20,50,100].includes(p))console.log(sim?'dispatch':'harbour',p);
  }
  return {refs,prefix,target:current.from};
}
const dispatch=await build(true),harbour=await build(false);
for(const [sim,group] of [[true,dispatch],[false,harbour]]){
  const call=sim?run:draw;
  // Preserve the target's terminal readings in both near misses. The
  // middle sample distinguishes continuing motion from an early plateau.
  const branch=i=>{
    if(sim){
      const q=model('Untitled'),m=q.start.model;
      Object.assign(m.initial,{fee:4,paper:3});
      const end={packed:5,shipped:65,paperCost:180,revenue:240,tapeCost:10};
      for(const [name,v] of Object.entries(end)){
        m.next[name]=i===1?['min',v,['+',name,v/10]]:i===2?v:['-',['*',v,'fee'],name];
      }
      return q;
    }
    const q=painting('Untitled'),l=q.start.rehearse.painting.layers;
    l[0].offset=[22,0];
    if(i!==2)l[1].offset=[76,0];
    if(i===1)l[3].offset=[-20,0];
    if(i===3)l[3].offset=[4,0];
    return q;
  };
  const one=await call(branch(1)),two=await call(branch(2)),fork=await call(branch(3));
  const choices=[];
  for(const x of [7,11]){
    const r=await call({from:fork.from,...(sim?{set:{fee:x}}:move('beacon',x))});
    choices.push(r.from);
  }
  group.neighbours=[one.from,two.from,fork.from,...choices];
}
writeFileSync(resolve(root,'seed.json'),JSON.stringify({dispatch,harbour}));
