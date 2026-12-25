import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const dir=mkdtempSync(tmpdir()+'/prime-')
function run(cmd,fail=false){
 const p=spawnSync(process.execPath,[fileURLToPath(new URL('./cli.mjs',import.meta.url)),dir,...cmd.split(' ')],{encoding:'utf8'})
 assert.equal(p.status,fail?1:0,cmd+p.stderr)
 if(!fail)return JSON.parse(p.stdout)
}
try{
 const start=run('init')
 run('init',true)
 run('walk R',true)
 assert.deepEqual(run('look'),start)
 run('review')
 assert.ok(run('walk V').local.pilot)
 run('walk R')
 const offered=run('offer W')
 run('walk V')
 assert.deepEqual(run('walk R').local,offered.local)
 run('accept W')
 run('turn W')
 run('walk V')
 for(let i=0;i<6;i++)run('pilot')
 const end=run('look')
 assert.equal(end.who,start.who)
 assert.equal(end.tick,15)
 assert.equal(end.local.won,true)
 console.log('PASS',end.local)
}finally{rmSync(dir,{recursive:true,force:true})}

import {createWorld,openWorld} from './index.mjs'
import {renameSync,readdirSync} from 'node:fs'
const root=mkdtempSync(tmpdir()+'/world test-')
const cwd=process.cwd()
try {
  const a=createWorld(root+'/one'), b=createWorld(root+'/two')
  const stale=openWorld(root+'/one')
  const initial=b.current
  a.act({op:'review'})
  assert.throws(()=>stale.act({op:'review'}),/Stale tick/)
  assert.deepEqual(stale.look(),a.current)
  assert.deepEqual(b.look(),initial)
  assert.equal(process.cwd(),cwd)
  a.act({op:'walk',to:'V'})
  const view=a.current
  view.local.walk.push('invalid')
  assert.deepEqual(a.current.local.walk,['slip'])
  assert.throws(()=>a.act({op:'step',to:'light'}))
  assert.deepEqual(a.look().local.walk,['slip'])
  const river=a.act({op:'walk',to:'R'})
  const files=readdirSync(root+'/one')
  assert.throws(()=>a.act({op:'river',cmd:{op:'offer',rev:999,to:'W'}}))
  assert.deepEqual(a.look(),river)
  assert.deepEqual(readdirSync(root+'/one'),files)
  renameSync(root+'/one',root+'/moved')
  assert.deepEqual(openWorld(root+'/moved').current,river)
  console.log('PASS isolation, stale writes, rollback and relocation')
} finally { rmSync(root,{recursive:true,force:true}) }
await import('./constitution.test.mjs')
await import('./propagation.test.mjs')
await import('./manifestation.test.mjs')
