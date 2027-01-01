import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {hash} from 'node:crypto'
import {exportHTMLFile} from '../../../world/standalone.mjs'
import {stageStats} from '../../../world/stage-node.mjs'
import {moves,position} from './scene.mjs'
const [dir,input]=process.argv.slice(2)
const stageMotion=position(JSON.parse(readFileSync(input)))
function unpack(file){
  const {bundle,checkpoint}=JSON.parse(readFileSync(file,'utf8').split('id="payload">')[1].split('</script>')[0])
  const assets=Object.values(bundle.stages),a=assets.find(a=>a.body)
  const page=gunzipSync(Buffer.from(a.body.gzip,'base64')).toString()
  assert.equal(hash('sha256',page),a.body.sha)
  for(const v of assets){
    assert.equal(v.motion.sha,a.body.sha)
    assert.equal(v.matter.sha,a.body.sha)
    assert.deepEqual(v.lighting,a.lighting)
  }
  return {checkpoint,a,page}
}
const base=unpack(join(dir,'base','player.html'))
const results={}
for(const [name,goldenDefaults] of [['direct',false],['auto',true],['schedule',{lamps:'schedule'}],['retain',{lamps:'retain'}]]){
  const root=join(dir,name)
  mkdirSync(root)
  const file=join(root,'player.html')
  const start=performance.now()
  exportHTMLFile(join(dir,'world'),file,{stageMotion,stageMoves:moves,stageMatter:true,goldenDefaults})
  const ms=performance.now()-start
  const {a,page,checkpoint}=unpack(file)
  assert.deepEqual(checkpoint,base.checkpoint)
  assert.deepEqual(a.choices,base.a.choices)
  assert.deepEqual(a.props,base.a.props)
  if(!goldenDefaults)assert.equal(hash('sha256',page),base.a.body.sha)
  else assert(a.defaults.share)
  const summary={ms:+ms.toFixed(2),stats:stageStats(),bytes:readFileSync(file).length,
    sha:a.body.sha,lighting:a.lighting,share:a.defaults?.share??false}
  console.log(name,summary)
  results[name]=summary
  writeFileSync(join(root,'stage.html'),page)
}
writeFileSync(join(dir,'exports.json'),JSON.stringify(results,null,2))
