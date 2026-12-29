import {ringSides,turnNormal} from './round.mjs'
import assert from 'node:assert/strict'
assert.deepEqual([170.615,73.0553,25.9397].map(r=>ringSides(r)),[42,28,16])
for(let r=1;r<3000;r++){
 const n=ringSides(r)
 assert(r*(1-Math.cos(Math.PI/n))<=.5+1e-10)
 assert(n%2===0)
}
for(const a of [0,1,2,3])for(const [z,r] of [[1,1],[2,.5],[2,3],[0,.5]]){
 const n=turnNormal(a,0,1,z,r)
 assert(Math.abs(Math.hypot(...n)-1)<1e-12)
 assert(Math.abs((r-1)*(n[0]*Math.cos(a)+n[1]*Math.sin(a))+z*n[2])<1e-12)
}
console.log('Passed ring size and normal checks')
