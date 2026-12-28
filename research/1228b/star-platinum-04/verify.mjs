import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {score,mask} from '../star-platinum-01/frontier.mjs'
import {stations,targets,relay,fly,gas,enumerate} from './course.mjs'
import {computer,vector,bearings} from './navigator.mjs'
import {courses,trials,panel,brief} from './launch.mjs'
import {sweep} from './withdraw.mjs'
import {pooled} from './pooled.mjs'
import {repeats,encode,decode,card} from './repeat.mjs'
import {evaluate,summary,csv} from './audit.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
assert.deepEqual(computer(),courses)
assert.equal(new Set(trials.map(t=>t.id)).size,32)
for(const p of ['AA','GJCHLBD','F','X','E','K'])assert.throws(()=>fly(p))
assert.equal(fly('ABC'),mask('ABCE'))
assert.equal(fly('ACB'),mask('ABC'))
assert.equal(fly('JLCH'),mask('JLCHEK'))
assert.equal(fly('GHI'),mask('GHIF'))
// Alternate implementation counts the reachable sets and consecutive bonuses.
const reachable=new Set()
for(let n=0;n<=gas;n++)enumerate(n,(p,m)=>{
  let expected=mask(p)
  for(const [pair,key] of Object.entries(relay))if(p.includes(pair))expected|=mask(key)
  assert.equal(m,expected)
  reachable.add(m)
})
for(const d of targets){
  for(const m of reachable)assert.equal(vector(d,m).reduce((a,b)=>a+b,0),score(d,m))
  const c=courses[d]
  assert.equal(c.all.n,60480)
  assert.equal(c.sameSet.n,720)
  assert.equal(score(d,fly(c.route)),6)
  for(let i=0;i<6;i++){
    const path=c.route.slice(0,i)
    const options=bearings(d,path)
    assert.equal(options.length,stations.length-i)
    for(const {angle,k,gain,delta} of options){
      assert.ok(delta.every(x=>x>=0))
      assert.equal(gain,score(d,fly(path+k))-score(d,fly(path)))
      assert.ok(gain===0?angle===null:angle>=0&&angle<=90)
    }
  }
}
const patterns=sweep()
assert.equal(patterns.length,256)
for(const p of patterns){
  const n=Array.from({length:6-p.shown},(_,j)=>9-p.shown-j).reduce((a,b)=>a*b,1)
  assert.equal(p.options,n)
  assert.ok(p.full>0)
}
assert.equal(csv(patterns),read('sweep.csv'))
const records=JSON.parse(read('submissions.json'))
const data=evaluate(records)
assert.throws(()=>evaluate(records.slice(1)))
assert.throws(()=>evaluate([...records.slice(1),records[1]]))
assert.equal(csv(data),read('results.csv'))
assert.equal(csv(summary(data)),read('summary.csv'))
for(const r of data){
  assert.equal(r.correct<=r.recovered&&r.recovered<=r.omitted,true)
  assert.equal(r.orderingLoss+r.selectionLoss,6-r.coverage)
  assert.ok(r.orderingLoss>=0&&r.selectionLoss>=0)
}
const repeatsRaw=JSON.parse(read('repeat.json'))
for(const r of repeatsRaw)assert.equal(r.path,decode(r.shown))
for(const t of repeats){
  assert.equal(decode(encode(t.pattern)),t.pattern)
  if(t.arm==='two')assert.ok(card(t).includes(encode(t.pattern)))
  for(const p of Object.keys(relay))assert.ok(card(t).includes(encode(p)))
}
const rerun=evaluate(repeatsRaw,repeats)
assert.equal(csv(rerun),read('repeat.csv'))
assert.equal(csv(summary(rerun)),read('repeat-summary.csv'))
assert.equal(csv(pooled([...data,...rerun])),read('pooled.csv'))
assert.ok([...data,...rerun].every(r=>r.orderingLoss===0))
const root=mkdtempSync(join(tmpdir(),'sextant04-'))
try{
  for(const arm of ['free','live']){
    const t=trials.find(t=>t.arm===arm)
    const run=(...args)=>spawnSync(process.execPath,[
      fileURLToPath(new URL('./launch.mjs',import.meta.url)),root,t.id,...args
    ],{encoding:'utf8'})
    assert.equal(run('brief').stdout,brief(t))
    assert.notEqual(run('pick','Z').status,0)
    const route=courses[t.d].route
    if(arm==='live'){
      let path=''
      for(const k of route){
        path+=k
        const res=run('pick',k)
        assert.equal(res.status,0)
        if(path.length<gas)assert.equal(res.stdout.trim(),'Committed '+path+'\n'+panel(t,path))
      }
    }else assert.equal(run('pick',route).status,0)
    assert.notEqual(run('pick',arm==='live'?'A':route).status,0)
  }
}finally{rmSync(root,{recursive:true,force:true})}
console.log('PASS 40 fresh flights, 241,920 scored routes, 256 waypoint patterns and six-visit locks')
