import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

const $=s=>document.getElementById(s),V=T.Vector3,pi=Math.PI;
const {boxes,meshes,power,report,tools}=D4;
async function start(){
 const renderer=new T.WebGPURenderer({canvas:$('art'),antialias:true,forceWebGL:location.search.includes('gl')});
 await renderer.init();
 $('api').textContent=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.1;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.onDeviceLost=()=>{if(!location.search.includes('gl'))location.replace(location.pathname+'?gl')};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,1,4000);
 camera.up.set(0,0,1);
 const orbit=new OrbitControls(camera,$('art'));
 orbit.minDistance=65;orbit.maxDistance=2450;
 const pm=new T.PMREMGenerator(renderer);
 scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
 scene.environmentIntensity=.78;
 scene.background=new T.Color(0xe3e6e5);
 const key=new T.DirectionalLight(0xfff6eb,2.3);
 key.position.set(-180,240,450);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-370,right:370,bottom:-370,top:370,near:1,far:1100});
 key.shadow.normalBias=.18;key.shadow.bias=-.00012;
 scene.add(key);
 const edge=new T.DirectionalLight(0xd3edff,1.7);edge.position.set(200,-250,170);scene.add(edge);
 const mat=(c,m=.45,r=.35)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 const steel=mat(0x727d84,.76,.29),dark=mat(0x292f35,.43),black=mat(0x121719,.12,.59),
   orange=mat(0xff5419,.15),gold=mat(0xefae44,.7),glass=mat(0x0d3854,.65,.1),white=mat(0xd4dedb),
   green=mat(0x18574c,.23),light=mat(0xa5abb0,.67);
 function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function mesh(parent,geo,m,x=0,y=0,z=0){
   const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);o.receiveShadow=o.castShadow=true;return o;
 }
 const box=(p,m,x,y,z,w,d,h,r=.5)=>mesh(p,new RoundedBoxGeometry(w,d,h,2,Math.min(w/2,d/2,h/2,r)),m,x,y,z);
 function cyl(p,m,x,y,z,r,h){const a=mesh(p,new T.CylinderGeometry(r,r,h,40),m,x,y,z);a.rotation.x=pi/2;return a}
 function mark(p,text,x,y,z,w,h,angle=pi/2){
   const c=document.createElement('canvas');c.width=1024;c.height=150;
   const ctx=c.getContext('2d');ctx.fillStyle='#f3faf9';ctx.font='bold 110px Arial';ctx.textAlign='center';ctx.fillText(text,512,115,998);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
   const o=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,y,z);
   o.rotation.z=angle;o.castShadow=false;
 }
 const layers={},labels={upper:'Dorsal shell',controller:'Flight controller',regulator:'Power module',bridge:'Carrier',pack:'Battery',lower:'Lower shell'};
 const tones={upper:steel,lower:dark,bridge:mat(0xd86634,.41)};
 for(const [id,{v,t}] of Object.entries(meshes)){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(t);
   const g=layers[id]=group(scene);
   const body=toCreasedNormals(geo,pi*.19);
   if(id!=='upper'){mesh(g,body,tones[id]);continue}
   // Project the finish onto the solved surface. Nothing is added to the solid.
   const c=document.createElement('canvas');c.width=2048;c.height=1024;
   const a=c.getContext('2d');
   a.fillStyle='#454b51';a.fillRect(0,0,2048,1024);
   a.fillStyle='#252a2d';a.fillRect(0,0,2048,24);
   a.fillStyle='#e6612c';a.fillRect(394,42,8,178);
   a.fillStyle='#22292c';a.fillRect(410,42,322,178);
   a.strokeStyle='#545a60';a.lineWidth=6;
   for(let x=420;x<700;x+=19){a.beginPath();a.moveTo(x,51);a.lineTo(x+24,210);a.stroke()}
   a.fillStyle='#d5e0df';
   for(let i=0;i<4;i++){a.beginPath();a.arc(818+i*30,91,8,0,2*pi);a.fill()}
   a.save();a.translate(1010,66);a.scale(1,-1);a.font='bold italic 100px Arial';a.fillText('D4',0,0);
   a.font='bold 30px Arial';a.fillText('P R O',134,0);a.restore();
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const finish=new T.MeshStandardMaterial({map,metalness:.5,roughness:.32});
   const uv=[],pos=body.getAttribute('position');
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
     uv.push(x>0?(y+105)/210:1-(y+105)/210,1-z/105);
   }
   body.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const groups=[[],[]];
   for(let i=0;i<pos.count;i+=3){
     const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3;
     const y=pos.getY(i),z=pos.getZ(i);
     const crown=z>14&&Math.abs(x)<(y>80?11:17);
     groups[crown?1:0].push(i,i+1,i+2);
   }
   body.setIndex(groups[0].concat(groups[1]));body.clearGroups();
   body.addGroup(0,groups[0].length,0);body.addGroup(groups[0].length,groups[1].length,1);
   mesh(g,body,[finish,steel]);
 }
 const battery=layers.pack=group(scene);
 box(battery,black,0,0,0,47,138,35.5,4);
 for(const y of [-49,49]){
   box(battery,dark,0,y,0,47.2,11,35.7,3);
   box(battery,orange,0,y,17.88,34,1.1,.12);
 }
 box(battery,mat(0x2e4346,.15),0,0,17.79,36,72,.15);
 mark(battery,'4S   /   5200 mAh',0,0,17.93,58,7);
 const controller=layers.controller=group(scene);
 box(controller,black,0,0,-1,39,54.3,15.5,2);
 box(controller,dark,0,0,6.4,38,53,4.5,1.9);
 for(let i=-2;i<=2;i++)for(const s of [-1,1]){
  box(controller,black,18.6*s,i*9,0,1.9,7,6);
  for(let k=-2;k<=2;k++)box(controller,gold,19.57*s,i*9+k,0,.18,.35,2);
 }
 for(const x of [-15,15])for(const y of [-22,22])cyl(controller,steel,x,y,8.5,1.25,.55);
 mark(controller,'PIXHAWK   6C',0,0,8.7,31,5);
 box(controller,orange,0,18,8.7,12,1,.15);
 const regulator=layers.regulator=group(scene);
 box(regulator,green,0,0,-4,25,25,2);
 for(const x of [-8,-3,2,7])for(const y of [-8,8])box(regulator,black,x,y,-1,4,5,4);
 box(regulator,steel,4,0,.8,9,9,7,1);cyl(regulator,black,-7,0,1,3.7,8);
 for(let i=0;i<6;i++)box(regulator,gold,-9+i*3.5,11,-2,.9,2,2);
 const context=group(layers.lower);
 for(const side of [-1,1])for(const end of [-1,1]){
   const pivot=group(context,side*43,end*57,-5);
   pivot.rotation.z=Math.atan2(end*.6,side*.8);
   const len=end>0?135:140;
   cyl(pivot,dark,0,0,0,12,20);cyl(pivot,orange,0,0,9,11.5,2);
   box(pivot,dark,len/2,0,0,len,17,14,3);
   const m=group(pivot,len);
   cyl(m,black,0,0,-20,7,34);cyl(m,steel,0,0,11,12,18);cyl(m,black,0,0,21,12,3);
   m.rotation.z=end*side*.81;
   for(const d of [0,pi]){
     const blade=group(m,0,0,25);blade.rotation.z=d;
     const shape=new T.Shape();shape.moveTo(0,-5);shape.lineTo(36,-11);shape.lineTo(96,-7);shape.lineTo(120,2);shape.lineTo(118,9);shape.lineTo(22,8);shape.lineTo(0,4);
     mesh(blade,new T.ExtrudeGeometry(shape,{depth:1.5,bevelEnabled:false}),black);
     box(blade,orange,111,3,1.6,4,10,.3);
   }
   cyl(m,steel,0,0,27,6,4);
 }
 box(context,black,0,98,-25,48,32,32,6);
 for(const [y,r,m] of [[116,15,steel],[119,13,black],[122,10,glass]])cyl(context,m,0,y,-25,r,4).rotation.x=0;
 for(const s of [-1,1])cyl(context,black,s*16,105,0,4,4).rotation.x=0;
 const toolGroup=group(scene),dies={};
 for(const [id,str] of Object.entries(tools)){
   const geo=new STLLoader().parse(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer);
   dies[id]=mesh(toolGroup,geo,id.endsWith('core')?steel:mat(0x85968f,.64));
 }
 const floor=mesh(scene,new T.PlaneGeometry(3000,3000),new T.ShadowMaterial({opacity:.2}),0,0,-104);
 floor.castShadow=false;
 let mode=1,amount=.85,solo='',die='upper',resume=false,playing=false,dirty=true,phase=2,res=0;
 const heights={upper:166,controller:84,regulator:91,bridge:49,pack:-2,lower:-76};
 const buttons=(id,i)=>[...$(id).children].forEach((b,j)=>b.classList.toggle('active',i===j));
 function electrical(){
   const state=power[res][phase];buttons('states',phase);buttons('res',res);
   $('amps').textContent=state.peakA.toFixed(2)+' A';$('temp').textContent=state.tempC.toFixed(1)+' °C';
   $('cam').textContent=state.minV.camera.toFixed(2)+' V';
   $('flag').className=state.flags.length?'warn':'ok';
   $('flag').textContent=state.flags.length?'Camera below assumed 13.5 V minimum':'Within assumed electrical limits';
 }
 function home(){
   const wide=$('context').checked && mode<2;
   const scale=solo? (['controller','regulator','bridge'].includes(solo)?220:460):wide?1350:[510,770,970,790][mode];
   const target=solo?layers[solo].position.clone():new V(0,0,mode===0?0:mode===2?54:mode===1?42:32);
   if(solo&&['upper','lower'].includes(solo))target.z+=solo==='upper'?18:-18;
   orbit.target.copy(target);
   camera.position.copy(target).addScaledVector(new V(1,.68,mode===1?.39:.56).normalize(),scale*Math.max(1,1.09/camera.aspect));
   orbit.update();dirty=true;
 }
 function resize(){
   const w=$('stage').clientWidth,h=$('stage').clientHeight;
   renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();home();
 }
 function list(){
   $('name').textContent=mode===3?'Tool pairs':'Assembly layers';$('parts').replaceChildren();
   for(const [i,id] of (mode===3?['upper','lower']:Object.keys(labels)).entries()){
     const b=document.createElement('button'),size=boxes.find(a=>a.id===id)?.size;
     b.innerHTML='<div><i>0'+(i+1)+'</i>'+labels[id]+'</div><span>'+(mode===3?'Core + die':size?size.join('×'):Math.round(report.volumeMm3[id]/1000)+' cm³')+'</span>';
     b.classList.toggle('active',mode===3?id===die:id===solo);
     b.onclick=()=>{if(mode===3)die=id;else solo=solo===id?'':id;playing=false;list();place();home()};
     $('parts').append(b);
   }
 }
 function place(){
   const e=amount,step=x=>Math.min(1,Math.max(0,x)),lid=step(e*3),deck=step(e*3-1),pull=step(e*3-2);
   context.visible=$('context').checked&&mode<2&&!solo;
   floor.visible=!solo;
   for(const [id,g] of Object.entries(layers)){
    const row=boxes.find(a=>a.id===id);
    g.position.set(...(row?.center||[0,0,0]));g.rotation.x=0;
    g.visible=mode!==3&&(!solo||id===solo);
    if(mode<2)g.position.z+=heights[id]*e;
    if(mode===2){
      if(id==='upper'){g.position.z+=110*step(lid*2);g.position.x-=140*step(lid*2-1)}
      else if(id==='pack')g.position.z+=90*pull;
      else if(id!=='lower'){g.position.z+=80*step(deck*2);g.position.x+=140*step(deck*2-1)}
    }
   }
   toolGroup.visible=mode===3;
   if(mode===3){
    for(const [id,obj] of Object.entries(dies)){obj.visible=id.startsWith(die);obj.position.z=(id.endsWith('core')?-70:75)*e}
    const part=layers[die];part.visible=true;part.rotation.x=die==='upper'?0:pi;
   }
   $('caption').textContent=mode===2?'Removal':mode===3?'Tool split':'Separation';
   $('percent').textContent=Math.round(100*e)+'%';$('amount').value=Math.round(e*100);
   $('play').textContent=playing?'Pause':'Play';
   $('note').textContent=solo?'Isolated layer. Choose it again to restore the assembly.':mode===2?(lid<1?'01  Lift and set aside the lid. The carrier still blocks the pack.':deck<1?'02  Disconnect and remove the carrier with both modules.':'03  The pack can lift vertically once the carrier clears.') :mode===3?
     (report.tools[die].sampledClear?'Six sampled lifts clear. ':'Review interference. ')+'Core below, cavity above. Concept only. No draft, gates, shrinkage or ejectors.':
     context.visible?'Arms, motors, propellers and optics show context only. Their attachment and motion are unverified.':'Three casing solids and three supplier envelopes. Select a row to inspect it.';
   dirty=true;
 }
 function annotate(){
   $('lines').replaceChildren();
   if(solo||!$('labels').checked||mode===0||amount<.26||$('stage').clientWidth<480)return;
   const w=$('stage').clientWidth,h=$('stage').clientHeight;
   const ids=mode===3?['Core','Master','Cavity']:Object.keys(labels);
   const items=ids.map((id,i)=>{
    const g=mode===3?[dies[die+'-core'],layers[die],dies[die+'-cavity']][i]:layers[id];
    const a=g.position.clone();a.z+=mode===3?(i===0?0:20):({upper:18,lower:-17,bridge:12}[id]||0);
    a.project(camera);return {id,x:(a.x+1)*w/2,y:(1-a.y)*h/2,left:mode===3?i===1:['regulator','pack','upper'].includes(id)};
   });
   for(const side of [false,true]){
    let prev=88;
    for(const {x,y,id,left} of items.filter(a=>a.left===side).sort((a,b)=>a.y-b.y)){
     const y2=Math.max(prev+23,Math.min(h-108,y)),x2=left?24:w-24;
     prev=y2;
     const title=labels[id]||id;
     $('lines').insertAdjacentHTML('beforeend','<path d="M'+x+' '+y+' L'+(x2+(left?110:-110))+' '+y2+' H'+x2+'" fill="none" stroke="#45565e" opacity=".6"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="#ff5723" stroke="white"/><text font-family="system-ui" font-size="12" font-weight="600" x="'+x2+'" y="'+(y2-6)+'" text-anchor="'+(left?'start':'end')+'" fill="#22323b" paint-order="stroke" stroke="#e3e6e5" stroke-width="3">'+title+'</text>');
    }
   }
 }
 function choose(i){
   mode=i;solo='';resume=false;playing=false;$('context').checked=i===0;amount=[0,.85,1,.9][i];buttons('modes',i);
   $('context').disabled=mode>=2;list();place();home();
 }
 for(const [id,fn] of Object.entries({modes:choose,states:i=>{phase=i;electrical()},res:i=>{res=i;electrical()}}))
   [...$(id).children].forEach((el,i)=>el.onclick=()=>fn(i));
 $('results').textContent='3 connected STL parts · '+report.print.plateCount+' plates at 220 × 220 mm. No volume overlap. Check supports, clamp loads and cable paths before fabrication.';
 $('amount').oninput=()=>{playing=false;const value=+$('amount').value;if(mode===0)choose(1);amount=value/100;resume=true;place();if(solo)home()};
 $('play').onclick=()=>{if(mode===0)choose(1);if(solo){solo='';list();home()}if(!playing&&(!resume||amount===1))amount=0;resume=playing;playing=!playing;place()};
 $('labels').onchange=()=>dirty=true;
 $('context').onchange=()=>{place();home()};
 $('reset').onclick=()=>choose(mode);
 orbit.addEventListener('change',()=>dirty=true);
 new ResizeObserver(resize).observe($('stage'));resize();choose(1);electrical();
 let last=0;
 function draw(now){
   if(playing){amount=Math.min(1,amount+Math.min(100,now-last)/(mode===2?8000:5000));if(amount===1)playing=false;place()}
   last=now;
   if(dirty){renderer.render(scene,camera);annotate();dirty=false;$('loading').hidden=true}
   requestAnimationFrame(draw);
 }
 draw(0);
}
start().catch(e=>{$('loading').textContent=e.message;console.error(e)});
