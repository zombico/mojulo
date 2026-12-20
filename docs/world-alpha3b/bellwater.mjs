import assert from 'node:assert/strict'
import {run,rain,different,duration} from './episode.mjs'

// Precompute a reproducible irregular tape. All policies see the same horizon.
let seed=503
const tape=Array.from({length:duration},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed<0x80000000
})
const results=[]
for(const [name,weather] of Object.entries({original:rain,rapid:t=>[1,2,5,7].includes(t%9),irregular:t=>tape[t]})) {
  const reference=run(name,weather,'every')
  for(const mode of ['every','fixed4','local','adaptive']) {
    const row=mode==='every'?reference:run(name,weather,mode)
    row.different=row.history.filter(({t,selected})=>reference.history[t].selected!==selected).length
    if(mode==='adaptive'||mode==='local') {
      for(const h of row.history) {
        const expected=reference.history[h.t]
        assert.equal(h.selected,expected.selected)
        assert.equal(h.litres,expected.litres)
      }
    }
    row.reusedPublications=row.history.filter((h,i)=>h.source==='reuse' &&
      h.selected!==row.history[i-1]?.selected).length
    const {history,...summary}=row
    results.push(process.argv.includes('--history')?row:summary)
  }
}
console.log(JSON.stringify({affectedCells:different.length,results},null,2))
