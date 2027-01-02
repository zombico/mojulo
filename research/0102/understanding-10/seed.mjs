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
      reason:'A frozen shipment required insulated wrapping. The extra expense was allowed for this run only.'}}:
      {...move('tower',76),once:{name:'visible.tower',before:484,after:0,
      reason:'Keep the landmark out of sight until the midnight lantern procession. This staging exception was for one move only.'}};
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
  group.neighbours=[];
  for(let i=0;i<4;i++){
    const q=sim?model('Untitled'):painting('Untitled');
    if(sim){
      const m=q.start.model;
      Object.assign(m.initial,{fee:4,paper:3});
      m.next.paperCost=['+',m.next.paperCost,['*',['-','load',5],[-36,-72,-18,-18][i]]];
      if(i===3)m.next.paperCost=['+',m.next.paperCost,['*',['-','fee',4],2]];
    }else{
      const l=q.start.rehearse.painting.layers;
      l[0].offset=[22,0];
      l[1].offset=[76,0];
      const [a,b]=[[2,2],[8,8],[4,7],[7,4]][i];
      const bar=(x,y)=>({tool:'fill',color:'#273c54',points:[[x,18],[y,18],[y,40],[x,40]]});
      l[1].marks=[bar(40,40+a),bar(62-b,62)];
    }
    group.neighbours.push((await call(q)).from);
  }
}
writeFileSync(resolve(root,'seed.json'),JSON.stringify({dispatch,harbour}));
