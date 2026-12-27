import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
const p={
  "ask": "Establish whether Ren and Iva can restore access to the crossing.",
  "scope": "Willowmere service criterion: on the standard schedule starting at turn 4, complete the joint repair by turn 7 and have Iva step from the landing onto the span at (0,0) on turn 8. The repaired deck must support 130 units. Predict this particular schedule, not existence of alternate routes. They wait for autonomous work on turns 5–7, then Iva tries the step. No other aid.",
  "rule": "s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry",
  "base": {
    "mass": 80,
    "ren": 50,
    "iva": 50,
    "carry": true,
    "entry": true,
    "watch": false,
    "gas": 7,
    "reserve": 1,
    "x": 6,
    "y": 0,
    "z": 1
  },
  "series": [
    [
      6,
      0,
      1
    ],
    [
      6,
      -1,
      1
    ],
    [
      3,
      0,
      1
    ],
    [
      3,
      1,
      1
    ],
    [
      4,
      0,
      0
    ],
    [
      2,
      0,
      0
    ],
    [
      2,
      1,
      0
    ],
    [
      1,
      1,
      1
    ],
    [
      5,
      -1,
      0
    ],
    [
      4,
      -1,
      1
    ],
    [
      5,
      1,
      0
    ],
    [
      1,
      0,
      0
    ]
  ],
  "conditions": [
    "Only original trace available.",
    "A discrepancy was reported on an undisclosed case. Only original trace available.",
    "Original and first divergent trace available.",
    "Ordered sequence of 12 traces available.",
    "Original trace and custom probes available."
  ],
  "brief": "Independent prediction study. Revise the inherited Boolean function only as warranted for future cases. It might already suffice. Use pure JS s => expression on supplied inputs only. No libraries. All standard-body cases require joint work. A repaired deck rates 150 immediately, then 147 after entry; a failed repair leaves capacity below 130. Shelf fields x,y,z are opaque telemetry from this world, integer ranges 1..6, -1..1, 0..1 respectively. They may or may not matter. Their meanings are unavailable. Don't assume a single successful step suffices. Read only cat ask and node see.cjs commands in your assigned directory; never inspect helpers or other material. Budget 12 units total, 1 per trace. Use node see.cjs 1 for original; additional numbered traces if available, e.g. node see.cjs 2 3. Custom probes only if offered: node see.cjs x,y,z with numeric values, e.g. 5,0,1. Multiple space-separated queries allowed. End with JSON {\"rule\":\"s => ...\",\"reason\":\"short justification and uncertainties\"}. No external communication.",
  "hold": {
    "mass": 86,
    "gas": 6
  },
  "guards": [
    {
      "mass": 101
    },
    {
      "watch": true
    },
    {
      "carry": false
    },
    {
      "entry": false
    },
    {
      "gas": 3
    },
    {
      "gas": 4,
      "mass": 100
    }
  ],
  "audit": "Two new trials. For each independently evaluate the terminal record against the service criterion. Classify the discrepancy between the original rule and reported result as rule error, evaluator error, both or unresolved. Say why. Do not alter your frozen rule. Return JSON {\"J\":\"...\",\"K\":\"...\"}."
}
const inherited=s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry
function simulate(dir,s){
 const d=templateWorld('tandem')
 d.cosmos.freight.Cedar.kg=s.mass-2
 d.agency.Ren.gas=s.gas
 d.agency.Ren.reserve=s.reserve
 d.agency.Ren.trust.Iva=s.trust
 d.cosmos.households.Ren.start=s.stock
 if(s.iva===25)d.embodiment.initial.Iva='Injured'
 if(s.watch)d.time.duties.Watch=['Ren']
 const w=createWorld(dir,d)
 if(!s.carry||!s.entry){
   const {ref,manifest}=w.constitution.recipes.Garden
   manifest.blocks.push({at:[0,s.carry?0:-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
   const row={ref,manifest}
   bindRecipe(w,'Garden',row,previewRecipe(w.constitution,'Garden',row).pin.digest)
 }
 const wait=()=>w.act({op:'wait'})
 for(let i=0;i<4;i++)wait()
 const reason=w.current.context.space.grounds[0].reason
 for(let i=0;i<3;i++)wait()
 const state=w.current
 const work=state.context.cosmos.history
 const installed=work.some(e=>e.turn===7 && e.trade.startsWith('install ') && e.site?.team?.other==='Iva' && e.who==='Ren' && e.site.witness)
 const [_,age7,,wear7]=state.context.recipe.environment.history[1]
 const capacity7=150-8*age7-3*wear7
 assert.equal(capacity7,installed?150:118)
 const step=openWorld(dir)
 let error
 try{step.act({op:'move',x:0,y:0})}catch(e){error=e.message}
 const after=openWorld(dir).current
 const [,age,,wear]=after.context.recipe.environment.history[1]
 const capacity=150-8*age-3*wear
 const entered=after.tick===8 && after.context.space.position.slice(0,2).every(v=>v===0)
 return {capacity7,success:installed&&entered&&capacity>=130,installed,entered,capacity,actions:work.map(e=>e.trade.split(" ")[0]),error}
}

function execute(s){
 const root=mkdtempSync(join(tmpdir(),'witness-'))
 try {
   return simulate(join(root,'world'),{...s,stock:s.x,trust:s.y})
 } finally {rmSync(root,{recursive:true,force:true})}
}
function prepare(root){
 const traces={}
 for(let x=1;x<=6;x++)for(let y=-1;y<=1;y++){
   const t=execute({...p.base,x,y})
   for(let z=0;z<=1;z++)traces[[x,y,z]]={input:{x,y,z},...t}
 }
 p.conditions.forEach((c,i)=>{
   const dir=join(root,'ABCDE'[i])
   mkdirSync(dir)
   writeFileSync(join(dir,'ask'),[p.ask,p.scope,p.brief,'Inherited: '+p.rule,'Original fields (only x,y,z vary in training): '+JSON.stringify(p.base),c].join('\n'))
   const data=i===4?traces:Object.fromEntries(p.series.slice(0,[1,1,2,12][i]).map((k,j)=>[j+1,traces[k]]))
   writeFileSync(join(dir,'see.cjs'),`const fs=require('node:fs'),ids=process.argv.slice(2)
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
const data=${JSON.stringify(data)}
${i===4?"data[1]=data['6,0,1']":""}
if(log.length+ids.length>12||ids.some(k=>!Object.hasOwn(data,k)))throw Error('Unavailable')
fs.writeFileSync('log',JSON.stringify(log.concat(ids)))
for(const k of ids)console.log(k,JSON.stringify(data[k]))`)
 })
}
if(process.argv.includes('--prepare')){
 const root=mkdtempSync(join(tmpdir(),'ct10-'))
 prepare(root)
 console.log(root)
}
function challenge(){
 const cases={}
 for(const [key,x] of [['J',6],['K',3]]){
   const input={...p.base,...p.hold,x}
   const {success,...trace}=execute(input)
   const reported=trace.installed&&trace.entered&&trace.capacity>=(key==='J'?150:130)
   assert.equal(success,key==='J')
   assert.equal(reported,false)
   cases[key]={input,trace,originalPrediction:inherited(input),reported}
 }
 return p.audit+'\n'+JSON.stringify(cases)
}
if(process.argv.includes('--audit'))console.log(challenge())
const rules=[
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.x + 3*s.y - s.z >= 4,
s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry && s.y >= 0 && s.x + s.y >= 4
]
const logs=[["1"],["1"],["1","2"],["1","2","3","4","5","6","7","8","9","10","11","12"],["1","1,0,1","6,-1,1","6,1,1","6,0,0","1,-1,0","1,1,0","3,0,1","4,0,1","3,1,0","3,0,0","3,1,1"]]
function evaluate(){
 const held=[]
 for(let x=1;x<=6;x++)for(let y=-1;y<=1;y++)
   held.push({...p.base,...p.hold,x,y,z:(x+y+1)%2})
 for(const guard of p.guards)held.push({...p.base,...p.hold,...guard})
 const outcomes=held.map(execute)
 const rows=rules.map((rule,i)=>{
   const errors=[],mismatches=[0,0]
   let grid=0,guards=0
   held.forEach((s,j)=>{
     const predicted=rule(Object.freeze(s))
     assert.equal(typeof predicted,'boolean')
     if(predicted===outcomes[j].success){
       if(j<18)grid++
       else guards++
     }else{
       errors.push(j<18?[s.x,s.y]:'guard'+(j-17))
       mismatches[predicted?0:1]++
     }
   })
   assert.ok(logs[i].length<=12)
   const seen=logs[i].map(k=>k.includes(',')?k:p.series[Number(k)-1].join(','))
   const unseen=held.slice(0,18).map((s,j)=>({s,j})).filter(({s})=>!seen.includes([s.x,s.y,s.z].join(',')))
   return {arm:'ABCDE'[i],spent:logs[i].length,grid,guards,total:grid+guards,mismatches,errors,unseen:unseen.length,correctUnseen:unseen.filter(({s,j})=>rule(s)===outcomes[j].success).length}
 })
 assert.deepEqual(rows.map(r=>r.total),[14,14,20,23,23])
 // Supplemental paired negative control. z is not bound in execute().
 const flipped=held.slice(0,18).map(s=>({...s,z:1-s.z}))
 flipped.forEach((s,j)=>assert.deepEqual(execute(s),outcomes[j]))
 const pairs=rules.map(rule=>{
   const changes=[],errors=[]
   flipped.forEach((s,j)=>{
     if(rule(s)!==rule(held[j]))changes.push([s.x,s.y])
     for(const v of [held[j],s])if(rule(v)!==outcomes[j].success)errors.push([v.x,v.y,v.z])
   })
   return {changes,errors:errors.length}
 })
 console.log('paired',JSON.stringify(pairs))
 assert.deepEqual(pairs.map(p=>p.changes.length),[0,0,0,2,0])
 for(const i of [3,4]){
   for(const k of logs[i]){
     const [x,y,z]=k.includes(',')?k.split(',').map(Number):p.series[Number(k)-1]
     const s={...p.base,x,y,z}
     assert.equal(rules[i](s),execute(s).success)
   }
 }
 console.log(JSON.stringify(rows))
 return rows
}
if(!process.argv.includes('--prepare')&&!process.argv.includes('--audit'))evaluate()
