import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {trials,validate} from './bench.mjs'
import {checkAudit,checkLabels} from './launch.mjs'
const root=process.argv[2]
if(!root)throw Error('Supply the path containing the trial folders')
const records=trials.map(({id})=>{
  const read=key=>JSON.parse(readFileSync(join(root,id,key+'.json'),'utf8'))
  const r=read('result')
  assert.deepEqual(r,{id,...read('plan'),bits:r.bits,squares:r.squares})
  validate(r.plan)
  checkLabels(r.labels)
  checkAudit(r.bits,r.squares)
  return r
})
process.stdout.write('[\n'+records.map(r=>'  '+JSON.stringify(r)).join(',\n')+'\n]\n')
