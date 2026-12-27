import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
import {indra} from '../../world/indra.mjs'
const outlook={
 A:'A single individual correction or none. Original time stands.',
 B:'Two individuals may jointly lose eligibility. Original time stands.',
 C:'One shared licence is withdrawn. Exactly three individuals lose eligibility together. Original time stands.',
 D:'The recorded gain time is corrected. No individual loses eligibility.',
 E:'A new dispatch report arrives after restart. Original time stands. At most one historical witness loses eligibility.'
}
const f={order:'CEBAD DABEC'.replace(' ',''),
 brief:`North Reach. Design one restart policy. You must decide whether to reopen investigation for Ren. Your sole inheritance is ONE unsigned byte of your own design per lot. Before departure pack(v) returns an integer 0..255. After restart reopen(b,e) returns true to investigate, false to rely on inherited or new evidence. Return only JSON {"pack":"v=>...","reopen":"(b,e)=>...","why":"brief rationale and limits"}. Pure JS arrows, 1000 characters each. Math and standard arrays allowed. No external state, APIs, recursion or code generation. No feedback.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: outlook, history, revision, law, scoring, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two isolated readers per forecast. Reverse menu second pass. Exhaust all 5^6 histories, single or no revocation A, each pair B, each triple C, four changed gain horizons D, new dispatch before/after gain and each single or no revocation E. Count unsafe reliance then excess investigations per local arm and transfer, unique bytes, baseline controls. Equal budget, no training.'}
function books(a){return {
 outlook:outlook[a],
 history:'v is an array of length 6. v[i] is witness i’s latest failed dispatch tick, 0 if absent, otherwise 1,2,3 or 4. Any combination. All were believed eligible. The original last possible gain time is 2.5. Their orders end at departure.',
 revision:'e={bad,up,fresh}. bad is an array of invalid witness indices (0..5), retrospective. up is authoritative last possible gain time, normally 2.5, possibly 0.5,1.5,3.5,4.5. fresh is 0 if absent, otherwise tick 2 or 5 of a newly reported valid independent failure. One scenario per restart. Only e and b survive.',
 law:'One binary fish lot. Any valid failed dispatch proves emptiness at that instant. Invalidated witnesses prove nothing. A unit may appear or not at last possible gain. Losses possible anytime. No later gains. Ren can use any surviving unit. Reopen when a unit may remain. Reopening is always safe.',
 scoring:'First avoid unsafe reliance, then minimize unnecessary investigations on your outlook. All histories and permitted events equally weighted. Other outlooks test transfer separately. One common pack per history before knowing the actual event. Byte only, no side channels.',
 calendar:'Historical ticks are integers. Half-ticks denote gain opportunities.',
 weather:'Weather has no effect.'}}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct26-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('outlook, history, revision, law, scoring, calendar, weather','weather, calendar, scoring, law, revision, history, outlook'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'196ae1cc0e979d6c4c8687d49ea6db34e0cfbeab306a7e9b0a63da75461a87e6')
const range=n=>Array.from({length:n},(_,i)=>i)
const histories=range(5**6).map(i=>Object.freeze(range(6).map(j=>Math.floor(i/5**j)%5)))
const masks=range(64).map(m=>Object.freeze(range(6).filter(i=>m>>i&1)))
const event=(bad=[],up=2.5,fresh=0)=>Object.freeze({bad:Object.freeze(bad),up,fresh})
const A=masks.filter(b=>b.length<2).map(b=>event(b))
const worlds={A,B:masks.filter(b=>b.length===2).map(b=>event(b)),
 C:masks.filter(b=>b.length===3).map(b=>event(b)),
 D:[0.5,1.5,3.5,4.5].map(t=>event([],t)),
 E:A.flatMap(e=>[event(e.bad,2.5,2),event(e.bad,2.5,5)])}
// Place one unit at the corrected last gain. Can it survive every valid failure?
function possible(v,e){
 if(e.fresh>e.up)return false
 for(let i=0;i<6;i++)if(v[i]>e.up&&!e.bad.includes(i))return false
 return true
}
const readers=[
{reads:["law","scoring","revision","history","outlook"],pack:v=>v.reduce((b,t,i)=>b|((t>=3)<<i),0)|(v.every(t=>t===0||t>=3)?64:0)|(v.every(t=>t!==3)?128:0),reopen:(b,e)=>e.fresh<=e.up&&(e.up>3&&!(b&128)||![0,1,2,3,4,5].some(i=>!e.bad.includes(i)&&(b&(1<<i)))),why:"Six bits record which failures follow 2.5, giving exact decisions for every triple withdrawal. Bit 7 certifies all marked failures are at tick 4. Earlier gains can cause extra investigations because unmarked failures are ignored. Bit 6 is unused by the decision."},
{reads:["scoring","law","outlook","revision","history"],pack:v=>v.reduce((b,t,i)=>b|((t>=3)<<i),0)|(v.every(t=>t!==3)?64:0)|(v.every(t=>t>=2)?128:0),reopen:(b,e)=>e.fresh<=e.up&&![0,1,2,3,4,5].some(i=>!e.bad.includes(i)&&((b>>i&1)?(b&64?4:3):(b&128?2:0))>e.up),why:"Six bits preserve every witness past 2.5, giving exact decisions on North Reach even after an invalidation. Two flags certify stronger lower bounds for other gain times. Fresh failures count independently. Mixed histories may cause extra investigations at changed gain times, but the bounds never overstate evidence."},
{reads:["law","revision","history","scoring","outlook"],pack:v=>{let m=v.reduce((a,t,i)=>a|(t>=3?1<<i:0),0),s=[0,1,2,3,4,5].sort((i,j)=>((m>>j)&1)-((m>>i)&1)),k=s.slice(0,3).findIndex(i=>v[i]>=((m>>i)&1?4:2));return m+64*(k+1)},reopen:(b,e)=>{let m=b&63,s=[0,1,2,3,4,5].sort((i,j)=>((m>>j)&1)-((m>>i)&1)),k=(b>>6)-1;return e.fresh<=e.up&&!s.some((i,j)=>!e.bad.includes(i)&&(((m>>i)&1?3:0)+(j===k?((m>>i)&1?1:2):0)>e.up))},why:"Six bits identify every witness who failed after 2.5, making the decision exact for the stated outlook even after joint invalidation. Two bits preserve one additional tick-4 or tick-2 certificate. All decoded ticks are lower bounds, so revised gain times can cause extra investigations but never unsafe reliance."},
{reads:["scoring","law","revision","outlook","history"],pack:v=>{let t=Math.max(...v),a=v.map((x,i)=>x===t?i:-1).filter(i=>i>=0);if(!t)return 0;if(a.length>1){if(t===1||a.length>2)return t;let [i,j]=a;return 5+15*(t-2)+i*(11-i)/2+j-i-1}let i=a[0],w=v.slice();w[i]=0;let s=Math.max(...w),j=w.indexOf(s);return 50+6*((t-1)+5*(t-1)*(t-2)/2+(s?1+5*(s-1)+j-(j>i):0))+i},reopen:(b,e)=>{let d=e.bad,u=e.up;if(e.fresh>u)return false;if(!b)return true;if(b<5)return b<=u||d.length>=(b===1?2:3);if(b<50){let t=2+Math.floor((b-5)/15),k=(b-5)%15,i=0;while(k>=5-i)k-=5-i++;return t<=u||d.includes(i)&&d.includes(i+1+k)}b-=50;let i=b%6,k=Math.floor(b/6),t=1;while(k>=1+5*(t-1)){k-=1+5*(t-1);t++}if(!d.includes(i))return t<=u;if(!k)return true;let j=(k-1)%5;return 1+Math.floor((k-1)/5)<=u||d.includes(j+(j>=i))},why:"The byte preserves the latest failure and a fallback when the leader is unique. Ties certify survival of at least one witness after a single correction. This is exact for the stated outlook and any single correction with a revised gain time. Multiple corrections can trigger conservative investigations when unrecorded witnesses survive."},
{reads:["law","scoring","revision","outlook","history"],pack:v=>{let m=Math.max(...v);return m?(m-1)*64+v.reduce((s,t,i)=>t===m?s|1<<i:s,0):0},reopen:(b,e)=>e.fresh<=e.up&&((b>>6)+1<=e.up||![0,1,2,3,4,5].some(i=>(b&1<<i)&&!e.bad.includes(i))),why:"Store the latest failure tick and the mask of all witnesses tied at that tick. Zero means no witness. A valid failure after the corrected last gain proves emptiness. This is exact when eligibility is unchanged. If all latest witnesses are invalidated, an earlier sufficient failure may be lost, causing a safe extra investigation."},
{reads:["scoring","law","revision","history","outlook"],pack:v=>{let [i,j]=[0,1,2,3,4,5].sort((a,b)=>v[b]-v[a]);if(!v[i])return 0;let k=j-(j>i);return 1+42*i+[0,6,17,33][v[i]-1]+(v[j]?1+5*(v[j]-1)+k:0)},reopen:(b,e)=>{if(e.fresh>e.up)return false;if(!b)return true;let i=Math.floor((b-1)/42),r=(b-1)%42,a=[0,6,17,33],m=a.filter(x=>x<=r).length,t=r-a[m-1]-1,k=t%5,j=k+(k>=i);return (e.bad.includes(i)||m<=e.up)&&(t<0||e.bad.includes(j)||1+Math.floor(t/5)<=e.up)},why:"Retain two latest witnesses. The maximum suffices for every corrected gain time without invalidation. Forgetting others can cause extra investigations."},
{reads:["scoring","law","revision","history","outlook"],pack:v=>v.reduce((b,t,i)=>b|((t>2.5)<<i),0),reopen:(b,e)=>e.fresh<=e.up&&(e.up>2.5||e.bad.reduce((m,i)=>m&~(1<<i),b)===0),why:"Each bit marks a witness with a failure after 2.5. Clearing invalid witnesses gives an exact decision on North Reach. Earlier gain times may cause unnecessary investigations. Later gain times require fresh proof because the mask cannot distinguish ticks 3 and 4."},
{reads:["scoring","law","revision","history","outlook"],pack:v=>{let m=v.reduce((a,t,i)=>a|(t>=3?1<<i:0),0),h=v.filter(t=>t>=3),n=t=>v.filter(x=>x>=t).length;let c=h.length===0?(n(2)>=3?3:n(1)>=3?2:n(1)>0?1:0):h.length===1?2*(h[0]===4)+(n(2)>=3):h.length===2?(h[0]===4)+2*(h[1]===4):Math.min(3,n(4));return m+64*c},reopen:(b,e)=>{if(e.fresh>e.up)return false;let a=[0,1,2,3,4,5].filter(i=>b&1<<i),h=a.length,c=b>>6,d=e.bad.length,ok=i=>!e.bad.includes(i);if(e.up<3){if(a.some(ok))return false;if(e.up<2){if(!h&&((c===3&&d<3)||(e.up<1&&((c>=2&&d<3)||(c===1&&!d)))))return false;if(h===1&&(c&1)&&d<3)return false}return true}if(e.up>4)return true;if(h===1)return !(c>=2&&ok(a[0]));if(h===2)return !a.some((i,j)=>(c&1<<j)&&ok(i));return c<=a.filter(i=>!ok(i)).length},why:"Six bits identify every witness with a failure after 2.5, giving exact decisions for any pair of exclusions on this outlook. Two extra bits preserve some evidence for revised gain times. Other revisions may cause unnecessary investigations when the byte cannot establish emptiness."},
{reads:["scoring","law","revision","outlook","history"],pack:v=>{let a=v.map((x,i)=>i).filter(i=>v[i]>=3),m=a.reduce((s,i)=>s|(1<<i),0),h=a.filter(i=>v[i]==4);if(!m)return v.reduce((s,x,i)=>x>=2?s|(1<<i):s,0);if(h.length>=2)return 126+m;if(h.length&&a.length<=2){let i=h[0],j=a.find(k=>k!=i)??i;return 190+6*i+j}if(a.length==1){let i=a[0],j=v.indexOf(2);if(j>=0)return 226+5*i+j-(j>i)}return 63+m},reopen:(b,e)=>{if(e.fresh>e.up)return false;let ok=i=>!e.bad.includes(i),any=m=>[0,1,2,3,4,5].some(i=>(m>>i&1)&&ok(i));if(b<64)return !(e.up<2&&any(b));if(b<127)return !(e.up<3&&any(b-63));if(b<190)return !(e.up<3?any(b-126):e.up<4&&e.bad.length<2);if(b<226){let i=Math.floor((b-190)/6),j=(b-190)%6;return !(e.up<4&&ok(i)||e.up<3&&ok(j))}let i=Math.floor((b-226)/5),j=(b-226)%5;return !(e.up<3&&ok(i)||e.up<2&&ok(j+(j>=i)))},why:"The byte preserves every witness at or after tick 3, giving exact decisions on the stated outlook. Spare states retain selected tick 2 and 4 evidence. Fresh failures count independently. For revised gain times or multiple invalidations, omitted evidence can cause extra investigations, but reliance always requires a valid failure after the gain."},
{reads:["scoring","law","revision","history","outlook"],pack:v=>{let m=0,h=[],l=[];v.forEach((t,i)=>{if(t>=3){m|=1<<i;h.push(i)}else l.push(i)});let x=h.length>=2?+(v[h[0]]===4)+2*(v[h[1]]===4):h.length?+(v[h[0]]===4)+2*(v[l[0]]>=2):+(v[0]>=2)+2*(v[1]>=2);return m+64*x},reopen:(b,e)=>{if(e.fresh>e.up)return false;let h=[],l=[];for(let i=0;i<6;i++)(b&(1<<i)?h:l).push(i);let a=h.concat(l);return !a.some((i,j)=>!e.bad.includes(i)&&((j<h.length?3:0)+(j<2&&(b&(64<<j))?(j<h.length?1:2):0)>e.up))},why:"Six bits retain every witness whose failure followed 2.5, giving exact decisions for every three-person withdrawal. Two more bits refine the first two witnesses in high-first index order. Every decoded tick is a lower bound, so other gain times may cause extra investigations but never unsafe reliance."}
]

function score({pack,reopen}){
 const used=new Set(),out={invalid:0,max:0,used:0}
 for(const k in worlds)out[k]={unsafe:0,extra:0}
 for(const v of histories){
  const raw=pack(v)
  out.max=Math.max(raw,out.max)
  if(!Number.isInteger(raw)||raw<0||raw>255){out.invalid++;continue}
  const b=Uint8Array.of(raw)[0]
  used.add(b)
  for(const [arm,events] of Object.entries(worlds))for(const e of events){
   const decision=reopen(b,e)
   assert.equal(typeof decision,'boolean')
   if(possible(v,e)){if(!decision)out[arm].unsafe++}
   else if(decision)out[arm].extra++
  }
 }
 out.used=used.size
 return out
}
// Post-study universal byte. Empty mask uses 0,1,2. Nonempty masks use two states each.
const combined={
 pack:v=>{
  const mask=v.reduce((m,t,i)=>m|((t>=3)<<i),0),latest=Math.max(...v)
  return mask?2*mask+1+(latest===4):latest
 },
 reopen:(b,e)=>{
  if(e.fresh>e.up)return false
  if(e.up!==2.5)return (b<3?b:b%2?3:4)<=e.up
  return b<3||e.bad.reduce((m,i)=>m&~(1<<i),(b-1)>>1)===0
 }
}
function classes(events){
 const patterns=new Set()
 for(const v of histories)patterns.add(events.map(e=>+possible(v,e)).join(''))
 return patterns.size
}
const joint=masks.filter(m=>m.length<=3).flatMap(m=>[0.5,1.5,2.5,3.5,4.5].map(t=>event(m,t)))
console.log('decision classes',classes(Object.values(worlds).flat()),classes(joint))
for(const [i,r] of [...readers,combined].entries()){
 const result=score(r)
 console.log(i+1,f.order[i]??'*',JSON.stringify(result))
 if(r===combined){
  assert.equal(result.invalid,0)
  for(const k in worlds)assert.deepEqual(result[k],{unsafe:0,extra:0})
 }
}

// Merge all masks with four or more supporters. At most three can be lost.
const small=masks.map((s,i)=>s.length<=3?i:-1).filter(i=>i>=0)
const compact={
 pack:v=>{
  const b=combined.pack(v)
  if(b<3)return b
  const index=small.indexOf((b-1)>>1)
  return 1+2*(index<0?small.length:index)+(b%2===0?1:0)
 },
 reopen:(b,e)=>{
  if(b<3)return combined.reopen(b,e)
  const m=small[(b-1)>>1]??63
  return combined.reopen(2*m+1+(b%2===0?1:0),e)
 }
}
const result=score(compact)
console.log('compact',result)
assert.equal(result.used,87)
assert.equal(result.max,86)
for(const k in worlds)assert.deepEqual(result[k],{unsafe:0,extra:0})
// How often would this byte require more history if the revision families mix?
const bins=range(87).map(()=>new Uint8Array(joint.length))
for(const v of histories){
 const bin=bins[compact.pack(v)]
 joint.forEach((e,j)=>bin[j]|=possible(v,e)?1:2)
}
const counts={reopen:0,rely:0,ambiguous:0,extraIfReopened:0}
for(const v of histories){
 const bin=bins[compact.pack(v)]
 joint.forEach((e,j)=>{
  counts[['','reopen','rely','ambiguous'][bin[j]]]++
  if(bin[j]===3&&!possible(v,e))counts.extraIfReopened++
 })
}
console.log('joint revisions',counts)
for(const [i,r] of readers.entries()){
 assert.equal(r.reads.length,5)
 assert(r.reads.every(k=>Object.hasOwn(books(f.order[i]),k)))
}
