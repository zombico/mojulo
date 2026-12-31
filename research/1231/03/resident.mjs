// node resident.mjs <unpacked runtime directory> <scratch output directory>
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import fixture from './chamber.json' with {type:'json'}
const dir=resolve(process.argv[3])
mkdirSync(dir,{recursive:true})
const tmp=mkdtempSync(join(dir,'resident-'))
const load=path=>import(pathToFileURL(resolve(process.argv[2],path)))
const api=await load('index.mjs')
const {prepareStage,stageEligible}=await load('world/stage-node.mjs')
const report={node:process.version,version:api.version,projections:[]}
const changed=structuredClone(fixture)
changed.lights[0].at[0]=5
const control={kind:'greybox',blocks:[{at:[0,0,-.2],size:[8,6,.2],tone:'floor',paint:'#c9aa85'},
  {at:[0,1,0],size:[1,1,2],tone:'prop',paint:'#226699'}]}
function bind(w,manifest){
  const row={ref:manifest===control?'buoy':'lantern',manifest}
  const {pin}=api.previewRecipe(w.constitution,'Quay',row)
  api.bindRecipe(w,'Quay',row,pin.digest)
  return pin
}
async function view(w,mode,options={}){
  const start=performance.now()
  const v=await w.render({format:'view',...options})
  const {light,packet,stage,scope}=v.frame
  const ms=+(performance.now()-start).toFixed(3)
  assert.equal(light.mode,mode)
  assert.equal(packet.groups.length,19)
  assert.equal(v.record.recipe,scope)
  assert.equal(w.current.tick,0)
  assert.equal(w.current.gas,24)
  report.projections.push({mode,ms,jobs:light.jobs,revision:v.revision,scope})
  const page=gunzipSync(Buffer.from(stage.gzip,'base64')).toString()
  assert.equal(hash('sha256',page),stage.sha)
  return {page,...v}
}
try{
  const path=join(tmp,'chamber')
  const w=api.createWorld(path,api.harbourWorld())
  const pin=bind(w,fixture)
  assert.equal(pin.digest,'sha256:cd54223b670786a74c4cbb08ecce4d1f960d1dc0ba9f2fd763a1dc32517288f3')
  assert.equal(stageEligible({...fixture,script:'unsupported'}),false)
  assert.throws(()=>prepareStage({...pin,manifest:changed},{}),/Invalid stage binding/)
  const first=await view(w,'initiate')
  const same=await view(w,'preserve',{record:first.record})
  assert.deepEqual(same.frame.light.jobs,[])
  const turn=await view(w,'view',{angle:30})
  assert.deepEqual(turn.frame.light.jobs,['camera','image'])
  assert.notDeepEqual(turn.view.camera.target,first.view.camera.target)
  assert.equal(turn.frame.stage.sha,first.frame.stage.sha)
  assert.equal((await view(w,'view')).frame.stage.sha,first.frame.stage.sha)
  await assert.rejects(w.render({format:'view',record:{...first.record,renderer:'stale'}}),/does not match/)
  const t=performance.now()
  const html=api.exportHTML(path,{stageMoves:[{region:'Quay',index:0,at:changed.lights[0].at}]})
  report.exportMs=+(performance.now()-t).toFixed(1)
  report.htmlBytes=Buffer.byteLength(html)
  writeFileSync(join(dir,'demo.html'),html)
  const assets=JSON.parse(html.split('id="payload">')[1].split('</script>')[0]).bundle.stages
  assert.equal(Object.keys(assets).length,2)
  bind(w,changed)
  const moved=await view(w,'rebuild')
  await assert.rejects(w.render({format:'view',record:first.record}),/another turn/)
  const reopened=await view(api.openWorld(path),'initiate')
  assert.equal(moved.frame.stage.sha,reopened.frame.stage.sha)
  assert.notEqual(moved.frame.stage.sha,first.frame.stage.sha)
  for(const [i,v] of [first,moved].entries()){
    assert.equal(v.frame.stage.sha,assets[v.record.recipe].sha)
    const ref=readFileSync(join(dir,'ref'+i+'.html'),'utf8')
    assert.ok(v.page===ref.replace('<title>The Lantern Chamber</title>','<title>Mojulo stage</title>'))
    report['reference'+i]=hash('sha256',ref)
  }
  const room=api.createWorld(join(tmp,'control'),api.harbourWorld())
  bind(room,control)
  assert.ok((await api.openWorld(join(tmp,'control')).render({format:'view'})).frame.packet.faces.length)
  report.greybox=true
  writeFileSync(join(dir,'resident.json'),JSON.stringify(report,null,2)+'\n')
  console.log('PASS packed stage, camera, lamp, stale proofs, export, reopen and greybox')
}finally{rmSync(tmp,{recursive:true,force:true})}
