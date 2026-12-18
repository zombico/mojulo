import {toolingStl,readMaster} from '../../../lib/graph/tooling/mould-io.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {d4Pro} from '../../../lib/graph/product/d4-pro.js'
import {simulateProfile} from '../../../lib/graph/product/transient.js'
import {solveBus} from '../../../lib/graph/product/electrical.js'
import {loadManifold} from '../../../lib/graph/scene/manifold-union.js'
import {integrationStudy} from '../../../lib/graph/product/integration.js'
import {DRONE_ODM} from '../../../lib/graph/craft-shelf/drone-odm.js'
import {solveEnclosure,interference} from '../../../lib/graph/product/enclosure.js'

const dir=process.argv[2]
if(!dir)throw Error('Supply output directory')
mkdirSync(dir,{recursive:true})
const save=(name,data)=>writeFileSync(join(dir,name),data)
const {product,stages}=d4Pro()
const ids=product.power.branches.map(b=>b.id)
const {layouts,options}=integrationStudy(),boxes=layouts[2].boxes
const w=await loadManifold(),M=w.Manifold
const {solids,outer}=solveEnclosure(w,{frame:DRONE_ODM['frame-shell-camera'],boxes})
const cube=(s,c)=>M.cube(s,true).translate(c)
const obstacles={...solids}
for(const b of boxes)if(b.id!=='regulator')obstacles[b.id]=cube(b.size,b.center)
const pm07='https://holybro.com/products/pixhawk-4-power-module-pm07'
const pm02='https://holybro.com/products/pm02-v3-12s-power-module'
const holes=[[-10,-10],[10,-10],[10,10]]
const variants=[]
for(const id of ['A','B','C']){
 const oem=id==='A',integrated=id==='C'
 const size=oem?[68,50,10]:[50,28,1.6]
 const center=[0,-35,(oem?16.5:19.5)+size[2]/2]
 const packages=[{name:oem?'PM07':'D4 '+id,center,size}]
 const trials=[]
 function check(name,size,center){
   const b=cube(size,center),escaped=b.subtract(outer)
   if(escaped.status()!=='NoError')throw Error('Containment failed')
   const hits=interference(b,obstacles)
   if(escaped.volume()>1e-5)hits.push('exterior')
   b.delete();escaped.delete()
   const row={name,size,center,hits}
   trials.push(row)
   return row
 }
 const fit=check(packages[0].name,size,center)
 if(oem){
   for(const dims of [size,[50,68,10]])for(const y of [-60,-55,-50,-45,65,70,75])
     check('PM07',dims,[0,y,21.5])
 }else{
   obstacles.board=cube(size,center)
   if(integrated)packages.push(check('DC/DC reserve',[10,7,6],[-8,-25.5,24.1]))
   else {
     const sites=[51,52,54,56,58].map(y=>check('PM02',[25,25,10],[0,y,21.5]))
     packages.push(sites.find(s=>!s.hits.length)??sites[0])
   }
   obstacles.board.delete();delete obstacles.board
 }
 const hits=[...new Set([...fit.hits,...(packages[1]?.hits??[])])]
 let carrier=null
 if(!oem){
   let part=solids.bridge
   for(const [x,y] of holes){
     const post=M.cylinder(3.5,2.3,2.3,32).translate([x,y-35,16])
     const bore=M.cylinder(10,1.2,1.2,32).translate([x,y-35,11])
     part=part.add(post).subtract(bore)
   }
   if(!integrated){
     part=part.add(cube([22,26,1.5],[0,48,13.6])).add(cube([22,22,2.5],[0,51,15.25]))
   }
   const decoded=readMaster(w,toolingStl(part))
   const test={...obstacles}
   delete test.bridge
   packages.forEach(b=>test[b.name]=cube(b.size,b.center))
   const clashes=interference(decoded,test)
   if(clashes.length)throw Error('Carrier collision '+clashes)
   const m=decoded.getMesh()
   carrier={v:Array.from(m.vertProperties),t:Array.from(m.triVerts)}
   save('Carrier-'+id+'.stl',toolingStl(part))
 }
 const pads=[],tracks=[]
 function pad(label,net,x,y,d=3,drill=1.5){pads.push({label,net,x,y,d,drill})}
 function route(branch,layer,net,width,points){
   const length=points.slice(1).reduce((s,[x,y],i)=>s+Math.hypot(x-points[i][0],y-points[i][1]),0)
   tracks.push({branch,layer,net,width,points,length,ohm:1.72e-5*length/(width*.035)})
 }
 if(!oem){
   pad('IN+','VBAT',0,0,4.6,2.5);pad('IN-','GND',0,-6,4.6,2.5)
   for(const [i,[x,y]] of [[-1,1],[1,1],[1,-1],[-1,-1]].entries()){
     pad('M'+(i+1)+'+','VBAT',18*x,9*y,3.4)
     pad('M'+(i+1)+'-','GND',21*x,4*y,3.4)
     route(ids[i],'F','VBAT',2.5,[[0,0],[18*x,9*y]])
     route(ids[i],'B','GND',2.5,[[0,-6],[21*x,4*y]])
   }
   pad('CAM+','VBAT',0,10);pad('CAM-','GND',5,10)
   route('camera','F','VBAT',1,[[0,0],[0,10]])
   route('camera','B','GND',1,[[0,-6],[5,0],[5,10]])
   if(integrated){
     pad('U1.IN','VBAT',-5,7,2,1);pad('U1.G','GND',-11,9,2,1)
     pad('U1.OUT','5V2',-7,11,2,1);pad('FC+','5V2',-14.5,12,2,1);pad('FC-','GND',-18,12,2,1)
     route('controller','F','VBAT',1,[[0,0],[-5,7]])
     route('controller','B','GND',1,[[0,-6],[-10,0],[-11,9]])
     route('5V2','F','5V2',1,[[-7,11],[-14.5,12]])
     route('5V2','B','GND',1,[[-18,12],[-14.5,9.5],[-11,9]])
   }
 }
 const cases=[]
 let crossing
 for(const mOhm of [80,40]){
   const loop=id=>tracks.filter(t=>t.branch===id).reduce((a,t)=>a+t.ohm,0)
   const lowA=5/5.2
   const lowLoss=lowA**2*loop('5V2')
   const branches=product.power.branches.map(b=>({...b,loopOhm:b.loopOhm+loop(b.id)}))
   const source={...product.power.source,internalOhm:mOhm/1000}
   const duty=stages.map(s=>({...s,outputW:{...s.outputW,controller:s.outputW.controller+lowLoss}}))
   function replay(r){
     const p=simulateProfile({source:{...source,internalOhm:r/1000},branches},duty,options)
     if(p.status==='unresolved')throw Error(p.reason)
     return p
   }
   if(crossing===undefined){
     const margin=r=>replay(r).results.at(-1).minV.camera-13.5
     let low=40,high=80
     if(margin(low)<0||margin(high)>=0)throw Error('Resistance sweep needs a new bracket')
     for(let k=0;k<12;k++){
       const mid=(low+high)/2
       if(margin(mid)>=0)low=mid
       else high=mid
     }
     crossing=(low+high)/2
   }
   const profile=replay(mOhm)
   for(const [i,stage] of duty.entries()){
     const {soc,peakA,minV}=profile.results[i]
     const openV=options.emptyV+soc*(options.fullV-options.emptyV)
     const state=solveBus({...source,openV},branches.map(b=>({...b,outputW:stage.outputW[b.id]})))
     if(!state.readings||Math.abs(state.residualW)>1e-6)throw Error('DC balance')
     const amps=tracks.map(t=>t.branch==='5V2'?lowA:state.readings.find(b=>b.id===t.branch).amps)
     const losses=tracks.map((t,i)=>amps[i]**2*t.ohm)
     const copperW=oem?null:losses.reduce((a,b)=>a+b,0)
     const regulatorW=state.readings.find(b=>b.id==='controller').conversionW
     const boardW=oem?null:copperW+(integrated?regulatorW:0)
     cases.push({soc,peakA,minV,mOhm,stage:stage.name,...state,amps,losses,copperW,regulatorW,boardW,
       riseK:oem?null:[20*boardW,50*boardW],fcV:5.2-lowA*loop('5V2')})
   }
 }
 variants.push({id,source:oem?pm07:integrated?null:pm02,packages,crossing,carrier,hits,trials,pads,tracks,holes:oem?[]:holes,cases})
 console.log(id,hits,trials.filter(t=>!t.hits.length).length,packages[1],cases[2].boardW)
 if(oem)continue
 const net=n=>['','VBAT','GND','5V2'].indexOf(n)
 const xy=([x,y])=>[100+x,100-y].join(' ')
 const pcb=['(kicad_pcb (version 20221018) (generator mojulo) (general (thickness 1.6)) (paper "A4")',
 '(layers (0 "F.Cu" signal) (31 "B.Cu" signal) (36 "B.SilkS" user "b.silkscreen") (37 "F.SilkS" user "f.silkscreen") (44 "Edge.Cuts" user)) (setup (pad_to_mask_clearance 0))',
 '(net 0 "")',...[...new Set(pads.map(p=>p.net))].map(n=>`(net ${net(n)} "${n}")`),
 '(gr_rect (start 75 86) (end 125 114) (layer "Edge.Cuts") (width 0.1) (fill none))']
 for(const [i,h] of holes.entries())pcb.push(`(footprint "D4_mount" (layer "F.Cu") (at ${xy(h)})
    (fp_text reference "H${i+1}" (at 0 0) (layer "F.SilkS") hide (effects (font (size 1 1) (thickness 0.15))))
    (pad "" np_thru_hole circle (at 0 0) (size 2.4 2.4) (drill 2.4) (layers "*.Cu" "*.Mask")))`)
 for(const [i,p] of pads.entries()){
   if(!integrated||i<12){
     const x=p.x+(p.label==='IN+'?-2.5:p.label==='M1+'?-4:0)
     const y=p.y+(p.label==='IN+'?3.5:p.label==='CAM+'?2.65:p.label==='IN-'?-3.4:p.label.startsWith('M')?Math.sign(p.y)*2.85:-2.65)
     pcb.push(`(gr_text "${p.label}" (at ${xy([x,y])}) (layer "F.SilkS") (effects (font (size 0.8 0.8) (thickness 0.13))))`)
   }
   pcb.push(`(footprint "D4_${p.label}" (layer "F.Cu") (at ${xy([p.x,p.y])})
    (fp_text reference "J${i+1}" (at 0 0) (layer "F.SilkS") hide (effects (font (size 1 1) (thickness 0.15))))
    (fp_text value "${p.label}" (at 0 0) (layer "F.Fab") hide (effects (font (size 1 1) (thickness 0.15))))
    (pad "1" thru_hole circle (at 0 0) (size ${p.d} ${p.d}) (drill ${p.drill}) (layers "*.Cu" "*.Mask") (net ${net(p.net)} "${p.net}")))`)
 }
 for(const t of tracks)for(let i=1;i<t.points.length;i++)
   pcb.push(`(segment (start ${xy(t.points[i-1])}) (end ${xy(t.points[i])}) (width ${t.width}) (layer "${t.layer}.Cu") (net ${net(t.net)}))`)
 pcb.push(`(gr_text "D4 ${id}   /   STUDY ONLY" (at 100 111.5) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15)))) )`)
 save('D4-'+id+'.kicad_pcb',pcb.join('\n'))
}
save('boards.json',JSON.stringify(variants,null,2))
