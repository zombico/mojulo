// Run with the 3.3 control dependencies installed. No permanent library writes.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {registerMojuloLoader} from '../control/scripts/register-loader.mjs'
import {checkpoint} from './host.mjs'

const tmp=mkdtempSync(join(tmpdir(),'prime-creator-'))
const prior=process.cwd()
try{
  process.chdir(fileURLToPath(new URL('../control/',import.meta.url)))
  process.env.SQLITE_PATH=join(tmp,'creator.db')
  delete process.env.CONTROL_PLANE_USER
  delete process.env.MOJULO_ROLES
  await registerMojuloLoader()
  const {assembleGreyboxScene}=await import('../control/lib/graph/level/greybox-scene.js')
  const {GET,POST}=await import('../control/app/prime-world/route.js')
  const origin='http://localhost',href=origin+'/prime-world'
  const send=(path,options)=>POST(new Request(origin+path,options))
  const post=data=>send('/prime-world',{method:'POST',body:JSON.stringify(data),
    headers:{'Content-Type':'application/json','X-Prime-World':'studio',origin}})
  const html=await (await GET({})).text()
  const element=()=>({value:'',children:[],replaceChildren(...items){this.children=items},append(x){this.children.push(x)}})
  const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]))
  const document={body:{classList:{add(){},remove(){}}},getElementById:id=>nodes[id],createElement:element}
  const window={}
  nodes.library.contentWindow={}
  await runInNewContext('(async()=>{'+html.split('<script type="module">')[1].split('</script>')[0]+'})()',
    {structuredClone,setTimeout:()=>{},clearTimeout:()=>{},window,document,location:{origin,href},history:{replaceState(){}},confirm:()=>true,
      Option:function(){},URL,Blob,fetch:send})
  const click=id=>nodes[id].onclick()
  nodes.name.value='port'
  await nodes.create.onsubmit({preventDefault(){}})
  const saved=()=>checkpoint(process.env.SQLITE_PATH+'.prime-world/port')
  const original=saved()
  await click('design')
  await click('newHarbour')
  assert.equal(JSON.parse(nodes.manifest.value).blocks.length,10)
  await click('detailedHarbour')
  assert.ok(JSON.parse(nodes.manifest.value).blocks.length>200)
  await click('copyRecipe')
  assert.equal(nodes.live.src,'about:blank',nodes.notice.textContent)
  assert.equal(nodes.cameraTools.hidden,false)
  const version=()=>import('../control/lib/prime-world/revision.mjs').then(async({libraryRevision})=>{
    const {SketchRepository}=await import('../control/lib/db/repositories/sketches.js')
    return libraryRevision(SketchRepository.getByRef(nodes.recipeRef.value))
  })
  const recipeRef=nodes.recipeRef.value
  assert.ok(recipeRef,nodes.notice.textContent)
  assert.deepEqual(saved(),original)
  await click('browse')
  assert.match(nodes.library.src,/pick=prime/)
  const message={origin,source:nodes.library.contentWindow,data:{type:'mojulo.library.pick',ref:recipeRef}}
  await window.onmessage({...message,source:{}})
  await window.onmessage({...message,origin:'https://wrong.example'})
  assert.equal(nodes.picker.hidden,false)
  await window.onmessage(message)
  assert.equal(nodes.picker.hidden,true)
  await click('acceptRecipe')
  assert.equal(saved().authorRevision,1)
  const firstView=href+'?eyes=port&revision=1&tick=0&angle=0&pitch=3'
  assert.match(firstView,/eyes=port/)
  const resident=await GET(new Request(firstView))
  assert.equal(resident.status,200)
  const {camera}=await resident.json()
  assert.deepEqual(camera.cameraPosition,[0,-2,1.7*.91])
  assert.ok(camera.lookAt[1]>camera.cameraPosition[1])
  await click('down')
  assert.equal(nodes.gaze.hidden,false)
  await click('switchView')
  assert.equal(nodes.gaze.hidden,true)
  await click('switchView')
  assert.equal(nodes.gaze.hidden,false)
  const earlier=assembleGreyboxScene(saved().definition.recipes.Quay.manifest)
  assert.ok(earlier.faces.length)
  assert.equal(nodes.creator.hidden,true)
  const learn=nodes.actions.children.find(b=>b.textContent.startsWith('Learn signals'))
  assert.ok(learn,nodes.notice.textContent||nodes.nativeNote.textContent)
  await learn.onclick()
  const walk=to=>nodes.actions.children.find(b=>b.textContent.startsWith('Walk to '+to))
  await walk('Tower').onclick()
  await walk('Quay').onclick()
  const before=saved()
  assert.equal(before.tick,3)
  assert.deepEqual(before.learned,['signals'])
  await click('design')
  const old=await version()
  nodes.block.value='7'
  nodes.block.onchange()
  assert.equal(Number(nodes.bx.value),-2.5)
  nodes.bx.value='0'
  nodes.by.value='0'
  nodes.bx.oninput()
  assert.equal(nodes.acceptRecipe.disabled,true)
  await click('saveRecipe')
  assert.notEqual(await version(),old,nodes.notice.textContent)
  assert.deepEqual(saved(),before)
  const stale=await post({op:'saveRecipe',ref:'port',tick:before.tick,revision:1,recipeRef,region:'Quay',
    title:'Stale',version:old,manifest:before.definition.recipes.Quay.manifest})
  assert.equal(stale.status,409)
  await click('acceptRecipe')
  assert.equal((await GET(new Request(firstView))).status,409)
  const after=saved()
  assert.deepEqual(after.definition.recipes.Quay.manifest.blocks[7].at,[0,0,0])
  assert.equal(walk('Tower').disabled,true)
  assert.match(walk('Tower').textContent,/Blocked by Crate/)
  assert.match(nodes.facts.textContent,/Crossed on turn 2/)
  const refused=await post({op:'act',ref:'port',tick:3,revision:2,action:{op:'walk',to:'Tower'}})
  assert.equal(refused.status,400)
  assert.match((await refused.json()).error,/Crate/)
  assert.deepEqual(saved(),after)
  assert.notDeepEqual(assembleGreyboxScene(after.definition.recipes.Quay.manifest).faces,earlier.faces)
  assert.deepEqual(after,{...before,definition:after.definition,authorRevision:2})
  assert.equal(nodes.where.textContent,'Iva at Quay')
  const {getDb}=await import('../control/lib/db/index.js')
  const {SketchRepository}=await import('../control/lib/db/repositories/sketches.js')
  const {guardedWrite}=await import('../control/app/prime-world/creator.mjs')
  const {libraryRevision}=await import('../control/lib/prime-world/revision.mjs')
  const guard=guardedWrite(getDb(),SketchRepository,recipeRef,libraryRevision(SketchRepository.getByRef(recipeRef)))
  SketchRepository.update({ref:recipeRef,title:'Concurrent rename'})
  assert.throws(()=>guard(()=>assert.fail('unexpected write')),/Stale library/)
  await click('design')
  nodes.bx.value='2'
  nodes.bx.oninput()
  await click('saveRecipe')
  await click('inhabit')
  assert.deepEqual(saved(),after)
  assert.equal(nodes.creator.hidden,true)
  await click('design')
  await click('recover')
  assert.deepEqual(JSON.parse(nodes.manifest.value),after.definition.recipes.Quay.manifest)
  assert.equal(Number(nodes.bx.value),after.definition.recipes.Quay.manifest.blocks[7].at[0])
  await click('copyRecipe')
  assert.notEqual(nodes.recipeRef.value,recipeRef)
  assert.deepEqual(saved(),after)
  console.log('PASS Studio crate obstruction, previous crossing, create, picker origin, native preview, guarded edit, separate acceptance and Iva return')
}finally{
  process.chdir(prior)
  rmSync(tmp,{recursive:true,force:true})
}
