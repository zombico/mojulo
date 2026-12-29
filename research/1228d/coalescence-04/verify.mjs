import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grade} from './grade.mjs'
import {entries,cross} from './crossing.mjs'
const results=await grade()
assert.deepEqual(results,JSON.parse(readFileSync(new URL('./results.json',import.meta.url))))
const ordered=await grade(undefined,true)
for(const id of Object.keys(entries)){
  const result=results[id]
  assert(result.bytes<=1024 && result.passed===168)
  assert.equal(ordered[id].passed,168)
  assert.equal(ordered[id].reads,2574)
  for(const [mm,site,departure,n] of [[2,-1,null,6],[20,1,2.2,8],[35,0,2.2,9],[50,2,1.6,12],[90,2,1,12]]){
    const p=cross(id,mm/1000)
    assert.deepEqual([p.site,p.launch,p.count],[site,departure,n])
    assert(p.heights.every(h=>h<=mm/1000+1e-9))
    assert.equal(p.expose(4).count,n)
    assert.equal(p.expose(0).count,0)
  }
}
console.log('PASS Lantern · 6 × 168 cases, chronological control and 30 viewer decisions')
