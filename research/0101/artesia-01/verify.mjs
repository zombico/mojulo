import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {desk,rules} from './study.mjs'
import f from './facts.json' with {type:'json'}
import {buildBus,buildGameStoreKernel,questView} from './kernel.mjs'
import {rehearseChoices} from './choices.js'
const K=buildGameStoreKernel(),d=desk(f,buildBus(),K,questView)
const words=(letters,n)=>n?words(letters,n-1).flatMap(s=>[...letters].map(k=>s+k)):['']
const summary={},completed=new Set()
for(const branch of ['ruins','early','cave']){
 const cave=branch==='cave',play=rules(f,branch),keys=words(play.rules.actions,5),counts={}
 writeFileSync(branch+'.json',JSON.stringify(play,null,2))
 let steps=0
 for(let i=0;i<keys.length;i+=12){
  const trials=keys.slice(i,i+12).map(keys=>({at:branch,keys}))
  for(const r of rehearseChoices({...play,trials}).results){
   const s=cave?d.cave():d.ruins(branch),fresh=branch==='ruins'?d.ruins('fresh'):null
   assert.deepEqual(r.trace[0],s.see())
   for(let j=0;j<r.turn;j++){
    assert.deepEqual(s.step(r.keys[j]),r.trace[j+1])
    if(fresh)assert.deepEqual(fresh.step(r.keys[j]),r.trace[j+1])
    steps++
   }
   const v=s.see(),out=cave?v.dead?'death':v.shard?'shard':'open':v.ward?'joined':v.speaking?'speaking':'bound'
   counts[out]=(counts[out]||0)+1
   if(cave){
    assert.equal(r.outcome,v.dead?'loss':v.shard?'win':'open')
    assert.equal(s.reopen().bag.items['healing draught']||0,v.doses)
   }else{
    if(branch==='ruins'&&v.ward)completed.add(r.keys)
    if(branch==='early'&&completed.has(r.keys))assert.equal(v.ward,true)
    assert.equal(s.talk().guard,v.ward)
    assert.equal(s.talk().index,v.ward?1:2)
    assert.equal(!!d.carried(f.lair,s.reopen()).vars[f.revisedGate],v.ward)
   }
  }
 }
 summary[branch]={tapes:keys.length,steps,counts}
}
assert.equal(completed.size,summary.ruins.counts.joined)
summary.extraJoins=summary.early.counts.joined-completed.size
const r=d.ruins()
for(const k of 'CABC')r.step(k)
assert.equal(r.see().ward,false)
assert.equal(r.see().speaking,true)
assert.equal(r.bus.vars.__won_gate_fight,3)
assert.equal(r.bus.vars.__held_1,4)
r.step('E')
assert.equal(r.see().ward,true)
assert.equal(r.talk().index,1)
const c=d.cave(r.reopen())
for(const k of 'BBPDDDGGK')c.step(k)
assert.equal(c.talk().index,0)
assert.equal(c.see().doses,0)
assert.equal(c.see().hp,20)
const gate=f.ruins.reactions.find(x=>x.type==='goal:reached:gate-c-s')
const door=()=>d.send(r.bus,'enter',{zone:gate.match.zone}).includes(gate.type)
assert.equal(door(),false)
for(let i=4;i<gate.if.gte;i++)d.send(r.bus,'down',{entity:f.identities[0]})
assert.equal(door(),true)
summary.boundary={repeatDowns:r.bus.vars.__held_1,distinctForRescue:r.bus.vars.__won_gate_fight,door:'opens on 22 events even with repeats in synthetic input'}
const fake=d.ruins()
d.send(fake.bus,'scene-end:'+f.scene.id)
assert.equal(fake.see().ward,true)
assert.equal(fake.see().captain,false)
summary.boundary.trustedEnd='A raw scene-end bypasses the fight. The study accepts E only during the scene.'
// Inject a later story condition into the exported ruins. No trip to a later region is implied.
const later=d.ruins()
for(const k of 'CABE')later.step(k)
assert.ok(d.send(later.bus,'flag:'+f.light.leaves).includes('cue:light-ramba-leaves'))
assert.equal(later.bus.vars[f.guard],1)
assert.equal(later.see().quest,true)
for(const order of [[f.flag,f.light.leaves],[f.light.leaves,f.flag]]){
 const reopened=d.ruins().bus
 for(const flag of order)d.send(reopened,'flag-carried:'+flag)
 assert.ok(d.send(reopened,'flags-ready').includes('cue:light-ramba-gone'))
 assert.equal(reopened.vars[f.guard],1)
}
summary.boundary.laterStory='After the leave flag, the export dismisses the light and keeps guard enabled. Both flag orders issue the gone cue at flags-ready.'
console.log(JSON.stringify(summary,null,2))
