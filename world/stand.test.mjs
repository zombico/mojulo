import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,wharfWorld,schoolWorld,constitute} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {extension,strike} from './humanji.mjs'

// RECONSTITUTION 12 oracle.json, measured on the full H18 rig.
for(const [scale,expected] of [
  [.85,.5706679786634428],[.90,.6013041358087371],[.92,.6135343938202583],
  [.93,.619644817986146],[.931,.6202556940889704],[.94,.6257522494609509],
  [.95,.6318567899681976],[.97,.6440575822163765],[1,.6623393801415456],
  [1.04,.6866822572831478],[1.1,.7231350065916854],[1.15,.75]
])assert.ok(Math.abs(extension(scale)-expected)<1e-12)
assert.equal(strike({scale:.85,hands:2},.6),null)
assert.equal(strike({scale:1,hands:0},.6),null)
assert.equal(strike({scale:1,hands:2},.6).energy,2*strike({scale:1,hands:1},.6).energy)
const root=mkdtempSync(join(tmpdir(),'within-reach-'))
const fit=(body,who='Iva')=>({op:'fit',who,body})
const ring=who=>({op:'ring',who})
try{
  const dir=join(root,'wharf'),d=wharfWorld()
  const w=createWorld(dir,d),stale=openWorld(dir)
  const who=w.current.who
  assert.throws(()=>w.act(ring('Bea')),/signals/)
  w.act({op:'train',who:'Bea',from:'Ren',skill:'signals'})
  w.act(fit('OneHand','Bea'))
  assert.throws(()=>stale.act(fit('Short')),/Stale/)
  w.act(ring('Bea'))
  assert.deepEqual(openWorld(dir).current.context.embodiment.actors.Bea.skills,['signals'])
  assert.deepEqual(w.current.context.skills,[])
  w.act({op:'learn',from:'Ren',skill:'signals'})
  w.act({op:'review'})
  w.act({op:'walk',to:'V'})
  assert.throws(()=>w.act(fit('Short','Bea')))
  w.act(fit('Short'))
  const saved=checkpoint(dir)
  assert.throws(()=>w.act({op:'pilot'}),/0.355 mm/)
  assert.deepEqual(checkpoint(dir),saved)
  const back=importWorld(join(root,'back'),saved)
  assert.equal(back.current.who,who)
  assert.ok(back.current.local.pilot)
  assert.deepEqual(back.current.context.skills,['signals','pilot'])
  back.act(ring('Iva'))
  assert.equal(back.current.context.embodiment.echo.length,2)
  assert.equal(back.current.context.requirements['R:enter'],null)
  assert.deepEqual(back.propagation.changed,['R:enter'])
  back.act(fit('OneHand'))
  assert.throws(()=>back.act({op:'pilot'}),/Needs 2 hands/)
  back.act(ring('Iva'))
  assert.ok(back.current.context.embodiment.last.energy>0)
  back.act(fit('Full'))
  assert.equal(back.current.context.embodiment.echo,undefined)
  back.act(ring('Iva'))
  assert.deepEqual(new Set(back.current.context.embodiment.echo),new Set(['ash','sand','flint','cobalt']))
  assert.deepEqual(openWorld(join(root,'back')).current,back.current)
  assert.equal(back.act({op:'pilot'}).local.guidedSteps,1)
  assert.equal(back.current.who,who)
  const invalid=structuredClone(saved)
  invalid.physical.fits.Iva='missing'
  assert.throws(()=>importWorld(join(root,'invalid'),invalid))
  const bad=wharfWorld()
  bad.embodiment.bodies.Short.scale=.2
  assert.throws(()=>constitute(bad))
  const school=schoolWorld()
  school.embodiment={...d.embodiment,controls:[{at:'Desk',op:'observe',skill:null,distance:.62,hands:2}]}
  const pupil=createWorld(join(root,'pupil'),school)
  const observe={op:'observe',who:'Bea',question:'Flow'}
  assert.throws(()=>pupil.act(observe),/beyond reach/)
  pupil.act(fit('Full','Bea'))
  pupil.act(observe)
  pupil.act(fit('Short','Bea'))
  assert.equal(pupil.current.context.knowledge.beliefs[0].value,'E')
  assert.throws(()=>pupil.act(observe),/beyond reach/)
  assert.deepEqual(openWorld(join(root,'pupil')).current,pupil.current)
  console.log('PASS twelve H18 fits, contact, training, control gates, SATI, identity, stale writes and import')
}finally{rmSync(root,{recursive:true,force:true})}
