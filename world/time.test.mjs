import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,livingWorld,constitute} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
const root=mkdtempSync(join(tmpdir(),'mojulo-time-'))
try{
  const dir=join(root,'a'),w=createWorld(dir,livingWorld()),other=openWorld(dir)
  const wait={op:'wait'},start={op:'start',clock:'Kiln'}
  const time=()=>w.current.context.time
  const before=checkpoint(dir),trace=w.propagation
  const path=w.preview([start,wait,wait,wait])
  assert.equal(path[0].clocks.Kiln.active,true)
  assert.equal(w.preview()[0].clocks.Kiln.active,false)
  assert.deepEqual(w.propagation,trace)
  assert.deepEqual(checkpoint(dir),before)
  assert.equal(path[3].duties.Watch,'Bea')
  assert.throws(()=>w.act({op:'walk',to:'Kilnhouse'}),/Requires/)
  assert.deepEqual(checkpoint(dir),before)
  w.look() // A failed turn invalidates the disposable dependency index.
  w.act(start)
  assert.deepEqual(w.propagation.evaluated,['Kilnhouse:enter'])
  assert.throws(()=>other.act(wait),/Stale/)
  assert.throws(()=>w.act(start),/cannot start/)
  w.act({op:'walk',to:'Kilnhouse'})
  w.act({op:'learn',from:'Apprentice',skill:'glazing'})
  w.act({op:'walk',to:'Quay'})
  assert.deepEqual(w.propagation.events,path[3].events)
  assert.deepEqual(time().clocks,path[3].clocks)
  assert.equal(time().duties.Watch,'Bea')
  assert.equal(time().clocks.Bench.elapsed,1)
  assert.deepEqual(w.current.context.nearby,['Bea'])
  assert.throws(()=>w.act({op:'learn',from:'Ren',skill:'signals'}),/Lesson/)
  assert.throws(()=>w.act({op:'walk',to:'Market'}),/Requires/)
  assert.equal(w.current.tick,4)
  assert.deepEqual(openWorld(dir).current,w.current)
  const d=w.constitution
  d.laws.push({at:'Market',on:'learn',requires:'awake:Ren'})
  w.edit(d)
  assert.equal(w.current.tick,4)
  assert.deepEqual(time().clocks,path[3].clocks)
  await w.render()
  w.act(wait);w.act(wait)
  assert.equal(time().clocks.Kiln.active,false)
  const frozen=time().clocks.Kiln.elapsed
  w.act(wait);w.act(wait)
  assert.equal(time().clocks.Kiln.elapsed,frozen)
  assert.equal(time().clocks.Kiln.active,true)
  assert.equal(time().duties.Watch,'Ren')
  const copy=importWorld(join(root,'return'),checkpoint(dir))
  assert.deepEqual(copy.current,w.current)
  for(let i=0;i<16;i++)assert.deepEqual(copy.act(wait),w.act(wait))
  assert.throws(()=>w.act(wait),/gas/)
  assert.throws(()=>w.preview(),/gas/)
  const bad=livingWorld()
  bad.time.moons.Kiln.parent='Bench'
  bad.time.moons.Kiln.during=['Glaze']
  assert.throws(()=>constitute(bad),/temporal/)
  const nap=livingWorld()
  nap.time.wake.Iva={clock:'Sun',during:['Day']}
  const n=createWorld(join(root,'sleep'),nap)
  assert.throws(()=>n.act({op:'walk',to:'Market'}),/dormant/)
  n.act(wait);n.act(wait)
  n.act({op:'walk',to:'Market'})
  const old=createWorld(join(root,'old'))
  assert.throws(()=>old.act(wait),/temporal/)
  console.log('PASS time, recursive pulses, dormancy, selective gates, forecasts, handoff, return and limits')
}finally{rmSync(root,{recursive:true,force:true})}
