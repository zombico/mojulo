import assert from 'node:assert/strict'
import {createExecutor} from './executor.js'
import identity from './iva.json' with {type:'json'}
import fs from 'node:fs'
const job=createExecutor(),results=[]
let prev
for(const physique of ['athletic','heavyset','skinny','jacked']){
 const t=structuredClone(identity);t.body.physique=physique
 const {actor}=job.compile(t,9)
 assert(actor!==prev);prev=actor
 const g=actor.mesh.geometry
 assert(g.attributes.position.array.every(v=>Number.isFinite(v)&&Math.abs(v)<2))
 assert(g.index.array.every(i=>i<g.attributes.position.count))
 const familiar=job.sample(.5).actual
 const {actor:same,receipt}=job.compile(t,13)
 assert(actor===same)
 const cautious=job.sample(.5).actual
 assert(cautious<familiar)
 const cold=createExecutor();cold.compile(t,13)
 assert(Buffer.from(job.exportGLB()).equals(Buffer.from(cold.exportGLB())))
 results.push({...receipt,familiar,cautious,identicalBytes:true})
 t.motion={tuck:0,reserve:0};assert(job.compile(t,13).actor===actor)
 assert.equal(actor.record.soul.motion.reserve,0)
 assert(job.sample(.5).actual>=familiar)
}
console.table(results)
fs.writeFileSync('reuse.json',JSON.stringify(results,null,2))
