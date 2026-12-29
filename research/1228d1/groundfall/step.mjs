import {g12} from './ground.mjs';import {rocker13} from './foot.mjs'
// Millimetres and seconds. One deliberately slowed step, starting and ending
// in different places. Support indices refer to the initial stance foot.
export function step14(cfg){
 const {ease,rad}=g12,t=cfg.t
 const E=(a,b)=>ease(a,b,t),bell=(a,b,c,d)=>E(a,b)-E(c,d)
 const swing=+!!cfg.mirror,support=1-swing,sign=swing?-1:1
 const length=cfg.stride??420,offset=cfg.outward??0,half=94
 const shift=cfg.version==='centre'?0:cfg.shift14??1
 const off=1.10,hit=2.65,air=t>off&&t<hit
 const travel=E(off,hit)
 const height=(cfg.clear14??64)*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-off)/(hit-off))))**2
 // Transfer starts before heel rise. During swing a slow drift toward
 // the far heel is followed by load acceptance on the new footprint.
 const gather=E(.04,1.18),cross=E(1.83,3.81),receive=E(2.65,3.87)
 const lower=bell(2.56,3.09,3.09,4.34)*(cfg.yield14??1)
 const lift=bell(.52,1.46,1.46,2.07)
 const turn=bell(.62,2.52,2.75,4.4)
 const sway=sign*shift
 const x=sway*(94*gather-116*cross-(45+offset*.84)*receive)
 const y=length*(.105*E(.17,1.96)+.508*E(1.21,3.18)+.276*E(2.62,4.33))
 const stride=length/420
 const dip=19*bell(.02,.69,.7,1.61)-9*bell(1.18,1.88,1.91,2.64)+
   27*stride*E(1.93,2.67)+38*lower-24*E(3.07,4.39)+offset*.07*E(2.3,3.6)
 const tilt=sway*(-3.6*bell(.49,1.55,1.56,2.47)+3.4*bell(2.25,3.09,3.21,4.38))
 const pelvis=sign*(stride*(10*turn+3*E(1.6,4.4))-3*bell(.12,.68,.69,1.43))
 const arm=sign*(bell(.52,2.48,2.59,4.4)-.21*bell(.11,.73,.76,1.48))*(.55+.45*stride)
 const rotation=-8*arm
 const posture={dx:x,dy:y,dip,tilt,pelvis,chest:rotation,tip:2.5*turn+2*lower,
  flex:5*bell(.16,1.28,2.87,4.39)+3.2*lower,lean:sway*(3.1*bell(.12,1.19,1.2,2.68)-2.9*bell(2.44,3.22,3.22,4.4))}
 const centre=length*.48
 const start=[-sign*half,-21],end=[-sign*(78+offset),length-21],plant=[sign*half,-21]
 const feet=[0,1].map(i=>{
  const moving=i===swing
  const p=moving?travel:0
  const u=moving?start[0]+(end[0]-start[0])*p-sign*height*.15:plant[0]
  const v=moving?start[1]+length*p:plant[1]
  const pitch=moving?23*lift-11*bell(2.07,2.53,hit,3.05):
   (20+14*stride)*E(2.75,4.07)
  // Toe edge gives way to airborne swing, then the heel becomes the
  // pivot. Keep rotation derivatives zero at the change of pivot.
  const a=pitch*rad,b=moving?(a<0?a:a*(.12*E(.85,1.10)+.88*E(1.10,1.57))):a*.16*E(3.24,4.02)
  const load=moving?.34*(1-gather)+.85*E(hit,3.09)-.19*E(3.12,4.38):.34+.5*gather-.64*receive
  const r={pitch:a,tip:b,extension:(a-b)/rad,load,compression:4*load,active:true,at:[u,v],gap:moving?height:0}
  const [forward,up]=rocker13(0,88-r.compression,r)
  const state=moving&&air?'Air':a<-.000001?'Heel':b>.000001?'Toe':a>.000001?'Forefoot':'Flat'
  return Object.assign(r,{forward,up,state,heel:rocker13(-70,0,r)[1],contact:state!=='Air'})
 })
 const phase=t<.05?'Ready':t<off?'Gather':t<1.56?'Lift':t<2.2?'Pass':t<hit?'Reach':t<3.05?'Heel contact':t<3.6?'Receive':'Settle'
 return {swing,support,sign,off,hit,air,feet,arm,phase,posture,centre,start,end,plant,half,length,offset}
}
