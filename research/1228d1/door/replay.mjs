import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {investigate,replay} from '../science/investigate.mjs'
import {data,tool,labels,rcv,sum} from './instrument.mjs'
// Select on Aphelion only, then lock the method before scoring the other settings.
const options=[0,1,4,2].map(method=>({method,...tool.observe({space:0,method})}))
const best=options.filter(r=>r.peak<=96&&!r.different&&!r.closed&&r.restored).sort((a,b)=>a.tiles-b.tiles)[0]
assert(best)
console.log('Aphelion calibration selected',labels[best.method])
let pairs=[]
for(const d of data){
 const {space}=d
 for(const method of [0,1,4,3]){
  const pair=investigate(tool,{space,method},{method:best.method},'The selected policy stays within 96 tiles after startup and agrees with full refresh.')
  pairs.push(pair)
  const b=pair.trial.result
  assert(b.peak<=96&&b.different===0&&b.restored&&b.closed===0)
 }
 const test=d.tests[best.method]
 assert.equal(test.outOfFrame[9].n,0)
 assert(test.outOfFrame[2].over>0&&test.lampOpen[6].n>0&&test.lampOpen[6].diff===0)
 assert.equal(sum(test.return,'diff'),0)
 for(const row of d.rows.filter(r=>r.mode==best.method))assert.equal(sum(row.parts,'diff'),0)
 console.log(d.name,'off-screen sleeve',test.outOfFrame[2].over,'of',test.outOfFrame[2].n,'marker',test.lampOpen[6])
}
if(process.argv.includes('--record'))writeFileSync('pairs.json',JSON.stringify(pairs,null,2)+'\n')
const saved=JSON.parse(readFileSync('pairs.json'))
assert.deepEqual(saved,pairs)
for(const pair of saved)replay(tool,pair)
let edited=structuredClone(saved[0]);edited.trial.result.tiles++
assert.throws(()=>replay(tool,edited))
console.log('Passed',saved.length,'replays and rejected modified evidence.')
const median=xs=>{let a=xs.slice().sort((a,b)=>a-b);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
for(let method of [0,1,4,2,3]){
 const rows=data.flatMap(d=>d.rows.filter(r=>r.mode===method&&r.k))
 const q=data.map(d=>tool.observe({space:d.space,method}))
 const pixels=data.flatMap(d=>d.rows.filter(r=>r.mode===method).flatMap(r=>rcv(r.parts)))
 console.log(labels[method],{tiles:sum(q,'tiles'),cold:sum(q,'cold'),draws:sum(q,'updates'),mae:sum(pixels,'sum')/sum(q,'n')/3,n:sum(q,'n'),over:sum(q,'over'),stale:sum(q,'staleFrames'),ms:median(rows.map(r=>r.ms)),scoutMs:sum(rows,'scoutMs'),checks:sum(rows,'checks'),corners:sum(rows,'corners'),scanned:sum(rows,'boundVertices')})
}
