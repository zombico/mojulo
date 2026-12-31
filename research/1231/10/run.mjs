// Run the installed packages in an empty directory, away from the authoring tree.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {hash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import manifest from './workshop.json' with {type:'json'}

const [kit,motion,out]=process.argv.slice(2).map(p=>resolve(p))
const modules=join(kit,'studio/node_modules')
const api=await import(pathToFileURL(join(modules,'@mojulo/world-runtime/index.mjs')))
const core=name=>import(pathToFileURL(join(modules,'mojulo',name)))
const {registerMojuloLoader}=await core('scripts/register-loader.mjs')
await registerMojuloLoader()
const {stagePropFit}=await core('lib/graph/era/stage.js')
mkdirSync(out)
const write=(name,data)=>writeFileSync(join(out,name),data)
const json=(name,data)=>write(name,JSON.stringify(data,null,2)+'\n')
const invalid=structuredClone(manifest)
invalid.props[1].scale=1
invalid.props[1].at[0]=4.95
const fit=stagePropFit(manifest),rejected=stagePropFit(invalid)
assert.deepEqual(fit.issues,[])
assert.equal(fit.bounds[0].max[2],1.05)
assert.equal(rejected.issues.length,3)
const result={version:api.version,fit,rejected:rejected.issues}
console.log(result)
const def=api.harbourWorld()
for(const id of ['Ira','Tavi'])def.inhabitants[id]={at:'Quay',has:[]}
def.time={sun:{phases:['day','dusk'],every:12},moons:{},duties:{},wake:{}}
const save=join(out,'world')
const game=api.createWorld(save,def)
const ref='sk_9jqmxmp62e'
const edited=structuredClone(manifest)
edited.props[0].finish='oak'
edited.props[1].finish='steel'
const ids=manifest.props.map(p=>p.id)
function bind(plan){
  const row={ref,manifest:plan}
  const {pin,status}=api.previewRecipe(game.constitution,'Quay',row)
  api.bindRecipe(game,'Quay',row,pin.digest)
  return {pin,status}
}
function bake(name,pin,opts={}){
  const target=join(out,name+'.html')
  api.exportHTMLFile(save,target,opts)
  const html=readFileSync(target,'utf8')
  const {bundle,checkpoint}=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
  assert.deepEqual(checkpoint.definition.recipes.Quay,pin)
  const assets=Object.values(bundle.stages)
  const a=bundle.stages[pin.digest]
  for(const s of assets){
    assert.deepEqual(s.props.map(p=>p.id),ids)
    assert(ids.every(id=>s.groups.includes('stage:prop:'+id)))
  }
  const page=gunzipSync(Buffer.from((a.body??a).gzip,'base64')).toString()
  write(name+'-stage.html',page)
  const info={digest:pin.digest,ref,groups:a.groups.length,props:a.props,choices:assets.length,
    bodies:assets.filter(v=>v.body||v.gzip).length,bytes:Buffer.byteLength(html)}
  console.log(name,info,a.fallback)
  result[name]=info
  return assets
}
const original=bind(manifest)
const first=await game.render({format:"view"})
assert.equal(first.record.recipe,original.pin.digest)
assert.deepEqual(first.frame.packet.props.map(p=>p.id),ids)
bake('original',original.pin)
const next=bind(edited)
const revision=await game.render({format:"view"})
assert.equal(revision.frame.light.mode,"rebuild")
assert.equal(revision.record.recipe,next.pin.digest)
assert.deepEqual(revision.frame.packet.props.map(p=>p.id),ids)
assert.equal(next.status,'changed')
assert.notEqual(next.pin.digest,original.pin.digest)
bake('finished',next.pin)
const take=JSON.parse(readFileSync(motion))
take.camera={pos:[3,0.38,1.62],target:[3,4.6,1.14],vfov:63}
for(const [i,a] of take.actors.entries()){
  const dx=(i?3.99:2.05)-a.frames[0].at[0],dy=(i?3.56:2.70)-a.frames[0].at[1]
  for(const f of a.frames){
    for(const p of [f.at,f.feet.L.at,f.feet.R.at]){
      p[0]=i?3.99-(p[0]+dx-3.99):p[0]+dx
      p[1]=i?3.56-(p[1]+dy-3.56):p[1]+dy
    }
    if(i)f.yaw-=Math.PI
    assert(f.at[1]<4)
  }
}
const stageMoves=[{index:0,color:'#428fff'},{index:1,cast:'authored',color:'#39dfff'}]
  .map(edit=>({region:'Quay',...edit}))
const assets=bake('player',next.pin,{stageMotion:take,stageMoves,goldenDefaults:true})
assert.equal(assets.length,3)
assert(assets.every(v=>v.defaults.share&&v.matter.sha===assets[0].body.sha&&v.motion.sha===v.matter.sha))
result.motion=hash('sha256',readFileSync(motion))
json('run.json',result)
