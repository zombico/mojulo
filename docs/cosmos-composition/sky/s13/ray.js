function column(model,[x,z]){
 const hits=[]
 for(let p of model.patches){
  const [a,b,c]=p.origin,[d,e,f]=p.u,[h,k,l]=p.v,det=d*l-f*h
  if(Math.abs(det)<1e-10)continue
  let u=((x-a)*l-(z-c)*h)/det,v=((z-c)*d-(x-a)*f)/det
  if(u< -1e-8||v< -1e-8||u>1+1e-8||v>1+1e-8||(p.corners.length===3&&u+v>1+1e-8))continue
  hits.push({id:p.id,height:+(b+e*u+k*v).toFixed(8),up:p.outward[1],role:p.role,uv:[u,v]})
 }
 return hits.sort((a,b)=>b.height-a.height||a.id.localeCompare(b.id))
}
