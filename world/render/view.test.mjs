import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'
import {checkpoint} from '../host.mjs'
import {createWorld,passWorld,shrineWorld} from '../index.mjs'
import {createProjection} from './frame.mjs'
import {projectView,viewRecord} from './view.mjs'

const root=mkdtempSync(join(tmpdir(),'resident-view-'))
const pixels=png=>inflateSync(png.subarray(41,41+png.readUInt32BE(33)))
const json=x=>JSON.parse(JSON.stringify(x))
try{
  const dir=join(root,'pass'),w=createWorld(dir,passWorld()),before=checkpoint(dir)
  const view=await w.render({format:'view'})
  const record=json(view.record)
  assert.match(record.player.exits[0].blocked,/signal/)
  assert.ok(record.player.captions.some(line=>line.includes('Offering chest')))
  assert.ok(record.scene.shadows>0)
  assert.equal(record.player.contacts[0].blocked,'Out of reach')
  const render=gas=>w.render({format:'png',record,gas,taps:16})
  const zero=await render(0),limited=await render(256),full=await render('full')
  for(const output of [zero,limited,full]){
    assert.deepEqual(output.record,record)
    assert.equal(output.png.readUInt32BE(16),1200)
    assert.equal(output.png.readUInt32BE(20),620)
  }
  assert.equal(zero.budget.spent,0)
  assert.equal(limited.budget.spent,256)
  assert.equal(zero.budget.deferred-limited.budget.deferred,256)
  assert.equal(full.budget.deferred,0)
  assert.ok(!pixels(zero.png).equals(pixels(full.png)))
  assert.ok((await render(0)).png.equals(zero.png))
  await assert.rejects(render(-1),/budget/)
  await assert.rejects(w.render({format:'png',taps:5}),/workload/)
  await assert.rejects(w.render({format:'view',mode:'map'}),/greybox/)
  assert.match((await w.render({mode:'map'})).svg,/<svg/)
  for(const edit of [r=>r.player.exits[0].blocked=null,r=>r.player.contacts[0].blocked=null,r=>r.scene.shadows--,r=>r.lens.angle++]){
    const stale=json(record)
    edit(stale)
    await assert.rejects(w.render({format:'view',record:stale}),/does not match/)
  }
  const project=createProjection()
  const observe=opts=>projectView(w.current,w.revision,opts,project)
  const original=observe({})
  // Different JS engines can round a generated corner differently.
  original.frame.packet.faces[0].corners[0][0]+=1e-14
  assert.deepEqual(await viewRecord(original),record)
  original.frame.packet.faces[0].corners[0][0]+=.001
  assert.notEqual((await viewRecord(original)).scene.packet,record.scene.packet)
  const cool=observe({sun:'#82aaff'})
  assert.ok(cool.frame.illumination.lightSolves>0)
  assert.equal(cool.frame.illumination.tested,0)
  assert.notEqual((await viewRecord(cool)).scene.packet,record.scene.packet)
  assert.deepEqual(await viewRecord(observe({})),record)
  assert.deepEqual(checkpoint(dir),before)
  w.act({op:'learn',skill:'signal',from:'Ren'})
  const next=await viewRecord(observe({}))
  assert.equal(next.scene.packet,record.scene.packet)
  assert.notDeepEqual(next.player.exits,record.player.exits)
  await assert.rejects(render('full'),/another turn/)
  for(const y of [-1,0])w.act({op:'move',x:0,y})
  const nearby=await viewRecord(observe({}))
  assert.equal(nearby.player.contacts[0].blocked,null)
  w.act({op:'reach',block:4})
  const held=await viewRecord(observe({}))
  assert.match(held.player.holding,/Offering chest/)
  assert.deepEqual((await w.render({format:'view',record:json(held)})).record,held)
  const yard=createWorld(join(root,'yard'),shrineWorld())
  const prior=await yard.render({format:'view'})
  const d=yard.constitution
  d.shrine.material='stone'
  yard.edit(d)
  await assert.rejects(yard.render({format:'view',record:prior.record}),/revision/)
  console.log('PASS resident view, cold detail budgets, relighting, unchanged play, stale turn and edit')
}finally{rmSync(root,{recursive:true,force:true})}
