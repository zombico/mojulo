import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {microns,squared} from './ruler.mjs'
import {trials,brief,validate,positions,pair,station,sample,measure} from './bench.mjs'
import {audit,reference,square,csv,evaluate,summary} from './audit.mjs'
import {drift} from './revision.mjs'
import {swap} from './swap.mjs'
import {score,mask,frontier} from '../star-platinum-01/frontier.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const records=JSON.parse(read('submissions.json'))
assert.equal(squared('0.015m','-2cm'),625000000n)
assert.equal(microns('25000um'),microns('25mm'))
assert.equal(microns('-0.000001m'),-1n)
for(const v of ['1kg','NaN','1e4mm','0.0001mm','5',''])assert.throws(()=>microns(v))
for(const bad of ['ab,ba,cd,ef,gh,ij','ab,cd','ab,cd,ef,gh,ij,kl,mn','ab,cd,ef,gh,ij,kk'])
  assert.throws(()=>validate(bad))

assert.equal(new Set(trials.map(t=>t.id)).size,32)
for(const t of trials){
  const board=positions(t),b=brief(t)
  assert.equal(new Set(board.map(p=>p.id)).size,28)
  assert.equal(b.includes('Index'),'AB'.includes(t.arm))
  assert.equal(b.includes('Claim rules'),t.arm==='A')
  assert.equal(b.includes(' | ' + microns(board[0].at)+' um'),t.arm!=='D')
  for(const a of board){
    const match=board.filter(r=>r!==a&&Math.abs(reference(r.at)-reference(a.at))<=4000)
    assert.equal(match.length,1)
    assert.equal(station(t,a.id+match[0].id),a.p)
    assert.equal(microns(a.at),BigInt(reference(a.at)))
  }
  for(let p=0;p<14;p++)assert.equal(squared(...sample(t,p)),BigInt(square(t,p)))
  const best=frontier(t.duty,6)
  const plan=[...best.best[0]].map(k=>pair(t,k.charCodeAt(0)-65)).join(',')
  const test={plan,labels:'a,b,c,d,e,f',bits:'000000',squares:'0,0,0,0,0,0'}
  assert.equal(audit(t,test).coverage,best.top)
  const badPair=board[0].id+board.find(r=>r.p!==board[0].p).id
  const broken={...test,plan:[badPair,...plan.split(',').slice(1)].join(',')}
  assert.equal(audit(t,broken).linked,5)
  assert.ok(measure(t,broken.plan).includes('NO LINK'))
}
const data=evaluate(records)
assert.throws(()=>evaluate(records.slice(1)))
assert.equal(csv(data),read('results.csv'))
assert.equal(csv(summary(data)),read('summary.csv'))
assert.equal(csv(drift(records)),read('revision.csv'))
assert.equal(csv(swap(data)),read('swap.csv'))
for(const r of data){
  assert.equal(r.coverage,score(r.duty,mask(r.route.replace(/[-*]/g,''))))
  assert.ok(r.coverage<=r.best)
}
const root=mkdtempSync(join(tmpdir(),'sky03-'))
try{
  const t=trials[0],r=records.find(r=>r.id===t.id)
  const run=(...args)=>spawnSync(process.execPath,[
    fileURLToPath(new URL('./launch.mjs',import.meta.url)),root,t.id,...args
  ],{encoding:'utf8'})
  assert.equal(run('brief').stdout,brief(t))
  assert.notEqual(run('finish',r.bits,r.squares).status,0)
  assert.equal(run('lock',r.plan,r.labels).stdout.trim(),measure(t,r.plan))
  assert.notEqual(run('lock',r.plan,r.labels).status,0)
  assert.equal(run('finish',r.bits,r.squares).status,0)
  assert.notEqual(run('finish',r.bits,r.squares).status,0)
  assert.deepEqual(JSON.parse(readFileSync(join(root,t.id,'result.json'))),r)
}finally{rmSync(root,{recursive:true,force:true})}
console.log('PASS 32 planners, 192 purchases, execution audit, revised tolerances and decision locks')
