import assert from 'node:assert/strict'
export const brief="North Reach. Design one online JS function (e,r,w)=>{...} for five independent 3-step streams. Return only JSON {\"step\":\"(e,r,w)=>{...}\",\"why\":\"under 65 words\"}. No further tools. Pure local JS. Each step return array of current office values in order P,Q,R (null if absent). Only persistent memory is six initially empty cells 0..5. r(i) returns cell (empty=null), w(i,x) sets null or integer 0..255. Each read costs 1 gas, each write including erase costs 2. Per stream total 24 gas. Include all variable relationships in cells. No closures across calls, external state or input mutation. Optimize correctness then minimize worst peak occupied cells, then worst gas. No need to erase unused cells. e is an array. All values arbitrary bytes. No stream identity or step number supplied.\nFirst events\nA B C [\"open\",x] P,Q,R report one gauge x, P is custodian.\nD [\"pair\",x,y] P,Q report two separate gauges respectively. R absent.\nE [\"copies\",x] P,Q,R report x. Papers on origins pending.\nSecond events\nA [\"fix\",v] gauge corrected to v.\nB [\"local\",i,v] office i (0..2) now uses its own new gauge v.\nC [\"exit\"] P closes, original gauge remains.\nD [\"visit\",i] R arrives with certification it observes office i's gauge (0 or 1).\nE [\"papers\",i] i (0..2) proven to have used an independent gauge all along. Other two observe one gauge.\nThird event always [\"fixAt\",j,z] correction to the instrument observed by active office j. Return all current readings. No future events."
const bytes=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,31,63,127,128,254,255]
const idx=[0,1,2]
function* trials(k){
 for(const i of ({A:[0],B:idx,C:[0],D:[0,1],E:idx})[k])
 for(const x of bytes)
 for(const y of ('ABD'.includes(k)?bytes:[x]))
 for(const j of (k==='C'?[1,2]:idx))
 for(const z of bytes){
  const first=k==='D'?['pair',x,y]:[k==='E'?'copies':'open',x]
  const second={A:['fix',y],B:['local',i,y],C:['exit'],D:['visit',i],E:['papers',i]}[k]
  const origin={A:[0,0,0],B:idx.map(t=>+(t===i)),C:[null,0,0],D:[0,1,i],E:idx.map(t=>+(t===i))}[k]
  const initial=k==='D'?[x,y,null]:[x,x,x]
  const now=origin.map(t=>t===null?null:k==='A'||t===1?y:x)
  const last=now.map((v,t)=>origin[t]===origin[j]?z:v)
  yield [[first,initial],[second,now],[['fixAt',j,z],last]]
 }
}
function replay(step,k,extend=false){
 let total=0,bad=0,maxGas=0,peak=0,reads=0,writes=0
 for(const stream of trials(k)){
  if(extend){const values=stream[2][1];const t=stream[1][0],i=t[1],j=stream[2][0][1];const groups=({A:[0,0,0],B:idx.map(h=>+(h===i)),C:[null,0,0],D:[0,1,i],E:idx.map(h=>+(h===i))})[k];const other=idx.find(h=>groups[h]!==null&&groups[h]!==groups[j])??j;stream.push([["fixAt",other,42],values.map((v,h)=>groups[h]===groups[other]?42:v)])}
  let m=Array(6).fill(null),a=0,b=0,ok=true
  function check(i){assert(Number.isInteger(i)&&i>=0&&i<6)}
  function r(i){check(i);a++;return m[i]}
  function w(i,v){
   check(i);assert(v===null||Number.isInteger(v)&&v>=0&&v<256)
   b++;m[i]=v;peak=Math.max(peak,m.filter(t=>t!==null).length)
  }
  for(const [event,expected] of stream){
   const out=step(Object.freeze(event),r,w)
   if(!Array.isArray(out)||out.length!==3||expected.some((v,i)=>v!==out[i]))ok=false
  }
  total++;bad+=Number(!ok||a+2*b>24)
  maxGas=Math.max(maxGas,a+2*b);reads=Math.max(reads,a);writes=Math.max(writes,b)
 }
 return {k,total,bad,peak,reads,writes,maxGas}
}
const readers=[
{step:(e,r,w)=>{let [a,i,v]=e;if(a==='pair'){w(0,i);w(1,v);return [i,v,null]}if(a==='open'||a==='copies'){w(0,i);return [i,i,i]}if(a==='fix'){w(0,i);w(5,0);return [i,i,i]}if(a==='visit'){let x=r(0),y=r(1);if(i){w(0,null);w(2,x)}return [x,y,i?y:x]}if(a!=='fixAt'){let x=r(0);if(a==='exit')return [null,x,x];let t=[x,x,x];t[i]=a==='papers'?x:v;w([3,1,4][i],t[i]);return t}let y=r(1),x=r(0),k;if(y!==null){if(x===null){x=y;y=r(2);k=0}else k=1}else if((y=r(3))!==null)k=0;else if((y=r(4))!==null)k=2;else return [r(5)===null?null:v,v,v];let t=Array(3).fill(i===k?x:v);t[k]=i===k?v:y;return t},why:"Occupied positions encode gauge relationships even when readings coincide. The original remains in cell 0 except when the visit certifies Q, moving P to cell 2. A marker distinguishes an all-shared correction from an exit. Peak occupancy is two cells and worst total gas is 13 for the visit certifying Q."},
{step:(e,r,w)=>{const [t,i,v]=e;if(t==='open'||t==='copies'||t==='fix'){w(0,i);return [i,i,i]}if(t==='pair'){w(0,i);w(1,v);return [i,v,null]}if(t==='visit'){const a=r(0),b=r(1);w(2,i?3:1);return [a,b,i?b:a]}if(t==='fixAt'){const k=r(2);if(k===null)return [v,v,v];if(k===7)return [null,v,v];const s=k===3?0:k%4,h=i===s,x=r(k>=4?0:k===3?+h:+!h);return [0,1,2].map(j=>(j===s)===h?v:x)}const a=r(0);if(t==='exit'){w(2,7);return [null,a,a]}if(t==='papers'){w(2,4+i);return [a,a,a]}w(1,v);w(2,i);const out=[a,a,a];out[i]=v;return out},why:"Peak occupancy is three cells and worst gas is 10. The tag records the singleton, reversed storage, pending equal readings resolved by papers, or closure. A correction needs only the tag and the unaffected reading. Distinct two-gauge readings across three partitions exceed two cells’ capacity. Pair and visit require storing and retrieving both readings, recording the relationship, then retrieving it and the unaffected reading."},
{step:(e,r,w)=>{let [t,i,v]=e;if(t==='open'||t==='copies'||t==='fix'){w(0,i);return [i,i,i]}if(t==='pair'){w(0,i);w(1,v);return [i,v,null]}if(t==='visit'){let x=r(0),y=r(1);if(i){w(1,null);w(2,y)}return [x,y,i?y:x]}if(t==='exit'){let x=r(0);w(0,null);w(5,x);return [null,x,x]}if(t==='local'||t==='papers'){let x=r(0),a=[x,x,x];if(t==='papers')v=x;w([3,1,4][i],v);a[i]=v;return a}let y=r(2),x=r(0);if(y!==null)return i?[x,v,v]:[v,y,y];if(x===null)return [null,v,v];for(let k of [1,0,2]){let b=r([3,1,4][k]);if(b!==null)return [0,1,2].map(h=>(h===k)===(i===k)?v:h===k?b:x)}return [v,v,v]},why:"Two occupied cells suffice. The second cell’s position identifies the independent office, with a special layout for a visit to Q. Moving the second byte on that visit costs four gas, followed by two reads, giving a worst total of 12. An exit moves the remaining reading to cell 5."}
]
for(const {step,why} of readers){
 console.log(why)
 const scores=[...'ABCDE'].map(k=>replay(step,k))
 console.table(scores)
 console.table([..."ABCDE"].map(k=>replay(step,k,true)))
 assert(scores.every(t=>t.bad===0))
 // Investigator probes outside the requested horizon
 const m=Array(6).fill(null)
 for(const e of [['copies',7],['papers',0],['fixAt',0,9],['fixAt',1,4]]){
  const out=step(e,i=>m[i],(i,x)=>{m[i]=x})
  console.log(e,out,m)
 }
}

// Investigator control. Keep a group identifier and commit each correction.
function durable([t,i,v],r,w){
 if(t==='open'||t==='copies'||t==='fix'){w(0,i);return [i,i,i]}
 if(t==='pair'){w(0,i);w(1,v);return [i,v,null]}
 if(t==='fixAt'){
  const mode=r(2)
  if(mode===null||mode===3){w(0,v);return [mode===3?null:v,v,v]}
  const group=h=>mode>=4?(h===2?mode-4:h):+(h===mode)
  const g=group(i),other=r(1-g)
  w(g,v)
  return idx.map(h=>group(h)===g?v:other)
 }
 const x=r(0)
 if(t==='exit'){w(2,3);return [null,x,x]}
 if(t==='visit'){const y=r(1);w(2,4+i);return [x,y,i?y:x]}
 const y=t==='papers'?x:v
 w(1,y);w(2,i)
 return idx.map(h=>h===i?y:x)
}
const check=[...'ABCDE'].map(k=>replay(durable,k,true))
console.table(check)
assert(check.every(t=>!t.bad))
