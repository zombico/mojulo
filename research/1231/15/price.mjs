// Warm CPU costs on a decoded single room. Static packing requires an extra
// decode and encode. Shared rooms already have both in their normal path.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {planLighting,goldenDefaults} from '../../../world/golden.mjs'
import {reviewStage} from '../../../world/stage-review.mjs'
import {cases} from '../14/cases.mjs'
const dir=process.argv[2]
const page=readFileSync(join(dir,'static','plain.html'),'utf8')
const policy=goldenDefaults(true)
const ms=(n,fn)=>{
  fn()
  const values=[]
  for(let i=0;i<n;i++){
    const start=performance.now()
    fn()
    values.push(performance.now()-start)
  }
  return +values.sort((a,b)=>a-b)[n>>1].toFixed(3)
}
const review=reviewStage(cases.control)
const select=()=>planLighting(page,policy,review)
assert.equal(select().rule.selected,'compact')
const packed=gzipSync(page,{level:5}).toString('base64')
const staticMs=ms(7,()=>{
  const text=gunzipSync(Buffer.from(packed,'base64')).toString()
  hash('sha256',text)
  const p=planLighting(text,policy,reviewStage(cases.control))
  gzipSync(p.page,{level:5}).toString('base64')
  hash('sha256',p.page)
})
const measure={staticMs,planMs:ms(31,select),reviewPlanMs:ms(31,()=>planLighting(page,policy,reviewStage(cases.control))),
  overflowReviewMs:ms(31,()=>planLighting(page,policy,reviewStage(cases.excess)))}
console.log(measure)
writeFileSync(join(dir,'price.json'),JSON.stringify(measure,null,2))
