// The local inspection camera reuses the mission renderer, model, contact field
// and brace timings. Its clock and view controls never write the pilot's visit.
function inspection($,active){
 const subjects=['Pair','Gnat','Rhino']
 let choice=0,azimuth=0,elevation=0,zoom=1,drag=null,clock=0,cycling=false,t=0
 const slider=$('inspectTime'),runButton=$('cycle'),label=$('phaseLabel')
 function select(i){
  choice=i;drag=null;azimuth=[-.009,.701,.448][i];elevation=[-.07,.204,-.076][i];zoom=1
  subjects.forEach((s,j)=>$('view'+s).setAttribute('aria-pressed',String(j===choice)))
 }
 function run(on){
  cycling=on
  runButton.textContent=on?'Hold':'Run cycle'
  runButton.setAttribute('aria-pressed',String(on))
 }
 function start(){
  select(0);run(false);clock=t=0
  slider.value=0
  ctx.resetTransform();ctx.clearRect(0,0,hud.width,hud.height)
 }
 for(let [i,s] of subjects.entries())$('view'+s).onclick=()=>select(i)
 $('recenter').onclick=()=>select(choice)
 runButton.onclick=()=>run(!cycling)
 slider.oninput=()=>{run(false);t=+slider.value}
 function changeZoom(f){zoom=clamp(zoom*f,.44,2.16)}
 $('closer').onclick=()=>changeZoom(.84)
 $('farther').onclick=()=>changeZoom(1/.84)
 stage.addEventListener('pointerdown',e=>{
  if(!active())return
  stage.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,a:azimuth,b:elevation,id:e.pointerId}
 })
 stage.addEventListener('pointermove',e=>{
  if(!active()||drag?.id!==e.pointerId)return
  azimuth=drag.a+(drag.x-e.clientX)*5/stage.clientWidth
  elevation=clamp(drag.b+(e.clientY-drag.y)*2.69/stage.clientHeight,-.55,1.4)
 })
 stage.addEventListener('lostpointercapture',()=>{drag=null})
 stage.addEventListener('wheel',e=>{
  if(active()){e.preventDefault();changeZoom(exp(clamp(e.deltaY,-100,100)*.002))}
 },{passive:false})
 function draw(dt){
  clock+=dt
  if(cycling){t=(t+dt)%6.3;slider.value=t}
  const narrow=cam.aspect<1.15,solo=choice!==0
  const p=site(16,106,.12)
  const g=choice===1?relative(p,0,4.517,0):relative(p,narrow?-5.093:-10.35,narrow?13.9:4.531,4.752)
  const q=relative(g,0,.164*sin(2.541*clock),0)
  const target=choice===1?g:relative(p,solo?0:narrow?-1.531:-3.49,solo?6.184:narrow?7.462:6.385,solo?0:.216)
  const width=choice===1?7.862:solo?13.59:narrow?16.78:24.53
  const height=choice===1?5.98:solo?19.33:narrow?20.94:19.86
  const fov=choice===1?29:34
  const fitted=fov+20*max(0,1.47-cam.aspect)
  const d=zoom*max(height,width/cam.aspect)*.5/Math.tan(fitted*PI/360)
  const eye=relative(target,d*sin(azimuth)*cos(elevation),d*sin(elevation),d*cos(azimuth)*cos(elevation))
  eye.y=max(eye.y,ground(eye.x,eye.z)+.93)
  const t0=2.25,t1=4.04,t2=5.58
  beginScene(clock)
  rose.visible=false
  lens(eye,target,fov)
  if(choice!==1)braceRhino(p,choice===0?2.634:PI,t,t0,t1,t2)
  if(choice!==2){
   const alert=ease(t,t0-.45,t0)*(1-ease(t,t2,t2+.209))
   const charge=ease(t,t1-.93,t1)*(1-ease(t,t1,t1+.17))
   const scout=setDrone(0,q,choice===1?PI:3.951,clock,alert,charge)
   if(!solo)scout.rotateX(narrow?-.231:-.136)
  }
  label.textContent=t<t0-.54?'Survey':t<t0?(choice===1?'Acquire':'Plant'):t<t1-.93?(choice===1?'Locked':'Armour open'):t<t1?'Charging':t<t1+.36?'Discharge':t<t2?(choice===1?'Cooling':'Armour open'):'Reset'
  present('inspect'+choice)
  rose.visible=true
 }
 return {start,draw}
}
