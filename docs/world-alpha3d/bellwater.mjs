import assert from 'node:assert/strict'
import {dispatch} from '../../control/lib/world/workgroups.js'
import {bays} from '../world-alpha1/design.mjs'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe, weather} from '../world-alpha2/live.mjs'

const scene = await buildSky()
const live = observe(scene)
const goals = [1.2, 1.8, 2.4]
const owner = live.rain.market(goals, 'alpha3d')
const {world, epoch, revision} = owner.snapshot()
const command = {
  version:1, op:'bellwater/rain-fit/v1', reduce:'min', base:{world,epoch,revision},
  binding:{revision:scene.model.physicalRevision, units:'m2', surface:live.marketKey},
  params:{goals, finish:'ochre'},
  writes:bays.flatMap(id => ['placement','shape','finish'].map(field => [id,field])),
  budget:{lanes:10000, width:64, finalists:3}
}

const kernel = {
  op:'bellwater/rain-fit/v1',
  binding:{revision:scene.model.physicalRevision, units:'m2', surface:live.marketKey},
  prepare(params) {
    assert.deepEqual(params.goals, goals)
    assert.equal(params.finish, 'ochre')
    const {pools,joint} = live.rain.space(params.goals)
    const [south,middle,north] = pools
    const count = south.length * middle.length * north.length
    function expand(lane) {
      const q = Math.floor(lane/north.length)
      const row = [south[Math.floor(q/middle.length)],middle[q%middle.length],north[lane%north.length]]
      return row.flatMap(({reach,width,slope,trim},i) => [
        {resource:bays[i],field:'placement',value:{reach,width}},
        {resource:bays[i],field:'shape',value:{slope,trim}},
        {resource:bays[i],field:'finish',value:params.finish}
      ])
    }
    function evaluate(next) {
      const row = bays.map((id,i) => {
        const {placement,shape} = next[id]
        return pools[i].find(x => x.reach === placement.reach && x.width === placement.width &&
          x.slope === shape.slope && x.trim === shape.trim)
      })
      if (!joint(row)) return null
      return row.reduce((sum,x,i) => sum + (x.area-params.goals[i])**2, 0)
    }
    function verify(next) {
      const row = bays.map(id => ({...next[id].placement,...next[id].shape}))
      const {covers,sheltered,next:mask} = live.project(row)
      const full = weather([...scene.model.patches,...covers])
      const market = full.stores.get(live.marketKey)
      assert.deepEqual(market.access, mask)
      assert.equal(live.exposed-full.exposed, sheltered)
      evidence = {sheltered,retained:market.store.report().retained[0].volume}
      return true
    }
    return {count,expand,evaluate,verify}
  }
}

let evidence, selected
const expected = live.rain.solve(goals)
// Independent traversal and full sort check indexing and bounded reduction.
// The feasibility predicates are deliberately shared with Alpha 1.
const {pools,joint} = live.rain.space(goals)
const ranked = []
let index = 0
for (const a of pools[0]) for (const b of pools[1]) for (const c of pools[2]) {
  const lane = index++
  if (joint([a,b,c])) ranked.push({lane,
    score:(a.area-goals[0])**2 + (b.area-goals[1])**2 + (c.area-goals[2])**2})
}
ranked.sort((a,b) => a.score-b.score || a.lane-b.lane)
assert.equal(index,8085)
assert.equal(ranked.length,6651)
for (const width of [1,64,127]) {
  const result = dispatch(owner, {...command,budget:{...command.budget,width}}, kernel)
  const {receipt,view} = result
  assert.equal(receipt.evaluated,index)
  assert.equal(receipt.groups,Math.ceil(index/width))
  assert.equal(receipt.eligible, expected.shapes)
  assert.deepEqual(receipt.attempts,[{...ranked[0],ok:true}])
  assert.equal(owner.snapshot().revision, 0)
  assert(view)
  if (selected) {
    assert.deepEqual(receipt.attempts,selected.receipt.attempts)
    assert.deepEqual(owner.preview(view),owner.preview(selected.view))
  }
  selected = result
  console.log(JSON.stringify(receipt))
}
const publication = owner.publish(selected.view)
assert(publication.ok)
assert.equal(publication.evidence.retained,evidence.retained)
assert.equal(publication.evidence.sheltered,evidence.sheltered)
assert.throws(() => dispatch(owner,command,kernel), /STALE/)
console.log({revision:publication.nextRevision, ...publication.evidence})
