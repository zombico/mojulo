// 1228e Engineering 01. Run with Node 24 on trusted source trees.
// node research/1228e/controls.mjs . research/1228d1/groundfall
// This probe never writes to either source tree. Its authority policy is an E proposal.
import assert from 'node:assert/strict'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
const [repo,character] = process.argv.slice(2)
if(!repo) throw Error('Supply the Mojulo tree containing research/1228d1. An unpacked Character 14 tree is optional.')
const from = (root,name) => import(pathToFileURL(resolve(root,name)).href)
const {planHydroChain}=await from(repo,'control/lib/graph/physics/hydro.js')
const {HYDRO_SCENARIOS,planHydroScene}=await from(repo,'control/lib/graph/views/science/hydro-view.js')
const {circleSides}=await from(repo,'research/1228d1/curvature.mjs')
const inventory=JSON.parse(readFileSync(join(repo,'research/1228d1/Mojulo-Science-Inventory.json')))
const glow=inventory.routes.find(r=>r.question.change==='bolt-glow')
assert.equal(glow.resolution.outcome,'unsupported')
const views=['dam','generator','penstock','plant','spillway','turbine']
for(const view of views)assert.ok(HYDRO_SCENARIOS.includes(view))
const cases=[[60,20],[60,40],[120,20]].map(([head,flow])=>{
 const c=planHydroChain({head,flow})
 const MW=c.power.elec/1e6
 for(const scale of [1,2])for(const scenario of views){
  const {stats,faces}=planHydroScene({head,flow,scale,scenario})
  assert.equal(stats.scenario,scenario)
  assert.ok(faces.length)
  assert.equal(stats.powerMW.elec,MW)
  assert.equal(stats.jetV,c.jet.v)
  assert.equal(stats.rpm,c.runner.rpm)
 }
 return {head,flow,MW,jetSpeed:c.jet.v}
})
assert.equal(cases[0].MW*2,cases[1].MW)
assert.equal(cases[1].MW,cases[2].MW)
assert.equal(cases[1].jetSpeed,cases[0].jetSpeed)
assert.ok(cases[2].jetSpeed>cases[1].jetSpeed)
// The user may authorize a single experiment or a bounded standing rule.
// An ordinary quality warning may recommend work. It cannot grant authority.
function propose({authority,scope,errorPx,budget,spent=0,reserve=0,smooth=true,consumed=false}){
 const before=18, radius=30
 const stay=reason=>({reason,sides:before,added:0})
 if(scope!=='postbox-rim'||!smooth)return stay('outside scope')
 if(!['once','delegated'].includes(authority))return stay('suggest')
 if(authority==='once'&&consumed)return stay('grant spent')
 if(authority==='delegated'&&errorPx<=0.25)return stay('within tolerance')
 const sides=circleSides(radius,0.25)
 if(sides-before>budget-spent-reserve)return stay('protect reserve')
 return {reason:'preview',sides,added:sides-before}
}
assert.equal(circleSides(30,0.5),18)
const gap=n=>30*(1-Math.cos(Math.PI/n))
const input={scope:'postbox-rim',errorPx:gap(18),budget:9,reserve:2}
const trials=[
 [{authority:'ordinary'},'suggest'],
 [{authority:'once'},'preview'],
 [{authority:'once',consumed:true},'grant spent'],
 [{authority:'delegated'},'preview'],
 [{authority:'delegated',errorPx:0.25},'within tolerance'],
 [{authority:'delegated',scope:'hinge'},'outside scope'],
 [{authority:'once',smooth:false},'outside scope'],
 [{authority:'once',budget:8},'protect reserve'],
 [{authority:'delegated',spent:1},'protect reserve']
].map(([changes,reason])=>{
 const request={...input,...changes},result=propose(request)
 assert.equal(result.reason,reason)
 if(reason==='preview'){
  assert.equal(result.sides,25)
  assert.ok(gap(result.sides)<=0.25&&gap(result.sides-1)>0.25)
  assert.ok(result.added+request.reserve+ (request.spent||0)<=request.budget)
 } else assert.equal(result.added,0)
 return {request,result}
})
let motion={state:'not supplied'}
if(character){
 const {performance08}=await from(character,'performance.mjs')
 const {cases14}=await from(character,'cases.mjs')
 let pairs=0,pass
 for(const clip of ['first','long','diagonal','soft']){
  assert.ok(cases14[clip])
  for(const t of [0,1.10,1.86,2.65,3.09,4.40]){
   const [a,b]=['centre','14'].map(version=>performance08({actor:'Ren',clip,...cases14[clip],version,t,hips:0,ribs:0,breath:1,toe:6}).body)
   const feet=m=>m.ground.legs.map(q=>[q.heel,q.ball,q.toe,q.ankle])
   assert.equal(feet(a).length,2)
   for(const p of feet(a).flat()){
    assert.ok(p.length===3&&Array.from(p).every(Number.isFinite))
   }
   assert.deepEqual(feet(a),feet(b))
   if(clip==='first'&&t===1.86){
    pass=[a,b].map(m=>Number(m.walk.mid[0].toFixed(2)))
    assert.ok(Math.abs(pass[1]-pass[0])>0)
   }
   pairs++
  }
 }
 motion={state:'checkout',actor:'Ren',pairs,passingLateralMm:pass}
}
console.log(JSON.stringify({hydro:{cases,viewScaleCombinations:36},glowToCurrent:glow.resolution.outcome,policyExample:trials,motion},null,2))
