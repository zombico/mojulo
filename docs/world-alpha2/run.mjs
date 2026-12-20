import {pathToFileURL} from 'node:url'
import {buildSky} from './sky.mjs'
import {observe} from './live.mjs'
import {alternatives} from '../world-alpha1/design.mjs'

// New requests in Study 46. Generate ordered triples without consulting results.
export function requests() {
  const levels=[1.2,1.8,2.4,3,3.6], rows=[]
  for(const a of levels) for(const b of levels) for(const c of levels)
    if(new Set([a,b,c]).size===3) rows.push([a,b,c])
  return rows
}

export function evaluate(policy, goals, epoch) {
  const {footprints,shapes,first}=policy.solve(goals)
  const owner=policy.market(goals,epoch)
  if (!first) return {goals,footprints,shapes,revision:owner.snapshot().revision}
  const {placement,shape,rust,ochre}=alternatives(owner,first)
  const base=[{view:placement},{view:shape}]
  const mixed=owner.compose([...base,{view:rust,pick:[['south','finish']]},
    {view:ochre,pick:[['middle','finish'],['north','finish']]}])
  const rejected=owner.publish(mixed)
  if (rejected.evidence.reason!=='PALETTE'||owner.snapshot().revision!==0) throw Error('Isolation')
  const receipt=owner.publish(owner.compose([...base,{view:ochre}]))
  if (!receipt.ok) throw Error(JSON.stringify({goals,receipt}))
  return {goals,footprints,shapes,revision:owner.snapshot().revision,receipt}
}

export function run(scene) {
  const world=observe(scene)
  const trials=requests().map((goals,i)=>({
    sky:evaluate(world.sky,goals,'sky-'+i), rain:evaluate(world.rain,goals,'rain-'+i)
  }))
  const summary={patches:scene.model.patches.length, traces:scene.traces.length,
    samples:world.samples, exposed:world.exposed, receivers:world.receivers}
  for (const key of ['sky','rain']) {
    const policy=world[key]
    summary[key]={open:policy.marketCells,cap:policy.inputs.cap,
      published:trials.filter(t=>t[key].revision===1).length,
      footprints:trials.reduce((n,t)=>n+t[key].footprints,0),
      shapes:trials.reduce((n,t)=>n+t[key].shapes,0)}
  }
  return {world,trials,summary}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {summary,trials}=run(await buildSky())
  console.log(JSON.stringify(process.argv.includes('--receipts') ? {summary,trials} : summary,null,2))
}
