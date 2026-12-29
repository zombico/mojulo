import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cases,volume} from '../unasked/world.mjs'
import {verifyLock} from '../unasked/bench.mjs'
import {observations,turns} from './turns.mjs'
import {catalog} from '../rulers/studies.mjs'
import {read,report} from '../rulers/tools.mjs'
verifyLock()
const {entries,protocol}=JSON.parse(readFileSync(new URL('../unasked/record.json',import.meta.url)))
let prefixes=0,largest=0
for(const {name,results} of entries){
  for(const [i,r] of results.entries()){
    let earlier
    for(let n=2;n<=r.ticks.length;n++){
      prefixes++
      const samples=observations(r,n)
      const z=turns(samples)
      assert.equal(samples.length,n)
      if(i>=16&&i<20){
        assert.equal(z.answers.length,0)
        assert.ok(z.reason)
        continue
      }
      assert.ok(z.answers.some(a=>Math.abs(a.value-volume(cases[i]))<=z.error+1e-8))
      if(earlier)assert.ok(z.answers.every(a=>earlier.includes(a.n)))
      earlier=z.answers.map(a=>a.n)
      for(const path of z.paths){
        const xy=path.xy
        for(let j=1;j<xy.length;j++){
          const [t,v]=xy[j],[t0,v0]=xy[j-1]
          assert.ok(Math.abs(v-v0)<=36*(t-t0)+1e-8)
        }
      }
      if(n<r.ticks.length)continue
      if(i<16){
        assert.equal(z.answers.length,1)
        largest=Math.max(largest,Math.abs(z.answers[0].value-r.result.litres))
        assert.ok(z.error<=protocol.toleranceLitres)
      }else{
        assert.deepEqual(z.answers.map(a=>Math.round(a.value)),name==='b'?[-96,24,144]:[24,144])
        if(name==='b'){
          const extra=observations(entries[0].results[i]).find(v=>v.k===20)
          const merged=turns([...samples,extra].sort((a,b)=>a.t-b.t))
          assert.deepEqual(merged.answers.map(a=>Math.round(a.value)),[24,144])
        }
        assert.ok(z.gaps.some(g=>g.a.t===5&&g.b.t===7&&g.offsets.length===2))
      }
    }
  }
  for(const [i,j] of protocol.twins)assert.deepEqual(observations(results[i]),observations(results[j]))
}
assert.ok(largest<.001)
const all=catalog()
assert.equal(all.length,8)
for(const st of all)for(const [j,s] of st.runs.entries()){
  const end=s.x.length-1
  for(const [a,b] of [[0,end],[0,1],[end-1,end],[Math.floor(end/3),Math.ceil(end*.8)]]){
    const rr=report(st,j,a,b)
    assert.deepEqual(rr.current,read(s,a,b))
  }
}
console.log('Math viewer · '+prefixes+' exposure prefixes, 72 final readings, 17 standard traces. Maximum volume rounding difference '+largest.toFixed(6)+' L.')
