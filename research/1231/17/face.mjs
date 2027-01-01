// Authoring only. Read the saved, expanded recipe directly. Do not regenerate the body.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {hash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2])
const file=n=>resolve(dir,n)
const load=name=>import(pathToFileURL(file('studio/node_modules/mojulo/'+name)))
const {registerMojuloLoader}=await load('scripts/register-loader.mjs')
await registerMojuloLoader()
const surface=n=>load('lib/graph/polygonizer/'+n+'.js')
const {compileLayered}=await surface('station-loft')
const {sandPerformance}=await load('lib/graph/face-acting/sand.js')
const raw=readFileSync(file('hero.json')),sources=JSON.parse(readFileSync(file('sources.json')))
assert.equal(hash('sha256',raw),sources.manifest)
const record=JSON.parse(raw),{recipe,hero,dials}=record
assert.equal(record.kind,'layered')
assert.equal(hero.gear.right.item,'sword')
const {relationalFaceRig,performanceTrack}=await surface('relational-face-rig')
const {track}=sandPerformance(record,{portrait:'fitted'})
const take=performanceTrack(track,{fps:8})
const mesh=compileLayered(recipe,dials)
const face=relationalFaceRig(record,mesh)
assert(face?.rows,face?.skipped)
const {targets,sub,rows}=face
const width=3*(1+targets.length)
const live=targets.map((_,j)=>j).filter(j=>take.w.some(w=>w[j]!==0))
const deltas={}
for(let i=0;i<sub.length;i++)if(sub[i]>=0){
  const j=sub[i]*width
  const delta=live.flatMap(t=>Array.from(rows.subarray(j+3+t*3,j+6+t*3)))
  if(delta.some(x=>x!==0))deltas[i]=delta
}
console.log('facial signals',live.map(i=>targets[i]),'unmapped',take.gaps,'frames',take.t.length,'rows',Object.keys(deltas).length)
writeFileSync(file('expressions.json'),JSON.stringify({source:sources.manifest,targets:live.map(i=>targets[i]),deltas,
  frames:take.w.map(w=>live.map(i=>w[i])),head:take.head,gaps:take.gaps}))
