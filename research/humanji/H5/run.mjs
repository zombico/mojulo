import {groups,traits,readCue} from './body.mjs'
import {seal,verifyFiction} from './fiction.mjs'
import {reconsider} from './space.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const all=Object.values(groups).flat()
assert.equal(new Set(all).size,28)
for(const [deps] of Object.values(traits))assert(deps.every(x=>all.includes(x)))
const region={a:[0,0,0],b:[110,230,90]}, ledge={id:'shelf',a:[0,170,0],b:[110,190,90]}
const base={region,boxes:[],coverage:true,revision:1,ready:true,performed:true,intent:'wait',access:true,noticed:true,reading:null}
const cases={clear:{},sameMotion:{intent:null},unseen:{access:false,noticed:false},missed:{noticed:false},misread:{reading:'enter'},understood:{reading:'wait'},declined:{performed:false,noticed:false},unready:{ready:false,performed:false,noticed:false},blocked:{boxes:[ledge],revision:2,performed:false,noticed:false},partial:{coverage:false,performed:false,noticed:false},contact:{boxes:[{...ledge,a:[0,230,0],b:[110,250,90]}]}}
const results=Object.fromEntries(Object.entries(cases).map(([key,v])=>[key,readCue({...base,...v})]))
assert.deepEqual(results.clear.witness,results.sameMotion.witness)
assert.notEqual(results.clear.bodilyIntimation,results.sameMotion.bodilyIntimation)
assert.equal(results.blocked.feasible,'no')
assert.equal(results.partial.feasible,'unknown')
assert.equal(results.contact.feasible,'yes')
assert.equal(results.unready.feasible,'no')
assert.equal(results.declined.feasible,'yes')
assert.equal(results.missed.witness,null)
assert.equal(results.unseen.bodilyIntimation,'wait')
assert.equal(results.misread.witness.reading,'enter')
assert.equal(results.understood.witness.reading,'wait')
assert(reconsider(region,{old:ledge,next:null}))
assert.throws(()=>readCue({...base,boxes:[ledge]}))
assert.throws(()=>readCue({...base,access:false}))
assert.throws(()=>readCue({...base,noticed:false,reading:'wait'}))
const record=seal({groups,traits,base,cases,results},['Iva','Jean'].map(id=>({id,origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false})))
verifyFiction(record)
writeFileSync('record.json',JSON.stringify(record,null,2))
console.log(all.length,Object.keys(traits).length,Object.keys(results).length)
