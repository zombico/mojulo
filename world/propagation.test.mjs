import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,renameSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,primeWorld} from './index.mjs'

// Reference path scans every law in declaration order without the runtime index.
function full(d, at, skills) {
  const exits=d.links.filter(pair=>pair.includes(at)).map(pair=>pair.find(x=>x!==at))
  const requirements={}
  for (const law of d.laws) {
    if (law.on==='enter' ? !exits.includes(law.at) : law.at!==at) continue
    const key=law.at+':'+law.on
    requirements[key] ??= skills.includes(law.requires) ? null : law.requires
  }
  return requirements
}
const root=mkdtempSync(tmpdir()+'/propagation-')
const learn=skill=>({op:'learn',from:'Ren',skill})
const walk=to=>({op:'walk',to})
try {
  const skills=Array.from({length:128},(_,i)=>'skill'+i)
  const d={...primeWorld(),regions:{Hub:'place'},links:[],capabilities:skills,
    inhabitants:{visitor:{at:'Hub',has:[]},Ren:{at:'Hub',has:skills}},
    teachers:skills.map(skill=>({from:'Ren',to:'visitor',skill}))}
  for (const [i,requires] of skills.entries()) {
    const at='R'+i
    d.regions[at]='place'
    d.links.push(['Hub',at])
    d.laws.push({at,on:'enter',requires})
  }
  const path=root+'/world'
  const w=createWorld(path,d), observer=openWorld(path)
  assert.equal(w.propagation.dependencies,128)
  const held=[]
  function compare(session) {
    const {context,at}=session.current
    assert.deepEqual(context.skills,held)
    assert.deepEqual(context.requirements,full(d,at,held))
  }
  compare(w)
  for (const i of [12,35,70,1,127,0,45,33]) {
    w.act(learn(skills[i]))
    held.push(skills[i])
    compare(w)
    assert.deepEqual(w.propagation.evaluated,['R'+i+':enter'])
    assert.equal(w.propagation.deliveries,1)
    w.look()
    compare(w)
    assert.equal(w.propagation.evaluated.length,0)
    assert.equal(w.propagation.localRefreshes,0)
  }
  observer.look()
  compare(observer)
  assert.equal(observer.propagation.evaluated.length,8)
  assert.throws(()=>w.act(walk('R6')),/Requires skill6/)
  compare(w)
  w.look()
  assert.ok(w.propagation.rebuilt)
  w.act(walk('R12'))
  compare(w)
  assert.equal(w.propagation.evaluated.length,0)
  assert.deepEqual(w.current,openWorld(path).current)
  console.log('PASS 128 gates, eight individual updates, batched refresh, rejection and reopen')

  // Replace the save while idle. A different definition must rebuild the index.
  renameSync(path,root+'/original')
  const multi=structuredClone(d)
  multi.laws.push({at:'R0',on:'enter',requires:'skill1'})
  const fresh=createWorld(path,multi)
  w.look()
  assert.ok(w.propagation.rebuilt)
  fresh.act(learn('skill1'))
  assert.equal(fresh.propagation.deliveries,2)
  assert.deepEqual(fresh.propagation.changed,['R1:enter'])
  assert.equal(fresh.current.context.requirements['R0:enter'],'skill0')
  fresh.act(learn('skill0'))
  assert.equal(fresh.current.context.requirements['R0:enter'],null)
  fresh.act(walk('R0'))
  const native=primeWorld()
  native.laws.push({at:'V',on:'enter',requires:'pilot'})
  const b=createWorld(root+'/native',native)
  b.act({op:'review'})
  assert.deepEqual(b.propagation.changed,['V:enter'])
  assert.deepEqual(b.current,openWorld(root+'/native').current)
  b.act(walk('V'))
  b.act({op:'pilot'})
  assert.deepEqual(b.propagation.evaluated,[])
  console.log('PASS replacement, overlapping prerequisites and native training')
} finally { rmSync(root,{recursive:true,force:true}) }
