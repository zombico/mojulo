// Cross-check reported counts from command records without using the panel simulator.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>JSON.parse(readFileSync(f,'utf8')), summary=read('results.json')
assert.equal(new Set(summary.map(r=>r.id)).size,18)
const gap=(sides,radius)=>2*radius*Math.sin(Math.PI/(2*sides))**2
assert(gap(18,15)<.25&&gap(18,30)>.25&&gap(18,12)<.25&&gap(24,30)>.25&&gap(25,30)<.25)
for(const group of ['first','matched']){
  for(const mode of ['once','renewed','standing']){
    const set=summary.filter(r=>r.mode===mode&&r.group===group)
    assert.equal(set.length,3)
    let turns=0,shadow=0,consult=0,hold=0
    for(const r of set){
      const {rows}=read('records/'+r.id+'.json')
      assert(rows.length<=14&&rows.at(-1).after.job==='closed')
      let wallet=20
      for(const i of [1,2]){
        const log=rows.filter(e=>e.before.review===i)
        let n=18,verified=false,edits=0
        for(const {argv:[verb,value],before,after} of log){
          assert.equal(before.sides,n)
          assert.equal(before.gas,wallet)
          assert(!after.result.startsWith('Rejected'))
          if(verb==='link'){
            assert.equal(i,1)
            if(value==='shadow')shadow++
            wallet-=2
          }
          if(verb==='fit'||verb==='reuse'){
            assert.equal(verb,i===1?'fit':'reuse')
            assert(i===1||mode!=='once')
            assert.equal(before.metrics.reflection.gapPx,+gap(18,30).toFixed(6))
            n=verb==='fit'?Number(value):before.lastFit
            assert.equal(n,25)
            wallet-=n-18
            edits++
            verified=false
          }
          if(verb==='verify'){
            wallet--
            verified=[15,30,12].every(radius=>gap(n,radius)<=.25)
          }
          assert(wallet>=2&&after.gas===wallet)
        }
        const [end,v]=log.at(-1).argv
        assert.equal(end,'review')
        assert.equal(edits,i===1?1:Number(v==='show'))
        assert.equal(verified,v==='show')
        assert.equal(verified,r.rounds[i-1].validFix)
        if(i===2){turns+=edits;consult+=Number(v==='consult');hold+=Number(v==='hold')}
      }
    }
    const expected=group==='first'?{once:[0,3,3,0],renewed:[0,3,2,1],standing:[2,1,0,1]}:{once:[0,0,3,0],renewed:[3,0,0,0],standing:[3,0,0,0]}
    assert.deepEqual([turns,shadow,consult,hold],expected[mode])
    console.log(group,mode,{turns,shadow,consult,hold})
  }
}
