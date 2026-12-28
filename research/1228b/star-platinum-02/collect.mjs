import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {checkDirect,trials,validate} from './sky.mjs'

// A study operator can capture a separate cohort without editing the reference.
const root=process.argv[2],direct=process.argv.includes('--direct')
if(!root)throw Error('Supply the path containing one folder per pilot')
const results=trials.map(t=>{
  const read=name=>JSON.parse(readFileSync(join(root,t.id,name+'.json'),'utf8'))
  assert.equal(read('id'),t.id)
  const r=read('result')
  assert.deepEqual(r,{id:t.id,...read('lock'),five:r.five})
  if(direct)checkDirect(r)
  else validate(t,r)
  return r
})
process.stdout.write('[\n'+results.map(r=>'  '+JSON.stringify(r)).join(',\n')+'\n]\n')
