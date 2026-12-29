import {offline} from './offline.mjs'
import assert from 'node:assert/strict'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {validate} from '../../../world/checkpoint.mjs'
import {importWorld} from '../../../world/restore.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {standalone} from '../../../world/browser/portable.mjs'
import {buildHarbour} from './build.mjs'
import {options} from './actions.mjs'

// Independent enumeration of the public effects. No runtime validator or
// transition code in this oracle. A flow change expires both observations.
function successors([keeper, pending, water, bea, ren]) {
  const flip = side => side === 'E' ? 'W' : 'E'
  return [
    [keeper, pending, flip(water), null, null],
    pending ? [pending, null, water, bea, ren] : [keeper, flip(keeper), water, bea, ren],
    ...[true,false].flatMap(v => [[keeper,pending,water,v,ren],[keeper,pending,water,bea,v]])
  ]
}

async function sweep(openFile, seed, dir) {
  let layer = new Set([JSON.stringify(['E',null,'E',null,null])])
  const counts = []
  let cases = 0
  const marks = [null,true,false]
  for (let rev=0; rev<=6; rev++) {
    counts.push(layer.size)
    for (const keeper of ['E','W']) for (const pending of [null,keeper==='E'?'W':'E'])
    for (const water of ['E','W']) for (const Bea of marks) for (const Ren of marks) {
      const desk = {rev,keeper,pending,water,accounts:{Ren,Bea}}
      const data = {...seed, tick:10, desk}
      const dest = join(dir, 'probe')
      const load = () => openFile({id:'case-'+cases,checkpoint:structuredClone(data)})
      if (layer.has(JSON.stringify([keeper,pending,water,Bea,Ren]))) {
        validate(data)
        // The full sweep also creates every accepted SQLite save. The
        // ordinary check exercises storage on the HTML and JSON round trips.
        if (process.argv.includes('--sqlite')) {
          importWorld(dest, data)
          assert.deepEqual(checkpoint(dest), data)
          rmSync(dest, {recursive:true})
        }
        assert.deepEqual((await load()).world.checkpoint(), data)
      } else {
        assert.throws(() => importWorld(dest,data), /Invalid RIVER checkpoint/)
        assert.equal(existsSync(dest),false)
        await assert.rejects(load, /Invalid RIVER checkpoint/)
      }
      cases++
    }
    layer = new Set([...layer].flatMap(x => successors(JSON.parse(x))).map(v => JSON.stringify(v)))
  }
  assert.equal(cases,504)
  assert.deepEqual(counts,[1,6,20,38,55,68,72])
  console.log('River desk, native and portable, 260 reachable and 244 rejected.')
}

const work = mkdtempSync(join(tmpdir(),'mojulo-harbour-'))
try {
  const {runtime,seed,web,desktop,bundle,player} = buildHarbour(join(work,'export'), work)
  assert.deepEqual(readFileSync(join(web,'index.html')),readFileSync(join(desktop,'game.html')))
  const {openFile} = await import(pathToFileURL(join(runtime,'world/browser/runtime.mjs')))
  const {world} = await openFile({id:'opening',checkpoint:structuredClone(seed)})
  const act = (w,key) => w.act(options(w)[key][1])
  await assert.rejects(act(world,'walk-tower'),/Requires signals/)
  assert.deepEqual(world.checkpoint(),seed)
  for (const key of ['learn-signals','walk-tower','learn-dispatch','walk-desk','offer']) await act(world,key)
  const pending = world.checkpoint()
  if (process.execArgv.includes('--experimental-vm-modules')) await offline(player,pending)
  assert.equal(pending.tick,5)
  assert.deepEqual(pending.desk,{rev:1,keeper:'E',pending:'W',water:'E',accounts:{Bea:null,Ren:null}})
  const restored = [JSON.stringify(pending),standalone(bundle,pending)].map((text,i)=>{
    const dest = join(work,'return-'+i)
    const w = importWorld(dest,text)
    const state = () => checkpoint(dest)
    assert.deepEqual(state(),pending)
    return {step:key=>w.act(options({current:w.current,checkpoint:state})[key][1]),state}
  })
  for (const key of ['accept','report','turn','walk-tower','walk-desk']) {
    await act(world,key)
    for (const w of restored) {
      w.step(key)
      assert.deepEqual(w.state(),world.checkpoint())
    }
    const {keeper,water,accounts} = world.checkpoint().desk
    assert.equal(keeper,'W')
    assert.equal(water,['accept','report'].includes(key)?'E':'W')
    assert.equal(accounts.Ren,key==='report'?true:null)
  }
  assert.equal(world.current.gas,14)
  for (const desk of [{...pending.desk,keeper:'W',pending:null},{...pending.desk,extra:0},
    {...pending.desk,accounts:{...pending.desk.accounts,extra:true}}]) {
    const data={...pending,desk}
    assert.throws(()=>importWorld(join(work,'invalid'),data),/Invalid RIVER checkpoint/)
    await assert.rejects(openFile({id:'invalid',checkpoint:data}),/Invalid RIVER checkpoint/)
  }
  console.log('Harbour JSON and playable HTML return to native at turn 5 and agree through turn 10.')
  await sweep(openFile, pending, work)
} finally {
  rmSync(work,{recursive:true,force:true})
}
