import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe,weather} from '../world-alpha2/live.mjs'
import {bays} from '../world-alpha1/design.mjs'
import {createWorld} from '../../control/lib/world/contracts.js'
import {investigate} from '../../control/lib/world/concurrent.js'
import {prepare} from './provider.mjs'

const provider = new URL('./provider.mjs',import.meta.url)
const decisions = JSON.parse(readFileSync(new URL('../world-alpha3e2/decisions.json',import.meta.url)))
const plans = Object.fromEntries(Object.entries(decisions).map(([id,d])=>[id,d.final]))
const sky = await buildSky()
const live = observe(sky)
const scene = {rain:live.rain.inputs,sky:live.sky.inputs,physicalRevision:sky.model.physicalRevision}
const owner = createWorld({world:'bellwater',epoch:'alpha3f',resources:{plans,scene},validate:()=>({ok:false})})
const {world,epoch,revision} = owner.snapshot()
const base = {world,epoch,revision}
const levels = [1.2,1.8,2.4,3,3.6]
const jobs = []
for(const a of levels) for(const b of levels) for(const c of levels)
  if(new Set([a,b,c]).size===3) jobs.push({id:'rain-'+jobs.length,policy:'rain',goals:[a,b,c]})
const request = {base,jobs,budget:jobs.length}
const reference = jobs.map(({goals})=>live.rain.solve(goals).shapes)
const serial = () => {
  const inspect = prepare(owner.snapshot())
  return jobs.map(j=>({id:j.id,...inspect(j)}))
}
const expected = serial()
assert.deepEqual(expected.map(r=>r.evidence.eligible),reference)
assert.equal(expected[0].evidence.winner,4200)
console.log({requests:jobs.length,lanes:expected.reduce((n,r)=>n+r.evidence.evaluated,0),
  feasible:reference.filter(Boolean).length})
const timings = {}
const modes = [0,1,2,4]
const rounds = process.argv.includes('--time')?3:1
for(let r=0;r<rounds;r++) for(let i=0;i<modes.length;i++) {
  const workers=modes[(i+r)%modes.length]
  const start=performance.now()
  const result=workers?await investigate(owner,request,provider,{workers}):{checked:serial(),complete:true}
  const elapsed=Math.round(performance.now()-start)
  ;(timings[workers]??=[]).push(elapsed)
  assert(result.complete)
  assert.deepEqual(result.checked,expected)
  console.log({workers,elapsed})
}
console.log(timings)

// Five expressions share one physical brief. A live rain review remains a
// separate question after a walking-ceiling lead. Hints never spend extra checks.
const goals=jobs[0].goals
const options=Object.keys(plans).map(treatment=>({id:treatment,policy:'sky',goals,treatment,links:['rain']}))
const batch={base,jobs:[...options,{id:'rain',policy:'rain',goals}],priority:['h'],budget:5}
const partial=await investigate(owner,batch,provider,{workers:2})
assert.equal(partial.complete,false)
assert.deepEqual(partial.pending,['rain'])
assert.deepEqual(partial.open,options.map(({id})=>({from:id,target:'rain'})))
assert.deepEqual(partial.checked.map(r=>r.id),Object.keys(plans))
const full=await investigate(owner,{...batch,budget:6,priority:['rain']},provider,{workers:4})
assert.deepEqual(full.checked.slice(0,5),partial.checked)
assert(full.complete && !full.open.length)
for(const {id,evidence} of partial.checked) {
  assert.deepEqual(evidence.expression,plans[id])
  assert.deepEqual(evidence.proposal,full.checked.at(-1).evidence.proposal)
}
assert.equal(new Set(partial.checked.map(x=>JSON.stringify(x.evidence.expression))).size,5)
const chosen=full.checked.at(-1).evidence.proposal
const row=bays.map(id=>({...chosen[id].placement,...chosen[id].shape}))
const {covers,next,sheltered}=live.project(row)
const raster=weather([...sky.model.patches,...covers])
const market=raster.stores.get(live.marketKey)
assert.deepEqual(next,market.access)
assert.equal(live.exposed-raster.exposed,sheltered)
const physical=live.rain.market(goals,'physical-check')
const edits=bays.flatMap(resource=>Object.entries(chosen[resource]).map(([field,value])=>({resource,field,value})))
const publication=physical.publish(physical.fork(edits))
assert(publication.ok)
assert.equal(publication.evidence.retained,market.store.report().retained[0].volume)
assert.equal(owner.snapshot().revision,0)
console.log({alternatives:partial.checked.length,open:partial.open.length,
  remaining:full.open.length,sheltered,retained:publication.evidence.retained})

// The Alpha 2 boundary layout passes the walking-ceiling allowance but
// breaches direct rain. Finishing all checks cannot certify this proposal.
const boundary=[[1.75,2.3],[1.75,2.3],[2.05,2.7]]
const test={base,budget:1,jobs:['sky','rain'].map(policy=>({
  id:policy,policy,goals:[1.2,1.8,3],boundary,links:policy==='sky'?['rain']:[]
}))}
const lead=await investigate(owner,test,provider)
assert(lead.checked[0].evidence.fits)
assert.deepEqual(lead.open,[{from:'sky',target:'rain'}])
const review=await investigate(owner,{...test,budget:2},provider)
assert(review.complete && review.open.length===0)
assert.deepEqual(review.checked.map(r=>r.evidence.fits),[true,false])
console.log({complete:review.complete,passes:review.checked.map(r=>r.evidence.fits)})
