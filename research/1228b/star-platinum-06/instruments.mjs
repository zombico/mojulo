import {streetTrial,candidates} from '../../1228a/gauntlet/study.mjs'
import {route,lane} from '../../1228a/gauntlet/crossing.mjs'
import {lift,liftRun,liftSeed} from '../../1228a/gauntlet/tandem.mjs'
import {compose} from '../../1228a/gauntlet/resonance.mjs'

export const requests={
  crossing:[['exposed','safe'],['safe','safe'],['exposed','exposed'],['safe','exposed']],
  lift:[['unfinished','joint'],['solo','solo'],['unfinished','unfinished'],['joint','unfinished']]
}
const shuffle=xs=>[4,0,7,2,5,8,1,6,3].map(i=>xs[i])

// Input fields describe the proposed seed. No measured result is consulted.
function keeper(village,inspection){
  const trial=streetTrial(village)
  const seeds=shuffle(candidates(inspection).flatMap(s=>[.75,1.65,3].map(length=>
    ({...s,lane:{...lane,to:length===3?lane.to:lane.from-length}}))))
  const fields=seeds.map(s=>({ticks:route(s).ticks,inspection:s.inspection}))
  function read(i,side){
    const s=seeds[i],{ignition,cue}=trial.watch(s)
    const clear=trial.fixture.street.walk({x:s.lane.from,z:s.lane.z},{x:s.lane.to,z:s.lane.z})
    const run=trial.run(s,(side?cue:ignition)+18)
    return {invariant:clear,run}
  }
  return {name:village+'-'+inspection,kind:'crossing',seeds,fields,read,pair:trial.measure}
}
function tandem(watch){
  const seeds=shuffle([30,42,50,51,60,80,100,101,115].map(kg=>({template:'tandem',kg,gas:7})))
  const fields=seeds.map(s=>{
    const d=liftSeed(s,0,{watch}),{bodies,initial}=d.embodiment
    const cap=who=>{
      const b=bodies[initial[who]]
      return Math.round(25*b.hands*b.scale**2)
    }
    return {kg:s.kg,solo:cap('Iva'),team:cap('Iva')+cap('Ren'),watch}
  })
  return {name:watch?'Watch':'Off',kind:'lift',seeds,fields,
    read:(i,side)=>liftRun(seeds[i],side-1,{watch}),pair:s=>lift(s,{watch})}
}
export function* instruments(){
  for(const village of ['Slate','Cedar'])for(const delay of [.6,1.2])yield keeper(village,delay)
  for(const duty of [false,true])yield tandem(duty)
}

// Evaluator only. A live session calls read on demand and never opens this table.
export function record(d){
  const pairs=d.seeds.map(s=>d.pair(s))
  const evidence=pairs.map(({runs,invariant,available=true})=>{
    if(!invariant||!available||runs.some(r=>r.outcome==='blocked'))throw Error('Check fixture '+d.name)
    return runs.map(r=>r.outcome)
  })
  const matches=[]
  for(const [j,want] of requests[d.kind].entries()){
    let i=0
    const result=compose({want},d.seeds,()=>pairs[i++])
    matches[j]=result.decisions.flatMap((a,k)=>a.viable?[k]:[])
  }
  return {name:d.name,kind:d.kind,seeds:d.seeds,fields:d.fields,evidence,matches}
}
