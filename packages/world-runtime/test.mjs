import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createWorld, openWorld } from '../../world/index.mjs'

const cwd=mkdtempSync(join(tmpdir(),'Mojulo consumer '))
const exec=(name,args)=>execFileSync(name,args,{cwd,encoding:'utf8',env:{...process.env,NODE_PATH:''}})
const meta=JSON.parse(readFileSync(new URL('./package.template.json',import.meta.url)))
try {
  const packed=JSON.parse(exec(process.execPath,[fileURLToPath(new URL('./pack.mjs',import.meta.url)),cwd]))
  writeFileSync(join(cwd,'package.json'),'{"private":true}')
  exec('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',packed.archive])
  const installed=JSON.parse(readFileSync(join(cwd,'node_modules',meta.name,'package.json')))
  assert.equal(installed.version,meta.version)
  function consumer(source){
    exec(process.execPath,['--input-type=module','-e',`
      import assert from 'node:assert/strict'
      import {createWorld,openWorld,primeWorld,harbourWorld,constitute,version} from '@mojulo/world-runtime'
      import {measure,replayObservation} from '@mojulo/world-runtime/instruments'
      import {createProjection,version as frameVersion} from '@mojulo/world-runtime/render'
      import {runCrossover} from '@mojulo/world-runtime/crossover'
      assert.equal(typeof runCrossover,'function')
      import {openGPU} from '@mojulo/world-runtime/webgpu'
      assert.equal(typeof openGPU,'function')
      assert.equal(typeof createProjection(),'function')
      assert.equal(frameVersion,'mojulo.resident/1')
      const water=measure('hydro')
      assert.deepEqual(replayObservation(JSON.parse(JSON.stringify(water))),water)
      assert.equal(water.pair.trial.result.delta_m3,-1200)
      assert.equal(version,${JSON.stringify(meta.version)})
      assert.ok(import.meta.resolve('@mojulo/world-runtime').includes('/node_modules/'))
      assert.throws(()=>import.meta.resolve('@mojulo/world-runtime/world/store.mjs'))
      ${source}
    `])
  }
  consumer(`
    import * as api from '@mojulo/world-runtime'
    for(const name of api.templateNames){
      const definition=api.templateWorld(name)
      assert.deepEqual(definition,api[name+'World']())
      assert.deepEqual(constitute(definition),definition)
    }
    const d=harbourWorld()
    d.links.pop()
    assert.equal(harbourWorld().links.length,2)
    const w=createWorld('Iva save',constitute(harbourWorld()))
    assert.throws(()=>w.act({op:'walk',to:'Tower'}),/Requires signals/)
    w.act({op:'learn',from:'Ren',skill:'signals'})
    assert.deepEqual(w.propagation.changed,['Tower:enter'])
    const next=w.constitution
    next.regions.Garden='place'
    next.links.push(['Tower','Garden'])
    w.edit(next)
  `)
  consumer(`
    const w=openWorld('Iva save')
    assert.equal(w.revision,1)
    assert.equal((await w.render({focus:'Tower'})).view.exit.blocked,null)
    w.act({op:'walk',to:'Tower'})
    w.act({op:'learn',from:'Bea',skill:'dispatch'})
    const desk=w.act({op:'walk',to:'Desk'})
    w.act({op:'river',cmd:{op:'offer',rev:desk.local.rev,to:'W'}})
    assert.equal(w.current.local.rev,1)
    const b=createWorld('bell')
    assert.deepEqual(b.constitution,primeWorld())
    assert.match((await b.render()).svg,/<svg/)
    b.act({op:'review'})
  `)
  const fromPackage=openWorld(join(cwd,'Iva save'))
  assert.equal(fromPackage.current.local.rev,1)
  assert.equal(fromPackage.constitution.regions.Garden,'place')
  assert.equal(openWorld(join(cwd,'bell')).current.local.reviews,1)
  const source=createWorld(join(cwd,'source'))
  source.act({op:'review'})
  consumer(`
    const w=openWorld('source')
    assert.ok(w.act({op:'walk',to:'V'}).local.pilot)
    for(let i=0;i<6;i++) w.act({op:'pilot'})
    assert.ok(w.current.local.won)
    assert.match((await w.render()).svg,/<svg/)
  `)
  assert.ok(source.look().local.won)
  console.log('PASS offline install, public exports, cold resume, edits, all regions, rendering and two-way save compatibility',packed.integrity)
} finally {
  rmSync(cwd,{recursive:true,force:true})
}
