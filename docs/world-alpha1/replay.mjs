import assert from 'node:assert/strict'
import {briefs, solve, market, alternatives} from './market.mjs'

let accepted = 0
for (const [i, [a,b,c, footprints, shapes]] of briefs.entries()) {
  const goals = [a,b,c]
  const result = solve(goals)
  assert.deepEqual([result.footprints, result.shapes], [footprints, shapes], 'brief ' + i)
  const owner = market(goals, 'trial-' + i)
  if (!result.first) {
    assert.equal(owner.snapshot().revision, 0)
    continue
  }
  const {placement,shape,rust,ochre} = alternatives(owner, result.first)
  const base = [{view:placement},{view:shape}]
  const mixed = owner.compose([...base, {view:rust,pick:[['south','finish']]},
    {view:ochre,pick:[['middle','finish'],['north','finish']]}])
  assert.equal(owner.publish(mixed).evidence.reason, 'PALETTE')
  assert.equal(owner.snapshot().revision, 0)
  const candidate = owner.compose([...base,{view:ochre}])
  assert.ok(owner.matches(candidate, owner.read(placement, 'south', ['placement'])))
  const receipt = owner.publish(candidate)
  assert.equal(receipt.ok, true)
  const copy = market(goals, 'replay-' + i)
  const edits = JSON.parse(JSON.stringify(receipt.changes))
  assert.deepEqual(copy.publish(copy.fork(edits)).evidence, receipt.evidence)
  assert.deepEqual(copy.snapshot().resources, owner.snapshot().resources)
  accepted++
}
assert.equal(briefs.length, 60)
assert.equal(accepted, 51)
console.log('60 footprint and shape counts matched. 51 replayed, 51 mixed palettes rejected, 9 infeasible.')
