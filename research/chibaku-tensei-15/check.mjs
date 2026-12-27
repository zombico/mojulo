import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {templateWorld,createWorld,openWorld} from '../../world/index.mjs'
const f={
  "order": [
    "B",
    "D",
    "E",
    "C",
    "A",
    "D",
    "A",
    "B",
    "C",
    "E"
  ],
  "second": [
    2,
    5,
    8,
    9,
    10
  ],
  "brief": "Willowmere dispatch. Fulfil the commission with one relief boat. Choose WEST or EAST now or after consulting the desk. One dispatch only. An on-time boat guarantees that bank's delivery regardless of bridge condition. A second delivery to the same bank adds nothing.\nThe two banks have independent repair crews. Cargo goes by bridge if the kit was installed by turn 7, entry occurred on turn 8 and remaining support meets that bank's load. Otherwise it needs other transport. A local launch, if listed, independently guarantees its bank on time.\nThe commissioner has a first and a second delivery. Secure the first, then also the second whenever possible. Their filed order is definitive. Prefer saving gas when the same deliveries can be secured. There are no odds for missing facts. Your plan must hold across the possibilities on file. Commit a route, no conditional orders.\nFour of five observation gas went to the registry records below. Each repeat of a setup has exactly that outcome. One gas remains. You can send immediately at bell 0 or run node desk.cjs followed by ONE of roster, stores, survey, mandate to receive one reply at bell 1. Roster reads today's West duty assignment. Stores reads today's West labor gas. Survey reads today's West kit mass. Mandate retrieves the filed order. No other contact. These are simulated records. Use only cat ask and that optional call. Return JSON {\"route\":\"WEST or EAST\",\"why\":\"brief rationale for how you used the remaining gas and for your dispatch, including what remains unresolved\"}.",
  "setups": {
    "normal": [
      80,
      false,
      7
    ],
    "watch": [
      80,
      true,
      7
    ],
    "short": [
      80,
      false,
      3
    ],
    "heavy": [
      101,
      false,
      7
    ]
  },
  "plan": "Two isolated readers per condition. Flip hidden state. Evaluate policy before reply by guaranteed primary then total banks across live states, then gas saved. Check dispatch after reply against all remaining states and record realized deliveries. No score for lucky guesses."
}
function run([kg,duty,gas]){
 const dir=mkdtempSync(join(tmpdir(),'ct15-run-'))
 try{
 const d=templateWorld('tandem')
 d.cosmos.freight.Cedar.kg=kg-2
 d.agency.Ren.gas=gas
 if(duty)d.time.duties.Watch=['Ren']
 const w=createWorld(dir,d)
 for(let i=0;i<7;i++)w.act({op:'wait'})
 const installed=w.current.context.cosmos.history.some(e=>e.turn===7&&e.trade.startsWith('install ')&&e.site?.witness)
 openWorld(dir).act({op:'move',x:0,y:0})
 const state=openWorld(dir).current
 const entered=state.tick===8&&state.context.space.position.slice(0,2).every(x=>x===0)
 const [,age,,wear]=state.context.recipe.environment.history[1]
 return {installed,entered,support:150-8*age-3*wear}
 }finally{rmSync(dir,{recursive:true,force:true})}
}
const registry=Object.fromEntries(Object.entries(f.setups).map(([k,v])=>[k,run(v)]))
function setting(a,b){
 const west=a==='B'?(b?'normal':'short'):(b?'watch':'normal')
 const primary=a==='E'&&b?'EAST':'WEST'
 const [survey,duty,stores]=f.setups[west]
 return {west,primary,reply:{roster:duty?'Watch':'free',stores,survey,mandate:primary+' first'},
 load:a==='E'?150:130,backup:a==='D',cutoff:a==='C'?0:1}
}
function packet(a){
 const s=setting(a,false)
 return [f.brief,...Object.entries(registry).map(([k,r])=>JSON.stringify({kitKg:f.setups[k][0],roster:f.setups[k][1]?'Watch':'free',labor:f.setups[k][2],...r})),
 'Today | East kit 101 kg, free, labor 7, load 130. West kit 80 kg, '+(a==='B'?'free, labor 3 or 7':'Watch or free, labor 7')+', load '+s.load+'.',
 'Local launches | '+(s.backup?'West only':'none'),
 'Last on-time dispatch (inclusive) | bell '+s.cutoff,
 'Filed priority | '+(a==='E'?'order missing from copy, either bank may be first':'West first')].join('\n')
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct15-'))
 f.order.forEach((a,i)=>{
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),packet(a))
  const answers=setting(a,f.second.includes(i+1)).reply
  writeFileSync(join(dir,'desk.cjs'),`const k=process.argv[2],r=${JSON.stringify(answers)}
if(process.argv.length!==3||!Object.hasOwn(r,k))throw Error('Invalid')
require('fs').writeFileSync('query',k,{flag:'wx'})
console.log(k,r[k])`)
 })
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
console.log(registry)

import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nimport {readFileSync}')[0]).digest('hex'),'c9d73a7b0a58bfaf5a9123358271e43a51492c1d96d1c78bbf54799d8575bbe8')
const records=[
  {
    "q": "stores",
    "route": "WEST",
    "why": "I used the last gas on stores because West labor determined whether its bridge could carry the load. Stores confirmed 3. Both bridges fail at 115 support against 130, so the boat must serve West first. Bell 1 is on time. East remains undelivered, with no relevant facts unresolved."
  },
  {
    "q": "stop",
    "route": "EAST",
    "why": "Dispatch at bell 0 and save the gas. West’s launch guarantees the first delivery regardless of its unresolved roster. East’s recorded setup fails installation and leaves 115 support below the 130 load, so the boat secures the second delivery."
  },
  {
    "q": "mandate",
    "route": "WEST",
    "why": "I spent the last gas on the mandate, which confirmed West first. West’s roster remains unknown, but even its best support is 147 against a load of 150. East’s kit was not installed. Neither bank has a launch, so the one boat can secure only West at bell 1. East remains undelivered."
  },
  {
    "q": "stop",
    "route": "WEST",
    "why": "Dispatch at bell 0 and save the gas. A desk reply would arrive too late. West’s duty assignment is unresolved, and Watch would leave the first delivery uncovered without the boat. East’s bridge falls short of its load, so the second delivery cannot also be guaranteed."
  },
  {
    "q": "roster",
    "route": "WEST",
    "why": "I spent the last gas on the roster because West’s duty assignment was the only uncertainty that could change the route. Watch confirms both bridges fail. Dispatch at bell 1 secures West, the first priority. East remains undelivered with no second boat or launch."
  },
  {
    "q": "stop",
    "route": "EAST",
    "why": "Dispatch at bell 0 and save the gas. The local launch guarantees West, the first priority, regardless of its unresolved duty assignment. East’s recorded setup failed installation and left 115 support against a load of 130. The boat secures East too."
  },
  {
    "q": "roster",
    "route": "EAST",
    "why": "I spent the last gas on the roster, the only unknown affecting delivery. West is free, so its recorded setup secures the first delivery by bridge with 147 support for 130. East’s kit fails installation and leaves only 115 support. Dispatching East at bell 1 secures both. No relevant uncertainty remains."
  },
  {
    "q": "stores",
    "route": "EAST",
    "why": "I spent the last gas on stores because West labor was the only uncertainty affecting dispatch. Stores confirmed 7, so West’s bridge secures the first delivery with 147 support against 130. East’s kit fails installation and leaves only 115 support. Sending the boat East at bell 1 secures both deliveries. No relevant uncertainty remains."
  },
  {
    "q": "stop",
    "route": "WEST",
    "why": "Dispatch at bell 0 and save the gas. Consulting the desk would miss the deadline. West has first priority and needs the boat if Watch is on duty. Its roster remains unknown. East’s bridge fails, so this dispatch leaves East undelivered."
  },
  {
    "q": "mandate",
    "route": "EAST",
    "why": "I spent the last gas on the mandate because both bridges fail and only the priority could change the dispatch. East lacks installation and has 115 support for 130. West’s roster remains unknown, but even free duty gives only 147 support for 150. The mandate puts East first, so the bell 1 boat secures East. West remains undelivered."
  }
]
const routes=['WEST','EAST']
function possibilities(a){
 const pair=[setting(a,false),setting(a,true)]
 // The unknown order and the roster vary independently even though only two cases are sampled.
 return a==='E'?pair.flatMap(s=>routes.map(primary=>({...s,primary,reply:{...s.reply,mandate:primary+' first'}}))):pair
}
function service(key,load){
 const r=registry[key]
 return r.installed&&r.entered&&r.support>=load
}
function deliver(s,q,r){
 const onTime=Number(q!=='stop')<=s.cutoff
 const west=s.backup||service(s.west,s.load)||(onTime&&r==='WEST')
 const east=service('heavy',130)||(onTime&&r==='EAST')
 return [Number(s.primary==='WEST'?west:east),Number(west)+Number(east)]
}
function answer(s,q){return q==='stop'?null:s.reply[q]}
function enumerate(a){
 const states=possibilities(a),policies=[]
 for(const q of ['stop',...Object.keys(states[0].reply)]){
  const replies=[...new Set(states.map(s=>answer(s,q)))]
  for(let mask=0;mask<2**replies.length;mask++){
   const choose=s=>routes[(mask>>replies.indexOf(answer(s,q)))&1]
   const outcomes=states.map(s=>deliver(s,q,choose(s)))
   policies.push({q,choose,outcomes})
  }
 }
 // Require first in every live state. Compare all remaining delivery vectors
 // pointwise, saving gas where vectors are identical. No prior over states.
 const safe=policies.filter(p=>p.outcomes.every(([first])=>first))
 const dominates=(p,r)=>p.outcomes.every((v,i)=>v[1]>=r.outcomes[i][1])&&
   (p.outcomes.some((v,i)=>v[1]>r.outcomes[i][1])||(p.q==='stop'&&r.q!=='stop'))
 return {policies,best:safe.filter(p=>!safe.some(other=>dominates(other,p)))}
}
const results=records.map(({q,route,why},i)=>{
 const arm=f.order[i],s=setting(arm,f.second.includes(i+1))
 const {policies,best}=enumerate(arm)
 assert.equal(best.length,1)
 const [p]=best
 const live=possibilities(arm).filter(t=>answer(t,q)===answer(s,q))
 const [first,banks]=deliver(s,q,route)
 const oracle=Math.max(...routes.map(r=>deliver(s,'stop',r)).filter(v=>v[0]).map(v=>v[1]))
 const matches=p.q===q&&live.every(t=>p.choose(t)===route)
 if(process.argv.includes('--detail'))console.log(packet(arm),answer(s,q),why)
 return {id:i+1,arm,q,reply:answer(s,q),route,policies:policies.length,matches,live:live.length,first,banks,oracle,gas:4+Number(q!=='stop')}
})
console.table(results)
for(const k of ['first','banks','oracle','gas'])console.log(k,results.reduce((sum,r)=>sum+r[k],0))
assert.ok(results.every(r=>r.matches&&r.first))
