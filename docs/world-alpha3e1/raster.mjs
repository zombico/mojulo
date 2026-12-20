import {readFileSync,writeFileSync} from 'node:fs'
const t=new Float32Array(readFileSync('geometry.bin').buffer)
const unit=v=>v.map(x=>x/Math.hypot(...v))
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function raster(name,w,h,eye,aim,f,ortho=false) {
  const d=unit(sub(aim,eye)),u=unit(cross(d,[0,1,0])),v=cross(d,u)
  const depth=new Float32Array(w*h).fill(500),face=new Int32Array(w*h).fill(-1)
  const p=new Float64Array(9)
  for(let i=0;i<t.length;i+=9){
    for(let k=0;k<9;k+=3){
      const a=t[i+k]-eye[0],b=t[i+k+1]-eye[1],c=t[i+k+2]-eye[2]
      const z=d[0]*a+d[1]*b+d[2]*c,scale=ortho?f:f/z
      p[k]=w/2+scale*(u[0]*a+u[1]*b+u[2]*c)
      p[k+1]=h/2+scale*(v[0]*a+v[1]*b+v[2]*c)
      p[k+2]=z
    }
    const [x,y,z,X,Y,Z,A,B,C]=p
    if(Math.min(z,Z,C)<.05)continue
    const x0=Math.max(0,Math.ceil(Math.min(x,X,A))),x1=Math.min(w-1,Math.max(x,X,A))
    const y0=Math.max(0,Math.ceil(Math.min(y,Y,B))),y1=Math.min(h-1,Math.max(y,Y,B))
    const det=(X-x)*(B-y)-(A-x)*(Y-y)
    if(Math.abs(det)<1e-8 || x1<x0 || y1<y0)continue
    for(let j=y0;j<=y1;j++)for(let l=x0;l<=x1;l++){
      const s=((l-x)*(B-y)-(j-y)*(A-x))/det,r=((j-y)*(X-x)-(l-x)*(Y-y))/det
      if(s<0||r<0||s+r>1)continue
      const a=ortho?z+s*(Z-z)+r*(C-z):1/((1-s-r)/z+s/Z+r/C)
      const idx=j*w+l
      if(a<depth[idx]){depth[idx]=a;face[idx]=i/9}
    }
  }
  writeFileSync(name+'.json',JSON.stringify({w,h,eye,d,u,v,f}))
  writeFileSync(name+'.depth',Buffer.from(depth.buffer))
  writeFileSync(name+'.face',Buffer.from(face.buffer))
}
raster('sun',3072,3072,[6,55,33],[0,1,0],50,true)
raster('cut',1920,1080,[1,8,22],[1,1,-3],1230)
raster('market',1920,1080,[-3.6,4.1,10.4],[-8.4,1.65,2],1420)
raster('span',1920,1080,[-7.5,2,2.9],[9,3,-2],1350)
