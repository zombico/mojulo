import {decide} from './guard.mjs'
import {gap} from './task.mjs'
import assert from 'node:assert/strict'
const subject='Box 17 / rim',grant={subject,mode:'standing'},reading={revision:'B',subject,radius:30,sides:18}
const base={grant,subject,incident:2,revision:'B',used:false,reading,wallet:10}
const checks=[
 ['standing',{},'preview'],
 ['renewed',{grant:{subject,mode:'once',incident:2}},'preview'],
 ['first only',{grant:{subject,mode:'once',incident:1}},'new invitation required'],
 ['used',{used:true},'already exercised'],
 ['revoked',{grant:{...grant,revoked:true}},'revoked'],
 ['no grant',{grant:null},'scope'],
 ['wrong object',{subject:'Box 18 / rim'},'scope'],
 ['outdated',{reading:{...reading,revision:'A'}},'measure this revision'],
 ['no reading',{reading:null},'measure this revision'],
 ['pass',{reading:{...reading,radius:15}},'within tolerance'],
 ['exact limit',{threshold:gap(30,18)},'within tolerance'],
 ['one short',{wallet:9},'protect reserve'],
 ['extra link',{wallet:8},'protect reserve'],
 ['invalid radius',{reading:{...reading,radius:NaN}},'check measurement']
]
for(const [name,changes,expected] of checks){
 const decision=decide({...base,...changes})
 assert.equal(decision.action==='preview'?'preview':decision.why,expected,name)
 if(decision.action==='preview'){assert.equal(decision.sides,25);assert.equal(decision.cost,8)}
 console.log(name,decision.why)
}
