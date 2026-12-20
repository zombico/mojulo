import assert from 'node:assert/strict'
import {pack,reduce,cpu,gpu} from './packed.mjs'

// Two shapes whose scores collapse at f32. A small but real improvement
// must beat the earlier lane. Exact ties must retain the first lane.
export async function checks(dispatch) {
  const shape=(area,mask=0)=>[area,2,mask,0,0]
  const job={id:'near',policy:'rain',goals:[1,1,1]}
  const blank={...job,id:'empty',goals:[4,4,4]}
  for(const [cap,shapes,winner,eligible] of [
    [4,[shape(1.300000001),shape(1.3)],1,2],
    [4,[shape(1.3),shape(1.3)],0,2],
    [3,[shape(1.000000001),shape(1)],1,1],
    [3,[shape(1.000000001)],null,0],
    [4,[shape(1,3)],null,0]
  ]) {
    const rain={cap,measurements:[shapes,[shape(1,4)],[shape(1)]]}
    const batch=pack(rain,[blank,job,blank])
    const scores=await gpu(batch,dispatch)
    assert.deepEqual(reduce(batch,scores,true),reduce(batch,cpu(batch),true))
    const answer=reduce(batch,scores)
    assert.equal(answer[0].evidence.winner,null)
    assert.equal(answer[1].evidence.winner,winner)
    assert.equal(answer[1].evidence.eligible,eligible)
    if(cap===3) assert(scores.every(x=>x===-2))
    assert.equal((await gpu(pack(rain,[blank]),dispatch)).length,0)
  }
}
