// All generated histories, saves and trial outputs live in a disposable checkout.
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {solve} from './moonseed/garden.mjs'
import {sample} from './camera/sample.mjs'

const lab=fileURLToPath(new URL('.',import.meta.url)), repo=resolve(lab,'../..')
const tmp=mkdtempSync(join(tmpdir(),'mojulo-d-'))
const read=file=>readFileSync(join(tmp,file),'utf8')
const json=file=>JSON.parse(read(file))
function run(dir,script,...args){
  return execFileSync(process.execPath,[script,...args],{
    cwd:join(tmp,dir),env:{...process.env,SURVEYSRC:'./source/research/1228b'},encoding:'utf8',maxBuffer:8*1024*1024,stdio:['ignore','pipe','inherit']
  })
}
try {
  for(const path of ['spin','between','gem','turn07','turn08','moonseed','expected.json'])
    cpSync(join(lab,path),join(tmp,path),{recursive:true})
  mkdirSync(join(tmp,'gem/ledgers'))
  for(const path of ['control/public/vendor/three/three.core.min.js','research/1228b/src/mission.mjs',
    'research/1228b/data/height.bin','research/1228b/data/relief.bin','world/height-field.mjs','world/level/motion.mjs'])
    cpSync(join(repo,path),join(tmp,'gem/source',path))
  writeFileSync(join(tmp,'package.json'),'{"type":"commonjs"}')
  writeFileSync(join(tmp,'gem/source/package.json'),'{"type":"module"}')
  const expected=json('expected.json')
  function replay(dir,...scripts){
    for(const script of scripts)run(dir,script)
    for(const [path,hash] of Object.entries(expected)) if(path.startsWith(dir+'/'))
      assert.equal(createHash('sha256').update(read(path)).digest('hex'),hash,path)
    console.log('PASS',dir,scripts.join(' '))
  }
  replay('spin','check.mjs')
  assert.equal(json('spin/results.json').runs.length,2016)
  const plans=Array.from('ABCDEF',sample)
  for(let i=0;i<3;i++) assert.deepEqual(plans[i].at(-1)[1],plans[i+3][0][1])
  assert.deepEqual(plans.map(p=>p.reduce((s,f)=>s+f[3],0)),[744,750,754,424,732,748])
  const spent=JSON.parse(readFileSync(join(lab,'camera/spent.json')))
  assert.deepEqual(spent.map(p=>p.reduce((a,b)=>a+b,0)),[618,742,754,124,726,488])
  for(const [i,plan] of plans.entries()) for(const [j,frame] of plan.entries()) assert(spent[i][j]>=0 && spent[i][j]<=frame[3])
  console.log('PASS 252 camera samples and three handoffs')
  replay('between','check.cjs','audit.cjs')
  replay('gem','compile.cjs','saves.cjs','mission-test.mjs','lab.mjs','short.mjs')
  replay('turn07','native.mjs','audit.cjs','stress.cjs','algebra.cjs')
  replay('turn08','native.mjs','bounds.cjs','test.cjs','inheritance.cjs','bridge.cjs','verify.cjs')
  for(const [dir,program,record] of [['moonseed/inherited','test','results'],['moonseed/inherited','transfer','transfer'],['moonseed','grade','results']]){
    assert.deepEqual(JSON.parse(run(dir,'eval/'+program+'.mjs')),json(dir+'/eval/'+record+'.json'))
  }
  const {runs,snapshots}=json('moonseed/eval/results.json')
  assert.equal(snapshots,2224)
  assert.equal(Object.keys(runs).length,12)
  for(const [id,r] of Object.entries(runs)){
    assert(r.pass && r.passed===snapshots)
    assert.equal(r.bytes<=300,id.startsWith('bloom'))
  }
  for(const [deadline,site,count] of [[4,2,12],[2.5,0,7],[2,-1,5]]) assert.deepEqual(solve({deadline})[0],{site,count})
  console.log('PASS Moonseed, relay transfer, 12 submissions × 2,224 snapshots and three decisions')
  await import('./graphics.mjs')
  await import('./coalescence-02/verify.mjs')
  await import('./coalescence-03/verify.mjs')
  await import('./coalescence-04/verify.mjs')
  for (const study of ['game-studio-01', 'kurotani']) {
    execFileSync(process.execPath, ['verify.mjs'], { cwd: join(lab, study), stdio: 'inherit' })
  }
} finally {
  rmSync(tmp,{recursive:true,force:true})
}
