import {build} from '../studies/s07/merge.mjs'
import {buildBlockLayoutPlan} from '../.mojulo-runtime/node_modules/mojulo/lib/graph/polygonizer/mandala-patterns.js'
import {resolveMeruUnitScale} from '../.mojulo-runtime/node_modules/mojulo/lib/graph/polygonizer/pure-mandala.js'
import {planArchitectureMandala} from '../.mojulo-runtime/node_modules/mojulo/lib/graph/polygonizer/architecture-mandala-planner.js'
import {writeFileSync} from 'node:fs'
const world=build(),viewBox={width:1600,height:1000},polygonizer={metamandala:{sceneExtent:{width:100},boundaryPolicy:'reject'}}
const scale=resolveMeruUnitScale({viewBox,polygonizer})
const block=buildBlockLayoutPlan({extends:'small-town-main-street',id:'quay',layoutContract:{spines:['quay-walk'],parcelBands:['frontage','mooring'],anchors:['west','east','port-light'],collisionGroups:['walk','stalls','bollards']}})
const x=[80,91,102,113],deck=[78.5,78,43,10],walk=[80,85.56,40,2],light=world.anchors.harbour
const facades=x.map((u,i)=>{let s={id:'house-'+i,kind:'facadeFace',contract:'building.frontFace',rect:{u:0,v:0,w:1,h:1},maxCoverage:.86}
let a=planArchitectureMandala({surfaces:[s],conceptIds:['facade.allocated-balcony','facade.storefront-podium'],seed:'quay-'+i})
return {xz:[u-4,78,8,6],frontZ:84,proposedSlots:a.allocations.map(({conceptId,slot})=>({conceptId,slot})),unplaced:a.unplaced}})
const arc=Array.from({length:22},(_,i)=>[55+49*Math.sin(i*1.47/21),84+37*Math.cos(i*1.47/21)])
let p={scopeNote:'Selected footprints only. Teal is unassigned context. Green means clear. Yellow marks stall zones. Facade slots are trials, not locked positions.',fingersXZ:[80,91,102,113].map(x=>[x-1,84.5,2,13]),parent:world.revision,scope:'Proposed input adapter. Region dimensions read from S07 harbour recipe. S08 walk reservation supplied separately. No new ImageGen measurement.',frame:{axes:['east','south'],units:'m',rectangle:'x z width depth',origin:[36,68],viewBox,pxPerMetre:scale},block,protected:{deck,facades,portLightXYZ:light,moleCentreXZ:arc,width:5.3,walkXZ:walk,clearHeight:2.4},editable:{marketXZ:[[87,84,8,1.56],[98,84,8,1.56]],kerbXZ:[78.5,87.56,43,.44]},camera:{eye:[120,5.05,86.56],heading:'west',horizontalFov:90}}
writeFileSync('Quay-Mandala.json',JSON.stringify(p,null,2))
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="36 68 100 62.5"><rect x="36" y="68" width="100" height="62.5" fill="#327d89"/>'
function rect([u,v,w,h],fill){svg+='<rect x="'+u+'" y="'+v+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'}
function path(pts,stroke,width){svg+='<polyline points="'+pts.map(a=>a.join(',')).join(' ')+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="none" stroke-linejoin="round"/>'}
rect(deck,'#e5cd9f')
for(let i of [80,91,102,113])rect([i-1,84.5,2,13],'#966040')
rect(deck,'#e5cd9f')
path(arc,'#835c48',5.3);path(arc,'#f6dbab',4.8)
for(let {xz} of facades){rect(xz,'#ac442e');rect([xz[0],78,4,6],'#dd7850')}
for(let r of p.editable.marketXZ)rect(r,'#f7b82c')
rect(p.editable.kerbXZ,'#906139');rect(walk,'#bde9ac')
svg+='<circle cx="55" cy="121" r="2.2" fill="white"/><circle cx="55" cy="121" r="1.55" fill="#c13529"/>'
const plan=svg+'</svg>'
writeFileSync('Quay-Guide.svg',plan)
svg+='<path d="M120,86.56 L101.44,68 H36 V130.5 H76.06 Z" fill="white" opacity=".12"/>'
path([[101.44,68],[120,86.56],[76.06,130.5]],'#fbf6dc',.16)
path([[120,86.56],[55,121]],'#ffe084',.13)
svg+='<circle cx="120" cy="86.56" r=".52" fill="#172d38"/>'
for(let [u,v,t] of [[41,74,'S07   /   MARKET QUAY'],[41,77,'100 × 62.5 m   ·   North up'],[51,116,'PORT LIGHT'],[122,91,'EYE'],[61,87,'40 × 2 m clear'],[78,74,'Four existing warehouses'],[99,122,'Breakwater'],[116,127,'10 m']])svg+='<text x="'+u+'" y="'+v+'" fill="#fff7df" font-size="1.54" font-weight="600" font-family="Arial, sans-serif">'+t+'</text>'
path([[116,128],[126,128]],'#fff7df',.22)
writeFileSync('annotated.svg',svg+'</svg>')
console.log(facades[0])
