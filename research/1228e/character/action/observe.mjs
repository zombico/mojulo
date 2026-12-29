// The interface to the rest solver is a series of observed numerical channels.
// A performance can supply these from any source. No name, role or body ID is retained.
export function observe03(run){
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length, rms=a=>Math.sqrt(avg(a.map(x=>x*x)))
 const data=k=>run.map(x=>x[k])
 const near=run.filter(x=>x.t>=.65&&x.t<=2.35)
 return {
  watch:avg(near.map(p=>p.yaw)), range:rms(run.map(p=>p.yaw-p.rib)),
  pitch:avg(data('nod')), down:avg(data('vertical')), forward:avg(data('flex')),
  yieldMm:rms(data('drop')), bend:avg(data('elbow')), roll:avg(data('roll')),
  swing:rms(data('swing')), shoulders:avg(data('protract')),
  brow:avg(data('brow')), narrow:avg(data('narrow')), jaw:avg(data('lip')),
  smile:Math.max(0,...data('corner')), smileL:Math.max(0,...data('cornerL')),
  twist:avg(data('rib')), air:rms(data('breath'))
 }
}

// Character 03 observation channels measured on the current body, including its stride.
import {performance08} from '../shared/anatomy.mjs'
export function crossingSample(config){
 const measure=(t,gain02)=>{
  const {body:b,h}=performance08({...config,t,gain02,clip:'pair15',steps:2})
  const f=h.state,q=b.habit
  return {yaw:-h.head[0],nod:h.head[1],vertical:h.gaze[1],roll:h.head[2],rib:b.chest,
   flex:b.flex,drop:b.dip,elbow:q.bend,swing:q.swing,protract:q.forward,
   brow:f.AU4,narrow:f.AU7,lip:f.AU24,corner:f.AU12R,cornerL:f.AU12L,breath:b.inhale}
 }
 const track=[]
 for(let i=0;i<=149;i++){
  const t=i/20,played=measure(t,1),rest=measure(t,0)
  track.push({t,...Object.fromEntries(Object.keys(played).map(k=>[k,played[k]-rest[k]]))})
 }
 return observe03(track)
}
