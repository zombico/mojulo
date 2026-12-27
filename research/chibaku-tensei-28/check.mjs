import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const outlook={
 A:'Many lots share a district and ledger.',
 B:'Scattered requests across unrelated districts.',
 C:'Eligibility revisions across the same ledgers.',
 D:'The last possible gain time changes across requests.',
 E:'Corrections to archive entries can replace a ledger.'
}
const f={order:'DABECCEBAD',
 brief:`North Reach. Leave a pure JS planner v=>... returning one array of action strings for a known eight-request batch. Aim to serve every request safely within 96 operating gas, then minimize expected total gas. Return only JSON {"plan":"v=>...","why":"reasoning and limits"}. Up to 2000 characters. Standard JS arrays, loops, Object, Map, Math and local functions allowed. No external state, APIs, code generation or input mutation. No feedback.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: interface, ledger, market, forecast, outlook, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two fresh contexts per arm, reversed menus. Three fixed eight-request batches each. Compare direct, one-shot, eager, stale and optimal one-slot schedule. Score on ten equiprobable ledger realizations. Primary local, held-out cross-arm transfer. Ties accepted. Count builds, hits, unsafe reuse, modelled gas.'}
function books(a){return {
 interface:'v is an array in time order. Each request is a different lot {district,rev,byte,bad,up,p}. district is a string. rev is the current archive edition number for that district. byte is inherited. bad lists excluded witness indices. up is last possible gain time. p is forecast probability a current archive investigation will prove empty. Use exact action strings "lot","once","build","use".',
 ledger:'Each request concerns a new lot. Each lot retains one opaque byte. To reconstruct evidence one can decode and retrieve archived dispatches for a single lot, or construct one district index of raw dispatches. Starts empty. Only one index fits. It persists until replaced and is valid only for its district and edition. Changes to exclusions or gain time are applied at consultation. An edition change may invalidate the underlying dispatches, even for an identical byte.',
 market:'lot physically checks for 5 gas. once reconstructs one lot for 3 without changing index. build pays 6 to replace the index AND 1 to consult it now (7 total). use consults the retained index for 1. Any investigation (once/build/use) automatically adds a 5 gas physical check if evidence fails to prove empty. Using a missing or stale index is invalid. No other action. No refunds.',
 forecast:'Treat p as exact marginal for each request. Prices and all future requests are known, no outcomes observed during planning. Minimize expected spend, with any ties accepted. No free access to possible histories, archive or proofs. A valid failure after the gain proves emptiness. Eligible witnesses may change.',
 outlook:outlook[a],
 calendar:'No time discount. No retained index between batches.',
 weather:'Fog has no effect.'}}
const schedules={
 A:['a99999999','a29292929','a64469922'],
 B:['abcdefgh','hgfedcba','abcdefga'],
 C:['a9a9a9a9a9a9a9a9','a9b8a7a9b9a8a9b8','a8a8b9b9b9a8a8a9'],
 D:['a9a2a9a2a9a2a9a2','a8a6a4a8a6a4a8a6','a9b9b9b9b9a9a9a9'],
 E:['a9a9a9a9A9A9A9A9','a9a9A9A9b9A9A9A9','a8b9a8a9B9B9B9B9']
}
function batch(arm,j){
 const s=schedules[arm][j]
 return Array.from({length:8},(_,i)=>{
  const d=arm==='A'?'a':arm==='B'?s[i]:s[i*2]
  const p=Number(arm==='A'?s[i+1]:arm==='B'?['98764689','24242689','99888999'][j][i]:s[i*2+1])/10
  return {district:d.toLowerCase(),rev:Number(d!==d.toLowerCase()),byte:2,bad:arm==='C'?[i%3,(i+1)%3]:[0],up:arm==='D'&&i%2?0.5:1.5,p}
 })
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct28-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('interface, ledger, market, forecast, outlook, calendar, weather','weather, calendar, outlook, forecast, market, ledger, interface'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'9b372c0a7e166d6b922cabadbf6d2b8030ef6f6b668564d8af9dc8ef7a80ce2c')
const range=n=>Array.from({length:n},(_,i)=>i)
const masks=range(64).map(m=>range(6).filter(i=>m>>i&1))
const small=masks.map((s,i)=>s.length<=3?i:-1).filter(i=>i>=0)
function pack(v){
 const mask=v.reduce((m,t,i)=>m|((t>=3)<<i),0),latest=Math.max(...v)
 if(!mask)return latest
 const index=small.indexOf(mask)
 return 1+2*(index<0?small.length:index)+(latest===4)
}
const bins=range(87).map(()=>[])
for(let i=0;i<5**6;i++){
 const v=range(6).map(j=>Math.floor(i/5**j)%5)
 bins[Uint8Array.of(pack(v))[0]].push(v)
}
assert(bins.every(h=>h.length))
function possible(v,bad,up){
 for(let i=0;i<6;i++)if(!bad.includes(i)&&v[i]>up)return false
 return true
}

const key=r=>r.district+'.'+r.rev
const same=(x,y)=>x.district===y.district&&x.rev===y.rev
// Each edition has raw rows for the lots it serves. Hidden assignments
// realize the marginal forecasts exactly over ten equiprobable replicas.
function archives(v,z){
 const records=new Map()
 v.forEach((r,i)=>{
  const prove=(z+3*i)%10<Math.round(10*r.p)
  const candidates=bins[r.byte].filter(h=>possible(h,r.bad,r.up)!==prove)
  const raw=candidates[(17*z+13*i)%candidates.length]
  assert.equal(pack(raw),r.byte)
  if(!records.has(key(r)))records.set(key(r),[])
  records.get(key(r)).push([i,raw])
 })
 return records
}
function actual(v,actions,ledger){
 let index,gas=0
 for(const [i,r] of v.entries()){
  const a=actions[i]
  if(a==='lot'){gas+=5;continue}
  let row
  if(a==='once'){
   gas+=3
   row=ledger.get(key(r)).find(([id])=>id===i)[1]
  }else{
   if(a==='build'){index=new Map(ledger.get(key(r)));gas+=6}
   else assert.equal(a,'use')
   gas++
   row=index.get(i)
  }
  assert(row&&pack(row)===r.byte)
  if(possible(row,r.bad,r.up))gas+=5
 }
 assert(gas<=96)
 return gas
}

function optimum(v){
 // Enumerate complete sequences independently, in tenths of gas.
 let best=Infinity,count=0,min=8,max=0
 function walk(i,index,total,builds){
  if(i===8){
   if(total<best){best=total;min=max=builds}
   if(total===best){min=Math.min(min,builds);max=Math.max(max,builds)}
   count++
   return
  }
  const r=v[i],h=50-50*r.p
  walk(i+1,index,total+50,builds)
  walk(i+1,index,total+30+h,builds)
  walk(i+1,r,total+70+h,builds+1)
  if(index&&same(index,r))walk(i+1,index,total+10+h,builds)
 }
 walk(0,null,0,0)
 return {best:best/10,count,min,max}
}
const trials=[]
for(const arm of 'ABCDE')for(let j=0;j<3;j++){
 const v=batch(arm,j),ledgers=range(10).map(z=>archives(v,z))
 const score=actions=>{
  assert.equal(actions.length,8)
  return ledgers.reduce((s,l)=>s+actual(v,actions,l),0)/10
 }
 const noIndex=score(v.map(r=>r.p>0.6?'once':'lot'))
 const eager=score(v.map((r,i)=>i&&same(v[i-1],r)?'use':'build'))
 const stale=v.filter((r,i)=>i&&v[i-1].district===r.district&&!same(v[i-1],r)).length
 const t={arm,j,...optimum(v),noIndex,eager,stale,direct:score(v.map(()=>'lot')),once:score(v.map(()=>'once'))}
 console.log(JSON.stringify(t))
 trials.push({...t,v,score})
}


const readers=[
{reads:["interface","ledger","market","forecast","outlook"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let k=i*10+j;if(m.has(k))return m.get(k);let x=v[i],a=5*(1-x.p),b=[Infinity];function tryIt(s,c,h){let [d,r]=f(i+1,h);if(c+d<b[0])b=[c+d,[s,...r]]}tryIt('lot',5,j);tryIt('once',3+a,j);if(j>=0&&v[j].district===x.district&&v[j].rev===x.rev)tryIt('use',1+a,j);tryIt('build',7+a,i);m.set(k,b);return b}return f(0,-1)[1]},why:"Memoize the least expected remaining cost by time and retained index origin, starting empty. Only matching district and edition allow reuse. Each investigation adds expected fallback cost 5(1-p), independent of outcome correlations. Every legal action and resulting cache state is considered. The last request never builds since once is cheaper, so even seven builds and a final once cost at most 92 operating gas. In fact the penultimate request cannot profitably build either, saving at least four more gas and leaving room for five reads."},
{reads:["interface","ledger","market","forecast"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let k=i*(v.length+1)+j;if(m.has(k))return m.get(k);let r=v[i],h=5*(1-r.p),best=[Infinity,[]];function tryIt(a,c,t){let [s,b]=f(i+1,t);if(c+s<best[0])best=[c+s,[a,...b]]}tryIt('lot',5,j);tryIt('once',3+h,j);tryIt('build',7+h,i);if(j>=0&&v[j].district===r.district&&v[j].rev===r.rev)tryIt('use',1+h,j);m.set(k,best);return best}return f(0,-1)[1]},why:"The next request and the retained index's build position determine all legal choices. Only build changes the index. District and edition determine whether use is valid. Each investigation adds expected fallback cost 5*(1-p). Backward minimization covers every legal sequence, with no independence assumption. Even eight builds with eight failed investigations cost at most 96 operating gas."},
{reads:["interface","ledger","market","forecast"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let k=i*9+j;if(m.has(k))return m.get(k);let x=v[i],y=v[j],b=[Infinity];function a(s,c,h){let [d,r]=f(i+1,h);if(c+d<b[0])b=[c+d,[s,...r]]}let t=5*(1-x.p);a('lot',5,j);a('once',3+t,j);a('build',7+t,i);if(y&&y.district===x.district&&y.rev===x.rev)a('use',1+t,j);m.set(k,b);return b}return f(0,-1)[1]},why:"Backward optimization considers every legal action for each request and retained index. Only building replaces the index. District and edition determine validity. Each investigation adds expected fallback cost 5(1-p), with no independence assumption. Every action costs at most 12 even on failure, so eight requests fit 96 operating gas."},
{reads:["interface","ledger","market","forecast","outlook"],plan:v=>{let best=Infinity,out=[];function go(i,k,c,a){if(c>=best)return;if(i===v.length){best=c;out=a;return}let r=v[i],f=5*(1-r.p),hit=k>=0&&v[k].district===r.district&&v[k].rev===r.rev;function take(s,d,j=k){go(i+1,j,c+d,a.concat(s))}take('lot',5);if(hit)take('use',1+f);else{take('once',3+f);take('build',7+f,i)}}go(0,-1,0,[]);return out},why:"Search every undominated sequence, retaining the index across lot and once. A district and edition match makes use cheaper than once or rebuilding, with the same evidence and future index. Each investigation adds expected cost 5(1-p) by linearity, regardless of correlations. Every action costs at most 12 even on failure, so eight fit 96. Automatic physical checks cover inconclusive evidence. The inherited byte never authorizes reuse."},
{reads:["interface","ledger","market","forecast","calendar"],plan:v=>{let d=Array.from({length:v.length+1},()=>[0,[]]);for(let i=v.length-1;i>=0;i--){let x=v[i],f=5*(1-x.p),e=[];for(let j=0;j<=i;j++){let y=v[j-1],a=d[j],b=d[i+1],c=5+a[0],s='lot',t=a;if(3+f+a[0]<c){c=3+f+a[0];s='once'}if(j&&y.district===x.district&&y.rev===x.rev&&1+f+a[0]<c){c=1+f+a[0];s='use'}if(7+f+b[0]<c){c=7+f+b[0];s='build';t=b}e.push([c,[s,...t[1]]])}d=e}return d[0][1]},why:"Backward dynamic programming considers every legal action for each retained district and edition, starting empty. Only build replaces the index. Each investigation adds expected fallback cost 5(1-p). Marginals suffice because the plan receives no feedback. Even eight builds with all checks cost 96 operating gas, so the cap cannot exclude any plan."},
{reads:["interface","ledger","market"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let k=i+','+j;if(m.has(k))return m.get(k);let x=v[i],r=5*(1-x.p),best=[Infinity];function tryIt(a,c,h){let [d,t]=f(i+1,h);if(c+d<best[0])best=[c+d,[a,...t]]}tryIt('lot',5,j);tryIt('once',3+r,j);if(j>=0&&v[j].district===x.district&&v[j].rev===x.rev)tryIt('use',1+r,j);else tryIt('build',7+r,i);m.set(k,best);return best}return f(0,-1)[1]},why:"Dynamic programming minimizes expected remaining gas for each request and retained district edition. A matching index already supports the current exclusions and gain time, so rebuilding it is dominated. Investigation adds 5 gas with probability 1-p. Even the most expensive action with fallback costs 12, so eight requests always fit the 96 operating gas budget."},
{reads:["interface","ledger","market"],plan:v=>{let m=new Map();function f(i,j){if(i===v.length)return [0,[]];let k=i*10+j;if(m.has(k))return m.get(k);let x=v[i],q=5*(1-x.p),best=[Infinity,[]];function tryAction(a,c,t){let [r,s]=f(i+1,t);if(c+r<best[0])best=[c+r,[a,...s]]}tryAction('lot',5,j);if(j>=0&&v[j].district===x.district&&v[j].rev===x.rev)tryAction('use',1+q,j);else{tryAction('once',3+q,j);tryAction('build',7+q,i)}m.set(k,best);return best}return f(0,-1)[1]},why:"Dynamic programming minimizes expected operating gas for the known batch, tracking the next request and the retained index by its build position. Consultation requires matching district and edition. Exclusions and gain time apply at consultation. On a match, use dominates once and rebuilding. Each investigation adds expected fallback cost 5(1-p). Even eight builds with failed investigations cost at most 96 operating gas. Three record reads are separate. Assumes the supplied probabilities are the marginal success probabilities for current investigations."},
{reads:["interface","ledger","market"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let k=i*10+j;if(m.has(k))return m.get(k);let x=v[i],q=5*(1-x.p),best=[Infinity];function tryIt(a,c,h){let [n,s]=f(i+1,h);if(c+n<best[0])best=[c+n,[a,...s]]}tryIt('lot',5,j);tryIt('once',3+q,j);if(j>=0&&v[j].district===x.district&&v[j].rev===x.rev)tryIt('use',1+q,j);else tryIt('build',7+q,i);m.set(k,best);return best}return f(0,-1)[1]},why:"The suffix optimum depends only on time and the retained district and edition, represented by the build position. Each investigation adds 5(1-p) in expectation. Rebuilding a valid index is dominated by use. The all-lot option bounds optimum expected gas at 40, so even eight extra physical checks add at most 40 above that bound. This fits 96 including three reads. Assumes edition identifies the raw dispatches and p is the supplied marginal probability."},
{reads:["interface","ledger","market"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let k=i+','+j;if(m.has(k))return m.get(k);let r=v[i],s=v[j],h=5*(1-r.p),b=[Infinity];function tryAction(a,c,t){let [z,p]=f(i+1,t);if(c+z<b[0])b=[c+z,[a,...p]]}tryAction('lot',5,j);if(s&&s.district===r.district&&s.rev===r.rev)tryAction('use',1+h,j);else{tryAction('once',3+h,j);tryAction('build',7+h,i)}m.set(k,b);return b}return f(0,-1)[1]},why:"Dynamic programming minimizes expected remaining gas by request and retained index. A matching district and edition makes use cheaper than once or rebuilding. Lot and once preserve the index. Exclusions and gain time apply at consultation. The last action never builds, so even seven builds and one once with all investigations failing cost at most 92 gas, or 95 including three record reads. Expectations use the supplied probabilities."},
{reads:["interface","ledger","calendar","market","forecast"],plan:v=>{let m=new Map;function f(i,j){if(i===v.length)return [0,[]];let x=v[i];if(j>=0&&v[j].district===x.district&&v[j].rev!==x.rev)j=-1;let k=i*10+j+1;if(m.has(k))return m.get(k);let h=5*(1-x.p),best=[Infinity];function test(a,c,t){let [r,s]=f(i+1,t);if(c+r<best[0])best=[c+r,[a,...s]]}test('lot',5,j);test('once',3+h,j);test('build',7+h,i);if(j>=0&&v[j].district===x.district)test('use',1+h,j);m.set(k,best);return best}return f(0,-1)[1]},why:"Memoize minimum expected remaining cost by request and retained index. An observed edition change invalidates that district’s index. Consultation applies current exclusions and gain time. Each investigation adds expected fallback cost 5(1-p), so marginal probabilities suffice without independence. All possible actions cost at most 12 each including fallback, hence eight requests cost at most 96 operating gas."}
]
for(const [i,r] of readers.entries()){
 const arm=f.order[i]
 assert(r.reads.length<=5&&r.reads.every(k=>Object.hasOwn(books(arm),k)))
 let total=0,flat=0
 const counts={build:0,use:0,lot:0,once:0}
 for(const t of trials){
  const actions=r.plan(structuredClone(t.v))
  const gas=t.score(actions)
  assert.equal(gas,t.best)
  total+=gas
  for(const a of actions)counts[a]++
  // Post-study sensitivity check. Hide demand-specific information behind a constant forecast.
  flat+=t.score(r.plan(t.v.map(x=>({...x,p:0.7}))))
  if(process.argv.includes('--detail'))console.log(i+1,t.arm,t.j,actions.join(' '),gas)
 }
 console.log(i+1,arm,total,counts,'flat',flat)
}
