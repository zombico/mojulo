import {alternatives} from '../world-alpha1/design.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildSky} from './sky.mjs'
import {weather} from './live.mjs'
import {run} from './run.mjs'

const scene=await buildSky()
const {summary,trials,world}=run(scene)
console.log(summary)

// Only the comparison phase has access to the recorded study.
const ref=JSON.parse(readFileSync(new URL('../world-alpha1/market.json',import.meta.url)))
assert.equal(summary.patches,165784)
assert.equal(summary.traces,5826)
assert.deepEqual([summary.samples,summary.exposed,summary.receivers],[1023615,452046,117])
assert.equal(summary.sky.open,76702)
assert.equal(summary.rain.open,76664)
assert.equal(summary.sky.cap,ref.cap)
assert.equal(trials.length,60)
assert.equal(ref.cases.length,trials.length)
for (const policy of [world.sky,world.rain]) {
  for(const [i,bay] of policy.inputs.measurements.entries()) {
    assert.equal(bay.length,162)
    for(const [j,row] of bay.entries()) {
      const expected=ref.measurements[i][j]
      assert(Math.abs(row[0]-expected[0])<1e-10)
      assert(Math.abs(row[1]-expected[1])<1e-10)
      assert.deepEqual(row.slice(2),expected.slice(2))
    }
  }
}

const changed=[]
let transferred=0
for(const [i,{sky,rain}] of trials.entries()) {
  assert.deepEqual([...sky.goals,sky.footprints,sky.shapes],ref.cases[i])
  assert.equal(rain.revision,sky.revision)
  assert.equal(sky.revision,Number(sky.shapes>0))
  assert(rain.shapes<=sky.shapes && rain.footprints<=sky.footprints)
  if(sky.shapes!==rain.shapes || sky.footprints!==rain.footprints) changed.push(i)
  if(!sky.revision) continue
  for (const [policy,result] of [[world.sky,sky],[world.rain,rain]]) {
    const owner=policy.market(result.goals,'replay-'+result.receipt.epoch)
    const replay=owner.publish(owner.fork(structuredClone(result.receipt.changes)))
    assert.deepEqual(replay.evidence,result.receipt.evidence)
    const e=replay.evidence
    assert(Math.abs(e.retained-(world.rain.marketCells-e.sheltered)*.001*161.25/(323*800))<1e-10)
  }
  const strict=world.rain.market(sky.goals,'transfer-'+i)
  const check=strict.publish(strict.fork(sky.receipt.changes))
  if (check.ok) transferred++
  else assert.equal(check.evidence.reason,'ROW')
}
assert.equal(changed.length,28)
assert.equal(summary.rain.published,51)
assert.equal(transferred,51)
console.log({changed,transferred})

// Rerasterize all S19 patches, independent of the incremental access update.
// Compare different geometry and ensure a return to the first design is isolated.
let prior
const indices=process.argv.includes('--full') ?
  trials.flatMap((t,i)=>t.rain.revision?[i]:[]) : [0,23]
const masks=new Map()
for(const index of indices) {
  const goals=trials[index].rain.goals
  const {first}=world.rain.solve(goals)
  const {covers,next,sheltered}=world.project(first)
  const full=weather([...scene.model.patches,...covers])
  const market=full.stores.get(world.marketKey)
  assert.deepEqual(next,market.access)
  const volume=market.store.report().retained[0].volume
  assert.equal(volume,trials[index].rain.receipt.evidence.retained)
  assert.equal(summary.exposed-full.exposed,sheltered)
  if(index===0) prior=next
  if(index===23) assert.notDeepEqual(prior,next)
  masks.set(index,next)
  console.log({goals,sheltered,retainedM3:volume})
}

assert.deepEqual(world.project(world.rain.solve(trials[0].rain.goals).first).next,prior)
console.log('Cell-by-cell scene checks passed:',masks.size)

// A marginal design where the definition of open ground changes the verdict.
// Then replace every property with a smaller design on the same two owners.
const goals=[1.2,1.8,3]
const boundary=[[1.75,2.3],[1.75,2.3],[2.05,2.7]].map(([reach,width])=>
  ({reach,width,slope:.21,trim:.13}))
for(const key of ['sky','rain']) {
  const policy=world[key]
  const owner=policy.market(goals,'boundary-'+key)
  function proposal(row) {
    const {placement,shape,rust}=alternatives(owner,row)
    return owner.compose([{view:placement},{view:shape},{view:rust}])
  }
  const initial=proposal(boundary)
  const receipt=owner.publish(initial)
  if(key==='sky') {
    assert(receipt.ok)
    assert(receipt.evidence.additional>world.rain.inputs.cap)
    assert.throws(()=>owner.publish(initial),/STALE/)
  } else {
    assert.equal(receipt.evidence.reason,'ROW')
    assert.equal(owner.snapshot().revision,0)
  }
  const replacement=owner.publish(proposal(policy.solve(goals).first))
  assert(replacement.ok)
  assert.equal(replacement.evidence.retained,trials[1][key].receipt.evidence.retained)
  assert.equal(owner.snapshot().revision,key==='sky'?2:1)
}
console.log('Boundary decision and replacement passed')
