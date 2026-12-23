import {takes,take,face,witness,views,possible,distinct,available} from './face.mjs'
import {seal,verifyFiction} from './fiction.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const counts=Object.fromEntries(Object.keys(views).map(v=>[v,distinct(v)]))
console.log(counts)
assert.deepEqual(Object.values(counts),[2,3,3,5])
assert.equal(possible(takes[7],'near').length,7)
assert.equal(possible(takes[7],'close').length,2)
assert.deepEqual(witness(takes[5],'close'),witness(takes[4],'close'))
assert.deepEqual(witness(takes[7],'close'),witness(takes[6],'close'))
assert.deepEqual(witness(takes[1],'near'),witness(takes[2],'near'))
assert.notDeepEqual(witness(takes[1],'both'),witness(takes[2],'both'))
const late=take({wet:true,laugh:true,signal:true,late:true})
assert.deepEqual(available(takes[6]),[3,4])
assert.notDeepEqual(witness(late,'both',[1,2,3]),witness(takes[6],'both',[1,2,3]))
const data=seal({face,views,counts,takes,late},['Iva','Jean'].map(id=>({id,origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false})))
verifyFiction(data)
writeFileSync('results.json',JSON.stringify(data,null,2))
