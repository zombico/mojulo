import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {hash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]),out=resolve(process.argv[3])
const read=n=>readFileSync(join(dir,n))
const load=n=>import(pathToFileURL(join(dir,'studio/node_modules/@mojulo/world-runtime',n)))
const api=await load('index.mjs')
const {performerPin}=api
const {stageView}=await load('world/render/stage.mjs')
const {checkpoint}=await load('world/host.mjs')
const {reviewStage}=await load('world/stage-review.mjs')
mkdirSync(out)
const sources=JSON.parse(read('sources.json'))
assert.equal(hash('sha256',read('room.json')),sources.recipe)
const motion=JSON.parse(read('motion.json'))
const actor=motion.actors[0],at=motion.region,initial=JSON.parse(read('room.json'))
assert.equal(actor.body.source,'sha256:'+sources.manifest)
const before=reviewStage(initial)
assert(before.findings.some(f=>f.code==='wall'))
// Keep all of the creator's objects. Change only the press scale and location.
const room=structuredClone(initial)
Object.assign(room.props.find(p=>p.kind==='press'),{at:[5.01,4.64],scale:.42})
const after=reviewStage(room)
console.log('fit',after.findings)
assert(!after.findings.some(f=>['bounds-overlap','ceiling','wall'].includes(f.code)))
const def=api.harbourWorld()
def.time={sun:{phases:['day','dusk'],every:12},moons:{},duties:{},wake:{}}
const {pin}=api.previewRecipe(def,at,{ref:sources.room,manifest:room})
const performer=performerPin(actor,'signals')
def.recipes={[at]:{...pin,performer}}
const path=join(out,'native')
const w=api.createWorld(path,def)
assert.equal(w.current.gas,24)
assert.deepEqual(w.current.context.recipe.performer,performer)
const walk={op:'walk',to:'Tower'},learn={op:'learn',from:'Ren',skill:'signals'}
assert.throws(()=>w.act(walk),/signals/)
assert.equal(w.current.tick,0)
assert.throws(()=>api.exportHTML(path),/Reattach/)
const file=join(out,'player.html')
api.exportHTMLFile(path,file,{stageMotion:motion,goldenDefaults:true})
const html=readFileSync(file,'utf8')
const payload=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
const asset=payload.bundle.stages[pin.digest]
console.log('player',Buffer.byteLength(html),asset.lighting,asset.motion)
const project=g=>stageView(g.current,g.revision,{},asset,{}).record.sample
const start=project(w)
const cold=api.importWorld(join(out,'control'),html)
cold.act({op:'wait'})
assert.equal(project(cold).index,0)
assert.deepEqual(cold.current.context.skills,[])
w.act(learn)
const trained=project(w)
assert.equal(trained.index,4)
assert.equal(w.current.gas,23)
assert.deepEqual(w.current.context.skills,['signals'])
const fresh=api.openWorld(path)
assert.deepEqual(project(fresh),trained)
const again=api.importWorld(join(out,'copy'),checkpoint(path))
assert.deepEqual(again.current,w.current)
assert.deepEqual(project(again),trained)
const broken=structuredClone(w.current)
broken.context.recipe.performer.ref='replacement'
assert.throws(()=>stageView(broken,0,{},asset,{}),/Stale stage performer/)
const missing=structuredClone(def)
missing.recipes[at].performer.skill='absent'
assert.throws(()=>api.constitute(missing),/Invalid stage performer/)
const next=again.act(walk)
assert.equal(next.at,'Tower')
again.act({op:'walk',to:at})
assert.equal(project(again).index,12)
assert.deepEqual(again.current.context.recipe.performer,performer)
const result={version:api.version,sources,before:before.findings,after:after.findings,stage:pin.digest,
  bytes:Buffer.byteLength(html),lighting:asset.lighting,start,trained,returned:project(again)}
writeFileSync(join(out,'native.json'),JSON.stringify(result,null,2)+'\n')
console.log('Native controls passed')
