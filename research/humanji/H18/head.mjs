import {relationalHead} from './control/lib/graph/polygonizer/head-relational.js'
import {surfaceNetFaces} from './control/lib/graph/polygonizer/field-mesh.js'
import fs from 'node:fs'
import iva from './iva.json' with {type:'json'}
const a=relationalHead({sex:'female',relations:{faceWidth:iva.identity.face.shape==='broad face'?.93:.87,cheeks:.58,jaw:.69},seat:2,actions:{}})
let n=0
const faces=surfaceNetFaces(a.field,a.bounds,{cells:140})
const pos=[],tri=[],colors=[],lookup=new Map()
const part=p=>{if(!lookup.has(p)){lookup.set(p,pos.length/3);pos.push(...[p.x,p.z,p.y].map(x=>Math.round(x*180000)));colors.push(a.paint(p)||'skin')}return lookup.get(p)}
for(const f of faces){
 const [x,y,z,w]=f.corners.map(part)
 tri.push(x,z,y,x,w,z)
}
const lm=Object.fromEntries(Object.entries(a.landmarks).filter(([k,v])=>v?.x!=null).map(([k,v])=>[k,[v.x,v.z,v.y].map(x=>Math.round(x*180000))]))
console.log(pos.length/3,faces.length,[...new Set(colors)],lm.sto,lm.eyeR,lm.tragionR,lm.zyR,lm.chR,lm.me)
fs.writeFileSync('head.json',JSON.stringify({pos,tri,colors,lm}))
