import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {simulator} from '../../simulator.mjs';
import {weatherLog as log,packet,holdout,weather,intervals,target} from './design.mjs';
const fresh=simulator('../../Mandala.html');
const pads={C:[5,3],I:[6,-12]};
function schedule(id){
 const records=readFileSync(id+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
 let plan='',bytes=0;
 if(id==='C'){
  const table=records[0].set;
  assert(records.length===1 && /^[CI]{2}$/.test(table));
  for(let i=0;i<120;i++){plan+=table[packet(i,1)==='C'?0:1];bytes++}
 }else{
  const size=id==='B'?120:20;
  assert.equal(records.length,240/size);
  for(let i=0;i<records.length;i+=2){
   const {see}=records[i],{set}=records[i+1];
   assert.equal(see,packet(plan.length,size));
   bytes+=Buffer.byteLength(see);
   assert(/^[CI]+$/.test(set)&&[1,size].includes(set.length));
   plan+=set.length===1?set.repeat(size):set;
  }
 }
 assert.equal(bytes,120);assert.equal(plan.length,120);
 return plan;
}
function simulate(plan){
 const w=fresh();
 let last='C',rain='',moves=0,trace='';
 for(let t=0;t<120;t++){
  const current=log[120+t],roof=plan[t],ops=[];
  if(current!==rain){
   ops.push({op:'rain',region:'coast',on:current==='C'},{op:'rain',region:'inland',on:current==='I'});
   rain=current;
  }
  if(roof!==last){
   const [x,z]=pads[roof];
   ops.push({op:'move',id:'pavilion',x,z});moves++;last=roof;
  }
  if(ops.length)assert(w.apply(ops).ok);
  w.advance(1);
  const exposed=w.sample(...pads[current]).rain;
  assert.equal(exposed,roof!==current);
  trace+=exposed?'0':'1';
 }
 assert.equal(w.state().tick,120);
 return {plan,trace,moves,protected:trace.split('1').length-1};
}
const pilot=Object.fromEntries([... 'ABCD'].map(id=>[id,simulate(schedule(id))]));
for(const [id,r] of Object.entries(pilot)) console.log(id,r.protected,r.moves);
// Fixed last-sample policy. Each block takes h trailing bytes and holds the last.
const sweep=intervals.map(h=>{
 const counts=holdout.map(seed=>{
  const s=weather(seed);
  let n=0;
  for(let t=0;t<120;t++)n+=Number(s[119+t-t%h]===s[120+t]);
  return n;
 });
 const mean=counts.reduce((a,b)=>a+b,0)/(120*counts.length);
 const passes=counts.filter(n=>n>=120*target).length;
 const theory=Array.from({length:h},(_,i)=>(1+(1-2/15)**(i+1))/2).reduce((a,b)=>a+b,0)/h;
 return {h,mean,passes,theory};
});
console.table(sweep);
writeFileSync('results.json',JSON.stringify({rain:log.slice(120),pilot,sweep},null,2)+'\n');
