import {cooking} from './r3-cook.js'
import {slots} from '../r3-thermal.mjs'
import * as T from 'three/webgpu'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {seating,r3 as d} from '../r3-fit.mjs'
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
 const shell=mat(0xeadcc7,.08,.38),base=mat(0x343331,.26),black=mat(0x191916,.15),alloy=mat(0xb7b5ae,.78,.32),gold=mat(0xd4ae7e,.81,.31),bowl=mat(0x393b39,.23,.36),cut=mat(0xc77140,.19),grey=mat(0x858681,.35),glass=mat(0x151510,.32,.15)
 function group(parent=scene){const g=new T.Group();parent.add(g);return g}
 function mesh(parent,geo,m,x=0,y=0,z=0){
   const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o
 }
 function texture(w,h,paint){
   const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map
 }
 const shadow=texture(512,512,a=>{
   const g=a.createRadialGradient(256,256,0,256,256,256)
   for(const [i,v] of [[0,.64],[.52,.56],[.61,.22],[.72,.075],[1,0]])g.addColorStop(i,'rgba(49,33,19,'+v+')')
   a.fillStyle=g;a.fillRect(0,0,512,512)
 })
 const floor=mesh(scene,new T.PlaneGeometry(340,340),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}))
 floor.rotation.x=-pi/2;floor.castShadow=false
 const whole=group(),half=group()
 function turned(parent,profile,m,slice=false,n=160,flutes=false){
   const pts=profile.map(p=>new T.Vector2(...p))
   const geo=new T.LatheGeometry(pts,n,slice?pi/2:0,slice?pi:2*pi)
   if(flutes){
     const pos=geo.attributes.position
     for(let i=0;i<pos.count;i++){
       const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=Math.hypot(x,z)
       if(y>=60||i%pts.length>=flutes)continue
       const amount=.46*Math.pow(.5+.5*Math.cos(168*Math.atan2(z,x)),1.5)*Math.min(1,Math.max(0,(y-12)/12),Math.max(0,(60-y)/10))
       pos.setXYZ(i,x*(1-amount/r),y,z*(1-amount/r))
     }
     geo.computeVertexNormals()
   }
   mesh(parent,geo,m)
   if(slice){
     const cap=new T.ShapeGeometry(new T.Shape(pts))
     mesh(parent,cap,cut)
     mesh(parent,cap,cut).scale.x=-1
   }
 }
 function ring(g,r1,r2,y,h,m,s=false){
   turned(g,[[r1,y],[r2,y],[r2,y+h],[r1,y+h],[r1,y]],m,s)
 }
 const outer=[[98,10],[101,10.6],[106,13],[110,17],[112,22],[113.5,29],[114,34],[114,49],[114,52],[114,55],[114,58],[114,60],[114,140],[113.5,142],[112,143],[94,143],[94,140],[110.5,140],[110.5,33],[109,25],[105,18],[98,14],[98,10]]
 const pot=[...d.wall,[d.flangeRadius,d.flangeHeight],[d.flangeRadius,d.flangeHeight+d.lipThickness],...d.cavity.slice().reverse(),[0,0]]
 const lid=[[104,145],[113,145],[114,148],[113.5,152],[112,155],[109,158],[104,160],[95,161],[77,162],[77,162],[77,151],[77,151],[104,151],[104,145]]
 function disc(g,r,y,m,s,up){
   const skin=new T.Shape()
   skin.absarc(0,0,r,0,s?pi:pi*2,false)
   skin.closePath()
   const hole=new T.Path()
   hole.absarc(0,55,10,0,pi*2,true);skin.holes.push(hole)
   const geo=new T.ShapeGeometry(skin,80)

   const part=mesh(g,geo,m,0,y,0)
   part.rotation.x=-pi/2
   if(!up)part.rotation.y=pi
 }
 function product(parent,s){
   const vessel=group(parent),top=group(parent),heater=group(parent)
   ring(parent,0,95,0,3,black,s)
   turned(parent,[[0,3],[95,3],[98,4],[100,7],[100,10],[0,10],[0,3]],base,s)
   turned(parent,outer,shell,s,s?160:1344,s?false:12)
   ring(parent,94,96,26,114,grey,s);ring(parent,96,102,34,103,base,s)
   ring(parent,0,94,23,4,grey,s)
   ring(parent,104,112,143,2,black,s)
   turned(vessel,pot,bowl,s)
   ring(heater,12,d.heaterRadius,-7,7,alloy,s);ring(heater,0,d.sensorRadius,-10,10,gold,s)
   turned(top,lid,shell,s);ring(top,113,114.1,145.05,2.45,gold,s)
   disc(top,77,162,shell,s,true);disc(top,77,151,alloy,s,false)
   const sleeve=mesh(top,new T.CylinderGeometry(10,10,11,64,1,true),black,0,156.5,-55)
   sleeve.material.side=T.DoubleSide
   if(s)mesh(top,new T.PlaneGeometry(154,11),cut,0,156.5,0)
   return {vessel,top,heater}
 }
 const full=product(whole,false),section=product(half,true)
 full.vessel.position.y=45;full.heater.position.y=45
 const wood=texture(1024,256,(a,w,h)=>{
   a.fillStyle='#b07946';a.fillRect(0,0,w,h)
   for(let i=0;i<900;i++){
     a.beginPath();a.strokeStyle=i%2?'#5f341630':'#ffe19645';a.lineWidth=.4+(i%7)*.13
     const y=(i*131.4)%h
     for(let x=0;x<=w;x+=8)a.lineTo(x,y+3*Math.sin(x*.006+y*.028)+1.4*Math.sin(x*.025+i)+5*Math.cos(x*.008+y*.09))
     a.stroke()
   }
 })
 const oak=mat(0xffffff,.02,.39);oak.map=wood
 const path=new T.CatmullRomCurve3([[-78,158],[-75,174],[-64,187],[-48,195.5],[0,197],[48,195.5],[64,187],[75,174],[78,158]].map(([x,y])=>new V(x,y,0)))
 const handle=new T.TubeGeometry(path,140,8,36,false)
 const hp=handle.attributes.position
 for(let i=0;i<hp.count;i++)hp.setZ(i,hp.getZ(i)*1.52)
 handle.computeVertexNormals()
 mesh(full.top,handle,oak);mesh(half,handle,oak)
 const vent=group(full.top);vent.position.set(0,162,-55)
 ring(vent,8,9.6,-9,9,base);ring(vent,9,14,0,1.5,alloy);const grill=new T.Shape()
 grill.absarc(0,0,13.3,0,2*pi,false)
 for(const {half:w,y,radius:r} of slots){
   const slot=new T.Path()
   slot.moveTo(-w,y-r);slot.lineTo(w,y-r)
   slot.absarc(w,y,r,-pi/2,pi/2);slot.lineTo(-w,y+r)
   slot.absarc(-w,y,r,pi/2,1.5*pi);grill.holes.push(slot)
 }
 mesh(vent,new T.ExtrudeGeometry(grill,{depth:1,bevelEnabled:false}),base,0,1.5,0).rotation.x=-pi/2
 // Subdivide the display face before bending it around the cylinder.
 function decal(w,h,x,y,r,map){
   const g=new T.PlaneGeometry(w,h,96,1),p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const u=(p.getX(i)+x)/114
     p.setXYZ(i,r*Math.sin(u),p.getY(i)+y,r*Math.cos(u))
   }
   const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
   const o=mesh(whole,g,m);o.castShadow=false;return m
 }
 const panel=texture(2048,700,(a,w,h)=>{
   function pill(inset,c){
     a.beginPath();a.roundRect(inset,inset,w-2*inset,h-2*inset,h/2);a.fillStyle=c;a.fill()
   }
   pill(0,'#655a4b');pill(9,'#d6c3a3');pill(16,'#171613')
   const glint=a.createLinearGradient(0,0,350,700)
   glint.addColorStop(0,'#484740');glint.addColorStop(.45,'#292724');glint.addColorStop(1,'#161512')
   pill(27,glint)
   a.fillStyle='#fff2cd';a.textAlign='center';a.shadowColor='#ffbf5a';a.shadowBlur=15
   a.font='230px monospace';a.fillText('0:35',750,390)
   a.font='54px sans-serif';a.fillText('W H I T E   R I C E',750,540)
 })
 decal(115,39,0,96,114.35,panel)
 const logo=decal(45,6,0,129,114.12,texture(1024,135,(a,w,h)=>{
   a.fillStyle='#fff';a.font='bold 114px Arial';a.textAlign='center';a.fillText('M  O  J  U  L  O',w/2,112)
 }))
 const dial=group(whole);dial.rotation.y=34/114;dial.position.y=96
 const shaft=group(dial);shaft.position.z=114;shaft.rotation.x=pi/2
 ring(shaft,0,16,0,2,black);ring(shaft,0,15,2,6,gold)
 for(let i=0;i<96;i++){
   const t=2*pi*i/96
   mesh(shaft,new T.CylinderGeometry(.28,.28,4,7),gold,15*Math.cos(t),4.8,15*Math.sin(t))
 }
 const machined=texture(512,512,(a,w,h)=>{
   const grad=a.createConicGradient(0,256,256)
   for(let i=0;i<=8;i++)grad.addColorStop(i/8,i%2?'#ffe3b4':'#9d744d')
   a.fillStyle=grad;a.fillRect(0,0,w,h)
   for(let i=3;i<256;i+=3){a.beginPath();a.arc(256,256,i,0,2*pi);a.strokeStyle='#fff3';a.stroke()}
 })
 mesh(dial,new T.CircleGeometry(14.6,120),new T.MeshStandardMaterial({map:machined,roughness:.45,metalness:.4}),0,0,122.1)
 mesh(dial,new T.BoxGeometry(.75,5,.28),new T.MeshBasicMaterial({color:0xe05a19,toneMapped:false}),0,11,122.25)
 const colors=[['Oat',0xe9dac5],['Juniper',0x425749],['Ink',0x303339]]
 let mode=0,finish=0,amount=0,offset=0,play=false,dirty=true
 const rows=items=>items.map(([k,v])=>'<div class="line">'+k+'<strong>'+v+'</strong></div>').join('')
 const cook=cooking({section,half,vent,texture,rows})
 function home(){
   const scale=Math.max(1,1.17/camera.aspect)
   orbit.target.set(0,mode===1?178:mode===4?121:101,0)
   camera.position.copy(orbit.target).addScaledVector([new V(.22,.35,1),new V(.2,.43,1),new V(.02,.075,1),new V(-.71,.72,1),new V(.13,.275,1)][mode].normalize(),[604,1015,590,650,631][mode]*scale)
   orbit.update();dirty=true
 }
 function color(i){
   finish=i;shell.color.setHex(colors[i][1]);logo.color.setHex(i?0xe8dec6:0x3e3a32)
   $('finish').textContent=colors[i][0]
   document.querySelectorAll('.dot').forEach((b,j)=>b.classList.toggle('on',j===i))
   dirty=true
 }
 function service(){
   const f=t=>Math.max(0,Math.min(1,t))
   const lid=f(amount*3),insert=f(amount*3-1),pot=f(amount*3-2)
   full.top.position.y=lid*185;vent.position.y=162+insert*42;vent.position.x=-103*f(insert*1.4-.4)
   full.vessel.position.y=45+pot*119
   if(mode===1){
     $('slide').value=amount*100;$('play').textContent=play?'Pause':'Play'
     $('phase').textContent=amount<1/3?'01  /  Lift lid':amount<2/3?'02  /  Remove vent':'03  /  Lift inner pot'
     $('lift').textContent=(pot*119).toFixed(0)+' mm'
   }
   dirty=true
 }
 function fit(){
   const c=seating(offset)
   section.vessel.position.y=c.floor;section.heater.position.y=c.plate
   $('mm').textContent=offset.toFixed(1)+' mm';$('delta').value=offset
   $('alert').className=c.status==='Nominal seat'?'':'warn'
   const message=c.lift?'The rim supports the pot. Its floor sits '+c.lift.toFixed(1)+' mm above the plate.':c.head<0?'The pot lip projects into the lid.':c.margin<=0?'The assumed tolerance can consume the available clearance.':'The plate supports the pot with clearance at both ends.'
   $('alert').innerHTML='<b>'+c.status+'</b><p>'+message+'</p>'
   $('stats').innerHTML=rows([['Rim clearance',Math.max(0,c.gap).toFixed(1)+' mm'],['Plate gap',c.lift.toFixed(1)+' mm'],['Lid clearance',c.head.toFixed(1)+' mm'],['Axial margin after allowance',c.margin.toFixed(1)+' mm']])
   dirty=true
 }
 function choose(i){
   mode=i;play=false;amount=0;offset=0
   Array.from($('modes').children).forEach((b,j)=>b.classList.toggle('on',j===i))
   cook.hide();$('stage').classList.toggle('cook',i===4)
   half.visible=i===2||i===4;whole.visible=!half.visible;floor.visible=i!==2
   $('tag').textContent=['01 / Industrial design','02 / Service study','03 / Fit check','04 / Product graph'][i]
   $('heading').textContent=['The everyday cooker','Lift, rinse, return','Does the pot seat?','Lianjiang'][i]
   $('intro').textContent=['A compact, vented rice cooker for a small kitchen. One dial, a lift-off lid and a removable bowl.','The vent, lid and pot separate from the electrical base. The motion shows the proposed cleaning order.','Move the heater relative to the housing rim. The orange section shows the vessel in its seat.','The rice-cooker library supplies 13 part definitions. Expand a task to inspect its design questions.'][i]
   const panel=$('controls'),info=$('info');info.innerHTML=''
   if(!i){
     panel.innerHTML='<div class="line"><small>Finish</small><strong id="finish"></strong></div>'+colors.map(([n,c])=>'<button class="dot" aria-label="'+n+'" style="background:#'+c.toString(16)+'"></button>').join('')
     document.querySelectorAll('.dot').forEach((b,j)=>b.onclick=()=>color(j));color(finish)
     info.innerHTML='<hr><small>Envelope study</small>'+rows([['Body diameter','228 mm'],['Height with grip','≈ 205 mm'],['Gross vessel volume',study.cavityLitres.toFixed(2)+' L']])+'<p>Brim volume only. The usable fill line and rice capacity remain open.</p><hr><small>Finish direction</small><p>Satin fluted shell, oak-look bridge, smoked display and a brushed champagne dial.</p>'
   }else if(i===1){
     panel.innerHTML='<div class="line"><small id="phase"></small><button class="step" id="play"></button></div><input id="slide" aria-label="Cleaning sequence" type="range" min="0" max="100" step=".1"><div class="line">Bowl lift<strong id="lift"></strong></div>'
     $('slide').oninput=()=>{amount=+$('slide').value/100;play=false;service()}
     $('play').onclick=()=>{if(amount===1)amount=0;play=!play;service()}
     info.innerHTML='<hr><small>Open checks</small><p>Review grip access, the removable vent fit and the path of drips when lifting the lid. The service base stays closed.</p>'
     amount=1
   }else if(i===2){
     panel.innerHTML='<div class="line"><small>Plate offset</small><output id="mm"></output></div><input type="range" min="-5" max="5" step=".1" id="delta" aria-label="Plate offset"><nav><button>−4 mm</button><button>Nominal</button><button>+4 mm</button></nav><div id="alert"></div>'
     info.innerHTML='<div id="stats"></div><button class="step" id="zoom">Inspect plate contact</button><p>Illustrative ±1.5 mm axial stack allowance. Negative lid clearance means overlap. Rigid profiles only. Sensor travel and contact pressure are unknown.</p>'
     $('zoom').onclick=()=>{
       orbit.target.set(0,44,0)
       camera.position.set(0,44,Math.max(160,325/camera.aspect))
       orbit.update();dirty=true
     }
     $('delta').oninput=()=>{offset=+$('delta').value;fit()}
     panel.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{offset=(j-1)*4;fit()});fit()
   }else if(i===4){
     cook.show()
   }else{
     const parts=study.product.parts
     panel.innerHTML=study.tasks.map(t=>'<details class="task"><summary>'+t.topic+'</summary><p>'+t.sequence.join(' → ')+'</p><p><b>Risk</b> · '+t.failure+'</p><p>'+t.check+'</p></details>').join('')
     info.innerHTML='<hr><small>Proposed sourcing</small>'+rows(parts.map(p=>[p.label,p.strategy]))+'<p>All buy rows are unselected. Internal hardware is schematic or omitted.</p>'
   }
   service();home()
 }
 $('download').onclick=()=>{
   const data={...study,...(mode===4?{thermal:cook.record()}:{}),selection:{finish:colors[finish][0],offset:mode===4?cook.record().offset:offset,fit:seating(mode===4?cook.record().offset:offset)}}
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='R3.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 Array.from($('modes').children).forEach((b,i)=>b.onclick=()=>choose(i))
 $('reset').onclick=home;orbit.addEventListener('change',()=>dirty=true)
 function resize(){
   const {clientWidth:w,clientHeight:h}=$('stage')
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix();home()
 }
 new ResizeObserver(resize).observe($('stage'));resize();choose(location.hash==='#design'?0:4)
 let before=0
 function draw(now){
   if(play){amount=Math.min(1,amount+Math.min(550,now-before)/6500);if(amount===1)play=false;service()}
   if(mode===4&&cook.tick(now))dirty=true
   before=now
   if(dirty){renderer.render(scene,camera);dirty=false;$('load').hidden=true}
   requestAnimationFrame(draw)
 }
 draw(0)
}
studio().catch(err=>{$('load').textContent=err.message;console.error(err)})
