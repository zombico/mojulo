import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const kit=resolve(process.argv[2]??fileURLToPath(new URL('../../../control/',import.meta.url)));
const load=f=>import(pathToFileURL(join(kit,f)));
const home=mkdtempSync(join(tmpdir(),'consequence-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:join(home,'art')});
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const {modelWork}=await load('lib/machine/model-work.mjs');
const {editionWork}=await load('lib/machine/edition-work.mjs');
const {journeyEdition}=await load('lib/world/journey/edition.mjs');
const {paintingEdition}=await load('lib/graph/visual-development/edition.js');

const model=(work,ctx)=>modelWork({work},ctx);
const edition=(work,ctx={})=>editionWork({work},ctx,q=>q.journey?journeyEdition(q):paintingEdition(q));
const tree=()=>readdirSync(home,{recursive:true}).sort().map(name=>{
  const path=join(home,name);
  return [name,statSync(path).isFile()?createHash('sha256').update(readFileSync(path)).digest('hex'):null];
});
const results=[];
async function check(name,call,source,seek,verify){
  const {from}=source;
  const start=tree();
  const menu=await call({from,seek:{}});
  const answer=await call({from,seek});
  assert.equal(answer.status,'found',JSON.stringify(answer));
  assert(answer.tried<=8&&answer.saved===false);
  assert.equal(answer.proposal.work.from,from);
  assert.deepEqual(tree(),start);
  const changed=await call(answer.proposal.work);
  assert.notEqual(from,changed.from);
  const reopened=await call({from:changed.from});
  const after=await call({from:changed.from,seek:{}});
  assert.equal(after.values[seek.target],answer.after);
  for(const k of seek.keep??[])assert.equal(after.values[k],menu.values[k]);
  assert.deepEqual(await call({from}),source);
  await verify(answer,changed,reopened);
  const {proposal:{work:{from:_,...edit}},from:ignored,next,...reading}=answer;
  const bytes=Buffer.byteLength(JSON.stringify(answer));
  results.push({name,seek,edit,bytes,...reading,verified:after.values[seek.target]});
}
const {start,observe}=JSON.parse(readFileSync(new URL('../prime-14/press.json',import.meta.url)));
const press=await model({start,observe});
await check('print shop',model,press,{target:'printed',eq:152,keep:['rent']},(a,c)=>{
  assert.equal(a.proposal.work.set.batch,8);
  assert.equal(c.evidence.effects.rent.first,null);
  assert.equal(c.evidence.checkedSteps,21);
});
// The volume route meets the target but violates the cost constraint.
const volume=await model({from:press.from,set:{batch:48/7}});
assert.equal(volume.evidence.effects.revenue.after,384);
assert(volume.evidence.effects.shipped.first&&volume.evidence.effects.paperCost.first);
await check('revenue with fixed paper cost',model,press,{target:'revenue',eq:384,keep:['paperCost','shipped']},(a,c)=>{
  assert.deepEqual(a.proposal.work.set,{price:8});
  assert.equal(a.tried,1);
  assert.equal(c.evidence.effects.paperCost.first,null);
});
const restricted=await model({from:press.from,seek:{target:'revenue',eq:384,using:['batch'],keep:['paperCost','shipped']}});
assert.equal(restricted.status,'no match found');
assert.equal(restricted.conflicts,1);
assert(!restricted.proposal);
const protectedGoal={target:'printed',eq:152,keep:['paperCost']};
const refused=await model({from:press.from,seek:protectedGoal});
assert.equal(refused.status,'no match found');
assert(refused.conflicts>0&&!refused.proposal);
results.push({name:'conflicting goal',seek:protectedGoal,status:refused.status,conflicts:refused.conflicts,tried:refused.tried});
const fill=(id,x,color)=>({id,marks:[{tool:'fill',color,points:[[x,12],[x+20,12],[x+20,32],[x,32]]}]});
const painting=await edition({start:{rehearse:{study:'painting',painting:{w:128,h:96,finish:0,
  layers:[fill('lamp',12,'#ffaa00'),fill('wall',12,'#335544'),fill('tree',84,'#224422')]}}}});
await check('occluded lamp',edition,painting,{target:'visible.lamp',atLeast:300,keep:['visible.wall','visible.tree']},(a,c)=>{
  assert.equal(a.before,0);
  assert.equal(c.evidence.visible,a.after);
  assert.equal(c.evidence.outsideCrops,0);
  assert.equal(c.evidence.changedPixels,a.evidence.changedPixels);
});
for(const side of ['left','right']){
  const journey=await edition({start:{journey:{world:{side},play:['W20']}}});
  await check(side+' shrine',edition,journey,{target:'discovered',eq:true,keep:['hp','cleared']},(a,c,r)=>{
    assert(r.state.discovery);
    assert.equal(r.identity,journey.identity);
    assert.equal(c.evidence.losses,0);
    assert(a.proposal.work.play.includes(side==='left'?'A60':'D60'));
  });
}
const crossing=await edition({start:{journey:{world:{spacing:5},play:['W20']}}});
await check('win with health intact',edition,crossing,{target:'mode',eq:'won',keep:['hp','discovered']},(a,c,r)=>{
  assert.equal(r.identity,crossing.identity);
  assert.equal(c.evidence.losses,0);
  assert.equal(r.state.cleared.length,3);
});
// A protected signal returns to its starting value before the displayed sample.
const sparse=await model({start:{model:{initial:{amount:1,first:true,pulse:0,out:0},next:{
  first:false,pulse:['if','first','amount',0],out:'amount'},steps:4,every:4}},observe:['pulse','out']});
const conflict=await model({from:sparse.from,seek:{target:'out',eq:2,keep:['pulse']}});
assert.equal(conflict.conflicts,1);
assert(!conflict.proposal);
const from=press.from;
assert.equal((await model({from,seek:{target:'printed',eq:114}})).tried,0);
assert.equal((await model({from,seek:{target:'printed',eq:152,limit:1}})).status,'no match found');
assert((await model({from,read:'guide'})).seek.includes('seek'));
for(const seek of [[],false,null,{target:'printed',eq:152,using:['printed']},{target:'printed',eq:152,using:[]},{target:'unknown',eq:1},{target:'printed',eq:1,atLeast:2},
    {target:'printed',eq:true},{target:'printed',eq:Infinity},{target:'printed',eq:3,keep:['printed']},
    {target:'printed',eq:3,keep:['absent']},{target:'printed',eq:3,limit:9},{target:'printed',eq:3,limit:0}]){
  await assert.rejects(model({from,seek}));
}
for(const call of [edition,model]){
  const from=call===edition?painting.from:press.from;
  for(const key of ['preview','set','ask','move','play','read'])await assert.rejects(call({from,seek:{},[key]:{}}));
  for(const ctx of [{userRole:'privileged'},{userSpaceId:'other'}])await assert.rejects(call({from,seek:{}},ctx),/operator/);
}
console.log(JSON.stringify(results,null,2));
