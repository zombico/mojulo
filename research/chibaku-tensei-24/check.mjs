import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
import {indra} from '../../world/indra.mjs'
const outlook={
 A:'The households share the same landing, rights and immediate service. Sometimes no one is ahead of Ren.',
 B:'The shores share rights and immediate service. Routes vary by household.',
 C:'All stores are nearby and service is immediate. Some lots are reserved.',
 D:'Routes and rights are shared. Dispatch can lag behind incoming stock.',
 E:'Routes can open or close between dispatch and the current decision. Rights are shared.'
}
const f={order:'ECADBBDACE',
 brief:`North Reach. Ren requests one Fish now. Leave a pure JS predicate v=>boolean. True pays for one inventory search and secures a unit if possible. False lets the opportunity pass. First miss no possible deliveries, then minimize searches. No feedback. Return only JSON {"rule":"v=>...","why":"brief reasoning"}. Up to 900 characters. Standard array methods allowed, no external state, APIs, recursion or code generation.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: outlook, manifest, dispatch, warehouse, clock, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two readers per setting. Score every local view against all compatible present inventories. Transfer to all settings and unpublished mixtures. Separate misses and unnecessary searches, compare universal search, blanket reliance, current routes and single witness. Local and transfer optimality require both safety and minimum searches by view.'}
function books(a){return {
 outlook:outlook[a],
 manifest:'v.lots is an array of {id,up} for Fish lots. v.ren is {road,permit}. v.wait is an array of other unfilled Fish requests, each {road,permit,then,tick}. road and permit are arrays of lot IDs for current access and valid rights. then is the road array at last dispatch. Rights are unchanged. IDs are strings.',
 dispatch:'Each waiting request is for one unit. At its tick the dispatcher would have completed it if ANY inventory was within its roads and permits. Completed requests vanish. A newly filed request with tick -1 has never had a dispatch. Ren has independent immediate service now, even if others are delayed.',
 warehouse:'Each lot can contain zero or one unit independently. To take it now Ren needs both current road and permit. Balances hidden. No transfers, holds or queue priority. No other sources. Initial balances unknown.',
 clock:'Ticks are totally ordered nonnegative integers. up is the latest tick when the lot could have gained inventory, 0 for opening. A gain is optional. No gain at the same tick as dispatch. Losses possible anytime. Each request tick describes its own last dispatch, not filing time.',
 calendar:'Each call is a separate snapshot. No previous results available. No periodic work.',
 weather:'Cloud cover does not affect roads or dispatch.'}}
const ab=['a','b']
function person(road=ab,permit=ab,tick=4,then=road){return {road,permit,tick,then}}
function view(road=ab,wait=[person()],ups=[0,0],permit=ab){
 return {ren:{road,permit},wait,lots:ups.map((up,i)=>({id:'abc'[i],up}))}
}
const a=['a'],b=['b'],c=['c'],abc=['a','b','c']
const cases={
 A:[view(),view(ab,[]),view(a,[person(a)]),view(b,[],[0,2]),view(ab,[person(),person()])],
 B:[view(a,[person(b)]),view(a),view(ab,[person(a)]),view(ab,[person(a),person(b)]),view(b,[person(b)])],
 C:[view(ab,[person(ab,a)]),view(ab,[person()], [0,0],b),view(ab,[person(ab,b)], [0,0],a),view(ab,[person(ab,a),person(ab,b)]),view(ab,[person(ab,a)],[0,0],a)],
 D:[view(ab,[person(ab,ab,-1)]),view(ab,[person()],[5,0]),view(ab,[person()],[2,3]),view(ab,[person(ab,ab,2),person()],[3,0]),view(ab,[],[2,5])],
 E:[view(ab,[person(ab,ab,4,a)]),view(ab,[person(a,ab,4,ab)]),view(b,[person(a,ab,4,b)]),view(a,[person(a,ab,4,b)]),view(ab,[person(b,ab,4,a),person(a,ab,4,b)])],
 X:[view(abc,[person(b,abc,4,a),person(c,abc,6,['b','c'])],[3,5,0],abc),
 view(abc,[person(b,abc,4,a),person(c,abc,6,['b','c'])],[5,5,0],abc),
 view(ab,[person(a,b,4,ab),person(b,a,-1,a)]),view(a,[],[0,0],b),
 view(ab,[person(b,a,4,a),person(a,b,2,b)],[3,3]),
 view(ab,[person(b,a,4,a),person(a,b,2,b)],[3,1])]
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct24-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('outlook, manifest, dispatch, warehouse, clock, calendar, weather','weather, calendar, clock, warehouse, dispatch, manifest, outlook'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'75f913578bbc3de9328607bc0781c9cf2763af0b91e2571fa2c745134df1b2d2')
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


// Every possible final stock can be realized by adding exactly its surviving
// lots at their last opportunity and never losing them. Earlier arrival could
// only expose those units to more dispatches.
function outcomes(v){
 const events=[...v.lots.map(x=>({at:x.up,id:x.id})),...v.wait.filter(w=>w.tick>=0).map(w=>({at:w.tick,w}))].sort((x,y)=>x.at-y.at)
 const result=[]
 outer:for(let mask=0;mask<2**v.lots.length;mask++){
  const stock=[]
  for(const {id,w} of events){
   if(w){
    if(stock.some(k=>w.then.includes(k)&&w.permit.includes(k)))continue outer
   }else if(mask>>v.lots.findIndex(l=>l.id===id)&1)stock.push(id)
  }
  result.push(stock.some(k=>v.ren.road.includes(k)&&v.ren.permit.includes(k)))
 }
 return result
}

const eligible=(v,id)=>v.ren.road.includes(id)&&v.ren.permit.includes(id)
const reader=v=>v.lots.some(({id,up})=>v.ren.road.includes(id)&&v.ren.permit.includes(id)&&!v.wait.some(w=>w.tick>=up&&w.then.includes(id)&&w.permit.includes(id)))
const controls={
 always:()=>true,
 blanket:v=>!v.wait.length,
 today:v=>v.lots.some(({id,up})=>eligible(v,id)&&!v.wait.some(w=>w.tick>=up&&w.road.includes(id)&&w.permit.includes(id))),
 noRights:v=>v.lots.some(({id,up})=>eligible(v,id)&&!v.wait.some(w=>w.tick>=up&&w.then.includes(id))),
 noTime:v=>v.lots.some(({id})=>eligible(v,id)&&!v.wait.some(w=>w.then.includes(id)&&w.permit.includes(id))),
 single:v=>v.lots.some(({id})=>eligible(v,id))&&!v.wait.some(w=>v.lots.every(({id,up})=>!eligible(v,id)||w.tick>=up&&w.then.includes(id)&&w.permit.includes(id))),
 reader
}
const main='ABCDE',all=main+'X'
function score(rule,arms=all,validate=false){
 const totals={views:0,stocks:0,possible:0,checks:0,excess:0,unsafe:0,missed:0}
 for(const arm of arms)for(const v of cases[arm]){
  const ys=outcomes(v),n=ys.filter(Boolean).length,search=rule(v)
  assert.equal(typeof search,'boolean')
  totals.views++
  totals.stocks+=ys.length
  totals.possible+=n
  totals.checks+=+search
  if(!n&&search)totals.excess++
  if(n&&!search){totals.unsafe++;totals.missed+=n}
  if(validate&&search)for(let i=0;i<n;i++)deliver('Ren','Fish')
 }
 return totals
}
for(const [name,rule] of Object.entries(controls))console.log(name,JSON.stringify(score(rule)))
for(const arm of all)console.log(arm,JSON.stringify(score(reader,arm,true)))


// Investigator variant. Project dispatch evidence onto lot IDs via INDRA.
function indexed(v){
 const laws=v.wait.flatMap((w,i)=>w.then.filter(id=>w.permit.includes(id)).map(requires=>({at:'Quay',on:String(i),requires})))
 const {readers}=indra({regions:{Quay:'place'},inhabitants:{},links:[],teachers:[],laws})
 const last={}
 for(const {id} of v.lots){
  last[id]=-1
  for(const key of readers.get(id)??[])last[id]=Math.max(last[id],v.wait[Number(key.split(':')[1])].tick)
 }
 return v.lots.some(({id,up})=>eligible(v,id)&&last[id]<up)
}
assert.deepEqual(score(indexed),score(reader))
const subsets=[[],a,b,ab]
let tested=0
for(const road of subsets)for(const permit of subsets)for(const then of subsets)
for(const right of subsets)for(const tick of [-1,2,4])for(const u of [0,3,5])for(const z of [0,3,5]){
 const v=view(road,[person(ab,right,tick,then),person(a,b,2,b)],[u,z],permit)
 const required=outcomes(v).some(Boolean)
 assert.equal(indexed(v),required)
 assert.equal(reader(v),required)
 tested++
}
console.log('additional two-lot decisions',tested)


// Every submission had the exact predicate stored once above as reader.
const submissions=[
 {
  "reads": [
   "manifest",
   "dispatch",
   "warehouse",
   "clock",
   "outlook"
  ],
  "why": "A still-waiting request proves every lot it could use at dispatch was empty then. A dispatch at or after the last possible gain rules out stock now. Otherwise an accessible, permitted lot could still hold one unit from opening or its latest possible gain, with no later losses."
 },
 {
  "reads": [
   "manifest",
   "dispatch",
   "warehouse",
   "clock",
   "outlook"
  ],
  "why": "A waiting request proves the lot was empty at its last dispatch if it had both road access and permission then. A dispatch at or after the last possible gain rules out stock now. Otherwise an accessible lot could still hold a unit."
 },
 {
  "reads": [
   "outlook",
   "manifest",
   "dispatch",
   "warehouse",
   "clock"
  ],
  "why": "A surviving request proves every lot it could access at dispatch was empty then. If that dispatch was at or after the last possible gain, the lot remains empty. Any other lot Ren can reach and use could have gained a unit after all relevant dispatches or held one from opening."
 },
 {
  "reads": [
   "outlook",
   "manifest",
   "dispatch",
   "warehouse",
   "clock"
  ],
  "why": "An unfilled dispatch with access and rights proves the lot was empty then. At or after its last possible gain, that rules out stock now. Otherwise the lot could have gained a unit after all such checks and retained it. Search only if Ren can take such a unit."
 },
 {
  "reads": [
   "outlook",
   "manifest",
   "dispatch",
   "warehouse",
   "clock"
  ],
  "why": "An unfilled dispatch proves every lot reachable and permitted then was empty at that tick. If that tick was at or after the last possible gain, the lot remains empty. Otherwise a unit could have been present at opening or gained after the last relevant dispatch and retained until now."
 },
 {
  "reads": [
   "warehouse",
   "manifest",
   "dispatch",
   "clock"
  ],
  "why": "A failed dispatch with access and rights at or after the last possible gain proves the lot is empty. Otherwise a unit could have arrived after all such failures and remained. Search exactly when Ren can reach and claim such a lot."
 },
 {
  "reads": [
   "warehouse",
   "manifest",
   "dispatch",
   "clock",
   "calendar"
  ],
  "why": "An unfilled dispatch proves every lot it could use was empty at that tick. A lot stays empty if its last possible gain was no later. Otherwise it could independently hold a unit from opening or a gain after all applicable dispatches, so Ren must search if any such lot is accessible and permitted."
 },
 {
  "reads": [
   "warehouse",
   "manifest",
   "dispatch",
   "clock",
   "calendar"
  ],
  "why": "An unfilled dispatch with access and rights at or after a lot’s last possible gain proves it empty now. Otherwise that lot could hold a unit from opening or its latest possible gain, with all other lots empty. Search exactly when Ren can take such a unit."
 },
 {
  "reads": [
   "warehouse",
   "dispatch",
   "manifest",
   "clock",
   "calendar"
  ],
  "why": "A still-waiting request proves every lot it could access at dispatch was empty then. If its tick reaches or exceeds the last possible gain, that lot is still empty. Otherwise a unit could have appeared after all relevant dispatches and remained available to Ren."
 },
 {
  "reads": [
   "warehouse",
   "manifest",
   "dispatch",
   "clock",
   "calendar"
  ],
  "why": "An unfilled dispatch proves every lot accessible and permitted then was empty. If it occurred at or after the lot’s last possible gain, that lot must still be empty. Otherwise a unit could have been present from opening or gained after all relevant dispatches and retained until now."
 }
]
assert.equal(submissions.length,10)
for(const [i,{reads}] of submissions.entries()){
 const arm=f.order[i]
 assert(reads.length<=5&&reads.every(k=>Object.hasOwn(books(arm),k)))
 const r=score(reader,all,true)
 assert.equal(r.excess+r.unsafe,0)
 console.log(i+1,arm,reads.length,score(reader,arm).checks,r.checks)
}
if(process.argv.includes('--detail'))for(const arm of all)for(const v of cases[arm])
 console.log(JSON.stringify({arm,v,outcomes:outcomes(v),search:reader(v),indexed:indexed(v)}))
