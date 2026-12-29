// Project the same orthographic view used by the vertex shader.
function stage12(g,m,bodyPass){
 const a=cfg.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const G=m.ground,wide=cfg.zoom===7,close=cfg.zoom===11,z=wide?.327:close?1.64:.516
 if(!wide&&!close&&cfg.zoom!==10)return
 const chosen=G.legs[+cfg.mirror],focus=close?g12.sum(chosen.origin,chosen.F,73):[0,m.walk?.centre||0,G.base]
 if(close&&m.walk)focus[2]=G.base
 const baseY=wide?615:close?555:607
 const project=([x,y,h])=>[480+z*(c*(x-focus[0])+s*(y-focus[1])),baseY-z*((h-focus[2])*.99+.141*(s*(x-focus[0])-c*(y-focus[1])))]
 const stroke=(pts,col,w=1,fill='')=>{
  g.beginPath()
  for(const p of pts)g.lineTo(...project(p))
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(col){g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 }
 const dot=(p,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(...project(p),r,0,Math.PI*2);g.fill()}
 const legColor=i=>i?'#64f5ca':'#ffc06c'
 const pos=(q,u,b,h)=>[q.origin[0]+u*q.X[0]+b*q.F[0],q.origin[1]+u*q.X[1]+b*q.F[1],q.origin[2]+h]
 const order=[0,1].sort((i,j)=>c*(G.anchor[i][1]-G.anchor[j][1])-s*(G.anchor[i][0]-G.anchor[j][0]))
 g.save();g.scale(g.canvas.width/960,g.canvas.height/690)
 g.lineJoin=g.lineCap='round'
 if(!bodyPass){
  const y=baseY
  const floor=g.createLinearGradient(0,y-129,0,y+86)
  floor.addColorStop(0,'rgba(38,59,64,0)');floor.addColorStop(.67,'#40545a');floor.addColorStop(1,'#1f3136')
  g.fillStyle=floor;g.fillRect(0,y-129,960,214)
  g.save()
  g.beginPath();g.rect(0,y-92,960,185);g.clip()
  for(let j=-13;j<=13;j++){
   stroke([[-2600,j*200,G.base],[2600,j*200,G.base]],'#a4bfbd21',.8)
   stroke([[j*200,-2600,G.base],[j*200,2600,G.base]],'#a4bfbd21',.8)
  }
  g.restore()
  if(m.walk)floor14(g,m,project,stroke,dot,z,close)
  else for(const i of order){
   const q=G.legs[i],delta=G.pads[i],at=(u,b,h=0)=>pos(q,u,b,h)
   const halo=(p,rx,ry,alpha)=>{
    const [x,y]=project(p);g.save();g.translate(x,y);g.scale(rx,ry)
    const shade=g.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'rgba(3,11,16,'+alpha+')');shade.addColorStop(1,'rgba(6,14,20,0)')
    g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
   }
   halo(at(0,60,-delta),260*z,42*z,.75)
   const corners=[[-85,-100],[85,-100],[85,228],[-85,228]]
   const cornersAt=h=>corners.map(([x,y])=>at(x,y,h))
   const lo=cornersAt(-delta-6),hi=cornersAt(0)
   const sides=corners.map((q,j)=>[j,(j+1)%4]).sort(([j,k],[l,r])=>c*(hi[j][1]+hi[k][1]-hi[l][1]-hi[r][1])-s*(hi[j][0]+hi[k][0]-hi[l][0]-hi[r][0]))
   for(const [j,k] of sides)stroke([hi[j],lo[j],lo[k],hi[k]],'#1b3034',.8,j%2?'#192b31':'#263d43')
   stroke(hi,'#9db6b88c',1.2,'#5b7074')
   for(let j=0;j<4;j++){
    const k=(j+1)%4
    stroke([hi[j],hi[k]],legColor(i),1.6)
   }
   for(let j=-60;j<=196;j+=32)stroke([at(-75,j),at(75,j)],'#b6cfcd4d',.8)
   for(let t=-40;t<191;t+=28)halo(at(0,t),88*z,12*z,G.planted?.61*Math.exp(-Math.max(0,165-t)*q.foot.pitch/45):.24)
  }
 }else if(cfg.guides){
  for(const i of order){
   if(close&&i!==+cfg.mirror)continue
   const q=G.legs[i],col=legColor(i),pts=[q.hip,q.knee,q.ankle,q.ball]
   stroke(pts,'#0c181c7d',5);stroke(pts,col,2.2)
   for(const p of pts.slice(0,3)){dot(p,6.1,'#172327');dot(p,3.9,col)}
   stroke(q.path,'#142128',close?6:4.5)
   stroke(q.path,col,close?3.4:2.1)
   for(const pt of [q.heel,q.ball,q.toe]){dot(pt,close?7:4.2,'#102329');dot(pt,close?4.6:2.8,col)}
   if(m.action13&&q.foot.active){
    const v=q.foot,at=b=>pos(q,0,b,0)
    const start=v.tip>.000001?193:v.pitch>.000001?165:60*v.load-48
    stroke([at(start),at(203)],'#fff4c6',close?6:3.4)
    if(close){
     const ground=[q.heel[0],q.heel[1],q.origin[2]]
     g.setLineDash([5,5]);stroke([ground,q.heel],col,1.8);g.setLineDash([])
     const [x,y]=project(q.heel)
     g.font='600 17px system-ui';g.textAlign=x>480?'left':'right';g.fillStyle='#fff6df'
     g.fillText(Math.round(v.heel)+' mm',x+(x>480?14:-14),y-12)
    }
   }
  }
  if(m.walk)guide14(g,m,project,stroke,dot,close)
  else if(!close)stroke(G.legs.map(q=>q.hip),'#fff2ceaa',1.5)
 }
 g.restore()
}
// Occlude the far shoe when the nearer support passes in front of it.
// The visible platforms are painted on the stage, using this same footprint.
let mask12
function floorDepth12(G){
 if(!G.planted||![7,10,11].includes(cfg.zoom)||!G.pads.some(h=>h>0))return
 if(!mask12)mask12=buffer()
 const vert=[],idx=[]
 for(const [i,q] of G.legs.entries()){
  if(!G.pads[i])continue
  const o=vert.length/10
  for(const h of [G.base-6,G.base+G.pads[i]-.5]){
   for(const [u,b] of [[-85,-100],[85,-100],[85,228],[-85,228]]){
    const pt=g12.sum(g12.sum(q.origin,q.X,u),q.F,b)
    vert.push(pt[0],pt[1],h,0,0,1,0,0,0,14)
   }
  }
  for(let j=0;j<4;j++){
   const a=o+j,b=o+(j+1)%4
   idx.push(a,b,a+4,b,b+4,a+4)
  }
  idx.push(o+4,o+5,o+6,o+4,o+6,o+7)
 }
 upload(mask12,new Float32Array(vert),new Uint16Array(idx))
 gl.colorMask(false,false,false,false)
 gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0)
 gl.colorMask(true,true,true,true)
}
