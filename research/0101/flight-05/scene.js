const glass=$('glass'),g=glass.getContext('2d')
const blue='#70eaff',red='#ff866c',gold='#ffd079',white='#eef9ff'
const tint=i=>i>=3?red:blue,tag=i=>['Lead','Wing 1','Wing 2','Rook','Ash','Ember'][i]
air.visible=course.visible=false;orbit.visible=true;backdrop.uniforms.sector.value=true
ambient.intensity=2.6;sun.intensity=3.3
const hulls=craft.map((c,i)=>{
 const body=mount(c.frame,false).clone(),band=new T.Color(tint(i))
 plane.add(body)
 for(const m of body.children){
  if(m.isSprite){m.material=m.material.clone();m.material.color.copy(band);continue}
  m.geometry=m.geometry.clone()
  const {position:p,color:a}=m.geometry.attributes
  for(let j=0;j<p.count;j+=3){
   const span=Math.abs(p.getY(j))/art[c.frame].span,len=p.getX(j)/art[c.frame].length
   const stripe=(span>.315&&span<.42)||len<-.355||(span<.044&&len>0)
   for(let k=j;k<j+3;k++){
    const shade=Math.min(1,.12+.86*Math.sqrt(a.getX(k)+a.getY(k)+a.getZ(k)))
    if(stripe)a.setXYZ(k,band.r,band.g,band.b)
    else a.setXYZ(k,shade*.75,shade*.85,shade)
   }
  }
 }
 return body
})
const lights=craft.map((_,i)=>{
 const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:tint(i),depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 scene.add(glow);return glow
})
const traceLines=craft.map((_,i)=>{
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*70),3))
 const path=new T.Line(geo,new T.LineBasicMaterial({color:tint(i),transparent:true,opacity:.49,depthWrite:false}))
 path.frustumCulled=false;scene.add(path);return path
})
function resize(){
 const w=glass.clientWidth,h=glass.clientHeight,d=Math.min(devicePixelRatio,1.5)
 renderer.setPixelRatio(d);renderer.setSize(w,h,false);camera.aspect=w/h
 glass.width=w*d;glass.height=h*d;g.setTransform(d,0,0,d,0,0);dirty=true
}
const vecOf=v=>vec(...v)
function positionView(a,i){
 const {p,f,u}=a[i],pos=vecOf(p),nose=vecOf(f),up=vecOf(u)
 const side=up.clone().cross(nose),w=glass.clientWidth
 const far=w<630?1.5:1
 camera.fov=55;camera.up.copy(up)
 if(view===0||view===3){
  camera.position.copy(pos).addScaledVector(nose,view===3?6:-far*28).addScaledVector(up,view===3?1:6)
  camera.lookAt(pos.clone().addScaledVector(nose,88).addScaledVector(up,view===3?1:0))
 }else if(view===1){
  const foe=a[live?mark:sim.orders[i]?.target],dir=foe?.hp?vecOf(foe.p).sub(pos).normalize():nose
  const left=up.clone().cross(dir).normalize()
  camera.position.copy(pos).addScaledVector(dir,-34*far).addScaledVector(left,13).addScaledVector(up,7)
  camera.lookAt(pos.clone().addScaledVector(dir,65))
 }else if(view===4){
  const squad=a.filter(e=>e.hp&&e.id<3).map(e=>vecOf(e.p))
  if(!squad.length)squad.push(pos)
  const mid=new T.Box3().setFromPoints(squad).getCenter(vec())
  const rivals=a.filter(e=>e.hp&&e.id>=3).map(e=>vecOf(e.p))
  const direction=rivals.length?new T.Box3().setFromPoints(rivals).getCenter(vec()).sub(mid):nose.clone()
  if(direction.length()<1)direction.copy(nose)
  direction.normalize();camera.up.set(0,0,1)
  if(Math.abs(direction.z)>.93)camera.up.set(0,1,0)
  const side=camera.up.clone().cross(direction).normalize()
  const axis=direction.negate().addScaledVector(side,.46).addScaledVector(camera.up,.37).normalize()
  const across=camera.up.clone().cross(axis).normalize(),vertical=axis.clone().cross(across)
  const angle=Math.tan(camera.fov*Math.PI/360)
  let distance=46
  for(const p of squad){
   const q=p.clone().sub(mid)
   distance=Math.max(distance,q.dot(axis)+Math.max((Math.abs(q.dot(across))+10)/(angle*camera.aspect*.81),(Math.abs(q.dot(vertical))+9)/(angle*.61)))
  }
  camera.position.copy(mid).addScaledVector(axis,distance);camera.lookAt(mid)
 }else{
  const alive=a.filter(e=>e.hp),box=new T.Box3().setFromPoints(alive.map(e=>vecOf(e.p)))
  const middle=box.getCenter(vec()),r=Math.max(60,box.getSize(vec()).length()*.62)
  camera.up.set(1,0,0);camera.position.copy(middle).addScaledVector(vec(-.42,-.25,1),r*2.2/Math.min(1,camera.aspect));camera.lookAt(middle)
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function draw(){
 const w=glass.clientWidth,h=glass.clientHeight,small=w<620,a=sim.snapshot()
 const i=a[seat].hp?seat:a.find(e=>e.hp&&e.id<3)?.id??seat
 const me=a[i],order=sim.orders[i],lock=live?mark:order?.target
 positionView(a,i);dome.position.copy(camera.position);starsMesh.position.copy(camera.position)
 for(const e of a){
  const k=e.id,b=hulls[k],f=vecOf(e.f),u=vecOf(e.u),m=traceLines[k]
  b.position.set(...e.p);b.visible=!!e.hp&&!(view===3&&i===k)
  b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f,u.clone().cross(f),u))
  for(const part of b.children)if(part.isSprite)part.scale.setScalar(2.4+3*sim.sims[k].e.thrust||3)
  m.visible=!!e.hp&&(i!==k||view===2||view===4)
  const tr=paths[k],p=m.geometry.attributes.position
  tr.forEach((v,j)=>p.setXYZ(j,...v));p.needsUpdate=true;m.geometry.setDrawRange(0,tr.length)
  const l=lights[k];l.visible=e.hit<.32;l.position.copy(b.position);l.scale.setScalar((e.hp?(i===k?12:24):72)*(1-e.hit/.32))
 }
 renderer.render(scene,camera)
 g.clearRect(0,0,w,h)
 const project=p=>{
  const v=vecOf(p).project(camera)
  return [(1+v.x)*w*.5,(1-v.y)*h*.5,v.z>=-1&&v.z<=1]
 }
 function text(s,x,y,color=white,size=11,align='left'){
  g.textAlign=align;g.font='bold '+size+'px monospace';g.fillStyle=color;g.fillText(s,x,y)
 }
 function line(x,y,X,Y,c,n=1){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=n;g.stroke()}
 function circle(x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=1;g.stroke()}
 for(const b of sim.bolts){
  const [x,y,ok]=project(b.p),[X,Y,front]=project(b.p.map((v,k)=>v-b.v[k]*.021))
  if(!ok||!front)continue
  g.shadowColor=tint(b.i);g.shadowBlur=7;line(x,y,X,Y,tint(b.i),3.5);line(x,y,X,Y,white,1.1);g.shadowBlur=0
 }
 for(const ev of sim.events.slice(-28)){
  const t=(sim.tick-ev.tick)/30,kill=ev.kind==='kill'
  if(t>(kill?1:.18))continue
  const [x,y,ok]=project(ev.p);if(!ok)continue
  g.globalAlpha=Math.max(0,1-t/(kill?1:.18))
  if(kill)for(let j=0;j<26;j++){
   const angle=j*2.4,r=(5+t*85)*(.3+j%8/8)
   const dx=r*Math.cos(angle),dy=r*Math.sin(angle)
   line(x+dx,y+dy,x+dx*.78,y+dy*.78,j%2?gold:red,2)
  }
  circle(x,y,kill?11+65*t:6+47*t,kill?gold:tint(ev.j));g.globalAlpha=1
 }
 const tags=[]
 const obstacles=a.filter(e=>e.hp&&(e.id!==i||view===2||view===4)).map(e=>project(e.p)).filter(q=>q[2])
 if(view!==2&&view!==4){
  obstacles.push([w/2,h/2])
  if(view!==3){
   const [x,y]=project(me.p)
   for(let j=-2;j<=2;j++)obstacles.push([x+j*45,y])
  }
 }
 for(const e of a){
  const k=e.id
  if(!e.hp||(k===i&&view!==2&&view!==4))continue
  const [x,y,ok]=project(e.p),c=tint(k),d=Math.round(vecOf(me.p).distanceTo(vecOf(e.p)))
  if(!ok||x<10||x>w-10||y<27||y>h-10)continue
  const r=Math.min(47,Math.max(8,h*5/Math.max(1,d)))
  if(lock===k||view===2)circle(x,y,view===2?8:r+3,c)
  const str=tag(k)+(small||view===2?'':'  '+d+' m')
  const width=str.length*6.7+14
  let X=x,Y=y,best=Infinity
  for(const shift of [0,-1,1,-2,2])for(const off of [-1,1,-2,2,-3,3]){
   const x1=Math.max(6+width/2,Math.min(w-width/2-6,x+shift*(width*.72+12)))
   const y1=Math.max(51,Math.min(h-70,y+off*25+Math.sign(off)*Math.min(r,24)))
   let cost=Math.hypot(x-x1,y-y1)+(off>0?8:0)
   for(const [x2,y2,l] of tags)if(Math.abs(y1-y2)<23&&Math.abs(x1-x2)<(width+l)/2+5)cost+=1500
   for(const [x2,y2] of obstacles)if(Math.abs(y1-y2)<26&&Math.abs(x1-x2)<width/2+13)cost+=400
   if(cost<best){best=cost;X=x1;Y=y1}
  }
  tags.push([X,Y,width])
  line(x,y,X,Y,c+'88');g.fillStyle='#06111fe0';g.fillRect(X-width/2,Y-13,width,19)
  text(str,X,Y,c,11,'center');line(X-width/2,Y+6,X-width/2+width*e.hp/e.max,Y+6,c,2)
 }
 if(view!==2&&view!==4){
  const q=me.p.map((v,k)=>v+me.f[k]*250),[x,y,ok]=project(q)
  if(ok){
   circle(x,y,10,white+'c0')
   for(const s of [-1,1])line(x+6*s,y,x+16*s,y,white)
   line(x,y-4,x,y+4,white)
  }
  if(a[lock]?.hp){
   const [x,y,front]=project(desk.intercept(me,a[lock],900))
   if(!front||x<14||x>w-14||y<40||y>h-35){
    const dx=(x-w/2)*(front?1:-1),dy=(y-h/2)*(front?1:-1)
    const theta=Math.atan2(dy,dx),size=Math.min(w,h)*.33
    g.save();g.translate(w/2+size*Math.cos(theta),h/2+size*Math.sin(theta));g.rotate(theta)
    line(-9,-6,1,0,gold,2);line(-9,6,1,0,gold,2);g.restore()
   }else{g.setLineDash([3,3]);circle(x,y,12,gold);g.setLineDash([])}
  }
 }
 const strip=g.createLinearGradient(0,0,0,h)
 for(const [at,col] of [[0,'#040915ee'],[.16,'#04091500'],[.76,'#04091500'],[1,'#040915ee']])strip.addColorStop(at,col)
 g.fillStyle=strip;g.fillRect(0,0,w,h)
 const result=sim.grade()
 text('AZURE  '+result.blue,16,25,blue,13);text(result.red+'  CORAL',w-16,25,red,13,'right')
 text(sim.end?sim.end.toUpperCase():live?'LIVE · '+power.toUpperCase():agent.toUpperCase()+'  /  '+(draft?'DRAFT':'REVISED'),w/2,25,white,small?11:13,'center')
 const R=small?35:52,cx=w-R-18,cy=h-R-16
 g.fillStyle='#081729bc';g.beginPath();g.arc(cx,cy,R,0,Math.PI*2);g.fill()
 circle(cx,cy,R,'#86bfdfaa');circle(cx,cy,R*.5,'#86bfdf55')
 line(cx-R,cy,cx+R,cy,'#86bfdf55');line(cx,cy-R,cx,cy+R,'#86bfdf55')
 for(const e of a.filter(x=>x.hp)){
  const v=vecOf(e.p).sub(vecOf(me.p)).normalize(),f=vecOf(me.f),u=vecOf(me.u)
  const x=cx-v.dot(u.clone().cross(f))*R*.9,y=cy-v.dot(f)*R*.9
  g.fillStyle=e.id===i?white:tint(e.id);g.fillRect(x-2.5,y-2.5,5,5)
  if(lock===e.id)circle(x,y,6,gold)
 }
 const foe=a[lock]
 text(tag(i).toUpperCase()+'  /  '+craft[i].name.toUpperCase()+'   '+Math.round(me.speed)+' m/s',16,h-52,blue,12)
 text((live?'Manual':order?.intent||'Inbound')+(foe?.hp?'   ›   '+tag(lock):''),16,h-31,white,small?13:17)
 text('HULL '+Math.ceil(me.hp)+'   F/A '+me.shield.map(Math.ceil).join('/')+'   CELL '+Math.floor(me.energy),16,h-12,white,11)
 if(!small){
  const last=sim.events.filter(e=>e.kind==='kill').at(-1)
  if(last&&sim.tick-last.tick<90)text(tag(last.i)+'  ×  '+tag(last.j),w/2,h-23,gold,14,'center')
 }
 report()
}
