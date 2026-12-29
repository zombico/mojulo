import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,readdirSync,writeFileSync,existsSync,rmSync,statSync,symlinkSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,harbourWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {readCheckpoint,publicCheckpoint,validate} from './checkpoint.mjs'
import {importWorld} from './restore.mjs'
import {snapshot} from './snapshot.mjs'
import {inspectHandoff} from './handoff.mjs'
import {exportTargets} from './standalone.mjs'
import {buildHarbour} from '../research/1228e/harbour/build.mjs'

const work=mkdtempSync(join(tmpdir(),'handoff-'))
const path=(...parts)=>join(work,...parts)
const read=name=>readFileSync(name,'utf8')
try{
  const source=path('owner'),backup=path('backup')
  const world=createWorld(source)
  world.act({op:'review'})
  const data=checkpoint(source)
  const host=readdirSync(source,{recursive:true}).find(p=>p.endsWith('.host'))
  const privateBytes=read(join(source,host)).trim()
  assert.ok(privateBytes.length>8)
  writeFileSync(join(source,'notes'),'owner-only sentinel')
  assert.deepEqual(publicCheckpoint({...data,secret:privateBytes}),data)
  assert.throws(()=>validate({...data,secret:privateBytes}),/Unexpected checkpoint field/)
  await snapshot(source,backup)
  assert.equal(inspectHandoff(backup).kind,'private')
  assert.equal(read(join(backup,host)),read(join(source,host)))
  assert(!existsSync(join(backup,'notes')))
  if(process.platform!=='win32'){
    for(const name of ['delta.sqlite',host])assert.equal(statSync(join(backup,name)).mode&0o077,0)
  }
  openWorld(backup).act({op:'walk',to:'V'})
  assert.deepEqual(checkpoint(source),data)
  await assert.rejects(snapshot(source,join(source,'copy')),/outside/)
  await assert.rejects(snapshot(work,path('missing')))
  assert(!existsSync(path('delta.sqlite'))&&!existsSync(path('missing')))
  const {web}=exportTargets(source,path('site'),'web')
  const receipt=inspectHandoff(web)
  assert.equal(receipt.tick,1)
  for(const name of [...Object.keys(receipt.sha256),'handoff.json']){
    const text=read(join(web,name))
    for(const privateValue of [source,host,privateBytes,'owner-only sentinel'])assert(!text.includes(privateValue))
  }
  const page=read(join(web,receipt.entry))
  assert.deepEqual(readCheckpoint(page),data)
  assert.throws(()=>readCheckpoint(page+page))
  const fresh=path('reopened')
  const next=importWorld(fresh,page)
  assert.deepEqual(checkpoint(fresh),data)
  const newHost=readdirSync(fresh,{recursive:true}).find(p=>p.endsWith('.host'))
  assert.notEqual(read(join(fresh,newHost)).trim(),privateBytes)
  assert.ok(next.act({op:'walk',to:'V'}).local.pilot)
  await assert.rejects(snapshot(source,join(web,'copy')),/outside/)

  assert.throws(()=>createWorld(web),/outside/)
  assert.throws(()=>importWorld(join(web,'nested','save'),page),/outside/)
  assert(!existsSync(join(web,'nested')))
  assert.deepEqual(inspectHandoff(web),receipt)
  writeFileSync(path('scene.json'),JSON.stringify({version:'handoff-godot/0',instanced:[],glows:[],ledger:null}))
  const scene=inspectHandoff(path('scene.json'))
  assert.equal(scene.kind,'scene')
  assert.equal(scene.progress,false)
  assert.throws(()=>importWorld(path('invalid'),read(path('scene.json'))))
  assert(!existsSync(path('invalid')))
  const pair=path('harbour')
  assert.throws(()=>buildHarbour(pair,work,source),/requires the Harbour definition/)
  const harbour=path('port')
  createWorld(harbour,harbourWorld()).act({op:'learn',from:'Ren',skill:'signals'})
  const {desktop,web:site,seed}=buildHarbour(pair,work,harbour)
  assert.equal(seed.tick,1)
  assert.deepEqual(checkpoint(harbour),seed)
  assert.equal(inspectHandoff(pair).kind,'handoff')
  const change=(name,after)=>{
    const before=readFileSync(name)
    writeFileSync(name,after)
    assert.throws(()=>inspectHandoff(pair))
    writeFileSync(name,before)
  }
  change(join(site,'index.html'),read(join(site,'index.html'))+'<!-- edited -->')
  change(join(desktop,'main.js'),'throw Error("never run")')
  change(join(site,'recipe/harbour.json'),'{}')
  change(join(site,'handoff.json'),'{"kind":"web","checkpoint":"../owner/delta.sqlite"}')
  writeFileSync(join(site,'delta.sqlite'),'unexpected')
  assert.throws(()=>inspectHandoff(pair),/Unexpected/)
  rmSync(join(site,'delta.sqlite'))
  if(process.platform!=='win32'){
    const name=join(desktop,'NOTICE')
    rmSync(name)
    symlinkSync(join(site,'NOTICE'),name)
    assert.throws(()=>inspectHandoff(pair),/regular file/)
  }
  console.log('PASS public data, fresh host on import, private continuation, target contents and mismatches')
}finally{rmSync(work,{recursive:true,force:true})}
