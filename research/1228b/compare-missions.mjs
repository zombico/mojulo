// Compare with the headless controller of a separately materialized 1228b.
// Supply a repository root with the Star Platinum 01 controller and its data.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import * as current from './star-platinum-01/world.mjs'

if(!process.argv[2])throw Error('Supply the original 1228b root')
const ref=pathToFileURL(resolve(process.argv[2],'research/1228b/star-platinum-01/world.mjs'))
assert.notEqual(ref.href,new URL('star-platinum-01/world.mjs',import.meta.url).href)
const prior=await import(ref)
const pilots=JSON.parse(readFileSync(new URL('flights.json',ref)))
let count=0,steps=0
for(const rhinoArmour of [65,67])for(const pages of [0,26,72]){
 const before=prior.opening({rhinoArmour,pages}),after=current.opening({rhinoArmour,pages})
 assert.deepEqual(after,before)
 for(const {id,attempts} of pilots){
  const expected=prior.play(before,attempts[2].rows)
  const actual=current.play(after,attempts[2].rows)
  assert.deepEqual(actual,expected,id+' changed encounter')
  count++;steps+=actual.trace.length
 }
}
assert.equal(count,72)
console.log('PASS six original openings and',count,'original encounter traces including',steps,'steps')
