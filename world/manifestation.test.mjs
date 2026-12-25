import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {tmpdir} from 'node:os'
import {createWorld,openWorld} from './index.mjs'

function pixels(frame) {
  const png=Buffer.from(frame.svg.match(/base64,([^"]+)/)[1],'base64')
  const size=png.readUInt32BE(33)
  return inflateSync(png.subarray(41,41+size))
}
const root=mkdtempSync(tmpdir()+'/manifestation-')
const harbour=JSON.parse(readFileSync(new URL('./harbour.json',import.meta.url)))
try {
  const path=root+'/harbour'
  const w=createWorld(path,harbour)
  const original=w.current
  const locked=await w.render()
  assert.equal(locked.view.exit.blocked,'Requires signals')
  assert.doesNotMatch(JSON.stringify(locked.world),/Bea|dispatch/)
  assert.throws(()=>w.act({op:'walk',to:'Tower'}),/Requires signals/)
  assert.deepEqual(w.current,original)
  const waiting=w.render()
  w.act({op:'learn',from:'Ren',skill:'signals'})
  assert.equal((await waiting).svg,locked.svg)
  const trained=await w.render()
  assert.equal(trained.view.exit.blocked,null)
  assert.ok(pixels(locked).includes(Buffer.from([255,104,73])))
  assert.ok(pixels(trained).includes(Buffer.from([114,255,210])))
  assert.ok(!pixels(locked).equals(pixels(trained)))
  assert.equal((await openWorld(path).render()).svg,trained.svg)
  const before=w.current, diagnostics=w.propagation
  const rotated=await w.render({angle:-40})
  assert.ok(!pixels(trained).equals(pixels(rotated)))
  assert.deepEqual(rotated.world,trained.world)
  assert.deepEqual(w.current,before)
  assert.deepEqual(w.propagation,diagnostics)
  await assert.rejects(w.render({focus:'Desk'}),/linked exit/)
  w.act({op:'walk',to:'Tower'})
  const tower=await w.render({focus:'Desk'})
  assert.match(tower.svg,/Bea teaches dispatch/)
  w.act({op:'walk',to:'Desk'})
  assert.match((await w.render()).svg,/Requires dispatch/)
  assert.throws(()=>w.act({op:'river',cmd:{op:'offer',rev:0,to:'W'}}),/Requires dispatch/)
  const native=createWorld(root+'/native')
  assert.ok(pixels(await native.render()).length>0)
  native.act({op:'walk',to:'V'})
  const start=await native.render()
  native.act({op:'step',to:'sand'})
  const moved=await native.render()
  assert.ok(!pixels(moved).equals(pixels(start)))
  assert.equal(moved.view.exit.blocked,'Return to slip or win')
  assert.throws(()=>native.act({op:'walk',to:'B'}),/Return to slip or win/)
  console.log('PASS resident views, signals, replay, camera isolation and native travel')
} finally { rmSync(root,{recursive:true,force:true}) }
