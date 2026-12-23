import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,cpSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {check} from './oracle.mjs'
const root=mkdtempSync(join(tmpdir(),'story-'))
const load=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const cli=fileURLToPath(new URL('pcb.mjs',import.meta.url))
const hash=data=>createHash('sha256').update(data).digest('hex')
const project='settlement.json', installed='.capabilities/escape.json'
function call(cwd,args,input='',bad=false,expected=null){
  const r=spawnSync(process.execPath,[cli,...args],{cwd,input:typeof input==='string'?input:JSON.stringify(input),encoding:'utf8',timeout:10000})
  assert.equal(r.status,bad?1:0,r.stderr+args)
  if(expected)assert.equal(hash(r.stdout),expected)
  return JSON.parse(bad?r.stderr:r.stdout)
}
function score(site,input,out){
  const {forecast,people,refuges}=input
  assert.equal(out.result.results.length,Object.keys(people).length)
  assert.deepEqual(out.evidence.map(x=>x.tide),[...new Set(forecast)])
  for(const [name,start] of Object.entries(people)){
    const r=out.result.results.find(x=>x.name===name)
    assert.equal(r.start,start)
    const first=forecast.findIndex(h=>h>=site.points.find(p=>p.id===start).z)
    assert.equal(r.firstWet,first<0?null:first)
    check(site,forecast,refuges,start,{state:r.status==='no escape'?'blocked':r.status,latest:r.departure,path:r.itinerary})
    if(r.status==='no escape')continue
    assert.equal(r.itinerary.length,forecast.length)
    assert.equal(r.paths.length,forecast.length-1)
    if(r.status==='stay')assert.ok(r.itinerary.every(x=>x===start))
    else{
      assert.ok(refuges.includes(r.refuge))
      assert.equal(r.itinerary.at(-1),r.refuge)
      assert.equal(r.arrival,r.paths.findLastIndex(x=>x!==null)+1)
    }
    r.paths.forEach((p,i)=>{
      const [a,b]=r.itinerary.slice(i,i+2)
      if(a===b)assert.equal(p,null)
      else assert.deepEqual(site.paths[p].slice(0,2).sort(),[a,b].sort())
    })
  }
}
try{
  const maker=join(root,'maker'),next=join(root,'next')
  mkdirSync(maker);mkdirSync(next)
  const seed=JSON.parse(load('../pcb-integration-01/trial/site.json'))
  call(maker,['create'],seed)
  const original=readFileSync(join(maker,project))
  assert.equal(hash(original),'02e4c3945424e28b7a8122e1055b82ed2f0eac4775e73dcf53f85ec13b49e60f')
  const source=load('trial/escape.mjs')
  const report={}
  for(const [user,wd] of [['author02',maker],['heir02',next]]){
    if(wd===next){
      cpSync(join(maker,project),join(next,project))
      cpSync(join(maker,installed),join(next,installed))
    }
    const calls=JSON.parse(load('trial/'+user+'.json'))
    for(const c of calls){
      assert.equal(c.status,0)
      const output=call(wd,c.args,c.input==='@escape.mjs'?source:c.input,false,c.outHash)
      if(c.args[0]==='run'){
        score(seed,JSON.parse(c.input),output)
        report[user]??=output
      }
    }
    assert.deepEqual(readFileSync(join(wd,project)),original)
    assert.equal(hash(readFileSync(join(wd,installed))),'53d09ad74fd4e0db532ac041806a8faaf2ef0f38b9f1a505dc55ed7a5f5ebc13')
  }
  const storm=JSON.parse(load('trial/storm.json'))
  const {digest}=report.author02
  const run=['run','escape','1']
  call(next,['install','escape'],source,true)
  call(next,['run','escape','0'],storm,true)
  call(next,run,{...storm,forecast:[]},true)
  call(next,run,{...storm,people:{Q:'nowhere'}},true)
  call(next,['remove','escape','wrong'],'',true)
  call(next,['remove','escape',digest])
  call(next,run,storm,true)
  assert.equal(call(next,[]).installed.length,0)
  call(next,['install','escape'],source)
  assert.deepEqual(call(next,run,storm),report.author02)
  const slot=join(next,installed), bytes=readFileSync(slot)
  writeFileSync(slot,bytes.toString().replace('bell','BELL'))
  call(next,run,storm,true)
  writeFileSync(slot,bytes)
  assert.deepEqual(readFileSync(join(next,project)),original)
  const cases=JSON.parse(load('cases.json'))
  const counts={};let n=0
  for(const {levels,refuges=storm.refuges,edit} of cases){
    writeFileSync(join(next,project),original)
    if(edit)call(next,['edit','1'],edit)
    const {site,revision}=call(next,['show'])
    const people=Object.fromEntries(site.points.map(p=>[p.id,p.id]))
    const input={forecast:levels,people,refuges}
    const out=call(next,['run','escape',String(revision)],input)
    score(site,input,out)
    for(const r of out.result.results){counts[r.status]=(counts[r.status]||0)+1;n++}
  }
  console.log(JSON.stringify({...report,cases:cases.length,checks:n,counts},null,2))
}finally{rmSync(root,{recursive:true,force:true})}
