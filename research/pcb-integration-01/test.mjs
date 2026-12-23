import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {full,machine} from '../../docs/pcb-04/engine.mjs'
import {evaluateSite} from './site.mjs'

const dir=mkdtempSync(join(tmpdir(),'rattle-'))
const cli=fileURLToPath(new URL('../../pcb.mjs',import.meta.url))
const load=file=>readFileSync(new URL('./trial/'+file,import.meta.url),'utf8')
const saved=()=>readFileSync(join(dir,'settlement.json'),'utf8')
const cmd=(args,input,fail=false)=>{
  const r=spawnSync(process.execPath,[cli,...args],{cwd:dir,encoding:'utf8',input:input?JSON.stringify(input):''})
  assert.equal(r.status,fail?1:0,r.stderr)
  return JSON.parse(fail?r.stderr:r.stdout)
}
// Independent shortest hop count by all-pairs relaxation. No dependency engine.
function verify(s,answers){
  const ids=s.points.map(p=>p.id),at=id=>ids.indexOf(id)
  const dist=ids.map((u,i)=>ids.map((v,j)=>i===j?0:Infinity))
  const edge=dist.map(row=>row.slice())
  s.paths.forEach(([a,b,h],k)=>{
    const i=at(a),j=at(b)
    const ok=Math.min(h,s.points[i].z,s.points[j].z)>s.tide
    assert.equal(answers['open:'+k],ok)
    if(ok)edge[i][j]=edge[j][i]=dist[i][j]=dist[j][i]=1
  })
  for(let k=0;k<ids.length;k++)for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)
    dist[i][j]=Math.min(dist[i][j],dist[i][k]+dist[k][j])
  const route=JSON.parse(answers.route),[a,b]=s.trip
  assert.equal(dist[at(a)][at(b)],route.length?route.length-1:Infinity)
  if(route.length){
    assert.equal(route[0],a); assert.equal(route.at(-1),b)
    for(let i=1;i<route.length;i++)assert.equal(edge[at(route[i-1])][at(route[i])],1)
  }
}
try{
  const calls=JSON.parse(load('calls.json'))
  let before
  for(const c of calls){
    const result=cmd(c.args,c.input)
    assert.equal(c.status,0);assert.equal(c.error,'')
    assert.deepEqual(result,c.result)
    if(result.map)assert.equal(readFileSync(join(dir,result.map),'utf8'),load(result.map))
    if(c.args[0]==='create')before=saved()
    if(before)assert.equal(saved(),before)
  }
  assert.equal(createHash('sha256').update(before).digest('hex'),'02e4c3945424e28b7a8122e1055b82ed2f0eac4775e73dcf53f85ec13b49e60f')
  const initial=JSON.parse(before).data
  assert.deepEqual(initial.site,JSON.parse(load('site.json')))
  const actual=cmd(['preview','1'],{tide:2})
  assert.equal(actual.reused,12)
  assert.equal(actual.ran.length,19)
  assert(!actual.ran.some(k=>k.startsWith('climb:')))
  assert.equal(actual.clocks.world,0);assert.equal(actual.clocks.speculative,1)
  assert.deepEqual(actual.route,[])
  assert.deepEqual(JSON.parse(initial.answers.route),['quay','steps','gate','smokehouse'])
  let trace=[]
  for(let n=0;n<180;n++){
    const s=structuredClone(initial.site)
    s.tide=n<2?n*2:n%17-2
    if(n>1){s.points[n%8].z=n%11;s.paths[n%11][2]=n%6}
    const {rules,facts}=evaluateSite(s)
    const inc=machine(rules,JSON.parse(JSON.stringify(trace)))(facts)
    trace=inc.trace
    assert.deepEqual(inc.answers,full(rules,facts))
    verify(s,inc.answers)
  }
  for(const [args,p] of [[['edit','0'],{tide:2}],[['edit','1'],{trip:['missing','gate']}],[['preview','1'],{decks:{99:9}}],[['create'],initial.site]]){
    cmd(args,p,true);assert.equal(saved(),before)
  }
  assert.equal(cmd(['edit','1'],{tide:0}).unchanged,true)
  assert.equal(saved(),before)
  const note=cmd(['edit','1'],{story:'Only the story changed.'})
  assert.deepEqual(note.ran,[]);assert.equal(note.revision,2)
  const local=cmd(['edit','2'],{decks:{0:0}})
  assert.deepEqual(local.ran,['open:0','route']);assert.deepEqual(local.route,[])
  assert.equal(cmd(['history']).length,3)
  cmd(['edit','2'],{tide:0},true)
  const bad=JSON.parse(saved());bad.data.trace[0].value='damaged'
  writeFileSync(join(dir,'settlement.json'),JSON.stringify(bad))
  assert.match(cmd(['show'],null,true).error,/Unverified/)
  console.log('PASS · four recorded calls, both SVGs, 180 full and independent route checks, stale/invalid edits, no-op, prose, deck change, damaged state')
}finally{rmSync(dir,{recursive:true,force:true})}
