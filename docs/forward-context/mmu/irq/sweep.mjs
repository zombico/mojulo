import {make,run,seeds,T} from './engine.mjs';
import {writeFileSync} from 'node:fs';
// Secondary scripted comparison. Last eight flips, ties preserve current rule.
const respond=p=>{
 const n=Number(p[3])+Number(p[4]);
 return n===4?p[0]:n>4?'F':'S';
};
const rows=[];
for(const stable of [false,true]){
 for(const [mode,latency] of [['fixed',0],['poll',0],['local',0],...([0,1,2,3,4,8,16,32].map(n=>['irq',n]))]){
  const trials=seeds.map(seed=>run(make(seed,stable),mode,respond,{latency}));
  const avg=fn=>trials.reduce((sum,a)=>sum+fn(a),0)/trials.length;
  rows.push({stable,mode,latency,mean:avg(a=>a.hits)/T,passes:trials.filter(a=>a.hits>=.9*T).length,
    events:avg(a=>a.calls.length),bytes:avg(a=>a.bytes),exhausted:trials.filter(a=>a.calls.length===6).length});
 }
}
console.table(rows);
writeFileSync('sweep.json',JSON.stringify(rows,null,2)+'\n');
