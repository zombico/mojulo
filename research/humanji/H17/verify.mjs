import fs from 'node:fs'
import assert from 'node:assert/strict'
import {sculpt} from './clay.js'
import identity from './iva.json' with {type:'json'}
import * as T from './lib/three.module.min.js'
const world=j=>j.getWorldPosition(new T.Vector3())
let count=0,bones=0,anchors=0,feet=0,loop=0
const rows=[]
for(let armScale of [.85,1,1.15])for(let breadth of [.88,1,1.14])for(let ep of [9,13,18]){
 const p=structuredClone(identity);Object.assign(p.body,{armScale,breadth})
 const a=sculpt(p,ep),j=a.joints,f=a.record.frame
 const {skinWeight,skinIndex,normal,position}=a.mesh.geometry.attributes
 for(let i=0;i<skinWeight.count;i++){
 assert(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
 assert(skinIndex.getX(i)<37&&skinIndex.getY(i)<37)
 }
 assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
 for(let d of [.42,.66,.75]){
 const start=a.pose(0,d),bind=a.bones.map(world)
 for(let i=0;i<=120;i++){
 const frame=a.pose(i/120,d);count++
 for(const [s,id] of [[-1,'L'],[1,'R']]){
 const h=world(j['Hand'+id]),e=world(j['Fore'+id]),u=world(j['Upper'+id])
 bones=Math.max(bones,Math.abs(h.distanceTo(e)-f.fore),Math.abs(e.distanceTo(u)-f.upper))
 anchors=Math.max(anchors,h.distanceTo(world(j.Vessel).add(new T.Vector3(.157*s,0,-.078))))
 feet=Math.max(feet,world(j['Foot'+id]).distanceTo(a.rest['Foot'+id]))
 }
 if(i===60&&d===.66&&breadth===1)rows.push({armScale,ep,actual:frame.actual,short:frame.shortfall})
 }
 a.bones.forEach((b,i)=>loop=Math.max(loop,world(b).distanceTo(bind[i])))
 }
 a.mesh.geometry.dispose();a.mesh.material.dispose();a.mesh.skeleton.dispose()
}
assert(Math.max(bones,anchors,feet,loop)<1e-8)
let a=sculpt(identity,9),b=sculpt(identity,13)
assert.deepEqual(a.rest,b.rest)
assert.deepEqual(a.mesh.geometry.attributes.position.array,b.mesh.geometry.attributes.position.array)
assert(a.pose(.5,.66).actual>b.pose(.5,.66).actual)
const z=sculpt({...identity,motion:{reserve:0,tuck:0}},13)
assert.equal(z.record.soul.motion.reserve,0);assert.equal(z.record.soul.sources.tuck,'direct')
const report={count,bones,anchors,feet,loop,rows}
console.log(report)
fs.writeFileSync('checks.json',JSON.stringify(report,null,2))
