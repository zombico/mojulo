export function test(t){
  const angle=-42*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  const r=2.95*Math.cos(17.25*Math.PI/180),x=18.48+r*c,z=4.3+r*s
  const hits=new Uint8Array(1320)
  // Project each nearby triangle onto the chord plane and interpolate depth.
  for(let i=0;i<t.length;i+=9){
    const a=t[i+1],b=t[i+4],d=t[i+7]
    if(Math.max(a,b,d)<1.04 || Math.min(a,b,d)>1.48)continue
    const X=t[i]-x,Y=t[i+3]-x,Z=t[i+6]-x
    if(Math.max(X,Y,Z)<-1 || Math.min(X,Y,Z)>1)continue
    const A=t[i+2]-z,B=t[i+5]-z,D=t[i+8]-z
    const u=c*A-s*X,v=c*B-s*Y,w=c*D-s*Z
    const left=Math.min(u,v,w),right=Math.max(u,v,w)
    if(left>.60 || right<-.60)continue
    const p=c*X+s*A,q=c*Y+s*B,h=c*Z+s*D
    if(Math.min(p,q,h)>.55 || Math.max(p,q,h)<-.46)continue
    const det=(v-u)*(d-a)-(w-u)*(b-a)
    if(Math.abs(det)<1e-12)continue
    for(let j=0;j<22;j++){
      const dy=1.05+.02*j-a
      for(let k=0;k<60;k++){
        const offset=-.59+.02*k
        if(offset<left-1e-9 || offset>right+1e-9)continue
        const dx=offset-u
        const m=(dx*(d-a)-dy*(w-u))/det,n=(dy*(v-u)-dx*(b-a))/det
        if(m<-1e-9 || n<-1e-9 || m+n>1+1e-9)continue
        const depth=p+m*(q-p)+n*(h-p)
        if(depth>=-.46 && depth<=.55)hits[60*j+k]=1
      }
    }
  }
  let blocked=0,coreBlocked=0
  hits.forEach((hit,i)=>{
    blocked+=hit
    if(i%60>=15 && i%60<45 && i>=240 && i<840)coreBlocked+=hit
  })
  const clearFraction=(1320-blocked)/1320
  return {pass:clearFraction>=.80 && coreBlocked===0,clearFraction,coreBlocked,blocked,rays:1320}
}
