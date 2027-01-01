// Run in a fresh directory, including an independent process per author request.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const dir=mkdtempSync(join(tmpdir(),'mojulo-visit-'))
const read=name=>readFileSync(join(dir,name),'utf8')
const saved=()=>JSON.parse(read('save.json'))
function call(q){
  const raw=typeof q==='string'?q:JSON.stringify(q)
  return JSON.parse(execFileSync(join(dir,'call'),[],{input:raw,encoding:'utf8',stdio:'pipe'}))
}
function negativeTests(){
  const book={title:'Bench',promise:'Test a swing',from:'versus-fighter',
    locations:{gate:{duration:1,topple:true,stagger:1,lead:18}},rules:'sword'}
  const trials=[{at:'gate',keys:'.'}]
  assert.ok(call('{').error)
  assert.ok(!existsSync(join(dir,'save.json')))
  const a=call({op:'draft',book,trials})
  assert.equal(a.call,2)
  assert.ok(a.results[0].events.some(([,kind])=>kind==='signal'))
  const initial=read('save.json')
  assert.ok(call({op:'revise',set:{title:'Rejected'},trials:[{at:'gate',keys:'G'.repeat(25)}]}).error)
  assert.equal(read('save.json'),initial)
  const b=call({op:'revise',set:{feedback:{[a.results[0].outcome]:'moment.sparks'}},trials})
  const {effect,...rest}=b.results[0]
  assert.ok(effect.ops>0)
  assert.deepEqual(rest,a.results[0])
  assert.ok(call({op:'keep',note:'Replay',trials}).kept)
  assert.ok(call({op:'revise',set:{title:'Frozen'}}).error)
  assert.equal(saved().book.title,'Bench')
  assert.throws(()=>call({op:'read'}),/Visit exhausted/)
  console.log('PASS · rejected requests charged, atomic revision, independent effects, freeze and budget')
}
try{
  execFileSync(process.execPath,['research/0101/11/start.mjs',dir,'orient'])
  assert.match(read('ORIENTATION.md'),/Studio · game \/ guide/)
  if(process.argv.includes('--negative'))negativeTests()
  else{
    const visit=JSON.parse(readFileSync(new URL('visit.json',import.meta.url)))
    assert.ok(visit.length>0 && visit.length<=6)
    for(const [i,{request,reply}] of visit.entries()){
      const got=call(request)
      assert.deepEqual(got,reply)
      console.log(i+1,request.op,got.error??got.results?.map(r=>r.outcome).join(' '))
    }
    assert.ok(saved().kept)
    console.log('PASS · visit replayed')
  }
}finally{rmSync(dir,{recursive:true,force:true})}
