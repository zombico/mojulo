// 1228b consolidation. Reuse the original 12 commitments and their tick budget.
// Call checkHandoff({opening,play}) with the same headless interface for a port.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {recipeFor} from './studio.mjs'
import * as survey from './star-platinum-01/world.mjs'
import {verdict} from './star-platinum-01/map.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const pilots=read('star-platinum-01/flights.json')
const base=read('survey.json')

export function checkHandoff(adapter=survey){
  const {opening,play}=adapter
  const report=[]
  for(const rhinoArmour of [65,67]){
    let reference
    for(const pages of [26,0,72]){
      const recipe=recipeFor({pages,rhinoArmour},base)
      // A changed recipe gets a new approach. Never relabel a saved Visit.
      const visit=opening({...recipe})
      assert.deepEqual(visit.rules,recipe)
      assert.equal(visit.state.run.phase,4)
      assert.equal(visit.state.run.ap,rhinoArmour)
      const initial=structuredClone(visit)
      const runs=pilots.map(({id,attempts})=>{
        const rows=structuredClone(attempts[2].rows)
        const run=play(visit,rows)
        assert.deepEqual(rows,attempts[2].rows,id+' changed controls')
        assert.deepEqual(visit,initial,id+' changed the shared Visit')
        assert.equal(run.actual.ticks,run.trace.length)
        assert.ok(run.actual.ticks<=survey.ticks)
        return {id,...run}
      })
      const current={clock:visit.clock,state:visit.state,runs}
      if(adapter!==survey&&pages===26){
        const canon=survey.opening(recipe)
        assert.deepEqual(initial,canon,'Port changed the approach')
        for(const [i,p] of pilots.entries())
          assert.deepEqual(runs[i],{id:p.id,...survey.play(canon,p.attempts[2].rows)},p.id+' changed playback')
      }
      if(!reference)reference=current
      else assert.deepEqual(current,reference,'Page budget changed mission playback')
      const clear=runs.filter(r=>r.actual.clear).map(r=>r.id)
      const ready=runs.filter(r=>verdict(r.actual).meets).map(r=>r.id)
      assert.equal(runs.length,12)
      assert.equal(clear.length,rhinoArmour===65?12:2)
      assert.equal(ready.length,rhinoArmour===65?9:1)
      if(rhinoArmour===67){
        assert.deepEqual(clear,['larch','aspen'])
        assert.deepEqual(ready,['aspen'])
      }else{
        assert.deepEqual(ready,pilots.filter(p=>p.arm!=='A').map(p=>p.id))
      }
      report.push({rhinoArmour,pages,clear,ready})
    }
  }
  return report
}
if(import.meta.main){
  for(const r of checkHandoff())
    console.log('Armour',r.rhinoArmour,'pages',r.pages,'cleared',r.clear.length,'ready',r.ready.length)
  console.log('PASS 12 commitments across 6 recipes. Headless mission playback only.')
}
