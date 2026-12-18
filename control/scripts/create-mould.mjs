import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {loadManifold} from '../lib/graph/scene/manifold-union.js'
import {facesToStl} from '../lib/graph/scene/scene-stl.js'
import {createMould} from '../lib/graph/tooling/create-mould.js'
import {stepVessels} from '../lib/graph/rupa/fluid.js'
import {mouldProcesses,notice} from '../lib/graph/tooling/mould-processes.js'
import {MATTER} from '../lib/graph/rupa/matter.js'
const wasm=await loadManifold()
if(!wasm)throw Error('Install manifold-3d for this study')
const M=wasm.Manifold
// Optional second argument is a reviewed tooling graph. The reference part
// is rebuilt from its source spec and checked against its immutable STL hash.
const reviewed=process.argv[3]?JSON.parse(readFileSync(process.argv[3],'utf8')):null
const dir=process.argv[2]||'mould-study'
mkdirSync(dir,{recursive:true})
const save=(n,data)=>writeFileSync(dir+'/'+n,data)
const hash=b=>createHash('sha256').update(b).digest('hex')
const polar=(n,fn)=>Array.from({length:n},(_,i)=>{const t=i*Math.PI*2/n,r=fn(t);return [r*Math.cos(t),r*Math.sin(t)]})
const spec=reviewed?.spec??{lobes:12,meanRadius:18,relief:1.15,halfHeight:4,scaleAtFace:.955}
const outline=polar(240,t=>spec.meanRadius+spec.relief*Math.cos(spec.lobes*t))
const half=M.extrude([outline],spec.halfHeight,0,0,[spec.scaleAtFace,spec.scaleAtFace])
const blank=half.add(half.mirror([0,0,1]))
const crest=M.extrude([polar(144,t=>7+2.4*Math.cos(6*t))],1.35,0,0,[.89,.89]).translate([0,0,-4.5])
const ring=M.cylinder(1.1,13,12.9,144).subtract(M.cylinder(2,11.8,12,144)).translate([0,0,-4.5])
const part=blank.subtract(crest).subtract(ring)
function exportMesh(name,body){
 const {vertProperties:v,triVerts:t,numProp:n}=body.getMesh()
 const faces=[]
 for(let i=0;i<t.length;i+=3){
 const corners=[0,1,2,2].map(j=>Array.from(v.slice(n*t[i+j],n*t[i+j]+3)))
 faces.push({corners,fill:'#cccccc'})
 }
 const file=facesToStl({faces},{scale:1,generator:name==='Medallion'?'Mojulo tooling study':'Mojulo simulation only. Untested tooling. Independent testing required.'}).bytes
 if(name==='Medallion'&&reviewed&&hash(file)!==reviewed.master)throw Error('Master revision mismatch. Review the changed part first.')
 save(name+'.stl',file)
 return hash(file)
}
const master=exportMesh('Medallion',part)
const graph=reviewed??{master,approval:'demonstration only, pending human approval',units:'mm',spec,
 stock:[60,54,14],keys:[[-23,-19,2.6,-1,3.2],[23,19,2.6,-1,3.2],[21,-19,2.6,-1,3.2]],
 radialGap:.2,endGap:.3,feed:[0,0,2,3,15],vents:polar(4,()=>16.5).map(([x,y])=>[x,y,.65,3,15]),
 liftSamples:[0,.05,.15,.3,.6,1,1.5,2,3,4,5,8],
 edges:[['master','subtract','lower'],['master','subtract','upper'],['keys','add','lower'],['keys','clearance sockets','upper'],['feed','cut','upper'],['vents','cut','upper']]}
if(graph.units!=='mm'||graph.liftSamples?.length<2||graph.liftSamples[0]!==0||!graph.liftSamples.some(x=>x>0))throw Error('Expected mm and at least two lift samples from zero')
const {lower,upper,audit}=createMould(M,part,graph)
const trap=part.add(M.cylinder(.9,20,20,120).translate([0,0,2]))
const control=reviewed?null:createMould(M,trap,graph).audit
if(!audit.sampled_clear||control?.sampled_clear)throw Error(JSON.stringify({audit,control}))
graph.outputs={lower:exportMesh('Lower',lower),upper:exportMesh('Upper',upper)}
const {open,profiles}=mouldProcesses(M,part,graph,audit)
graph.outputs.open=exportMesh('Open',open)
graph.notice=notice
graph.processes=profiles.map(p=>p.id)
save('processes.json',JSON.stringify(profiles,null,2))
save('READ-FIRST.txt',[notice,...profiles.map(p=>[p.name,p.stage,p.observation,p.recommendation,p.test].join('\n'))].join('\n\n'))
const probes=[]
// The free nozzle calculation assumes the fixture's central port and flat inlet face.
if(graph.feed[0]===0 && graph.feed[1]===0 && graph.stock[2]>spec.halfHeight)
for(const liquid of ['water','oil','honey'])for(const pressure of [100,250,500]){
 const q=stepVessels({pipes:[{from:{source:{pressure,liquid}},to:{nozzle:{at:[0,0,0],dir:[0,0,-1]}},z:0,radius:graph.feed[2]/1000,length:(graph.stock[2]-spec.halfHeight)/1000}]},{seconds:.01}).jets[0].flow
 probes.push({liquid,pressure_Pa:pressure,viscosity_Pa_s:MATTER[liquid].viscosity,free_flow_ml_s:q*1e6})
}
const heat=Object.fromEntries(['aluminium','steel'].map(k=>{const m=MATTER[k];return [k,{mass_kg:(lower.volume()+upper.volume())*1e-9*m.density,cp:m.heat}]}))
const report={notice,part_mm3:part.volume(),audit,negativeControl:control,probes,heat}
save('graph.json',JSON.stringify(graph,null,2))
save('checks.json',JSON.stringify(report,null,2))
console.log(notice,report)
