import assert from 'node:assert/strict'
import {createClocks} from '../../control/lib/world/clocks.js'
import {machine,full} from '../../docs/pcb-04/engine.mjs'

// Four grayscale patches in a night composition. Values are artificial.
const names=['beacon','window','boat','reflection']
const program=Object.fromEntries(names.map(k=>[k,get=>get(k+'Base')+get(k+'Delta')]))
program.issue=get=>{
  const f=get('focus'), value=get(f)
  if(value<6) return f
  let offender=''
  for(const k of names) if(k!==f && get(k)>value-2 &&
    (!offender || get(k)>get(offender))) offender=k
  return offender
}
const owner={snapshot:()=>({revision:1})}
function review(base,focus,policy,cap,order=names,fee=1,seed=null){
  const clocks=createClocks({owner,initial:base,step:()=>assert.fail(),spacing:0})
  const moment=clocks.open()
  const assess=machine(program), facts={focus}, log=[]
  for(const k of names){
    facts[k+'Base']=base[k]
    facts[k+'Delta']=0
  }
  let visits=0,runs=0
  function inspect(){
    clocks.think(1)
    const {answers,trace}=assess(facts)
    assert.deepEqual(answers,full(program,facts))
    visits+=trace.length
    runs+=trace.filter(t=>t.ran).length
    return answers.issue
  }
  // All policies share the same possible edits and actuator limits.
  // The two static schedules differ only in ordering.
  const queue=policy==='batch'?order.flatMap(k=>[k,k,k]):[...order,...order,...order]
  let issue=inspect()
  while(issue && clocks.status().active.work+2+(policy==='pull'?fee:0)<=cap){
    let k
    if(policy==='pull'){
      clocks.think(fee) // dispatch overhead
      k=issue
    }else k=queue.shift()
    if(!k) break
    clocks.think(1)
    const key=k+'Delta', before=facts[key]
    const wake=seed && k===focus && seed.whenFocus===k && base[k]+before<6 && before===0
    const lift=wake?seed.lift:3
    facts[key]=k===focus?Math.min(seed?.whenFocus===k?seed.lift:2,before+lift):Math.max(-4,before-2)
    log.push({issue,k,seedUsed:!!wake,before,after:facts[key]})
    issue=inspect()
    if(policy==='pull' && facts[key]===before) break
  }
  const receipt=clocks.close()
  assert.equal(receipt.start,receipt.end)
  assert.equal(receipt.revision,moment.revision)
  assert.deepEqual(clocks.read().state,base)
  assert.ok(receipt.work<=cap)
  const pixels=names.map(k=>base[k]+facts[k+'Delta'])
  const target=pixels[names.indexOf(focus)]
  const pass=target>=6 && pixels.every((v,i)=>names[i]===focus||v<=target-2)
  assert.equal(pass,!issue)
  return {pass,issue,pixels,work:receipt.work,visits,runs,log}
}
function permutations(xs){
  return xs.length?xs.flatMap(x=>permutations(xs.filter(y=>x!==y)).map(t=>[x,...t])):[[]]
}
const orders=permutations(names)
const scene=values=>Object.fromEntries(names.map((k,i)=>[k,values[i]]))
const policies=['batch','round','pull']
const examples={}
for(const policy of policies)examples[policy]=review(scene([5,8,4,5]),'beacon',policy,11)
assert.equal(examples.pull.pass,true)
assert.equal(examples.pull.runs,11) // five initially, then one patch and scene per edit
assert.equal(review(scene([8,4,4,4]),'beacon','pull',2).work,2)
assert.equal(review(scene([2,4,4,4]),'beacon','pull',30).pass,false)
// An unrequested idea survives as a conditional recipe, never as a stale edit.
const idea={whenFocus:'window',lift:3}
const original=scene([7,3,4,5])
const first=review(original,'beacon','pull',14,names,1,idea)
const second=review(original,'window','pull',14,names,1,idea)
assert.equal(first.log.length,0)
assert.ok(second.log[0].seedUsed)
assert.equal(review(original,'window','pull',14).pass,false)
const changed=review(scene([7,8,4,5]),'window','pull',14,names,1,idea)
assert.ok(changed.log.every(x=>!x.seedUsed))
assert.equal(second.pass,true)
const rows=[]
for(const cap of [4,8,11,14,26]){
  for(const policy of policies) for(const fee of policy==='pull'?[0,1,2]:[0]){
    let trials=0,passed=0,work=0,attempts=0,noChange=0,visits=0,runs=0
    for(const f of names) for(const mask of [0,1,2,3,4,5,6,7]) for(const start of [5,7]){
      let i=0
      const base=Object.fromEntries(names.map(k=>[k,k===f?start:mask&(1<<i++)?8:4]))
      for(const order of orders){
        const r=review(base,f,policy,cap,order,fee)
        trials++
        passed+=Number(r.pass)
        work+=r.work
        attempts+=r.log.length
        noChange+=r.log.filter(x=>x.before===x.after).length
        visits+=r.visits
        runs+=r.runs
      }
    }
    rows.push({cap,policy,fee,trials,passed,work,attempts,noChange,visits,runs})
  }
}
console.log(JSON.stringify({examples,idea,first,second,changed,rows},null,2))
