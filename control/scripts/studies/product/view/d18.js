import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js"
import {drill,defaults,bitMm,stockMm} from "../../../../lib/graph/product/d18.js"
import {build} from "../../../../lib/graph/fabricator/oem/yongkang.js"
const $=id=>document.getElementById(id),pi=Math.PI,V=T.Vector3
async function studio(){
 const renderer=new T.WebGPURenderer({canvas:$('art'),alpha:true,antialias:true,forceWebGL:location.search.includes('gl')})
 await renderer.init()
 $('api').textContent=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'
 renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,1,4000),orbit=new OrbitControls(camera,$('art'))
 orbit.minDistance=155;orbit.maxDistance=2100
 scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.05).texture
 scene.environmentIntensity=.63
 const sun=new T.DirectionalLight(0xfff2df,2.15)
 sun.position.set(-280,450,240);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-245,right:245,top:420,bottom:-170,near:1,far:1100})
 sun.shadow.bias=-.00018;sun.shadow.normalBias=.18;scene.add(sun)
 const rim=new T.DirectionalLight(0xfff8ed,1.2);rim.position.set(110,260,-200);scene.add(rim)
 const mat=(color,metalness=0,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const amber=mat(0xffaa0c,.09,.34),ink=mat(0x182126,.2),rubber=mat(0x232829,0,.76),black=mat(0x0e1417),
  steel=mat(0xb7c4cc,.85,.28),dark=mat(0x536067,.78,.32),copper=mat(0xc7753e,.75,.26),red=mat(0xed5026)
 function group(p=scene){const g=new T.Group();p.add(g);return g}
 function mesh(p,geo,m,x=0,y=0,z=0){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o
 }
 const box=(p,m,x,y,z,w,h,d,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 function axle(p,m,x,r,len,r2=r,y=0,z=0){
   const o=mesh(p,new T.CylinderGeometry(r2,r,len,48),m,x,y,z);o.rotation.z=-pi/2;return o
 }
 function tex(w,h,paint){
   const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function badge(p,x,y,z,w,h,label,bg,fg){
   const map=tex(512,128,c=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg
     c.font='italic 900 87px sans-serif';c.textAlign='center';c.fillText(label,256,96,466)})
   mesh(p,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map}),x,y,z)
 }
 function ribs(p,m,x,r,len,count,w,h){
   for(let i=0;i<count;i++){
     const a=2*pi*i/count
     box(p,m,x,r*Math.cos(a),r*Math.sin(a),len,h,w,.42).rotation.x=a
   }
 }
 const tool=group(),body=group(tool),pack=group(tool),gearbox=group(tool),clutch=group(tool),
  spindle=group(tool),bit=group(tool),motor=group(tool),skin=group(tool),drive=group(tool)
 axle(skin,ink,-62,30,19,34);axle(skin,rubber,-72,27,5,30)
 axle(skin,amber,-20,35,71,33);axle(skin,black,16,33,3)
 box(skin,amber,-20,-3,0,71,60,63,12)
 box(skin,ink,-19,32,0,40,8,24,3);box(skin,red,-24,37,0,19,6,17,2)
 for(let i=-2;i<=2;i++){
   box(skin,black,-49+i*4.5,10,31.8,2.5,17,3,1).rotation.z=-.28
   box(skin,ink,-44+i*5,-17,31,2.5,9,2,1).rotation.z=.28
 }
 box(skin,ink,-10,3,33,47,15,3,1.5)
 badge(skin,-10,3,34.6,44,12,'MOJULO','#172025','#fff9e9')
 for(const [x,y] of [[-47,-7],[9,-14],[5,17],[-28,19]]){
   mesh(skin,new T.CylinderGeometry(2.4,2.4,2,16),dark,x,y,32).rotation.x=pi/2
   box(skin,black,x,y,33.1,2.5,.55,.3).rotation.z=.7
 }
 box(body,amber,-21,-30,0,65,28,48,10)
 const handle=group(body);handle.position.set(-31,-79,0);handle.rotation.z=-.155
 box(handle,amber,0,0,0,44,105,39,10)
 box(handle,rubber,-4,1,0,41,97,41,10)
 for(let j=0;j<8;j++)box(handle,ink,-4,j*8-29,20.5,26,2,1.8,.8).rotation.z=-.22
 box(body,black,1,-49,0,18,25,30,5).rotation.z=-.16
 box(body,red,-6,-34,0,20,7,47,2)
 box(body,amber,-31,-128,0,84,22,62,8)
 box(body,ink,-28,-138,0,93,9,64,3)
 box(drive,dark,-32,-125,0,50,8,32,2)
 for(let i=0;i<5;i++)box(drive,copper,-17,-133,8*i-16,14,10,3,1)
 box(pack,black,-29,-158,0,108,39,72,7)
 box(pack,rubber,-29,-174,0,110,10,73,4)
 box(pack,amber,-29,-146,0,104,10,72.5,4)
 box(pack,red,22,-147,0,10,14,39,3)
 badge(pack,-33,-159,36.2,69,15,'D18   /   18V','#141a1d','#ffb521')
 for(let i=0;i<4;i++)box(pack,dark,9+3*i,-159,36,1.3,9,1).rotation.z=-.24
 axle(motor,dark,-20,24,52);axle(motor,steel,-16,5,86)
 ribs(motor,copper,-17,24,39,18,5,4)
 axle(motor,steel,-43,26,7);axle(motor,steel,5,26,6)
 axle(gearbox,dark,24,32,14,29);ribs(gearbox,steel,23,30,9,16,3,2)
 axle(gearbox,ink,32,28,4)
 for(let i=0;i<3;i++){
   const a=i*2*pi/3,g=group(gearbox);g.position.set(35,16*Math.cos(a),16*Math.sin(a))
   axle(g,steel,0,7,10);ribs(g,dark,0,7,10,12,1.6,2);axle(g,ink,0,2,13)
 }
 axle(gearbox,steel,35,7.8,13)
 axle(clutch,black,48,28.5,28,26);ribs(clutch,rubber,45,27.6,16,32,3,1.8)
 axle(clutch,amber,56,27.5,3);axle(clutch,steel,63,25,6,21)
 axle(spindle,dark,69,18,9);axle(spindle,black,84,22,28,20)
 ribs(spindle,rubber,84,21,24,40,2.1,1.9)
 axle(spindle,steel,99,20,5,19);axle(spindle,dark,106,18,10,10)
 axle(spindle,steel,112,9,4,6)
 axle(bit,steel,123,5,21);axle(bit,dark,157,3.3,53)
 for(const sign of [-1,1]){
   const path=[]
   for(let i=0;i<=115;i++){
     const a=i*.155
     path.push(new V(132+i*51/115,sign*3.5*Math.sin(a),sign*3.5*Math.cos(a)))
   }
   mesh(bit,new T.TubeGeometry(new T.CatmullRomCurve3(path),115,1.5,7),steel)
 }
 axle(bit,steel,184,4,2,0)
 const board=group(),face=185,wood=mat(0xffffff),bore=mat(0x63422b)
 let seed=109
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function grain(base){
   return tex(512,1024,c=>{
     c.fillStyle=base;c.fillRect(0,0,512,1024)
     for(let i=0;i<640;i++){
       c.strokeStyle=random()>.3?'#4b260e25':'#ffe6b83a';c.lineWidth=random()*2.7
       c.beginPath();const start=random()*512
       for(let y=0;y<=1024;y+=8)c.lineTo(start+11*Math.sin(y*.007+start*.012)+random()*2,y)
       c.stroke()
     }
   })
 }
 const woods=[grain('#d2a26d'),grain('#90522d')]
 const shape=new T.Shape()
 shape.moveTo(-49,-179);shape.lineTo(49,-179);shape.lineTo(49,48);shape.lineTo(-49,48);shape.closePath()
 const hole=new T.Path();hole.absarc(0,0,bitMm/2,0,2*pi,true);shape.holes.push(hole)
 const slab=new T.ExtrudeGeometry(shape,{depth:stockMm,bevelEnabled:false,curveSegments:24})
 const pos=slab.attributes.position,uv=slab.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+49+pos.getZ(i))/140,(pos.getY(i)+179)/227)
 mesh(board,slab,wood,face).rotation.y=pi/2
 const plug=axle(board,bore,face,5,1)
 const chips=Array.from({length:65},()=>({o:box(board,wood,0,0,0,1+random()*5,.65,1+random()*2),q:random(),v:random(),z:random()-.5}))
 const ground=mesh(scene,new T.PlaneGeometry(1800,1800),new T.ShadowMaterial({opacity:.24}),0,-179.2)
 ground.rotation.x=-pi/2;ground.castShadow=false
 const settings={...defaults},product=build().product
 let view=0,run,progress=0,playing=false,dirty=true,last=0,retract=0
 function home(){
   const target=view?new V(57,-65,0):new V(59,-63,0)
   const distance=Math.max(view?760:620,(view?1250:810)/camera.aspect)
   orbit.target.copy(target);camera.position.copy(target).addScaledVector(new V(-.41,.22,1).normalize(),distance)
   orbit.update();dirty=true
 }
 $('home').onclick=home
 orbit.addEventListener('change',()=>dirty=true)
 new ResizeObserver(()=>{
   const {clientWidth:w,clientHeight:h}=$('art')
   renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix();home()
 }).observe($('art').parentNode)
 function buttons(id,fn){
   const buttons=[...$(id).children]
   buttons.forEach((b,i)=>b.onclick=()=>{
     buttons.forEach(x=>x.classList.toggle('on',x===b));fn(i)
   })
 }
 const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'
 buttons('views',i=>{
   view=i;pause();board.visible=ground.visible=!i
   $('panel').hidden=!!i;$('other').hidden=!i
   $('title').textContent=['Cut a 36 mm board','Inside the drive','Yongkang shelf'][i]
   $('tag').textContent=['01 / Operating study','02 / Assembly','03 / Sourcing'][i]
   $('other').innerHTML=i===1?'<p>Follow the shaft from the copper windings through the planetary stage, torque limiter, chuck and bit.</p><p>The battery slides away from the contact block below the grip. Orbit to inspect the interfaces.</p><hr><p>Schematic internals. Planet spacing, engagement and housing fits require detailed design.</p>':
    '<p>13 proposed modules · '+run.report.totalMassG+' g estimated</p>'+product.parts.map(p=>row(p.label,p.strategy)).join('')+'<p>City names organize industrial specializations. They do not establish supplier origin.</p>'
   skin.position.x=i?-100:0;skin.position.y=i?34:0
   pack.position.set(i?40:0,i?-46:0,0);drive.position.z=i?64:0
   motor.position.x=i?27:0;gearbox.position.x=i?60:0;clutch.position.x=i?91:0
   spindle.position.x=i?115:0;bit.position.x=i?138:0
   home();pose()
 })
 function pause(){playing=false;$('play').textContent='Run cut'}
 function pose(){
   const s=run.seconds*progress,d=run.depthMm*progress
   tool.position.x=view?0:d-retract
   spindle.rotation.x=bit.rotation.x=s*run.drive.outputRadS
   plug.visible=d<stockMm-1e-6;plug.position.x=face+(stockMm+d)/2
   plug.scale.y=Math.max(.001,stockMm-d);plug.material=d?bore:wood
   chips.forEach(({o,q,v,z})=>{
     o.visible=q*stockMm<d
     const age=Math.max(0,s-q*stockMm*run.seconds/(run.depthMm||1)),f=Math.min(1,age/.45)
     o.position.set(face-2-(8+v*40)*f,5+v*30*f-(183+v*30)*f*f,z*(12+95*f))
     o.rotation.set(f===1?0:8*f,v*7,f===1?0:q*8*f)
   })
   $('time').value=Math.round(progress*1000)
   $('clock').textContent=s.toFixed(2)+' / '+run.seconds.toFixed(2)+' s'
   $('report').innerHTML=row('Depth',d.toFixed(1)+' mm')+row('Spindle',Math.round(run.rpm)+' rpm')+
     row('Load demand',run.loadNm.toFixed(2)+' Nm')+row('Pack current',run.drive.sourceA.toFixed(2)+' A')+
     row('Removed wood',(run.chipsG*progress).toFixed(2)+' g')+row('Final motor estimate',run.motorC.toFixed(1)+' °C')
   dirty=true
 }
 function solve(){
   run=drill(settings);progress=0;retract=0;pause()
   wood.map=woods[settings.wood==='pine'?0:1];wood.needsUpdate=true
   $('message').className=['stall','slip','empty'].includes(run.state)?'warn':''
   $('message').textContent=({through:'Breakthrough in '+run.seconds.toFixed(2)+' s',partial:run.depthMm.toFixed(1)+' mm in 12 s',
     slip:'Clutch slips · gearbox turns, bit stops',stall:'Motor stalls · load exceeds drive torque',empty:'Battery empty',idle:'Trigger released',free:'Free spin · no feed force'})[run.state]
   pose()
 }
 buttons('wood',i=>{settings.wood=i?'oak':'pine';solve()})
 buttons('gear',i=>{settings.gear=i+1;solve()})
 for(const [id,name,min,max,step,unit] of [['forceN','Feed force',0,100,1,' N'],['clutchNm','Clutch',.1,4,.1,' Nm'],['trigger','Trigger',0,1,.01,'%'],['charge','Charge',0,1,.01,'%']]){
   const label=document.createElement('label')
   label.innerHTML='<span class="row">'+name+'<output></output></span><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+settings[id]+'">'
   $('sliders').append(label)
   const update=()=>{settings[id]=+$(id).value;label.querySelector('output').textContent=(unit==='%'?Math.round(settings[id]*100):settings[id])+unit}
   update();$(id).oninput=()=>{update();solve()}
 }
 $('reset').onclick=()=>{
   for(const id of ['forceN','trigger','charge','clutchNm']){$(id).value=defaults[id];$(id).oninput()}
   $('gear').firstElementChild.click();$('wood').firstElementChild.click();home()
 }
 $('time').oninput=()=>{pause();progress=+$('time').value/1000;retract=progress===1&&run.state==="through"?72:0;pose()}
 $('play').onclick=()=>{
   if(playing)return pause()
   if(progress===1){progress=0;retract=0}
   playing=true;last=performance.now();$('play').textContent='Pause'
 }
 solve();home()
 function draw(now){
   if(playing){
     const elapsed=Math.max(0,now-last)/1000;last=now
     if(progress===1&&run.state==="through")retract=Math.min(72,retract+elapsed*96)
     progress=Math.min(1,progress+elapsed/run.seconds)
     if(progress===1&&(run.state!=="through"||retract>=72))pause()
     pose()
   }
   if(dirty){renderer.render(scene,camera);dirty=false;$('load').hidden=true}
   requestAnimationFrame(draw)
 }
 draw(0)
}
studio().catch(err=>{$('load').textContent=err.message;console.error(err)})
