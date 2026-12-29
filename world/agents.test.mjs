import harbourRecipe from './harbour-recipe.json' with {type:'json'}
// Run from a full checkout with control dependencies installed and Node 24.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export async function exercise(server) {
  const { POST } = await import('../control/app/prime-world/route.js')
  const ctx = {userId:'local',mcpSessionId:'world-test'}
  const rpc = (method,params,context=ctx) => server.dispatchMcpRequest({jsonrpc:'2.0',id:1,method,params},context)
  const call = (name,args,context) => rpc('tools/call',{name,arguments:args},context)
  const direct = args => call('prime_world',args)
  const packed = args => call('pack_game',{tool:'prime_world',args})
  const read = reply => {
    assert.ok(!reply.error && !reply.result.isError,JSON.stringify(reply).slice(0,400))
    return JSON.parse(reply.result.content[0].text)
  }
  const studio = async body => POST(new Request('http://localhost/prime-world',{
    method:'POST',headers:{'content-type':'application/json','x-prime-world':'studio'},
    body:JSON.stringify(body)
  }))
  const ref='agent-harbour'
  process.env.MOJULO_TOOL_PACKS='off'
  const entry=(await rpc('tools/list',{})).result.tools.find(t=>t.name==='prime_world')
  assert.equal(entry.annotations.destructiveHint,true)
  process.env.MOJULO_TOOL_PACKS='on'
  assert.ok((await rpc('tools/list',{})).result.tools.some(t=>t.name==='pack_game'))
  assert.match((await call('pack_game',{manual:'prime_world'})).result.content[0].text,/prime_world/)
  const start=read(await packed({op:'create',ref}))
  assert.equal(start.state.context.resident,'Iva')
  assert.equal(start.state.context.requirements['Tower:enter'],'signals')
  const listing=read(await direct({op:'list'}))
  assert.deepEqual(listing.refs,[ref])
  const {operations,...runtime}=listing.runtime
  assert.equal(runtime.source,'checkout')
  assert.ok(runtime.available)
  assert.deepEqual(operations,entry.inputSchema.properties.op.enum)
  assert.deepEqual(Object.keys(listing.guide.fields),operations)
  assert.deepEqual(Object.keys(listing.guide.actionFields),runtime.actions)
  assert.deepEqual(runtime.actions,entry.inputSchema.properties.action.properties.op.enum)
  assert.deepEqual(runtime.templates,entry.inputSchema.properties.template.enum)
  assert.deepEqual((await (await studio({op:'list'})).json()).runtime,runtime)
  assert.ok(!JSON.stringify(listing).includes(process.cwd()))
  assert.equal((await direct({op:'create',ref})).result.isError,true)
  const {POST:http}=await import('../control/app/api/mcp/route.js')
  const request=token=>new Request('http://localhost/api/mcp',{method:'POST',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{
      name:'prime_world',arguments:{op:'inspect',ref}
    }})})
  process.env.CONTROL_PLANE_MCP_KEY='isolated-test-operator'
  assert.equal((await http(request('invalid'))).status,401)
  assert.deepEqual(read(await (await http(request('isolated-test-operator'))).json()).state,start.state)
  const draft=start.definition
  draft.regions.Garden='place'
  draft.links.push(['Tower','Garden'])
  const edited=read(await direct({op:'edit',ref,tick:0,revision:0,definition:draft}))
  assert.equal(edited.revision,1)
  assert.equal(edited.tick,0)
  assert.equal((await studio({op:'act',ref,action:{op:'walk',to:'Tower'},tick:0,revision:0})).status,409)
  const opened=await (await studio({op:'open',ref})).json()
  assert.ok(opened.svg.includes('Requires signals'))
  assert.equal(opened.definition.regions.Garden,'place')
  const learned=read(await packed({op:'act',ref,tick:0,revision:1,action:{op:'learn',from:'Ren',skill:'signals'}}))
  assert.deepEqual(learned.propagation.changed,['Tower:enter'])
  assert.equal(learned.svg,undefined)
  const moved=await (await studio({op:'act',ref,tick:1,revision:1,action:{op:'walk',to:'Tower'}})).json()
  assert.equal(moved.state.at,'Tower')
  const revised=structuredClone(draft)
  revised.laws.push({at:'Garden',on:'enter',requires:'dispatch'})
  assert.equal((await studio({op:'edit',ref,tick:2,revision:1,definition:revised})).status,200)
  assert.equal((await packed({op:'edit',ref,tick:2,revision:1,definition:draft})).result.isError,true)
  const fresh=await server.invokeRegisteredTool('prime_world',{op:'inspect',ref},ctx)
  assert.equal(fresh.state.context.requirements['Garden:enter'],'dispatch')
  const action={op:'act',ref,revision:2,tick:2,action:{op:'learn',from:'Bea',skill:'dispatch'}}
  const replies=await Promise.all([direct(action),packed(action)])
  assert.equal(replies.filter(x=>x.result.isError).length,1)
  assert.equal(read(await direct({op:'inspect',ref})).tick,3)
  for (const request of [
    {op:'inspect',ref:'../escape'}, {op:'inspect',ref,path:'/tmp'},
    {op:'act',ref,action:{op:'walk',to:'Quay'}},
    {op:'act',ref,tick:3,revision:2,action:{op:'walk',to:'Quay',tick:3}},
    {op:'edit',ref,tick:3,revision:2,definition:{...draft,resident:'missing'}}
  ]) assert.equal((await direct(request)).result.isError,true)
  read(await direct({op:'create',ref:'school',template:'school'}))
  read(await packed({op:'act',ref:'school',tick:0,revision:0,action:{op:'observe',who:'Ren',question:'Flow'}}))
  const taught=read(await direct({op:'act',ref:'school',tick:1,revision:0,action:{op:'teach',from:'Ren',to:'Iva',question:'Flow'}}))
  assert.equal(taught.state.context.knowledge.beliefs[1].witness,'Ren')
  read(await direct({op:'create',ref:'batches',template:'inheritance'}))
  const batches=read(await packed({op:'act',ref:'batches',tick:0,revision:0,action:{op:'spin',limit:2}}))
  assert.equal(batches.state.context.cosmos.inventory[0].generation,2)
  const separate=read(await direct({op:'act',ref:'batches',tick:2,revision:0,action:{op:'split',lot:'P2'}}))
  assert.equal(separate.state.context.cosmos.inventory.length,2)
  read(await direct({op:'create',ref:'lab',template:'workshop'}))
  const lab=read(await packed({op:'act',ref:'lab',tick:0,revision:0,action:{op:'spin',limit:7}}))
  assert.equal(lab.state.context.cosmos.techniques[1].uses,1)
  read(await direct({op:'create',ref:'market',template:'market'}))
  const market=read(await packed({op:'act',ref:'market',tick:0,revision:0,action:{op:'spin',limit:3}}))
  assert.equal(market.state.context.cosmos.relationships[0].deliveries,2)
  read(await direct({op:'create',ref:'mill',template:'commons'}))
  const mill=read(await packed({op:'act',ref:'mill',tick:0,revision:0,action:{op:'spin',limit:4}}))
  assert.equal(mill.state.context.cosmos.history.length,3)
  read(await direct({op:'create',ref:'ferry',template:'ferry'}))
  const scoped=read(await packed({op:'perspective',ref:'ferry',who:'Iva'}))
  assert.equal(scoped.perspective.question,'Flow')
  assert.ok(!scoped.state&&!scoped.definition)
  const watched=read(await direct({op:'act',ref:'ferry',tick:0,revision:0,action:{op:'attend',who:'Iva'}}))
  assert.equal(watched.state.context.attention.Iva.kar.spent,1)
  read(await direct({op:'create',ref:'wharf',template:'wharf'}))
  const fitted=read(await packed({op:'act',ref:'wharf',tick:0,revision:0,action:{op:'fit',who:'Iva',body:'Short'}}))
  assert.equal(fitted.state.context.embodiment.actors.Iva.body,'Short')
  const town='settlement'
  const timed=read(await direct({op:'create',ref:town,template:'living'}))
  const ignite={op:'start',clock:'Kiln'}
  const future=read(await direct({op:'preview',ref:town,actions:[ignite]}))
  assert.equal(future.tick,0)
  assert.equal(future.forecast[0].clocks.Kiln.active,true)
  const active=read(await direct({op:'act',ref:town,action:ignite,tick:timed.tick,revision:0}))
  assert.equal(active.state.context.time.clocks.Kiln.active,true)
  read(await direct({op:'create',ref:'direction'}))
  const requestRoute={ref:'direction',region:'Desk',change:{reserve:2}}
  const bearing=read(await packed({...requestRoute,op:'guide'}))
  assert.equal(bearing.cost,3)
  const routeStep={...requestRoute,op:'guideStep',tick:0,revision:0,change:{reserve:2,note:bearing.note}}
  const rechecked=read(await direct({...requestRoute,op:'guide',change:routeStep.change}))
  assert.equal(rechecked.adaptation.result,'confirmed')
  assert.equal(read(await direct(routeStep)).tick,1)
  assert.equal((await packed(routeStep)).result.isError,true)
  const later=read(await direct({...requestRoute,op:'guide'}))
  assert.equal(later.cost,2)
  process.env.MOJULO_ROLES='enabled'
  process.env.MOJULO_TOOL_PACKS='off'
  const guest={userId:'guest',userRole:'privileged',userSpaceId:'other',userGrants:['pack_game']}
  await assert.rejects(server.invokeRegisteredTool('prime_world',{...routeStep,tick:1,change:{reserve:2,note:later.note}},guest),/admin-only/)
  assert.equal(read(await direct({op:'inspect',ref:'direction'})).tick,1)
  assert.ok(!(await rpc('tools/list',{},guest)).result.tools.some(t=>t.name==='prime_world'))
  assert.ok((await call('prime_world',{op:'inspect',ref},guest)).error)
  assert.equal((await call('pack_game',{tool:'prime_world',args:{op:'inspect',ref}},guest)).result.isError,true)
  await assert.rejects(server.invokeRegisteredTool('prime_world',{op:'inspect',ref},guest),/admin-only/)
  assert.equal(read(await direct({op:'inspect',ref})).revision,2)
  delete process.env.MOJULO_ROLES
  {
    const {SketchRepository:library}=await import('../control/lib/db/repositories/sketches.js')
    const target={ref:'recipe-trip',region:'Quay',recipeRef:'harbour-watch'}
    read(await direct({op:'create',ref:target.ref}))
    const preview={...target,op:'previewRecipe'}
    assert.equal((await direct(preview)).result.isError,true)
    library.create({ref:target.recipeRef,title:'Harbour watch',manifest:harbourRecipe})
    const first=read(await packed(preview))
    assert.deepEqual(first.pin.manifest,harbourRecipe)
    const bind={...target,op:'bindRecipe',tick:0,revision:0,digest:first.pin.digest}
    const bound=await (await studio({...bind,source:{manifest:{}}})).json()
    assert.equal(bound.revision,1)
    assert.deepEqual(bound.definition.recipes.Quay,first.pin)
    const tripLearned=read(await direct({op:'act',ref:target.ref,tick:0,revision:1,action:{op:'learn',from:'Ren',skill:'signals'}}))
    const moved=structuredClone(harbourRecipe)
    moved.blocks.at(-1).at[0]=-1
    library.update({ref:target.recipeRef,manifest:moved})
    const accept={...bind,revision:1,tick:tripLearned.tick}
    assert.equal((await studio(accept)).status,409)
    const changed=await (await studio(preview)).json()
    assert.equal(changed.status,'changed')
    assert.deepEqual([changed.ref,changed.tick,changed.revision],[target.ref,tripLearned.tick,1])
    const resumed=read(await direct({...accept,digest:changed.pin.digest}))
    assert.equal(resumed.revision,2)
    assert.equal(resumed.tick,1)
    const walk=read(await packed({op:'act',ref:target.ref,tick:1,revision:2,action:{op:'move',x:0,y:-1}}))
    assert.deepEqual(walk.state.context.space.position,[0,-1,0])
    assert.equal((await direct({op:'act',ref:target.ref,tick:2,revision:2,action:{op:'move',x:10,y:0}})).result.isError,true)
    assert.deepEqual(resumed.state.context.skills,['signals'])
    assert.deepEqual(library.getByRef(target.recipeRef).manifest,moved)
    console.log('PASS 3.3 repository create, Studio pin, MCP learn, library update, conflict and return')
  }
  {
    const ref='character-trip',person='actor-1',recipeRef='named-mariner'
    await server.invokeRegisteredTool('create_character',{as:'hero',spec:{cast:'male',name:'Mariner'},ref:recipeRef},ctx)
    read(await direct({op:'create',ref}))
    const request={op:'character',ref,tick:0,revision:0,change:{op:'create',role:'Iva',base:'brann',ref:person}}
    const created=read(await packed(request))
    assert.equal(created.state.character.record.name,'Brann')
    assert.equal((await studio(request)).status,409)
    const hero={...request,revision:1,change:{op:'hero',ref:person,revision:0,recipeRef}}
    const linked=read(await direct(hero))
    assert.deepEqual(linked.state.character.hero,{ref:recipeRef,name:'Mariner'})
    await server.invokeRegisteredTool('update_character',{ref:recipeRef,spec:{name:'Ferryman'}},ctx)
    const prior=await (await studio({op:'open',ref})).json()
    assert.equal(prior.state.character.record.name,'Mariner')
    const refreshed=await (await studio({...hero,revision:2,change:{...hero.change,revision:1,name:'spoof'}})).json()
    assert.equal(refreshed.state.character.record.name,'Ferryman')
    const dress={...request,revision:3,change:{op:'edit',ref:person,revision:2,edit:{op:'dress',fit:1}}}
    const saved=read(await packed(dress))
    assert.equal(saved.state.character.record.appearance.kit.fit,1)
    assert.equal(saved.state.character.record.ref,person)
    assert.equal(saved.tick,0)
    assert.equal(saved.revision,4)
    assert.equal((await direct({...dress,revision:4})).result.isError,true)
    assert.deepEqual((await (await studio({op:'checkpoint',ref})).json()).character,saved.state.character)
    const take={id:'signal',fps:24,clips:[{clip:'reach',frames:106,step:2}],
      shots:[{start:0,camera:'wide',yaw:20,rigRegister:'cel'}]}
    const approve={...request,revision:4,change:{op:'approve',ref:person,revision:3,take}}
    assert.equal(read(await packed(approve)).revision,5)
    const view={op:'performance',ref,id:take.id,frame:53}
    const a=read(await direct(view))
    assert.equal(a.sample.sourceFrame,52)
    assert.equal(a.sample.ref,person)
    const b=await (await studio({...view,tick:0,revision:5})).json()
    assert.deepEqual(b.sample,a.sample)
    assert.equal((await studio({...view,tick:0,revision:4})).status,409)
    assert.equal((await direct({...view,frame:-1})).result.isError,true)
    console.log('PASS saved hero, explicit refresh, Studio and packed MCP character edits')
  }
  {
    const ref='tide-study',region='Quay'
    read(await direct({op:'create',ref}))
    const place={op:'reviseObject',ref,region,tick:0,revision:0,change:{op:'bench',ref:'tide'}}
    assert.equal(read(await packed(place)).revision,1)
    const inspect={op:'object',ref,region}
    const before=read(await direct(inspect))
    assert.deepEqual(before.object.size,[1560,478,440])
    assert.deepEqual((await (await studio(inspect)).json()).object,before.object)
    const {source}=before.object
    source.parts.find(p=>p.id==='slat').size[0]=1740
    const revise={...place,revision:1,change:{op:'revise',ref:'tide',revision:1,source}}
    assert.equal((await studio(revise)).status,200)
    assert.equal((await direct(revise)).result.isError,true)
    const after=read(await packed(inspect))
    assert.equal(after.tick,0)
    assert.equal(after.object.revision,2)
    assert.equal(after.object.size[0],1740)
    assert.deepEqual(after.object.parts.filter(p=>p.status==='revised').map(p=>p.part),['slat'])
    console.log('PASS packed MCP mount, Studio revision and agent measurement')
  }
  console.log('PASS MCP discovery, pack, plan, studio handoff, conflict handling and role boundaries')
}

export async function run(loadServer) {
  const root=mkdtempSync(join(tmpdir(),'prime-agents-'))
  const before=process.cwd()
  const env={...process.env}
  try {
    process.chdir(fileURLToPath(new URL('../control/',import.meta.url)))
    process.env.MOJULO_CONTROL_DIR=process.cwd()
    process.env.SQLITE_PATH=join(root,'agent.db')
    process.env.MOJULO_MCP_TELEMETRY='off'
    delete process.env.MOJULO_ROLES
    delete process.env.CONTROL_PLANE_USER
    await exercise(await loadServer())
  } finally {
    process.chdir(before)
    for(const key of Object.keys(process.env)) if(!(key in env)) delete process.env[key]
    Object.assign(process.env,env)
    rmSync(root,{recursive:true,force:true})
  }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  await run(async()=>{
    const {registerMojuloLoader}=await import('../control/scripts/register-loader.mjs')
    await registerMojuloLoader()
    const server=await import('../control/lib/mcp/server.js')
    await server.ensureToolsRegistered()
    return server
  })
}
