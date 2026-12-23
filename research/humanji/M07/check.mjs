import {seal,verifyFiction} from './core/fiction.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {readSheet,pickPoints}=await import(pathToFileURL(resolve(process.argv[2])))
const lines=readFileSync('points.txt','utf8').trim().split('\n')
const sheet=readSheet(lines.map(line=>{const [kind,says]=line.split('|');return {kind,says,basis:'inferred'}}))
const record=seal({sheet},[{id:'Iva',origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false}])
verifyFiction(record)
const save=(name,v)=>writeFileSync(name+'.json',JSON.stringify(v,null,2)+'\n')
save('Iva',record)
const secret=sheet.findIndex(x=>x.kind==='secret')+1
assert(secret)
const freq=sheet.map(()=>0)
for(let i=0;i<1000;i++){
 const options={seed:7,key:'solo-'+i}
 const sample=pickPoints(sheet,options)
 assert.deepEqual(sample,pickPoints(sheet,options))
 assert.equal(sample.length,4)
 assert(!sample.some(x=>x.kind==='secret'))
 for(const x of sample) freq[x.n-1]++
}
assert(pickPoints(sheet,{show:[secret]}).some(x=>x.named&&x.n===secret))
save('audit',{ordinaryBlocks:1000,seed:7,explicitReveal:true,points:sheet.map(({kind},i)=>({n:i+1,kind,count:freq[i]}))})
console.log(sheet.length,freq)
