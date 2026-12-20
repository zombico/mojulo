import {build as base} from './Original/world.mjs'
import {build as donor} from './Right/world.mjs'
import {build} from './merge.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=base(),d=donor(),m=build(),report=JSON.parse(readFileSync('evidence.json'))
const keyed=new Map(m.forms.map(f=>[f.id,f]))
assert.equal(keyed.size,m.forms.length)
for(let f of b.forms)assert.deepEqual(keyed.get(f.id),f)
for(let k of ['route','camera','locked','seed'])assert.deepEqual(b[k],m[k])
for(let k of b.locked)assert.deepEqual(b.anchors[k],m.anchors[k])
assert.deepEqual(m.decisions.slice(0,b.decisions.length),b.decisions)
const r=report[2]
assert(r.replay&&r.routeMatches&&r.supported===r.probes&&!r.obstructions.length&&r.triangles<=90000)
const delta=m.forms.slice(b.forms.length),box=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]
for(let f of delta)f.xyz.forEach((x,i)=>{box[0][i%3]=Math.min(box[0][i%3],x);box[1][i%3]=Math.max(box[1][i%3],x)})
const checkpoints={}
for(let g of ['town','harbour','ruin']){
 let a=d.anchors[g],c=m.anchors[g]
 checkpoints[g]={donor:a,merged:c,shiftMetres:Math.hypot(...a.map((v,i)=>v-c[i])),screenShiftPixels:Math.hypot(...r.projectedAnchors[g].map((v,i)=>v-report[1].projectedAnchors[g][i]))}
}
let out={status:'proposal',basis:'Sky S05 C',donor:'Sky S06 B',revision:m.revision,parent:m.parent,originalForms:b.forms.length,addedForms:delta.length,originalTriangles:report[0].triangles,addedTriangles:r.triangles-report[0].triangles,total:r.triangles,changedOriginalForms:[],protected:m.locked,unchanged:['original forms including attributes','locked anchors','route','camera','seed','prior decision records'],passage:{points:r.probes,unsupported:r.probes-r.supported,intrusions:r.obstructions},checkpoints,addedBounds:box,addedIds:delta.map(f=>f.id),newDecisions:m.decisions.slice(b.decisions.length),conflicts:['Eight-bay donor bridge rejected','Alternate arch and upper beacon rejected','Old port position intersected east shore','West ascent reinterpreted on original arch'],review:['Only the old bridge is checked for passage','Added surfaces may overlap existing terrain','Foundations, harbour navigation and new routes need Earth checks']}
writeFileSync('Sky-S07-Review.json',JSON.stringify(out,null,2))
console.log(out.total,checkpoints)
