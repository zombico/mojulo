import assert from 'node:assert/strict'
import {results,read,hash,protocol} from './score.mjs'
import {lowerOnly} from './level.mjs'
import {jobs,blocked,simulate} from './world.mjs'
import {dispatch} from './lineage/dispatch.mjs'
import {handoff} from './lineage/appliance.mjs'
const before=results('before'),after=results('after')
assert.equal(hash(read('lineage/appliance.mjs')),JSON.parse(read('lineage/appliance.mjs.credit.json')).sha256)
assert.equal(dispatch({fresh:false}),'HOLD')
assert.equal(handoff({sourceClear:true,destinationReady:false,measurements:{n:3}},{n:[3,3]}).action,'HOLD')
for(let i=0;i<3;i++){
  const orig=before[i],next=after[i]
  for(const e of [orig,next])for(const [j,{pair,review}] of e.pairs.entries()){
    const {reference:{result:a},trial:{result:b}}=pair
    assert.equal(review.action,'HOLD')
    assert.equal(pair.frame,jobs[j])
    assert.ok(a.pass)
    assert.equal(b.pass,e===next||j!==2)
    assert.ok(a.points<=protocol.build&&b.points<=protocol.build)
    assert.deepEqual(a.design,b.design)
    if(j===0){
      assert.equal(a.ticks,[20,15,20][i])
      assert.deepEqual(b.steps.filter(s=>s.c==='transfer').map(s=>s.tick),[7,14,21,28,35])
      assert.equal(b.state.stacked,5)
      assert.equal(b.state.depth,309.3)
      assert.equal(simulate(jobs[j],b.design,()=>({command:'transfer'}),true).pass,false)
    }
    if(j===1){
      assert.equal(a.ticks,7);assert.equal(b.ticks,9)
      for(const run of [a,b]){
        assert.equal(run.state.collected,60)
        for(const {before:s} of run.steps)assert.equal([...s.bound,...s.loose,...s.row].reduce((u,v)=>u+v,s.collected),60)
      }
    }
    if(j<2){
      const physics=({design:{kit,parts},steps,state})=>({kit,parts,steps,state})
      for(const run of ["reference","trial"])assert.deepEqual(physics(orig.pairs[j].pair[run].result),physics(next.pairs[j].pair[run].result))
    }
    if(j===2){
      assert.equal(a.design.kit.high,e===orig)
      assert.equal(a.ticks,e===orig?[10,8,8][i]:[19,18,19][i])
      if(e===next)assert.deepEqual(a,b)
    }
  }
  const lower=lowerOnly(orig.id)
  assert.ok(lower.pass)
  assert.equal(lower.ticks,[19,17,19][i])
  assert.deepEqual(lower.kit,{...orig.pairs[2].pair.reference.result.design.kit,high:false})
}
for(let x=0;x<9;x++)assert.ok(blocked(x,5,true,true))
console.log('Robotics 01 · 36 scored runs replayed. Original 9/9 → 6/9. Successors 9/9 in both worlds. Lower-only diagnostic 3/3.')
