// Modified Mojulo research sources, 29 December 2026. See README.md for provenance.
// This is a fixture replay for trusted builds only. It is not an import path for player data.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {standalone} from '../../../world/browser/portable.mjs'
import {groundfall15} from './origin/steps.mjs'
import {afterCrossing,atRest,onShell} from './origin/carry.mjs'
import {replay04} from './origin/passage.mjs'
import {family,anatomy} from './origin/inherit.mjs'
const read = filename=>JSON.parse(readFileSync(new URL('./fixtures/'+filename,import.meta.url),'utf8'))
const {observations,machine}=read('readings.json')
const practice=read('Mixed-Crossings.json')
const route=read('Homecoming.json')
const xeno=read('roundtrip.json')
const look=read('Converted.json')
const copy=x=>JSON.parse(JSON.stringify(x))
assert.equal(practice.format,'1228c.character.03')
assert.equal(route.format,'1228c.character.04')
assert.equal(xeno.format,'1228c.xeno08.1')
assert.equal(look.schema,'1228c.character.05C')
let record=null
for(const event of practice.scene.seq[0])record=copy(afterCrossing(record,observations[event]))
assert.deepEqual(record,machine)
assert.equal(onShell(record,3.7,3).legs.length,6)
assert.deepEqual(atRest(record,3.7),atRest(copy(record),3.7))
const states=replay04(route.events,observations)
const end=states.at(-1), prior=states.at(-2)
assert.equal(end.serial,route.serial)
assert.equal(end.runs,36)
assert.equal(prior.who,3)
assert.equal(end.who,0)
assert.equal(end.job,prior.job)
assert.deepEqual(end.marks,prior.marks)
assert.throws(()=>replay04([{who:0,job:0,n:0}],observations))
const traits=f=>anatomy(family(f.environment,f.seed,f.generation).winner.g)
assert.deepEqual(traits(xeno),traits(copy(xeno)))
assert.notDeepEqual(traits(xeno),traits({...xeno,environment:xeno.environment.map((v,i)=>i===3?.05:v)}))
assert.equal(look.wardrobe.length,3)
assert.equal(look.art.length,3)
const gait=groundfall15({steps:2,t:5.7})
assert.ok(Math.abs(gait.hit-5.7)<1e-10)
assert.ok(Math.abs(gait.duration-7.45)<1e-10)
console.log('Practice replay, shell transfer, custody, Xeno and two steps passed.')

// Exercise the actual 1228e file serializer without touching the world schema.
// Explicit test assignment only. Never identify an inhabitant by matching two display names.
const props={revision:1,bindings:[{resident:'Ren',practice:record}],catalog:{route,xeno,look}}
const payload=html=>JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
function attach(bundle,checkpoint,pack){
 assert.ok(!Object.hasOwn(bundle,'characterStudy'))
 const keys=new Set()
 for(const {resident} of pack.bindings){
  assert.ok(Object.hasOwn(checkpoint.definition.inhabitants,resident),'missing resident')
  assert.ok(!keys.has(resident),'duplicate resident')
  keys.add(resident)
 }
 return standalone({...bundle,characterStudy:pack},checkpoint)
}
const [file,out]=process.argv.slice(2)
if(file){
 const {bundle,checkpoint}=payload(readFileSync(file,'utf8'))
 const original=copy({bundle,checkpoint})
 assert.throws(()=>attach(bundle,checkpoint,{bindings:[{resident:'__missing__'}]}),/missing resident/)
 assert.throws(()=>attach(bundle,checkpoint,{bindings:[...props.bindings,...props.bindings]}),/duplicate resident/)
 const html=attach(bundle,checkpoint,props)
 const saved=payload(html)
 assert.deepEqual(original,{bundle,checkpoint})
 assert.deepEqual(saved.checkpoint,checkpoint)
 assert.deepEqual(saved.bundle.characterStudy,props)
 const again=payload(standalone(saved.bundle,saved.checkpoint))
 assert.deepEqual(again.bundle.characterStudy,props)
 if(out)writeFileSync(out,html,{flag:'wx'})
 console.log('Harbour package preserved. The checkpoint is unchanged.')
}
