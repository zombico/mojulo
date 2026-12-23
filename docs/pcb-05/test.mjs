import {performance,connectFlag} from './host.mjs'
import {cases,transfer} from './cases.mjs'
import {execFileSync} from 'node:child_process'
import {writeFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('.',import.meta.url))
const sandbox=mkdtempSync(join(tmpdir(),'tour05-'))
const copy=(name,out)=>cpSync(join(root,name),join(sandbox,'docs/pcb-05',out||name))
const results={}
try{
 for(const f of ['host.mjs','runner.mjs','acquired/instrument.mjs','../pcb-04/engine.mjs','../pcb-04/tour.mjs','../../control/lib/world/contracts.js'])copy(f)
 const execute=(mode,snapshots)=>JSON.parse(execFileSync(process.execPath,['docs/pcb-05/runner.mjs',mode],{cwd:sandbox,input:JSON.stringify(snapshots),maxBuffer:32*1024*1024}))
 for(const [name,tests] of Object.entries({explicit:cases,transfer})){
   const make=performance(), inputs=tests.map(([,feeds,beat,lag])=>make(feeds,beat,lag).facts)
   const off=execute('off',inputs),on=execute('on',inputs),cold=execute('cold',inputs)
   const restart=execute('on',inputs)
   const path=join(sandbox,'docs/pcb-05/acquired/instrument.mjs')
   rmSync(path)
   const remove=execute('off',inputs)
   copy('acquired/instrument.mjs')
   const again=execute('on',inputs)
   assert.deepEqual(restart,on)
   assert.deepEqual(remove,off)
   assert.deepEqual(again,on)
   assert.deepEqual(cold.map(r=>r.answers),on.map(r=>r.answers))
   const rows=tests.map(([title,,,lag,...expected],i)=>{
     const actual=['A','B'].map(t=>on[i].answers[t+'.extra'])
     for(const [j,t] of ['A','B'].entries()){
       assert.equal(off[i].answers[t+'.go'],'Play')
       assert.equal(on[i].answers[t+'.go']==='Play',actual[j]==='pass')
     }
     return {title,expected,actual,ran:on[i].checks.filter(c=>c.ran).map(c=>c.key[0])}
   })
   const n=(pred)=>rows.reduce((a,r)=>a+r.actual.filter((v,j)=>pred(v,r.expected[j])).length,0)
   results[name]={townChecks:2*rows.length,inspections:rows.reduce((a,r)=>a+r.ran.length,0),
     requiredHolds:n((v,e)=>e==='hold'),misses:n((v,e)=>v==='pass'&&e==='hold'),overholds:n((v,e)=>v!=='pass'&&e==='pass'),unknown:n(v=>v==='unknown'),exact:n((v,e)=>v===e),rows}
 }
 const original=performance()([],4,0).facts
 original['B.sideCaption']=true
 const unconnected=execute('on',[original])[0].answers['B.go']
 assert.equal(unconnected,'Play')
 const wired=connectFlag(original,'B')
 results.connectedFlag=execute('on',[wired])[0].answers['B.go']
 assert.equal(results.connectedFlag,'Hold · unknown')
 const challenge={...original,'B.challenge':true}
 const stillHeld=execute('on',[challenge])[0].answers['B.go']
 assert.notEqual(stillHeld,'Play')
 results.originalFlag=unconnected
 results.existingHold=stillHeld
 console.log(JSON.stringify(results))
 writeFileSync(join(root,'results.json'),JSON.stringify(results,null,2)+'\n')
}finally{rmSync(sandbox,{recursive:true,force:true})}
