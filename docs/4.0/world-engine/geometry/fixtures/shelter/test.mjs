const angle=-42*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
export function test(t,slope=1,drift=0){
  const near=[]
  for(let i=0;i<t.length;i+=9){
    if(Math.max(t[i],t[i+3],t[i+6])<18.71||Math.min(t[i],t[i+3],t[i+6])>21.75||
       Math.max(t[i+1],t[i+4],t[i+7])<.37||
       Math.max(t[i+2],t[i+5],t[i+8])<1.28||Math.min(t[i+2],t[i+5],t[i+8])>4.47)continue
    const x=t[i],y=t[i+1],z=t[i+2]
    near.push([x,y,z,t[i+3]-x,t[i+4]-y,t[i+5]-z,t[i+6]-x,t[i+7]-y,t[i+8]-z])
  }
  // Project along the storm direction onto y=constant. Solve for barycentric coordinates there.
  function hits(dx,dz,origins,limit){
    let count=0
    const faces=[]
    for(const [x,y,z,a,b,d,e,f,g] of near){
      const u=a-dx*b,v=d-dz*b,w=e-dx*f,q=g-dz*f,det=u*q-v*w
      if(Math.abs(det)<1e-10)continue
      faces.push({x:x-y*dx,z:z-y*dz,y,b,f,A:q/det,B:-w/det,C:-v/det,D:u/det})
    }
    for(const [x,y,z] of origins){
      const X=x-dx*y,Z=z-dz*y
      for(const h of faces){
        const r=X-h.x,t=Z-h.z,i=h.A*r+h.B*t
        if(i< -1e-7||i>1.0000001)continue
        const j=h.C*r+h.D*t
        if(j< -1e-7||i+j>1.0000001)continue
        const dist=h.y+h.b*i+h.f*j-y
        if(dist>0&&dist<=limit){count++;break}
      }
    }
    return count
  }
  const heads=[]
  for(let i=-6;i<=6;i++)for(let j=0;j<=8;j++)heads.push([18.48+c*2.32-s*i*.08,1.2+j*.04,4.30+s*2.32+c*i*.08])
  const byDirection=[-15,0,15].map(offset=>{
    const a=angle+(offset+drift)*Math.PI/180
    return hits(slope*Math.cos(a),slope*Math.sin(a),heads,1.2)
  })
  const blocked=byDirection.reduce((a,b)=>a+b,0),rays=heads.length*3
  const openCups=3-hits(0,0,[[18.72,.371,3.34],[19.31,.541,3.68],[19.58,.421,4.46]],Infinity)
  return {pass:blocked>=.95*rays&&Math.min(...byDirection)>=.9*heads.length&&openCups===3,blocked,rays,left:byDirection[0],middle:byDirection[1],right:byDirection[2],openCups}
}
