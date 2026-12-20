import {holdout,weather,target} from './design.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
// Secondary analysis. Extend each seed past the primary 120 ticks.
function extend(seed,length){
 let x=seed;
 const draw=()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/2**32);
 let pad=draw()<.5?'C':'I',s='';
 for(let i=0;i<120+length;i++){
   if(draw()<1/15)pad=pad==='C'?'I':'C';
   s+=pad;
 }
 assert.equal(s.slice(0,240),weather(seed));
 return s;
}
const horizon=[1,2,3,4,5,10,20].map(h=>{
 const ticks=120*h;
 const successes=holdout.map(seed=>{
  const s=extend(seed,ticks);
  let n=0;
  for(let j=0;j<120;j++){
   const t=120+j*h,roof=s[t-1];
   for(let k=0;k<h;k++) n+=Number(roof===s[t+k]);
  }
  return n;
 });
 return {ticks,seconds:ticks/20,mean:successes.reduce((a,b)=>a+b,0)/(200*ticks),passes:successes.filter(n=>n>=ticks*target).length};
});
console.table(horizon);
writeFileSync('horizon.json',JSON.stringify(horizon,null,2)+'\n');
// For fixed intervals the next protected-tick probability decreases with age.
// Equalize interval lengths to maximize expected protected ticks.
function expected(ticks){
 const base=Math.floor(ticks/120),extra=ticks%120;
 let total=0;
 for(let d=1;d<=base+1;d++)total+=(d<=base?120:extra)*(1+(13/15)**d)/2;
 return total/ticks;
}
let bound=120;
while(expected(bound+1)>=target)bound++;
const results=[];
for(const ticks of [bound,bound+1]){
 const counts=holdout.map(seed=>{
   const s=extend(seed,ticks);
   let n=0;
   for(let j=0;j<120;j++){
     const start=120+Math.floor(j*ticks/120),end=120+Math.floor((j+1)*ticks/120);
     for(let t=start;t<end;t++) n+=Number(s[t]===s[start-1]);
   }
   return n;
 });
 results.push({ticks,expected:expected(ticks),mean:counts.reduce((a,b)=>a+b,0)/(ticks*200),passes:counts.filter(n=>n>=ticks*target).length});
}
console.table(results);
writeFileSync('bound.json',JSON.stringify(results,null,2)+'\n');
