import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {harbourWorld,previewRecipe} from '../../../world/index.mjs'
import {stageStats} from '../../../world/stage-node.mjs'
import {archive,bad,cases,camera} from './cases.mjs'
const dir=process.argv[2]
const read=name=>JSON.parse(readFileSync(join(dir,name+'.json')))
const {coldMs,history,plans}=read('predictions')
const d=harbourWorld()
const preview=(manifest,camera)=>previewRecipe(d,'Quay',{ref:'sk_9jqmxmp62e',manifest},{camera})
for(const [name,m] of Object.entries({...archive,bad}))assert.deepEqual(preview(m).review,history[name])
const rows={}
let samples=0
for(const [name,m] of Object.entries(cases)){
  const {pin,review,spawn,previewMs}=plans[name]
  assert.deepEqual(preview(m,camera),{pin,review,status:'unbound',region:'Quay'})
  assert.deepEqual(preview(m).review,spawn)
  const compiled=read(name),view=read(name+'-view')
  const {wallX,pressX,prepareMs,capacity,surfaces,lights}=compiled
  assert.deepEqual(view.errors,[])
  assert.equal(capacity,review.resources.capacity)
  assert(Math.abs(wallX-5.75)<.001)
  if(pressX!==null)assert(Math.abs(pressX-review.objects[1].max[0])<.001)
  for(const k of ['pos','target','vfov'])assert.deepEqual(compiled.camera[k],spawn.camera[k])
  const observations={}
  for(const [k,r] of Object.entries({spawn,review})){
    const {w,h,eye,hits,on}=view[k]
    assert.deepEqual([w,h],[r.camera.width,r.camera.height])
    assert(eye.every((n,i)=>Math.abs(n-r.camera.pos[i])<1e-5))
    assert.deepEqual(on,r.resources.live)
    assert.equal(hits.length,3)
    const points=hits.map(({x,y,id,group,rgba},i)=>{
      const o=r.objects[i]
      assert.deepEqual([id,x,y,group],[o.id,o.sample.x,o.sample.y,'stage:prop:'+o.sample.hit])
      samples++
      return [x,y,o.sample.hit,...rgba.slice(0,3)]
    })
    observations[k]={on,points}
  }
  if(name==='kit')assert(surfaces.every(s=>s.tiles.includes('value:slate')))
  if(name==='palette')assert.equal(new Set(lights[0].key).size,1)
  if(name==='control')assert.equal(new Set(lights[0].key).size,3)
  if(name==='reach')assert(lights.every(l=>l.radius===.32))
  assert.equal(view.changed>0,name!=='control')
  rows[name]={digest:pin.digest,previewMs,prepareMs,wallX,pressX,findings:review.findings,
    key:lights[0].key,tiles:surfaces.map(s=>s.tiles),changed:view.changed,...observations}
}
assert.equal(stageStats().compiled,0)
assert.equal(samples,42)
const median=key=>Object.values(rows).map(r=>r[key]).sort((a,b)=>a-b)[3]
const result={coldMs,medianWarmMs:median('previewMs'),medianPrepareMs:median('prepareMs'),samples,rows}
writeFileSync(join(dir,'results.json'),JSON.stringify(result,null,2)+'\n')
console.log(samples,result.medianWarmMs,result.medianPrepareMs)
