// Single-page export, no motion. Verify cache isolation in both directions.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {harbourWorld,previewRecipe} from '../../../world/index.mjs'
import {prepareStages,stageStats} from '../../../world/stage-node.mjs'
import {goldenDefaults} from '../../../world/golden.mjs'
import {cases} from '../14/cases.mjs'
const root=process.argv[2]
const summaries={}
for(const [name,manifest] of Object.entries({plain:cases.control,one:{...cases.control,lights:cases.control.lights.slice(0,1)},overflow:cases.excess})){
  const d=harbourWorld()
  const {pin}=previewRecipe(d,'Quay',{manifest,ref:'sk_15archive0'})
  d.recipes={Quay:pin}
  const exportStage=opts=>prepareStages(d,[],false,goldenDefaults(opts))[pin.digest]
  const raw=exportStage(false),picked=exportStage(true),again=exportStage(false)
  assert(raw.gzip===again.gzip&&raw.sha===again.sha)
  const widths={plain:2,one:1}
  if(name==='overflow'){
    assert.equal(picked.lighting.reason,'camera chooses live lamps')
    assert(picked.gzip===raw.gzip)
  }else{
    assert.equal(picked.lighting.width,widths[name])
    assert(picked.sha!==raw.sha)
  }
  for(const [end,a] of [['',raw],['-auto',picked]]){
    const page=gunzipSync(Buffer.from(a.gzip,'base64'))
    assert.equal(hash('sha256',page),a.sha)
    writeFileSync(join(root,name+end+'.html'),page)
  }
  console.log(name,picked.lighting.selected,stageStats())
  summaries[name]={raw:raw.sha,selected:picked.sha,rule:picked.lighting}
}
assert.deepEqual([stageStats().hits,stageStats().compiled],[6,3])
writeFileSync(join(root,'static.json'),JSON.stringify(summaries,null,2))
