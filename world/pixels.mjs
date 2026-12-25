import {perspective} from './eyes.mjs'
export function pixels(mesh,angle) {
  if(mesh.cameras)return perspective(mesh)
  const {t,c,center,scale}=mesh
  const w=1200,h=620,stride=1+w*3
  const rgb=new Uint8Array(h*stride),depth=new Float64Array(w*h).fill(-Infinity)
  const a=(angle%360)*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a)
  const tilt=.52,up=Math.sqrt(1-tilt*tilt)
  function point(i) {
    const x=t[i]-center[0],y=t[i+1]-center[1],z=t[i+2]-center[2]
    const d=x*sin+z*cos
    return [w/2+scale*(x*cos-z*sin),h/2+scale*(tilt*d-up*y),d*up+tilt*y]
  }
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=y*stride+x*3+1
    const wave=Math.sin(y*.62+Math.sin(x*.02+y*.13))*3+Math.sin(y*.083+x*.014)*4
    rgb[i]=19+wave
    rgb[i+1]=89-y*.068+wave
    rgb[i+2]=107-y*.068+wave
  }
  for(let i=0;i<t.length;i+=9) {
    const [x,y,z]=point(i),[u,v,q]=point(i+3),[j,k,r]=point(i+6)
    const X=u-x,Y=v-y,U=j-x,V=k-y,D=X*V-Y*U
    if(Math.abs(D)<1e-8) continue
    const left=Math.max(0,Math.ceil(Math.min(x,u,j))),right=Math.min(w-1,Math.max(x,u,j))
    const top=Math.max(0,Math.ceil(Math.min(y,v,k))),bottom=Math.min(h-1,Math.max(y,v,k))
    const A=t[i+3]-t[i],B=t[i+4]-t[i+1],C=t[i+5]-t[i+2]
    const E=t[i+6]-t[i],F=t[i+7]-t[i+1],G=t[i+8]-t[i+2]
    const nx=B*G-C*F,ny=C*E-A*G,nz=A*F-B*E
    const light=.44+.56*Math.abs((-.51*nx+.85*ny+.12*nz)/Math.hypot(nx,ny,nz))
    const tone=c[i/9],shade=tone>0xffffff?1:light
    for(let py=top;py<=bottom;py++) for(let px=left;px<=right;px++){
      const b=((px-x)*V-(py-y)*U)/D,f=((py-y)*X-(px-x)*Y)/D
      if(b< -1e-8||f< -1e-8||b+f>1.00000001)continue
      const d=z+b*(q-z)+f*(r-z),idx=py*w+px
      if(d<=depth[idx])continue
      depth[idx]=d
      const p=py*stride+px*3+1
      rgb[p]=((tone>>16)&255)*shade
      rgb[p+1]=((tone>>8)&255)*shade
      rgb[p+2]=(tone&255)*shade
    }
  }
  return {w,h,rgb}
}
