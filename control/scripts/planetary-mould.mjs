import {writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {loadManifold} from '../lib/graph/scene/manifold-union.js'
import {toolingStl} from '../lib/graph/tooling/mould-io.js'
import {compileMould} from '../lib/graph/tooling/mould-plan.js'
import {notice} from '../lib/graph/tooling/mould-processes.js'
const {Manifold:M}=await loadManifold()
const dir=process.argv[2]||'gear-study'
mkdirSync(dir,{recursive:true})
const save=(n,d)=>writeFileSync(dir+'/'+n,d)
const pi=Math.PI, tau=2*pi
const xy=(r,t)=>[r*Math.cos(t),r*Math.sin(t)]
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*tau/n,i))
const cyl=(r,a,b,x=0,y=0,n=48)=>M.cylinder(b-a,r,r,n).translate([x,y,a])
// Faceted involute profiles, module 2. Internal spaces use a wider cutter.
function outline(n,internal=false){
 const r=n, pressure=20*pi/180, base=r*Math.cos(pressure)
 const inv=a=>Math.tan(a)-a
 const half=d=>pi/(2*n)+(internal?.16:-.16)/r+inv(pressure)-inv(Math.acos(Math.min(1,base/d)))
 const root=internal?r-1.35:r-2.4,tip=internal?r+2.25:r+1.7
 const radii=[root,...Array.from({length:9},(_,i)=>Math.max(root,base)+(tip-Math.max(root,base))*i/8)]
 const rr=[...new Set(radii)]
 return repeat(n,t=>{
   if(internal)t+=pi/n
   return [...rr.map(d=>xy(d,t-half(d))),xy(tip,t),...rr.slice().reverse().map(d=>xy(d,t+half(d))),xy(root,t+pi/n)]
 }).flat()
}
const disk=p=>M.extrude([p],6).translate([0,0,-3])
const profiles={sun:outline(18),planet:outline(12),ring:outline(42,true)}
const sun=disk(profiles.sun).add(cyl(3.9,-8.5,1)).add(cyl(6,2,8,0,0,12))
 .subtract(M.union(repeat(6,t=>cyl(2.3,-5,5,...xy(11,t)))))
const planet=disk(profiles.planet).subtract(cyl(3.3,-5,5)).subtract(M.union(repeat(3,t=>cyl(1.42,-5,5,...xy(6.55,t)))))
const ring=cyl(50,-3,3,0,0,192).subtract(disk(profiles.ring))
 .subtract(M.union(repeat(6,t=>cyl(1.55,-4,4,...xy(47.25,t+pi/6)))))
const carrier=M.union([cyl(9,-2,2),...repeat(3,t=>{
 const [x,y]=xy(30,t)
 return M.union([M.cube([30,10,4],true).translate([15,0,0]).rotate([0,0,t*180/pi]),cyl(6,-2,2,x,y),cyl(3,1,9,x,y)])
})]).subtract(cyl(4.2,-3,3))
const bodies={sun,planet,ring,carrier}
const digests={}
function exportMesh(name,body){
 const file=toolingStl(body)
 save(name+'.stl',file)
 digests[name]=createHash('sha256').update(file).digest('hex')
}
const slots=[
 ['ring',[-29,0],[46.9,0,1.5,2],repeat(5,(_,i)=>[...xy(46.9,(i+1)*pi/3),.55,2])],
 ['carrier',[-29,0],[-6.5,0,1.3,1],repeat(3,t=>[...xy(30,t),.6,8])],
 ['sun',[45,26],[0,0,1.65,7],repeat(3,t=>[...xy(14.8,t),.5,2])],
 ...[[69,-7],[38,-20],[61,-42]].map(p=>['planet',p,[-6,0,1.15,2],[[6,3.6,.5,2],[6,-3.6,.5,2]]])
]
for(const [name,b] of Object.entries(bodies))exportMesh(name,b)
save('profiles.json',JSON.stringify(profiles))
const tooling={stock:[188,126,16],keys:[[-86,-54,3,-1,4],[-86,54,3,-1,4],[84,52,3,-1,4],[85,-47,3,-1,4]],radialGap:.25,endGap:.4,liftSamples:[0,.05,.3,1,2,3,4,6,8,10]}
const assembly=[['ring',0,0,0,0],['carrier',0,0,-5.35,0],['sun',0,0,0,0],...repeat(3,t=>['planet',...xy(30,t),0,15])]
const ids=['ring','carrier','sun','planet-1','planet-2','planet-3']
const design={
 version:1,units:'mm',
 parts:Object.keys(bodies).map(id=>({id,source:id+'.stl',sha256:digests[id]})),
 instances:ids.map((id,i)=>({id,part:slots[i][0]})),
 layouts:{
   assembly:{placements:assembly.map(([,x,y,z,yaw],i)=>({id:ids[i],at:[x,y,z],yaw}))},
   mould:{...tooling,
     placements:slots.map(([,at],i)=>({id:ids[i],at:[...at,0]})),
     ports:slots.slice(0,4).map(([part,,feed,vents])=>({part,feed,vents}))
   }
 }
}
save('plan.json',JSON.stringify(design,null,2))
const {tool,entries}=compileMould(M,design,new Map(Object.entries(bodies)))
console.log(tool.audit)
if(!tool.audit.sampled_clear||!tool.audit.cast_clear)throw Error('Interference detected')
for(const key of ['lower','upper','master','casting'])exportMesh(key,tool[key])

const assembled=assembly.map(([type,x,y,z,a])=>bodies[type].rotate([0,0,a]).translate([x,y,z]))
const overlaps=[]
for(let i=0;i<6;i++)for(let j=0;j<i;j++)overlaps.push(Math.abs(assembled[i].intersect(assembled[j]).volume()))
const maxOverlap=Math.max(...overlaps)
console.log('Assembled max overlap',maxOverlap)
if(maxOverlap>1e-6)throw Error('Assembly overlap')
const graph={notice,units:'mm',approval:'concept only',tooling,ports:tool.ports,entries:entries.map(({body,...e})=>({...e,volume:body.volume()})),assembly,audit:tool.audit,digests,maxOverlap,ratio:60/18}
save('family.json',JSON.stringify(graph,null,2))
