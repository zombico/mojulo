import {resolve} from './resolve.mjs';
import assert from 'node:assert/strict';
// Independent oracle. Enumerate every installed subset; accept only if all
// selected profiles can be built from scratch in topological order.
export function oracle(cat,d,g){
 const ids=d.value.profiles.filter(id=>cat.profiles[id]).sort();
 let winner=null,ties=0;
 for(let mask=0;mask<2**ids.length;mask++){
  const set=ids.filter((_,i)=>mask&(1<<i));
  if(winner&&set.length>winner.length)continue;
  if(![cat.addressProfile,...g.profiles].every(p=>set.includes(p)))continue;
  if(!g.facts.every(f=>set.some(id=>cat.profiles[id].provides.includes(f))))continue;
  const built=new Set();
  for(let i=0;i<set.length;i++){
   const next=set.find(p=>!built.has(p)&&cat.profiles[p].requires.every(dep=>built.has(dep)));
   if(!next)break;
   built.add(next);
  }
  if(built.size!==set.length)continue;
  if(!winner||winner.length>set.length){winner=set;ties=1}
  else {ties++;if(JSON.stringify(set)<JSON.stringify(winner))winner=set}
 }
 return {winner,ties};
}
export function sweep(count=10000,seed=192026){
 let state=seed;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
 const pick=a=>a[Math.floor(rand()*a.length)];
 const stats={seed,count,solved:0,impossible:0,tiedMinima:0,errors:{},sizes:{}};
 for(let i=0;i<count;i++){
  const ids=Array.from({length:4+Math.floor(rand()*6)},(_,j)=>'p'+j+'/1');
  const facts=['a','b','c','d'];
  const profiles={'addr/1':{provides:[],requires:[]}};
  for(const id of ids)profiles[id]={provides:facts.filter(()=>rand()<.35),requires:rand()<.05?['missing/1']:ids.filter(()=>rand()<.115)};
  const cat={schema:'mojulo-capabilities/1',core:'mojulo/1',revision:'sweep',addressProfile:'addr/1',profiles};
  const desc={ok:true,value:{core:cat.core,profiles:['addr/1',...ids.filter(()=>rand()<.83)],resource:{address:'addr/1'}}};
  const goal={core:cat.core,revision:cat.revision,profiles:rand()<.25?[pick(ids)]:[],facts:[pick(facts),pick(facts),pick(facts)]};
  const got=resolve(cat,desc,goal),{winner,ties}=oracle(cat,desc,goal);
  assert.deepEqual(got.bind?.profiles??null,winner,'case '+i);
  if(!winner){stats.impossible++;stats.errors[got.error]=(stats.errors[got.error]??0)+1}
  else {stats.solved++;if(ties>1)stats.tiedMinima++;stats.sizes[winner.length]=(stats.sizes[winner.length]??0)+1}
 }
 return stats;
}
if(process.argv[1]===new URL(import.meta.url).pathname)console.log(JSON.stringify(sweep(),null,2));
