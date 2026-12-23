const a=-42*Math.PI/180, c=Math.cos(a), s=Math.sin(a)
const point=(d,l,y)=>[18.48+c*d-s*l,y,4.30+s*d+c*l]
const bowls=[[18.72,.40,3.34],[19.31,.57,3.68],[19.58,.45,4.46]]
const ears=[-.4,0,.4].flatMap(l=>[1.15,1.30].map(y=>point(2.34,l,y)))
const sources=(height)=>Array.from({length:13},(_,i)=>(i-6)*.2).flatMap(l=>[1.48,1.62,1.76].map(y=>point(3.45,l,y+height)))
export function test(t,height=0) { const voices=sources(height)
 const near=[]
 for(let i=0;i<t.length;i+=9){
   const x=t[i],y=t[i+1],z=t[i+2],u=t[i+3],v=t[i+4],w=t[i+5],p=t[i+6],q=t[i+7],r=t[i+8]
   if(Math.max(x,u,p)<18.7||Math.min(x,u,p)>21.9||Math.max(z,w,r)<1.09||Math.min(z,w,r)>4.47||Math.max(y,v,q)<.39||Math.min(y,v,q)>9)continue
   near.push([x,y,z,u-x,v-y,w-z,p-x,q-y,r-z])
 }
 // Two-sided segment/triangle intersection.
 function blocked([x,y,z],[X,Y,Z]){
   const dx=X-x,dy=Y-y,dz=Z-z
   for(const [a,b,c,i,j,k,h,m,n] of near){
     const px=dy*n-dz*m,py=dz*h-dx*n,pz=dx*m-dy*h
     const det=i*px+j*py+k*pz
     if(Math.abs(det)<1e-12)continue
     const f=x-a,g=y-b,l=z-c,u=(px*f+py*g+pz*l)/det
     if(u< -1e-8||u>1.00000001)continue
     const qx=g*k-l*j,qy=l*i-f*k,qz=f*j-g*i,v=(dx*qx+dy*qy+dz*qz)/det
     if(v< -1e-8||v+u>1.00000001)continue
     const d=(h*qx+m*qy+n*qz)/det
     if(d>1e-7&&d<.9999999)return true
   }
   return false
 }
 const counts=ears.map(e=>voices.filter(v=>blocked(e,v)).length)
 const blockedRays=counts.reduce((a,b)=>a+b,0), worst=Math.min(...counts)/39
 const openBowls=ears.reduce((n,e)=>n+bowls.filter(b=>!blocked(e,b)).length,0)
 const rain=bowls.filter(b=>!blocked(b,[b[0],9,b[2]])).length
 return {pass:blockedRays/234>=.96&&worst>=.90&&openBowls===18&&rain===3,blockedRays,total:234,worst,openBowls,rain}
}
