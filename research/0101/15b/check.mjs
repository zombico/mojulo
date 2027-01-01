// Run with Node 24, no dependencies. Synthetic availability is injected only
// here. Production reads resident and available memory inside the process.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {session, admission} from '../../../control/lib/machine/wake.mjs'
import {inheritConcept, resumeConcept, simulateConcept} from '../../../control/lib/world/concept.js'
import {rehearseChoices} from '../../../control/lib/world/choices.js'

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)))
const watch=read('../03/watch.json'), visit=read('../15/visit.json')
const first={model:watch.model}, heavy=visit[0].args, play=read('../12/mill.json')
const direct=simulateConcept(first.model)
const h=inheritConcept(watch)
const expected=[direct,h,resumeConcept(h.resume),rehearseChoices(play.play)]
const jobs=[first,{inherit:watch},{resume:h.resume},play,...visit.map(c=>c.args)]
const cli=fileURLToPath(new URL('../../../control/scripts/mcp-stdio.mjs',import.meta.url))
function call(input,...args){
  const proc=spawnSync(process.execPath,[cli,'machine','run',...args],{input,encoding:'utf8',timeout:60000})
  assert.ifError(proc.error)
  return {status:proc.status,rows:proc.stdout.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line))}
}
const ample={rss:40,available:4096}
const tight={rss:90,available:260}
assert.equal(admission(ample,100,60).fits,true)
assert.equal(admission(ample,100,61).fits,false)
assert.equal(admission(tight,Infinity,5).fits,false)
assert.equal(admission({...ample,available:0},Infinity,1).fits,false)
const owner=session({measure:()=>ample})
try{
  const ready=owner.run(first)
  await assert.rejects(owner.run(heavy),/previous request/)
  assert.deepEqual((await ready).result,direct)
  for(const [i,job] of jobs.entries()){
    const {status,result,decision}=await owner.run(job)
    assert.equal(status,'ok')
    if(i<4)assert.deepEqual(result,expected[i])
    else assert.equal(createHash('sha256').update(JSON.stringify(result)).digest('hex'),visit[i-4].digest)
    assert.equal(decision.state,i===3||i===4?'extend':'reuse')
    assert.equal(decision.loaded.includes('sword'),i>=4)
  }
  for(const bad of [{...first,...heavy},{ref:'closed'},null,{toString:{}},{script:'x'},{}])
    await assert.rejects(owner.run(bad),/alone/)
  assert.equal((await owner.run({model:{}})).status,'error')
  assert.equal((await owner.run(first)).decision.state,'start')
}finally{await owner.release()}

// A drop between jobs forces a release and a fresh check. An unknown or
// deferred request never runs the full CLI. Restoring capacity permits retry.
let memory=ample
const changes=session({measure:()=>memory})
try{
  assert.equal((await changes.run(heavy)).status,'ok')
  memory=tight
  const skip=await changes.run(first)
  assert.equal(skip.status,'deferred')
  assert.equal(skip.decision.released.state,'extend')
  assert.ok(!('result' in skip))
  memory=ample
  const retry=await changes.run(first)
  assert.deepEqual(retry.result,direct)
  assert.deepEqual(retry.decision.loaded,['concept'])
}finally{await changes.release()}

// An idle heavy family can make even a light job too expensive. Allow the
// same request to start clean when the post-release reading permits it.
const readings=[ample,ample,tight,ample,ample]
const reclaim=session({measure:()=>readings.shift()})
try{
  assert.equal((await reclaim.run(heavy)).status,'ok')
  const recovered=await reclaim.run(first)
  assert.equal(recovered.decision.released.fits,false)
  assert.equal(recovered.decision.state,'start')
  assert.deepEqual(recovered.decision.loaded,['concept'])
  assert.deepEqual(recovered.result,direct)
  assert.equal(readings.length,0)
}finally{await reclaim.release()}

// Force a cold-start underestimate. The next cold admission must remember
// the observed rise even after the worker itself has gone away.
const samples=[ample,{rss:100,available:256},{rss:40,available:316}]
const learning=session({measure:()=>samples.shift()})
try{
  assert.equal((await learning.run(first)).decision.releasedAfter,true)
  const next=await learning.run(first)
  assert.equal(next.status,'deferred')
  assert.equal(next.decision.need,75)
}finally{await learning.release()}

const line=JSON.stringify(first)
const blocked=call(line,'--memory-mib','1')
assert.equal(blocked.status,2)
assert.equal(blocked.rows[0].status,'deferred')
const invalid=call(['{',JSON.stringify({ref:'a'}),line].join('\n'))
assert.equal(invalid.status,1)
assert.deepEqual(invalid.rows.map(r=>r.status),['error','error','ok'])
assert.deepEqual(invalid.rows.at(-1).result,direct)
assert.equal(call('x'.repeat(65537)).status,1)
assert.equal(call(line,'--memory-mib','-1').status,1)
assert.equal(call('').status,1)
console.log('Ten matching requests. Passed load, reuse, release, retry, admission, invalid input and CLI status checks.')
