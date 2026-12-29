import {courier} from './attachments.mjs'
import {tube04} from './tube.mjs'
// A single local tube mesh supplies both carrier renderers and the inspection view.
export function fitTube04(mesh,origin,xAxis,outward,scale=1){
 const unit=a=>{const d=Math.hypot(...a);if(d<1e-7)throw Error('Collapsed saddle');return a.map(k=>k/d)}
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const x=unit(xAxis),y=unit(cross(outward,x)),z=cross(x,y)
 const p=mesh.v,v=new Float32Array(10*p.length/11)
 for(let i=0,j=0;i<p.length;i+=11,j+=10){
  for(let k=0;k<3;k++){
   v[j+k]=origin[k]+scale*(x[k]*p[i]+y[k]*p[i+1]+z[k]*p[i+2])
   v[j+3+k]=x[k]*p[i+3]+y[k]*p[i+4]+z[k]*p[i+5]
   v[j+6+k]=p[i+6+k]
  }
  v[j+9]=p[i+9]
 }
 return {v,f:mesh.f}
}
export function bodyTube04(surface,spec){
 const kit=courier(surface,spec)
 const address=kit.log.find(r=>r.id==='TP mount')
 if(!address)throw Error('Missing mount')
 const m=fitTube04(spec.mesh,address.at,address.axis,address.up)
 const n=kit.v.length/10,v=new Float32Array(kit.v.length+m.v.length),f=new Uint32Array(kit.f.length+m.f.length)
 v.set(kit.v);v.set(m.v,kit.v.length)
 for(let i=kit.v.length+9;i<v.length;i+=10)v[i]=v[i]>1.5?2.32:v[i]>.48?2.2:2.1
 f.set(kit.f);f.set(m.f.map(i=>i+n),kit.f.length)
 return {v,f,address,log:kit.log}
}
export function shellTube04(mesh,pose){
 // The lamp rides on a transverse bar below the lens. One model unit is 110 mm.
 const pin=pose.from(0,-.317,.996)
 return fitTube04(mesh,pin,pose.world([1,0,0]),pose.world([0,0,1]),1/110)
}

// Fitting is a preview. No changes to serial, custody, inventory or motion.
export function mountBeacon(frame,object,{side=1,rain=64}={}){
 if(![1,-1].includes(side)||!Number.isFinite(rain)||rain<0||rain>100)throw Error('Invalid harness')
 const mesh=tube04(object,0,frame.cfg.fast?.5:1)
 return bodyTube04(frame.surface,{mesh,rail:object.parts.includes('Docking rail'),mount:object.mount,
  rain,dispatch:62,keepsake:true,cloth:[.72,.237,.126],side,rays:8})
}
