// Build a rest-space collar across both rings, before the motion is applied.
// A signed row parameter follows the surface even as the chin turns away.
export function fairJaw(mesh,marks,actor){
 const {n,W,body,v}=mesh,{p,step}=body
 const A=160,L=13,D=16/step,s=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 const mix=(a,b,t)=>a+(b-a)*t
 const aux=mesh.aux=new Float32Array(v.length/10*4)
 const grid=[]
 for(let j=-L;j<=D;j++){
  const row=[]
  for(let i=0;i<A;i++){
   if(j<=0){
    let k=(i-A*j)*10,x=v[k],y=v[k+1],z=v[k+2]
    const jaw=s(33,61,Math.abs(x))*s(27,70,-z)*(1-s(79,97,-z))
    const chin=Math.exp(-(x*x/1089+(z+90)**2/225))*s(30,73,y)
    const dy=y-71,dz=z-marks.me[2]-19
    const w=(actor===1?.4:1)*s(10,24,marks.sto[2]-z)*s(40,70,y)*(1-s(24,46,Math.abs(x)))
    const amount=.78*w*(1/Math.max(.1,Math.hypot(x/36,dy/29,dz/24))-1)
    row.push([x+x*amount-Math.sign(x)*jaw*2.7,y+dy*amount-3.4*chin,z+dz*amount+1.55*chin+2.5*jaw])
   }else{
    const u=i*W/A,l=Math.floor(u),a=(j*W+l)*6,b=(j*W+(l+1)%W)*6
    row.push([0,1,2].map(c=>mix(p[a+c],p[b+c],u-l)*(c===2?-1:1)))
   }
  }
  grid.push(row)
 }
 // Some length is transferred from the last coarse head rows into the
 // short neck rows. Soften across the tangent too, retaining the jaw angle.
 for(let h=0;h<(step===1?13:8);h++){
  const old=grid.map(row=>row.map(t=>t.slice()))
  for(let j=-10;j<D-1;j++){
   const a=L+j,weight=.81*(1-s(1,j<0?10:15,Math.abs(j)*(j>0?step:1)))
   for(let i=0;i<A;i++){
    const l=(i+A-1)%A,r=(i+1)%A
    for(let c=0;c<3;c++){
     grid[a][i][c]=mix(old[a][i][c],.46*(old[a-1][i][c]+old[a+1][i][c])+.04*(old[a][l][c]+old[a][r][c]),weight)
    }
   }
  }
 }
 // Retain the angle of the mandible. The underside turns inward before
 // it meets the throat, with a softer change of direction at the ear.
 for(let j=-10;j<D;j++)for(let i=0;i<A;i++){
  const t=j<0?j:j*step,u=Math.min(i,A-i),q=grid[L+j][i]
  const side=s(4,23,u)*(1-s(36,50,u))
  const curve=1.24*Math.exp(-(((t+2.5)/3.4)**2))-.84*Math.exp(-(((t-4)/5.1)**2))
  q[0]+=side*Math.sign(q[0])*curve
  q[1]+=(1-s(9,31,u))*.65*curve
 }
 for(let j=-L+1;j<D;j++){
  const a=L+j,len=j<=0?A:W
  for(let i=0;i<len;i++){
   const u=i*A/len,l=Math.floor(u),r=(l+1)%A
   const pt=(row,col,c)=>mix(grid[row][(l+col+A)%A][c],grid[row][(r+col+A)%A][c],u-l)
   const id=j<=0?i-j*A:n+(j-1)*W
   const b=id*4
   aux[b+3]=(j<=0?j:j*step)+32
   for(let c=0;c<3;c++){
    aux[b+c]=pt(a,0,c)
    if(j>0){
     const off=(j*W+i)*6+c
     p[off]=mix(p[off],aux[b+c]*(c===2?-1:1),1-s(10,16,j*step))
    }
   }
   if(j<=0){
    const [x,y,z]=[0,1,2].map(c=>pt(a,1,c)-pt(a,-1,c))
    const [d,e,f]=[0,1,2].map(c=>pt(a+1,0,c)-pt(a-1,0,c))
    const norm=[y*f-z*e,z*d-x*f,x*e-y*d],mag=Math.hypot(...norm)||1
    for(let c=0;c<3;c++)v[id*10+3+c]=mix(v[id*10+3+c],norm[c]/mag,s(-12,-4,j))
   }
  }
 }
 // Body row zero is retained as a ghost neighbour for posed normals.
 for(let i=0;i<W;i++){
  const u=i*A/W,l=Math.floor(u),r=(l+1)%A
  for(let c=0;c<3;c++)p[i*6+c]=mix(grid[L][l][c],grid[L][r][c],u-l)*(c===2?-1:1)
 }
 for(let id=n;id<v.length/10;id++){
  const a=(id-n+W)*6,b=id*4
  aux[b]=p[a];aux[b+1]=p[a+1];aux[b+2]=-p[a+2];aux[b+3]=32+p[a+4]
 }
 body.faired=true
 return mesh
}
