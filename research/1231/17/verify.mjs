// Exercise the browser's own saved file with the installed native importer.
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
const dir=resolve(process.argv[2]),out=resolve(process.argv[3])
const read=name=>readFileSync(join(out,name),'utf8')
const load=n=>import(pathToFileURL(join(dir,'studio/node_modules/@mojulo/world-runtime',n)))
const api=await load('index.mjs')
const {addMotion}=await load('world/motion/bake.mjs')
const {validateCharacter}=await load('world/character.mjs')
const {stageView}=await load('world/render/stage.mjs')
const {checkpoint}=await load('world/host.mjs')
const motion=JSON.parse(readFileSync(join(dir,'motion.json')))
const html=read('saved.html')
const data=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
const receipts=JSON.parse(read('native.json'))
const {stages}=data.bundle,asset=stages[receipts.stage]
const temp=mkdtempSync(join(tmpdir(),'stage-roundtrip-'))
try{
  const path=join(temp,'world')
  const w=api.importWorld(path,html)
  const {definition}=checkpoint(path)
  const pin=definition.recipes.Quay.performer
  assert.deepEqual(pin,api.performerPin(motion.actors[0],'signals'))
  assert.deepEqual(w.current,api.openWorld(join(out,'native')).current)
  assert.equal(w.current.gas,23)
  assert.deepEqual(w.current.context.skills,['signals'])
  const sample=()=>stageView(w.current,w.revision,{},asset,{}).record.sample
  assert.deepEqual(sample(),receipts.trained)
  w.act({op:'wait'})
  assert.equal(sample().index,8)
  assert.throws(()=>validateCharacter({definition,character:{}}),/already has a layered/)
  const changed=structuredClone(motion)
  changed.actors[0].frames[0].tip[1]+=.1
  assert.throws(()=>addMotion(stages,definition,changed),/Invalid stage motion/)
  changed.actors[0].body.parts[0].index='AAAAAA=='
  definition.recipes.Quay.performer=api.performerPin(changed.actors[0],'signals')
  assert.throws(()=>addMotion(stages,definition,changed),/Invalid layered mesh/)
  console.log('Returned HTML, continuation, identity and resource controls passed',hash('sha256',html))
}finally{rmSync(temp,{recursive:true,force:true})}
