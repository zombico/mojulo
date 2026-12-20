import {board} from './board.mjs';
import {boards} from './data.mjs';
import {oracle} from '../resolve19/sweep.mjs';
import assert from 'node:assert/strict';
const totals={checks:0,ready:0,blocked:0,alternative:0,views:0,states:0};
for(const {cat,description,goals,record} of boards){
 const ids=Object.keys(cat.profiles);
 totals.states+=2**ids.length;
 for(const request of Object.values(goals)){
  totals.views++;
  const goal={core:cat.core,revision:cat.revision,...request};
  const initial=board(cat,description,goal,record);
  const known=new Set(initial.nodes.map(n=>n.id));
  assert.equal(known.size,initial.nodes.length);
  for(const {from,to} of initial.edges)assert.ok(known.has(from)&&known.has(to));
  const obligations=new Set(['goal:request']);
  for(let i=0;i<known.size;i++)for(const e of initial.edges)if(!['input','provides'].includes(e.role)&&obligations.has(e.to))obligations.add(e.from);
  const profiles=[...obligations].filter(x=>x.startsWith('profile:')).map(x=>x.slice(8));
  const facts=[...obligations].filter(x=>x.startsWith('fact:')).map(x=>x.slice(5));
  for(let m=0;m<2**ids.length;m++){
   const installed=ids.filter((p,i)=>m&(1<<i));
   const desc={...description,value:{...description.value,profiles:installed}};
   const b=board(cat,desc,goal);
   const missing=profiles.some(x=>!installed.includes(x));
   const result=missing?null:oracle(cat,desc,{profiles,facts}).winner;
   assert.deepEqual(b.plan.bind?.profiles??null,result);
   assert.deepEqual(b.nodes.filter(n=>n.selected).map(n=>n.name).sort(),result??[]);
   assert.equal(b.proof.state,'unverified');
   totals.checks++;
   if(result){totals.ready++;if(initial.plan.ok&&JSON.stringify(result)!==JSON.stringify(initial.plan.bind.profiles))totals.alternative++}
   else totals.blocked++;
  }
  assert.deepEqual(board(cat,description,goal,record),initial);
 }
}
console.log(JSON.stringify(totals,null,2));
