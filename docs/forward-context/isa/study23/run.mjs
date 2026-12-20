import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {cap,epoch,price,frame,provision,accept,cold} from './protocol.mjs';
const scenarios={stable:0,one:1,percent:2,tenPercent:3,all:4,replaced:5,mixed:6};
const initial={epoch:epoch(1),rev:0,seq:0};
function schedule(s,n){
 let stamp=initial;
 return (s===6?[0,1,2,0,3,4,5,1]:Array(8).fill(s)).map(kind=>{
  const reset=kind===5,k=[0,1,Math.ceil(n/100),Math.ceil(n/10),n,n][kind];
  stamp={epoch:reset?epoch(stamp.seq+2):stamp.epoch,rev:reset?0:stamp.rev+Number(k>0),seq:stamp.seq+1};
  return {stamp,k,reset};
 });
}
const sum=x=>x.reduce((a,b)=>a+b,0),arms=[...'ABCDE'];
const rows=[],ranges=[],traces=[],blind={windows:0,wrongWindows:0,wrongIds:0,positives:0};
function play(a,s,n,seed,scenario){
 let x=seed;
 function rand(k){x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/2**32*k)}
 const ids=Uint16Array.from({length:n},(_,i)=>4*i+rand(4));
 const frozen=ids.slice();
 const boot=cold(a)?null:provision(a,ids,initial);
 let state=boot?.state;
 const windows=[];
 for(const {stamp,k,reset} of schedule(s,n)){
  const order=Uint16Array.from({length:n},(_,i)=>i);
  for(let i=0;i<k;i++){
   const j=i+rand(n-i);
   [order[i],order[j]]=[order[j],order[i]];
   const b=order[i];ids[b]=4*b+(ids[b]+1+rand(3))%4;
  }
  // All four channels have a 120-tick trace. Old and new targets differ in ID.
  const samples=new Uint8Array(4*n*120).fill(97);
  for(let id=0;id<4*n;id++){
   const t=rand(120);
   if(rand(stamp.seq%2?16:2)===0)samples[id*120+t]=72;
  }
  const bits=Buffer.alloc(Math.ceil(n/8)),oracle=[];
  for(let i=0;i<n;i++){
   const id=ids[i],start=id*120;
   let min=255;
   for(let j=start;j<start+120;j++)min=Math.min(min,samples[j]);
   if(min<90)bits[i>>3]|=1<<(i%8);
   if(samples.subarray(start,start+120).some(v=>v<90))oracle.push(id);
  }
  if(scenario==='paired500'&&a==='D'){
   const stale=oracle.filter(id=>frozen[id>>2]!==id).length;
   blind.windows++;blind.wrongWindows+=Number(stale>0);blind.wrongIds+=stale;blind.positives+=oracle.length;
  }
  const {m,desc,cost,mode}=frame(a,stamp,n,k,reset,ids,order.subarray(0,k),bits);
  assert.equal(cost,price(a,stamp,n,k,reset));assert(cost<=cap);
  const result=accept(cold(a)?null:state,m,stamp,desc,n,stamp.seq);
  assert.deepEqual(result.state.ids,ids);assert.deepEqual(result.failed,oracle);
  state=result.state;windows.push(cost);
  if(seed===1)traces.push({a,scenario,n,...stamp,k,mode,cost,failed:oracle.length});
 }
 const setup=boot?.charges??[];
 return {setup,windows,total:sum(setup)+sum(windows)};
}
for(const [scenario,s] of Object.entries(scenarios)){
 const peaks=Object.fromEntries(arms.map(a=>[a,0]));
 for(let n=1;n<=16384;n++){
  const steps=schedule(s,n);
  for(const a of arms){
   const peak=Math.max(...(s===6?steps:steps.slice(0,1)).map(({stamp,k,reset})=>price(a,stamp,n,k,reset)));
   if(peak<=cap)peaks[a]=n;
  }
 }
 console.log(scenario,peaks);
 for(const a of arms){
  const n=peaks[a];
  const firstOver=Math.max(...schedule(s,n+1).map(({stamp,k,reset})=>frame(a,stamp,n+1,k,reset,new Uint16Array(n+1),new Uint16Array(k),Buffer.alloc(Math.ceil((n+1)/8))).cost));
  assert(firstOver>cap);
  let result;
  for(let seed=1;seed<=32;seed++){
   result=play(a,s,n,seed,scenario);
   rows.push({scenario,a,seed,n,setup:sum(result.setup),live:sum(result.windows),total:result.total});
  }
  ranges.push({scenario,a,n,firstOver,...result});
 }
}
const same=arms.map(a=>({a,n:500,...play(a,6,500,1,'paired500')}));
for(let seed=2;seed<=32;seed++)for(const a of arms)play(a,6,500,seed,'paired500');
console.log(same,blind);
writeFileSync('results.json',JSON.stringify({ranges,same,traces,rows,blind},null,2)+'\n');
