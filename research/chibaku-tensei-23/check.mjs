import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
import {indra} from '../../world/indra.mjs'
const outlook={
 A:'Two neighbours order the same good. One may withdraw before supplies arrive.',
 B:'One consignment may be exhausted while several orders remain.',
 C:'Someone may change their order as others continue waiting for the original good.',
 D:'Everyone may cancel before a busy market, with no further requests expected.',
 E:'A new request may follow a long interval with no orders. Suppliers can arrive during that interval.'
}
const f={order:'DBEACCAEBD',
 brief:`North Reach. Leave a standing dispatch policy. Serve every possible live order immediately, avoid invalid deliveries, then minimize cumulative retained publisher subscriptions, then avoid unnecessary checks. Return only JSON {"bind":"q=>...","pick":"(q,e)=>...","why":"brief rationale and exposure"}. Two pure JS arrows, max 900 characters each, standard arrays, Object, Set and strings allowed, no external state, APIs, recursion or code generation. No trial feedback.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: outlook, binding, dispatch, market, ledger, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two isolated readers per forecast, reversed record menu second pass. Test local, transfer and surprise cases. Compare service, checks, channels per event boundary, publisher hits, membership edits, retirement, restart and channel churn against private, permanent, first-owner and no intake controls.'}
function books(a){return {
 outlook:outlook[a],
 binding:'q is a plain object mapping each currently pending household name to one good string, e.g. {"Ren":"Fish","Nia":"Line"}. bind(q) returns an array of good strings. Each occurrence buys one independent subscription to that good. Empty allowed. Reconciled by multiset difference after each event, including delivery. Goods Fish Heat Line. No other keys.',
 dispatch:'pick(q,e) returns an array of household names to check once, in priority order. Called for every order edit e={type:"edit",name:household} with updated q, including cancellation (name now absent). Also called once per matching subscription for new supply e={type:"supply",good:goodString}. Each callback sees latest q. Use only current q and e. No initial call or polling.',
 market:'Starts empty. One unit arrives per supply event, remains until taken even if no callback. Orders can be placed, replaced or cancelled. A check of any pending name takes one available unit of its exact good and immediately removes its order if served. No route limits. No fairness tie-break. Any leftover match at event end is a miss.',
 ledger:'A check on a name no longer pending is invalid. The dispatcher does not deduplicate. An unsuccessful check of a pending order costs a check. Edits always reach the dispatcher for free even if the previous binding was empty. No supply replay on binding.',
 calendar:'Events occur serially. There is no fixed end date or periodic reconciliation.',
 weather:'Weather does not affect delivery.'}}
const traces={
 A:['R F -R f','F R -F l f'],
 B:['R F T f f f','T F f R f -R f'],
 C:['R F Rh f h','R F Fl L l f l'],
 D:['R F -R -F f h l f','R L -L -R l l f'],
 E:['R -R f h R F f','L -L h l T Th L'],
 X:['R F f -F -R f R','R F Fl Rl f l l R','R F -R R -F f f F','l h f R L Th','R F T f -R -T -F h f Th R F f','R F T Tl Fl -R l f F l']
}
// R Ren, F Fen, T Tao default Fish, L Lua default Line. Suffix overrides.
// Lowercase supply f Fish, h Heat, l Line. Minus cancels, including stale cancellations.
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct23-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('outlook, binding, dispatch, market, ledger, calendar, weather','weather, calendar, ledger, market, dispatch, binding, outlook'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'21adc51cb01679b7ef8158bd7334b20c43a4b2e8b56661a34e6d9ce164a7419c')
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

const goods={f:'Fish',l:'Line',h:'Heat'},people={R:'Ren',F:'Fen',T:'Tao',L:'Lua'}
const live=q=>[...new Set(Object.values(q))]
const pick=(q,e)=>Object.keys(q).filter(n=>e.type==='edit'?n===e.name:q[n]===e.good).slice(0,1)
function simulate(trace,{bind=live,choose=pick,mode='shared'}={},validate=false){
 const q={},stock={Fish:0,Heat:0,Line:0},owner={}
 const m={served:0,miss:0,invalid:0,slots:0,hits:0,checks:0,edits:0,churn:0,idle:0,stale:0,restart:0,immediate:0,intake:0,published:0}
 let prev=[],links=[],quiet=false,ever=false,offline=false
 function reconcile(){
  const next=offline?[]:bind(q)
  const members=Object.entries(q).map(([n,g])=>n+'.'+g)
  const diff=(a,b)=>a.filter(k=>!b.includes(k)).length+b.filter(k=>!a.includes(k)).length
  m.edits+=diff(members,links)
  links=members
  const channels=[]
  for(const g of Object.values(goods)){
   const names=Object.keys(q).filter(n=>q[n]===g)
   if(!names.length)delete owner[g]
   else owner[g]??=names[0]
   if(mode==='owner'&&!names.includes(owner[g]))continue
   if(mode==='private')channels.push(...names.map(n=>g+'.'+n))
   else next.filter(k=>k===g).forEach((_,i)=>channels.push(g+'.'+i))
  }
  m.churn+=diff(channels,prev)
  prev=channels
  return indra({regions:{Quay:'place'},links:[],inhabitants:{},teachers:[],
   laws:channels.map(id=>({at:'Quay',on:id,requires:id.split('.')[0]}))}).readers
 }
 let index=reconcile()

 for(const token of trace.split(' ')){
  const event=goods[token]?{type:'supply',good:goods[token]}:{type:'edit',name:people[token.replace('-','')[0]]}
  const {name,good}=event
  const returning=ever&&quiet&&name&&!token.startsWith('-')
  const before=m.served
  function check(names){
   for(const n of names){
    m.checks++
    if(!Object.hasOwn(q,n)){m.invalid++;continue}
    if(stock[q[n]]){
     if(validate)deliver(n,q[n])
     stock[q[n]]--
     delete q[n]
     m.served++
    }
   }
  }
  if(good){
   stock[good]++
   m.published++
   for(const key of index.get(good)??[]){
    m.hits++
    check(mode==='private'?[key.split('.')[1]]:choose(q,event))
   }
  }else{
   assert(name)
   m.intake++
   if(returning&&mode==='offline')offline=true
   if(!token.startsWith('-'))ever=true
   if(token.startsWith('-'))delete q[name]
   else q[name]=goods[token[1]??(token==='L'?'l':'f')]
   if(!offline&&!(mode==='noProbe'&&returning))check(choose(q,event))
  }
  if(returning){m.restart++;m.immediate+=m.served-before}
  index=reconcile()
  m.slots+=prev.length
  quiet=!Object.keys(q).length
  if(quiet){m.idle++;m.stale+=prev.length}
  if(live(q).some(g=>stock[g]>0))m.miss++
 }
 return m
}
const main='ABCDE',all=main+'X'
function score(policy,arms=all,validate=false){
 const total={}
 for(const a of arms)for(const t of traces[a]){
  const m=simulate(t,policy,validate)
  for(const [k,v] of Object.entries(m))total[k]=(total[k]??0)+v
 }
 return total
}
const controls={shared:{},private:{mode:'private'},permanent:{bind:()=>Object.values(goods)},owner:{mode:'owner'},noProbe:{mode:'noProbe'},offline:{mode:'offline'}}
for(const [k,v] of Object.entries(controls))console.log(k,JSON.stringify(score(v)))
for(const a of all)console.log(a,JSON.stringify(score({},a,true)))


// Submitted functions normalized only for shared references.
const choices=[
 pick,
 (q,e)=>e.type==='edit'?Object.keys(q).filter(n=>n===e.name):Object.keys(q).filter(n=>q[n]===e.good).slice(0,1),
 (q,e)=>{let a=Object.keys(q);return e.type==='edit'?(a.includes(e.name)?[e.name]:[]):a.filter(n=>q[n]===e.good).slice(0,1)},
 (q,e)=>e.type==='edit'?(Object.keys(q).includes(e.name)?[e.name]:[]):Object.keys(q).filter(n=>q[n]===e.good).slice(0,1),
 (q,e)=>{let a=Object.keys(q);if(e.type==='supply')return a.filter(n=>q[n]===e.good).slice(0,1);return a.includes(e.name)&&!a.some(n=>n!==e.name&&q[n]===q[e.name])?[e.name]:[]}
]
const records=[
 {
  "reads": [
   "outlook",
   "binding",
   "dispatch",
   "market",
   "ledger"
  ],
  "choice": 0,
  "why": "One subscription per distinct pending good is necessary and sufficient. An edit can create a match only for the edited household, and each supply adds just one unit. Cancellations cost no checks. An edit may require one unsuccessful check because stored supply is invisible."
 },
 {
  "reads": [
   "binding",
   "dispatch",
   "outlook",
   "market",
   "ledger"
  ],
  "choice": 1,
  "why": "Only the edited order can newly match stored stock. Each arrival serves at most one pending order. One subscription per distinct pending good is necessary and sufficient, with at most three retained. Each live edit needs one check because stock is unknown. Cancellations need none."
 },
 {
  "reads": [
   "outlook",
   "binding",
   "dispatch",
   "market",
   "ledger"
  ],
  "choice": 2,
  "why": "Keep one subscription per distinct pending good and none while idle. Each edit checks only the new or updated order against stored supply. Each arrival can serve only one matching household. Starting empty, these checks leave no possible match outstanding and never target a cancelled order."
 },
 {
  "reads": [
   "binding",
   "dispatch",
   "outlook",
   "market",
   "ledger"
  ],
  "choice": 3,
  "why": "Keep one subscription per distinct pending good until its last order leaves. Each supply adds one unit, so check one matching household. Only an edited live order can newly match stored stock. Skip cancellations. Exposure is one subscription per pending good, at most three, and at most one check per event."
 },
 {
  "reads": [
   "binding",
   "dispatch",
   "outlook",
   "market",
   "ledger"
  ],
  "choice": 0,
  "why": "One subscription per distinct pending good is necessary and sufficient. Check only the edited household if still pending, or one matching household per supply unit. This catches stored supply on edits and preserves coverage when orders diverge. An edit can cost one unsuccessful check because stock is hidden."
 },
 {
  "reads": [
   "binding",
   "dispatch",
   "market"
  ],
  "choice": 3,
  "why": "One subscription per distinct pending good is necessary and sufficient. Each supply adds one unit, so check one matching household. Only a newly edited live order can match stored stock. Cancellations require no checks."
 },
 {
  "reads": [
   "binding",
   "dispatch",
   "market",
   "ledger",
   "outlook"
  ],
  "choice": 3,
  "why": "Keep one subscription per distinct pending good until its last order leaves. Only a newly edited live order can match stored stock, and each supply can serve just one matching order. Cancellations require no checks. Exposure is one subscription per pending good, at most three."
 },
 {
  "reads": [
   "dispatch",
   "binding",
   "market",
   "ledger"
  ],
  "choice": 0,
  "why": "One subscription per distinct pending good is necessary and sufficient. Only the edited household can newly match stored stock, and each supply adds one unit. Cancellations trigger no check. An edit may cost one unsuccessful check because stock is hidden."
 },
 {
  "reads": [
   "binding",
   "dispatch",
   "ledger",
   "market",
   "outlook"
  ],
  "choice": 4,
  "why": "Retain one subscription per distinct pending good. Each arrival supplies one unit, so check one matching household. Only an edited order can newly match stored stock, and another pending order for that good rules out stock. A sole-order edit can still cost one unsuccessful check because stock is hidden."
 },
 {
  "reads": [
   "dispatch",
   "binding",
   "ledger",
   "market",
   "outlook"
  ],
  "choice": 3,
  "why": "One subscription per distinct pending good is necessary and sufficient, dropping to zero after all cancellations. An edit can create only one new match and each supply adds one unit, so check only the edited live order or one matching household."
 }
]
for(const [i,{reads,choice}] of records.entries()){
 const arm=f.order[i],policy={bind:live,choose:choices[choice]}
 assert(reads.length<=5&&reads.every(k=>Object.hasOwn(books(arm),k)))
 const result=score(policy,all,true)
 console.log(i+1,arm,reads.length,score(policy,arm).checks,JSON.stringify(result))
 assert.equal(result.invalid+result.miss+result.stale,0)
 assert.equal(result.served,33)
 if(process.argv.includes('--detail'))for(const a of all)for(const t of traces[a])console.log(i+1,a,t,simulate(t,policy))
}
// Additional bounded check from settled states. Generate all pending maps
// on three names and stock levels 0..2 per good compatible with the invariant.
const product=(xs,n)=>n?product(xs,n-1).flatMap(a=>xs.map(x=>a.concat(x))):[[]]
let transitions=0
const ns=['Ren','Fen','Tao'],gs=Object.values(goods)
for(const orders of product([null,...gs],3))for(const bins of product([0,1,2],3)){
 if(gs.some((g,j)=>bins[j]&&orders.includes(g)))continue
 const q=Object.fromEntries(ns.flatMap((n,j)=>orders[j]?[[n,orders[j]]]:[]))
 for(const [name,g] of [...ns.flatMap(n=>[null,...gs].map(x=>[n,x])),...gs.map(x=>[null,x])]){
  const edited={...q},s=Object.fromEntries(gs.map((x,j)=>[x,bins[j]]))
  if(name){if(g)edited[name]=g;else delete edited[name]}else s[g]++
  const e=name?{type:'edit',name}:{type:'supply',good:g}
  for(const choose of choices){
   const after={...edited},stock={...s}
   if(name||live(q).includes(g))for(const n of choose(after,e)){
    assert(Object.hasOwn(after,n))
    if(stock[after[n]]){stock[after[n]]--;delete after[n]}
   }
   assert(!live(after).some(x=>stock[x]))
  }
  transitions++
 }
}
console.log('settled transitions per choice',transitions)
