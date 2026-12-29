import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { investigate, replay } from './investigate.mjs'
import { fromWidget, hydro } from './hydro.mjs'
import { step, street } from './worlds.mjs'
import { traceRay } from '../../../control/lib/graph/science-worlds/relativistic/geodesic.js'
import { samplePulsar } from '../../../control/lib/graph/science-worlds/stellar/pulse-samples.js'
import { period } from '../../../control/lib/graph/science-worlds/classical/measure.js'
import { transport } from '../../../control/lib/graph/views/bio/transport.mjs'

const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const json = value => JSON.parse(JSON.stringify(value))
const close = (a,b,tolerance=1e-5) => assert.ok(Math.abs(a-b)<tolerance, a+' vs '+b)
const pair = fromWidget({version:'hydro-split/1',base:[60,100,40,60],trial:[60,100,20,80]}, 'Power halves')
assert.equal(pair.trial.result.MW,pair.reference.result.MW/2)
assert.throws(()=>{ pair.reference.input.turbine=5 })
assert.deepEqual(replay(hydro,json(pair)),pair)
assert.throws(()=>replay({...hydro,revision:'hydro-split/2'},pair),/Review/)
const altered = json(pair)
altered.trial.result.MW=0
assert.throws(()=>replay(hydro,altered),/evidence/)
assert.throws(()=>investigate(hydro,pair.trial.input,{flow:40}),/intervention/)
const recovered = investigate(hydro,pair.trial.input,{turbine:40})
assert.equal(recovered.trial.result.end_m3,4800)
assert.equal(recovered.trial.result.MW,pair.reference.result.MW)
assert.equal(pair.trial.input.turbine,20)

// Compare the embedded standalone electrical formula with the actual 3.3 solver.
const page=read('hydro.html')
const widget=Function(page.slice(page.indexOf('function hydro(row)'),page.indexOf('const root=document'))+'; return hydro')()
let valid=0, off=0
for(const head of [5,45,60,300]) for(const turbine of [0,1,20,40,300,600])
for(const spill of [0,1,20,60,80,100]) for(const net of [-1,0,10]) {
  const inflow=turbine+spill+net
  if(inflow<0) continue
  const row=[head,inflow,turbine,spill]
  const result=hydro.observe({head,inflow,turbine,spill})
  assert.deepEqual(result,widget(row))
  assert.equal(result.delta_m3,60*net)
  assert.equal(result.residual_m3,0)
  if(turbine===0){assert.equal(result.MW,0);off++}
  valid++
}
assert.equal(valid,428)
assert.equal(off,68)
for(const row of [[4,10,1,1],[301,0,0,0],[60,-1,0,0],[60,0,0,-1],[60,0,-1,0],
 [60,0,.5,0],[60,0,101,0],[60,601,601,0],[60,NaN,0,1],[60,0,Infinity,0],
 [60,0,0,null],['60',1,0,1],[60,0,0],[60,0,0,0,0],null]){
  assert.throws(()=>widget(row))
  assert.throws(()=>fromWidget({version:hydro.revision,base:[60,100,40,60],trial:row}))
}

// The visible event can precede the terminal fate.
function ray(inclination,angle,maxSteps=1200) {
  const i=inclination*Math.PI/180, a=angle*Math.PI/180
  const ro=[30*Math.sin(i),0,30*Math.cos(i)]
  const rd=[-Math.sin(i)*Math.cos(a),Math.sin(a),-Math.cos(i)*Math.cos(a)]
  const {hits,fate,dir}=traceRay(ro,rd,{inner:3,outer:12,maxSteps})
  return hits.length ? {visible:'disk',terminal:fate,...hits[0]} :
    {visible:fate,...(fate==='escaped'?{sky:dir}:{})}
}
assert.equal(ray(80,0).visible,'captured')
assert.equal(ray(80,30,1).visible,'unfinished')
ray(80,30).sky.forEach((v,i)=>close(v,[-.910665,.380664,-.160575][i]))
for(const [inclination,shift] of [[80,.61760],[0,.83998]]){
  const r=ray(inclination,10)
  assert.equal(r.visible,'disk')
  assert.equal(r.terminal,'escaped')
  assert.ok(!('sky' in r))
  close(r.r,4.71775);close(r.g,shift)
}

// Preserve the transport settings. The pressure and rate evolve.
const [base,wide,thick,still]=[{}, {area:2}, {area:2,thickness:2}, {flow:0}].map(settings=>{
  const rows=transport(settings)
  assert.ok(rows.every(row=>Math.abs(row.error)<1e-12))
  return rows
})
assert.deepEqual(base,thick)
close(wide[0].rate,2*base[0].rate)
close(base[40].net,8.006,.001);close(wide[40].net,9.253,.001)
close(wide[40].used,6);close(still[40].delivered,0);close(still[40].unmet,5.4)

// Shader source and arithmetic only. No calibrated current or GPU pixel claim.
const shader=read('../../../control/lib/graph/science-worlds/stellar/sky.js')
for(const term of ['j<7','j*57u+i','round((.08+.1*k)*56.)','if(j>0 && frame.look.w<.5)','pow(.5+.5*cos(time*2.),5.)'])
  assert.ok(shader.includes(term),term)
assert.deepEqual(Array.from({length:6},(_,i)=>Math.round((.08+.1*(i+1))*56)),[10,16,21,27,32,38])
for(const time of [0,1]){
  const phase=time/3.14159+.5
  assert.ok(phase>=.49)
  close((.5+.5*Math.cos(2*time))**5,time ? .00212 : 1)
}

// The independent instrument measures degrees between crossings, not spin time.
for(const [inclination,expected] of [[0,null],[35,360],[74,360],[88,180.984]]){
  const turn=samplePulsar({scenario:'oblique',inclination}).series[0].samples.slice(0,360).map(s=>s.alignment)
  const values=Array(4).fill(turn).flat()
  const spacing=period(values,values.map((_,i)=>i))
  if(expected===null)assert.equal(spacing,null)
  else close(spacing,expected,.001)
  if(inclination===88){
    close(turn[90],.59310);close(turn[270],.53549)
    assert.ok(Math.abs(turn[90]-turn[270])>.05)
  }
}

const light=investigate(street,{lamps:false,protectPost:false},{lamps:true})
assert.deepEqual(replay(street,json(light)),light)
assert.equal(light.reference.result.order,'11111')
assert.equal(light.trial.result.order,'21001')
const protectedPost=investigate(street,light.trial.input,{protectPost:true})
assert.equal(protectedPost.trial.result.order,'21100')
for(const actor of ['Ren','Erik','Anika']){
  const walk=investigate(step,{actor,time:1.86,transfer:false},{transfer:true})
  assert.deepEqual(replay(step,json(walk)),walk)
  assert.deepEqual(walk.reference.result.feet,walk.trial.result.feet)
  assert.notEqual(walk.reference.result.pelvis[0],walk.trial.result.pelvis[0])
}
console.log('Science Studio: 428 hydro cases, 15 rejections, four further investigations, street and three performers passed.')
