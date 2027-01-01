// Operator-only eligibility and fit check on exact returned recipes.
// It grants no credit for an observation and never issues a tool call.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from 'node:crypto'
import {reviewStage} from '../../../world/stage-review.mjs'
import assert from 'node:assert/strict'
const root=process.argv[2]
const {visits}=JSON.parse(readFileSync(join(root,'observations.json')))
const results={}
for(const [n,{brief,calls}] of Object.entries(visits)){
  if(brief!=='workshop')continue
  for(const [j,call] of calls.entries()){
    if(!call.recipe)continue
    const raw=readFileSync(join(root,'logs',n,'recipe-'+(j+1)+'.json'))
    assert.equal(hash('sha256',raw),call.recipe)
    const m=JSON.parse(raw)
    const review=reviewStage(m)
    results[n+'-'+(j+1)]={kind:m.kind,status:review.status,resident:review.resident,
      reason:review.reason,findings:review.findings,
      objects:review.objects?.map(({id,kind,finish,wallMm,ceilingMm,sample})=>
        ({id,kind,finish,wallMm,ceilingMm,sample:sample.status}))}
    if(review.status==='unknown'&&m.dress===false&&m.rooms?.[0]?.dress===false){
      // Change only this field on a disposable copy. This tests review admission,
      // not visual equivalence and never changes the original verdict.
      const copy=structuredClone(m)
      delete copy.rooms[0].dress
      results[n+'-'+(j+1)].withoutRoomDress=reviewStage(copy).status
    }
  }
}
console.log(JSON.stringify(results,null,2))
