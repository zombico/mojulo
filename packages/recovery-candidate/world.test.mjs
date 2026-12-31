// Exercise installed bins only. The operator home is disposable and relative
// to the caller, which is deliberately outside the installation.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {once} from 'node:events'

if(process.argv.length!==3)throw Error('Pass the installed studio directory')
const bin=resolve(process.argv[2],'node_modules/.bin')
const cwd=mkdtempSync(join(tmpdir(),'one world '))
const env={HOME:cwd,MOJULO_HOME:'operator home',PATH:process.env.PATH,
  MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1',NEXT_TELEMETRY_DISABLED:'1',npm_config_offline:'true'}
const config={cwd,env,encoding:'utf8',timeout:90000}
const run=(name,args,input)=>execFileSync(join(bin,name),args,{...config,input:JSON.stringify(input)})
const agent=body=>JSON.parse(run('mojulo',['call','prime_world','--json',JSON.stringify(body)]))
const world=(ref,command,data)=>JSON.parse(run('mojulo-world',
  ['--studio',ref,command,...(data?['-']:[])],data))

let server,log=''
try {
  const version=run('mojulo-world',['--version']).trim()
  const list=agent({op:'list'})
  const runtime=list.runtime
  assert.deepEqual(list.refs,[])
  assert.equal(runtime.version,version)
  assert.equal(runtime.source,'package')
  assert.ok(runtime.available && runtime.actions.includes('learn') && runtime.operations.includes('preview'))
  assert.ok(runtime.templates.includes('living'))
  assert.ok(!JSON.stringify(list).includes(cwd))
  console.log('PASS installed agent discovery',version)

  server=spawn(join(bin,'mojulo-ui'),['--no-open'],{cwd,env,stdio:['ignore','pipe','pipe']})
  for(const stream of [server.stdout,server.stderr])stream.on('data',data=>{log=(log+data).slice(-12000)})
  // Synchronous CLI work can block this test past the dashboard's idle
  // timeout. Do not reuse a stale socket or retry a mutating request.
  const fresh = {connection:'close'}
  let origin
  for(let i=0;i<600 && server.exitCode===null;i++){
    const url=log.match(/starting on (http:\/\/127\.0\.0\.1:\d+)/)?.[1]
    if(url){
      const page=await fetch(url+'/prime-world',{headers:fresh,signal:AbortSignal.timeout(10000)})
        .then(response=>response.ok?response.text():'').catch(()=>'')
      if(page.includes('World workshop')){origin=url;break}
    }
    await delay(100)
  }
  assert.ok(origin,log)
  // HTML and world actions can work even if the installed viewport cannot
  // preload its renderer dependencies. Fetch both entry modules over HTTP.
  for(const entry of ['world/browser/display.mjs','world/render/frame.mjs']){
    const response=await fetch(origin+'/prime-world?native='+entry,{headers:fresh,signal:AbortSignal.timeout(95000)})
    assert.equal(response.status,200,'Installed viewport unavailable for '+entry+' '+log)
    assert.match(response.headers.get('content-type'),/javascript/)
    assert.match(await response.text(),/export /)
  }
  console.log('PASS installed Studio viewport and renderer entries')
  async function studio(body,status=200) {
    const reply=await fetch(origin+'/prime-world',{method:'POST',
      headers:{...fresh,origin,'x-prime-world':'studio','content-type':'application/json'},
      body:JSON.stringify(body),signal:AbortSignal.timeout(40000)})
    const data=await reply.json()
    assert.equal(reply.status,status,data.error||log)
    return data
  }
  const {operations,...info}=runtime
  assert.deepEqual((await studio({op:'list'})).runtime,info)
  const ref='harbour'
  const start=await studio({op:'create',ref})
  const draft=world(ref,'inspect')
  assert.deepEqual(draft.state,start.state)
  draft.definition.regions.Garden='place'
  draft.definition.links.push(['Tower','Garden'])
  const edit=world(ref,'edit',draft)
  assert.deepEqual([edit.tick,edit.revision],[0,1])
  const action={op:'learn',from:'Ren',skill:'signals'}
  const request={op:'act',ref,tick:0,revision:0,action}
  await studio(request,409)
  assert.deepEqual(world(ref,'inspect'),edit)
  const learned=agent({...request,revision:1})
  assert.deepEqual([learned.tick,learned.revision],[1,1])
  await studio({...request,revision:1},409)
  const reopened=await studio({op:'open',ref})
  assert.deepEqual(reopened.state,learned.state)
  assert.deepEqual(reopened.definition,edit.definition)
  const walk=await studio({op:'act',ref,tick:1,revision:1,action:{op:'walk',to:'Tower'}})
  assert.equal(walk.state.at,'Tower')
  assert.deepEqual(world(ref,'inspect').state,walk.state)
  assert.deepEqual(agent({op:'inspect',ref}).state,walk.state)
  console.log('PASS Studio create → CLI edit → agent learn → Studio walk → reopen, stale revision and tick refused')

  await studio({op:'create',ref:'kiln',template:'living'})
  const before=world('kiln','inspect')
  const preview=agent({op:'preview',ref:'kiln',actions:[{op:'wait'}]})
  assert.equal(preview.forecast.length,1)
  assert.deepEqual(world('kiln','inspect'),before)
  console.log('PASS preview left the saved turn and revision unchanged')
} finally {
  if(server?.pid && server.exitCode===null){
    const done=once(server,'exit')
    server.kill()
    await done
  }
  rmSync(cwd,{recursive:true,force:true})
}
