import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,primeWorld} from './index.mjs'

const root=mkdtempSync(tmpdir()+'/constitution-')
const harbour=JSON.parse(readFileSync(new URL('./harbour.json',import.meta.url)))
const walk=to=>({op:'walk',to})
const learn=(from,skill)=>({op:'learn',from,skill})
try {
  for (const invalid of [
    {links:[['Quay','Missing']]}, {laws:[{at:'Desk',on:'enter',requires:'ghost'}]},
    {teachers:[{from:'Bea',to:'Iva',skill:'signals'}]}, {resident:'missing'},
    {regions:{Quay:'river',Tower:'place',Desk:'river'}}
  ]) assert.throws(()=>createWorld(root+'/invalid',{...harbour,...invalid}),/Invalid constitution/)
  assert.deepEqual(readdirSync(root),[])
  const dir=root+'/harbour'
  const w=createWorld(dir,harbour)
  assert.throws(()=>w.act(walk('Tower')),/Requires signals/)
  assert.throws(()=>w.act(learn('Bea','dispatch')),/unavailable/)
  assert.equal(w.look().tick,0)
  w.act(learn('Ren','signals'))
  const resumed=openWorld(dir)
  assert.throws(()=>resumed.act(learn('Ren','signals')),/unavailable/)
  resumed.act(walk('Tower'))
  const desk=resumed.act(walk('Desk'))
  const offer={op:'river',cmd:{op:'offer',to:'W',rev:desk.local.rev}}
  assert.throws(()=>resumed.act(offer),/Requires dispatch/)
  assert.deepEqual(resumed.look(),desk)
  resumed.act(walk('Tower'))
  resumed.act(learn('Bea','dispatch'))
  resumed.act(walk('Desk'))
  assert.deepEqual(resumed.act(offer),openWorld(dir).current)
  const plain=structuredClone(harbour)
  plain.regions.Desk='place'
  plain.laws=[]
  const place=createWorld(root+'/plain',plain)
  assert.deepEqual(place.act(walk('Tower')),openWorld(root+'/plain').current)
  assert.deepEqual(readdirSync(root+'/plain'),['delta.sqlite'])
  for (const edition of ['short','long']) {
    const def=primeWorld()
    def.edition=edition
    def.laws.push({at:'V',on:'enter',requires:'pilot'})
    const session=createWorld(root+'/'+edition,def)
    assert.throws(()=>session.act(walk('V')),/Requires pilot/)
    session.act({op:'review'})
    session.act(walk('V'))
    for (const to of ['sand','slip']) session.act({op:'step',to})
    const saved=openWorld(root+'/'+edition)
    assert.equal(saved.current.local.limit,edition==='short'?7:8)
    if (edition==='short') assert.throws(()=>saved.act({op:'pilot'}),/No remaining winning step/)
    else {
      for (let i=0;i<6;i++) saved.act({op:'pilot'})
      assert.ok(saved.current.local.won)
    }
  }
  console.log('PASS constitution, learning, laws, regional isolation and Storm variants')
} finally { rmSync(root,{recursive:true,force:true}) }
