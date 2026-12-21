// Authority 03 applied after measurement. Keep priorities explicit and only
// expose the alternatives on which the surviving interpretations disagree.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const report=JSON.parse(readFileSync('report.json'))
const objectives={frame:r=>r.mae,facade:r=>r.areas.facade,paving:r=>r.areas.paving}
function decide(ids,keys){
 const winners=keys.map(k=>{
  const score=objectives[k]
  const min=Math.min(...ids.map(i=>score(report[i])))
  return [k,ids.filter(i=>score(report[i])===min)]
 })
 const common=ids.filter(i=>winners.every(([,set])=>set.includes(i)))
 return {winners:Object.fromEntries(winners),common,wake:!common.length,
   review:common.length?[]:[...new Set(winners.flatMap(([,set])=>set))]}
}
const first=[...'ABCDE'],extended=[...first,'F']
const pair=['frame','facade']
const result={planned:decide(first,pair),followup:decide(extended,pair),includingPaving:decide(extended,[...pair,'paving'])}
assert.equal(decide(['A'],pair).wake,false)
assert.equal(result.planned.wake,true)
assert.deepEqual(result.followup.common,['F'])
assert.equal(result.includingPaving.wake,true)
writeFileSync('decision.json',JSON.stringify(result,null,2))
