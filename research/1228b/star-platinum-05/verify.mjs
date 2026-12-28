import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {table} from '../star-platinum-01/frontier.mjs'
import {bit,fly,gas,stations} from '../star-platinum-04/course.mjs'
import {computer} from './computer.mjs'
import {cases,screen} from './live.mjs'
import {compare} from './visits.mjs'
import {generate,csv,pilots,run} from './replay.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const visits=JSON.parse(read('visits.json'))
assert.deepEqual(visits.map(({path,...t})=>t),cases)
assert.equal(csv(compare(visits)),read('visits.csv'))
const data=generate()
for(const [key,rows] of Object.entries(data))assert.equal(csv(rows),read(key+'.csv'))
const live=data.pooled.filter(r=>r.mode==='live')
assert.equal(live.length,8)
assert.ok(live.every(r=>r.dominates&&r.passes===16384))
assert.equal(data.rows.filter(r=>r.mode==='live'&&r.dominates).length,16)
assert.ok(data.pooled.filter(r=>r.mode==='fixed').every(r=>!r.dominates))
assert.equal(compare(visits).filter(r=>r.better).length,5)

const size=4096
const pop=Array.from({length:64},(_,n)=>n.toString(2).split('1').length-1)
for(const {d,fixedPeak,fixedMin,adaptivePeak,adaptiveMin} of data.bounds){
  const c=computer(d),truth=table(d)
  // Independent settlement check. Group every compatible truth row by evidence,
  // even for formulas where comparing only extremal completions could fail.
  const groups=new Map()
  function unknown(m,w){
    if(!groups.has(m)){
      const yes=new Uint8Array(size),no=new Uint8Array(size)
      for(let i=0;i<size;i++){
        yes[i&m]|=truth[i]
        no[i&m]|=63^truth[i]
      }
      groups.set(m,yes.map((v,i)=>v&no[i]))
    }
    return groups.get(m)[w&m]
  }
  const rows=data.rows.filter(r=>r.d===d)
  assert.equal(rows.find(r=>r.mode==='reference').early,fixedPeak)
  for(const r of rows)if(r.passes===size){
    assert.ok(r.early<=adaptivePeak&&r.gas>=adaptiveMin)
    if(['fixed','reference'].includes(r.mode))assert.ok(r.early<=fixedPeak&&r.gas>=fixedMin)
  }
  for(const choose of pilots){
    const paths=run(c,choose)
    if(d==='R'){
      const unmarked=run(c,choose,'unmarked')
      paths.forEach(({path},w)=>{
        assert.equal(path,unmarked[w].path)
        assert.equal(path.slice(0,2),w&bit('D')?'DB':'DC')
      })
    }
    for(const [w,r] of paths.entries()){
      let total=0,bits=63
      for(let i=1;i<=r.path.length;i++){
        assert.ok(bits)
        bits=unknown(fly(r.path.slice(0,i)),w)
        total+=6-pop[bits]
      }
      assert.equal(bits,0)
      assert.equal(r.total,total+6*(gas-r.path.length))
    }
  }
  for(const t of visits.filter(t=>t.d===d)){
    const w=t.world
    for(let i=0;i<t.path.length;i++){
      const p=t.path.slice(0,i),m=fly(p),a=c.display(p,w)
      assert.deepEqual(a,c.display(p,w^(4095^m)))
      assert.deepEqual(c.display(p,w,'fixed'),c.display(p,4095^w,'fixed'))
      assert.equal(screen(t,p,c).startsWith('Finished'),false)
      assert.deepEqual(a.moves.map(k=>k.id),[...stations].filter(k=>!p.includes(k)))
      const before=unknown(m,w)
      assert.equal(before,c.unresolved(m,w))
      assert.ok(a.moves.find(k=>k.id===t.path[i]).safe)
      for(const move of a.moves){
        const next=fly(p+move.id),freq=Array(6).fill(0)
        let worlds=0,all=true
        for(let j=0;j<size;j++)if((j&m)===(w&m)){
          worlds++
          const after=unknown(next,j)
          if(after)all=false
          for(let k=0;k<6;k++)if((before^after)&(1<<k))freq[k]++
        }
        assert.deepEqual(move.delta,freq.map(n=>n/worlds))
        if(i===gas-1)assert.equal(move.safe,all)
      }
    }
    assert.equal(unknown(fly(t.path),w),0)
    assert.equal(screen(t,t.path,c),'Finished '+t.path)
  }
}
console.log('Star Platinum 05 passed. Eight rules × 16,384 cases, controls, bounds and eight live journeys.')
