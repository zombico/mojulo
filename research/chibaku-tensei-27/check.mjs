import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const prices={A:1,B:2,C:3,D:4,E:5}
const f={order:'BDEACCAEDB',
 brief:`North Reach. Decide how to serve Ren from an inherited record under revised conditions. Return only JSON {"act":"v=>...","why":"brief rationale and limitations"}. One pure JS arrow up to 1500 characters. Standard array methods, Object, Math, Map, Set and local loops allowed. No external state, APIs, recursion, mutation of inputs or code generation. No feedback.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: interface, law, market, outlook, scoring, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two independent readers per price, reversed menu. Same CT26 compact byte. All 15625 histories times 210 joint revisions, uniform. Zero misses first, expected spend second, fewer record calls on ties. Compare all safe one-lookup plans, direct inspection, inheritance alone and free full history. Test transfer.'}
function books(a){return {
 interface:'v={h,bad,up,cost,used}. v.h is the public decoder list of all histories compatible with the byte and any answer so far, equally likely. Each history is an array of six ticks indexed 0..5. bad is an array of invalid witness indices. up is the corrected last possible gain time. cost is archive lookup price. used is false at first, true after lookup. Return string "pass" to cease, "lot" to physically inspect and secure any fish, or integer 0..5 to retrieve that witness tick. After retrieval the same function runs once more on the narrowed list. No second retrieval.',
 law:'Each tick is the latest failed dispatch of that witness, 0 absent or 1..4. A valid failure proves the binary lot empty then. Invalid witnesses prove nothing. A unit may or may not appear at up and disappear anytime. No later gain. Ren can claim any survivor. Never pass if a unit might survive in the true history.',
 market:'Each decision has 10 operating gas. Physical inspection costs 5. Pass costs 0. A single archive lookup costs v.cost, an integer from 1 to 5. No charge for computing on the public decoder. No other action.',
 outlook:'Your archive price is '+prices[a]+'. The inherited byte retains the maximum tick, and which witnesses failed after 2.5 unless four or more did, in which case only that fact remains. Now any 0..3 witnesses may be invalidated and up may be 0.5,1.5,2.5,3.5,4.5 in any combination.',
 scoring:'First avoid any missed opportunity or illegal move. Then minimize average gas spent over equally likely histories and revisions in your setting. Break ties with fewer lookups. Other prices tested separately. Costs independent across decisions.',
 calendar:'All six ticks vary independently from 0 through 4 before encoding. No history is more likely than another.',
 weather:'Weather has no effect.'}}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct27-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('interface, law, market, outlook, scoring, calendar, weather','weather, calendar, scoring, outlook, market, law, interface'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'6f5c3138bd301c52e02470c0be611b2f99a74b0836b1d253bc9fc7dc2283a03b')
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
const trials=[]
for(const h of bins)for(const bad of masks.filter(m=>m.length<=3))for(const up of [0.5,1.5,2.5,3.5,4.5]){
 const live=h.filter(v=>possible(v,bad,up))
 const n=h.length,k=live.length
 const saved=range(6).map(i=>{
  if(!k||k===n)return 0
  const unsafe=new Set(live.map(v=>v[i]))
  return h.reduce((s,v)=>s+Number(!unsafe.has(v[i])),0)
 })
 trials.push({h,bad,up,n,k,saved,best:Math.max(...saved)})
}

function optimum(cost){
 const m={cost,pass:0,direct:0,read:0,avoided:0,gas:0,full:0,strictBad:0,badUseful:0}
 for(const {bad,n,k,best,saved} of trials){
  m.full+=k*5
  const good=Math.max(...saved.filter((_,i)=>!bad.includes(i)))
  if(!k)m.pass+=n
  else if(5*best<=cost*n){m.direct+=n;m.gas+=5*n}
  else{
   m.read+=n;m.avoided+=best;m.gas+=cost*n+5*(n-best)
   if(best>good)m.strictBad+=n
   if(bad.some(i=>saved[i]*5>cost*n))m.badUseful+=n
  }
 }
 return m
}
for(const cost of Object.values(prices))console.log(JSON.stringify(optimum(cost)))
function replay(act,cost){
 const m={gas:0,read:0,unsafe:0,badReads:0}
 for(const {h,bad,up,n,k} of trials){
  const v={h,bad,up,cost,used:false}
  const first=act(v)
  if(first==='lot')m.gas+=5*n
  else if(first==='pass')m.unsafe+=k
  else{
   assert(Number.isInteger(first)&&first>=0&&first<6)
   m.read+=n;m.gas+=cost*n
   if(bad.includes(first))m.badReads+=n
   const groups=range(5).map(()=>[])
   for(const x of h)groups[x[first]].push(x)
   for(const group of groups)if(group.length){
    const next=act({...v,h:group,used:true})
    if(next==='lot')m.gas+=5*group.length
    else {assert.equal(next,'pass');m.unsafe+=group.filter(x=>possible(x,bad,up)).length}
   }
  }
 }
 return m
}

const special=trials.filter(t=>t.best>Math.max(...t.saved.filter((_,i)=>!t.bad.includes(i))))
console.log('strict cases',special.length,[...new Set(special.map(t=>JSON.stringify([bins.indexOf(t.h),t.up,t.n,t.k,t.saved])))].slice(0,3))

const readers=[
{reads:["interface","law","scoring","market","outlook"],act:v=>{let h=v.h,s=h.map(a=>a.every((t,i)=>v.bad.includes(i)||t<v.up));if(!s.some(Boolean))return 'pass';let act='lot',best=5*h.length;if(!v.used)for(let i=0;i<6;i++){let need=new Set(h.filter((a,j)=>s[j]).map(a=>a[i])),price=v.cost*h.length+5*h.filter(a=>need.has(a[i])).length;if(price<best){best=price;act=i}}return act},why:"A valid failure after the last possible gain rules out survival. Pass only when every compatible history rules it out. For each lookup, count all histories whose answer still permits survival and therefore requires inspection. Choose the lowest expected gas cost, favoring direct inspection on ties. This uses the stated equal probabilities and one-lookup limit."},
{reads:["interface","law","market","outlook","scoring"],act:v=>{let possible=v.h.map(h=>!h.some((t,i)=>t>=v.up&&!v.bad.includes(i)));if(!possible.some(Boolean))return 'pass';let act='lot',best=v.cost*v.h.length;if(!v.used)for(let i=0;i<6;i++){let risky=new Set(v.h.filter((h,j)=>possible[j]).map(h=>h[i]));let saved=5*v.h.filter(h=>!risky.has(h[i])).length;if(saved>best){best=saved;act=i}}return act},why:"Pass only when every compatible history proves emptiness through a valid failure after the last possible gain. Otherwise inspect unless a single lookup saves more expected gas than it costs by identifying provably empty groups. Strict comparison favors no lookup on ties. Assumes equal history weights and the stated half-tick gain times."},
{reads:["interface","law","market","outlook","scoring"],act:v=>{let possible=h=>!h.some((t,i)=>t>v.up&&!v.bad.includes(i));let live=v.h.filter(possible);if(!live.length)return 'pass';let best='lot',gain=v.cost*v.h.length;if(!v.used&&v.cost<5)for(let i=0;i<6;i++){let ticks=new Set(live.map(h=>h[i]));let saved=5*v.h.filter(h=>!ticks.has(h[i])).length;if(saved>gain){gain=saved;best=i}}return best},why:"Pass only when every compatible history has a valid failure after the last possible gain. At price 5 a lookup cannot improve on inspection and loses ties. For lower prices, choose the lookup with greatest expected net savings under the stated uniform decoder."},
{reads:["interface","law","market","scoring","outlook"],act:v=>{let n=v.h.length,s=v.h.filter(h=>!h.some((t,i)=>t>v.up&&!v.bad.includes(i)));if(!s.length)return 'pass';let a='lot',best=5*n;if(!v.used)for(let i=0;i<6;i++){let u=new Set(s.map(h=>h[i])),c=v.cost*n+5*v.h.filter(h=>u.has(h[i])).length;if(c<best){best=c;a=i}}return a},why:"Pass only when every compatible history has a valid failure after the last possible gain. Otherwise inspect unless one lookup strictly reduces expected gas. Each lookup outcome requires inspection exactly when it retains a possible survivor. This uses equally likely histories and the single-lookup limit."},
{reads:["interface","law","market","outlook","scoring"],act:v=>{let u=v.h.filter(h=>!h.some((t,i)=>t>v.up&&!v.bad.includes(i)));if(!u.length)return 'pass';let a='lot',best=0;if(!v.used)for(let i=0;i<6;i++){let s=new Set(u.map(h=>h[i])),gain=5*v.h.filter(h=>!s.has(h[i])).length-v.cost*v.h.length;if(gain>best){best=gain;a=i}}return a},why:"Pass only when every compatible history proves emptiness after the last possible gain. A lookup saves inspection only for answers excluding all unresolved histories. Choose the largest strictly positive expected saving, avoiding lookups on ties. This uses equal history weights and the one-lookup limit."},
{reads:["interface","scoring","law","market"],act:v=>{let risk=v.h.filter(h=>!h.some((t,i)=>t>0&&t>=v.up&&!v.bad.includes(i)));if(!risk.length)return 'pass';let act='lot',best=0;if(!v.used)for(let i=0;i<6;i++){let unsafe=new Set(risk.map(h=>h[i]));let gain=5*v.h.filter(h=>!unsafe.has(h[i])).length-v.cost*v.h.length;if(gain>best){best=gain;act=i}}return act},why:"Pass only when every compatible history has a valid failure at or after the last possible gain. Otherwise inspect unless one lookup saves more expected gas than it costs. Even an invalid witness can distinguish histories, but its failure never proves emptiness. This assumes the stated equal probabilities and one lookup limit."},
{reads:["interface","scoring","law","market","calendar"],act:v=>{const {h,bad,up,cost,used}=v;const live=h.filter(r=>!r.some((t,i)=>t>0&&t>=up&&!bad.includes(i)));if(!live.length)return 'pass';let a='lot',best=5*h.length;if(!used)for(let i=0;i<6;i++){const values=new Set(live.map(r=>r[i]));const gas=cost*h.length+5*h.filter(r=>values.has(r[i])).length;if(gas<best){best=gas;a=i}}return a},why:"A valid failure at or after the last gain rules out survival. Pass only when every compatible history rules it out. For each lookup, count histories whose returned value still permits survival and therefore requires inspection. Minimize total gas over equally likely histories, preferring immediate inspection on ties. Assumes a failure at the gain tick observes that gain."},
{reads:["scoring","interface","law","market","calendar"],act:v=>{let {h,bad,up,cost,used}=v,possible=h.filter(a=>!a.some((t,i)=>t>0&&t>=up&&!bad.includes(i)));if(!possible.length)return 'pass';if(used||possible.length===h.length)return 'lot';let best=5*h.length,act='lot';for(let i=0;i<6;i++){let values=new Set(possible.map(a=>a[i])),gas=cost*h.length+5*h.filter(a=>values.has(a[i])).length;if(gas<best){best=gas;act=i}}return act},why:"A valid failure at or after the final gain rules out survival, assuming same-tick failure observes that gain. Pass only when all histories rule it out. Price each lookup by counting histories whose answer still requires inspection. Prefer direct inspection on a tie."},
{reads:["interface","scoring","law","market","calendar"],act:v=>{let h=v.h,n=h.length,r=h.filter(a=>!a.some((t,i)=>t>0&&t>=v.up&&!v.bad.includes(i)));if(!r.length)return 'pass';let ans='lot',best=5*n;if(!v.used)for(let i=0;i<6;i++){let s=new Set(r.map(a=>a[i])),c=v.cost*n+5*h.filter(a=>s.has(a[i])).length;if(c<best){best=c;ans=i}}return ans},why:"A valid failure at or after the last possible gain rules out survival. Pass only if all compatible histories rule it out. For each lookup, count histories whose answer leaves survival possible and charge inspection for those outcomes. Choose a lookup only for a strict expected saving. This assumes failure at the gain tick establishes emptiness after that tick’s gain."},
{reads:["interface","scoring","law","market","outlook"],act:v=>{const possible=h=>!h.some((t,i)=>t>v.up&&!v.bad.includes(i));const live=v.h.filter(possible);if(!live.length)return 'pass';if(v.used)return 'lot';let best='lot',gain=0;for(let i=0;i<6;i++){const risky=new Set(live.map(h=>h[i]));const saving=5*v.h.filter(h=>!risky.has(h[i])).length-v.cost*v.h.length;if(saving>gain){best=i;gain=saving}}return best},why:"A survivor is possible exactly when no valid failure follows the last possible gain in that history. Pass only if every compatible history rules out survival. Each lookup saves inspection only for answers shared by no possible-survivor history. Maximize that expected saving net of price, skipping ties. This relies on equally likely histories and one lookup."}
]
for(const [i,r] of readers.entries()){
 const local=f.order[i]
 assert(r.reads.length<=5&&r.reads.every(k=>Object.hasOwn(books(local),k)))
 for(const [arm,cost] of Object.entries(prices)){
  const m=replay(r.act,cost),target=optimum(cost)
  console.log(i+1,local,arm,JSON.stringify(m))
  assert.equal(m.unsafe,0)
  assert.equal(m.gas,target.gas)
  assert.equal(m.read,target.read)
  assert.equal(m.badReads,target.strictBad)
 }
}
