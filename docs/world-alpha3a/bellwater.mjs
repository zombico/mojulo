import assert from 'node:assert/strict'
import {createClocks} from '../../control/lib/world/clocks.js'
import {live, goals, rows, proposal, initial, layout, step} from './market.mjs'

function run(spacing) {
  const owner=live.rain.market(goals,'spacing-'+spacing)
  const clocks=createClocks({owner,initial,step,spacing})
  const history=[]
  let reference=initial, changes=0
  for (let t=0;t<48;t++) {
    if (clocks.status().eligible) {
      clocks.open()
      const options=rows.map(row=>{
        const handle=clocks.branch(proposal(owner,row))
        clocks.think(1)
        const {state}=clocks.forecast(handle,Math.min(2,48-t))
        return {handle,volume:state.volume}
      })
      // Prefer the more open layout when the predicted retained volumes tie.
      const best=Number(options[1].volume<options[0].volume)
      if (t===0 || best!==layout(owner.snapshot().resources)) {
        const {receipt}=clocks.commit(options[best].handle)
        assert(receipt.ok)
        changes++
      } else clocks.close()
    }
    const {resources}=owner.snapshot()
    reference=step(reference,t,resources)
    clocks.advance(1)
    const now=clocks.read()
    assert.equal(now.world,t+1)
    assert.deepEqual(now.state,reference)
    history.push({tick:t+1,layout:layout(resources),litres:now.state.volume*1000})
  }
  const {moments,world,cognitive,speculative,paused,revision}=clocks.read()
  assert.equal(moments,Math.ceil(48/spacing))
  assert.equal(revision,changes)
  assert.equal(paused,0)
  return {spacing,world,moments,cognitive,speculative,changes,
    openTicks:history.filter(x=>x.layout===0).length,
    meanLitres:history.reduce((s,x)=>s+x.litres,0)/world,history}
}

const runs=[1,4,12].map(run)
for (const run of runs) {
  run.differentTicks=run.history.filter((x,i)=>x.layout!==runs[0].history[i].layout).length
}
if (!process.argv.includes('--history')) for (const run of runs) delete run.history
console.log(JSON.stringify(runs,null,2))
