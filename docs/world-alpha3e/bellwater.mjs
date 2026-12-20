import assert from 'node:assert/strict'
import {dispatch} from '../../control/lib/world/workgroups.js'
import {bays} from '../world-alpha1/design.mjs'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe, weather} from '../world-alpha2/live.mjs'
import {study} from './detail.mjs'

const scene = await buildSky()
const live = observe(scene)
const goals = [1.2,1.8,2.4]
const owner = live.rain.market(goals,'alpha3e')
const {world,epoch,revision} = owner.snapshot()
const binding = {revision:scene.model.physicalRevision, units:'m2', surface:live.marketKey}
const {pools,joint} = live.rain.space(goals)
const [south,middle,north] = pools
const count = south.length * middle.length * north.length
const command = {
  version:1, op:'bellwater/rain-fit/v1', reduce:'min', base:{world,epoch,revision},
  binding, params:{goals,finish:'ochre'},
  writes:bays.flatMap(id => ['placement','shape','finish'].map(field => [id,field]))
}

// Alpha 3D reference. Compare the score or rejection of every lane, including ties.
const reference = []
for (const a of south) for (const b of middle) for (const c of north) {
  const row = [a,b,c]
  reference.push(joint(row) ? row.reduce((n,x,i) => n+(x.area-goals[i])**2,0) : null)
}
assert.equal(reference.length,8085)

const stages = [
  {name:'shape', fields:['bay','reach','width','slope','trim'],
    compute:({bay,reach,width,slope,trim}) => pools[bay].find(x =>
      x.reach === reach && x.width === width && x.slope === slope && x.trim === trim)},
  {name:'area',fields:bays,compute:({south,middle,north}) =>
    south+middle+north <= live.rain.inputs.cap},
  {name:'hem',fields:['low','high'],compute:({low,high}) => high-low <= .55},
  {name:'sight',fields:['mask'],compute:({mask}) => {
    let rays = 0
    for (; mask; mask &= mask-1) rays++
    return rays <= 2
  }},
  {name:'error',fields:['area','goal'],compute:({area,goal}) => (area-goal)**2}
]

const kernel = {
  op:command.op, binding, stages,
  prepare(params, resources, read) {
    assert.deepEqual(params.goals,goals)
    function expand(lane) {
      const q = Math.floor(lane/north.length)
      const row = [south[Math.floor(q/middle.length)],middle[q%middle.length],north[lane%north.length]]
      return row.flatMap(({reach,width,slope,trim},i) => [
        {resource:bays[i],field:'placement',value:{reach,width}},
        {resource:bays[i],field:'shape',value:{slope,trim}},
        {resource:bays[i],field:'finish',value:params.finish}
      ])
    }
    function evaluate(next,lane) {
      const row = bays.map((id,bay) => read('shape',{bay,...next[id].placement,...next[id].shape}))
      const [a,b,c] = row
      const hems = row.map(x => x.hem)
      const ok = read('area',{south:a.area,middle:b.area,north:c.area}) &&
        read('hem',{low:Math.min(...hems),high:Math.max(...hems)}) &&
        bays.every((_,i) => read('sight',{mask:a.masks[i]|b.masks[i]|c.masks[i]}))
      const score = ok ? row.reduce((n,x,i) => n+read('error',{area:x.area,goal:params.goals[i]}),0) : null
      if (compare) assert.equal(score,reference[lane])
      return score
    }
    function verify(next) {
      const row = bays.map(id => ({...next[id].placement,...next[id].shape}))
      const {covers,sheltered,next:mask} = live.project(row)
      const full = weather([...scene.model.patches,...covers])
      const market = full.stores.get(live.marketKey)
      assert.deepEqual(market.access,mask)
      assert.equal(live.exposed-full.exposed,sheltered)
      evidence = {sheltered,retained:market.store.report().retained[0].volume}
      return true
    }
    return {count,expand,evaluate,verify}
  }
}

let evidence, baseline, selected, compare = true
for (const [width,entriesPerStage] of [[64,0],[64,1024],[127,1024]]) {
  const budget = {lanes:10000,width,finalists:3,entriesPerStage}
  const {view,receipt} = dispatch(owner,{...command,budget},kernel)
  assert.equal(receipt.evaluated,8085)
  assert.equal(receipt.eligible,6651)
  assert.equal(receipt.winner,4200)
  const result = {preview:owner.preview(view),attempts:receipt.attempts,evidence}
  baseline ??= result
  assert.deepEqual(result,baseline)
  if (entriesPerStage) assert.equal(receipt.stages.shape.computed,75)
  selected = view
  console.log(JSON.stringify({width,entriesPerStage,stages:receipt.stages}))
}
// Optional serial timing isolates dispatch. No full weather pass or publication
// is included in this section. The numerical comparison above remains mandatory.
if (process.argv.includes('--time')) {
  compare = false
  const times = {direct:[],uncached:[],shared:[]}
  const direct = next => {
    const row = bays.map((id,i) => {
      const {placement,shape} = next[id]
      return pools[i].find(x => x.reach === placement.reach && x.width === placement.width &&
        x.slope === shape.slope && x.trim === shape.trim)
    })
    return joint(row) ? row.reduce((n,x,i) => n+(x.area-goals[i])**2,0) : null
  }
  for (let round=0;round<7;round++) for (let i=0;i<3;i++) {
    const mode = Object.keys(times)[(round+i)%3]
    const budget = {lanes:10000,width:64,finalists:3,entriesPerStage:mode==='shared'?1024:0}
    const timed = {...kernel,stages:mode==='direct'?undefined:stages,
      prepare(...args) {
        const task = kernel.prepare(...args)
        return {...task,evaluate:mode==='direct'?direct:task.evaluate,verify:()=>true}
      }}
    const start = performance.now()
    const {receipt} = dispatch(owner,{...command,budget},timed)
    if (round) times[mode].push(performance.now()-start)
    assert.equal(receipt.winner,4200)
  }
  console.log({milliseconds:times})
}
const publication = owner.publish(selected)
assert(publication.ok)
assert.equal(publication.evidence.retained,evidence.retained)
assert.equal(publication.evidence.sheltered,evidence.sheltered)
console.log(evidence)
console.log(JSON.stringify(study(owner.snapshot())))
