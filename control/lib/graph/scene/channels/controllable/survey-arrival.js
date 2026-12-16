// Another Rock. Coordinates are the authored Survey marks, in metres, Z up.
// The scene owns the route and clock. This view never drives a controller.
export function surveyArrival(THREE, scene, camera, world, ground, finish, score) {
const arLines=[[0.5,2.85,"MAIN BELT    /    SURVEY  01"],[3.55,6.95,"COLE   /   Kilo Seven, Charlie Fourteen."],[7.4,10.1,"COLE   /   Somebody’s already logged a pass."],[10.6,13.9,"K7-C14    /    MAIN BELT"],[14.25,17.55,"COLE   /   Three empty berths at Bloomquarry."],[18.0,21.62,"COLE   /   Let's see if we can fill one."]]
const arSub=document.createElement('div')
arSub.style.cssText='position:fixed;bottom:3.3vh;width:100%;text-align:center;color:#fff6dd;z-index:1000;font:600 min(2.7vh,3vw) monospace;pointer-events:none;text-shadow:0 1px 3px black'
document.body.append(arSub)
const track = new Audio(score);
track.preload = 'auto';
let trying = false, ducked = null;
function syncScore(t) {
  const muted = typeof __beatsMuted !== 'undefined' && __beatsMuted;
  const volume = muted ? 0 : typeof __beatsVol === 'number' ? __beatsVol : 1;
  const gain = typeof __engs !== 'undefined' && __engs?.explore?.master?.gain;
  if (t === null || document.hidden) {
    track.pause();
    if (ducked) ducked.value = .9 * volume;
    ducked = null;
    return;
  }
  track.volume = Math.max(0, Math.min(1, volume));
  if (track.readyState < 2 || (typeof __beatsCtx !== 'undefined' && __beatsCtx?.state !== 'running')) return;
  if (Math.abs(track.currentTime - t) > .28) track.currentTime = t;
  if (track.paused && !trying && t < 21.95) {
    trying = true;
    track.play().catch(() => {}).finally(() => { trying = false; });
  }
  if (!track.paused && gain) { ducked = gain; gain.value = 0; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) track.pause(); });
window.addEventListener('message', e => { if (e.data?.moj === 'game-pause' && e.data.on) track.pause(); });
let view, elapsed=0;
return function advance(active, dt){
  if(active?.sc.id==='opening'){
    if(!view)view=makeRock();
    else elapsed+=dt;
    const cue=arLines.find(([start,end])=>elapsed>=start&&elapsed<end);
    arSub.textContent=cue?.[2]||'';
    syncScore(elapsed);
    view(elapsed);
  }else if(view){
    syncScore(null);
    view(null);
    view = null;
    arSub.remove();
  }
}
function makeRock(){
 const T=THREE,V=(...a)=>new T.Vector3(...a),up=V(0,0,1),add=(a,...b)=>a.clone().add(V(...b))
 const clamp=x=>Math.max(0,Math.min(x,1)),ease=x=>(x=clamp(x),x*x*(3-2*x))
 const set=new T.Group();scene.add(set)
 function mesh(parent,geo,color,pos,lit=false){
  let m=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color,toneMapped:false}):new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.27}))
  m.castShadow=m.receiveShadow=!lit;m.position.set(...pos);m.raycast=()=>{};m.raycast=()=>{};parent.add(m);return m
 }
 const box=(par,x,y,z,w,d,h,c,lit)=>mesh(par,new T.BoxGeometry(w,d,h),c,[x,y,z],lit)
 function beam(par,a,b,r,c){
  const d=b.clone().sub(a),m=mesh(par,new T.CylinderGeometry(r,r,d.length(),8),c,a.clone().lerp(b,.5).toArray())
  m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m
 }
 const black=0x212631,gold=0xf49b29,ivory=0xd6ceba,steel=0x697784
 const beacon=new T.Group();set.add(beacon)
 const B=V(-118,-166,ground([-118,-166,60])||14.6);beacon.position.copy(B)
 for(let i=0;i<3;i++){
  let a=i*2.094,x=1.95*Math.cos(a),y=1.95*Math.sin(a)
  beam(beacon,V(x,y,0),V(x*.16,y*.16,3.6),.126,black)
  beam(beacon,V(x*.75,y*.75,1),V(x*.3,y*.3,2.96),.143,gold)
  box(beacon,x,y,.12,.68,.68,.46,black)
 }
 box(beacon,0,0,3.72,3.52,1.45,1.35,black)
 box(beacon,0,0,3.72,3.38,1.56,1.12,ivory)
 box(beacon,.38,-.804,3.72,2.1,.1,.68,black)
 for(let x of [-1.55,1.55])box(beacon,x,0,3.72,.18,1.63,1.44,gold)
 for(let x of [-1.36,1.36])for(let z of [3.29,4.15])box(beacon,x,-.8,z,.09,.07,.09,steel)
 const leds=Array.from({length:5},(_,i)=>box(beacon,-.36+i*.37,-.868,3.72,.29,.04,.34,0xffc274,true))
 const mast=new T.Group();beacon.add(mast)
 beam(mast,V(0,0,4.3),V(0,0,7.7),.084,steel);box(mast,0,0,7.6,.4,.4,.58,0xffb636,true)
 const cv=document.createElement('canvas');cv.width=256;cv.height=256
 const ctx=cv.getContext('2d');ctx.fillStyle='#611506';ctx.textAlign='center';ctx.font='bold 121px monospace';ctx.fillText('01',128,156);ctx.font='bold 29px monospace';ctx.fillText('IRON ROSE',128,202)
 let sign=mesh(beacon,new T.PlaneGeometry(.94,.94),0xffffff,[-1,-.811,3.73],true);sign.rotation.x=Math.PI/2;sign.material.map=new T.CanvasTexture(cv);sign.material.map.colorSpace=T.SRGBColorSpace;sign.material.transparent=true
 for(const piece of beacon.children){
   if(!piece.isMesh||!piece.material.isMeshLambertMaterial)continue
   const m=piece.material
   piece.material=new T.MeshStandardMaterial({color:m.color,roughness:.66,metalness:.19,emissive:m.color,emissiveIntensity:.16})
   m.dispose()
 }
 if(finish)finish(T,beacon)({condition:'worked',age:.85,grime:.62})
 // Unresolved Mars. Fixed sightline in the sky, with a tiny optical bloom.
 const point=cv.cloneNode(),sky=point.getContext('2d'),halo=sky.createRadialGradient(128,128,0,128,128,126)
 halo.addColorStop(0,'#fff1d4');halo.addColorStop(.19,'#ffac78');halo.addColorStop(.38,'#ff804640');halo.addColorStop(1,'#ff682000')
 sky.fillStyle=halo;sky.fillRect(0,0,256,256)
 const mars=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(point),fog:false,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 const sight=V(1,.52,.165).normalize()
 mars.scale.setScalar(16);mars.raycast=()=>{};set.add(mars)
 scene.onBeforeRender=((before)=>function(...args){
   before.apply(this,args)
   mars.position.copy(args[2].position).addScaledVector(sight,1900)
   mars.updateMatrixWorld()
 })(scene.onBeforeRender)
 // Cosmetic grit is seeded independently from the land.
 let seed=812
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const cable=Array.from({length:60},(_,i)=>{
   const t=i/59,x=B.x+1.18+9*t,y=B.y-.67-4*t+1.3*Math.sin(7*t)
   return V(x,y,(ground([x,y,80])??B.z)+.082+3.02*Math.exp(-t*42))
 })
 mesh(set,new T.TubeGeometry(new T.CatmullRomCurve3(cable),72,.074,6),0x16171c,[0,0,0])
 const grit=Array.from({length:64},()=>mesh(set,new T.IcosahedronGeometry(.016+.038*random()),0xa59c93,[0,0,0]))
 const light=cv.cloneNode();const lg=light.getContext('2d'),gl=lg.createRadialGradient(128,128,0,128,128,126)
 gl.addColorStop(0,'#ffa54caa');gl.addColorStop(.3,'#ff902f44');gl.addColorStop(1,'#ff8b2500');lg.fillStyle=gl;lg.fillRect(0,0,256,256)
 const lamp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(light),blending:T.AdditiveBlending,depthWrite:false}));lamp.scale.setScalar(3);mast.add(lamp);lamp.position.z=7.6
 for(let l of leds){const f=lamp.clone();f.scale.setScalar(.83);l.add(f);f.position.y=-.06}
 const work=new T.PointLight(0xffb365,12,10,2)
 beacon.add(work);work.position.set(0,-1.18,3.02)
 for(const x of [-1.25,1.25])box(beacon,x,-.78,3.12,.36,.12,.09,0xffd7a6,true)
 for(const m of grit)m.castShadow=false
 let base=camera.fov,done=false
 return function(t){
  const P=V(...world.byId.player.transform.pos),C=V(...world.byId.cole.transform.pos)
  work.intensity=t===null?12:1+11*ease((t-.22)/1.45)
  window.__seatSurveySun?.(P)
  if(t===null){
    if(!done){
      for(const [id,h] of [['player',2.719],['cole',2.422]]){
        const e=world.byId[id],p=e.transform.pos,z=ground([p[0],p[1],80]);
        if(Number.isFinite(z)&&p[2]<z-.15){p[2]=z;e.transform.heading=h}
      }
      grit.forEach(m=>m.visible=false);done=true;camera.fov=base;camera.updateProjectionMatrix();
      mast.scale.z=1;leds.forEach(a=>a.visible=true)
    }
    return;
  }
  mast.scale.z=.67+.33*ease((t-1.2)/1.7);leds.forEach((l,i)=>l.visible=t>.25+i*.32)
  grit.forEach((m,i)=>{const u=(t-3-i%4*.75)/1.42;m.visible=u>0&&u<1;if(m.visible){m.position.copy(add(P,6.2*u+Math.sin(i*9)*2,-2*u+Math.cos(i*8)*1.2,4*u*(1-u)*(.23+i%7*.13)));m.rotation.y=u*7+i}})
  const real=camera.position.clone(),q=camera.quaternion.clone()
  let eye,look,fov,blend=0
  if(t<3){
   let u=ease(t/3);eye=add(B,2.18-u*1.32,-5.5+u*.85,3.95+u*.18);look=add(B,-.36+.65*u,-.77,3.7);fov=32
  }else if(t<6){
   const u=(t-3)/3;eye=add(P,2.7-3*u,6,1.28);look=add(P,0,0,1.44);fov=33
  }else if(t<10){
   let u=(t-6)/4;eye=add(P,16+4*u,24-2*u,6.6);look=add(P.clone().lerp(C,.52),0,0,3.25);fov=36
  }else if(t<14){
   const u=(t-10)/4;eye=V(-138+u*5,-227,17);look=V(-67,-172,19.6);fov=25
  }else if(t<17.5){
   const u=ease((t-14)/3.5);eye=add(C,10,9+u*6,10);look=add(C.clone().lerp(B,.43+u*.26),0,0,4);fov=35
  }else{
   let u=ease((t-17.5)/4.5);eye=add(P,15,-2-5*u,9.2);look=add(P,-6,2.8,3.4);fov=36;blend=ease((t-18)/3.8)
  }
  camera.position.copy(eye).lerp(real,blend);camera.lookAt(look);camera.quaternion.slerp(q,blend);camera.fov=fov+(base-fov)*blend;camera.updateProjectionMatrix()
 }
}
}
