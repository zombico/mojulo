// Run with Node 24 in a checkout with the 3.3 release commit available.
// Supply TMPDIR on a volume with ~110 MB free. No npm install needed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {revision} from '../10/duel/duel.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const root=fileURLToPath(new URL('../../../',import.meta.url))
const folder=mkdtempSync(join(tmpdir(),'mojulo-idioms-'))
const read=file=>JSON.parse(readFileSync(file,'utf8'))
function scan(dir,current=false){
  const out=join(folder,current?'branch.json':'release.json')
  execFileSync(process.execPath,[join(here,'scan.mjs'),join(dir,'control'),out,...(current?['--cube']:[])],
    {cwd:dir,stdio:'inherit'})
  return read(out)
}
try{
  const archive=execFileSync('git',['archive',revision,'control/package.json','control/lib'],
    {cwd:root,maxBuffer:200*1024**2})
  execFileSync('tar',['-xf','-','-C',folder],{input:archive})
  const old=scan(folder),now=scan(root,true)
  assert.deepEqual(now.groups,old.groups)
  assert.deepEqual(now.levels,old.levels)
  assert.deepEqual(now.quick,old.quick)
  assert.deepEqual(now.samples,old.samples)
  assert.deepEqual(now.suggestions.map(({ask,rails})=>({ask,rails})),old.suggestions)
  const changed=now.groups.rails.filter(k=>JSON.stringify(old.routes[k])!==JSON.stringify(now.routes[k]))
  const previousRoutes=Object.fromEntries(changed.map(k=>[k,old.routes[k]]))
  const {pace,jump,stoppedAt,camera,pursuit,duel,level}=now.samples
  assert.ok(pace.walk<pace.run&&pace.run<pace.sprint)
  assert.equal(pace.plainSprint,pace.plain)
  assert.deepEqual(jump.keyboard,jump.pad)
  assert.ok(jump.pad.peak>0&&jump.pad.landed&&jump.idle.peak===0)
  assert.ok(stoppedAt>1&&stoppedAt<2)
  assert.ok(Math.abs(camera.yaw)>1.2&&Math.abs(camera.travel-camera.yaw)<.05)
  assert.ok(pursuit.end<pursuit.start&&pursuit.hp===0)
  assert.equal(duel.read.outcome,'riposte')
  assert.equal(duel.miss.outcome,'riposte')
  assert.ok(duel.read.hp[0]>duel.miss.hp[0])
  assert.equal(duel.idle.outcome,'defeat')
  assert.equal(level.key.end,'success')
  assert.ok(!level.key.gateBefore&&level.key.gateAfter&&level.key.grants===1)
  assert.equal(level.bypass.end,'success')
  assert.equal(level.bypass.gateAfter,false)
  assert.equal(level.fatal.end,'fail')
  assert.equal(level.fatal.hp,0)
  assert.deepEqual(level.retry,level.key)
  const report={release:revision,previousRoutes,...now}
  const dest=join(here,'inventory.json')
  if(process.argv.includes('--write'))writeFileSync(dest,JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(report,read(dest))
  console.log('Matching identifiers across both versions',Object.fromEntries(
    Object.entries(now.groups).map(([k,v])=>[k,v.length])))
  console.log('Matching play checks',Object.keys(now.samples).join(', '))
  console.log('Quick goals needing an extra choice',Object.keys(now.quick).filter(k=>now.quick[k].error))
  console.log('Changed route summaries',changed)
}finally{
  rmSync(folder,{force:true,recursive:true})
}
