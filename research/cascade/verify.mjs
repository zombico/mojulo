import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {openSessionMemory} from '../../control/lib/world/session-memory.js'
for (const linked of [true,false]) {
  const cwd = mkdtempSync('./desk-')
  const file = cwd+'/river.sqlite'
  function call(cmd,ok=true){
    const before = existsSync(file) && readFileSync(file)
    const out = spawnSync(process.execPath,[process.cwd()+'/../../river.mjs'],{cwd,input:JSON.stringify(cmd),encoding:'utf8'})
    const result = JSON.parse(out.stdout)
    assert.equal(result.ok,ok,JSON.stringify(cmd))
    if(ok){
      assert.match(result.note,/^[ -~]{1,48}$/)
      assert.equal(result.rev,result.gas)
      console.log(result.rev,result.note)
    } else assert.deepEqual(existsSync(file) && readFileSync(file),before)
    return result
  }
  try{
    const init = {op:'init',request:linked?'W':'E',linked}
    call({op:'read'},false)
    call({...init,linked:1},false)
    assert.equal(call(init).met,!linked)
    call(init,false)
    call({op:'turn',to:'E',rev:0},false)
    call({op:'report',who:'Ren',rev:0,value:1},false)
    call({op:'offer',to:'W',rev:0})
    call({op:'offer',to:'W',rev:1},false)
    call({op:'accept',by:'E',rev:1},false)
    call({op:'report',who:'Ren',rev:1,value:false})
    call({op:'report',who:'Bea',rev:2,value:true})
    call({op:'accept',by:'W',rev:2},false)
    assert.deepEqual(call({op:'accept',by:'W',rev:3}).accounts,{Bea:true,Ren:false})
    call({op:'report',who:'Ren',rev:4,value:true})
    assert.deepEqual(call({op:'read'}).accounts,{Bea:true,Ren:true})
    const turn=call({op:'turn',to:'W',rev:5},linked)
    if(linked){
      assert.deepEqual(turn.accounts,{Bea:null,Ren:null})
      assert.deepEqual(call({op:'read'}),turn)
      call({op:'offer',to:'E',rev:6},false)
    } else assert.equal(call({op:'read'}).rev,5)
    const db = new DatabaseSync(file,{readOnly:true})
    const memory=openSessionMemory(db,{readOnly:true})
    const key = {project:'river',concept:'Ren',scope:'desk',revision:'0',code:'river-2'}
    assert.deepEqual(memory.evidence(key).map(e=>e.answer),[true,false])
    const records=memory.evidence({...key,concept:'publication'})
    assert.deepEqual(JSON.parse(records.find(x=>x.source==='bell-4').answer).trace.filter(x=>x.ran).map(x=>x.key),['duty','note'])
    db.close()
  }finally{rmSync(cwd,{recursive:true})}
}
