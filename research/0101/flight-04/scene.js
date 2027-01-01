const glass=$('glass'),g=glass.getContext('2d'),map=$('scope'),h=map.getContext('2d')
const palette=['#ffbb56','#61e4d5','#b9afff'],labels=['Lead','Wing 1','Wing 2']
const up=vec(0,0,1),fmt=(x,k=1)=>Number.isFinite(x)?x.toFixed(k):'–'
const tracks=palette.map(color=>{
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*40),3))
 const line=new T.Line(geo,new T.LineBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false}))
 line.frustumCulled=false;scene.add(line)
 return line
})
let models=[]
function prepareScene(spec){
 air.visible=!spec.space;orbit.visible=spec.space;course.visible=false
 backdrop.uniforms.sector.value=spec.space
 scene.fog=spec.space?null:new T.FogExp2(0xc3d5de,.00031)
 ambient.intensity=spec.space?2.05:1.95;sun.intensity=spec.space?3.4:2.35
 plane.clear()
 models=spec.craft.map(({frame},i)=>{
  const group=mount(frame,false)
  plane.add(group)
  if(!group.userData.coat){
   group.userData.coat=true
   const {span,length}=art[frame],band=new T.Color(palette[i])
   for(const mesh of group.children){
    if(!mesh.isMesh||mesh.userData.prop)continue
    const {position:p,color:c}=mesh.geometry.attributes
    for(let j=0;j<p.count;j+=3){
     const y=Math.abs((p.getY(j)+p.getY(j+1)+p.getY(j+2))/3)/span
     const x=(p.getX(j)+p.getX(j+1)+p.getX(j+2))/3/length
     const stripe=y>.371&&y<.456||x<-.354&&p.getZ(j)>0
     for(let k=j;k<j+3;k++){
      if(stripe)c.setXYZ(k,band.r,band.g,band.b)
      else if(y>.456)c.setXYZ(k,.02,.065,.115)
      else if(c.getX(k)+c.getY(k)+c.getZ(k)>.095){
       const n=spec.space?2.0:i===0?2.65:1.45
       if(!spec.space&&i===2)c.setXYZ(k,c.getX(k)*.25,c.getY(k)*1.2,c.getZ(k)*3.1)
       else c.setXYZ(k,c.getX(k)*n,c.getY(k)*n,c.getZ(k)*n)
      }
     }
    }
   }
  }
  return group
 })
}
function resize(){
 const w=glass.clientWidth,H=glass.clientHeight,d=Math.min(devicePixelRatio,1.5)
 renderer.setPixelRatio(d);renderer.setSize(w,H,false)
 for(const c of [glass,map]){
  c.width=Math.round(c.clientWidth*d);c.height=Math.round(c.clientHeight*d)
  c.getContext('2d').setTransform(d,0,0,d,0,0)
 }
 camera.aspect=w/H;dirty=true
}
function placeCamera(positions,forward,left){
 const target=positions[seat]
 camera.up.copy(up)
 camera.fov=view===2?42:50
 if(view===2){
  const s=models[seat],r=spec.craft[seat].radius
  const f=vec(1,0,0).applyQuaternion(s.quaternion)
  camera.position.copy(target).addScaledVector(f,-r*4.3).addScaledVector(up,r*1.45)
  camera.lookAt(target.clone().addScaledVector(up,r*.48))
 }else{
  const middle=positions.reduce((a,b)=>a.add(b),vec()).multiplyScalar(1/3)
  const side=view===3
  const axis=view===1?up.clone():side?left.clone().multiplyScalar(-1).addScaledVector(up,.14).normalize():
    forward.clone().multiplyScalar(-1).addScaledVector(left,shape==='column'?-.9:-.22).addScaledVector(up,.35).normalize()
  if(view===1)camera.up.copy(forward)
  const horizontal=camera.up.clone().cross(axis).normalize(),vertical=axis.clone().cross(horizontal)
  const half=Math.tan(camera.fov*Math.PI/360)
  let dist=0
  positions.forEach((p,i)=>{
   const q=p.clone().sub(middle),r=spec.craft[i].radius
   dist=Math.max(dist,q.dot(axis)+Math.max((Math.abs(q.dot(horizontal))+r)/(.82*camera.aspect*half),
    (Math.abs(q.dot(vertical))+r*.75)/(.64*half)))
  })
  camera.position.copy(middle).addScaledVector(axis,Math.max(52,dist))
  camera.lookAt(middle)
 }
 camera.updateProjectionMatrix()
 dome.position.copy(camera.position);starsMesh.position.copy(camera.position)
}
function scope(points,slots,front,left){
 const W=map.clientWidth,H=map.clientHeight,c=vec(),coords=[]
 for(const p of [...points,...slots]){
  c.copy(p).sub(points[0]);coords.push([-c.dot(left),-c.dot(front)])
 }
 const low=Math.min(...coords.map(p=>p[1])),high=Math.max(...coords.map(p=>p[1]))
 const scale=Math.min((W-36)/Math.max(80,2*Math.max(...coords.map(p=>Math.abs(p[0])))),(H-36)/Math.max(60,high-low))
 $('scale').textContent=fmt(W/scale,0)+' m across'
 h.clearRect(0,0,W,H)
 const pixels=coords.map(([x,y])=>[W/2+x*scale,H/2+(y-(low+high)/2)*scale])
 h.strokeStyle='#283d52';h.lineWidth=1
 for(let i=-4;i<5;i++){
  h.beginPath();h.moveTo(W/2+i*30,0);h.lineTo(W/2+i*30,H);h.stroke()
  h.beginPath();h.moveTo(0,H/2+i*30);h.lineTo(W,H/2+i*30);h.stroke()
 }
 for(let i=1;i<3;i++){
  const [x,y]=pixels[3+i]
  h.strokeStyle=palette[i];h.setLineDash([3,3]);h.beginPath();h.arc(x,y,Math.max(5,8*scale),0,Math.PI*2);h.stroke()
  h.beginPath();h.moveTo(...pixels[i]);h.lineTo(x,y);h.stroke()
 }
 h.setLineDash([])
 for(const [i,[x,y]] of pixels.slice(0,3).entries()){
  h.fillStyle=palette[i];h.beginPath();h.moveTo(x,y-7);h.lineTo(x+5,y+5);h.lineTo(x,y+3);h.lineTo(x-5,y+5);h.closePath();h.fill()
  if(i===seat){h.strokeStyle='#fff';h.beginPath();h.arc(x,y,10,0,Math.PI*2);h.stroke()}
 }
}
function draw(){
 const w=glass.clientWidth,H=glass.clientHeight
 const obs=sim.sims.map(s=>s.see()),points=sim.pos().map(p=>vec(...p)),slots=sim.marks.map(p=>vec(...p))
 const front=vec(Math.cos(obs[0].heading),Math.sin(obs[0].heading),0),left=up.clone().cross(front)
 const wind=spec.craft[0].rule.air
 if(wind)airMotion.value.set(...wind.dir).multiplyScalar(wind.speed*sim.world.time)
 for(const [i,s] of sim.sims.entries()){
  const o=obs[i],e=s.e,m=models[i]
  const f=vec(Math.cos(o.heading)*Math.cos(o.pitch),Math.sin(o.heading)*Math.cos(o.pitch),Math.sin(o.pitch))
  const u=spec.space?vec(...e.sfU):f.clone().cross(vec(-Math.sin(o.heading),Math.cos(o.heading),0)).applyAxisAngle(f,o.bank)
  m.position.copy(points[i])
  m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f,u.clone().cross(f),u))
  for(const part of m.children){
   if(part.userData.prop)part.rotation.x=e.gaitPhase*3
   if(part.userData.jet)part.scale.setScalar(1.7+1.6*(e.thrust??o.lever))
  }
  const line=tracks[i],a=line.geometry.attributes.position
  history.forEach((p,j)=>a.setXYZ(j,...p[i]))
  a.setXYZ(history.length,...sim.pos()[i]);a.needsUpdate=true
  line.geometry.setDrawRange(0,history.length+1)
 }
 placeCamera(points,front,left)
 renderer.render(scene,camera)
 g.clearRect(0,0,w,H)
 const grad=g.createLinearGradient(0,H-78,0,H)
 grad.addColorStop(0,'rgba(5,14,24,0)');grad.addColorStop(1,'rgba(5,14,24,.93)')
 g.fillStyle=grad;g.fillRect(0,H-78,w,78)
 const project=p=>{const v=p.clone().project(camera);return [(v.x+1)*w/2,(1-v.y)*H/2,v.z]}
 const tags=[]
 for(const [i,p] of points.entries()){
  const [x,y,z]=project(p),[tx,ty,tz]=project(slots[i])
  if(i&&tz<1&&tz>0&&Math.hypot(tx-x,ty-y)>16){
   g.strokeStyle=palette[i];g.setLineDash([4,4]);g.lineWidth=1.6
   g.beginPath();g.arc(tx,ty,10,0,Math.PI*2);g.stroke()
   if(z<1&&z>0){g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()}
   g.setLineDash([])
  }
  if(z>1||z<0||x<0||x>w||y<0||y>H)continue
  const text=w<610?labels[i]:labels[i]+'  /  '+spec.craft[i].name
  g.font='bold '+(w<610?10:11)+'px system-ui'
  const width=g.measureText(text).width+18
  const X=Math.max(5,Math.min(w-width-5,x-width/2))
  let Y=Math.max(42,y-(view===2?88:49))
  for(const [a,b,c] of tags)if(X<a+c+4&&X+width>a&&Math.abs(Y-b)<25)Y=b-26>34?b-26:b+26
  tags.push([X,Y,width])
  g.strokeStyle=palette[i];g.lineWidth=1;g.beginPath();g.moveTo(X+width/2,Y+21);g.lineTo(x,y-6);g.stroke()
  g.fillStyle='#0a1726e6';g.fillRect(X,Y,width,21)
  g.fillStyle=palette[i];g.fillRect(X,Y,3,21);g.textAlign='left';g.fillText(text,X+10,Y+14)
 }
 const gap=sim.clearance,e=Math.max(...sim.getErrors())
 const stats=[['TIME',fmt(sim.world.time)+' s'],['LEAD SPEED',fmt(obs[0].speed)+' m/s'],['MAX ERROR',fmt(e)+' m'],['BUFFER GAP',fmt(gap)+' m']]
 stats.forEach(([k,v],i)=>{
  const x=w*(i+.5)/4
  g.textAlign='center';g.font='600 '+(w<600?9:11)+'px monospace';g.fillStyle='#d0e4ef';g.fillText(k,x,H-35)
  g.font='bold '+(w<600?13:18)+'px monospace';g.fillStyle=(i===2&&e>8||i===3&&gap<0)?'#ffbe64':'#fff';g.fillText(v,x,H-13,w/4-7)
 })
 scope(points,slots,front,left);report()
}
