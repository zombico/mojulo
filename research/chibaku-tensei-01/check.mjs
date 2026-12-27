// Run with Node 24 from the checkout. No renderer or external service required.
import assert from 'node:assert/strict'
import {mkdtempSync, rmSync, cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld, openWorld, templateNames, templateWorld} from '../../world/index.mjs'

const root = mkdtempSync(join(tmpdir(), 'mojulo-boot-'))
const snapshot = w => [w.constitution, w.revision, w.current]
const step = w => w.act(w.constitution.time ? {op:'wait'} :
  w.current.tick === 0 ? {op:'learn', from:'Ren', skill:'signals'} : {op:'walk', to:'Tower'})
try {
  const dir = join(root,'minimal')
  const seed = {regions:{A:'place'}, resident:'Iva', inhabitants:{Iva:{at:'A',has:[]}},
    links:[], teachers:[], laws:[], capabilities:[], edition:'long'}
  assert.throws(() => createWorld(dir,{...seed,regions:{B:'place'}}), /inhabitant/)
  const first = createWorld(dir,seed)
  const idle = openWorld(dir)
  assert.deepEqual(snapshot(idle), snapshot(first))
  assert.throws(() => idle.act({op:'wait'}), /No temporal constitution/)
  assert.deepEqual(snapshot(openWorld(dir)), snapshot(first))
  idle.edit({...seed, regions:{A:'place',B:'place'}, links:[['A','B']]})
  const ready = openWorld(dir)
  assert.deepEqual([ready.current.tick,ready.revision],[0,1])
  assert.equal(ready.propagation.rebuilt,true)
  ready.act({op:'walk',to:'B'})
  const back = openWorld(dir)
  assert.deepEqual([back.current.at,back.current.tick,back.revision],['B',1,1])
  back.act({op:'walk',to:'A'})
  assert.deepEqual(snapshot(openWorld(dir)),snapshot(back))
  assert.equal(back.current.tick,2)
  console.log('ok minimal')
  for (const name of templateNames) {
    const path = join(root, name)
    const copy = path + '-copy'
    assert.throws(() => openWorld(path), /Initialize first/)
    const live = createWorld(path, templateWorld(name))
    assert.equal(live.current.tick, 0)
    assert.throws(() => createWorld(path, templateWorld(name)), /Already initialized/)
    const stale = openWorld(path)
    assert.deepEqual(snapshot(stale), snapshot(live))
    if (!live.constitution.time && !['harbour','shrine'].includes(name)) {
      console.log('boot', name)
      continue
    }
    step(live)
    assert.equal(live.current.tick, 1)
    assert.throws(() => step(stale), /Stale tick/)
    cpSync(path, copy, {recursive:true})
    const resumed = openWorld(copy)
    assert.deepEqual(snapshot(resumed), snapshot(live))
    step(live)
    step(resumed)
    assert.equal(live.current.tick, 2)
    assert.deepEqual(snapshot(resumed), snapshot(live))
    assert.deepEqual(snapshot(openWorld(copy)), snapshot(live))
    console.log('ok', name)
  }
  console.log('passed', templateNames.length)
} finally {
  rmSync(root, {recursive:true, force:true})
}
