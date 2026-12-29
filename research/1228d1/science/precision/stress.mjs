import {catalog} from '../rulers/studies.mjs'
import {plan} from './protocol.mjs'
import {collect,observe,grade,invoice,results} from './experiment.mjs'
const studies=catalog(),data=collect(studies)
// A different lattice checks sensitivity to which offsets were tested.
const phases=Array.from({length:257},(_,i)=>(i+.5)/257-.5)
const stress=studies.map(study=>observe(study,plan.trial,phases))
for(const factor of plan.multipliers){
  const bill=invoice(data.pilot,8,factor,32)
  const r=results(data,8,factor)
  const scores={}
  for(const k of ['uniform','appearance','transfer','local'])scores[k]=grade(stress,r[k].modes,factor).hits
  if(bill.total!==null)scores.minimum=grade(stress,bill.modes,factor).hits
  console.log({factor,targets:phases.length*studies.length,scores,bill})
}
