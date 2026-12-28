// Shared effects for live controls and the directed flight.
let pool=[],taken=0,flashes=[],blobs=0,dust=[],numDust=0
const Y=V(0,1,0),axis=V(0,0,-1)
function beam(a,b,c,r=.075,alpha=1){
 let m=pool[taken++];if(!m){m=mesh(new T.CylinderGeometry(.69,1,1,5),beamMat(c));pool.push(m)}
 let v=b.clone().sub(a)
 m.visible=true;m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(Y,v.clone().normalize());m.scale.set(r,max(.001,v.length()),r)
 m.material.color.setHex(c);m.material.opacity=alpha
}
function flash(v,c,s,opacity=1){
 if(s<.01||opacity<=.01)return
 let f=flashes[blobs++];if(!f){f=glow(world,c,s);flashes.push(f)}
 f.position.copy(v);f.scale.setScalar(s);f.material.opacity=opacity;f.material.color.setHex(c);f.visible=true
}
function puff(v,s,c,o){
 if(s<.001||o<.001)return
 let m=dust[numDust++];if(!m){m=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,color:c}));world.add(m);dust.push(m)}
 m.position.copy(v);m.scale.set(s,s*.77,1);m.material.color.setHex(c);m.material.opacity=o;m.visible=true
}
function beginScene(t){
 shared.clock.value=t;shared.hotspot.value.w=0;blobs=taken=numDust=0
 for(let a of [...pool,...flashes,...dust])a.visible=false
 for(let m of [hero,cole,rhino]){m.parent.visible=false;m.pose()}
 for(let d of drones)d.visible=false
 for(let {m,flame,floor} of candles)m.visible=flame.visible=floor.visible=false
 rigs.forEach(({b},i)=>b.material.opacity=.94+.51*sin(4*t+i))
 rose.position.set(179-t*2.3,269,-653+t*.52);rose.rotation.set(-.19,-.36,.05)
 stones.rotation.y=t*.00098
}
function readyScene(){
 const h=cam.position.y;shared.mist.value=1-.964*ease(h,43,1018);debris.visible=h<550
 shared.px.value=hud.height*.5/Math.tan(cam.fov*PI/360)
 cam.near=h>700?4:h>150?1:.26;cam.updateProjectionMatrix()
}
function lens(from,to,f=43,roll=0){
 cam.position.copy(from);cam.fov=f+(cam.aspect<1.47?20*(1.47-cam.aspect):0)
 cam.lookAt(to);cam.rotateZ(roll);cam.updateMatrixWorld();readyScene()
}
function flashAt(p,intensity=1){
 if(intensity>shared.hotspot.value.w)shared.hotspot.value.set(p.x,p.y,p.z,intensity)
}
function boom(p,t,k=1){
 if(t<0||t>3.6)return
 const s=k*(1+3*ease(t,0,.33))
 let bright=1-ease(t,.015,.69)
 flash(p,0xff6d16,17*s,bright*2.8);flash(p,0xffefbb,7*s,bright*4)
 flashAt(p,k*1.95*bright)
 for(let i=0;i<27;i++){
   let a=2.399*i,w=(1+i%9)*2.16*k
   let v=V(sin(a)*w,(6+sin(i*27)*12)*k,cos(a)*w)
   let x=p.clone().addScaledVector(v,t);x.y-=4*t*t
   let f=1-ease(t,.18+i%4*.13,.97+i%4*.18)
   if(f>.01&&x.y>=ground(x.x,x.z)){
    beam(x,x.clone().addScaledVector(v,-.082),i%2?0xff9238:0xffe77a,.13*k*f,f);flash(x,0xff6322,3*k,f)
   }
   if(i<12){
    x=p.clone().addScaledVector(v,min(.48,t)*.56);x.y+=t*(1+i%3)*k*1.8
    let o=ease(t,0,.19)*(1-ease(t,.35,2.5+i*.047))
    puff(x,k*(1+t*10+sin(i)),i%3?0x453943:0xb0795a,o*.72)
    if(t<.87)flash(x,0xff7722,(8+16*t)*k,1.48*bright)
   }
 }
}
function spray(v,t,s=1,dx=0,dz=1){
 for(let i=0;i<17;i++){
  let w=(t*1.76+i*.6199)%1,a=6.283*i*.618
  let x=v.x+(sin(a)*5+dx*14)*w,z=v.z+(cos(a)*4+dz*14)*w
  puff(site(x,z,.24+w*1.6),s*(1+7*w),0xd8ab89,.38*(1-w))
 }
}
function ray(a,b,col,w=1){
 beam(a,b,col,.14*w,.85);beam(a,b,0xfff3df,.058*w);flash(a,col,7*w,1.45);flash(b,col,7*w,1.6)
}
function ring(p,r,c,alpha){
 for(let i=0;i<36;i++){
 let a=i*tau/36,b=(i+1)*tau/36
 beam(site(p.x+cos(a)*r,p.z+sin(a)*r,.34),site(p.x+cos(b)*r,p.z+sin(b)*r,.34),c,.108,alpha)
 }
}
function waypoint(p,t,active=true){
 if(active){flash(p,cold,5+sin(t*4));ring(p,9+((t*.54)%1)*9,cold,.86-.83*((t*.54)%1))}
}
function lightEngines(t){
 candles.forEach(({base,m,flame,floor:f},i)=>{
  let a=t-i*.57
  if(a<0)return
  let h=210*(1-seg(a,0,5.1))**1.58
  m.visible=f.visible=true;m.position.copy(base);m.position.y+=h
  f.material.opacity=2.7*ease(a,2.2,4)*(1-ease(a,5.1,5.45))
  if(a>1&&a<5.4){
   let p=m.position.clone().add(V(0,1,0));beam(p,p.clone().add(V(0,-min(41,h+2),0)),0x418eff,2.7);flash(p,0xa3eaff,36,2.3)
  }
  let k=ease(a,8,9.34)
  if(k>0){
    flame.visible=true;flame.scale.set(1,k*(1.25+.11*sin(t*44)+.51*ease(t,10,15)),1)
    let p=base.clone().add(V(0,44,0));flash(p,0x8bdcff,184*k,1.6);flashAt(p,k*1.2)
    for(let i=0;i<9;i++){
     let u=(t*1.7+.447*i)%1
     let x=p.clone().add(V(sin(i*56)*u*12,u*154,cos(i*43)*u*12))
     flash(x,0x4abfff,49*(1-u)*k,1.4*k)
    }
  }
  if(a>4.5&&a<10)for(let j=0;j<29;j++){
    let w=clamp((a-4.6)/(3+.062*j)),u=j*2.3999,r=(5+1.13*j)*w
    puff(base.clone().add(V(r*sin(u),w*6,r*cos(u))),2+16*w,j%3?0xb88968:0xe3d5c7,(1-w)*ease(w,0,.22)*.66)
  }
 })
}
function face(a,b){return atan2(a.x-b.x,a.z-b.z)}
function relative(p,x,y,z){return p.clone().add(V(x,y,z))}
function cross(p,q,t){return p.clone().lerp(q,t)}
function here(x,z,h=0){return site(x,z,h)}
function fromGround(a,b,u,h=0){return here(mix(a[0],b[0],u),mix(a[1],b[1],u),h)}
function chassis(m,v,yaw,t,rate=0,alt=0){
 m.parent.visible=true
 let clip=alt>1.65?'hover':abs(rate)>10?'boost':abs(rate)>1?'forward':'idle'
 m.pose(v,yaw,clip,t*(clip==='forward'?6.23:1.52),rate>10?1.58:alt>1.65?1:0)
 if(rate>11&&alt<3.6)spray(v,t,.82,sin(yaw),cos(yaw))
}
function setDrone(i,v,yaw,t){
 let d=drones[i];d.visible=true;d.position.copy(v);d.rotation.set(.09*sin(t*3),yaw,sin(t*3+i)*.23,'YXZ')
 flash(relative(v,0,0,.66),0xff321b,7,1.6)
 return d
}
