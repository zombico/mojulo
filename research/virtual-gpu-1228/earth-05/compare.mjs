import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {surfaceBudget} from '../../../world/render/surface-budget.mjs'

const data=readFileSync(0,'utf8').trim().split('\n').map(row=>row.split(' ').map(Number))
assert.equal(data.length,12*576)
let previous=null
for (let i=0;i<12;++i) {
  const rows=data.slice(i*576,(i+1)*576)
  if (!(i%2)) previous=null
  const result=surfaceBudget(rows.map(([a,b])=>[a,b,0]),576,{previous,penalty:22,exact:true})
  assert.deepEqual(result.modes,rows.map(row=>row[2]))
  assert.equal(result.spent,576)
  previous=result.modes
  console.log(i+1, result.counts)
}
console.log('PASS Earth 05 · native and JS decisions agree on 6,912 tiles over 12 views')
