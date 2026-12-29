import {classical} from '../../../../control/lib/graph/science-worlds/classical/kernel.js'
import {samplePulsar} from '../../../../control/lib/graph/science-worlds/stellar/pulse-samples.js'
import {traceRay} from '../../../../control/lib/graph/science-worlds/relativistic/geodesic.js'
import {planFtcScene} from '../../../../control/lib/graph/views/math/ftc-view.js'
import {planDoubleSlitScene} from '../../../../control/lib/graph/views/science/double-slit-view.js'
import {transport} from '../../../../control/lib/graph/views/bio/transport.mjs'
import {hydro} from '../hydro.mjs'
import {check} from './tools.mjs'
const range=n=>Array.from({length:n},(_,i)=>i)
const graph='control/lib/graph/'
const kernel=graph+'science-worlds/classical/kernel.js'
function station(id,title,tool,frame,evidence,source,units,limit,question,runs){
  const [xu,yu,unit]=units
  return {id,title,question,runs:runs.map(run=>check({id,tool,frame,evidence,source,xu,yu,unit,limit,...run}))}
}
function motion(L,gravity=9.81){
  const a=.48
  const body={m:1,r:0,x:L?[L*Math.sin(a),0,-L*Math.cos(a)]:[0,0,0],v:L?[0,0,0]:[4,0,9.81]}
  return classical.run({bodies:[body],forces:[{kind:'gravity-uniform',idx:[0],g:[0,0,-gravity]}],
    rods:L?[{a:0,b:-1,anchor:[0,0,0],L}]:[]},
    {interval:L?.02:.01,substeps:5,samples:L?500:200,stepper:'rk4'})
}
export function catalog(){
  return [
    station('swing','Pendulum','spacing','Horizontal displacement over time','Simulation',kernel,
      ['s','m','s'],'One rigid rod, release angle 0.48 rad, gravity 9.81 m/s². Spacing uses rising midline crossings.',
      'What happens to the interval when the rod doubles in length?',[1,2].map(L=>{
        const r=motion(L)
        return {setting:L+' m rod',L,x:r.t,y:r.x.map(p=>p[0])}
      })),
    station('star','Pulsar','spacing','Absolute pole alignment over phase','Geometry',graph+'science-worlds/stellar/pulse-samples.js',
      ['°','alignment','°'],'Four copies of one sampled turn. Intervals are angular. Spin time and flux are uncalibrated.',
      'Can two peaks come from one turn? Inspect the shortest and longest gaps.',[35,88,0].map(inc=>{
        const r=samplePulsar({scenario:'oblique',inclination:inc}),x=range(1440)
        return {setting:inc+'° sightline',inc,tilt:r.obliquity,x,y:x.map(i=>r.series[0].samples[i%360].alignment)}
      })),
    station('flight','Vertical flight','area','Vertical velocity over time','Simulation',kernel,
      ['s','m/s','m'],'A free flight under uniform gravity. The signed area gives vertical displacement. Total path length is a different quantity.',
      'The ball rises and falls. Can a moving object finish with zero displacement?',[1,.5].map(f=>{
        const r=motion(null,9.81*f)
        return {setting:f===1?'Earth gravity':'Half gravity',x:r.t,y:r.v.map(v=>v[2]),total:r.x.map(v=>v[2])}
      })),
    station('calculus','Signed area','area','Function and primitive on 0 ≤ x ≤ 2','Scene geometry',graph+'views/math/ftc-view.js',
      ['x','f(x)','area'],'Resampled from the authored ribbon vertices using the scene’s x, height and baseline scales. The primitive is a separate ribbon.',
      'Does adding strips under the upper curve recover the change in its primitive?',['linear','square'].map(scenario=>{
        const faces=planFtcScene({scenario}).faces
        function sample(group,offset,scale){
          const rows=faces.filter(f=>f.group===group)
          const pts=[rows[0].corners[0],...rows.map(f=>f.corners[1])]
          return range(101).map(i=>{
            const x=i/50,j=pts.findIndex(p=>p[0]/5.2>=x)
            if(j===0)return (pts[0][2]-offset)/scale
            const a=pts[j-1],b=pts[j],t=(x*5.2-a[0])/(b[0]-a[0])
            return (a[2]+t*(b[2]-a[2])-offset)/scale
          })
        }
        return {setting:scenario==='linear'?'f(x) = x':'f(x) = x²',x:range(101).map(i=>i/50),y:sample('fcurve',4,2.6),total:sample('acurve',-5,1.9)}
      })),
    station('hydro','Reservoir','balance','Reservoir control volume over 60 s','Model','research/1228d1/science/hydro.mjs',
      ['s','m³','m³'],'Head 60 m, inflow 100 m³/s, spill 80 m³/s. The lines interpolate constant routing between the two hydro observations.',
      'Same spill, more electricity. Where did the extra water come from?',[20,40].map(q=>{
        const output=hydro.observe({head:60,inflow:100,turbine:q,spill:80}),x=range(61)
        return {setting:q+' m³/s turbine',q,MW:output.MW,x,y:x.map(t=>6000+output.delta_m3*t/60),
          entered:x.map(t=>100*t),left:x.map(t=>(80+q)*t)}
      })),
    station('breath','Gas exchange','balance','Combined blood and tissue stores','Teaching model',graph+'views/bio/transport.mjs',
      ['model t','model units','model units'],'Dimensionless lesson. Entry is net exchange, exit is tissue use. Transfer between compartments stays inside the boundary.',
      'If exchange area doubles, does the amount stored also double?',[1,2].map(area=>{
        const r=transport({area})
        return {setting:area+'× area',x:r.map(d=>d.time),y:r.map(d=>d.blood+d.tissue),
          entered:r.map(d=>d.net),left:r.map(d=>d.used),blood:r.map(d=>d.blood),tissue:r.map(d=>d.tissue)}
      })),
    station('shadow','Black hole','width','Angular cut through a dark capture region','Ray classification',graph+'science-worlds/relativistic/geodesic.js',
      ['°','capture','°'],'Schwarzschild model, no disk. The two edges bracket the capture cone for a static observer. The angular diameter depends on the viewing distance.',
      'Can the shadow look smaller while the black hole stays the same?',[20,40].map(D=>{
        const x=range(401).map(i=>(i-200)*.05)
        const y=x.map(angle=>{
          const a=angle*Math.PI/180
          const {fate}=traceRay([D,0,0],[-Math.cos(a),Math.sin(a),0])
          if(!['captured','escaped'].includes(fate))throw Error('Unresolved ray')
          return +(fate==='captured')
        })
        return {setting:'Eye at '+D+' Rₛ',D,x,y,center:200,level:.5}
      })),
    station('slit','Double slit','width','Central band of the authored screen','Display code',graph+'views/science/double-slit-view.js',
      ['scene units','red code','scene units'],'Half height between red codes 14 and 255. Each scene normalizes its own colours. This ruler cannot recover absolute intensity or metres.',
      'When the slits move apart, does the central stripe widen or narrow?',[14,26].map(separation=>{
        const rows=planDoubleSlitScene({scenario:'double',separation,slitWidth:8}).faces.filter(f=>f.group==='screen')
        return {setting:separation+' units apart',x:rows.map(f=>(f.corners[0][0]+f.corners[1][0])/2),
          y:rows.map(f=>parseInt(f.fill.slice(1,3),16)),colors:rows.map(f=>f.fill),center:46,level:134.5}
      }))
  ]
}
