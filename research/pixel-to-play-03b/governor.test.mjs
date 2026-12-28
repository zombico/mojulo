import assert from 'node:assert/strict'
import {governor,summary} from './governor.mjs'
const fake={getExtension:()=>null}
const view=governor(fake)
let now=0
function run(n,dt,auto=true){
 for(let i=0;i<n;i++){view.begin(now+=dt,auto);view.end()}
}
run(180,1000/60)
assert.equal(view.scale,1)
run(200,32)
assert.equal(view.scale,.55)
assert.equal(view.quality,0)
run(500,1000/60,false)
assert.equal(view.scale,.55)
run(650,1000/60)
assert.equal(view.scale,1)
assert.equal(summary([10,20,30]).p95,30)
console.log('PASS 60 Hz, overload, lower bound, hold, recovery and p95')
