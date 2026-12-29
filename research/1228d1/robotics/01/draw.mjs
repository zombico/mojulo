// Orthographic CPU rasterizer. Position and rotation come only from the
// submitted drawing. Specular response, edge rounding and shadows are visual.
const PI=Math.PI,rad=PI/180
const norm=([x,y,z])=>{const s=Math.hypot(x,y,z)||1;return [x/s,y/s,z/s]}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function rotate([x,y,z],axis,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  if(axis===2)return [x*c-y*s,y*c+x*s,z]
  if(axis===1)return [x*c+z*s,y,z*c-x*s]
  return [x,y*c-z*s,z*c+y*s]
}
function solid(part,expand){
  if(part.triangles)return {role:part[7],tris:part.triangles}
  const [shape,x,y,z,w,h,d,role,rz=0,ry=0,rx=0]=part
  const half=[w/2,h/2,d/2],tris=[]
  const turn=p=>rotate(rotate(rotate(p,2,rz*rad),1,ry*rad),0,rx*rad)
  function vertex(p,n){
    const v=turn(p)
    return [[v[0]+x*expand,v[1]+y*expand,v[2]+z*expand],turn(n)]
  }
  function patch(u,v,fn){
    const points=v.map(b=>u.map(a=>fn(a,b)))
    for(let j=1;j<v.length;j++)for(let i=1;i<u.length;i++){
      const p=points[j-1],q=points[j]
      tris.push([p[i-1],q[i-1],q[i]],[p[i-1],q[i],p[i]])
    }
  }
  const range=(n,a,b)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
  if(shape==='box'){
    const bevel=Math.min(.052,...half.map(v=>v*.20))
    const axis=s=>[-s,-s+bevel,s-bevel,s]
    for(let k=0;k<3;k++)for(const dir of [-1,1]){
      const i=(k+1)%3,j=(k+2)%3
      patch(axis(half[i]),axis(half[j]),(a,b)=>{
        const p=[];p[k]=dir*half[k];p[i]=a;p[j]=b
        const q=p.map((t,m)=>clamp(t,bevel-half[m],half[m]-bevel))
        const n=norm(p.map((t,m)=>t-q[m]))
        return vertex(q.map((t,m)=>t+bevel*n[m]),n)
      })
    }
  }else if(shape==='ball'){
    patch(range(20,0,2*PI),range(12,-PI/2,PI/2),(a,b)=>{
      const p=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]
      return vertex(p.map((t,i)=>t*half[i]),norm(p.map((t,i)=>t/half[i])))
    })
  }else{
    const r=Math.min(...half)*.08,l=Math.min(.12,2*r/Math.min(w,d))
    const ring=[[0,-h/2,-1],[1-l,-h/2,-1],[1,-h/2+r,0],[1,h/2-r,0],[1-l,h/2,1],[0,h/2,1]]
    patch(range(30,0,2*PI),ring,(a,[f,b,cap])=>
      vertex([f*w/2*Math.cos(a),b,f*d/2*Math.sin(a)],cap?[0,cap,0]:norm([Math.cos(a)/w,0,Math.sin(a)/d])))
  }
  return {role,tris}
}
export function render(canvas,parts,hue,yaw=-.62,tilt=.49,spread=1,quick=false){
  const palette={frame:[64,83,94],rubber:[36,46,53],shell:[224,228,221],work:[244,178,65],sensor:[60,174,225],tool:hue}
  const ratio=quick?1:Math.min(2.5,window.devicePixelRatio+1.2)
  const W=canvas.width=Math.round(canvas.clientWidth*ratio),H=canvas.height=Math.round(canvas.clientHeight*ratio)
  if(!W||!H)return
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(W,H),pixels=img.data
  const depth=new Float32Array(W*H).fill(-1e6)
  const view=p=>rotate(rotate(p,1,yaw),0,tilt)
  const illumination=norm([-.42,.84,.38])
  const solids=parts.map(p=>solid(p,spread))
  let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity,ground=Infinity
  for(const {tris} of solids)for(const tri of tris)for(const v of tri)if(!v.view){
    v.view=view(v[0])
    const [x,y]=v.view
    left=Math.min(left,x);right=Math.max(right,x);low=Math.min(low,y);high=Math.max(high,y);ground=Math.min(ground,v[0][1])
  }
  const scale=Math.min(.86*W/(right-left),.80*H/(high-low))
  const cx=W*.50-scale*(left+right)/2,cy=H*.49+scale*(low+high)/2
  const light=norm(rotate(illumination,0,tilt))
  const project=v=>{
    if(v.projected)return v.projected
    const [x,y,z]=v.view,[nx,ny,nz]=view(v[1])
    const lit=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2])
    const spec=Math.pow(Math.max(0,(-.24*nx+.49*ny+.84*nz)),26)
    return v.projected=[cx+scale*x,cy-scale*y,z*scale,.59+.45*lit+.09*ny,55*spec+11*(1-Math.abs(nz))**3]
  }
  function triangle(a,b,c,color){
    const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],den=u*t-v*s
    if(Math.abs(den)<1e-6)return
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])))
    const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const p=((x-a[0])*t-(y-a[1])*s)/den,q=((y-a[1])*u-(x-a[0])*v)/den,r=1-p-q
      if(p<-.00001||q<-.00001||r<-.00001)continue
      const z=r*a[2]+p*b[2]+q*c[2],i=x+y*W
      if(z<=depth[i])continue
      depth[i]=z
      const l=r*a[3]+p*b[3]+q*c[3],shine=r*a[4]+p*b[4]+q*c[4]
      for(let k=0;k<3;k++)pixels[4*i+k]=color[k]*l+shine
      pixels[4*i+3]=255
    }
  }
  for(const {role,tris} of solids)for(const [a,b,c] of tris)triangle(project(a),project(b),project(c),palette[role]??role)
  if(!quick){
    const offsets=[2,6,15,33].flatMap(d=>Array.from({length:8},(_,i)=>{
      const angle=(i+.31*d)*PI/4,dist=d*W/800
      return [Math.round(dist*Math.cos(angle))+W*Math.round(dist*Math.sin(angle)),dist]
    }))
    for(let i=0;i<depth.length;i++)if(depth[i]>-1e5){
      let occ=0
      for(const [o,dist] of offsets){
        const dz=depth[i+o]-depth[i]
        if(dz>dist*.72&&dz<dist*10)occ+=Math.min(1,(dz-.72*dist)/(dist*1.4))
      }
      const f=1-occ*.019
      for(let j=0;j<3;j++)pixels[4*i+j]*=f
    }
  }
  const body=document.createElement('canvas');body.width=W;body.height=H
  body.getContext('2d').putImageData(img,0,0)
  const shade=document.createElement('canvas');shade.width=W;shade.height=H
  const shadow=shade.getContext('2d')
  ctx.save()
  ctx.filter='blur('+Math.max(2,W/53)+'px)'
  shadow.fillStyle='#2d414f21'
  for(const p of parts){
    if(p.triangles)continue
    const [x,y]=view([p[1]*spread,ground,p[3]*spread])
    shadow.beginPath()
    shadow.ellipse(cx+x*scale,cy-y*scale,scale*Math.max(p[4],p[6])*.54,scale*Math.max(.13,Math.min(p[4],p[6])*.52*Math.sin(tilt)),0,0,2*PI)
    shadow.fill()
  }
  if(!quick)ctx.drawImage(shade,0,0)
  ctx.restore()
  ctx.drawImage(body,0,0)
}
