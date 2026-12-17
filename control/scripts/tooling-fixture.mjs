import {loadManifold} from '../lib/graph/scene/manifold-union.js'
import {toolingStl} from '../lib/graph/tooling/mould-io.js'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
const {Manifold:M}=await loadManifold()
const dir=process.argv[2]
fs.mkdirSync(dir,{recursive:true})
const c=(r,x)=>M.cylinder(6,r,r,48,true).translate([x,0,0])
const link=M.union([M.cube([25,12,6],true),c(8,-12.5),c(6,12.5)])
 .subtract(M.cylinder(10,4,4,48,true).translate([-12.5,0,0]))
 .subtract(M.cylinder(10,2.5,2.5,48,true).translate([12.5,0,0]))
const spacer=c(7,0).subtract(M.cylinder(10,3.5,3.5,48,true))
const parts=Object.entries({link,spacer}).map(([id,b])=>{
 const bytes=toolingStl(b),source=id+'.stl'
 fs.writeFileSync(dir+'/'+source,bytes)
 return {id,source,sha256:createHash('sha256').update(bytes).digest('hex')}
})
const plan={version:1,units:'mm',parts,
 instances:[{id:'left',part:'link'},{id:'right',part:'link'},{id:'front',part:'spacer'},{id:'back',part:'spacer'}],
 layouts:{mould:{
 stock:[86,70,12],keys:[[-36,-28,2,-1,3],[36,28,2,-1,3],[-35,26,2,-1,3]],radialGap:.25,endGap:.4,liftSamples:[0,.1,.5,1,2,3,4],
 placements:[{id:'left',at:[-21,0,0],yaw:90},{id:'right',at:[21,0,0],yaw:-90},{id:'front',at:[0,-12,0]},{id:'back',at:[0,12,0],yaw:180}],
 ports:[{part:'link',feed:[2,0,1.4,2],vents:[[-18,0,.5,2],[16.5,0,.5,2]]},{part:'spacer',feed:[5,0,1,2],vents:[[-5,0,.5,2]]}]
 }}}
fs.writeFileSync(dir+'/plan.json',JSON.stringify(plan,null,2))
