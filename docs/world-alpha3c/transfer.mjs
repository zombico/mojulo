import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {openSessionMemory,memoryRule} from '../../control/lib/world/session-memory.js'

const [file,phase]=process.argv.slice(2)
if (!file) {
  const dir=mkdtempSync(join(tmpdir(),'bellwater-'))
  try {
    for(const action of ['learn','restart','transfer','changed']) {
      execFileSync(process.execPath,[fileURLToPath(import.meta.url),join(dir,'episode.db'),action],{stdio:'inherit'})
    }
  } finally { rmSync(dir,{recursive:true,force:true}) }
} else {
  const {run,rain}=await import('../world-alpha3b/episode.mjs')
  const weather=phase==='transfer' ? t=>[1,2,5,7].includes(t%9) : rain
  const tie=Number(phase==='changed')
  const reference=run(phase,weather,'every',{tie})
  const db=new DatabaseSync(file,{readOnly:phase!=='learn'})
  const memory=openSessionMemory(db,{capacity:4,readOnly:phase!=='learn'})
  const keyFor=({weather,moisture})=>({
    project:'bellwater',concept:'lower retained volume',scope:'s19-market/two-covers/rupa-20s/v1',
    revision:'tie-'+tie, code:JSON.stringify([weather,moisture])
  })
  const lookup=memoryRule(memory,keyFor)
  let hits=0
  const events=[]
  const actual=run(phase,weather,'adaptive',{
    tie,
    recall(input) {
      const answer=lookup(input)
      if(answer!==undefined) hits++
      return answer
    },
    register(input,answer,tick) {
      events.push({key:keyFor(input),answer,source:'original/'+tick,kind:'verified',
        detail:JSON.stringify({tick,input,answer,check:'every-tick differential replay'})})
    }
  })
  for(const {t,selected,litres} of actual.history) {
    assert.equal(selected,reference.history[t].selected)
    assert.equal(litres,reference.history[t].litres)
  }
  if(phase==='learn') assert.equal(memory.record(events),6)
  if(phase==='restart') assert.equal(actual.moments,0)
  if(phase==='changed') {
    assert.equal(hits,0)
    assert(actual.moments>0)
  }
  console.log({phase,hits,reviews:actual.moments,publications:actual.changes})
  db.close()
}
