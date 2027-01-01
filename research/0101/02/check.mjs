import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {discernIntent} from '../../../control/lib/mcp/intention.js'
import {intentionGuide} from '../../../control/lib/mcp/machine-guide.js'

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url)))
const briefs = read('briefs.json')
const lookup = () => ({pack:'pack_test',schema:{required:[]}})
for(const [name, mode, evidence] of [
  ['match','match','palette seed'],
  ['borrow','select','only the named relationships'],
  ['independent','independent','Leave references unopened']
]) {
  const brief = briefs[name]+' '+briefs.common
  assert.deepEqual(discernIntent(brief), {path:'scene',mode})
  const text = intentionGuide(brief,lookup)
  assert(text.includes(evidence))
  assert.match(text,/create_sketch/)
  assert.doesNotMatch(text,/prime_world|update_sketch|coreTruth/)
  assert.match(intentionGuide(brief,tool=>tool==='create_sketch'?null:lookup()),/unavailable/)
}
for(const brief of ['Inspect the stage. Never reproduce it.', 'Check the light. Do not borrow only the lighting.']) {
  assert.deepEqual(discernIntent(brief),{path:'scene',mode:'inspect'})
  assert.doesNotMatch(intentionGuide(brief,lookup),/create_sketch|update_sketch/)
}
for(const brief of ['Recreate the room. Borrow only the light.', 'Reproduce the room. No changes.'])
  assert.equal(discernIntent(brief).mode,'clarify')
console.log('Three creative routes, restricted pack, read-only and conflicting briefs passed.')
