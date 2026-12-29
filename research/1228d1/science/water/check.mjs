import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {experiment,trials,allocate,detail} from './binding.mjs'
import {hydro} from '../hydro.mjs'
import {HYDRO_SCENARIOS} from '../../../../control/lib/graph/views/science/hydro-view.js'

const flood=experiment(trials.Flood)
const reference=JSON.stringify(flood)
let count=0,stopped=0
for(const head of [5,45,60,300])for(const turbine of [0,1,20,40,300,600])
for(const spill of [0,1,20,60,80,100])for(const net of [-1,0,10]){
  const inflow=turbine+spill+net
  if(inflow<0)continue
  const world=experiment([head,inflow,turbine,spill])
  assert.deepEqual(Object.keys(world),HYDRO_SCENARIOS)
  const expected=hydro.observe({head,inflow,turbine,spill})
  assert.equal(expected.delta_m3,60*net)
  for(const [id,v] of Object.entries(world)){
    assert.equal(id,v.id)
    assert.equal(v.design,flood[id].design)
    assert.deepEqual(v.result,expected)
    assert.equal(v.result,world.dam.result)
    assert.equal(v.runner.MW,expected.MW)
    assert.equal(v.result.residual_m3,0)
    assert.ok(Math.abs(v.gates.reduce((n,g)=>n+g.q,0)-spill)<1e-9)
    assert.equal(v.outlets.length,spill?7:0)
    assert.equal(v.runner.flow,turbine)
    if(!turbine)assert.ok(Object.values(v.runner).every(n=>n===0))
    count++
  }
  if(!turbine)stopped++
}
assert.equal(count,2568)
assert.equal(stopped,68)
assert.equal(JSON.stringify(flood),reference)
const diverted=experiment(trials['Divert 20'])
const draw=experiment(trials['Draw down'])
assert.deepEqual(diverted.spillway.outlets,draw.spillway.outlets)
assert.equal(draw.dam.result.end_m3,4800)
assert.equal(draw.generator.result.MW,2*diverted.generator.result.MW)
assert.equal(draw.turbine.runner.omega,diverted.turbine.runner.omega)
assert.equal(draw.turbine.runner.torque,2*diverted.turbine.runner.torque)
assert.deepEqual(flood.generator.runner,experiment(trials['Ordinary river']).generator.runner)
for(const row of [[60,0,40,80],[60,-1,0,0],[60,100,.1,0],[60,100,0],null])
  assert.throws(()=>experiment(row))
const plan=allocate([{id:'sheet',area:5,levels:[[2,2],[4,4],[6,6]]}],2,50)
assert.equal(plan.triangles,32)
assert.equal(plan.spent,1)
for(const id of HYDRO_SCENARIOS){
  const outdoor=['dam','plant','spillway'].includes(id)
  for(const zoom of [.84,1,1.75]){
    const low=detail(id,false,zoom),high=detail(id,true,zoom)
    assert.ok(low.triangles<high.triangles)
    assert.ok(low.triangles<=(outdoor?12000:2350))
    assert.ok(high.triangles<=(outdoor?53000:14500))
    for(const plan of [low,high]){
      assert.equal(Object.values(plan.dims).reduce((n,[u,v])=>n+2*u*v,0),plan.triangles)
      assert.equal(Object.keys(plan.dims).length,outdoor?9:3)
    }
  }
}
const tmp=mkdtempSync(join(tmpdir(),'hydro-'))
try {
  const page=join(tmp,'lab.html')
  execFileSync(process.execPath,['build.mjs',page],{cwd:new URL('.',import.meta.url)})
  const source=readFileSync(page,'utf8')
  const {imports}=JSON.parse(source.match(/<script type="importmap">(.*?)<\/script>/)[1])
  assert.ok(imports.three&&imports.lab&&imports['water/hydro.js']&&imports['water/hydro-view.js'])
  for(const [id,url] of Object.entries(imports)){
    const js=Buffer.from(url.split(',')[1],'base64').toString()
    assert.ok(!js.includes('node:util'),id)
    execFileSync(process.execPath,['--input-type=module','--check'],{input:js})
  }
} finally {rmSync(tmp,{recursive:true,force:true})}
console.log('Water · '+count+' view checks across 428 trials, 68 shutdowns, budget and offline bundle passed.')
