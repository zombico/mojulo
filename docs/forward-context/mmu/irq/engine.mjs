import assert from 'node:assert/strict';
export const T=720, cap=6, pilot=121904, seeds=Array.from({length:200},(_,i)=>410003+i*3571);
export function make(seed,stable=false){
 let x=seed;
 const next=()=>((x=(1664525*x+1013904223)>>>0)/4294967296);
 const changes=[140,330,530].map(b=>b+Math.floor(next()*81)-40);
 const flip=[],rain=['C'];
 for(let t=0;t<T;t++){
   const fast=!stable && changes.filter(v=>v<=t).length%2===1;
   const change=next()<(fast?14/15:1/15);
   flip.push(+change);
   rain.push(change?(rain[t]==='C'?'I':'C'):rain[t]);
 }
 return {changes:stable?[]:changes,flip,rain};
}
const sum=a=>a.reduce((x,y)=>x+y,0);
export function run(input,mode,choose,{threshold=6,latency=0,limit=cap}={}){
 assert(['fixed','poll','irq','local'].includes(mode));
 assert(Number.isInteger(limit)&&limit>=0&&limit<=cap);
 let rule='S',ready=16,pending=null,plan='',trace='';
 const calls=[],errors=[];
 for(let t=0;t<T;t++){
   // rain[t] is the previous outcome. No future bit enters the decision.
   if(pending && t===pending.at){rule=pending.rule;pending=null}
   if(t>0)errors.push(+(plan[t-1]!==input.rain[t]));
   const periodic=mode==='poll' && t%120===60;
   const alarm=(mode==='irq'||mode==='local') && t>=ready && sum(errors.slice(-8))>=threshold;
   if((periodic||alarm) && !pending && (mode==='local'||calls.length<limit)){
     const packet=rule+[16,12,8,4].map(n=>sum(input.flip.slice(t-n,t-n+4))).join('');
     const response=mode==='local'?(rule==='S'?'F':'S'):choose(packet);
     if(response===undefined)return {packet,calls};
     assert(['S','F'].includes(response));
     calls.push({t,packet,response});
     if(latency)pending={at:t+latency,rule:response};
     else rule=response;
     ready=t+latency+8;
   }
   const previous=input.rain[t];
   const roof=rule==='S'?previous:(previous==='C'?'I':'C');
   plan+=roof;
   trace+=+(roof===input.rain[t+1]);
 }
 const bytes=T/8+(mode==='local'?0:calls.length*5);
 assert(bytes<=120);
 return {plan,trace,calls,bytes,hits:trace.split('1').length-1};
}
