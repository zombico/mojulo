import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {worlds}=JSON.parse(readFileSync('results.json'))
const occupants={none:[],dog:['animal'],person:['human'],pair:['human','human']}
for(const r of worlds){
 const p=occupants[r.images[2].escort]
 const free=3-p.length
 assert.equal(Number(r.cell[1])%2?free>=3:p.includes('human'),r.future)
 assert.equal(r.images[0].escort,'none')
}
assert.equal(worlds.length,16)
assert.equal(new Set(worlds.map(w=>JSON.stringify(w.images[0]))).size,1)
console.log('Verified common starting plate and 16 one-beat outcomes')
