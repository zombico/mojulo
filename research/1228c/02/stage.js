const neutralQ=skull.quaternion.clone(),rootPos=skull.position.clone()
let cfg={clip:'idle',angle:0,tilt:0,zoom:0,mode:'live',time:0,light:0,expression:"scene",cast:true,az:-65}
function show(change={}){
 Object.assign(cfg,change)
 const {clip,angle,tilt,zoom,mode,time,light}=cfg,old=mode==='source'
 terrace.visible=mode!=="clay"; shadow.visible=terrace.visible
 before.forEach(m=>m.visible=false)
 originalHead.forEach(m=>m.visible=old)
 studio.visible=!old
 const face=take(time%6,cfg.expression)
 const move=cfg.expression==='scene'?time%6:time
 studio.quaternion.identity()
 skull.quaternion.copy(neutralQ)
 if(!old)skull.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(-face.nod,face.turn,face.tilt)))
 // Rotate about the original head pivot at the top of the neck.
 const arm=new V(0,72.9,0)
 skull.position.copy(rootPos).addScaledVector(arm.clone().applyQuaternion(skull.quaternion).sub(arm.applyQuaternion(neutralQ)),.001)
 params.gust.value=clip==='crosswind'?time%3:0
 params.jolt.value=cfg.expression==='scene'?sin(move*4)*face.lift*.75+face.laugh*.33:0
 params.castStrength.value=+cfg.cast
 U.fresh.value=1;U.lit.value=light;U.clay.value=+(mode==='clay')
 const radians=cfg.az*PI/180
 U.sun.value.set(sin(radians),.48,cos(radians)).normalize()
 pose(clip,time);U.drop.value=clip==="bow"?125*pow(sin(PI*(time%3)/3),3):0;U.clock.value=time
 U.wind.value=clip==='crosswind'?135*sin(PI*(time%3)/3)**4:0
 if(!old)act(face)
 else drawFace(max(0,1-abs((time+.4)%4-2)/.11),Math.round(1.6*sin(time*1.48)),clip==='wave')
 const W=innerWidth,H=innerHeight
 if(renderer.domElement.width!==W||renderer.domElement.height!==H)renderer.setSize(W,H)
 camera.aspect=W/H
 scene.updateMatrixWorld(true)
 if(!old)castHair()
 let focus=bones[4].localToWorld(new V(0,-.018,.012).applyQuaternion(neutralQ).add(rootPos)),a=angle*PI/180,b=tilt*PI/180
 let target=new V(0,.87,0).add(actor.position).lerp(focus,1-pow(1-min(zoom,1),1.8))
 if(clip==="wave" && camera.aspect>1.17)target.x-=zoom*.136*cos(a)
 const height=2.1*pow(.39/2.1,zoom)*(clip==="wave"&&camera.aspect>1.17?max(1,1.47/camera.aspect):1),d=height/2/Math.tan(23*PI/360)/min(1,camera.aspect*1.65)
 camera.position.copy(target).addScaledVector(new V(sin(a)*cos(b),sin(b),cos(a)*cos(b)),d)
 camera.lookAt(target);camera.updateProjectionMatrix()
 observation(target,zoom);renderer.render(scene,camera)
 return [renderer.info.render.triangles,renderer.info.render.calls]
}
window.show=show
const duration=()=>cfg.expression==='scene'?6:rig.clips[cfg.clip].s
const capture=location.search.includes('capture')
$('load').remove()
if(capture){
 document.body.classList.add('hide')
}else{
 const held=new Set(),modes=[...document.querySelectorAll('[data-mode]')]
 let run=true,lastFrame=performance.now(),dirty=true,drag,walking=false
 function controls(){
  dirty=true
  modes.forEach(m=>m.setAttribute('aria-pressed',cfg.mode===m.dataset.mode))
  $('motion').value=cfg.clip
  $('face').value=cfg.expression
  $('az').value=cfg.az
  $('cast').setAttribute('aria-pressed',cfg.cast)
  $('cast').disabled=cfg.mode!=='live'
  $('face').disabled=cfg.mode==='source'
  $('play').textContent=run?'Pause':'Play'
  $('light').textContent=cfg.light?'Dawn':'Dusk'
  $('light').setAttribute('aria-pressed',!!cfg.light)
 }
 function reset(){
  actor.position.set(0,0,0);actor.rotation.y=0
  Object.assign(cfg,{clip:'idle',angle:12,tilt:-3,zoom:innerWidth<innerHeight?.77:.93,mode:'live',time:0,light:0,expression:'scene',cast:true,az:-65})
  held.clear();run=true;walking=false;controls()
 }
 function selectClip(clip){cfg.clip=clip;cfg.time=0;run=true;controls()}
 modes.forEach(m=>m.onclick=()=>{cfg.mode=m.dataset.mode;controls()})
 $('motion').onchange=e=>selectClip(e.target.value)
 $('play').onclick=()=>{run=!run;controls()}
 $('seek').oninput=e=>{run=false;cfg.time=duration()*(Math.floor(cfg.time/duration())+e.target.value/1000);controls()}
 $('light').onclick=()=>{cfg.light=1-cfg.light;cfg.az=cfg.light?69:-65;controls()}
 $('cast').onclick=()=>{cfg.cast=!cfg.cast;controls()}
 $('az').oninput=e=>{cfg.az=+e.target.value;controls()}
 $('face').onchange=e=>{cfg.expression=e.target.value;if(cfg.expression==='scene')cfg.time=0;controls()}
 $('figure').onclick=()=>{cfg.zoom=innerWidth<550?-.1:-.035;cfg.tilt=3;controls()}
 $('portrait').onclick=()=>{cfg.zoom=cfg.clip==='wave'?.83:.94;cfg.tilt=-2;controls()}
 $('guide').onclick=()=>{$('help').hidden=!$('help').hidden}
 const el=renderer.domElement
 el.onpointerdown=e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}
 el.onlostpointercapture=()=>drag=null
 el.onpointermove=e=>{
  if(!drag)return
  cfg.angle-=(e.clientX-drag[0])*.33
  cfg.tilt=min(55,max(-17,cfg.tilt+(e.clientY-drag[1])*.19))
  drag=[e.clientX,e.clientY];dirty=true
 }
 el.onwheel=e=>{e.preventDefault();cfg.zoom=min(1.24,max(-.25,cfg.zoom-e.deltaY*.001));dirty=true}
 const dir={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
 window.onkeydown=e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||["SELECT","INPUT"].includes(e.target.tagName)&&e.key.includes('Arrow'))return
  const k=e.key.toLowerCase()
  if(dir[k]){held.add(k);e.preventDefault();return}
  if(e.repeat)return
  if(k===' '){e.preventDefault();$('play').click()}
  if(k==='r')reset()
  if(k==='h')document.body.classList.toggle('hide')
  if(k==='b'){cfg.mode=cfg.mode==='source'?'live':'source';controls()}
 }
 window.onkeyup=e=>held.delete(e.key.toLowerCase())
 window.onblur=()=>held.clear()
 window.onresize=()=>dirty=true
 function tick(now){
  const dt=max(0,min(.1,(now-lastFrame)/1000));lastFrame=now
  const v=new V()
  for(const k of held){v.x+=dir[k][0];v.z+=dir[k][1]}
  if(v.lengthSq()){
   if(!walking){selectClip('walk');walking=true;cfg.zoom=-.12;cfg.tilt=9}
   if(run){
    v.normalize().applyAxisAngle(new V(0,1,0),cfg.angle*PI/180)
    actor.rotation.y=Math.atan2(v.x,v.z)
    actor.position.addScaledVector(v,dt*.87).clampLength(0,3.35)
   }
  }else if(walking){
   walking=false;selectClip('idle')
  }
  if(run)cfg.time+=dt
  if(run||dirty){
   show();dirty=false;window.frameReady=true
   $('seek').value=(cfg.time/duration()%1)*1000
  }
  requestAnimationFrame(tick)
 }
 reset();tick(performance.now())
}
