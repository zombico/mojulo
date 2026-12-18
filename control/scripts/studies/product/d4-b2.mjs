import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {toolingStl,readMaster} from '../../../lib/graph/tooling/mould-io.js'
import {d4Pro} from '../../../lib/graph/product/d4-pro.js'
import {simulateProfile} from '../../../lib/graph/product/transient.js'
import {loadManifold} from '../../../lib/graph/scene/manifold-union.js'
import {integrationStudy} from '../../../lib/graph/product/integration.js'
import {DRONE_ODM} from '../../../lib/graph/craft-shelf/drone-odm.js'
import {solveEnclosure,interference} from '../../../lib/graph/product/enclosure.js'

const dir=process.argv[2],file=name=>join(dir,name)
const w=await loadManifold(),M=w.Manifold
const {layouts,options}=integrationStudy(),boxes=layouts[2].boxes
const {solids,outer}=solveEnclosure(w,{frame:DRONE_ODM['frame-shell-camera'],boxes})
const cube=(size,pos)=>M.cube(size,true).translate(pos)
const pin=(x,y,z,r,h)=>M.cylinder(h,r,r,48).translate([x,y,z])
const b=JSON.parse(readFileSync(file('boards.json')))[1]
const packages={
 pack:boxes[0],fc:boxes[2],
 link:{size:[9.5,36,16.5],center:[-24.5,0,22.75]},
 board:b.packages[0],pm:{size:[25,25,10],center:[-13,51,21.5]},
 buck:{size:[22.9,22.9,9.7],center:[13,51,21.35]},
 header:{size:[7.6,5.95,12],center:[0,-25.525,27.1]}
}
const blocks=Object.fromEntries(Object.entries(packages).map(([k,p])=>[k,cube(p.size,p.center)]))
let bridge=readMaster(w,readFileSync(file('Carrier-B.stl')))
bridge=bridge.add(cube([48,22,3.5],[0,51,14.75]))
// Vertical withdrawal. Fixed side saddles meet the removable flanges below the shell.
const opening=cube([50.4,144,70],[0,10,-32])
let fixed=solids.lower.subtract(opening)
let sled=solids.lower.intersect(cube([49.4,143,70],[0,10,-32]))
const mounts=[]
for(const x of [-30,30])for(const y of [-28,28]){
 const bore=pin(x,y,-43,1.65,45)
 fixed=fixed.add(pin(x,y,-36,4.5,35)).subtract(bore)
 sled=sled.add(cube([19,10,3],[Math.sign(x)*25,y,-37.5]))
   .add(cube([7,10,11],[Math.sign(x)*19,y,-31])).subtract(bore)
 mounts.push([x,y])
}
// End stops, side fences and two strap passages below the support runners
for(const y of [-60.45,80.45])sled=sled.add(cube([20,1.8,13],[0,y,-26]))
for(const x of [-24.1,24.1])for(const y of [-31,37])
 sled=sled.add(cube([1,17,17],[x,y,-28]))
for(const y of [-10,22])for(const x of [-16,16])
 sled=sled.subtract(cube([8,10,1.6],[x,y,-25.6]))
const feed=cube([12,14,26],[0,-57,-35])
sled=sled.subtract(feed)
// Open XT60 seat on the removable half. A keeper can pass over its roof.
sled=sled.add(cube([21,16,9],[0,-23,-33.45]))
for(const x of [-9.5,9.5])sled=sled.add(cube([2,16,9],[x,-23,-41]))
sled=sled.subtract(cube([24,4,2],[0,-23,-36]))
fixed=fixed.subtract(cube([7,12,50],[-31,9,-21]))
for(const x of [-40,40])for(const y of [-47,44])solids.upper=solids.upper.subtract(cube([32,11,13],[x,y,5.5]))
solids.upper=solids.upper.subtract(cube([9,38,13],[10,98,5.5]))
bridge=bridge.subtract(cube([7,12,12],[-31,9,15]))
for(const x of [-32,32])bridge=bridge.subtract(cube([10,10,6],[x,39,14]))
const parts={fixed,sled,bridge,upper:solids.upper}
const meshes={},checks={}
for(const [id,p] of Object.entries(parts)){
 const data=toolingStl(p)
 console.log(id,p.status(),p.decompose().length)
 const solid=readMaster(w,data)
 const m=solid.getMesh()
 meshes[id]={v:Array.from(m.vertProperties),t:Array.from(m.triVerts)}
 writeFileSync(file('B2-'+id+'.stl'),data)
}
const bodies={...parts,...blocks}
for(const [k,p] of Object.entries(bodies)){
 const hits=interference(p,Object.fromEntries(Object.entries(bodies).filter(([id])=>id!==k)))
 if(k in blocks&&p.subtract(outer).volume()>1e-5)hits.push('exterior')
 if(hits.length)checks[k]=hits
}
console.log(checks)
const {sled:removed,pack:battery,...stationary}=bodies
const travel=[0,.25,1,3,8,16,24,32,48,64,80].map(mm=>({mm,hits:interference(sled.add(battery).translate([0,0,-mm]),stationary)}))
console.log(travel)
assert.deepEqual(checks,{})
assert.ok(travel.every(t=>!t.hits.length))
const wires=[],paths3d={}
function pair(id,awg,ends,slack,contact,paths){
 const [area,r]=({12:[3.31,2],18:[.823,1.2],22:[.326,.85],26:[.129,.6]})[awg]
 const legs=paths.map((path,i)=>{
   const mm=path.slice(1).reduce((s,p,j)=>s+Math.hypot(...p.map((v,a)=>v-path[j][a])),0)
   const allowance=5*Math.ceil((mm+slack)/5)
   const points=path.map(p=>M.sphere(r*1.03,16).translate(p))
   const wire=M.union(points.slice(1).map((p,j)=>M.hull([points[j],p])))
   paths3d[id+i]=wire
   const hits=interference(wire,Object.fromEntries(Object.entries(bodies).filter(([k])=>!ends.includes(k))))
   if(hits.length)console.log(id,i,hits.map(k=>wire.intersect(bodies[k]).boundingBox()))
   return {path,mm,allowance,hits,ohm:allowance*1.72e-5/area}
 })
 wires.push({id,awg,ends,r,slack,contact,legs,ohm:legs[0].ohm+legs[1].ohm+contact})
}
const two=fn=>[fn(1),fn(-1)]
pair('BAT',12,['pack'],12,.001,two(s=>[[s*2.6,-53,-23.25],[s*2.6,-53,-35],[s*3.6,-46,-43],[s*3.6,-32,-43]]))
pair('DOCK',12,['pm'],35,0,two(s=>[[s*3.6,4,-43],[-9,10+s*3,-44],[-31,9+s*3,-42],[-31,9+s*3.5,-4],[-38,19,2-s*2.7],[-38,34,2-s*2.7],[-28,40+s*3,1-s*2.7],[-27.6,56+s*4.5,10-s*1.6],[-25.5,51+s*3,20]]))
pair('PM OUT',12,['pm','link'],8,.001,two(s=>[[-22,42,23+s*3.6],[-24.5,34,23+s*3.6],[-24.5,18,23+s*3.6]]))
pair('MAIN',12,['link','board'],12,0,two(s=>[[-24.5,-18,23+s*3.6],[-22,-21,27+s*3],[-14,-24,29+s*3],[-9,-38+s*3,29+s*2.8],[0,-38+s*3,28],[0,-38+s*3,21.1]]))
for(const [i,[x,y]] of [[-1,1],[1,1],[1,-1],[-1,-1]].entries()){
 const port=y>0?44:-47
 pair('M'+(i+1),18,['board'],18,.002,two(s=>[
   [x*(s>0?18:21),-35+y*(s>0?9:4),21.1],
   [x*(s>0?18:21),-35+y*(s>0?9:4),25],
   ...(y>0?[[x*30,-27-s*1.6,22-s*2.4],[x*36,-15,18-s*1.7],[x*36,25,18-s*1.7],[x*(33-2*s),36,18-s*1.7]]:[[x*27,-45-s*2,19]]),
   [x*31,port-s*2,8],[x*54,port-s*2,8],[x*66,port-s*2.5,8]
 ]))
}
pair('CAM IN',22,['header','buck'],12,.004,two(s=>[[-s*1.25,-25.5,33.1],[4,-22+s*1.6,34],[21,-20+s*1.6,31],[23,-7,23+s*1.2],[23,24,21+s*1.2],[22,39.55,20+s*1.2]]))
pair('CAM OUT',22,['buck'],20,.004,two(s=>[[13+s*1.5,62.45,21],[13+s*1.5,68,19],[10+s*1.3,80,15],[10+s*1.3,85,8],[10+s*1.3,114,8]]))
pair('FC',26,['pm','fc'],105,.004,two(s=>[[-10+s,51,26.5],[-10+s,43,31],[-10+s,30,33],[-10+s,16,33],[-10+s,12,30.25]]))
const crossings=[]
for(const [k,s] of Object.entries(paths3d)){
 for(const [n,t] of Object.entries(paths3d))if(k<n&&s.intersect(t).volume()>1e-5)crossings.push([k,n,s.intersect(t).boundingBox().min.map(Math.round)])
}
console.log(crossings)
assert.deepEqual(crossings,[])
assert.ok(wires.every(w=>w.legs.every(l=>!l.hits.length)))
const plug=cube([16.5,18,9.5],[0,-23,-43])
const socket=cube([16.5,18,9.5],[0,-5,-43])
const load=sled.add(battery).add(plug).add(paths3d.BAT0).add(paths3d.BAT1)
const parking=[[0,0],[0,10],[0,20],[0,20,-4],[0,20,-8],[-10,20],[-20,20],[-30,20],[-40,20],[-50,20]].map(([x,y,z=x===0?0:-8])=>({x,y,z,hits:interference(socket.translate([x,y,z]),bodies)}))
console.log('parking',parking.filter(s=>s.hits.length))
const parked=socket.translate([-50,20,-8])
assert.deepEqual(interference(socket,bodies),[])
assert.deepEqual(interference(plug,bodies),[])
const lidTravel=[0,.5,2,5,8,10,12,15,25,40].map(mm=>({mm,hits:interference(parts.upper.translate([0,0,mm]),{...blocks,bridge,...paths3d})}))
console.log('lid',lidTravel.filter(s=>s.hits.length))
assert.ok(parking.every(t=>!t.hits.length))
assert.ok(lidTravel.every(t=>!t.hits.length))
const hold=Object.fromEntries(Object.entries(paths3d).filter(([id])=>!/BAT|DOCK/.test(id)))
const sweep=travel.map(({mm})=>({mm,hits:interference(load.translate([0,0,-mm]),{...stationary,...hold,parked})}))
const blocked=interference(load.translate([0,0,-10]),{socket,...Object.fromEntries(Object.entries(paths3d).filter(([id])=>id.startsWith('DOCK')) )})
console.log('service',blocked,sweep.filter(t=>t.hits.length))
assert.ok(sweep.every(t=>!t.hits.length))
const pads=b.pads.slice(0,10).concat([{label:'J11.1',x:-1.25,y:10,d:1.7,drill:1,net:'VBAT'},{label:'J11.2',x:1.25,y:10,d:1.7,drill:1,net:'GND'}])
const tracks=b.tracks
tracks[8].points=[[0,0],[-1.25,10]]
tracks[9].points=[[0,-6],[5,0],[5,6.25],[1.25,10]]
for(const t of tracks){
 t.length=t.points.slice(1).reduce((s,[x,y],i)=>s+Math.hypot(x-t.points[i][0],y-t.points[i][1]),0)
 t.ohm=1.72e-5*t.length/(t.width*.035)
}
const {product,stages}=d4Pro()
const sum=(ids)=>wires.filter(w=>ids.includes(w.id)).reduce((v,w)=>v+w.ohm,0)
const common=sum(['BAT','DOCK','PM OUT','MAIN'])
const branches=product.power.branches
const cases=[]
const terminal=(v,r,p)=>(v+Math.sqrt(v*v-4*r*p))/2
for(const pack of [80,40])for(const regulated of [true,false]){
 const fcV=terminal(5.2,sum(['FC']),5)
 const supply=regulated?11.52:null
 const net=branches.map((p,i)=>{
   const copper=tracks.filter(t=>t.branch===p.id).reduce((a,t)=>a+t.ohm,0)
   if(i<4)return {...p,loopOhm:copper+sum(['M'+(i+1)])+.005}
   if(i===4)return {...p,loopOhm:0}
   return {...p,loopOhm:copper+sum(regulated?['CAM IN']:['CAM IN','CAM OUT']),
     minV:regulated?2.8:11,maxV:regulated?22:25.2,efficiency:regulated?.9:1}
 })
 const duty=stages.map((s,i)=>{
   const watts=i===2?12:5
   const outV=regulated?terminal(supply,sum(['CAM OUT']),watts):null
   return {...s,watts,outV,outputW:{...s.outputW,controller:5*5.2/fcV,camera:regulated?watts*supply/outV:watts}}
 })
 const state=simulateProfile({source:{...product.power.source,internalOhm:pack/1000+common},branches:net},duty,options)
 assert.notEqual(state.status,'unresolved')
 for(const [i,s] of state.results.entries()){
   const cameraV=duty[i].outV??s.minV.camera
   assert.ok(cameraV>11&&s.peakA<30)
   const converterW=regulated?duty[i].outputW.camera*(1/.9-1):0
   cases.push({pack,regulated,stage:s.name,peakA:s.peakA,feedV:s.minV.camera,fcV,cameraV,converterW,
    watts:duty[i].watts,flags:s.flags,commonDrop:s.peakA*common,commonW:s.peakA**2*common})
 }
}
console.table(cases.filter(c=>c.stage==='peak'))
writeFileSync(file('B2.json'),JSON.stringify({packages,meshes,tracks,pads,holes:b.holes,mounts,parking,lidTravel,sweep,blocked,checks,crossings,wires,cases,common}))
const csv=['Circuit,AWG assumed,End A,End B,Positive path mm,Return path mm,Positive budget mm,Return budget mm,Loop mOhm including contacts']
for(const {id,awg,ends,legs,ohm} of wires)csv.push([id,awg,...ends,...Array(2-ends.length).fill('external'),...legs.map(l=>l.mm.toFixed(1)),...legs.map(l=>l.allowance),(ohm*1000).toFixed(2)].join(','))
writeFileSync(file('B2-harness.csv'),csv.join('\n')+'\n')
