import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [, , runtime, out]=process.argv
const api=await import(pathToFileURL(join(runtime,'index.mjs')))
const w=api.openWorld(join(out,'named','crossing'))
const [gem]=api.bakeLight(w.constitution)
const cca=api.crossing(gem)
const input=w.current.context.crossing
const before=JSON.parse(readFileSync(join(out,'start.log'),'utf8')).state.context.crossing
const scene=cca.manifest(before.span,before.shift)
scene.mute=before.mute
const lamp=scene.plan.middle*2
const active=()=>cca.witness(scene,scene.plan.lights[lamp]).lamps.find(x=>x.slot===lamp).active
assert.equal(active(),false)
const change=cca.bifrost(scene,input)
assert.equal(change.s.mode,'uniform')
assert.equal(change.s.bytes,0)
assert.equal(active(),true)
const game=api.createWorld(join(out,'shrine'),api.shrineWorld())
const views=[]
for(const angle of [0,0,22])views.push((await game.render({format:'view',angle})).frame.light.mode)
assert.deepEqual(views,['initiate','preserve','view'])
console.log(JSON.stringify({views,change:change.s.mode,geometryBytes:change.s.bytes,active:active()}))
