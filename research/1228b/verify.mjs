import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import * as T from '../../control/public/vendor/three/three.core.min.js'
import {createMission} from './src/mission.mjs'
import {build,recipeFor,project} from './studio.mjs'
import {transfer,quantity} from '../../world/render/material-contact.mjs'

const samples=name=>new Int16Array(Uint8Array.from(readFileSync(new URL('data/'+name+'.bin',import.meta.url))).buffer)
const base=samples('height'),fine=samples('relief')
assert.equal(base.length,385*385)
assert.equal(fine.length,257*545)
const scene=patch=>createMission(T,base,fine,recipeFor(patch))
const run=scene()
for(let j=0;j<545;j++)for(let i=0;i<257;i++) {
  const x=i-128,z=j-224
  assert.equal(run.ground(x,z),fine[257*j+i]/256)
  if(i*j===0||i===256||j===544){
    const dx=i===0?-1e-8:i===256?1e-8:0,dz=j===0?-1e-8:j===544?1e-8:0
    assert.ok(Math.abs(run.ground(x+dx,z+dz)-run.ground(x,z))<1e-6)
  }
}
const water=new Uint32Array([9,1,8,2]),dry=new Uint32Array(4)
const change=transfer(water,dry,.5,1)
assert.equal(quantity(change.from)+quantity(change.to),quantity(water))
assert.equal(change.moved,8)
assert.throws(()=>transfer(dry,dry,.5))
console.log('PASS 140,065 terrain samples and 1,600 seams, material balance and alias rejection')

function pilot(g,style){
  const s=g.run,a=s.phase,d=g.playerDest()||s.p
  const steer=n=>Math.max(-1,Math.min(1,n/11))
  let x=steer(d.x-s.p.x),z=steer(d.z-s.p.z),fire=false,boost=false
  if(a===2||a===4){
    x=z=0;fire=style!=='wait'&&!(style==='no-cutter'&&a===4)
    if(style==='pilot'){
      x=Math.sin(s.age*1.2)*.9
      if(a===4&&s.cycle>2.27&&s.cycle<3.14){boost=true;x=s.warning?.x>0?-1:1}
    }
  }else if(a===5){x=0;z=-1;boost=s.age>1}
  else if(a===1)z=-1
  return {x,z,fire,boost}
}
function trial(recipe={},style='pilot',inherit=false){
  let g=scene(recipe)
  g.newRun()
  const trace=[],saved=new Set()
  for(let tick=0;tick<7800&&g.mode==='play';tick++){
    const s=g.run
    if(trace.length<=s.phase)trace.push([s.phase,tick,s.hp])
    const moment=s.phase===4&&s.shells.length?'mortar':s.phase===4&&s.warning?'warning':s.phase
    if(inherit&&s.age>.4&&!saved.has(moment)){
      const snapshot=g.capture()
      const successor=scene(recipe)
      successor.restore(snapshot)
      assert.deepEqual(successor.capture(),snapshot)
      assert.throws(()=>scene({droneHull:3}).restore(snapshot))
      for(let j=0;j<9;j++){
        const input=pilot(g,style)
        g.update(1/60,input);successor.update(1/60,input)
      }
      assert.deepEqual(successor.capture(),g.capture())
      saved.add(moment)
      g=successor;tick+=9
    }
    g.update(1/60,pilot(g,style))
  }
  if(inherit)assert.deepEqual([...saved],[0,1,2,3,4,'warning','mortar',5])
  return {mode:g.mode,trace,hp:g.run.hp,seconds:g.run.time}
}
const win=trial()
assert.equal(win.mode,'victory')
assert.equal(win.trace.length,6)
assert.deepEqual(trial({},'pilot',true),win)
assert.deepEqual(trial({pages:0}),win)
assert.deepEqual(trial({pages:72}),win)
for(const style of ['wait','hold-fire','no-cutter'])assert.equal(trial({},style).mode,'lost')
const longer=trial({coreSeconds:4.36})
assert.deepEqual(longer.trace.slice(0,4),win.trace.slice(0,4))
assert.equal(longer.trace[4][1]-win.trace[4][1],120)
assert.equal(longer.mode,'victory')
console.log('PASS six objectives, eight handoffs, three losses, 120-tick revision and invariant play across three budgets')
const scratch=mkdtempSync(join(tmpdir(),'mojulo-survey-'))
try{
  const dir=join(scratch,'game')
  const first=project('new',dir)
  assert.equal(readFileSync(first.html,'utf8'),build())
  assert.throws(()=>project('new',dir))
  for(const bad of [{mistake:true},{pages:-1},{pages:73},{droneHull:1.5},{closingLine:''},{boostSpeed:Infinity},{}])
    assert.throws(()=>project('revise',dir,1,bad))
  const changed=project('revise',dir,1,{closingLine:'</script> Keep watch.',coreSeconds:4.36})
  assert.equal(changed.revision,2)
  assert.notEqual(changed.receipt.pageHash,first.receipt.pageHash)
  assert.ok(!readFileSync(changed.html,'utf8').includes('</script> Keep watch.'))
  assert.throws(()=>project('revise',dir,1,{coreSeconds:3}),/Stale/)
  const restored=project('restore',dir,2,1)
  assert.equal(restored.receipt.pageHash,first.receipt.pageHash)
  assert.equal(restored.receipt.restoredFrom,1)
  assert.equal(project('inspect',dir).revision,3)
  writeFileSync(changed.html,'damage')
  assert.throws(()=>project('restore',dir,3,2),/Damaged/)
  assert.equal(project('inspect',dir).revision,3)
  console.log('PASS clean build, inspect, revise, stale and damaged input, exact restoration and retained revisions')
}finally{rmSync(scratch,{recursive:true,force:true})}
