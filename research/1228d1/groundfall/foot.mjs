import {g12} from './ground.mjs'
// Rest space: ankle y=0, sole z=0. Positive y heads toward the toes.
// The toe edge is the fixed point. Integrate the sole tangent BACK from
// that edge, with constant curvature across a 96 mm metatarsal flex zone.
export function rocker13(y,h,r){
 const a=r.pitch,b=r.tip,w=96,end=165,start=end-w
 if(a===0)return [y,h]
 if(a<0)return [-70+(y+70)*Math.cos(a)+h*Math.sin(a),h*Math.cos(a)-(y+70)*Math.sin(a)]
 let u=201+(Math.max(y,end)-201)*Math.cos(b),v=(201-Math.max(y,end))*Math.sin(b)
 const len=Math.min(w,Math.max(0,end-y)),theta=b+(a-b)*len/w
 const half=(theta-b)*.5,mid=b+half,arc=len*(half<1e-7?1:Math.sin(half)/half)
 u-=arc*Math.cos(mid);v+=arc*Math.sin(mid)
 if(y<start){u+=(y-start)*Math.cos(a);v+=(start-y)*Math.sin(a)}
 return [u+h*Math.sin(theta),v+h*Math.cos(theta)]
}
export function roll13(cfg,i,m){
 const {rad,clamp,ease}=g12
 const {clip,t}=cfg,side=i?1:-1,active=side===(cfg.mirror?1:-1)
 const both=clip==='calf',used=m.action13&&(active||both)
 const live=used&&cfg.version==='13'
 const load=live?m.action13.load:0
 const phase=live?m.action13.release:0
 const pitch=(cfg.release??40)*rad*phase*(both?.72:clip==='cut'?.82:1)
 // A compliant toe stays down until late push. Reduced extension makes
 // the forefoot rock over the toe edge earlier, at the same heel pitch.
 const late=(clip==='roll'?.60:clip==='push'?.25:clip==='cut'?.09:0)*ease(.65,1,phase)
 const tip=pitch*(1-(cfg.extension??1)*(1-late))
 const stress=load*(cfg.pressure??1)
 const compression=stress*4.6
 const r={pitch,tip,extension:(pitch-tip)/rad,load:stress,compression,active:used||false}
 const [forward,up]=rocker13(0,88-compression,r)
 Object.assign(r,{forward,up,heel:rocker13(-70,0,r)[1],contact:tip>1e-6?201:pitch>1e-6?165:0})
 return r
}
