import {readFileSync,writeFileSync} from 'node:fs'
import {archive,instrument} from './instrument.mjs'
import {isDeepStrictEqual} from 'node:util'
import {investigate,replay} from '../science/investigate.mjs'
import assert from 'node:assert/strict'
let pairs=[]
assert.equal(archive.trials.length,9)
for(let t of archive.trials){
 assert.deepEqual(t.initialPower,t.livePower)
 for(let surface of ['signal','body','cap']){
 const {relay,phase}=t
 const pair=investigate(instrument,{relay,phase,surface,condition:'ready'},{condition:'linked'},surface==='signal'?'Activation changes the visible signal.':'Activation alone leaves the metal unchanged. Coupling the lamp should change it.')
 for(let [v,col] of [[pair.reference,'activation'],[pair.trial,'intervention']]){
  let {pixels,changed,eight,peak,mean}=v.result
  assert.equal(t[surface].n,pixels)
  assert.deepEqual([changed,eight,peak,mean],t[surface][col])
 }
 pairs.push(pair)
 }}
if(process.argv.includes('--record'))writeFileSync('pairs.json',JSON.stringify(pairs,null,2)+'\n')
const saved=JSON.parse(readFileSync('pairs.json'))
assert(isDeepStrictEqual(pairs,saved))
for(let pair of saved)replay(instrument,pair)
let corrupt=structuredClone(saved[0]);corrupt.reference.result.peak++
assert.throws(()=>replay(instrument,corrupt))
const sum=(f)=>pairs.filter(p=>p.reference.input.surface==='cap').reduce((n,p)=>n+f(p),0)
console.log('Replayed',pairs.length,'surface comparisons. Modified result rejected.')
console.log('Cap observations',sum(p=>p.reference.result.pixels),'Activation changed',sum(p=>p.reference.result.changed),'Coupled lamp changed',sum(p=>p.trial.result.changed),'8+ levels',sum(p=>p.trial.result.eight))
for(let pair of pairs.filter(p=>p.reference.input.surface==='cap')){
 const {relay,phase}=pair.reference.input
 console.log(relay+1,['Sunrise','Transit','Eclipse'][phase],pair.trial.result)
}
