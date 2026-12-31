import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import fixture from '../03/chamber.json' with {type:'json'}

const [root,out]=process.argv.slice(2).map(p=>resolve(p))
const load=p=>import(pathToFileURL(join(root,'world',p+'.mjs')))
const {createWorld,harbourWorld,bindRecipe,previewRecipe,openWorld}=await load('index')
const {exportHTML}=await load('standalone')
const compiler=await load('stage-node')
const dir=join(out,'game')
function tick(name){writeFileSync(join(out,'phase'),name)}
async function measure(name,fn){
  tick(name)
  const start=performance.now(),v=await fn()
  const row={name,ms:Math.round(performance.now()-start),...v,...compiler.stageStats?.()}
  console.log(JSON.stringify(row))
  return row
}
const stageMotion=JSON.parse(readFileSync(join(out,'../motion.json')))
const stageMoves=[{at:[5,4.6,2.4]},{cast:'authored'},{cast:'authored',color:'#428fff'}]
  .map(edit=>({region:'Quay',index:0,...edit}))
let game
function bind(manifest){
  const row={ref:'lantern',manifest}
  bindRecipe(game,'Quay',row,previewRecipe(game.constitution,'Quay',row).pin.digest)
  return {revision:game.revision}
}
await measure('create',()=>{
  const definition=harbourWorld()
  for(const id of ['Ira','Tavi'])definition.inhabitants[id]={at:'Quay',has:[]}
  definition.time={sun:{phases:['day','dusk'],every:12},moons:{},duties:{},wake:{}}
  game=createWorld(dir,definition)
  return bind(fixture)
})
async function view(){
  const {frame:{stage,light}}=await game.render({format:'view'})
  const sha=hash('sha256',gunzipSync(Buffer.from(stage.gzip,'base64')))
  assert.equal(stage.sha,sha)
  assert.equal(game.current.gas,24)
  assert.equal(game.current.tick,0)
  return {mode:light.mode,sha}
}
const first=await measure('view',view)
assert.equal((await measure('repeatView',view)).sha,first.sha)
async function build(name){
  let html
  await measure(name,()=>{
    html=exportHTML(dir,{stageMoves,goldenDefaults:true,stageMotion})
    return {bytes:Buffer.byteLength(html)}
  })
  await measure(name+'Write',()=>writeFileSync(join(out,name+'.html'),html,{flag:'wx'}))
  const data=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
  delete data.id
  const assets=Object.values(data.bundle.stages)
  assert.equal(assets.length,4)
  assert(assets.every(a=>a.defaults.share&&a.motion.sha===assets[0].body.sha))
  delete assets[0].body.stats.compileMs
  return hash('sha256',JSON.stringify(data))
}
const original=await build('export')
assert.equal(await build('repeatExport'),original)
const changed=structuredClone(fixture)
changed.lights[0].intensity=2.3
await measure('edit',()=>bind(changed))
const after=await measure('revisedView',view)
assert.notEqual(after.sha,first.sha)
const revision=await build('revisedExport')
assert.notEqual(original,revision)
game=openWorld(dir)
assert.equal((await measure('reopen',view)).sha,after.sha)
console.log(JSON.stringify({original,revision}))
