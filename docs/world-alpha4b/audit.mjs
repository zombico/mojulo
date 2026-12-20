import {direct} from './director.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {immutableData} from '../../control/lib/world/contracts.js'
import assert from 'node:assert/strict'

const observations=JSON.parse(readFileSync('observations.json'))
const tags=JSON.parse(readFileSync('tags.json'))
const locked=['karst','lip','buttress','apron','cascade','maple']
const outcomes=[]
for(const [budget,seed] of [[8,41],[5,41],[8,87]]){
  const args=immutableData({observations,budget,seed,limit:128})
  const result=immutableData(await direct(args))
  assert.deepEqual(result,immutableData(await direct(args)))
  assert(Number.isInteger(result.attempts) && result.attempts>=1 && result.attempts<=args.limit)
  const costs=[]
  for(const plan of [result.first,result.final]){
    assert(Array.isArray(plan) && plan.length===3)
    let cost=0
    for(const edits of plan) for(const [name,row] of Object.entries(edits)){
      assert(tags.includes(name))
      assert(Array.isArray(row) && row.length===4)
      row.forEach((v,i)=>{
        assert(Number.isFinite(v)&&Math.abs(v)<=1)
        if(locked.includes(name))assert(v===0)
        cost+=Math.abs(v)*(i===3?.5:1)
      })
    }
    costs.push(cost)
    assert(cost<=budget+1e-7,'budget violation '+cost)
  }
  console.log({budget,seed,costs,attempts:result.attempts})
  outcomes.push({budget,seed,costs,result})
}
writeFileSync('outcomes.json',JSON.stringify(outcomes,null,2))
