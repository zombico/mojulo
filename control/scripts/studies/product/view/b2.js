import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

const $=s=>document.getElementById(s),V=T.Vector3,pi=Math.PI;
const {meshes,packages:parts,wires,tracks,pads,holes,cases}=D4;
async function start(){
 const renderer=new T.WebGPURenderer({canvas:$('art'),antialias:true,forceWebGL:location.search.includes('gl')});
 await renderer.init();
 $('api').textContent=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=.91;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.onDeviceLost=()=>{if(!location.search.includes('gl'))location.replace(location.pathname+'?gl')};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,1,4000);
 camera.up.set(0,0,1);
 const orbit=new OrbitControls(camera,$('art'));
 orbit.minDistance=25;orbit.maxDistance=2450;
 const pm=new T.PMREMGenerator(renderer);
 scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
 scene.environmentIntensity=.53;
 scene.background=new T.Color(0x31393e);
 const key=new T.DirectionalLight(0xfff6eb,2.3);
 key.position.set(-230,-50,145);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-54,right:54,bottom:-54,top:54,near:1,far:1100});
 key.shadow.normalBias=.035;key.shadow.bias=-.00012;
 scene.add(key);
 const edge=new T.DirectionalLight(0xd3edff,1.15);edge.position.set(220,80,85);scene.add(edge);
 const mat=(c,m=.45,r=.35)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 const steel=mat(0x727d84,.76,.29),dark=mat(0x292f35,.43),black=mat(0x121719,.12,.59),
   orange=mat(0xff5419,.15),gold=mat(0xf2b859,.8,.26),glass=mat(0x0d3854,.65,.1),white=mat(0xd4dedb),
   green=mat(0x18574c,.23),light=mat(0xa5abb0,.67);
 function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function mesh(parent,geo,m,x=0,y=0,z=0){
   const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);o.receiveShadow=o.castShadow=true;return o;
 }
 const box=(p,m,x,y,z,w,d,h,r=.5)=>mesh(p,new RoundedBoxGeometry(w,d,h,2,Math.min(w/2,d/2,h/2,r)),m,x,y,z);
 function cyl(p,m,x,y,z,r,h){const a=mesh(p,new T.CylinderGeometry(r,r,h,40),m,x,y,z);a.rotation.x=pi/2;return a}
 function mark(p,text,x,y,z,w,h,angle=pi/2){
   const c=document.createElement('canvas');c.width=Math.round(150*w/h);c.height=150;
   const ctx=c.getContext('2d');ctx.fillStyle='#f3faf9';ctx.font='bold 125px Arial';ctx.textAlign='center';ctx.fillText(text,c.width/2,115,c.width-8);
   const t=new T.CanvasTexture(c);t.anisotropy=8;t.minFilter=T.LinearFilter;t.colorSpace=T.SRGBColorSpace;
   const o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,y,z);
   o.rotation.z=angle;o.castShadow=false;return o;
 }
 const face=group(scene),back=group(scene),metal=group(scene),fitted=group(scene),loom=group(scene)
 const ivory=mat(0xe7e3d3,.08,.44),tin=mat(0xc1c7c6,.91,.21),nylon=mat(0xeaa224,.16,.37)
 const red=mat(0xb61d0e,.12,.5),rubber=mat(0x171a1c,.04,.52)
 const layers={};await Promise.all(['silk','top','bottom','mask'].map(async k=>{
   const i=new Image();i.src=D4[k];await i.decode();layers[k]=i
 }))
 function texture(items,base){
   const c=document.createElement('canvas');c.width=2500;c.height=1400
   const a=c.getContext('2d')
   a.fillStyle=base;a.fillRect(0,0,c.width,c.height)
   for(const [k,color] of items){
     const tmp=document.createElement('canvas');tmp.width=c.width;tmp.height=c.height
     const pen=tmp.getContext('2d');pen.drawImage(layers[k],0,0,c.width,c.height)
     pen.globalCompositeOperation='source-in';pen.fillStyle=color;pen.fillRect(0,0,c.width,c.height);a.drawImage(tmp,0,0)
   }
   if(base==='#02342e'){
     const shade=(x,y,r)=>{
       const g=a.createRadialGradient(x,y,r*.42,x,y,r)
       g.addColorStop(0,'rgba(0,0,0,.74)');g.addColorStop(1,'rgba(0,0,0,0)')
       a.fillStyle=g;a.fillRect(x-r,y-r,2*r,2*r)
     }
     for(const [x,y] of holes)shade(1250+50*x,700-50*y,172)
     if(items.length===3)shade(1250,240,293)
     let seed=7521
     const pixels=a.getImageData(0,0,2500,1400),v=pixels.data
     for(let i=0;i<v.length;i+=4){
       seed=Math.imul(seed,1664525)+1013904223|0
       const noise=(seed>>>28)-7
       v[i]+=noise;v[i+1]+=noise;v[i+2]+=noise
     }
     a.putImageData(pixels,0,0)
   }
   const tex=new T.CanvasTexture(c);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;return tex
 }
 const outline=new T.Shape()
 outline.moveTo(-25,-14);outline.lineTo(25,-14);outline.lineTo(25,14);outline.lineTo(-25,14);outline.closePath()
 for(const {x,y,drill} of [...pads,...holes.map(([x,y])=>({x,y,drill:2.4}))]){
   const path=new T.Path();path.absarc(x,y,drill/2,0,2*pi,true);outline.holes.push(path)
 }
 const flat=new T.ShapeGeometry(outline,32),uv=flat.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/50,.5+uv.getY(i)/28)
 const body=new T.ExtrudeGeometry(outline,{depth:1.59,bevelEnabled:false,curveSegments:32})
 mesh(face,body,mat(0x977544,.12,.69),0,0,-.795)
 const topMaterials=[]
 for(const [s,layer] of [[1,'top'],[-1,'bottom']]){
   const map=texture([[layer,'#126553'],...(s===1?[['silk','#f4f8e7']]:[]),['mask','#d69b44']],'#02342e')
   const bump=texture([[layer,'#969696'],['mask','#ffffff']],'#151515')
   const o=mesh(s===1?face:back,flat,new T.MeshStandardMaterial({map,metalness:.08,roughness:.55,envMapIntensity:.24,bumpMap:bump,bumpScale:.045,side:T.DoubleSide}),0,0,s*.801)
   const copper=texture([[layer,'#ec9548'],['mask','#fac263']],'#192d32')
   topMaterials.push({o,map,copper})
   for(const p of pads.slice(0,10))mesh(metal,new T.RingGeometry(p.drill/2,p.d/2,64),gold,p.x,p.y,s*.81).rotation.x=s===1?0:pi
 }
 for(const p of pads){
   const o=mesh(metal,new T.CylinderGeometry(p.drill/2-.01,p.drill/2-.01,1.62,48,1,true),mat(0xb48649,.69),p.x,p.y)
   o.rotation.x=pi/2;o.material.side=T.DoubleSide
 }
 // Keyed XH housing. The KiCad plot supplies the actual lands and silk.
 const j=group(fitted,0,9.475,.811)
 box(j,ivory,0,0,.7,7.4,5.75,1.4,.15)
 for(const x of [-3.37,3.37])box(j,ivory,x,0,4.1,.66,5.75,5.8,.1)
 for(const x of [-2.6,0,2.6])box(j,ivory,x,2.55,4.1,x?1.3:1.65,.65,5.8,.08)
 box(j,ivory,0,-2.5,3.7,7.4,.75,4.95,.08)
 box(j,ivory,0,-2.83,4.7,4.2,.48,.68,.05)
 for(const x of [-1.25,1.25]){
   box(j,tin,x,.525,1.22,.64,.64,8.6,.06)
   cyl(j,tin,x,.525,-1.7,.79,.35)
 }
 const screws=group(fitted)
 for(const [x,y] of holes){
   cyl(screws,steel,x,y,1,2.1,.32);mesh(screws,new T.TorusGeometry(1.98,.105,10,48),light,x,y,1.16)
   cyl(screws,dark,x,y,1.48,1.85,.76)
   mesh(screws,new T.TorusGeometry(1.57,.27,12,48),dark,x,y,1.84)
   const socket=mesh(screws,new T.CylinderGeometry(.96,.96,.04,6),new T.MeshBasicMaterial({color:0x101214}),x,y,1.88);socket.rotation.x=pi/2
 }
 function cable(parent,pts,r,m){
   const data=pts.map(p=>new V(...p))
   for(let i=1;i<data.length;i++){
     const a=data[i-1],b=data[i],v=b.clone().sub(a)
     const o=mesh(parent,new T.CylinderGeometry(r,r,v.length(),20),m,...a.clone().lerp(b,.5).toArray())
     o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize())
     if(i<data.length-1)mesh(parent,new T.SphereGeometry(r,20,12),m,...b.toArray())
   }
 }
 for(const p of pads.slice(0,10)){
   const r=p.drill/2
   cyl(loom,tin,p.x,p.y,-.3,r,2.65)
   mesh(loom,new T.TorusGeometry(r+.12,.24,12,40),tin,p.x,p.y,.95)
   cyl(loom,tin,p.x,p.y,-1.05,r+.48,.5)
 }
 box(loom,ivory,0,9.7,8.7,5.66,4.2,7.9,.15)
 for(const x of [-1.25,1.25])box(loom,rubber,x,10,12.65,1.55,1.6,.1)
 const pcb=group(scene)
 pcb.add(face,back,metal,fitted,loom)
 const air=group(scene),pod=group(air),looms=group(air),shells={}
 for(const [id,{v,t}] of Object.entries(meshes)){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(t)
   const m=id==='bridge'?mat(0xc75624,.16):mat(id==='upper'?0x95c2ca:0x384552,.45)
   if(id==='upper'){m.transparent=true;m.opacity=.2;m.depthWrite=false}
   shells[id]=mesh(id==='sled'?pod:air,toCreasedNormals(g,.17*pi),m)
 }
 const pack=group(pod,...parts.pack.center)
 box(pack,rubber,0,0,0,...parts.pack.size,3)
 for(const y of [-20,12])box(pack,black,0,y,0,47.3,9,35.8,2)
 mark(pack,'4S   /   5200',0,39,17.94,37,6)
 const fc=group(air,...parts.fc.center)
 box(fc,black,0,0,0,...parts.fc.size,2)
 box(fc,dark,0,0,7.7,38,53,2,1)
 mark(fc,'PIXHAWK  6C',0,0,8.82,35,5)
 for(const x of [-16,16])for(const y of [-23,23])cyl(fc,steel,x,y,8.65,1,.3)
 for(const x of [-19,19])for(let y=-18;y<20;y+=9)box(fc,steel,x,y,1,1.1,6,3,.15)
 for(const [name,id] of [['PM02','pm'],['12 V','buck']]){
   const g=group(air,...parts[id].center),[w,d,h]=parts[id].size
   box(g,green,0,0,-h/2+.8,w,d,1.6,.2)
   box(g,steel,3,1,.1,9,9,7,.8);mark(g,name,3,1,3.68,8,1.9,0)
   for(const y of [-4,4]){cyl(g,rubber,-6,y,.5,3.4,8);cyl(g,light,-6,y,4.51,3,.05)}
   for(let i=0;i<4;i++)for(const s of [-1,1])box(g,tin,3*i-3,s*8,-2,1.7,3,2,.2)
 }
 function xt(parent,w,d,h,sign){
   const part=group(parent);box(part,nylon,0,sign*d/2,0,w,d,h,.8)
   for(let i=0;i<3;i++)box(part,nylon,0,sign*(.66+i*.1)*d,0,w+.35,.7,h+.4,.16)
   for(const x of [-1,1])cyl(part,gold,x*w*.225,sign*(d-.5),0,w*.095,h*.64)
   mark(part,'XT60',0,sign*d*.35,h/2+.05,9,2.6,0)
   return part
 }
 const link=group(air,...parts.link.center);link.rotation.y=pi/2
 xt(link,16.5,18,9.5,-1);xt(link,16.5,18,9.5,1)
 const plug=group(pod,0,-14,-43),sock=group(air,0,-14,-43)
 xt(plug,16.5,18,9.5,-1);xt(sock,16.5,18,9.5,1)
 const wireGroups=[]
 for(const w of wires){
   const g=group(w.id==='BAT'?pod:looms)
   wireGroups.push(g)
   for(const [i,l] of w.legs.entries())cable(g,l.path,w.r,i?rubber:red)
   if(w.id.startsWith('M')&&w.id.length===2){
     const [x,y]=w.legs[0].path.at(-1)
     const c=group(g,x+Math.sign(x)*7,y+2.5,8)
     box(c,nylon,0,0,0,14,10.2,5.4,.65)
     for(const v of [-2.5,2.5]){
       const h=cyl(c,black,Math.sign(x)*7,v,0,1.65,.2);h.rotation.z=pi/2
       const a=cyl(c,gold,Math.sign(x)*7.12,v,0,1,.15);a.rotation.z=pi/2
     }
     mark(c,'XT30',0,0,2.75,8,2,0)
   }
 }
 let mode=0,layer=0,feed=0,stage=2,packR=0,amount=0,dirty=true,play=false,sel=-1
 const rows=a=>a.map(([k,v])=>'<div class="row">'+k+'<strong>'+v+'</strong></div>').join('')
 const buttons=(id,n)=>Array.from($(id).children).forEach((el,i)=>el.classList.toggle('active',i===n))
 function electrical(){
   const c=cases.find(c=>c.stage===['idle','steady','peak'][stage]&&c.regulated===!feed&&c.pack===[80,40][packR])
   $('stats').innerHTML=rows([['Camera demand',c.watts+' W'],['Pack peak',c.peakA.toFixed(2)+' A'],['Main harness drop',(c.commonDrop*1000).toFixed(0)+' mV'],['Feed minimum',c.feedV.toFixed(2)+' V'],['Camera input',c.cameraV.toFixed(2)+' V'],['Converter heat',c.converterW.toFixed(2)+' W']])
   $('flag').textContent='+'+(c.cameraV-11).toFixed(2)+' V above the 11 V camera floor'
   $('note').textContent=feed?'Direct comparison only. Verify camera revision, transients and image noise.':'Pololu S13V25F12 · 12 V −4% case with wire drop. Verify cooling and startup.'
   buttons('feed',feed);buttons('stages',stage);buttons('pack',packR)
 }
 function home(){
   const d=[88,356,425,375][mode]*Math.max(1,1.48/camera.aspect)
   const dir=[layer===2?[-.2,.35,-1]:[.21,-.54,1],[.2,-.26,1],[.94,-.51,-.67],[.8,.24,.88]][mode]
   orbit.target.set(0,0,mode===2?-40:mode===1?12:0)
   camera.position.copy(orbit.target).addScaledVector(new V(...dir).normalize(),d)
   orbit.update();dirty=true
 }
 function move(){
   const fraction=x=>Math.min(1,Math.max(0,x))
   const lift=mode===2?fraction((amount-.42)/.58):0
   pod.position.z=-80*lift
   sock.position.set(mode===2?-50*fraction((amount-.28)/.14):0,-14+(mode===2?20*fraction(amount/.2):0),-43-(mode===2?8*fraction((amount-.2)/.08):0))
   wireGroups[1].visible=mode!==2||amount===0
   if(mode===2){
     $('travel').value=Math.round(amount*100)
     $('action').textContent=play?'Pause':'Play'
     $('step').textContent=amount<.2?'01 · Disconnect XT60':amount<.42?'02 · Move fixed lead clear':'03 · Lower cassette '+Math.round(80*lift)+' mm'
   }
   dirty=true
 }
 function focus(){
   wireGroups.forEach((g,i)=>g.visible=i===sel||sel===-1)
   $('wire').innerHTML=sel===-1?'<p>11 routes · 22 modelled conductors. The FC pair represents the six-pin cable. Select a route to isolate it.</p>':rows([['Assumed wire',wires[sel].awg+' AWG'],['Length budgets',wires[sel].legs.map(l=>l.allowance).join(' / ')+' mm'],['Loop incl. contacts',(wires[sel].ohm*1000).toFixed(2)+' mΩ']])
   if(sel!==-1){
     const [from,to,link,review]=D4.pinmap[wires[sel].id]
     $('wire').innerHTML+='<p>'+from+' → '+to+'</p><strong>'+link+'</strong><p>'+review+'</p>'
   }
   dirty=true
 }
 function update(){
   buttons('views',mode);play=false;sel=-1;amount=0
   $('name').textContent=['Power distribution','Power harness','Belly cassette','Carrier fit'][mode]
   $('sub').textContent=['50 × 28 mm   /   2 layers   /   35 µm Cu','XT60   /   XT30U   /   JST XH','Manual disconnect   /   80 mm travel','Hybrid B2   /   12 V option'][mode]
   $('tag').textContent=['01 / PCB inspection','02 / Cable schedule','03 / Service order','04 / Packaging'][mode]
   air.visible=mode!==0;pcb.position.set(...(mode?parts.board.center:[0,0,0]))
   fitted.visible=!!mode||layer===0;loom.visible=!!mode
   key.castShadow=mode===0
   $('hint').textContent=mode?'Drag to orbit · Scroll to zoom':'KiCad artwork · Drag to orbit · Scroll to zoom'
   for(const {o,map,copper} of topMaterials)o.material.map=!mode&&layer>0?copper:map
   shells.upper.visible=mode===3;shells.fixed.visible=mode!==1
   shells.sled.visible=mode!==1;pack.visible=mode!==1
   wireGroups.forEach(o=>o.visible=true)
   const panel=$('panel'),info=$('info')
   if(!mode){
     panel.innerHTML='<button>Finished</button><button>F.Cu</button><button>B.Cu</button>'
     buttons('panel',layer);Array.from(panel.children).forEach((el,i)=>el.onclick=()=>{layer=i;update()})
     info.innerHTML=rows([['KiCad DRC','0 violations'],['Unconnected pads','0'],['J11 · JST XH','2.50 mm'],['Mounting','3 × Ø2.4']])+'<p>J11 carries raw battery power to the camera converter. Pin 1 is positive. The PCB view omits cables for pad inspection.</p>'
   }else if(mode===1){
     panel.innerHTML='<button>All wires</button><button>Hide carrier</button>'
     info.innerHTML='<select id="circuit"><option value="-1">All circuits</option>'+wires.map((w,i)=>'<option value="'+i+'">'+w.id+' · '+w.awg+' AWG</option>').join('')+'</select><div id="wire"></div>'
     $('circuit').onchange=()=>{sel=+$('circuit').value;focus()};focus()
     panel.firstChild.onclick=()=>{sel=-1;$('circuit').value=-1;focus()}
     panel.lastChild.onclick=()=>{shells.bridge.visible=!shells.bridge.visible;panel.lastChild.textContent=shells.bridge.visible?'Hide carrier':'Show carrier';dirty=true}
   }else if(mode===2){
     panel.innerHTML='<button id="action">Play</button><input id="travel" type="range" min="0" max="100" aria-label="Withdrawal">'
     info.innerHTML='<p id="step"></p><p>11 sampled positions clear after disconnection. Fixed lead hidden during motion. Fasteners, flex and access still need validation.</p>'
     $('travel').oninput=()=>{play=false;amount=+$('travel').value/100;move()}
     $('action').onclick=()=>{if(amount>=1)amount=0;play=!play;move()}
   }else{
     panel.innerHTML='<button>Hide lid</button><button>Hide wires</button>'
     panel.firstChild.onclick=()=>{shells.upper.visible=!shells.upper.visible;panel.firstChild.textContent=shells.upper.visible?'Hide lid':'Show lid';dirty=true}
     panel.lastChild.onclick=()=>{looms.visible=!looms.visible;wireGroups[0].visible=looms.visible;panel.lastChild.textContent=looms.visible?'Hide wires':'Show wires';dirty=true}
     info.innerHTML='<p>PM02 and camera converter sit side by side. The XT60 output link runs beside the controller. Four arm exits and a camera exit are cut into the lid.</p>'
   }
   looms.visible=shells.bridge.visible=true
   move();home()
 }
 for(const [id,fn] of Object.entries({views:i=>{mode=i;update()},feed:i=>feed=i,stages:i=>stage=i,pack:i=>packR=i}))
   Array.from($(id).children).forEach((el,i)=>el.onclick=()=>{fn(i);electrical()})
 $('home').onclick=home
 orbit.addEventListener('change',()=>dirty=true)
 function resize(){
   const {clientWidth:w,clientHeight:h}=$('stage')
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix();home()
 }
 new ResizeObserver(resize).observe($('stage'));resize();update();electrical()
 let last=0
 function draw(t){
   if(play){amount=Math.min(1,amount+Math.min(650,t-last)/6000);if(amount===1)play=false;move()}
   last=t
   if(dirty){renderer.render(scene,camera);dirty=false;$('load').hidden=true}
   requestAnimationFrame(draw)
 }
 draw(0)
}
start().catch(e=>{$('load').textContent=e.message;console.error(e)})
