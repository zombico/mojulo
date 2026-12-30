// Exercise the installed client boundary. Host names are local initialize
// inputs. No vendor client, remote workspace or marketplace is contacted.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {version} from './version.mjs'

if(process.argv.length!==3)throw Error('Pass the installed studio directory')
const installation=resolve(process.argv[2])
const bin=join(installation,'node_modules/.bin')
const cwd=mkdtempSync(join(tmpdir(),'installed adapters '))
const env={PATH:process.env.PATH,HOME:cwd,MOJULO_HOME:join(cwd,'studio home'),
  MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1',npm_config_offline:'true',
  NEXT_TELEMETRY_DISABLED:'1'}
const run=(name,args,extra={})=>execFileSync(join(bin,name),args,{cwd,env:{...env,...extra},
  encoding:'utf8',timeout:90000,stdio:['ignore','pipe','pipe']})
const cli=(name,data,extra)=>JSON.parse(run('mojulo',['call',name,'--json',JSON.stringify(data)],extra))
function connection(){
  const target=new URL('./connect.mjs',import.meta.url)
  const launch=JSON.parse(execFileSync(process.execPath,[fileURLToPath(target),installation],{cwd,env,encoding:'utf8'}))
  assert.equal(launch.command,process.execPath)
  assert.deepEqual(launch.args,[join(installation,'node_modules/mojulo/scripts/mcp-stdio.mjs')])
  assert.deepEqual(launch.env,{MOJULO_HOME:env.MOJULO_HOME})
  return launch
}
const ref='pass',region='Sanctuary'
const inspect=()=>JSON.parse(run('mojulo-world',['--studio',ref,'inspect']))

// Keep stdin open between requests. Wait for each reply before reusing a
// route note, just as a caller outside the process must.
async function connect(launch,client,extra,exercise){
  const proc=spawn(launch.command,launch.args,{cwd,env:{...env,...launch.env,...extra}})
  const done=once(proc,'close')
  let timedOut=false
  const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
  let id=0,log=''
  proc.stderr.on('data',bytes=>{log=(log+bytes).slice(-1500)})
  const timer=setTimeout(()=>{timedOut=true;proc.kill('SIGKILL')},90000)
  const send=data=>proc.stdin.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n')
  async function rpc(method,params){
    send({id:++id,method,params})
    const line=await lines.next()
    assert(!line.done,'MCP closed during '+method+' '+log)
    const message=JSON.parse(line.value)
    assert.equal(message.id,id)
    assert(!message.error,JSON.stringify(message.error))
    return message.result
  }
  try{
    const hello=await rpc('initialize',{protocolVersion:'2025-06-18',clientInfo:{name:client,version:'1'},capabilities:{}})
    assert.equal(hello.serverInfo.version,version)
    assert.match(hello.instructions,/prime_world.*op:"list"/)
    assert.match(hello.instructions,/tick and revision/)
    assert.match(hello.instructions,/Compare plausible matches.*ask which one/)
    assert.match(hello.instructions,/recipe/i)
    send({method:'notifications/initialized'})
    const {tools}=await rpc('tools/list',{})
    const names=new Set(tools.map(t=>t.name))
    assert.equal(names.size,tools.length)
    const grouped=names.has('pack_game')
    assert.equal(names.has('prime_world'),!grouped)
    assert(names.has(grouped?'pack_catalysts':'get_adapter'))
    const call=async(name,args={},reject=false)=>{
      assert(names.has(name),name)
      const result=await rpc('tools/call',{name,arguments:args})
      const text=result.content[0].text
      assert.equal(!!result.isError,reject,name+' '+text.slice(0,160))
      return text
    }
    const invoke=async(pack,tool,args,reject)=>{
      const text=grouped?await call(pack,{tool,args},reject):await call(tool,args,reject)
      return reject?text:JSON.parse(text)
    }
    const orientation=await call('forward_context')
    assert.match(orientation,/prime_world.*op:"list"/)
    assert.match(orientation,/recipe/i)
    const card=await invoke('pack_catalysts','get_adapter',{})
    assert(card.body?.length)
    const world=(args,reject)=>invoke('pack_game','prime_world',args,reject)
    await exercise({card,world,grouped,names,tools,call})
    return {client,adapter:card.id,mode:grouped?'grouped':'direct',listed:names.size}
  }finally{
    proc.stdin.end()
    try{await done}finally{clearTimeout(timer)}
    assert(!timedOut,'MCP timeout for '+client)
  }
}

try{
  const launch=connection()
  assert.equal(run('mojulo',['--version']).trim(),'mojulo '+version)
  assert.equal(run('mojulo-world',['--version']).trim(),version)
  const setup=run('mojulo',['init','--host','codex','--print','--no-ui'])
  assert.match(setup,/node connect\.mjs studio/)
  assert.doesNotMatch(setup,/npx|mojulo wired/)
  const opening=run('mojulo',['orient'])
  assert.match(opening,/get_adapter/)
  assert.match(opening,/Compare plausible matches.*ask which one/)
  assert.ok(opening.includes(`call prime_world --json '{"op":"list"}'`))
  assert.match(opening,/script recipes --list/)
  assert.match(opening,/script recipes --show REF/)
  assert.match(run('mojulo',['script','recipes','--help']),/--show <ref>/)
  const {adapters}=cli('get_adapter',{list:true})
  const ids=adapters.map(a=>a.id).sort()
  assert.deepEqual(ids,['chatgpt','claude-code','codex','generic','grok-build','hermes','muse'])
  const {runtime,refs}=cli('prime_world',{op:'list'})
  assert.deepEqual(refs,[])
  assert(runtime.available && runtime.source==='package' && runtime.version===version)
  const initial=cli('prime_world',{op:'create',ref,template:'pass'})
  assert.equal(initial.tick,0)
  const guide={op:'guide',ref,region}
  const first=cli('prime_world',guide,{MOJULO_HOST:'muse'})
  assert.equal(first.cost,5)
  for(const id of ids){
    const host=id==='grok-build'?'grok':id
    const card=cli('get_adapter',{},id==='generic'?{}:{MOJULO_HOST:host})
    assert.equal(card.id,id)
    assert(card.body?.length && card.artifactTarget)
    assert.doesNotMatch(card.summary+' '+card.body,/\b22\.14|(?:npx(?: -y)?|npm i) mojulo\b/)
  }
  for(const host of ['desktop','grok-chat']){
    assert.equal(cli('get_adapter',{},{MOJULO_HOST:host}).id,'generic')
  }
  assert.equal(cli('get_adapter',{id:'codex'},{MOJULO_HOST:'chatgpt'}).id,'codex')
  const sessions=[]
  for(const [client,adapter,extra] of [
    ['unknown-local-client','generic',{}],['chatgpt','chatgpt',{}],['codex-cli','codex',{}],
    ['grok-build','grok-build',{}],['hermes','hermes',{}],['claude-code','claude-code',{}],
    ['claude-code','claude-code',{MOJULO_DISTRIBUTION:'claude-plugin'}],
    ['claude-code','claude-code',{MOJULO_DISTRIBUTION:'claude-plugin',MOJULO_TOOL_PACKS:'on'}]
  ]){
    const profile=extra.MOJULO_DISTRIBUTION||'standard'
    const result=await connect(launch,client,extra,async({card,world,grouped,names,tools,call})=>{
      assert.equal(card.id,adapter)
      assert.equal(grouped,adapter!=='claude-code'||extra.MOJULO_TOOL_PACKS==='on')
      if(!grouped){
        const schema=tools.find(t=>t.name==='prime_world').inputSchema.properties
        assert.deepEqual(schema.op.enum,runtime.operations)
        assert.deepEqual(schema.template.enum,runtime.templates)
        assert.deepEqual(schema.action.properties.op.enum,runtime.actions)
        assert.equal(names.has('create_sprite_sheet'),profile==='standard')
      }else{
        assert.match(await call('pack_game',{manual:'prime_world'}),/prime_world/)
        if(profile==='claude-plugin')assert.match(await call('pack_game',{tool:'create_sprite_sheet',args:{}},true),/not part/)
      }
      const list=await world({op:'list'})
      assert.deepEqual(list.refs,[ref])
      assert.deepEqual(list.runtime,runtime)
      const note=first.note
      const plan=await world({...guide,change:{reserve:0,note}})
      assert.equal(plan.adaptation.result,'confirmed')
      assert.equal(plan.cost,5)
      const hold=await world({...guide,change:{reserve:20,note}})
      assert.equal(hold.status,'hold')
      assert.equal((await world({op:'inspect',ref})).tick,0)
      if(profile==='claude-plugin'&&grouped){
        const step={op:'guideStep',ref,region,tick:0,revision:0,change:{reserve:0,note}}
        assert.equal((await world(step)).tick,1)
        await world(step,true)
      }
    })
    sessions.push({profile,...result})
    console.log('PASS',profile,client,result.adapter,result.mode,result.listed)
  }
  const reopened=inspect()
  assert.equal(reopened.tick,1)
  const next=cli('prime_world',{...guide,change:{reserve:0,note:first.note}},{MOJULO_HOST:'chatgpt'})
  assert.equal(next.adaptation.result,'shortened')
  assert.equal(next.cost,4)
  assert.deepEqual(inspect(),reopened)
  console.log(JSON.stringify({version,adapters:ids,sessions,operations:runtime.operations.length,
    templates:runtime.templates.length,actions:runtime.actions.length,tick:reopened.tick,remaining:next.cost}))
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
