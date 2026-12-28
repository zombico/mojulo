import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {trials,stepwise} from './launch.mjs'
import {gas,fly} from './course.mjs'
const root=process.argv[2]
if(!root)throw Error('Supply the parent folder of recorded trials')
const rows=trials.map(t=>{
  const dir=join(root,t.id)
  const n=stepwise(t)?gas:1
  assert.equal(readdirSync(dir).length,n,t.id)
  const read=i=>readFileSync(join(dir,i+'.txt'),'utf8').trim()
  const path=read(n)
  fly(path)
  assert.equal(path.length,gas)
  for(let i=1;i<n;i++)assert.equal(read(i),path.slice(0,i))
  return {id:t.id,path}
})
console.log(JSON.stringify(rows,null,2))
