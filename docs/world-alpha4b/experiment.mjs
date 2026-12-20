// Study-only source substitutions preserve the director's original submission.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {immutableData} from '../../control/lib/world/contracts.js'
const source=readFileSync(new URL('./director.mjs',import.meta.url),'utf8')
const observations=immutableData(JSON.parse(readFileSync('observations.json')))
const cameras=Object.values(observations)
const variants={
  original:source,
  fixed:source.replace('.30*(1-attempts/limit)+.025','.173828125'),
  reversed:source.replace('1-attempts/limit','(attempts-1)/limit'),
  restart:source.replace('attempts%8 ? winner : ensemble','ensemble')
}
assert.equal(new Set(Object.values(variants)).size,4)
const results={}
for(const [name,code] of Object.entries(variants)){
  const {direct,judge}=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport {judge}').toString('base64'))
  const scores=[]
  for(let seed=1;seed<=24;seed++){
    const {final,attempts}=await direct({observations,budget:8,limit:128,seed})
    assert.equal(attempts,128)
    scores.push(judge(final,cameras,1))
  }
  results[name]=scores
  console.log(name,{mean:scores.reduce((a,b)=>a+b)/scores.length,
    originalWins:scores.filter((s,i)=>results.original[i]>s).length,
    ties:scores.filter((s,i)=>results.original[i]===s).length})
}
