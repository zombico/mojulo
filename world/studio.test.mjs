import {execFileSync} from 'node:child_process'
// Run with Node 24 from either repository root or control/. Uses a temporary studio database path.
import assert from 'node:assert/strict'
import { mkdirSync,symlinkSync,writeFileSync,readFileSync,mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { runInNewContext } from 'node:vm'
import { GET, POST } from '../control/app/prime-world/route.js'
import { runWithScope } from '../control/lib/roles/scope.js'
import { createSessionToken } from '../control/lib/auth/session.js'
import {primeWorldHandler} from '../control/lib/mcp/tools/prime-world.js'
import detailed from './detailed-harbour.json' with {type:'json'}
import {previewRecipe,harbourWorld,openWorld} from './index.mjs'

const cwd=process.cwd(),root=mkdtempSync(tmpdir()+'/studio-')
process.chdir(fileURLToPath(new URL('../control/',import.meta.url)))
process.env.SQLITE_PATH=root+'/test.db'
delete process.env.CONTROL_PLANE_USER
delete process.env.CONTROL_PLANE_PASSWORD
const server=createServer(async(req,res)=>{
  const input=[]
  for await(const b of req)input.push(b)
  const request=new Request(base+req.url,{method:req.method,headers:req.headers,
    body:req.method==='POST'?Buffer.concat(input):undefined})
  const result=await (req.method==='GET'?GET:POST)(request)
  res.writeHead(result.status,Object.fromEntries(result.headers))
  res.end(Buffer.from(await result.arrayBuffer()))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const route=base+'/prime-world'
const post=(data,origin=base)=>fetch(route,{method:'POST',headers:{origin,'x-prime-world':'studio','content-type':'application/json'},body:JSON.stringify(data)})

try {
  assert.equal((await post({op:'list'},'https://invalid.example')).status,403)
  assert.equal((await post({op:'create',ref:'../escape'})).status,400)
  assert.equal((await runWithScope({spaceId:'other'},()=>GET({}))).status,403)
  process.env.CONTROL_PLANE_USER='operator'
  process.env.CONTROL_PLANE_PASSWORD='test-only'
  for(const role of ['admin','delegate']){
    const token=await createSessionToken('test-only',{claims:{r:role}})
    assert.equal((await GET({cookies:{get:()=>({value:token})}})).status,role==='admin'?200:403)
  }
  delete process.env.CONTROL_PLANE_USER
  const html=await (await fetch(route)).text()
  // Minimal DOM adapter to exercise the exact embedded module and controls.
  const script=html.split('<script type="module">')[1].split('</script>')[0]
  async function page(href){
    const element=()=>({value:'',children:[],replaceChildren(...items){this.children=items},append(x){this.children.push(x)}})
    const elements=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],element()]))
    const document={body:{classList:{add(){},remove(){}}},getElementById:id=>elements[id],createElement:element}
    const context={document,crypto,clearTimeout,setTimeout,window:{},location:{href},history:{replaceState(){}},confirm:()=>true,
      Option:class {},URL,Blob,fetch:(path,options)=>fetch(base+path,options)}
    await runInNewContext('(async()=>{'+script+'})()',context)
    return elements
  }
  const sketch=structuredClone(detailed)
  sketch.blocks[7].at=[0,0,0]
  sketch.blocks[7].massKg=80
  const definition=harbourWorld()
  definition.recipes={Quay:previewRecipe(definition,'Quay',{manifest:sketch,ref:'dock'}).pin}
  const dock=await (await post({op:'create',ref:'dock'})).json()
  assert.equal((await post({op:'edit',ref:'dock',definition,tick:dock.state.tick,revision:dock.revision})).status,200)
  if(process.platform!=='win32'){
    const saves=process.env.SQLITE_PATH+'.prime-world'
    symlinkSync(saves+'/dock',saves+'/alias')
    mkdirSync(saves+'/linked')
    symlinkSync(saves+'/dock/delta.sqlite',saves+'/linked/delta.sqlite')
    for(const ref of ['alias','linked']){
      assert.equal((await post({op:'open',ref})).status,400)
      await assert.rejects(primeWorldHandler({op:'inspect',ref}),/unlinked/)
    }
    assert.deepEqual((await primeWorldHandler({op:'list'})).refs,['dock'])
  }
  const quay=await page(route+'?ref=dock')
  assert.match(quay.runtime.textContent,/checkout/)
  const dockAction=async label=>{
    const button=quay.actions.children.find(b=>b.textContent.startsWith(label))
    assert.ok(button&&!button.disabled,label+' '+quay.status.textContent)
    await button.onclick()
  }
  for(const label of ['Learn signals','Move North','Reach for Crate','Slide Crate west','Ask Ren for help','Slide Crate west with Ren','Walk to Tower'])await dockAction(label)
  assert.equal(quay.where.textContent,'Iva at Tower')
  let agent=await primeWorldHandler({op:'create',ref:'helper',definition})
  for(const action of [{op:'learn',skill:'signals',from:'Ren'},{op:'move',x:0,y:-1},
    {op:'reach',block:8},{op:'slide',block:8,direction:'east'},
    {op:'recruit',block:8,who:'Ren'},{op:'slide',block:8,direction:'east'}]){
    agent=await primeWorldHandler({op:'act',ref:'helper',revision:agent.revision,tick:agent.tick,action})
  }
  assert.equal(agent.state.context.space.paths[0].blocked,null)
  assert.deepEqual((await (await post({op:'open',ref:'helper'})).json()).state.context.recipe.blocks[7].at,[.85,0,0])
  const lean={...definition,agency:{Ren:{gas:2,reserve:1,trust:{Iva:3}}}}
  let low=await primeWorldHandler({op:'create',ref:'low',definition:lean})
  for(const action of [{op:'move',x:0,y:-1},{op:'reach',block:8},{op:'slide',block:8,direction:'east'},
    {op:'recruit',block:8,who:'Ren'}]){
    low=await primeWorldHandler({op:'act',ref:'low',revision:low.revision,tick:low.tick,action})
  }
  assert.equal(low.state.context.space.reply.decision,'gas')
  const refusal=await page(route+'?ref=low')
  assert.match(refusal.facts.textContent,/gas for my own work/)
  assert.ok(!low.state.context.space.assist)
  const traveller=await page(route)
  traveller.name.value='direction'
  await traveller.create.onsubmit({preventDefault(){}})
  traveller.destination.value='Desk'
  await traveller.findRoute.onclick()
  assert.equal(traveller.routeSteps.children.length,3,traveller.notice.textContent)
  await traveller.takeStep.onclick()
  assert.equal(traveller.routeSteps.children.length,2,traveller.notice.textContent)
  assert.equal((await post({op:'guide',ref:'direction',tick:0,revision:0,region:'Desk'})).status,409)
  const p=await page(route)
  p.name.value='harbour'
  await p.create.onsubmit({preventDefault(){}})
  await p.design.onclick()
  p.detailedHarbour.onclick()
  p.block.value='7'
  p.block.onchange()
  assert.equal(p.mass.value,'')
  p.mass.value='80'
  p.mass.oninput()
  assert.equal(JSON.parse(p.manifest.value).blocks[7].massKg,80)
  p.block.value='9'
  p.block.onchange()
  assert.equal(p.mass.value,'')
  p.block.value='7'
  p.block.onchange()
  assert.equal(Number(p.mass.value),80)
  p.mass.value=''
  p.mass.oninput()
  assert.equal(JSON.parse(p.manifest.value).blocks[7].massKg,undefined)
  await p.inhabit.onclick()
  const portable=await (await post({op:'checkpoint',ref:'harbour'})).json()
  assert.equal(portable.format,'mojulo-local-1')
  assert.equal(portable.who,'Iva')
  const offline=await (await post({op:'html',ref:'harbour'})).json()
  assert.match(offline.html,/^<!doctype html>/i)
  assert.ok(offline.html.includes('id="payload"'))
  writeFileSync(root+'/offline.html',offline.html)
  execFileSync(process.execPath,['--experimental-vm-modules','--experimental-webstorage','--localstorage-file='+root+'/play.sqlite','../world/browser/standalone.test.mjs',root,'studio'],{stdio:'inherit'})
  const rt=await page(route)
  rt.name.value='harbour-return'
  rt.returnFile.files=[{text:async()=>readFileSync(root+'/returned.html','utf8')}]
  await rt.returnFile.onchange()
  assert.match(rt.status.textContent,/Revision 1.*Turn 6/)
  assert.equal(rt.where.textContent,'Iva at Desk')
  for(const label of ['accept W','Walk to Tower','Walk to Garden'])
    await rt.actions.children.find(b=>b.textContent.startsWith(label)).onclick()
  const reopened=await page(route+'?ref=harbour-return')
  assert.equal(reopened.where.textContent,'Iva at Garden')
  console.log('PASS studio to standalone to studio at Garden')
  const returned=await page(route)
  returned.name.value='returned'
  returned.returnFile.files=[{text:async()=>offline.html}]
  await returned.returnFile.onchange()
  assert.match(returned.status.textContent,/returned.*Turn 0/)
  await returned.actions.children.find(b=>b.textContent.startsWith('Learn signals')).onclick()
  assert.equal((await post({op:'import',ref:'returned',progress:portable})).status,409)
  assert.equal((await post({op:'import',ref:'bad',progress:{...portable,tick:25}})).status,400)
  assert.equal((await post({op:'open',ref:'bad'})).status,400)
  const button=label=>p.actions.children.find(b=>b.textContent.startsWith(label))
  assert.ok(button('Walk to Tower').disabled)
  const stale={ref:'harbour',tick:0,revision:0}
  p.toggle.onclick()
  await p.apply.onclick()
  assert.equal(button('Walk to Tower').disabled,false)
  assert.match(p.status.textContent,/Revision 1.*Turn 0/)
  assert.equal((await post({...stale,op:'act',action:{op:'walk',to:'Tower'}})).status,409)
  p.toggle.onclick()
  await p.apply.onclick()
  assert.ok(button('Walk to Tower').disabled)
  await button('Learn signals').onclick()
  assert.equal(button('Walk to Tower').disabled,false)
  assert.match(p.effects.textContent,/Tower:enter/)
  await button('Walk to Tower').onclick()
  await button('Learn dispatch').onclick()
  const sibling=await page(route)
  sibling.name.value='second'
  await sibling.create.onsubmit({preventDefault(){}})
  await sibling.actions.children.find(b=>b.textContent.startsWith('Learn signals')).onclick()
  for (const label of ['Walk to Tower','Learn dispatch','Walk to Desk','offer W']) {
    await sibling.actions.children.find(b=>b.textContent.startsWith(label)).onclick()
  }
  assert.equal(JSON.parse(sibling.inspect.textContent).state.local.rev,1)
  assert.equal(JSON.parse(p.inspect.textContent).state.at,'Tower')
  const changed=JSON.parse(p.draft.value)
  changed.regions.Garden='place'
  changed.links.push(['Tower','Garden'])
  p.draft.value=JSON.stringify(changed)
  await p.apply.onclick()
  assert.ok(button('Walk to Garden'))
  await p.apply.onclick()
  assert.match(p.status.textContent,/Revision 3.*Turn 3/)
  const edit={ref:'harbour',op:'edit',definition:changed,tick:3,revision:3}
  assert.equal((await post({...edit,definition:{...changed,resident:'ghost'}})).status,400)
  const w=openWorld(root+'/test.db.prime-world/harbour')
  await button('Walk to Garden').onclick()
  assert.throws(()=>w.edit(changed),/Stale tick/)
  assert.equal((await post(edit)).status,409)
  const q=await page(route+'?ref=harbour')
  assert.equal(q.where.textContent,'Iva at Garden')
  assert.match(q.facts.textContent,/signals, dispatch/)
  assert.match(q.status.textContent,/Revision 3.*Turn 4/)
  assert.deepEqual(JSON.parse(q.draft.value),changed)
  const batches=await page(route)
  batches.name.value=batches.template.value='inheritance'
  await batches.create.onsubmit({preventDefault(){}})
  await batches.actions.children.find(b=>b.textContent==='Step one turn').onclick()
  assert.match(batches.commons.textContent,/G1 · Iva made P1/)
  const workshop=await page(route)
  workshop.name.value=workshop.template.value='workshop'
  await workshop.create.onsubmit({preventDefault(){}})
  await workshop.actions.children.find(b=>b.textContent==='Run up to 6 turns').onclick()
  assert.match(workshop.commons.textContent,/Beans[+]Grain from Iva/)
  const market=await page(route)
  market.name.value=market.template.value='market'
  await market.create.onsubmit({preventDefault(){}})
  await market.actions.children.find(b=>b.textContent==='Run up to 6 turns').onclick()
  assert.match(market.commons.textContent,/Bea → Ren/)
  const mill=await page(route)
  mill.name.value=mill.template.value='commons'
  await mill.create.onsubmit({preventDefault(){}})
  await mill.actions.children.find(b=>b.textContent==='Run up to 6 turns').onclick()
  assert.match(mill.commons.textContent,/5 contributions/)
  const ferry=await page(route)
  ferry.name.value=ferry.template.value='ferry'
  await ferry.create.onsubmit({preventDefault(){}})
  await ferry.actions.children.find(b=>b.textContent==='Let Iva decide').onclick()
  assert.match(ferry.attention.textContent,/Walk to East/)
  const wharf=await page(route)
  wharf.name.value='wharf'
  wharf.template.value='wharf'
  await wharf.create.onsubmit({preventDefault(){}})
  const pick=label=>wharf.actions.children.find(b=>b.textContent.startsWith(label))
  for(const label of ['Review screen','Walk to V','Fit Iva · Short'])await pick(label).onclick()
  assert.match(wharf.bodyText.textContent,/0.355 mm/)
  assert.ok(pick('Pilot').disabled)
  await pick('Fit Iva · Full').onclick()
  assert.equal(pick('Pilot').disabled,false)
  const school=await page(route)
  school.name.value='school'
  school.template.value='school'
  await school.create.onsubmit({preventDefault(){}})
  for(const label of ['Ren observes','Ren teaches Iva','turn W','Iva observes','Iva teaches Bea','Walk to West'])
    await school.actions.children.find(b=>b.textContent.startsWith(label)).onclick()
  assert.match(school.notes.textContent,/revised/)
  assert.equal(school.where.textContent,'Iva at West')
  const village=await page(route)
  village.name.value='town'
  village.template.value='living'
  await village.create.onsubmit({preventDefault(){}})
  assert.match(village.future.textContent,/Start Kiln/)
  for(const label of ['Start Kiln','Walk to Kilnhouse','Learn glazing','Walk to Quay'])
    await village.actions.children.find(b=>b.textContent.startsWith(label)).onclick()
  assert.match(village.effects.textContent,/Ren → Bea/)
  assert.match(village.facts.textContent,/Watch Bea/)
  assert.match(village.status.textContent,/Turn 4/)
  village.characterBase.value='iri'
  await village.characterCreate.onclick()
  assert.match(village.where.textContent,/Iri as Iva/)
  const beforeColor=village.fabric0.title
  village.characterFit.value='2'
  await village.characterDress.onclick()
  assert.notEqual(village.fabric0.title,beforeColor)
  village.characterName.value='Captain'
  await village.characterRename.onclick()
  const captain=await page(route+'?ref=town')
  assert.match(captain.where.textContent,/Captain as Iva/)
  assert.equal(captain.characterFit.value,'2')
  assert.match(captain.status.textContent,/Turn 4/)
  captain.takeClip.value='reach'
  await captain.takeApprove.onclick()
  assert.equal(captain.takeList.value,'take-1')
  captain.performancePanel.open=true
  await captain.performancePanel.ontoggle()
  assert.match(captain.takeStatus.textContent,/Captain · reach · frame 53/)
  captain.takeCamera.value='profile'
  await captain.takeCut.onclick()
  const savedTake=(await (await post({op:'checkpoint',ref:'town'})).json()).character.takes[0]
  assert.equal(savedTake.shots[1].start,53)
  assert.equal(savedTake.shots[1].yaw,90)
  const long=await (await post({op:'checkpoint',ref:'town'})).json()
  const r=long.character.record
  // Keep the approved practice prefix and give the longer history its own revision.
  r.revision++
  r.practice.push(...Array(230-r.practice.length).fill(r.practice[0]))
  assert.ok(JSON.stringify(long).length>65536)
  assert.equal((await post({op:'import',ref:'long-practice',progress:long})).status,200)
  assert.equal((await post({op:'edit',ref:'town',definition:long})).status,413)
  assert.equal((await (await post({op:'open',ref:'long-practice'})).json()).state.character.record.practice.length,230)
  await post({op:'create',ref:'bench-yard'})
  const yard=await page(base+'/prime-world?ref=bench-yard')
  assert.equal(yard.addBench.hidden,false)
  await yard.addBench.onclick()
  assert.match(yard.objectInfo.textContent,/Tide Bench · r1 · 18 components/)
  assert.equal(yard.objectCopy.hidden,false)
  console.log('PASS studio HTTP, page module with DOM adapter, edits, privileges and cross-process return')
} finally {
  server.close()
  process.chdir(cwd)
  rmSync(root,{recursive:true,force:true})
}
