import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,openWorld,harbourWorld,bindRecipe,previewRecipe} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {verifyPortable} from '../../../world/recipes.mjs'
import {importWorld} from '../../../world/restore.mjs'
import harbour from '../../../world/harbour-recipe.json' with {type:'json'}
import {parseBookCard} from '../../../control/lib/graph/views/recipe-book/cards.js'
import {resolveStudy,study as readStudy} from '../../../control/lib/prime-world/study.mjs'
import {creativeStarts,continuation} from '../../../control/lib/mcp/creative-starts.js'
import {STARTS,startSkill,readCard} from '../../../control/scripts/plugin-skills.mjs'
import {cliTree} from '../../../control/scripts/plugin-cli.mjs'

const book=new URL('../../../control/book/',import.meta.url)
process.env.MOJULO_BUNDLED_BOOK=book.pathname
process.env.MOJULO_COOKBOOK='off'
const entries=JSON.parse(readFileSync(new URL('manifest.json',book))).entries
const seen=new Set()
for(const {chapter,dir,type} of entries){
  const {id}=parseBookCard(new URL('chapters/'+chapter+'/'+dir+'/card.md',book))
  const row=await readStudy({id:'bundled:'+chapter+':'+id})
  assert.equal(row.data!==null,['recipe','garment','outfit'].includes(type))
  seen.add(row.id)
}
assert.equal(seen.size,entries.length)
console.log('PASS',seen.size,'unique bundled studies')
const cli=cliTree('9.9.9')
assert.deepEqual(STARTS.map(x=>x.name).sort(),Object.keys(creativeStarts).sort())
for(const start of STARTS){
  const [entry,,guide]=creativeStarts[start.name]
  const file='plugins/mojulo/skills/'+start.name+'/SKILL.md'
  const skill=startSkill(start)
  assert.equal(skill,readFileSync(new URL('../../../'+file,import.meta.url),'utf8'))
  assert.equal(entry,readCard(start.cards[0]).entry)
  for(const prompt of [cli[file],skill]){
    for(const text of [continuation,guide,...start.steps,...start.cards.map(id=>readCard(id).body)])assert(prompt.includes(text))
  }
  assert(!cli[file].includes('ToolSearch'))
}
const root=mkdtempSync(join(tmpdir(),'study-world-'))
try{
  const save=join(root,'test')
  const w=createWorld(save,harbourWorld())
  const row={ref:'sk_watch',manifest:harbour,title:'Harbour'}
  const study=async extras=>resolveStudy({op:'previewStudy',ref:'test',region:'Quay',change:{
    concept:'Retain a landmark on the far side',proof:'Check height from the Quay',sources:['sketch:sk_watch'],...extras}},async()=>row)
  const picture=async world=>(await world.render()).svg.match(/base64,([^"]+)/)[1]
  const before=structuredClone(row)
  const direct=await study({mode:'direct'})
  bindRecipe(w,'Quay',direct.source,direct.digest)
  w.act({op:'learn',from:'Ren',skill:'signals'})
  const prior=checkpoint(save),first=await picture(w)
  const change=await study({mode:'revise',edits:[{path:'/blocks/3/size/2',value:6}]})
  assert.deepEqual(row,before)
  bindRecipe(w,'Quay',change.source,change.digest)
  const after=checkpoint(save)
  assert.deepEqual(after,{...prior,definition:after.definition,authorRevision:2})
  row.manifest=null
  const next=await picture(openWorld(save))
  assert.notEqual(next,first)
  assert.equal(await picture(importWorld(join(root,'later'),after)),next)
  assert.equal(await picture(importWorld(join(root,'earlier'),prior)),first)
  await verifyPortable(after.definition)
  const broken=structuredClone(after)
  broken.definition.recipes.Quay.study.concept='Another intention'
  await assert.rejects(verifyPortable(broken.definition),/Study digest/)
  assert.throws(()=>importWorld(join(root,'bad'),broken),/Study digest/)
  const plain=previewRecipe(w.constitution,'Quay',before)
  bindRecipe(w,'Quay',before,plain.pin.digest)
  assert.equal(checkpoint(save).definition.recipes.Quay.study,undefined)
  console.log('PASS six generated starts on two surfaces, detached revision, history, changed raster, portable replay and tamper refusal')
}finally{rmSync(root,{recursive:true,force:true})}
