// Exercise a C project with a real transfer history, then run the exported player
// without checkout modules. No geometry assets or external project files needed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {characterCheckpoint,openWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
import {exampleProject} from '../research/1228e/character/identity/project.mjs'
import worlds from '../research/1228e/character/identity/worlds.json' with {type:'json'}
import wardrobe from '../research/1228e/character/fixtures/Converted.json' with {type:'json'}
import route from '../research/1228e/character/fixtures/Homecoming.json' with {type:'json'}

const root=mkdtempSync(join(tmpdir(),'character-'))
const file=name=>join(root,name)
const modulePath=path=>fileURLToPath(new URL(path,import.meta.url))
const run=(...args)=>execFileSync(process.execPath,[modulePath('./cli.mjs'),file('pass'),...args],{stdio:'pipe'})
try{
  const project=exampleProject(worlds,route)
  assert.throws(()=>characterCheckpoint(project,'pass'),/no character/)
  assert.throws(()=>characterCheckpoint(project,'missing'),/Select/)
  const slot=project.bindings.find(b=>b.ref==='tp-103')
  Object.assign(slot,{world:'pass',slot:'Scout'})
  writeFileSync(file('project.json'),JSON.stringify(project))
  run('import-project',file('project.json'),'pass')
  const path=file('pass'),w=openWorld(path),other=openWorld(path)
  const start=checkpoint(path)
  assert.deepEqual(start,characterCheckpoint(project,'pass'))
  assert.equal(start.character.record.ref,'tp-103')
  assert.equal(start.character.record.practice.length,15)
  const walk={op:'walk',to:'Fort'}
  assert.throws(()=>w.act(walk),/trail/)
  const edit={op:'edit',ref:'tp-103',revision:0,edit:{op:'dress',fit:2}}
  assert.throws(()=>w.character({...edit,edit:{op:'practice'}}),/Unsupported/)
  assert.throws(()=>w.character({...edit,ref:'tp-102'}),/Unknown/)
  assert.throws(()=>w.character({op:'bind',...start.character}),/already bound/)
  assert.deepEqual(checkpoint(path),start)
  w.act({op:'learn',from:'Guide',skill:'trail'})
  assert.throws(()=>other.character(edit),/Stale tick/)
  assert.deepEqual(w.current.character,start.character)
  const moved=w.act(walk).character.record
  assert.equal(w.revision,1)
  assert.equal(moved.practice.length,16)
  assert.equal(moved.revision,1)
  assert.deepEqual(moved.appearance,start.character.record.appearance)
  assert.throws(()=>w.character(edit),/Stale character/)
  run('export',file('brann.html'))
  execFileSync(process.execPath,['--experimental-vm-modules','--experimental-webstorage',
    '--localstorage-file='+file('storage'),modulePath('./browser/standalone.test.mjs'),root,'character'],{stdio:'inherit'})
  const returned=importWorld(file('returned'),readFileSync(file('continued.html'),'utf8'))
  w.character({...edit,revision:1,edit:{op:'dress',fit:0}})
  w.act({op:'walk',to:'Pass'})
  w.character({...edit,revision:3,edit:{op:'rename',name:'Brann </script>'}})
  assert.equal(w.revision,3)
  assert.deepEqual(returned.current,w.current)
  assert.deepEqual(checkpoint(file('returned')),checkpoint(path))
  const iri=project.characters.find(c=>c.ref==='tp-102')
  const fresh=importWorld(file('west'),worlds[0].checkpoint)
  const stale=openWorld(file('west'))
  assert.equal(Object.hasOwn(checkpoint(file('west')),'character'),false)
  fresh.character({op:'bind',role:'Iva',record:iri})
  assert.throws(()=>stale.character({op:'create',role:'Iva',base:'iri',ref:'other'}),/Stale revision/)
  fresh.character({...edit,ref:iri.ref,revision:iri.revision,edit:{op:'dress',fit:0}})
  const json=JSON.stringify(checkpoint(file('west')))
  const after=importWorld(file('other'),json).current.character.record
  assert.deepEqual(after.equipment,iri.equipment)
  assert.equal(after.appearance.ref,iri.appearance.ref)
  assert.equal(after.appearance.revision,iri.appearance.revision+1)
  fresh.character({...edit,ref:iri.ref,revision:after.revision,edit:{op:'atelier',slot:1,style:0,source:wardrobe}})
  const dressed=openWorld(file('west')).current.character.record
  assert.deepEqual(dressed.appearance.art,wardrobe.art[0])
  assert.deepEqual(dressed.equipment,iri.equipment)
  assert.deepEqual(dressed.practice,iri.practice)
  for(const corrupt of [c=>c.role='Ren',c=>c.record.body.stride=0,c=>c.record.equipment.events.at(-1).holder='other',
    c=>c.record.practice[0].watch=Infinity,c=>c.record.practice=Array(512).fill(c.record.practice[0])]){
    const data=JSON.parse(json)
    corrupt(data.character)
    assert.throws(()=>importWorld(file('bad'),data))
    assert.ok(!existsSync(file('bad')))
  }
  console.log('PASS resident identity, blocked and accepted traversal, custody, JSON and standalone return')
}finally{rmSync(root,{recursive:true,force:true})}
