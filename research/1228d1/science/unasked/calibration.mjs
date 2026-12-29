// Post-trial readout. No changes to the original inputs, instruments or score.
import {readFileSync} from 'node:fs'
import {cases,pose} from './world.mjs'
const {entries}=JSON.parse(readFileSync(new URL('record.json',import.meta.url)))
const same=cases.flatMap((_,i)=>new Set(entries.map(e=>e.results[i].ticks.join(','))).size===1?[i+1]:[])
console.log('Same query sequence on '+same.length+' watches:',same.join(', '))
console.table(entries.map(({name,results})=>{
  let samples=0,outside=0,worstDeg=0,meanLimitDeg=0,volumeMisses=0
  for(const [i,r] of results.entries()){
    const ev=r.result.evidence
    const limit=ev.endpointErrorL??ev.errorLitres??ev.estimatedErrorL
    if(r.error!==null&&!(r.error<=limit))volumeMisses++
    for(const [k,phase,tol] of ev.k_phase_error??ev.phaseAndErrorTurns??ev.relativeTurns){
      const {ceramic,fleck}=pose(cases[i],k)
      if(ceramic===null||fleck===null||!r.ticks.includes(k))throw Error('Unobserved phase')
      const d=phase-fleck+ceramic
      const err=Math.abs(d-Math.round(d))
      samples++
      if(err>tol)outside++
      worstDeg=Math.max(worstDeg,360*err)
      meanLimitDeg+=360*tol
    }
  }
  return {name,samples,outside,worstDeg,meanLimitDeg:meanLimitDeg/samples,volumeMisses}
}))
