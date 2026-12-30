import {perspective} from './eyes.mjs'
export function pixels(mesh,angle) {
  if(mesh.cameras)return perspective(mesh)
  const {t,c,center,scale}=mesh
  const w=1200,h=620,stride=1+w*3
  const rgb=new Uint8Array(h*stride),depth=new Float64Array(w*h).fill(-Infinity)
  const a=(angle%360)*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a)
  const tilt=mesh.coast ? .37 : .52,up=Math.sqrt(1-tilt*tilt)
  function point(i) {
    const x=t[i]-center[0],y=t[i+1]-center[1],z=t[i+2]-center[2]
    const d=x*sin+z*cos
    return [w/2+scale*(x*cos-z*sin),h/2+scale*(tilt*d-up*y),d*up+tilt*y]
  }
  if(!mesh.coast)for(let y=0;y<h;y++) for(let x=0;x<w;x++){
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
  if(mesh.coast)atmosphere(mesh.coast,w,h,rgb,depth,scale,tilt,up,center[1],a)
  return {w,h,rgb}
}

// Atmospheric perspective for the optional coastal illustration. The scene
// has an orthographic lens. Water depth follows its projected surface, and
// each visible triangle uses the same camera depth as the occlusion test.
function atmosphere({fog,offset},w,h,rgb,depth,scale,tilt,up,cy,angle){
  const horizon=119, sun=w*.77+65*Math.sin(angle), stride=1+w*3
  const ridge=new Float32Array(w), shore=new Float32Array(w)
  for(let x=0;x<w;x++){
    const a=x+offset+w*Math.sin(angle)
    ridge[x]=horizon-8-42*Math.abs(Math.sin(.006*a)*Math.cos(.014*a))-
      9*Math.sin(.043*a)-4*Math.sin(.123*a)
    shore[x]=horizon-2-22*Math.abs(Math.cos(.009*a)*Math.sin(.017*a))-5*Math.sin(.072*a)
  }
  for(let y=0;y<h;y++){
    const water=y>=horizon, v=(y-horizon)/(h-horizon)
    const seaDepth=(y-h/2)/scale*up/tilt-(cy+.2)/tilt
    const phase=13*Math.sin(y*.53)+7*Math.sin(y*3.47)+3*Math.cos(y*11)
    const shimmer=Math.sin(y*3.3)*Math.cos(y*.71)
    for(let x=0;x<w;x++){
      const p=y*stride+3*x+1, d=depth[y*w+x], dx=x-sun
      const dist=Number.isFinite(d)?d:water?seaDepth:-20
      const glint=Math.max(0,1-(dx*dx+(y-75)**2)/56000)
      let r=rgb[p],g=rgb[p+1],b=rgb[p+2]
      if(!Number.isFinite(d)){
        if(!water){
          const u=y/horizon
          r=91+150*u;g=161+51*u;b=191-17*u
          if(dx*dx+(y-75)**2<22*22){r=255;g=254;b=211}
          else {r+=glint*61;g+=glint*37;b+=glint*8}
          if(y>=ridge[x]){r=124;g=154;b=165}
          if(y>=shore[x]){r=69;g=114;b=133}
        }else{
          const shadow=Math.max(0,1-((x-w/2-16)/300)**2-((y-430)/90)**2)
          const wave=Math.sin(x*.049+phase)+.55*Math.cos(x*.104-y*.92)
          const light=(wave>1.36?36:wave*6+phase*.6)-shadow*44
          const path=Math.abs(dx+phase*(2+v*5))
          const reflection=path<24+v*78&&shimmer>.23?123:Math.max(0,1-path/200)*22
          r=68-51*v+light+reflection;g=162-79*v+light+reflection*.77;b=177-73*v+light+reflection*.33
        }
      }
      if(fog){
        // Stratified banks drift in depth across the water. Close objects
        // keep contrast while distant silhouettes disappear into the air.
        const bank=Math.sin(.01*x+.038*y+Math.cos(x*.009))+
          .54*Math.sin(.018*x-.061*y+phase*.009)+.21*Math.cos(.057*x+.11*y)+
          .14*Math.sin(.125*x+.171*y+Math.sin(.09*x))
        const band=Math.exp(-((y-205-26*bank)**2)/4800)+.8*Math.exp(-((y-398-23*bank)**2)/1700)
        const opacity=Math.min(.98,Math.max(.06,(6.4-dist)*.064)+.23*band)
        const white=197+12*bank+17*glint+13*band
        r+=(white-r)*opacity;g+=(white+13-g)*opacity;b+=(white+17-b)*opacity
      }
      rgb[p]=Math.max(0,Math.min(255,r))
      rgb[p+1]=Math.max(0,Math.min(255,g))
      rgb[p+2]=Math.max(0,Math.min(255,b))
    }
  }
}
