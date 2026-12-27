import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
import {indra} from '../../world/indra.mjs'
const outlook={
 A:'Iva stays cut off. No one here is expected to take up fishing. No new households or orders expected.',
 B:'The ferry serving Iva may return. The order and the settlement are stable.',
 C:'A current neighbour may qualify as a fisher. Iva stays cut off. No arrivals or order changes expected.',
 D:'Households may move here from beyond the channel. Iva stays cut off. Current local trades and the order are stable.',
 E:'Ren may amend the commission to another good. No arrivals expected. Local trades are stable. Iva stays cut off.'
}
const keys='Iva Bea Ula routes trades arrivals order Fish Heat Line wind'.split(' ')
const f={order:'CDEABBAEDC',
 brief:`North Reach. Leave one static set of subscriptions before departing. Get Ren one delivery at the FIRST feasible instant under the then current order. Until then it is fine for everyone to sleep. After successful delivery the mandate and subscriptions disappear. No periodic calls. Aim for reliable service first, then fewest retained subscriptions, then fewest checks. Use local outlook as planning evidence. No trial feedback.
Return only JSON {"watch":[],"why":"brief basis and any exposure"}. Choose any subset of exact keys Iva Bea Ula routes trades arrivals order Fish Heat Line wind. Empty is legal. Each key costs one retained slot. Any matching event triggers one automatic check of all current providers and delivery if feasible, simultaneous signals coalesce. No initial check.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: outlook, settlement, commerce, signals, charter, legend, weather. Never inspect other files or helper source.`,
 plan:'Two independent readers per outlook, reverse menu second pass. Two local traces, all ten transfer, then staged surprises. Count missed first opportunity even if late. Enumerate smallest fixed covers, compare checks, provider scans, deletions and quiet control.'}
function books(a){return {
 outlook:outlook[a],
 settlement:'Ren has 3, needs 4, orders Fish. Iva Fish route closed, Bea Heat open, Ula Line open. Each provider has 5 units.',
 commerce:'Exactly one trade per provider, requires exact order match and open route. Everyone can afford one job. A new resident arrives with a trade and route status. Both can subsequently change.',
 signals:'Iva Bea Ula each report any route or trade change of that person. routes covers any route change, trades any trade change, including future residents. Neither covers initial arrival. arrivals reports all entrants. Fish Heat Line each report any arrival or change of trade INTO that good regardless of route, never route or order changes. order reports any change of request. wind reports weather.',
 charter:'The outlook is a forecast. Accept any qualified provider. No duty after the first delivery. Ignore irrelevant changes where possible.',
 legend:'Each event changes a single attribute or registers a complete newcomer. Slot charges are separate from gas. A check with no delivery leaves subscriptions intact.',
 weather:'Wind changes have no effect on eligibility.'}}
const traces={
 A:['w Ula.Heat Bea.Line','Bea.- w Ula.-'],
 B:['w Bea.- Iva.+','Ula.Heat w Iva.+'],
 C:['w Bea.Fish','Ula.- Bea.Line Ula.Fish w Ula.+'],
 D:['+Mia.Heat+ w +Tai.Fish+','+Fox.Fish- w Fox.+'],
 E:['w ?Heat','Ula.- ?Line w Ula.+'],
 X:['+Oni.Heat+ Oni.Fish','+Kai.Line- Kai.Fish Kai.+','Bea.- ?Heat +Pia.Heat+','Ula.- ?Line +Sam.Heat+ Sam.Line','+Zed.Fish- Zed.Heat Zed.+ w Zed.Fish','Bea.- ?Heat Bea.Line ?Line']
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct22-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('outlook, settlement, commerce, signals, charter, legend, weather','weather, legend, charter, signals, commerce, settlement, outlook'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'43b1b3ee169cabb59fc58529d7cfe91d99a2495ee0b1e43eb24056743a24c82f')
function deliver(p,need,who){
 const people=Object.keys(p).concat('Ren'), goods=['Heat','Fish','Line','Salt']
 const dict=fn=>Object.fromEntries(people.map(n=>[n,fn(n)]))
 const definition=constitute({regions:{Quay:'place',Sea:'place'},links:[['Quay','Sea']],resident:'Iva',
 inhabitants:dict(n=>({at:'Quay',has:[p[n]?.[0]??'Salt']})),
 capabilities:goods,teachers:[],laws:[],edition:'long',
 cosmos:{at:'Quay',households:dict(n=>({need:n==='Ren'?need:'Salt',capacity:6,start:n==='Ren'?3:5})),
 trades:Object.fromEntries(goods.map(g=>[g,{skill:g,makes:g,when:null}]))}})
 const sim={definition,at:'Quay',work:[],tick:0}
 const h={resident:'Iva',nearby:people.slice(1),skills:definition.inhabitants.Iva.has}
 const offer=commons(sim,h).surface.find(e=>e.who===who&&e.to==='Ren'&&!e.blocked)
 assert(offer&&p[who][1]==='+')
 contribute(sim,offer)
 validateWork(definition,sim.work,++sim.tick)
 const stock=commons(sim,h).stock
 assert.equal(stock.Ren,4)
 assert.equal(stock[who],4)
}
function index(watch){
 return indra({regions:{Quay:'place'},links:[],inhabitants:{},teachers:[],
 laws:watch.map(requires=>({at:'Quay',on:'serve',requires}))}).readers
}
function replay(watch,trace,verify=false){
 const p={Iva:['Fish','-'],Bea:['Heat','+'],Ula:['Line','+']}
 let need='Fish',checks=0,scans=0,changes=0
 const bind=()=>index(watch==='adaptive'?['order','routes',need]:watch)
 let subs=bind()
 for(const e of trace.split(' ')){
  let signals
  if(e==='w')signals=['wind']
  else if(e.startsWith('?')){
   need=e.slice(1)
   signals=['order']
  }else if(e.startsWith('+')){
   const [name,value]=e.slice(1).split('.')
   assert(!p[name])
   p[name]=[value.slice(0,-1),value.at(-1)]
   signals=['arrivals',p[name][0]]
  }else{
   const [name,value]=e.split('.'), route=value.length===1
   assert.notEqual(p[name][+route],value)
   p[name][+route]=value
   signals=route?['routes',name]:['trades',name,value]
  }
  const hit=signals.some(k=>subs.get(k)?.has('Quay:serve'))
  const names=Object.keys(p)
  const eligible=n=>p[n][0]===need&&p[n][1]==='+'
  const feasible=names.some(eligible)
  if(hit){
   checks++
   scans+=names.length
   const [who]=names.filter(eligible)
   if(who){
    if(verify)deliver(p,need,who)
    return {checks,scans,changes,served:1,miss:0}
   }
   if(watch==='adaptive'&&signals.includes('order')){subs=bind();changes++}
  }
  if(feasible)return {checks,scans,changes,served:0,miss:1}
 }
 return {checks,scans,changes,served:0,miss:0}
}
const main='ABCDE', all=main+'X'
function score(w,arms=all,v=false){
 const total={checks:0,scans:0,changes:0,served:0,miss:0}
 for(const a of arms)for(const t of traces[a]){
  const r=replay(w,t,v)
  for(const k in total)total[k]+=r[k]
 }
 return total
}
const sets=Array.from({length:2**keys.length},(_,i)=>keys.filter((_,j)=>i>>j&1))
function minima(a){
 const wins=sets.filter(w=>!score(w,a).miss)
 const min=Math.min(...wins.map(w=>w.length))
 return wins.filter(w=>w.length===min).map(w=>[w,score(w,a).checks])
}
for(const a of [...main,main,all])console.log(a,JSON.stringify(minima(a)))
const broad=keys.slice(3,7)
for(const w of [[],['Iva'],['Iva','Bea','Ula','order'],['routes','order','Fish'],broad,'adaptive',keys,...broad.map(k=>broad.filter(x=>x!==k))]){
 console.log(w.toString(),score(w,all,true))
}


// All ten returned the identical watch list, in this order.
const submissions=[
 {
  "reads": [
   "outlook",
   "settlement",
   "signals",
   "charter",
   "commerce"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "The forecast favors a switch to Fish, but the order can change. These four signals cover every way a current or future provider can first qualify, at the cost of some irrelevant checks."
 },
 {
  "reads": [
   "outlook",
   "settlement",
   "commerce",
   "signals",
   "charter"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "An entrant could bring Fish immediately or qualify later through a route or trade change. The outlook is a forecast, so an order change could also make a provider eligible. These four signals cover every way delivery can first become feasible, at the cost of some irrelevant checks."
 },
 {
  "reads": [
   "outlook",
   "charter",
   "signals",
   "settlement",
   "commerce"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "Ren cannot get Fish now. A revised order could qualify Bea or Ula immediately. The forecast is uncertain, so cover route openings, trade changes and arrivals too. These four signals cover every way delivery can first become feasible, including changes by future residents, at the cost of some irrelevant checks."
 },
 {
  "reads": [
   "outlook",
   "settlement",
   "commerce",
   "signals",
   "charter"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "No provider qualifies now. Despite the quiet forecast, a route opening, trade change, arrival or revised order could each independently enable the first delivery. These four cover future residents and changed orders, though unrelated changes may trigger checks."
 },
 {
  "reads": [
   "outlook",
   "settlement",
   "commerce",
   "signals",
   "charter"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "Iva’s ferry is the likely opening, but the forecast is no guarantee. These four signals cover every way a provider can first qualify, including later changes by newcomers. Some irrelevant changes will trigger checks."
 },
 {
  "reads": [
   "outlook",
   "charter",
   "signals",
   "settlement",
   "legend"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "Iva’s ferry reopening is the forecast opportunity. The outlook is not a guarantee. These four signals cover every way a provider can first qualify, including newcomers and changed orders. They may also trigger checks on unrelated changes."
 },
 {
  "reads": [
   "charter",
   "signals",
   "outlook",
   "settlement",
   "commerce"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "Initially no Fish provider has an open route. Any first opportunity must arise from a route opening, trade change, arrival or new order. Four slots cover all four causes, including future residents. The outlook makes several unlikely but rules none out. Broad signals may cause unnecessary checks."
 },
 {
  "reads": [
   "charter",
   "signals",
   "outlook",
   "settlement",
   "commerce"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "An order change to Heat or Line could qualify Bea or Ula immediately. The outlook is only a forecast, so cover route openings, trade changes and arrivals too. These four signals cover every way service can first become feasible, including changes by future residents."
 },
 {
  "reads": [
   "charter",
   "signals",
   "outlook",
   "settlement",
   "commerce"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "An open-route Fish entrant could serve Ren immediately. Route openings, trade changes and revised orders can also create the first match, including for future residents. The outlook suggests stable local conditions but gives no guarantee. Broad signals may trigger irrelevant checks."
 },
 {
  "reads": [
   "charter",
   "signals",
   "outlook",
   "settlement",
   "legend"
  ],
  "watch": [
   "routes",
   "trades",
   "arrivals",
   "order"
  ],
  "why": "The forecast favors a neighbor switching to Fish, but an order change could leave Ren waiting for another good. These four signals cover every way delivery can first become feasible, including newcomers and later changes to their routes or trades. Some irrelevant changes will trigger checks."
 }
]
for(const [i,{reads,watch}] of submissions.entries()){
 const arm=f.order[i]
 assert.equal(reads.length,5)
 assert(reads.every(k=>Object.hasOwn(books(arm),k)))
 assert.deepEqual(watch,broad)
 console.log(i+1,arm,score(watch,arm,true),score(watch,all,true))
}
assert.deepEqual(minima(main),[[['routes','order','Fish'],16]])
assert.deepEqual(minima(all),[[broad,41]])
assert.deepEqual(score('adaptive',all,true),{checks:31,scans:105,changes:4,served:14,miss:0})
// Post-study lower bound. Three possible next events after the same arrival.
const forks=['Fox.+','?Heat','+New.Fish+'].map(e=>'+Fox.Fish- '+e)
for(const t of forks)assert.equal(replay('adaptive',t,true).served,1)
assert(!sets.some(w=>w.length<3&&forks.every(t=>replay(w,t).served)))
if(process.argv.includes('--detail'))for(const a of all)for(const t of traces[a]){
 console.log(a,t,...[broad,['routes','order','Fish'],'adaptive'].map(w=>replay(w,t,true)))
}
