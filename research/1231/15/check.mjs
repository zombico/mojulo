import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {goldenDefaults,planLighting} from '../../../world/golden.mjs'
import {reviewStage} from '../../../world/stage-review.mjs'
import {room,camera} from './scene.mjs'
import {cases} from '../14/cases.mjs'
const review=reviewStage(room,{camera}),policy=goldenDefaults(true)
assert.deepEqual(review.findings,[{code:'framing',object:'seal'}])
assert.equal(review.objects.length,5)
assert.deepEqual(review.resources,{capacity:4,lamps:2,live:[1,0],outside:[]})
for(const lamps of [null,1,{},'force',true])assert.throws(()=>goldenDefaults({lamps}),/Invalid Golden/)
assert.deepEqual(goldenDefaults({shareLights:false}),{shareLights:false,minShared:1})
const text=(...names)=>readFileSync(join(...names),'utf8')
const dir=process.argv[2]
if(dir){
  // Use the actual control page produced by 14 or the static test.
  const path=existsSync(join(dir,'control-stage.html'))?'control-stage.html':'plain.html'
  const source=text(dir,path)
  const a=planLighting(source,policy,review)
  assert.equal(a.rule.selected,'compact')
  assert(a.page.includes('K = 2;'))
  assert(a.page.includes('lastPick < 0 && t - lastPick > 250'))
  assert.equal(a.page.replace('lastPick < 0 && t - lastPick > 250','t - lastPick > 250')
    .replace('K = 2;','K = Math.max(1, F.live);')===source,true)
  const b=planLighting(source,goldenDefaults({lamps:'schedule'}),review)
  assert.equal(b.rule.width,4)
  const omit=(s,r=review,o=policy)=>{
    const p=planLighting(s,o,r)
    assert.equal(p.rule.selected,'original')
    assert(p.page===s)
  }
  omit(source,review,null)
  omit(source,review,goldenDefaults({lamps:'retain'}))
  omit(source,{status:'unknown'})
  omit(source,reviewStage(cases.excess))
  omit(source+source)
  omit(a.page)
  omit(source.replace('t - lastPick > 250','t - lastPick > 50'))
  omit(source.replace('  const F = {','  const F = !{'))
  omit(source.replace('"live":true','"live":false'))
  omit(source.replace('"live":4','"live":3'))
}
console.log('PASS 15 · room state, tunable policy'+(dir?', shader guard, overflow and fallback':''))
// Portable checks on committed observations. Regenerate with analyze.py for
// the independent browser comparison, including all framebuffer bytes.
const results=JSON.parse(readFileSync(new URL('./results.json',import.meta.url)))
const {variants,views}=results
assert.deepEqual(results.room.review,review)
assert.equal(new Set(variants.reference.hashes).size>=6,true)
for(const [name,v] of Object.entries(variants)){
  const shared=name!=='reference',rank=name==='reference'||name==='retain'
  assert.equal(v.draws,v.renders*42)
  assert.equal(v.renders,shared?6:11)
  assert.equal(v.uploads,variants.reference.uploads)
  assert.equal(v.width,name==='auto'?2:4)
  assert.equal(v.movedRanks,rank?5:0)
  assert.equal(v.ranks,v.movedRanks+4)
  if(shared){
    assert.equal(v.differences.length,21)
    for(const delta of v.differences)assert.deepEqual(delta,[0,0])
  }
}
for(const [key,[before,after]] of Object.entries(views)){
  const evidence=results.static[key]
  assert.equal(evidence.raw===evidence.selected,key==='overflow')
  assert.equal(after.length,3)
  for(const [i,row] of after.entries()){
    assert.equal(row.sha,before[i].sha)
    assert.deepEqual(row.slots,before[i].slots)
  }
}
assert.notDeepEqual(views.overflow[1][0].slots,views.overflow[1][1].slots)
console.log('PASS 15 · recorded controls, motion, eye moves, relighting and shader widths')
