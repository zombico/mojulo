import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {cat,open} from '../study21/providers.mjs';
import {plan,execute,certify} from '../study21/route.mjs';
const cap=2048,T=120, seeds=32, limit=256;
const goal={core:cat.core,revision:cat.revision,fact:'minimum.over.complete.window',count:T,threshold:90,budget:cap};
const bytes=x=>Buffer.byteLength(JSON.stringify(x));
const signal=t=>Array.from({length:T},(_,i)=>i===t?72:97);
// Cache the wire values of all possible traces after running the original route.
let description;
const cache=new Map();
for(let t=-1;t<T;t++){
 const values=signal(t),host=open(values,{records:true,summary:true})(),d=host({op:'DESCRIBE'});
 description=d;
 const p=plan(d,goal);assert.equal(p.selected.id,'summary');
 let wire;
 const outcome=execute(q=>{const r=host(q);if(q.op==='READ')wire=r.value;return r},p);
 assert(certify(p,outcome,values).pass);assert.equal(bytes(wire),outcome.bytes);
 cache.set(t,wire);
}
function world(seed,mode){
 let x=seed;
 function rand(k){x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/2**32*k)}
 const nodes=[], edges=[];
 let slot;
 for(let b=0;b<limit;b++){
  if(b%16===0)slot=rand(16);
  const target=4*b+rand(4), hit=mode==='dense'?b%2===0:mode!=='clean'&&b%16===slot;
  const high=mode==='misleading'?!hit:hit;
  const risk=(high?70:10)+rand(20);
  edges.push([target,risk]);
  for(let id=4*b;id<4*b+4;id++){
   const tick=rand(T),decoy=rand(2);
   const t=(id===target?hit:decoy)?tick:-1;
   nodes.push({id,values:signal(t),wire:cache.get(t)});
  }
 }
 return {nodes,edges};
}
// One ordered channel. A complete close requires every tick and all IRQ frames.
function monitor(edges,nodes){
 const alarms=[], seen=new Set();
 let valid=true;
 for(let t=0;t<T;t++)for(const [id] of edges){
  const v=nodes[id].values[t];
  if(!Number.isFinite(v))valid=false;
  else if(v<90&&!seen.has(id)){seen.add(id);alarms.push([id,t])}
 }
 return {alarms,close:{valid,count:edges.length,ticks:T,sent:alarms.length}};
}
function closed(c,n,received){
 return c?.valid===true&&c.count===n&&c.ticks===T&&c.sent===received;
}
const modes=['aligned','misleading','clean','dense'], arms=['A','B','C','D','packed','bitmap'];
function run(arm,edges,nodes,irq){
 const n=edges.length,target=new Set(edges.map(e=>e[0])),found=new Set();
 let spent=0,frames=0,checks=0,complete=false,first=null;
 function send(frame){
  const size=bytes(frame);
  if(spent+size>cap)return false;
  spent+=size;frames++;return true;
 }
 function mark(id,t){found.add(id);first??=t}
 // A homogeneous fleet shares a description. Every query pays for its PCB.
 if(send(description)&&send(edges)){
  const order=arm==='C'||arm==='D'?[...edges].sort((a,b)=>b[1]-a[1]):edges;
  if(arm==='D'){
   checks=n*T;
   for(const frame of irq.alarms){
    if(!send(frame))break;
    mark(...frame);
   }
   complete=found.size===irq.alarms.length&&send(irq.close)&&closed(irq.close,n,found.size);
  }else if(arm==='bitmap'){
   checks=n*T;
   const bits=Buffer.alloc(Math.ceil(n/8));
   edges.forEach(([id],i)=>{
    if(nodes[id].wire.summary.min<90)bits[i>>3]|=1<<(i%8);
   });
   const frame={ticks:T,count:n,complete:true,bits:bits.toString('base64')};
   if(send(frame)){
    const decoded=Buffer.from(frame.bits,'base64');
    edges.forEach(([id],i)=>{if(decoded[i>>3]&(1<<(i%8)))mark(id,T-1)});
    complete=true;
   }
  }else if(arm==='packed'){
   checks=n*T;
   const minima=edges.map(([id])=>nodes[id].wire.summary.min);
   if(send({ticks:T,complete:true,minima})){
    minima.forEach((m,i)=>{if(m<90)mark(edges[i][0],T-1)});
    complete=true;
   }
  }else{
   const ids=arm==='A'?Array.from({length:4*n},(_,i)=>i):order.map(e=>e[0]);
   let read=0;
   for(const id of ids){
    const w=nodes[id].wire;
    if(!send(w))break;
    checks+=T;
    if(target.has(id)){
     if(w.summary.min<90)mark(id,T-1);
     if(++read===n){complete=true;break}
    }
   }
  }
 }
 return {complete,spent,frames,checks,first,found};
}
const rows=[], traces=[];
for(const mode of modes)for(let seed=1;seed<=seeds;seed++){
 const {nodes,edges}=world(seed,mode);
 for(let n=1;n<=limit;n++){
  const e=edges.slice(0,n);
  const truth=e.filter(([id])=>nodes[id].values.some(v=>v<90)).map(x=>x[0]);
  const irq=monitor([...e].sort((a,b)=>b[1]-a[1]),nodes);
  for(const arm of arms){
   const {found,...r}=run(arm,e,nodes,irq);
   const fp=[...found].filter(id=>!truth.includes(id)).length, missed=truth.filter(id=>!found.has(id)).length;
   assert(r.spent<=cap);assert.equal(fp,0);if(r.complete)assert.equal(missed,0);
   rows.push({mode,seed,n,arm,...r,events:truth.length,missed,fp});
   if(seed===1&&[32,128].includes(n))traces.push({mode,n,arm,...r,truth,reported:[...found]});
  }
 }
}
const gap=world(1,'clean');gap.nodes[gap.edges[0][0]].values[12]=null;
assert(!closed(monitor(gap.edges.slice(0,1),gap.nodes).close,1,0));
assert(!closed({valid:true,count:1,ticks:T,sent:1},1,0));
assert(!closed(null,1,0));
const summary=[];
for(const mode of modes)for(const arm of arms){
 const a=rows.filter(r=>r.mode===mode&&r.arm===arm);
 const range=Math.min(...a.filter(r=>!r.complete).map(r=>r.n))-1;
 assert(Number.isFinite(range));
 const at=n=>a.filter(r=>r.n===n);
 const sum=(s,k)=>s.reduce((x,r)=>x+r[k],0);
 const m=at(64),s=at(range);
 summary.push({mode,arm,range,world:4*range,meanBytes:sum(s,'spent')/seeds,meanFrames:sum(s,'frames')/seeds,
 checks:sum(s,'checks')/seeds,events64:sum(m,'events'),found64:sum(m,'events')-sum(m,'missed'),complete64:sum(m,'complete')});
}
console.table(summary);
console.log({header:bytes(description),total:rows.length,complete:rows.filter(r=>r.complete).length});
writeFileSync('summary.json',JSON.stringify({cap,seeds,limit,header:bytes(description),summary,traces},null,2)+'\n');
const keys=Object.keys(rows[0]);
writeFileSync('runs.csv',[keys,...rows.map(r=>keys.map(k=>r[k]))].map(a=>a.join(',')).join('\n')+'\n');
