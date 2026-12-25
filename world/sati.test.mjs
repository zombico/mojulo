import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,schoolWorld,livingWorld,constitute} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'

const root=mkdtempSync(join(tmpdir(),'sati-'))
const observe=(who,question='Flow')=>({op:'observe',who,question})
const teach=(from,to,question='Flow')=>({op:'teach',from,to,question})
try{
  const path=join(root,'school')
  const w=createWorld(path,schoolWorld()),stale=openWorld(path)
  const knowledge=()=>w.current.context.knowledge
  assert.throws(()=>w.act({...observe('Ren'),value:'W'}))
  assert.throws(()=>w.act(teach('Ren','Iva')))
  w.act(observe('Ren'))
  assert.throws(()=>stale.act(observe('Iva')),/Stale/)
  w.act(teach('Ren','Iva'))
  w.act(teach('Iva','Bea'))
  assert.equal(knowledge().beliefs[2].observedTurn,1)
  assert.equal(knowledge().beliefs[2].witness,'Ren')
  assert.equal(knowledge().beliefs[2].from,'Iva')
  w.act({op:'river',cmd:{op:'turn',to:'W',rev:0}})
  assert.equal(w.current.local.water,'W')
  assert.equal(knowledge().beliefs[1].value,'E')
  assert.throws(()=>w.act({op:'walk',to:'West'}),/Requires/)
  w.act(observe('Iva'))
  const snapshot=checkpoint(path)
  assert.throws(()=>w.act(teach('Bea','Iva')),/older/)
  assert.deepEqual(checkpoint(path),snapshot)
  w.look()
  w.act(teach('Iva','Bea'))
  assert.deepEqual(w.propagation.changed,['West:enter'])
  const k=knowledge()
  assert.equal(k.beliefs[2].revised,true)
  assert.equal(k.events[k.beliefs[2].previous].value,'E')
  assert.deepEqual(k.byWitness,{Ren:[0,1,2],Iva:[3,4]})
  assert.deepEqual(k.byQuestion.Flow,[0,1,2,3,4])
  assert.deepEqual(openWorld(path).current,w.current)
  const changed=w.constitution
  changed.inquiries.Flow.read='keeper'
  assert.throws(()=>w.edit(changed),/stable/)
  const invalid=checkpoint(path)
  invalid.memory[4].via=0
  const target=join(root,'returned')
  assert.throws(()=>importWorld(target,invalid))
  assert.equal(existsSync(target),false)
  const copy=importWorld(target,checkpoint(path))
  copy.act({op:'walk',to:'West'})
  assert.throws(()=>copy.act(observe('Iva')))
  assert.throws(()=>copy.act(teach('Bea','Iva')))
  const d=livingWorld()
  d.inquiries={MarketGate:{at:'Quay',read:'exit:Market',scope:'Sun'}}
  const town=createWorld(join(root,'timed'),d)
  assert.throws(()=>town.act(observe('Bea','MarketGate')))
  town.act(observe('Iva','MarketGate'))
  town.act(teach('Iva','Ren','MarketGate'))
  assert.ok(town.current.context.knowledge.beliefs.every(b=>!b.active))
  town.act({op:'wait'});town.act({op:'wait'})
  town.act(observe('Iva','MarketGate'))
  const beliefs=()=>town.current.context.knowledge.beliefs.filter(b=>b.who==='Iva')
  assert.deepEqual(beliefs().map(b=>[b.scope,b.value,b.active]),[['Dawn','open',false],['Dusk','blocked',true]])
  for(let i=0;i<3;i++)town.act({op:'wait'})
  assert.equal(beliefs()[0].active,true)
  assert.equal(beliefs()[1].active,false)
  assert.equal(town.current.tick,8)
  assert.throws(()=>constitute({...d,inquiries:{Fake:{at:'Quay',read:'water'}}}))
  console.log('PASS evidence, relay, stale correction, grouped history, returns and phase-dependent distinctions')
}finally{rmSync(root,{force:true,recursive:true})}
