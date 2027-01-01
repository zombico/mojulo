// Run without a display, child process, network or model. Resident code also
// contains graphics modules, so guard the actual rendering entry point.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,livingWorld} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {travelBlock} from '../../../world/constitution.mjs'
import {importWorld} from '../../../world/restore.mjs'
import {simulateConcept,inheritConcept,resumeConcept} from '../../../control/lib/world/concept.js'
import brief from './watch.json' with {type:'json'}

const root=mkdtempSync(join(tmpdir(),'watch-'))
const wire=data=>JSON.parse(JSON.stringify(data))
const modelAt=span=>({...brief.model,initial:{...brief.model.initial,span}})
const guard=w=>{
  w.render=()=>assert.fail('Unexpected render')
  return w
}
const watch=w=>w.current.context.time.duties.Watch
const names=rows=>rows.map(row=>row.state.ren?'Ren':'Bea')
const wait=w=>w.act({op:'wait'})
const collect=(w,through)=>{
  const duty=[watch(w)]
  while(w.current.tick<through) {
    const before=w.current
    const next=wait(w)
    assert.equal(next.tick,before.tick+1)
    assert.equal(next.gas,before.gas-1)
    duty.push(watch(w))
  }
  return duty
}

function settlement(span){
  const d=livingWorld()
  // Exclude the unrelated regional service. Keep both nested clocks and
  // the unmodified wake, duty and Market access laws of the living settlement.
  delete d.regions.Desk
  d.links=d.links.filter(pair=>!pair.includes('Desk'))
  d.laws=d.laws.filter(law=>law.at!=='Desk')
  d.time.sun.every=span
  return d
}

function measure(span){
  const dir=join(root,'source'+span)
  const w=guard(createWorld(dir,settlement(span)))
  const model=modelAt(span)
  const run=simulateConcept(model)
  const observed=names(run.trace)
  const states=[]
  for(const row of run.trace){
    if(row.step) wait(w)
    assert.equal(w.current.tick,row.step)
    assert.equal(w.current.gas,row.state.gas)
    assert.equal(watch(w),observed[row.step])
    assert.equal(travelBlock(w.current,'Market')===null,row.state.ren)
    states.push(wire(checkpoint(dir)))
  }
  const snap=states[brief.at]
  const dest=join(root,'copy'+span)
  const child=guard(importWorld(dest,snap))
  assert.deepEqual(checkpoint(dest),snap)
  assert.deepEqual(collect(child,model.steps),observed.slice(brief.at))
  assert.deepEqual(guard(openWorld(dest)).current,w.current)
  // Re-run every cut, including the final moment, and compare every row.
  for(let at=0;at<=model.steps;at++){
    const {resume}=wire(inheritConcept({...brief,model,at}))
    assert.deepEqual(names(resumeConcept(resume).trace),observed.slice(at))
  }
  const handoff=wire(inheritConcept({...brief,model}))
  const {resume}=handoff
  assert.deepEqual(handoff.omitted,['gas','kilnStarted','kilnPulses'])
  assert.deepEqual(Object.keys(resume.model.initial),['ren','age','span'])
  const expected=observed.slice(brief.at)
  const failures={}
  // This diagnostic needs the original input. Only the resumed prediction
  // is run without it. Vary one field at a time. This is no proof
  // that there is no smaller equivalent formulation of the rule.
  for(const key of Object.keys(resume.model.initial)){
    const value=resume.model.initial[key]
    const probes=typeof value==='boolean' ? [!value] : [value-1,value+1]
    failures[key]=probes.map(replacement=>{
      const trial=wire(resume)
      trial.model.initial[key]=replacement
      const actual=names(resumeConcept(trial).trace)
      const first=actual.findIndex((name,i)=>name!==expected[i])
      return {replacement,first:first===-1?null:brief.at+first}
    })
    assert(failures[key].some(p=>p.first!==null))
  }
  const alternate=wire(model)
  Object.assign(alternate.initial,{gas:20,kilnStarted:true,kilnPulses:10})
  assert.deepEqual(names(simulateConcept(alternate).trace),observed)
  assert.deepEqual(inheritConcept({...brief,model:alternate}).resume,resume)
  // A separate control asks for resources too. The same machine now keeps gas.
  const expanded=inheritConcept({...brief,model,observe:['ren','gas']})
  assert.deepEqual(expanded.omitted,['kilnStarted','kilnPulses'])
  return {states,report:{span,duty:observed,firstChange:observed.indexOf('Bea'),
    handoffAt:snap.tick,gas:[24,24-snap.tick,child.current.gas],firstDisagreement:failures,
    keptForWatchAndGas:Object.keys(expanded.reads),handoff}}
}

try {
  const baseline=measure(2), longer=measure(3)
  assert.deepEqual([baseline.report.firstChange,longer.report.firstChange],[4,6])
  // A second ambiguity: a changed law may be prospective or re-evaluate
  // the absolute clock. A local phase age alone cannot decide which.
  // Scan every possible cut. Two plausible interpretations can agree at
  // the cut itself and disagree on a future step, so compare the full suffix.
  const changes=baseline.states.map(({tick:at})=>{
    const fork=wire(inheritConcept({...brief,at}).resume)
    fork.model.initial.span=3
    const prospective=names(resumeConcept(fork).trace)
    const absolute=longer.report.duty.slice(at)
    const first=absolute.findIndex((who,i)=>who!==prospective[i])
    return {at,firstDisagreement:first<0?null:at+first}
  })
  const divergent=changes.filter(row=>row.firstDisagreement!==null)
  // Select an immediate mismatch and a delayed mismatch without prescribing a tick.
  const examples=[divergent.find(row=>row.firstDisagreement===row.at),
    divergent.find(row=>row.firstDisagreement>row.at)]
  const edits=examples.map(({at,firstDisagreement})=>{
    const revised=guard(importWorld(join(root,'revised'+at),baseline.states[at]))
    const definition=revised.constitution
    definition.time.sun.every=3
    revised.edit(definition)
    assert.equal(revised.current.tick,at)
    assert.equal(revised.revision,1)
    const after=collect(revised,brief.model.steps)
    const fork=wire(inheritConcept({...brief,at}).resume)
    fork.model.initial.span=3
    const forward=names(resumeConcept(fork).trace)
    assert.notDeepEqual(forward,after)
    assert.equal(at+after.findIndex((who,i)=>who!==forward[i]),firstDisagreement)
    const rebased=inheritConcept({...brief,model:modelAt(3),at})
    assert.deepEqual(names(resumeConcept(wire(rebased.resume)).trace),after)
    return {at,firstDisagreement,prospective:forward,absolute:after,rebasedMatches:true}
  })
  assert.deepEqual(edits.map(e=>[e.at,e.firstDisagreement]),[[4,4],[6,10]])
  const sparse=simulateConcept({...brief.model,steps:8,every:8})
  assert.deepEqual(names(sparse.trace),['Ren','Ren'])
  assert.equal(baseline.report.duty[4],'Bea')
  console.log(JSON.stringify({baseline:baseline.report,longer:longer.report,
    cutsChecked:26,changes,edits,
    sparse:{observedSteps:[0,8],observed:names(sparse.trace),missedAtFour:baseline.report.duty[4]}},null,2))
} finally {
  rmSync(root,{recursive:true,force:true})
}
