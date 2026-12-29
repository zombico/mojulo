import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {bridgePair,support} from '../../1228d1/science/landing.mjs'
import {investigate,replay} from '../../1228d1/science/investigate.mjs'

const dir=mkdtempSync(join(tmpdir(),'mojulo-e-'))
const kit=join(dir,'crossing')
const pack=fileURLToPath(new URL('pack.mjs',import.meta.url))
const opts={encoding:'utf8',stdio:['ignore','pipe','pipe']}
const node=(cwd,...args)=>execFileSync(process.execPath,args,{cwd,...opts})
const read=path=>readFileSync(join(kit,path),'utf8')
const compare=(...args)=>JSON.parse(node(kit,'research/1228e/crossing/compare.mjs',...args))
const save=pair=>writeFileSync(join(kit,'trial.json'),JSON.stringify(pair))
const original=name=>readFileSync(new URL('../../1228d1/landing/'+name,import.meta.url),'utf8')
try {
  node(dir,pack,kit)
  assert.throws(()=>node(dir,pack,kit),/EEXIST/)
  const paths=readdirSync(kit,{recursive:true,withFileTypes:true}).filter(d=>d.isFile())
  assert.deepEqual(paths.map(d=>d.name).sort(),[
    'Brief.md','LICENSE','NOTICE','bearing.js','bridge.mjs','centre.json',
    'compare.mjs','investigate.mjs','package.json','section.mjs'
  ].sort())
  assert.ok(read('Brief.md').includes('node research/1228e/crossing/compare.mjs replay centre.json'))
  assert.equal(read('centre.json'),original('centre.json'))
  const inherited=compare('replay','centre.json')
  assert.deepEqual(inherited,bridgePair())
  for(const [mass,x,mode] of [[185,0,'hold'],[186,0,'overload'],[200,0,'overload'],
    [200,-.21,'overload'],[200,-.211009,'overload'],[200,-.211010,'hold'],[200,-.22,'hold']]) {
    const pair=compare('bridge',String(mass),String(x))
    assert.deepEqual(pair,bridgePair(mass,x))
    const a=pair.reference.result,b=pair.trial.result
    assert.ok(Math.abs(a.eastReserve-(48000-9.81*(4800+mass*(3+x)/6)))<1e-8)
    assert.deepEqual([a.mode,b.mode,a.cart,b.cart,a.cost,b.cost],[mode,'hold',0,2.4,2,2])
    save(pair)
    assert.deepEqual(compare('replay','trial.json'),pair)
    if(x===-.22) assert.deepEqual(pair,JSON.parse(original('west.json')))
  }
  for(const change of [{plan:'shore',mass:199},{plan:'shore',x:-.22},{plan:'lock'}]) {
    const mixed=investigate(support,inherited.reference.input,change)
    assert.deepEqual(replay(support,mixed),mixed)
    save(mixed)
    assert.throws(()=>compare('replay','trial.json'),/same mass and position/)
  }
  for(const edit of [p=>p.trial.result.cart=0,p=>p.units.x='cm',p=>p.revision='unknown']) {
    const changed=structuredClone(inherited)
    edit(changed)
    save(changed)
    assert.throws(()=>compare('replay','trial.json'),/Changed evidence|Review required/)
  }
  for(const args of [['200',''],['200','-5.13'],['NaN','0'],['200','0','extra']])
    assert.throws(()=>compare('bridge',...args),/Use replay|Invalid bridge/)
  assert.equal(read('centre.json'),original('centre.json'))
  console.log('Crossing handoff passed isolation, replay, changed conditions and mismatched comparisons.')
} finally {
  rmSync(dir,{recursive:true,force:true})
}
