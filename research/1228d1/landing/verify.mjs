import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {vaultPair} from '../science/illumination.mjs'
import {tool} from '../door/instrument.mjs'
const saved=name=>JSON.parse(readFileSync(new URL('evidence/'+name+'.json',import.meta.url)))
const {samples}=saved('motion'),{frames}=saved('bridge'),{styles,receivers}=saved('vault')
assert.equal(samples.length,11)
assert.equal(frames.length,7)
for(const row of samples)assert.equal(row.differences,0)
for(const row of frames)assert.equal(row.diff,0)
assert.equal(Object.keys(styles).length,6)
for(const row of Object.values(styles))assert.equal(row.diff,0)
for(const row of receivers){
  const {trial}=vaultPair(row.age,row.v)
  assert.ok(Math.abs(trial.result.transmission-row.dark.transmission)<1e-9)
  assert.equal(row.dark.transmission,row.lit.transmission)
}
for(const age of [4.5,6.5]){
  const find=v=>receivers.find(row=>row.age===age&&row.v===v)
  const a=find(0),b=find(1)
  assert.equal(Math.sign(b.dark.luma-a.dark.luma),age===4.5?-1:1)
  assert.equal(a.lit.hash,b.lit.hash)
}
function totals(method){
 const runs=[0,1,2,3].map(space=>tool.observe({space,method}))
 return ['n','different','tiles','cold'].map(k=>runs.reduce((v,r)=>v+r[k],0))
}
assert.deepEqual(totals(2),[4433706,0,1094,1024])
assert.deepEqual(totals(3),[4433706,0,19456,1024])
console.log('Browser records agree with the model at the plinth. Reference, selective, motion and bridge checks passed.')
