import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {openSessionMemory} from '../../control/lib/world/session-memory.js'

const dir=mkdtempSync(join(tmpdir(),'mojulo-session-'))
const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
function learn(memory,project,tape,round) {
  const batch=[]
  for(let row=0;row<16;row++) {
    const offset=((round-1)*16+row)*10
    const trial=tape.slice(offset,offset+10)
    const [d,,,a,revision,b]=trial
    for(let slot=0;slot<2;slot++) {
      const route=Number(trial[6+slot])
      const source=d+trial.slice(1,3)+'/'+slot
      const kind=trial[8+slot]==='1'?'match':'miss'
      const detail=JSON.stringify({round,trial})
      batch.push({source,kind,detail,answer:route>>1,
        key:{project,concept:'priority',scope:'shared',revision,code:a}})
      batch.push({source,kind,detail,answer:route%2,
        key:{project,concept:'limit',scope:d,revision:'0',code:b}})
    }
  }
  assert.equal(memory.record(batch),64)
}

function run(name) {
  const path=join(dir,name+'.sqlite')
  const events=read(name+'-events'), truth=read(name+'-answers')
  const db=new DatabaseSync(path)
  try {
    const memory=openSessionMemory(db)
    for(let round=0;round<=8;round++) {
      if(round) events.forEach(([,tape],i)=>learn(memory,String(i),tape,round))
      if(name==='confirm' && round<8) continue
      const revisions=events.map(([flips])=>round>4?flips:'')
      const predictions=JSON.parse(execFileSync(process.execPath,[
        fileURLToPath(new URL('read.mjs',import.meta.url)),path,JSON.stringify(revisions)
      ],{encoding:'utf8'}))
      let correct=0, total=0, review=0, wrong=0
      predictions.forEach((panel,i)=>panel.forEach(([vote,fallback],j)=>{
        const expected=Number(truth[i][Number(round>4)][j])
        total++
        if(vote===expected) correct++
        if(fallback===null) review++
        else if(fallback!==expected) wrong++
      }))
      assert.equal(total,name==='main'?1536:4608)
      console.log({name,round,total,correct,percent:(100*correct/total).toFixed(1),review,wrong})
      if(round===8 && name==='main') assert.equal(correct,1488)
      if(round===8 && name==='confirm') assert.equal((100*correct/total).toFixed(1),'95.7')
    }
  } finally { db.close() }
}
try { run('main'); run('confirm') }
finally { rmSync(dir,{recursive:true,force:true}) }
