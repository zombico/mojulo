import {createClocks} from '../../control/lib/world/clocks.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
for(const r of JSON.parse(readFileSync('results.json')).worlds){
 const c=createClocks({owner:{snapshot:()=>({revision:1})},initial:r.seed,step:()=>assert.fail(),spacing:0})
 const m=c.open()
 for(const patch of [r.draft,r.final]){
  const cost=Object.keys(patch).length
  assert.ok(cost<=4)
  c.think(cost)
 }
 const receipt=c.close()
 assert.equal(receipt.work-1,r.cost)
 assert.equal(receipt.start,receipt.end)
 assert.equal(receipt.revision,m.revision)
 assert.deepEqual(c.read().state,r.seed)
}
console.log('16 private reviews verified')
