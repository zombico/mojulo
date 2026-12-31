// Run only against the extracted installation. The checkout supplies data, never engine code.
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import assert from 'node:assert/strict'
import fixture from '../03/chamber.json' with {type:'json'}

const [kit, workshop, out, motion] = process.argv.slice(2).map(p => resolve(p))
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const write = (p, data) => writeFileSync(join(out,p),JSON.stringify(data,null,2)+'\n')
const modules = join(kit,'studio/node_modules')
const engine = createRequire(join(kit,'studio/package.json')).resolve('@mojulo/world-runtime')
assert.equal(engine,join(modules,'@mojulo/world-runtime/index.mjs'))
const api = await import(pathToFileURL(engine))
const world = join(modules,'.bin/mojulo-world')
const result = {version:api.version}
mkdirSync(out)
const env = {HOME:out,MOJULO_HOME:join(out,'home'),PATH:process.env.PATH,
  MOJULO_UI_NO_FETCH:'1',MOJULO_SEMANTIC_INDEX_DISABLED:'1',npm_config_offline:'true'}
const call = (...args) => JSON.parse(execFileSync(world,args,{cwd:out,env,encoding:'utf8',timeout:150000}))
const unpack = html => JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
for(const [name,manifest] of [['chamber',fixture],['workshop',read(workshop)]]){
  const cli = (...args) => call(name,...args)
  cli('create','harbour')
  write(name+'.json',{ref:name,manifest})
  const preview = cli('recipe','Quay',name+'.json')
  write(name+'-preview.json',preview)
  const bound=cli('bind',name+'.json',name+'-preview.json')
  assert.equal(bound.definition.recipes.Quay.digest,preview.pin.digest)
  assert.throws(()=>cli('bind',name+'.json',name+'-preview.json'),/stale/i)
  const target=name+'.html'
  cli('export',target)
  const {bundle,checkpoint}=unpack(readFileSync(join(out,target),'utf8'))
  const pin=checkpoint.definition.recipes.Quay
  assert.deepEqual(pin,preview.pin)
  const stages=Object.keys(bundle.stages??{})
  assert.deepEqual(stages,name==='chamber'?[pin.digest]:[])
  result[name]={revision:bound.revision,kind:pin.kind,preserved:true,prepared:stages.length,
                groups:bundle.stages?.[pin.digest]?.groups.length??0}
  console.log(name,result[name])
  if(name==='chamber'){
    const {record}=cli('view','view.json')
    assert.equal(record.recipe,pin.digest)
    assert.equal(record.renderer,bundle.stages[pin.digest].sha)
    result.chamber.sameRenderer=true
  }
}
write('routes.json',result)
const def=api.harbourWorld()
for(const id of ['Ira','Tavi'])def.inhabitants[id]={at:'Quay',has:[]}
def.time={sun:{phases:['day','dusk'],every:12},moons:{},duties:{},wake:{}}
const save=join(out,'actors')
const game=api.createWorld(save,def)
const row={ref:'lantern',manifest:fixture}
api.bindRecipe(game,'Quay',row,api.previewRecipe(game.constitution,'Quay',row).pin.digest)
const stageMoves=[{at:[5,4.6,2.4]},{cast:'authored'},{cast:'authored',color:'#428fff'}]
  .map(edit=>({region:'Quay',index:0,...edit}))
const opts={stageMotion:read(motion),stageMoves,goldenDefaults:true}
const target=join(out,'player.html')
api.exportHTMLFile(save,target,opts)
const {bundle}=unpack(readFileSync(target,'utf8'))
const assets=Object.values(bundle.stages)
assert.equal(assets.length,4)
assert(assets.every(v=>v.defaults.share && v.matter.sha===assets[0].body.sha &&
  v.defaults.source===v.matter.sha && v.motion.sha===v.matter.sha))
result.player={motion:hash('sha256',readFileSync(motion)),choices:assets.length,
  bodies:assets.filter(v=>v.body).length,shared:assets.every(v=>v.defaults.share),
  renderer:assets[0].body.sha,sha:hash('sha256',readFileSync(target))}
write('routes.json',result)
console.log(result.player)
