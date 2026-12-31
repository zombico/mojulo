import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {hash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {goldenDefaults,planMotion,presentationGate} from '../../../world/golden.mjs'

const dir=process.argv[2]
const data=file=>JSON.parse(readFileSync(join(dir,file),'utf8').split('id="payload">')[1].split('</script>')[0])
const {bundle,checkpoint}=data('base/player.html')
const assets=Object.values(bundle.stages)
const page=gunzipSync(Buffer.from(assets[0].body.gzip,'base64')).toString()
const rules=goldenDefaults(true)
assert.equal(goldenDefaults(),null)
assert.equal(goldenDefaults(false),null)
for(const value of [0,'auto',[],{minShared:0},{minShared:1.5},{shareLights:1},{drift:2}]){
  assert.throws(()=>goldenDefaults(value),/Invalid Golden/)
}
const plan=planMotion(page,6,rules)
assert.equal(plan.rule.share,true)
assert.equal(plan.rule.possible,5)
assert.equal(planMotion(page,6,goldenDefaults({minShared:5})).rule.share,true)
assert.equal(planMotion(plan.page,6,rules).rule.share,false)
assert.deepEqual(goldenDefaults({shareLights:false}),{shareLights:false,minShared:1})
for(const [source,stride,policy] of [
  [page,1,rules],[page,6,goldenDefaults({minShared:6})],
  [page+page,6,rules],[page.replaceAll('renderer.setAnimationLoop','other'),6,rules],
  [page.replaceAll('if (__mojPaused)', 'if (unknown)'),6,rules],
  [page.replaceAll('if (walkOn) stepWalk(dt);','if (walkOn) stepWalk(dt); drawSecondView();'),6,rules]
]){
  const test=planMotion(source,stride,policy)
  assert.equal(test.rule.share,false)
  assert.equal(test.page,source)
}
const pending=new Map()
let counter=0
const schedule=cb=>{pending.set(++counter,cb);return counter}
const gate=presentationGate(schedule,id=>pending.delete(id))
let pose=0,frames=[]
const advance=()=>pose++,draw=()=>frames.push(pose)
gate.frame(draw)
const shared=gate.next(advance,draw)
const old=pending.get(counter)
assert.throws(()=>gate.next(advance,draw),/Overlapping/)
gate.frame(draw)
assert.equal(await shared,true)
assert.equal(pending.size,0)
old()
const own=gate.next(advance,draw)
pending.get(counter)()
assert.equal(await own,false)
gate.frame(draw)
assert.deepEqual(frames,[0,1,2,2])
const failed=gate.next(()=>{throw Error('Unusable pose')},draw)
gate.frame(draw)
await assert.rejects(failed,/Unusable pose/)
assert.equal(pose,2)
console.log('PASS reviewed loop, threshold, disabled, unknown, second camera, direct fallback and single consumption')
const fixture=data('final/player.html')
const body=Object.values(fixture.bundle.stages)[0].body
assert.equal(hash('sha256',gunzipSync(Buffer.from(body.gzip,'base64'))),body.sha)
assert.deepEqual(fixture.checkpoint,checkpoint)
for(const a of Object.values(fixture.bundle.stages)){
  assert.equal(a.motion.sha,body.sha)
  assert.equal(a.matter.sha,body.sha)
  assert.equal(a.defaults.source,body.sha)
  assert.equal(a.defaults.share,true)
  assert.equal(a.defaults.loop,plan.rule.loop)
}
console.log('PASS identical initial world and binding across all lamp choices')
// Isolate the authoring decision. The page is already decoded and warm.
// Excludes stage compilation, gzip, player packaging, upload and runtime.
const ms=[]
for(let i=0;i<25;i++){
  const start=performance.now()
  const result=planMotion(page,6,rules)
  ms.push(performance.now()-start)
  assert.deepEqual(result.rule,plan.rule)
}
console.log('25 warm plans, median ms',ms.sort((a,b)=>a-b)[12])
