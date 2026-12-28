import {pipeline} from 'gpu'
import {adaptiveGas} from 'adaptive'
import {build as reed} from 'reed'
import {build as flint} from 'flint'

// Observer-local surfaces. Neither the camera nor the map can drive the patrol.
export function display(T,scene,world,actor,street,fixtures,game){
 const $=s=>document.querySelector(s),canvas=$('#screen'),g=canvas.getContext('2d',{alpha:false})
 const stage=$('#stage'),view=$('#view'),cam=new T.PerspectiveCamera(51,1,.08,550)
 const buffer=document.createElement('canvas'),plan=document.createElement('canvas')
 const mount=new T.Group(),models={},inn=[.75,1.34,-1.09,-.89,.95,-3.85]
 const angles={inn,bridge:[-.46,1.3,-8.37,1.36,.98,-6.06],shrine:[.84,1.31,-11.85,-.56,1,-9.13]}
 const [x,y,z]=world.views[5]
 mount.position.set(x,y-1.7,z-.89);mount.visible=false;scene.add(mount)
 let r,gpu,unavailable=false,directed=false,zoom=0,yaw=0,pitch=0,held=null,live=false
 let width=0,height=0,order=false,draws=0,lens=null
 function notice(message){
  const el=$('#error');el.hidden=false;el.textContent=message
 }
 function open(){
  if(r)return true
  if(unavailable)return false
  try{
   const gl=buffer.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
   if(!gl)throw Error('WebGL 2 unavailable')
   r=new T.WebGLRenderer({canvas:buffer,context:gl})
   r.info.autoReset=false;gpu=pipeline(T,r,adaptiveGas)
   return true
  }catch(e){
   unavailable=true;view.value='map'
   notice('The overhead map is active. A WebGL 2 device is needed for the street view.')
   return false
  }
 }
 function size(){
  const s=Math.min(window.devicePixelRatio||1,1.6,1600/stage.clientWidth)
  const w=Math.max(1,Math.round(stage.clientWidth*s)),h=Math.max(1,Math.round(stage.clientHeight*s))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  return [w,h]
 }
 function camera(id,w,h,t){
  cam.aspect=w/h;cam.userData.nearPortrait=0
  const portrait=id==='reed'||id==='flint'
  mount.visible=portrait
  if(portrait){
   if(!models[id]){
    models[id]=(id==='reed'?reed:flint)(T)
    mount.add(models[id].root)
   }
   for(const [k,model] of Object.entries(models))model.root.visible=k===id
   const flash=.72*Math.exp(-11*(t%9))+.35*Math.exp(-15*((t+.31)%9))
   // Keep even Flint's brim in a single physical pose at every distance.
   models[id].update(t,.32+.23*Math.sin(t),flash,1,0)
   const d=3.27-2.48*zoom,focus=.98+zoom*.54
   cam.fov=38
   cam.position.copy(mount.position).add(new T.Vector3(Math.sin(yaw)*d,focus+.09+pitch,Math.cos(yaw)*d))
   cam.lookAt(x,mount.position.y+focus,mount.position.z)
   cam.userData.nearPortrait=zoom
  }else{
   cam.fov=(cam.aspect<1?68:53)-zoom*20
   if(id==='follow'){actor.frame(cam)}
   else{
    const a=angles[id]||inn
    cam.position.set(...a.slice(0,3));cam.lookAt(...a.slice(3))
   }
   cam.rotateY(yaw);cam.rotateX(pitch)
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function streetView(id,w,h,s,t){
  if(!open())return false
  if(w!==width||h!==height){
   width=w;height=h;r.setSize(w,h,false);gpu.resize(w,h)
  }
  camera(id,w,h,t)
  fixtures.sync(t);world.update(t,0,cam,1)
  gpu.draw(scene,cam,false,1)
  draws++
  const subject=street.lamps.find(l=>l.name===s.target)
  const aim=subject&&['Tending','Checking','Need flame'].includes(s.mode)?
   new T.Vector3(subject.x,subject.y,subject.z):new T.Vector3(s.position.x,1.14,s.position.z)
  const q=aim.project(cam)
  lens=(mount.visible||q.z>1||q.z< -1)?[50,42]:[
   Math.max(12,Math.min(88,50*(1+q.x))),Math.max(15,Math.min(85,50*(1-q.y)))]
  return true
 }
 function mapView(w,h,s){
  if(plan.width!==w||plan.height!==h){plan.width=w;plan.height=h}
  const c=plan.getContext('2d'),k=Math.min(w/7.8,h/12.6)
  c.fillStyle='#0c1b26';c.fillRect(0,0,w,h)
  c.save();c.translate(w*.5,h*.46);c.scale(k,k);c.translate(-.22,6.25)
  function box(x,z,w,h,col){c.fillStyle=col;c.fillRect(x,z,w,h)}
  function path(points,col,b){
   c.beginPath();c.lineWidth=b;c.strokeStyle=col
   for(const [x,z] of points)c.lineTo(x,z)
   c.stroke()
  }
  function dot(x,z,r,fill){
   c.fillStyle=fill;c.beginPath();c.arc(x,z,r,0,2*Math.PI);c.fill()
  }
  box(-2.1,-11.2,4.6,10.28,'#213747')
  box(2.45,-11.2,.67,10.28,'#123755')
  for(let j=0;j<45;j++)for(let i=0;i<9;i++)box(i*.5-2.08,j*.22-11,.477,.20,'#1d3140')
  for(const side of [-1,1])for(let j=0;j<5;j++){
   const x=side<0?-4:3.26,z=-11+j*2.1
   box(x,z,1.76,1.86,'#283948')
   for(let i=0;i<6;i++)box(x+.10+i*.27,z+.08,.04,1.68,'#374957')
  }
  box(2.06,-7.03,2.2,1.13,'#8b7456')
  for(let u=0;u<14;u++)box(2.1+u*.15,-7,.02,1.08,'#4a3a28')
  c.setLineDash([.1,.10])
  path(Array.from({length:181},(_,i)=>actor.route(i/180*actor.total)),'#88adbd',.03)
  c.setLineDash([])
  const {x,z,yaw}=s.position
  c.beginPath();c.moveTo(x,z);c.arc(x,z,2.85,Math.PI/2-yaw-1.29,Math.PI/2-yaw+1.29);c.closePath()
  c.fillStyle='rgba(144,218,220,.10)';c.fill()
  for(const l of street.lamps){
   const col=l.lit?'#ffd785':'#fa876a'
   if(l.lit){
    const light=c.createRadialGradient(l.x,l.z,0,l.x,l.z,1.04)
    light.addColorStop(0,'#ffd57c66');light.addColorStop(1,'#ffd57c00')
    dot(l.x,l.z,1.04,light)
   }
   dot(l.x,l.z,.21,col);dot(l.x,l.z,.135,l.lit?'#fff4c9':'#19212c')
   c.save();c.translate(l.x+(l.id===1?.46:-.52),l.z-.39);c.scale(1/k,1/k)
   c.fillStyle=col;c.font='bold '+Math.max(9,Math.round(k*.31))+'px system-ui';c.textAlign=l.id===1?'right':'left'
   c.fillText(l.name.toUpperCase(),0,0);c.restore()
  }
  dot(x,z,.245,'#07151c');dot(x,z,.18,'#99f1e6')
  path([[x,z],[x+.45*Math.sin(yaw),z+.45*Math.cos(yaw)]],'#99f1e6',.085)
  dot(x+.25*Math.cos(yaw),z-.25*Math.sin(yaw),.09,s.fuel?'#ffe4a6':'#fa876a')
  c.restore()
 }
 function draw(reverse=order){
  const s=game.read(),t=1.05+s.tick/60,[w,h]=size()
  let id=view.value
  if(id!=='map'&&!open())id='map'
  const split=id==='dual',mw=split?Math.round(Math.min(w*.40,h*.62)):w,sw=split?w-mw:w
  const streetPass=()=>streetView(id==='dual'?'inn':id,sw,h,s,t)
  if(id==='map'){mapView(w,h,s);g.drawImage(plan,0,0);lens=[50,50]}
  else{
   if(split&&reverse)mapView(mw,h,s)
   streetPass()
   if(split&&!reverse)mapView(mw,h,s)
   g.drawImage(buffer,0,0)
   if(split){
    g.drawImage(plan,sw,0);g.fillStyle='#c4ac7e';g.fillRect(sw,0,1,h)
    lens[0]*=sw/w
   }
  }
  stage.style.setProperty('--x',lens[0]+'%');stage.style.setProperty('--y',lens[1]+'%')
  stage.classList.toggle('directed',directed)
 }
 function hud(){
  const s=game.read(),p=game.capture().state.patrol
  const lit=s.lamps.filter(Boolean).length
  $('#clock').textContent=(live?'LIVE':'PAUSED')+' · '+(s.tick/60).toFixed(2)+' s · '+s.tick
  $('#status').textContent=s.mode+(s.target?' · '+s.target:'')+'  /  '+lit+' of 3 lit'
  $('#play').textContent=live?'Ⅱ Pause':'▶︎ Resume'
  $('#edition').textContent=game.capture().state.village+' · Visit '+MojuloVisit.generation
  $('#camera').textContent=game.capture().state.village+'  /  '+view.selectedOptions[0].textContent+(directed?'  ·  DIRECTED':'')
  $('#rule').value=String(s.delay)
  $('#pending').textContent=s.mode==='Checking'?'Current check keeps its '+p.checkDelay+' s delay.':'Changes apply at the next ignition.'
  $('#sight').textContent='Keeper sees '+(s.sees.length?s.sees.join(' and '):'no service lamps')+'.'
  $('#near').setAttribute('aria-pressed',zoom>.5);$('#near').disabled=view.value==='map'
  $('#director').setAttribute('aria-pressed',directed)
  const labels=['Inn','Bridge','Shrine','flame']
  Array.from($('#lights').children).forEach((b,i)=>{
   const lit=i===3?s.fuel:s.lamps[i]
   b.className=lit?'lit':'out';b.textContent=(lit?'Douse ':'Light ')+labels[i]
  })
  const last=s.events.at(-2)?.[1]
  let message=['The inn lamp has gone out.','Resume to watch the keeper approach. Or light the lamp first and see what the keeper does.']
  if(s.mode==='Patrol'){
   if(lit<3)message=['An outage lies ahead.','The keeper must notice the dark lamp. Try the overhead map to follow the patrol.']
   else if(last==='Rejoined')message=['The watch is complete.','All three lamps are burning. Douse another or replay the moment and intervene earlier.']
   else message=['All three lamps are lit.','Wait for an outage or douse a lamp. The keeper only knows what comes into view.']
  }else if(s.mode==='Returning'){
   message=[last==='Already lit'?'You got there first.':last==='Verified'?'The wick held.':'The keeper turned back.','Follow the keeper back to the patrol route. The route resumes at the point where it was interrupted.']
  }else if(s.mode==='Checking'){
   message=[s.lamps[p.target.id]?'Will the wick hold?':'The wick is out again.','Change the next delay or douse this lamp. Save a visit here to hand the unfinished check to someone else.']
  }else if(!s.fuel){
   message=['The keeper needs a flame.','Light the carried flame to let the keeper finish, or tend the post yourself.']
  }else if(s.target!=='Inn'||s.mode==='Tending'||s.mode==='Aligning'){
   message=['The keeper is on the job.','Follow the keeper or change a lamp. A second pair of eyes can intervene before ignition.']
  }
  $('#mission').textContent=message[0];$('#hint').textContent=message[1]
  const events=s.events.slice(-4)
  const key=JSON.stringify(events)
  if($('#log').dataset.key!==key){
   $('#log').dataset.key=key
   $('#log').replaceChildren(...events.map(([tick,label])=>{
    const li=document.createElement('li'),time=document.createElement('time')
    time.textContent=(tick/60).toFixed(2)+' s  ·  '+tick;li.append(label,time);return li
   }))
  }
 }
 function paint(running=live,reverse=order){live=running;draw(reverse);hud()}
 function reset(rebuild=true){
  yaw=0;pitch=0;zoom=0;directed=false;order=false
  view.value=unavailable?'map':'inn'
  if(rebuild&&r){
   gpu.dispose();r.dispose();r=null;gpu=null;width=0;height=0
   for(const k of Object.keys(models)){
    const a=models[k].root
    a.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()})
    mount.remove(a);delete models[k]
   }
   plan.width=1;plan.height=1
  }
 }
 function select(id){view.value=id;zoom=0;yaw=0;pitch=0;paint()}
 view.onchange=()=>select(view.value)
 $('#director').onclick=()=>{directed=!directed;paint()}
 $('#near').onclick=()=>{zoom=zoom>.5?0:1;paint()}
 $('#clear').onclick=()=>{reset();paint()}
 canvas.onpointerdown=e=>{held=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!held||view.value==='map')return
  yaw+=(e.clientX-held[0])*.006;pitch=Math.max(-.8,Math.min(.8,pitch+(e.clientY-held[1])*.004))
  held=[e.clientX,e.clientY];paint()
 }
 canvas.onlostpointercapture=()=>held=null
 canvas.addEventListener('wheel',e=>{
  if(view.value==='map')return
  e.preventDefault();zoom=Math.max(0,Math.min(1,zoom-e.deltaY*.002));paint()
 },{passive:false})
 if(location.hash==='#map')view.value='map'
 window.addEventListener('resize',()=>paint())
 return {paint,select,reset,reverse(b){order=b},stats(){return {draws,view:view.value,unavailable,directed,zoom}}}
}
