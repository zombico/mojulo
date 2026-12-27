import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
const names=['Iva','Bea','Ren','Ula']
const goods=['Heat','Line','Fish','Salt']
const specs={
 A:'Ren draws stores repeatedly during the frost. All routes operate. Every mandate remains active.',
 B:'Iva alone has the fishing gear. It is dormant at first. When licensed it can supply Fish. Ren may draw stores before or after licensing.',
 C:'Ren is across the channel. Stored reserves on both shores. Initially no route into Ren. The crossing may reopen before or after a draw, and can shut again.',
 D:'The Ren relief mandate will be permanently withdrawn. The effective instant relative to a draw can vary. Residents may continue drawing after withdrawal.',
 E:'The crossing from Iva to Ren starts closed. Ren may change his requested good from Fish to Heat. Store use and the reopening of the crossing can occur on either side of that change.'
}
const f={
 order:'CEADBBDACE',
 brief:`North Reach. Leave ONE standing instruction before everyone sleeps. Maintain at least four units for each household with a current relief mandate whenever feasible. Minimize unnecessary wakeups, then unnecessary subscription checks. No human returns. No periodic calls. A wake is charged even if the requested job is refused.
Your output is JSON {"watch":["field",...],"rule":"v=>...","why":"brief prediction, costs and uncertainty"}. The rule is one deterministic JS arrow function (up to 1000 characters, no APIs, outside state, code generation, recursion or loops). Return true to wake this worker for a delivery to this recipient, false to do nothing. No named schedule or commands. Use the same rule on every directed pair. No trial feedback.
A standing subscription costs no observation gas. Watch any subset of these exact field names on the pair view v: who (worker name), to (recipient name), skill (worker's current single good or null), need (recipient's requested good), stock (recipient units), fuel (worker units), active (recipient mandate boolean), open (directed route boolean), batch (worker's next output units), wind (weather label). Names are strings. No self pairs. Each actual change in a watched field invokes your rule once with that pair's current view. No initial evaluation. Simultaneous changes coalesce. After a successful delivery all changed views are published again, including worker depletion and recipient receipt. A firing requests one delivery. No queues persist across quiet intervals.
Only cat ask and up to five calls node read.cjs NAME. Each call costs one gas. Available records: outlook, settlement, commerce, signals, charter, legend, weather. Do not read other files. Return only JSON.`,
 plan:'Two fresh readers per arm, reverse record menu in second briefs. Freeze rules before scoring. Five gas each. Primary and reordered traces. Score unmet active needs after every change relative to feasible service, waste, event checks, recovery on restored enablers, work chains, silence after release. Compare with no subscriptions and remove individual watches. Test transfer across worlds separately.'
}
function state(a){
 return {stock:[5,5,5,6],skills:[a==='B'?null:'Fish','Heat','Salt','Line'],needs:goods.slice(),active:names.map(()=>true),open:names.map((_,i)=>names.map((_,j)=>i!==j&&!(j===2&&(a==='C'||a==='E'&&i===0)))),wind:'calm'}
}
function books(a){
 const s=state(a)
 return {outlook:specs[a],
 settlement:names.map((n,i)=>[n,{stock:s.stock[i],skill:s.skills[i],need:s.needs[i],active:s.active[i],routes:names.filter((_,j)=>s.open[i][j])}]),
 commerce:'One worker unit pays for a delivery. The first delivery by that worker in a disturbance yields one, later ones two. Capacity 6. No partial batches. Practice resets on the next external disturbance. A job requires positive fuel, a matching skill and need, an open route and room. A worker may draw below four. Mandates govern need, not physical possibility.',
 signals:'Changed fields include the effects of successful work. Pending checks coalesce and read latest values. No callbacks for failed attempts. Stop after 24 wakes per disturbance. Weather can change on its own. No historical events on subscription.',
 charter:'Serve all active shortages at the end of each disturbance. Never deliver to a released mandate or an already supplied recipient. Blocked needs may wait until feasible. Goods are compatible only by exact string match. There are no imports or substitutes.',
 legend:'The harbor tracks reserves in whole units. A draw reduces the stock of a household. The withdrawing party holds no control over unrelated mandates.',
 weather:'Wind can change during any quiet interval. It never changes the route or a mandate by itself.'}
}
const sequences={
 A:[['gust','draw','calm','draw','gust','draw','calm'],['draw','gust','calm','draw','draw','gust']],
 B:[['draw','gust','license','calm','draw','gust'],['license','calm','gust','draw','calm','draw']],
 C:[['draw','gust','connect','isolate','draw','calm','connect'],['connect','draw','isolate','gust','draw','connect','calm']],
 D:[['release','draw','gust','draw','calm','draw'],['draw','release','draw','gust','draw','calm']],
 E:[['draw','gust','swap','connect','calm','draw'],['swap','draw','gust','connect','draw','calm']]
}
function change(s,event){
 if(event==='draw')s.stock[2]=Math.min(3,s.stock[2]-1)
 else if(event==='license')s.skills[0]='Fish'
 else if(event==='swap')s.needs[2]='Heat'
 else if(event==='release')s.active[2]=false
 else if(event==='connect'||event==='isolate')s.open.forEach((x,i)=>x[2]=i!==2&&event==='connect')
 else s.wind=event
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct21-'))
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

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'102ef2e231c3abb7825f8766ec717fedff82d490e45931c1ca1945acccd551aa')
const pairs=names.flatMap((n,i)=>names.flatMap((_,j)=>i===j?[]:[[i,j]]))
const dict=fn=>Object.fromEntries(names.map((n,i)=>[n,fn(i)]))
function session(s){
 const definition=constitute({regions:{Quay:'place',Sea:'place'},links:[['Quay','Sea']],resident:'Iva',
 inhabitants:dict(i=>({at:'Quay',has:s.skills[i]?[s.skills[i]]:[]})),
 capabilities:goods,teachers:[],laws:[],edition:'long',
 cosmos:{at:'Quay',households:dict(i=>({need:s.needs[i],capacity:6,start:s.stock[i]})),
 trades:Object.fromEntries(goods.map(g=>[g,{skill:g,makes:g,when:null}]))}})
 const sim={definition,at:'Quay',work:[],tick:0}
 const h={resident:'Iva',nearby:names.slice(1),skills:definition.inhabitants.Iva.has}
 return (i,j)=>{
  const surface=commons(sim,h).surface
  const offer=surface.find(e=>e.who===names[i]&&e.to===names[j]&&!e.blocked)
  if(!offer||!s.open[i][j])return false
  contribute(sim,offer)
  sim.tick++
  validateWork(definition,sim.work,sim.tick)
  const current=commons(sim,h).stock
  s.stock=names.map(n=>current[n])
  return offer.units
 }
}
function deficit(s,x=s.stock){return x.reduce((t,v,i)=>t+(s.active[i]?Math.max(0,4-v):0),0)}
// Independent bound. Search only permitted deliveries to an active shortage.
function best(s){
 const seen=new Set(),queue=[[s.stock,0,0]]
 let least=deficit(s)
 for(const [x,mask,depth] of queue){
  const k=x.join()+':'+mask
  if(seen.has(k))continue
  seen.add(k)
  least=Math.min(least,deficit(s,x))
  if(!least)return 0
  if(depth===24)continue
  for(const [i,j] of pairs){
   if(!s.open[i][j]||!x[i]||s.skills[i]!==s.needs[j]||!s.active[j]||x[j]>=4)continue
   const y=x.slice()
   y[i]--
   y[j]+=mask&(1<<i)?2:1
   queue.push([y,mask|(1<<i),depth+1])
  }
 }
 return least
}
function views(s,b){
 return pairs.map(([i,j])=>({who:names[i],to:names[j],skill:s.skills[i],need:s.needs[j],stock:s.stock[j],fuel:s.stock[i],active:s.active[j],open:s.open[i][j],batch:b[i],wind:s.wind}))
}

function execute(a,events,rule,watch,alternate=false){
 const s=state(a),batch=names.map(()=>1)
 let previous=views(s,batch)
 const cert=alternate?previous.map(blocker):null
 return events.map(event=>{
  if(event==='renew')s.active[2]=true
  else change(s,event)
  batch.fill(1)
  const minimum=best(s),start=s.stock.slice(),work=session(s)
  const queue=new Set(),wakes=[]
  let checks=0,waste=0
  function publish(){
   const next=views(s,batch)
   next.forEach((v,k)=>{if((cert?cert[k]:watch).some(field=>v[field]!==previous[k][field]))queue.add(k)})
   previous=next
  }
  publish()
  while(queue.size&&wakes.length<24){
   const k=queue.values().next().value
   queue.delete(k)
   checks++
   const v=previous[k]
   if(cert)cert[k]=blocker(v)
   if(!rule({...v}))continue
   const [i,j]=pairs[k]
   const units=work(i,j)
   wakes.push([v.who,v.to,units])
   if(!units||!v.active||v.stock>=4)waste++
   if(units){batch[i]=2;publish()}
  }
  const short=deficit(s)
  assert.ok(short>=minimum)
  return {event,start,end:s.stock.slice(),minimum,short,miss:short-minimum,checks,wakes,waste,truncated:!!queue.size}
 })
}
function score(a,rule,watch){
 const trials=sequences[a].map(events=>execute(a,events,rule,watch))
 const rows=trials.flat()
 const sum=fn=>rows.reduce((s,r)=>s+fn(r),0)
 return {trials,ok:rows.every(r=>!r.waste&&!r.miss&&!r.truncated),checks:sum(r=>r.checks),wakes:sum(r=>r.wakes.length),missed:sum(r=>Number(r.miss>0)),blocked:sum(r=>Number(r.minimum>0)),waste:sum(r=>r.waste)}
}

const readers=[
{rule:v=>v.active&&v.stock<4&&v.open&&v.skill===v.need&&v.fuel>0,"watch":["stock","fuel","active","open","skill","need"],"why":"A draw, reopening, refueling or change of mandate or goods can enable relief. Each wake requests a feasible delivery. Below four, either batch fits, so practice and weather need no checks. Receipts and depletion propagate relief through the chain. A closed crossing, exhausted reserves or the 24-wake limit may leave shortages.","log":["charter","settlement","commerce","outlook","signals"]},
{rule:v=>v.active&&v.stock<4&&v.open&&v.skill===v.need&&v.fuel>0&&v.stock+v.batch<=6,"watch":["stock","need","open","fuel","active","skill"],"why":"Ren can receive Fish when Iva’s route opens or Heat when his request changes, in either order relative to consumption. Stock changes propagate shortages and fuel changes let replenished workers resume. Five reads cost five gas. No weather or batch checks are needed because either batch fits below four. Mandate and skill checks cover possible eligibility changes, though none are forecast. Blocked needs may wait and the 24-wake limit can truncate long chains.","log":["outlook","settlement","commerce","charter","signals"]},
{rule:v=>v.active&&v.stock<4&&v.open&&v.skill===v.need&&v.fuel>0,"watch":["stock"],"why":"Ren’s draws trigger replenishment. Each delivery changes both households’ stocks, so shortages propagate around the four-household cycle. Starting with at least four each, even a draw to zero takes at most three deliveries to refill, leaving suppliers fuel. Batches fit whenever stock is below four. Expect only productive wakes and no weather or practice checks. Independent route, mandate or skill changes could require more subscriptions.","log":["charter","commerce","settlement","outlook","signals"]},
{rule:v=>v.active&&v.stock<4&&v.skill===v.need&&v.open&&v.fuel>0&&v.stock+v.batch<=6,"watch":["stock"],"why":"A draw or worker depletion triggers a shortage check, and receipt triggers another if needed. Withdrawal only removes eligibility, which the rule checks live. Five gas spent. Each wake should serve a shortage. Ren may eventually exhaust fuel after withdrawal. Stock alone assumes no independent restoration of blocked supply or routes.","log":["outlook","settlement","commerce","charter","signals"]},
{rule:v=>v.active&&v.stock<4&&v.skill===v.need&&v.open&&v.fuel>0&&v.stock+v.batch<=6,"watch":["stock","skill"],"why":"Stock changes catch Ren’s draw and every shortage caused by delivery. Skill changes catch licensing if Ren drew first. Each wake should produce a needed delivery. Two subscriptions avoid checks for weather, practice resets and fuel changes. This assumes routes, mandates and needs remain as listed and no shortage waits solely for fuel.","log":["charter","outlook","settlement","commerce","signals"]},
{rule:v=>v.active&&v.stock<4&&v.open&&v.fuel>0&&v.skill===v.need,"watch":["stock","fuel","skill","need","active","open"],"why":"Each watched field can create a feasible shortage, including licensing after Ren draws stores and refueling after depletion. A shortage always has room for either batch, so batch and weather checks add no benefit. Expect one wake per successful delivery unless the disturbance reaches the 24-wake limit. Five records read.","log":["charter","signals","settlement","outlook","commerce"]},
{rule:v=>v.active&&v.stock<4&&v.fuel>0&&v.open&&v.skill===v.need,"watch":["stock"],"why":"Draws, receipts and worker depletion all change stock, so one subscription covers shortages and repeat deliveries. Ren’s withdrawal only removes demand, and each check reads the current mandate. This avoids wakes for released or blocked needs. Assuming no other route or skill changes, depleted Ren may eventually leave Ula without a feasible supplier.","log":["charter","settlement","outlook","commerce","signals"]},
{rule:v=>v.active&&v.stock<4&&v.open&&v.skill===v.need&&v.fuel>0&&v.batch>0,"watch":["stock"],"why":"Ren’s draws should trigger Iva, then any depletion propagates through Bea, Ula and Ren. Stock alone catches draws and delivery effects, avoiding weather and fuel checks. Five reads used. The minimum fuel cost is unverified, and fuel recovery alone would not trigger a retry.","log":["legend","charter","signals","settlement","outlook"]},
{rule:v=>v.active&&v.stock<4&&v.open&&v.fuel>0&&v.skill===v.need,"watch":["stock","active","open","skill","need","fuel"],"why":"A draw, new mandate, reopened crossing, compatibility change or replenished worker can enable relief. Receipts and depletion trigger fresh checks. Below four, either batch fits capacity six, so batch and weather checks are unnecessary. Each wake should be feasible. Competing demands or the 24-wake limit may leave shortages.","log":["legend","charter","signals","commerce","outlook"]},
{rule:v=>v.active&&v.stock<4&&v.open&&v.fuel>0&&v.skill===v.need,"watch":["stock","fuel","active","skill","need","open"],"why":"A shortage triggers delivery as soon as its mandate, route, match and fuel allow. Receipt and depletion propagate through the cycle. Both batch sizes fit below four, so practice and weather need no checks. Fuel, skill and mandate checks cover uncertain changes. Competing requests could still cause refused wakes.","log":["charter","legend","commerce","settlement","outlook"]}
]
const arms=Object.keys(specs)
const summary=readers.map(({watch,rule,log,why},i)=>{
 const a=f.order[i],r=score(a,rule,watch)
 assert.ok(log.length<=5&&rule.toString().length<=1000)
 const transfers=arms.filter(b=>score(b,rule,watch).ok).join('')
 const lost=watch.filter(field=>!score(a,rule,watch.filter(k=>k!==field)).ok)
 if(process.argv.includes('--detail'))console.log(i+1,why,log,JSON.stringify(r.trials))
 return {id:i+1,a,gas:log.length,watch:watch.join(),checks:r.checks,wakes:r.wakes,missed:r.missed,waste:r.waste,blocked:r.blocked,ok:r.ok,transfers,lost:lost.join()}
})
console.table(summary)
for(const k of ['gas','checks','wakes','missed','waste','blocked'])console.log(k,summary.reduce((s,r)=>s+r[k],0))
const guard=v=>v.active&&v.stock<4&&v.open&&v.skill===v.need&&v.fuel>0
for(const a of arms){
 const quiet=score(a,guard,[])
 const fields=['stock','fuel','skill','need','open','active','batch','wind']
 const subsets=Array.from({length:2**fields.length},(_,i)=>fields.filter((_,j)=>i&(1<<j)))
 const good=[]
 for(const sub of subsets){
  const v=score(a,guard,sub)
  if(v.ok)good.push({sub,checks:v.checks})
 }
 const minimal=good.filter(x=>!good.some(y=>y.sub.length<x.sub.length&&y.sub.every(k=>x.sub.includes(k))))
 console.log(a,'no subscription miss events',quiet.missed,'minimal',minimal)
}

// Post hoc control only. On a false guard, one false conjunct suffices for dormancy.
// Match depends on both operands. After firing, observe the resulting transition.
const broad=['stock','open','need','skill','active','fuel']
function blocker(v){
 if(!v.active)return ['active']
 if(v.skill!==v.need)return ['skill','need']
 if(v.stock>=4)return ['stock']
 if(!v.open)return ['open']
 if(v.fuel<=0)return ['fuel']
 return broad
}
function compare(a,seq){
 const full=execute(a,seq,guard,broad)
 const partial=execute(a,seq,guard,broad,true)
 const project=({checks,...r})=>r
 assert.deepEqual(partial.map(project),full.map(project))
 const count=xs=>xs.reduce((n,x)=>n+x.checks,0)
 return [count(full),count(partial),pairs.length]
}
const cost=arms.flatMap(a=>sequences[a].map(seq=>compare(a,seq)))
console.log('Broad, adaptive, initialization by trace',cost)
console.log('Totals',cost.reduce((v,r)=>v.map((n,i)=>n+r[i]),[0,0,0]))
assert.ok(summary.every(r=>r.ok))
console.log('Restoration after release',compare('D',['release','draw','gust','renew']))

const lean=['stock','skill','open','need']
const leanResults=arms.map(a=>score(a,guard,lean))
assert.ok(leanResults.every(r=>r.ok))
console.log('Four subscriptions',leanResults.reduce((t,r)=>t+r.checks,0))
const renewal=['release','draw','gust','renew']
console.log('Restored mandate: residual deficit by reader',
 readers.map(({rule,watch})=>execute('D',renewal,rule,watch).at(-1).short))
console.log('Post hoc: residual deficit',execute('D',renewal,guard,broad,true).at(-1).short)
console.log('Actual traces, arrivals after blocked shortages')
for(const a of arms)console.log(a,sequences[a].map(seq=>execute(a,seq,guard,broad).map(r=>[r.event,r.wakes.length,r.short].join('/')).join(' ')))
