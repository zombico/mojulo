// One save across the earlier phase boundaries, including a real portable
// player build, the browser runtime in memory and a returned SQLite save.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {inheritanceWorld,wharfWorld,createWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'

const root=mkdtempSync(join(tmpdir(),'mojulo-core-'))
try{
  const d=inheritanceWorld()
  d.time={sun:{phases:['Dawn','Day'],every:3},moons:{},wake:{},duties:{}}
  d.inquiries={Watch:{at:'Mill',read:'phase:Sun'}}
  d.attention={Bea:{budget:1,price:1,fresh:3,uses:[{to:'Harbour',deadline:12,value:6}],
    priors:{Watch:{Dawn:0.5,Day:0.5}}}}
  d.laws.push({at:'Harbour',on:'enter',requires:'believes:Bea:Watch:Dawn'})
  d.embodiment={bodies:wharfWorld().embodiment.bodies,initial:{Iva:'Full',Ren:'Full',Bea:'OneHand'},
    controls:[{at:'Mill',op:'work',distance:.55,hands:2,skill:null}]}
  const dir=join(root,'mill'),native=createWorld(dir,d)
  native.act({op:'spin',limit:1})
  assert.equal(native.current.context.cosmos.objects.at(-1).maker,'Iva')
  d.inhabitants.Iva.at='Harbour'
  native.edit(d)
  assert.throws(()=>native.act({op:'walk',to:'Harbour'}))
  const build=join(root,'static')
  execFileSync(process.execPath,[fileURLToPath(new URL('./browser/build.mjs',import.meta.url)),build])
  const browser=await import(pathToFileURL(join(build,'world/browser/runtime.mjs')))
  // Force the file player's volatile storage path for a deterministic test.
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Offline')}})
  const {world:player}=await browser.openFile({id:'core',checkpoint:checkpoint(dir)})
  assert.deepEqual(player.current,native.current)
  assert.equal(player.perspective('Bea').question,'Watch')
  for(const action of [{op:'attend',who:'Bea'},{op:'fit',who:'Bea',body:'Full'},{op:'spin',limit:2}]){
    assert.deepEqual(await player.act(action),native.act(action))
  }
  assert.equal(player.current.context.time.clocks.Sun.phase,'Day')
  assert.equal(player.current.context.cosmos.stock.Ren,2)
  assert.equal(player.perspective('Bea').kar.spent,1)
  assert.equal(player.current.context.cosmos.objects.at(-1).generation,2)
  const returned=importWorld(join(root,'returned'),player.checkpoint())
  assert.deepEqual(returned.current,player.current)
  assert.deepEqual(returned.act({op:'walk',to:'Harbour'}),native.act({op:'walk',to:'Harbour'}))
  console.log('PASS shared time, evidence, physical gates, production, browser and native return')
}finally{rmSync(root,{recursive:true,force:true})}
