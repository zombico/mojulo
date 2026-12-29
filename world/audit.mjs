// Run without a Git checkout for the live check. --history additionally
// verifies the pinned revisions in a repository with all three commits.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,renameSync,mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import * as api from './index.mjs'
import {actionFields,templateOptions} from '../control/lib/world/catalogue.mjs'
import {documentHTML} from '../control/app/prime-world/ui.mjs'
import {registerPrimeWorldTools} from '../control/lib/mcp/tools/prime-world.js'
import {validateCommand} from './turn.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=p=>readFileSync(p,'utf8')
const baseline=JSON.parse(read(join(root,'docs/4.0/phase-15-baselines.json')))
const refs=Object.values(baseline.refs)
function history(){
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
  const [app,research,phase]=refs
  git('merge-base','--is-ancestor',app,research)
  git('merge-base','--is-ancestor',research,phase)
  assert.equal(Number(git('rev-list','--count',research+'..'+phase)),baseline.commits)
  const changes=git('diff','--no-renames','--name-status',research,phase).split('\n')
  assert.deepEqual(Object.fromEntries(changes.map(line=>{
    const [status,path]=line.split('\t')
    return [path,({A:'added',M:'modified',D:'removed'})[status]]
  })),baseline.changes)
  for(const {path,blobs} of baseline.samples)refs.forEach((ref,i)=>{
    const hash=git('ls-tree',ref,'--',path).split(/\s+/)[2]??null
    assert.equal(hash,blobs[i],path+' at '+ref)
  })
}
if(process.argv.includes('--history'))history()

const scratch=mkdtempSync(join(tmpdir(),'mojulo-audit-'))
const exec=(cmd,args,input)=>execFileSync(cmd,args,{cwd:scratch,encoding:'utf8',input,env:{...process.env,NODE_PATH:''}})
const node=(path,args=[],input)=>exec(process.execPath,[path,...args],input)
try{
  let schema
  registerPrimeWorldTools(tool=>{schema=tool.inputSchema.properties})
  assert.deepEqual(schema.template.enum,api.templateNames)
  const fields=schema.action.properties
  assert.deepEqual(fields.op.enum,api.actionNames)
  assert.deepEqual(new Set(Object.keys(fields)),new Set(['op',...Object.values(actionFields).flat()]))
  for(const [op,keys] of Object.entries(actionFields)){
    const cmd={op,tick:0,expectedRevision:0,...Object.fromEntries(keys.map(k=>[k,null]))}
    validateCommand(cmd)
    assert.throws(()=>validateCommand({...cmd,unexpected:true}))
  }
  for(const op of ['init','look','edit','work','instruct'])assert.ok(!api.actionNames.includes(op))
  assert.throws(()=>api.templateWorld('constructor'))
  assert.ok(documentHTML.includes(templateOptions))
  const pack=JSON.parse(node(join(root,'packages/world-runtime/pack.mjs'),[scratch]))
  writeFileSync(join(scratch,'package.json'),'{"private":true}')
  exec('npm',['install','--offline','--ignore-scripts','--no-audit','--no-fund',pack.archive])
  const runtime=join(scratch,'node_modules/@mojulo/world-runtime')
  const installed=await import(pathToFileURL(join(runtime,'index.mjs')))
  const dir=join(scratch,'static')
  node(join(runtime,'world/browser/build.mjs'),[dir])
  const browser=await import(pathToFileURL(join(dir,'world/templates.mjs')))
  const bundle=JSON.parse(read(join(dir,'player.json')))
  assert.ok(bundle.shell.includes(templateOptions))
  assert.ok(bundle.modules['world/templates.mjs'])
  // Force the real package fallback. Never resolve the checkout worker.
  const control=join(scratch,'node_modules/mojulo')
  for(const file of ['package.json','lib/world/catalogue.mjs','lib/world/named.mjs','lib/prime-world/runtime.mjs','lib/prime-world/agent.mjs']){
    mkdirSync(dirname(join(control,file)),{recursive:true})
    copyFileSync(join(root,'control',file),join(control,file))
  }
  const agent=join(control,'lib/prime-world/agent.mjs')
  const saves=join(scratch,'saves')
  // Alter only the disposable install. A failure must precede all save I/O.
  const probe=(op='list')=>JSON.parse(node(agent,[saves],JSON.stringify({op,ref:'probe'})))
  const manifest=join(control,'package.json')
  const original=read(manifest)
  const reject=status=>{
    for(const op of ['list','create']){
      const response=probe(op)
      assert.equal(response.runtime.status,status)
      assert.equal(response.runtime.available,false)
      assert.equal(response.refs,undefined)
      assert.ok(response.error && !JSON.stringify(response).includes(scratch))
      assert.ok(!existsSync(saves))
    }
  }
  renameSync(runtime,runtime+'-absent')
  reject('missing')
  renameSync(runtime+'-absent',runtime)
  writeFileSync(manifest,JSON.stringify({...JSON.parse(original),version:'4.0.0-test-mismatch'}))
  reject('incompatible')
  writeFileSync(manifest,original)
  const entry=join(runtime,'index.mjs')
  renameSync(entry,entry+'.old')
  writeFileSync(entry,"throw Error('private details '+import.meta.url)")
  reject('load-failed')
  renameSync(entry+'.old',entry)
  assert.equal(probe().runtime.version,pack.version)
  const table=[]
  for(const name of api.templateNames){
    const d=api.constitute(api.templateWorld(name))
    assert.deepEqual(d,api[name+'World']())
    assert.deepEqual(d,installed.templateWorld(name))
    assert.deepEqual(d,browser.templateWorld(name))
    const result=JSON.parse(node(agent,[saves],JSON.stringify({op:'create',ref:name,template:name})))
    if(d.shrine){
      const {recipes,...intent}=result.definition
      assert.deepEqual(intent,d)
      assert.deepEqual(recipes[d.shrine.at].manifest,api.manifestHarbour(d).manifest)
    }else assert.deepEqual(result.definition,d,name)
    const inspection=JSON.parse(node(join(runtime,'world/cli.mjs'),[join(saves,name),'inspect']))
    assert.deepEqual(inspection.state,result.state)
    const studio=JSON.parse(node(join(root,'world/studio.mjs'),[saves],JSON.stringify({op:'open',ref:name})))
    assert.deepEqual(studio.state,result.state,name)
    assert.ok(studio.svg.includes('<svg'))
    table.push({name,resident:d.resident,regions:Object.values(d.regions),features:
      ['time','inquiries','embodiment','attention','cosmos','agency'].filter(k=>d[k])})
  }
  console.log(JSON.stringify({version:pack.version,historyChecked:process.argv.includes('--history'),
    actions:api.actionNames,templates:table,embedded:Object.keys(bundle.modules).sort()},null,2))
}finally{rmSync(scratch,{recursive:true,force:true})}
