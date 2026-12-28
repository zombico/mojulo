import assert from 'node:assert/strict'
import {readFileSync, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {full, diagnose} from '../../../docs/pcb-04/engine.mjs'
import {garden, pondRules, pondFacts} from './pond.mjs'
import {discharge, resume, hydra, hydraFacts, hydraRules} from './hydra.mjs'
import {options} from '../moonseed/garden.mjs'
import {layouts,reference} from '../moonseed/eval/oracle.mjs'
import {createWorld, openWorld, schoolWorld} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'

const json = name => JSON.parse(readFileSync(new URL(name,import.meta.url)))
const roundtrip = x => JSON.parse(JSON.stringify(x))
const ran = x => x.trace.filter(row => row.ran).map(row => row.key)
const same = (a,b) => a === b || Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b)<1e-8

// Score independently of both the PCB and the author implementation.
let snapshots=0
const fields = [...layouts(), ...[4,2.5,2].map(deadline=>({...options,deadline}))]
for (const field of fields) for (const sites of [field.sites,[]]) {
  const o={...field,sites}, visit=garden(sites.length)
  const initial=visit(o)
  for (const t of [0,1.045,3.58,o.deadline,9.85,.225,2,5]) {
    const current=visit(o)
    assert.deepEqual(ran(current),[])
    const a=current.expose(t), b=reference({...o,t})
    assert.deepEqual(current.ranking.slice(1).map(x=>x.count),b.counts)
    assert.equal(a.which,b.choice)
    assert.equal(a.lit.length,b.lit.length)
    assert(a.lit.every((v,i)=>same(v,b.lit[i])))
    const rings=[...b.rings]
    for (const ring of a.rings) {
      const i=rings.findIndex(r=>['at','x','y','r'].every(k=>same(ring[k],r[k])))
      assert(i>=0)
      rings.splice(i,1)
    }
    assert.equal(rings.length,0)
    for (const {x,y} of [...o.pads,...sites,...o.stones,...b.rings.map(r=>({x:r.x+r.r*.4,y:r.y}))])
      assert(same(a.rise(x,y),b.rise(x,y)))
    snapshots++
  }
  assert.deepEqual(garden(sites.length)(roundtrip(o)).ranking,initial.ranking)
}
assert.equal(snapshots,2224)
console.log('PASS pond, 2,224 snapshots and 278 cold returns against the graph oracle')

// Price the same itinerary, including opening the garden, in relay propagations.
const visit=garden(3), program=pondRules(3)
const moved=structuredClone(options)
moved.sites[2]={x:0,y:0}
const script=[options,options,{...options,deadline:2.5},{...options,deadline:2},
  {...options,deadline:4},moved,{...moved,reach:3.25}]
const calls=[]
// Simpler competing policy. Keep the set of forecasts as one unit and
// refresh all four on a physical edit. Charge the first fill to both paths.
let previous,arrivals,wholeCalls=0,fullCalls=0
for(const world of script) {
  const step=visit(world)
  const {deadline,...physics}=pondFacts(world)
  const key=JSON.stringify(physics)
  const paths=Object.keys(program).filter(k=>k.startsWith('arrival:'))
  fullCalls+=paths.length
  if (key!==previous) {
    arrivals=paths.map(k=>JSON.parse(program[k](id=>physics[id])))
    wholeCalls+=arrivals.length
    previous=key
  }
  const counts=arrivals.map(times=>times.slice(0,world.pads.length).filter(v=>v!==null&&v<=deadline).length)
  assert.deepEqual(counts,step.ranking.slice(1).map(s=>s.count))
  assert.deepEqual(Object.fromEntries(step.trace.map(r=>[r.key,r.value])),full(program,pondFacts(world)))
  assert.equal(step.ranking[0].site,reference({...world,t:world.deadline}).choice)
  calls.push(ran(step).filter(key=>key.startsWith('arrival:')).length)
}
assert.deepEqual(calls,[4,0,0,0,0,1,4])
const before=pondFacts(options), after=pondFacts({...options,deadline:2.5})
assert.deepEqual(diagnose(before,after,facts=>full(program,facts).choice),['deadline'])
assert.notEqual(full(program,before).choice,full(program,after).choice)
assert.equal(visit({...options,deadline:2}).ranking[0].site,-1)
assert.equal(visit(options,0).expose(4).which,0)
assert.throws(()=>visit({...options,sites:[]}))
const incremental=calls.reduce((s,n)=>s+n,0)
assert.deepEqual([incremental,wholeCalls,fullCalls],[9,12,28])
console.log('PASS relay computations including initial fill',{incremental,wholeCalls,fullCalls})

// The mission owns the pulse and gauges. The observer owns a different clock.
const released=discharge(), dry=discharge(false), original=JSON.stringify(released)
assert.equal(createHash('sha256').update(JSON.stringify(released.visit)).digest('hex'),json('../gem/evidence/D0.json').after)
assert.equal(dry.pulse,false)
const inspect=hydra()
function check(state,wish={}) {
  const a=inspect(state,wish)
  const b=full(hydraRules,hydraFacts(state,wish))
  assert.deepEqual(Object.fromEntries(a.trace.map(r=>[r.key,r.value])),b)
  return a
}
const cool=check(released)
assert.deepEqual(cool.path,['freewheel','draft'])
const rotated=check(released,{frame:8})
assert.deepEqual(ran(rotated),['lens'])
assert.notDeepEqual(rotated.view,cool.view)
assert.deepEqual(rotated.state,cool.state)
const charged=check(released,{frame:8,refill:true})
assert.deepEqual(ran(charged),['route'])
assert.deepEqual(charged.path,json('../gem/desk/pilot1.json'))
assert.equal(charged.state.visit.state.run.boost,1)
assert.equal(charged.state.visit.state.run.heat,0)
assert.deepEqual(charged.state.visit.state.run.v,released.visit.state.run.v)
assert.equal(charged.state.pulse,false)
assert.equal(JSON.stringify(released),original)
assert.equal(check(dry,{refill:true}).path,null)
const satisfied=check(charged.state,{refill:true})
assert.deepEqual(satisfied.path,[])
assert.equal(satisfied.state,charged.state)
const spent=check(cool.state,{refill:true})
assert.equal(spent.path,null)
assert.equal(spent.state,cool.state)
const altered=structuredClone(released)
altered.commands.find(r=>r[0]==='act'&&r[3]==='dynamo_live')[4]='brake'
assert.equal(check(altered,{refill:true}).path,null)
assert.throws(()=>check({...released,commands:[['invalid']]}),/Rejected/)
assert.deepEqual(check(released,{refill:true}).path,charged.path)
const cold=hydra()(roundtrip(released),{refill:true})
assert.deepEqual(cold.state,charged.state)
function follow(visit) {
  const m=resume(visit)
  let hits=0,hot=0
  const frames=[]
  for (let i=1;i<=120;i++){
    const ap=m.run.ap
    m.update(1/60,{x:.65,z:0,boost:true,fire:true})
    const s=m.run
    if (ap>s.ap) hits++
    if (s.over>0 && !hot) hot=i
    frames.push([s.hp,s.ap,s.heat,s.boost,s.p.x,s.p.y,s.p.z,s.shells.length])
  }
  return {frames,hits,hot}
}
const baseline=follow(released.visit), improved=follow(charged.state.visit)
assert.deepEqual([baseline.hits,baseline.hot,improved.hits,improved.hot],[13,97,15,0])
assert.deepEqual(follow(roundtrip(charged.state).visit),improved)
console.log('PASS Hydra camera, changed wish, lost route, missing and spent event, 120 mission ticks')

// The existing runtime already implements observation and delivery. No parallel
// PCB fact store should get to grant passage by guessing another person's belief.
const root=mkdtempSync(join(tmpdir(),'gem-school-'))
try {
  const w=createWorld(join(root,'river'),schoolWorld())
  const observe=who=>({op:'observe',who,question:'Flow'})
  const teach=(from,to)=>({op:'teach',from,to,question:'Flow'})
  w.act(observe('Ren'))
  w.act(teach('Ren','Iva'))
  w.act(teach('Iva','Bea'))
  w.act({op:'river',cmd:{op:'turn',to:'W',rev:0}})
  const successor=openWorld(join(root,'river'))
  const before=checkpoint(join(root,'river'))
  assert.equal(before.desk.water,'W')
  assert.equal(successor.current.context.knowledge.beliefs.find(b=>b.who==='Bea').value,'E')
  assert.throws(()=>successor.act({op:'walk',to:'West'}),/Requires/)
  assert.deepEqual(checkpoint(join(root,'river')),before)
  successor.look()
  successor.act(observe('Iva'))
  assert.deepEqual(successor.propagation.changed,[])
  successor.act(teach('Iva','Bea'))
  assert.deepEqual(successor.propagation.changed,['West:enter'])
  assert.equal(successor.act({op:'walk',to:'West'}).at,'West')
  console.log('PASS SATI and Bifrost, the river turned before the witness learned of it')
} finally { rmSync(root,{recursive:true,force:true}) }
