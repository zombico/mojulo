// Build the same player with the four original pages. Check the refusal path
// using a changed UV, changed shading program and damaged source.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {shareMatter} from '../../../world/stage-matter.mjs'
import {stageGem} from '../../../world/render/stage.mjs'
import {bindLight} from '../../../world/light.mjs'
import {standalone} from '../../../world/browser/portable.mjs'
import {digest} from '../../../world/recipe-node.mjs'
import {stageEligible} from '../../../world/stage-node.mjs'
const dir=process.argv[2],read=name=>readFileSync(join(dir,name),'utf8')
const {bundle,checkpoint}=JSON.parse(read('demo.html').split('id="payload">')[1].split('</script>')[0])
const assets=Object.values(bundle.stages)
const pageData=page=>({sha:hash('sha256',page),gzip:gzipSync(page,{level:5}).toString('base64')})
assert.equal(assets.length,4)
for(const [i,asset] of assets.entries()){
  const pin=JSON.parse(read('pin'+i+'.json'))
  assert.ok(stageEligible(pin))
  assert.equal(digest(pin),asset.id)
  const control=pageData(read('ref'+i+'.html'))
  assert.equal(asset.sha,control.sha)
  assert.deepEqual(bindLight(asset.gem).route(['lamp']).jobs,['lamp','illumination','surfaces','image'])
  assert.equal(asset.matter.index,i)
  assert.equal(asset.matter.base,assets[0].id)
  delete asset.matter
  delete asset.body
  Object.assign(asset,{gem:stageGem(asset.id),...control})
}
const full=standalone(bundle,checkpoint)
writeFileSync(join(dir,'full.html'),full)
console.log('four-page control bytes',Buffer.byteLength(full))
const source=read('ref1.html')
const uv=source.replace(/"uv":"[A-Za-z0-9+/]/,s=>s.slice(0,-1)+(s.endsWith('A')?'B':'A'))
for(const [change,reason] of [[pageData(uv),/corner uv/],[pageData(source+'\n// shader change'),/renderer/],[{sha:'damaged'},/digest/]]){
  const copy=structuredClone(assets)
  Object.assign(copy[1],change)
  assert.throws(()=>shareMatter(copy),reason)
  assert.ok(copy.every(a=>a.gzip&&!a.matter))
}
const stats=shareMatter(assets)
assert.equal(stats.sharedVertices,6902)
assert.equal(stats.corners,18972)
console.log('PASS original sources, fallback retention, baked routes and indexed correspondence')
