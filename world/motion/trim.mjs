const TAU=Math.PI*2
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,b)=>[a[0]*b,a[1]*b,a[2]*b],unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const rgb=c=>{let x=parseInt(c.replace('#',''),16);return [(x>>16)/255,((x>>8)&255)/255,(x&255)/255]}
const Z=[0,0,1]
export function mesh(){
 const v=[]
 function face(p,c,n,glow=0){
  const k=rgb(c),N=n||unit(cross(sub(p[1],p[0]),sub(p[2],p[0])))
  for(let i=2;i<p.length;i++)for(const q of [p[0],p[i-1],p[i]])v.push(...q,...N,...k,glow)
 }
 function tube(a,b,r,c,t=r,n=7,g=0,wide=1){
  const up=unit(sub(b,a)),x=unit(cross(Math.abs(up[2])>.9?[0,1,0]:Z,up)),y=cross(up,x),p=[],q=[]
  for(let j=0;j<n;j++){
   let angle=(j+.5)*TAU/n,k=add(mul(x,Math.cos(angle)),mul(y,wide*Math.sin(angle)))
   p.push(add(a,mul(k,r)));q.push(add(b,mul(k,t)))
  }
  for(let j=0;j<n;j++){const l=(j+1)%n;face([p[j],p[l],q[l],q[j]],c,null,g)}
  face(q,c,up,g);face(p,c,mul(up,-1),g)
 }
 return {tube,v}
}
