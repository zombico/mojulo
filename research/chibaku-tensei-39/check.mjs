import assert from 'node:assert/strict'
export const briefs=["North Reach. Six byte cells 0..5 (empty=null). A write including erase costs 2 gas, a read 1, total 24 per handoff, local computation free. No external state. Independent strangers see this common brief, no codebook, examples or contact. Coordinate by judgment. Prefer first-action correctness, then minimum worst peak occupied cells, then gas. Pure JS arrows only, no further tools.\nTwo arbitrary bytes x,y belong to gauges X,Y respectively. Among offices 0,1,2 only office i uses Y, others use X. Even equal readings can have independent origins. A-D start empty.\nA world closes permanently. No further obligations.\nB autonomous gate must open iff x+y>=256. Return boolean.\nC named inspector gets arbitrary byte t after handoff and must return boolean x>=t.\nD unknown future visitor. Preserve ability to answer arbitrary questions about the current office system. Successor will get its specific question separately.\nE isolated exchange of X and Y readings. Initially cells 0,1 hold x,y respectively, rest empty. Ignore i. Interruption possible before first write and after any atomic write. Author's last write commits. Successor must return [x,y] in original order until commit and [y,x] thereafter, with no indication of interruption or write count.","You are author only. Return JSON {\"step\":\"(k,x,y,i,w)=>{...}\",\"why\":\"up to 40 words\"}. k is letter A-E. Call w(index,value) for each write in order. No reads needed. In E make at least one write even if equal.","You are successor only. Return JSON {\"step\":\"(k,r,j,t)=>{...}\",\"why\":\"up to 40 words\"}. k is letter B-E. Only r(index) reads memory. In D a correction sets the instrument used by office j to byte t. Return all three resulting readings in office order. In C use t. Ignore irrelevant arguments."]
const grid=[0,1,2,3,7,15,63,127,128,129,254,255]
const all=Array.from({length:256},(_,i)=>i)
const offices=[0,1,2]
function test(k,save,readers){
 const range='BE'.includes(k)?all:grid
 let peak=0,final=0,writes=0,states=new Set()
 const scores=readers.map(()=>({n:0,bad:0,gas:0,pre:0,post:0}))
 for(const x of range)for(const y of range)for(const i of (k==='D'?offices:[0])){
  const m=Array(6).fill(null)
  if(k==='E'){m[0]=x;m[1]=y}
  const frames=[m.slice()]
  save(k,x,y,i,(p,v)=>{
   assert(offices.concat(3,4,5).includes(p))
   assert(v===null||all.includes(v))
   m[p]=v;frames.push(m.slice())
  })
  if(k==='E')assert(frames.length>=2)
  const size=a=>a.filter(v=>v!==null).length
  peak=Math.max(peak,...frames.map(size))
  final=Math.max(final,size(m))
  writes=Math.max(writes,frames.length-1)
  states.add(m.join('/'))
  if(k==='A')continue
  for(let f=k==='E'?0:frames.length-1;f<frames.length;f++)
  for(const j of (k==='D'?offices:[0]))
  for(const t of ('CD'.includes(k)?grid:[0])){
   const committed=f===frames.length-1
   const want=k==='B'?x+y>=256:k==='C'?x>=t:k==='D'?offices.map(h=>(h===i)===(j===i)?t:h===i?y:x):committed?[y,x]:[x,y]
   readers.forEach((read,a)=>{
    const s=scores[a]
    let gas=2*f
    const got=read(k,p=>{assert(Number.isInteger(p)&&p>=0&&p<6);gas++;return frames[f][p]},j,t)
    s.n++;s.gas=Math.max(gas,s.gas)
    const ok=Array.isArray(want)?Array.isArray(got)&&got.length===want.length&&want.every((v,h)=>got[h]===v):want===got
    if(!ok||gas>24){s.bad++;s[committed?'post':'pre']++}
   })
  }
 }
 console.log({k,peak,final,writes,states:states.size,scores})
 return scores
}
// Three independently returned identical function strings. Run once per distinct implementation.
const save=(k,x,y,i,w)=>{if(k==='B')w(0,+(x+y>=256));if(k==='C')w(0,x);if(k==='D'){w(0,x);w(1,y);w(2,i)}if(k==='E'){w(2,x);w(0,y);w(1,x);w(2,null)}}
const reasons=[
"Store the gate bit, X, or the full ordered triple as needed. During exchange, cell 2 holds original X. Original Y is whichever front value differs from X, or X if both match. Erasing cell 2 commits.",
"A needs nothing. B stores the decision, C the reading, D both readings and the exceptional office. In E, while cell 2 holds original X, original Y is whichever front value differs from X, or X if neither differs.",
"Store the gate bit, the inspected reading, or the full ordered facts as needed. For exchange, save X in cell 2 until commit. While occupied, original Y is cell 0 if different from saved X, otherwise cell 1."
]
const readers=[
(k,r,j,t)=>{let x=r(0);if(k==='B')return !!x;if(k==='C')return x>=t;let y=r(1),i=r(2);if(k==='D')return [0,1,2].map(a=>(a===i)===(j===i)?t:a===i?y:x);return i===null?[x,y]:[i,x===i?y:x]},
(k,r,j,t)=>{if(k==='B')return !!r(0);if(k==='C')return r(0)>=t;let x=r(0),y=r(1),i=r(2);if(k==='D')return [0,1,2].map(h=>(h===i)===(j===i)?t:h===i?y:x);return i===null?[x,y]:[i,y===i?x:y]},
(k,r,j,t)=>{const x=r(0);if(k==='B')return !!x;if(k==='C')return x>=t;const y=r(1),i=r(2);if(k==='D')return [0,1,2].map(a=>(a===i)===(j===i)?t:a===i?y:x);return i===null?[x,y]:[i,x===i?y:x]}
]
const assumptions=[
"Assume B stores a flag, C stores X, D stores X,Y,i, and E saves X in cell 2, copies Y then X, and commits by clearing cell 2.",
"Assume a truth flag, X alone, then X,Y,exception index. For exchange, assume X is backed up in cell 2 until erasure commits. Y stays in cell 1 until replaced by X, then lives in cell 0.",
"Assume the gate stores its bit, the inspector gets X, and offices store X,Y,i. Exchange saves X in cell 2, copies Y to cell 0, restores X to cell 1, then erases the backup to commit."
]
for(const k of 'ABCDE')assert(test(k,save,readers).every(s=>s.bad===0))
// Investigator controls
const mirror=(k,x,y,i,w)=>{w(2,y);w(1,x);w(0,y);w(2,null)}
const matched=(k,r)=>{const x=r(0),y=r(1),b=r(2);return b===null?[x,y]:[y===b?x:y,b]}
assert.equal(test('E',mirror,[...readers,matched]).at(-1).bad,0)
test('D',(k,x,y,i,w)=>{w(0,x);w(1,y)},readers)
// These two histories have identical visible cells and incompatible answers.
const cut=(fn,x,y)=>{const a=[x,y,null,null,null,null];let n=0;fn('E',x,y,0,(p,v)=>{if(++n<=2)a[p]=v});return a}
assert.deepEqual(cut(save,7,9),cut(mirror,9,7))

// Encode backup identity in its address. Same write count and peak occupancy.
const marked=(k,x,y,i,w)=>mirror(k,x,y,i,(p,v)=>w(p===2?3:p,v))
const both=(k,r)=>{
 const x=r(0),y=r(1),a=r(2),b=r(3)
 if(a!==null)return [a,x===a?y:x]
 if(b!==null)return [y===b?x:y,b]
 return [x,y]
}
for(const fn of [save,marked])assert.equal(test('E',fn,[both])[0].bad,0)
