// World units are millimetres. Up is Z. The subject's left side is +X.
export const g12=(()=>{
 const rad=Math.PI/180
 const sum=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const unit=a=>{const inv=1/Math.max(1e-9,Math.hypot(...a));return a.map(x=>x*inv)}
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const ease=(lo,hi,n)=>{let q=clamp((n-lo)/(hi-lo),0,1);return q*q*(3-2*q)}
 const mix=(a,b,t)=>sum(a,sum(b,a,-1),t)
 const len=v=>Math.hypot(...v)
 const dist=(a,b)=>len(sum(a,b,-1))
 const deg=(a,b)=>Math.acos(clamp(dot(a,b),-1,1))/rad
 const front=yaw=>[Math.sin(yaw),Math.cos(yaw),0]
 const right=yaw=>[Math.cos(yaw),-Math.sin(yaw),0]
 const axes=(yaw,pitch,roll)=>{
  const y=yaw*rad,p=pitch*rad,r=roll*rad
  const rotate=([x,b,z])=>{
   const a=x*Math.cos(y)+b*Math.sin(y),f=b*Math.cos(y)-x*Math.sin(y)
   const h=z*Math.cos(p)-f*Math.sin(p)
   return [a*Math.cos(r)+h*Math.sin(r),f*Math.cos(p)+z*Math.sin(p),h*Math.cos(r)-a*Math.sin(r)]
  }
  return {rotate,invert:v=>[[1,0,0],[0,1,0],[0,0,1]].map(q=>dot(rotate(q),v))}
 }
 return {rad,sum,dot,unit,cross,clamp,ease,mix,len,dist,deg,front,right,axes}
})()
