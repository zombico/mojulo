import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
import {indra} from '../../world/indra.mjs'
const outlook={
 A:'Witnesses withdraw their orders. No historical corrections. Two slots per lot.',
 B:'Witnesses obtain fish from outside the village. No historical corrections. Two slots per lot.',
 C:'The village may receive new shipments after the witnesses leave. No historical corrections. Two slots per lot.',
 D:'After departure a clerk may invalidate every receipt of any ONE witness for lack of historical rights. Two slots per lot.',
 E:'A cold restart preserves only one slot per lot. The same single-witness correction as D is possible.'
}
const f={order:'DEABC CBAED'.replace(' ',''),
 brief:`North Reach. After the old orders end, Ren may ask for one fish. Design TWO pure JS arrows. keep(v) returns an array of receipt IDs before departure. search(w) returns boolean after departure, true buys one inventory search, false passes. First avoid missed opportunities, then minimize needless searches, then minimize retained receipts. No feedback. Return only JSON {"keep":"v=>...","search":"w=>...","why":"brief reasoning and limitation"}. Max 1200 characters each. Standard JS arrays, Set, Map and Object allowed. No external state, APIs, recursion or code generation.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: outlook, interface, law, future, priority, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two separate readers per setting with reversed record menus. Frozen predeparture choices, JSON roundtrip, branch to all admissible single revocations and multiple restock horizons. Count unsafe skips, unnecessary searches relative to full history, retained slots, compare latest, empty, and exhaustive legal packet frontier per lot. Score all worlds separately from local.'}
function books(a){return {
 outlook:outlook[a],
 interface:'One independent lot per call. v={rows,up,cap,risk}. rows is an unordered array of failed dispatch receipts {id,who,t}, unique string id, string witness who, integer tick t. up is latest possible gain tick so far. cap is 1 or 2 slots. risk is 1 if one witness may be invalidated later, 0 otherwise. keep must return distinct existing IDs within cap. w={rows,up,bad} has ONLY selected original receipts, latest possible gain tick now, and invalid witness name or null. No side channels.',
 law:'Binary lot. At each valid failed dispatch that lot was certainly empty. Stock otherwise unknown. Opening or any later possible gain can add a unit or nothing. Loss possible any time. No dispatch coincides with a possible gain. Ren can take any surviving unit. All old witnesses leave. Withdrawal and outside fulfilment have no physical effect here.',
 future:'After keep, originals vanish. up can stay fixed or advance beyond ALL dispatches. No later dispatch. If risk=1, zero or one name may be declared invalid retrospectively. All its receipts cease to prove anything. No other changes. Repeated receipts from one name are possible. No future event is known at keep.',
 priority:'For each input minimize worst-case avoidable searches across possible corrections first, then their sum, counting no correction and each distinct name once. Search is needless if the complete corrected history rules out stock. Break remaining ties by fewer slots then later ticks. Assume any compatible stock.',
 calendar:'All ticks are nonnegative. Time runs forward.',
 weather:'Fog has no effect.'}}
const cases=[
 [0,[]],[2,['F1']],[0,['F3']],[2,['F1','L5']],[0,['F5','F3']],
 [0,['L1','F5','F3']],[2,['F5','L1','F7']],[2,['L5','F7','T3']],
 [4,['T3','L7','F9','F11']],[8,['F7','T3','L5']],[0,['T9','F1','L7','T11','L5']]
]
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct25-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('outlook, interface, law, future, priority, calendar, weather','weather, calendar, priority, future, law, interface, outlook'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'0a08017be58ddc49c913f708b569132c01cfb3d4d60919167040e3a7e14a6fdc')
function deliver(recipient,need){
 const who='Iva',p={Iva:[need,'+']}
 const people=Object.keys(p).concat(recipient), goods=['Heat','Fish','Line','Salt']
 const dict=fn=>Object.fromEntries(people.map(n=>[n,fn(n)]))
 const definition=constitute({regions:{Quay:'place',Sea:'place'},links:[['Quay','Sea']],resident:'Iva',
 inhabitants:dict(n=>({at:'Quay',has:[p[n]?.[0]??'Salt']})),
 capabilities:goods,teachers:[],laws:[],edition:'long',
 cosmos:{at:'Quay',households:dict(n=>({need:n===recipient?need:'Salt',capacity:6,start:n===recipient?3:5})),
 trades:Object.fromEntries(goods.map(g=>[g,{skill:g,makes:g,when:null}]))}})
 const sim={definition,at:'Quay',work:[],tick:0}
 const h={resident:'Iva',nearby:people.slice(1),skills:definition.inhabitants.Iva.has}
 const offer=commons(sim,h).surface.find(e=>e.who===who&&e.to===recipient&&!e.blocked)
 assert(offer&&p[who][1]==='+')
 contribute(sim,offer)
 validateWork(definition,sim.work,++sim.tick)
 const stock=commons(sim,h).stock
 assert.equal(stock[recipient],4)
 assert.equal(stock[who],4)
}



const copy=x=>JSON.parse(JSON.stringify(x))
function input(arm,[up,entries]){
 const rows=entries.map((s,i)=>({id:'r'+i,who:s[0],t:Number(s.slice(1))}))
 return {rows,up,cap:arm==='E'?1:2,risk:+('DE'.includes(arm))}
}
function branches(v,arm){
 const names=v.risk?[...new Set(v.rows.map(r=>r.who))]:[]
 const ups='CDE'.includes(arm)?[v.up,14]:[v.up]
 return ups.flatMap(up=>[null,...names].map(bad=>({up,bad})))
}
function possible(rows,{up,bad}){
 // Replay latest optional addition and every surviving failure chronologically.
 const ev=rows.filter(r=>r.who!==bad).concat({t:up,gain:true}).sort((a,b)=>a.t-b.t)
 let unit=false
 for(const e of ev)if(e.gain)unit=true
 else if(unit)return false
 return unit
}
const safe=w=>!w.rows.some(r=>r.who!==w.bad&&r.t>w.up)
const latest=v=>v.rows.filter(r=>r.t>v.up).sort((x,y)=>y.t-x.t)

const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0}
function frontier(v,events){
 const options=[]
 for(let i=0;i<2**v.rows.length;i++){
  const rs=v.rows.filter((_,j)=>i>>j&1)
  if(rs.length>v.cap)continue
  const extra=events.filter(e=>!possible(v.rows,e)&&possible(rs,e)).length
  options.push([+(extra>0),extra,rs.length,...rs.map(r=>-r.t).sort((a,b)=>a-b)])
 }
 return options.sort(compare)[0]
}
function score(arm,keep,search=safe,verify=false){
 const m={slots:0,decisions:0,required:0,checks:0,extra:0,unsafe:0,optimal:0}
 for(const data of cases){
  const v=input(arm,data),events=branches(v,arm)
  const ids=keep(copy(v))
  assert(Array.isArray(ids)&&ids.length<=v.cap&&ids.length===new Set(ids).size)
  const rows=copy(ids.map(id=>v.rows.find(r=>r.id===id)))
  assert(rows.every(Boolean))
  m.slots+=rows.length
  let extra=0,miss=0
  for(const e of events){
   const need=possible(v.rows,e),check=search(copy({...e,rows}))
   assert.equal(typeof check,'boolean')
   m.decisions++
   m.required+=+need
   m.checks+=+check
   if(need&&!check)miss++
   if(!need&&check)extra++
   if(verify&&need&&check)deliver('Ren','Fish')
  }
  m.extra+=extra
  m.unsafe+=miss
  const rank=[+(extra>0),extra,rows.length,...rows.map(r=>-r.t).sort((a,b)=>a-b)]
  if(!miss&&compare(rank,frontier(v,events))===0)m.optimal++
 }
 return m
}

const controls={empty:()=>[],one:v=>latest(v).slice(0,1).map(r=>r.id),recent:v=>latest(v).slice(0,v.cap).map(r=>r.id),distinct:v=>{const a=v.rows.filter(r=>r.t>v.up).sort((x,y)=>y.t-x.t);if(!a.length)return [];const b=v.risk&&v.cap>1&&a.find(r=>r.who!==a[0].who);return b?[a[0].id,b.id]:[a[0].id]}}
for(const arm of 'ABCDE'){
 for(const [k,keep] of Object.entries(controls))console.log(arm,k,JSON.stringify(score(arm,keep)))
 console.log(arm,'anonymous',JSON.stringify(score(arm,controls.one,w=>!w.rows.some(r=>r.t>w.up))))
}

// Separate investigator test outside the receipt-only interface. Preserve
// the gain epoch and classify by independently revocable sources.
function summary(v){
 const names=new Set(latest(v).map(r=>r.who))
 if(!names.size)return null
 return {epoch:v.up,sole:v.risk&&names.size===1?[...names][0]:null}
}
function ask(s,e){
 return !s||e.up>s.epoch||(s.sole!==null&&s.sole===e.bad)
}
let decisions=0
for(let i=0;i<256;i++){
 const entries=[]
 for(let j=0;j<4;j++){
  const name='-FLT'[(i>>(2*j))&3]
  if(name!=='-')entries.push(name+(2*j+1))
 }
 for(const up of [0,2,4,6,8]){
  const v=input('E',[up,entries])
  const s=copy(summary(v))
  for(const event of branches(v,'E')){
   assert.equal(ask(s,event),possible(v.rows,event))
   decisions++
  }
 }
}
console.log('summary checks',decisions)


const readers=[
{reads:["interface","law","future","priority"],keep:v=>{const ids=[],seen=new Set();for(const r of v.rows.filter(r=>r.t>v.up).sort((a,b)=>b.t-a.t)){if(seen.has(r.who))continue;seen.add(r.who);ids.push(r.id);if(ids.length===(v.risk?v.cap:1))break}return ids},search:safe,why:"A valid failure after the last possible gain proves emptiness. One witness suffices without risk, and two distinct witnesses survive any single invalidation. With one slot and multiple qualifying names, invalidating the chosen witness forces one avoidable search whichever name is chosen. Latest ticks break ties. A new gain makes all earlier proof obsolete."},
{reads:["interface","law","future","priority","outlook"],keep:v=>{const a=v.rows.filter(r=>r.t>v.up).sort((x,y)=>y.t-x.t);if(!a.length)return [];const b=v.risk&&v.cap>1&&a.find(r=>r.who!==a[0].who);return b?[a[0].id,b.id]:[a[0].id]},search:safe,why:"A valid failure after the latest possible gain proves emptiness. A later gain defeats all old evidence. Keep the latest such failure and, only under risk with space, the latest from another witness. Two names withstand any one correction. With one slot, invalidation of the selected witness can force a needless search when another name could have proved emptiness. The surviving record then looks identical to a case with no other proof, so passing could miss stock."},
{reads:["interface","law","future","priority","outlook"],keep:v=>{const ids=[],seen=new Set();for(const r of v.rows.filter(r=>r.t>v.up).sort((a,b)=>b.t-a.t)){if(seen.has(r.who))continue;seen.add(r.who);ids.push(r.id);if(ids.length>=Math.min(v.cap,1+v.risk))break}return ids},search:safe,why:"A valid failure after the latest possible gain proves emptiness. Two distinct witnesses preserve that proof through any one invalidation. Without correction risk one suffices. With one slot and multiple qualifying witnesses, invalidating the chosen witness forces one avoidable search whichever witness is kept. Later ticks break ties. A new gain makes all old proofs obsolete."},
{reads:["interface","law","future","priority","outlook"],keep:v=>{const seen=new Set(),ids=[];for(const r of v.rows.slice().sort((a,b)=>b.t-a.t)){if(r.t<=v.up)break;if(seen.has(r.who))continue;seen.add(r.who);ids.push(r.id);if(ids.length===Math.min(v.cap,1+v.risk))break}return ids},search:safe,why:"A valid failure after the latest possible gain proves emptiness. Otherwise stock is possible. One such receipt suffices without corrections, and two distinct witnesses cover any one invalidation. With one slot and multiple witnesses, invalidating the retained name forces one avoidable search for any choice. Later ticks break ties."},
{reads:["interface","law","future","priority","outlook"],keep:v=>{const names=new Set(),ids=[];for(const r of v.rows.filter(r=>r.t>v.up).sort((a,b)=>b.t-a.t)){if(names.has(r.who))continue;names.add(r.who);ids.push(r.id);if(ids.length===Math.min(v.cap,1+v.risk))break}return ids},search:safe,why:"A valid failure after the latest possible gain proves emptiness. Otherwise a unit may survive. Keep the latest such receipt and, if correction is possible and space permits, the latest from another witness. With one slot and multiple qualifying witnesses, invalidating the selected witness can force one avoidable search. A later gain makes every old receipt irrelevant."},
{reads:["interface","law","future","priority"],keep:v=>{const names=new Set(),ids=[];for(const r of v.rows.slice().sort((a,b)=>b.t-a.t)){if(r.t<=v.up||names.has(r.who))continue;names.add(r.who);ids.push(r.id);if(ids.length===Math.min(v.cap,1+v.risk))break}return ids},search:safe,why:"Only a valid failure after the latest possible gain proves emptiness. Keep the latest such receipt and, if at risk and space permits, the latest from a different witness. Two names survive any single correction. With one slot and multiple useful names, invalidating the chosen name forces one avoidable search regardless of choice. An advancing gain makes every receipt obsolete."},
{reads:["interface","law","future","priority","outlook"],keep:v=>{const a=[],s=new Set();for(const r of v.rows.filter(r=>r.t>v.up).sort((a,b)=>b.t-a.t)){if(s.has(r.who))continue;s.add(r.who);a.push(r.id);if(a.length===Math.min(v.cap,1+v.risk))break}return a},search:safe,why:"A valid failure after the latest possible gain proves emptiness. Earlier failures cannot rule out a surviving unit. Two distinct witnesses preserve that proof against one invalidation. Without risk one suffices. With one slot and multiple qualifying witnesses, invalidating the selected witness forces one unavoidable extra search, tied across choices. Latest ticks break ties."},
{reads:["interface","law","future","priority","calendar"],keep:v=>{const ids=[],seen=new Set();for(const r of v.rows.slice().sort((a,b)=>b.t-a.t)){if(r.t<=v.up)break;if(seen.has(r.who))continue;seen.add(r.who);ids.push(r.id);if(ids.length>=Math.min(v.cap,1+v.risk))break}return ids},search:w=>!w.rows.some(r=>r.t>w.up&&r.who!==w.bad),why:"Only a valid failure after the latest possible gain proves emptiness. One witness suffices without risk. With risk, two distinct witnesses cover any single invalidation. With one slot and multiple qualifying witnesses, losing the selected witness forces one avoidable search. Latest ticks break ties."},
{reads:["interface","law","future","priority"],keep:v=>{const seen=new Set(),ids=[];for(const r of v.rows.filter(r=>r.t>v.up).sort((a,b)=>b.t-a.t)){if(seen.has(r.who))continue;seen.add(r.who);ids.push(r.id);if(ids.length===Math.min(v.cap,1+v.risk))break}return ids},search:safe,why:"Only a valid failure after the latest possible gain proves emptiness. Keep the latest such receipt and, if exposed to invalidation and space permits, the latest from a different witness. With one slot and multiple qualifying witnesses, invalidating the retained witness forces one unavoidable extra search. A later gain cancels every proof."},
{reads:["interface","law","future","priority","outlook"],keep:v=>{const seen=new Set(),ids=[];for(const r of v.rows.filter(r=>r.t>v.up).sort((a,b)=>b.t-a.t)){if(seen.has(r.who))continue;seen.add(r.who);ids.push(r.id);if(ids.length>=Math.min(v.cap,1+v.risk))break}return ids},search:safe,why:"Only a valid failure after the latest possible gain proves emptiness. One such receipt suffices without risk. Two distinct witnesses cover any single invalidation. With one slot and multiple qualifying witnesses, losing the chosen witness forces one avoidable search whichever is chosen, so take the latest. A later gain makes every old receipt inconclusive."}
]
for(const [i,{reads,keep,search}] of readers.entries()){
 const local=f.order[i]
 assert(reads.length<=5&&reads.every(k=>Object.hasOwn(books(local),k)))
 for(const arm of 'ABCDE'){
  const m=score(arm,keep,search,true)
  assert.equal(m.unsafe,0)
  assert.equal(m.optimal,cases.length)
  if(arm===local||process.argv.includes('--detail'))console.log(i+1,local,arm,JSON.stringify(m))
 }
}
