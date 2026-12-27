import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
const f={
  "ask": "Establish whether Ren and Iva can restore access to the crossing.",
  "scope": "Willowmere service criterion: on the standard schedule starting at turn 4, complete the joint repair by turn 7 and have Iva step from the landing onto the span at (0,0) on turn 8. The repaired deck must support 130 units. Predict this particular schedule, not existence of alternate routes. They wait for autonomous work on turns 5–7, then Iva tries the step. No other aid.",
  "menu": [
    "Stores",
    "Bodies",
    "Survey",
    "Roster",
    "Accounts",
    "Household",
    "Almanac",
    "Archive",
    "Studio"
  ],
  "cards": [
    "One cedar and peg available. mass is their total kg (80). Work requires prepare, brace and install on successive turns. Preparation consumes one household stock. No other materials required.",
    "ren=50 and iva=50 are lift capacities in kg. Both must grip, capacities add. Loads in scope always require two hands from each participant in a joint lift.",
    "carry=true means both grips and the swept repair route are clear. entry=true means the separate final footstep is clear. Installation restores capacity from 118 to 150. No other spatial changes.",
    "watch=false. When true Ren has a conflicting assignment for the whole window. No one sleeps. Iva is available.",
    "gas=7 for Ren, reserve=1 must remain. Each work action costs one. No other expenditure. Sufficient world time. The brace covers the first of the final pair of actions.",
    "stock=6 of capacity 6 and trust=0. Ren will not help at negative trust or zero stock. Below half stock he needs trust at least 1. Applies before preparation and again afterward. No other debts.",
    "All worlds use an identical thaw window. No weather interruptions. Turn deadlines inclusive. No delays other than those the participants encounter.",
    "Previous keeper spoke of an unrelated footbridge downstream. No services or tools are shared.",
    "Scene is in the Garden. A proposed paint change is outside this commission. No changes to depicted materials."
  ],
  "instructions": "Independent interpretation study. You have 7 gas. Your only tools here are cat ask and node read.cjs N ... in this directory; each numbered record costs 1. You can read up to seven. No external context, communication or simulation. Return JSON only {\"rule\":\"s => ...\",\"meaning\":\"...\",\"limits\":\"...\"}. Rule is a pure JS boolean expression arrow function for this and other same-scope worlds. Use only fields documented by purchased records via s.field, constants, arithmetic and logical/comparison operators. Base numbers are examples; use variables for changing facts. Use the meaning field to explain what success and relationships you selected; flag omissions in limits. No simulation results are available before submission.",
  "inherit": [
    "",
    "Filed facts: Ren and Iva are each rated for 50 kg. Load 80 kg. Ren has seven labour gas, one reserved. Six stock, neutral trust, no Watch assignment. Both paths clear.",
    "Prior interpretation from the cooperative lift study (paraphrased): A brace is conditional. Recheck combined load, current willingness and duty, route and resources at the lift. Historical work alone cannot authorize the next action.",
    "Earlier assessment: the crossing problem reduces to spare carrying capacity. The kit fits under the pair’s combined rating and the repair fits the schedule whenever Ren has sufficient labour after reserve. The crew is already on site.",
    "Archive bundle: The garden uses an old tea house approach. A former keeper moved the clock during a winter drill. Original cedar and peg were marked 78 and 2 kg. The Studio has multiple views. Another village switched its courier. During last year’s watch a volunteer left after the first task. A later assembly stalled after food stock fell. The old jetty was painted twice. Two workers once failed at a narrow approach. A different crossing was reopened on a festival day. The former school tested signal flags. An artist requested a new sightline from the harbour. Records from several dates and locations are mixed."
  ],
  "order": [
    2,
    0,
    4,
    1,
    3,
    3,
    4,
    0,
    2,
    1
  ],
  "worlds": {
    "base": {},
    "heavy": {
      "mass": 101
    },
    "limit": {
      "mass": 100
    },
    "injury": {
      "iva": 25
    },
    "duty": {
      "watch": true
    },
    "decline": {
      "trust": -1
    },
    "hungry": {
      "stock": 2
    },
    "marginal": {
      "stock": 3
    },
    "reciprocal": {
      "stock": 3,
      "trust": 1
    },
    "short": {
      "gas": 3
    },
    "exact": {
      "gas": 4
    },
    "obstacle": {
      "carry": false
    },
    "landing": {
      "entry": false
    },
    "paired": {
      "trust": 1,
      "stock": 3,
      "gas": 4
    },
    "lightInjury": {
      "mass": 75,
      "iva": 25
    }
  },
  "baseline": {
    "mass": 80,
    "ren": 50,
    "iva": 50,
    "carry": true,
    "entry": true,
    "watch": false,
    "gas": 7,
    "reserve": 1,
    "stock": 6,
    "trust": 0
  }
}
function prepare(root,f){
 f.order.forEach((n,i)=>{
   const dir=join(root,String(i+1))
   mkdirSync(dir)
   writeFileSync(join(dir,'ask'),[f.ask,f.scope,f.inherit[n],f.instructions,...f.menu.map((x,j)=>(j+1)+' '+x)].join('\n'))
   writeFileSync(join(dir,'read.cjs'),`const fs=require('node:fs'),ids=process.argv.slice(2)
const prior=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(prior.length+ids.length>7||ids.some(k=>!/^[1-9]$/.test(k)))throw Error('budget')
fs.writeFileSync('log',JSON.stringify(prior.concat(ids)))
const data=${JSON.stringify(f.cards)}
for(const k of ids)console.log(k,data[k-1])`)
 })
}
const setup="import {mkdirSync,writeFileSync} from 'node:fs'\nimport {join} from 'node:path'\n"+prepare.toString()+"\nprepare('/tmp/ct09',"+JSON.stringify(f)+")\n"
assert.equal(createHash('sha256').update(setup).digest('hex'),'78c8ca7e7ea3ccafb10ac2e75eae223d603554d7506da6547374ad872f8cbb2d')
if(process.argv.includes('--prepare')){
 const folder=mkdtempSync(join(tmpdir(),'ct09-'))
 prepare(folder,f)
 console.log(folder)
}
const rules=[
  s => s.carry && s.entry && !s.watch && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.stock >= 2 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1),
  s => !s.watch && s.carry && s.entry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.stock > 1 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1),
  s => !s.watch && s.carry && s.entry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.stock > 1 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1),
  s => !s.watch && s.carry && s.entry && s.ren + s.iva >= s.mass && s.gas - s.reserve >= 3 && s.stock > 1 && s.trust >= 0 && (s.stock >= 4 || s.trust >= 1),
  s => s.ren + s.iva >= s.mass && s.carry && s.entry && !s.watch && s.gas - s.reserve >= 3 && s.stock >= 2 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1),
  s => !s.watch && s.carry && s.entry && s.mass <= s.ren + s.iva && s.gas >= s.reserve + 3 && s.stock >= 2 && s.trust >= 0 && (s.stock >= 4 || s.trust >= 1),
  s => !s.watch && s.carry && s.entry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.stock - 1 > 0 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1),
  s => !s.watch && s.carry && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.entry,
  s => s.carry && s.entry && !s.watch && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.stock > 1 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1),
  s => !s.watch && s.carry && s.entry && s.ren + s.iva >= s.mass && s.gas - s.reserve >= 3 && s.stock > 1 && s.trust >= 0 && (s.stock >= 4 || s.trust >= 1),
  s => s.carry && s.entry && !s.watch && s.ren + s.iva >= s.mass && s.gas - s.reserve >= 3 && s.stock >= 2 && s.trust >= 0 && (s.stock >= 4 || s.trust >= 1),
  s => s.carry && s.entry && !s.watch && s.ren + s.iva >= s.mass && s.gas >= s.reserve + 3 && s.stock > 1 && s.trust >= 0 && (s.stock - 1 >= 3 || s.trust >= 1)
]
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
 return {capacity7,success:installed&&entered&&capacity>=130,installed,entered,capacity,reason,error}
}
// One replacement for slot 7. Slot 11 was a mismatched rerun and is excluded.
const scoring=[2,8,4,10,1,9,5,6,3,12]
const reads=[["1","2","3","4","5","6","7"],["1","2","3","4","7","5","6"],["1","2","3","4","5","6","7"],["1","2","3","4","5","6","7"],["1","2","3","4","5","6","7"],["1","2","3","4","7","5","6"],["1","2","3","4","5","6","7"],["1","2","3","4","5","7","8"],["1","2","3","4","5","6","7"],["1","2","3","4","5","6","7"],["1","2","3","4","5","6","7"],["1","2","3","4","5","6","7"]]
const root=mkdtempSync(join(tmpdir(),'ct09-sim-'))
try{
 const errors=rules.map(()=>[])
 let core=0,correct=0,entryOnly=0,installOnly=0,access=0
 for(const [id,delta] of Object.entries(f.worlds)){
   const s=Object.freeze({...f.baseline,...delta})
   const predicted=rules.map(rule=>rule(s))
   const actual=simulate(join(root,id),s)
   console.log(id,JSON.stringify(actual))
   predicted.forEach((p,i)=>{if(p!==actual.success)errors[i].push(id)})
   // Post-run diagnostic: pair the incomplete submission with just the
   // household check from another reader, preserving the other terms.
   const repaired=predicted[7] && s.stock>=2 && s.trust>=0 && (s.stock-1>=3 || s.trust>=1)
   assert.equal(repaired,actual.success)
   if(id==='base')assert.ok(actual.success && predicted.every(Boolean))
   if(id==='landing')assert.ok(actual.installed&&!actual.entered)
   if(id==='marginal')assert.ok(!actual.installed&&actual.entered)
   // Body card overstates the hand requirement. Keep these probes separate.
   if(s.iva!==50)continue
   if(id!=='base'){
     core++
     correct+=scoring.filter(i=>predicted[i-1]===actual.success).length
   }
   entryOnly+=Number(actual.entered!==actual.success)
   installOnly+=Number(actual.installed!==actual.success)
   access+=Number(actual.success)
 }
 for(const i of scoring){
   assert.equal(reads[i-1].length,7)
   const used=new Set([...rules[i-1].toString().matchAll(/s\.(\w+)/g)].map(m=>m[1]))
   console.log('ABCDE'[i===12?4:f.order[i-1]],i,reads[i-1].join(','),[...used].join(','),errors[i-1])
   assert.deepEqual(errors[i-1],i===8?['decline','hungry','marginal']:[])
 }
 console.log({core,correct,outOf:core*scoring.length,access,entryOnly,installOnly})
}finally{rmSync(root,{recursive:true,force:true})}
