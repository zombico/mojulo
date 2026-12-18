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
 renderer.shadowMap.enabled=false;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.onDeviceLost=()=>{if(!location.search.includes('gl'))location.replace(location.pathname+'?gl')};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,1,4000);
 camera.up.set(0,0,1);
 const orbit=new OrbitControls(camera,$('art'));
 orbit.minDistance=25;orbit.maxDistance=2450;
 const pm=new T.PMREMGenerator(renderer);
 scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
 scene.environmentIntensity=.78;
 scene.background=new T.Color(0xe2e6e4);
 const key=new T.DirectionalLight(0xfff6eb,2.3);
 key.position.set(-180,240,450);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-370,right:370,bottom:-370,top:370,near:1,far:1100});
 key.shadow.normalBias=.18;key.shadow.bias=-.00012;
 scene.add(key);
 const edge=new T.DirectionalLight(0xd3edff,1.7);edge.position.set(200,-250,170);scene.add(edge);
 const mat=(c,m=.45,r=.35)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 const steel=mat(0x727d84,.76,.29),dark=mat(0x292f35,.43),black=mat(0x121719,.12,.59),
   orange=mat(0xff5419,.15),gold=new T.MeshBasicMaterial({color:0xf5c26b}),glass=mat(0x0d3854,.65,.1),white=mat(0xd4dedb),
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
 let choice=1,mode=0,load=2,res=0,root,dots=[],dirty=true;
 const boards=D4.boards,teal=mat(0x075044,.21,.48),blue=mat(0x163d53,.22),copper=new T.MeshBasicMaterial({color:0xce773a});
 function slab(parent,b){
   const [a,d,h]=b.packages[0].size
   const shape=new T.Shape()
   shape.moveTo(-a/2,-d/2);shape.lineTo(a/2,-d/2);shape.lineTo(a/2,d/2);shape.lineTo(-a/2,d/2);shape.closePath();
   for(const {x,y,drill} of [...b.pads,...b.holes.map(([x,y])=>({x,y,drill:2.4}))]){
     const path=new T.Path();path.absarc(x,y,drill/2,0,2*pi,true);shape.holes.push(path);
   }
   mesh(parent,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:24}),[new T.MeshBasicMaterial({color:choice===2?0x163d53:0x08463d}),choice===2?blue:teal],0,0,-h/2);
 }
 function make(b,c){
   const fit=mode===3,back=mode===1,side=back?-1:1
   const board=group(root,...(fit?b.packages[0].center:[0,0,0]))
   if(!choice){
     box(board,dark,0,0,0,68,50,10,1)
     mark(board,'PM07',0,4,5.03,34,7,0);mark(board,'68 × 50 × 10   /   ENVELOPE',0,-6,5.03,43,3,0)
   }else{
     slab(board,b)
     for(const [x,y] of b.holes)for(const s of [1,-1])
       mesh(board,new T.RingGeometry(2.05,2.2,48),white,x,y,s*.815).rotation.x=s<0?pi:0
     for(const p of b.pads){
       for(const s of [1,-1]){
         mesh(board,new T.RingGeometry(p.drill/2,p.d/2,48),gold,p.x,p.y,s*.94).rotation.x=s<0?pi:0
       }
       const barrel=mesh(board,new T.CylinderGeometry(p.drill/2-.02,p.drill/2-.02,1.88,64,1,true),new T.MeshBasicMaterial({color:0x814218,side:T.DoubleSide}),p.x,p.y,0)
       barrel.rotation.x=pi/2;
       if(!back&&!p.label.startsWith('U')){
         const off=p.label==='IN+'?3.5:p.label==='CAM+'?2.65:p.label==='IN-'?-3.4:p.label.startsWith('M')?Math.sign(p.y)*2.85:p.label.startsWith('FC')?0:-2.65
         if(!p.label.startsWith('FC'))mark(board,p.label,p.x+(p.label==='IN+'?-2.5:p.label==='M1+'?-4:0),p.y+off,1.01,p.label.startsWith('CAM')?4.4:3.6,1.4,0)
       }
     }
     b.tracks.forEach((t,i)=>{
       const s=t.layer==='F'?1:-1,z=s*.855
       const color=mode===2?new T.MeshBasicMaterial({color:new T.Color(0x217e93).lerp(new T.Color(0xff3b0a),Math.min(1,c.losses[i]/.15))}):t.net==='VBAT'?copper:t.net==='5V2'?mat(0x61de87):new T.MeshBasicMaterial({color:0x3fadd0})
       const pts=t.points.map(([x,y])=>new V(x,y,z))
       for(let j=1;j<pts.length;j++){
         const a=pts[j-1].clone(),q=pts[j].clone()
         const axis=q.clone().sub(a).normalize()
         const trim=v=>b.pads.find(p=>p.x===v.x&&p.y===v.y).drill/2+.04
         if(j===1)a.addScaledVector(axis,trim(a))
         if(j===pts.length-1)q.addScaledVector(axis,-trim(q))
         const mid=a.clone().lerp(q,.5)
         const o=mesh(board,new T.BoxGeometry(a.distanceTo(q),t.width,.07),color,...mid.toArray())
         o.rotation.z=Math.atan2(q.y-a.y,q.x-a.x)
         if(j<pts.length-1)cyl(board,color,q.x,q.y,z,t.width/2,.07)
       }
       if(mode<2&&s===side&&c.amps[i]>.001){
         if(back&&t.branch!=='5V2')pts.reverse()
         for(let n=0;n<2;n++)dots.push({o:mesh(board,new T.SphereGeometry(.29,10,8),new T.MeshBasicMaterial({color:0xffffff})),pts,offset:n*.5,s})
       }
     })
     if(!back)mark(board,'D4   /   '+b.id+'      •      STUDY ONLY',0,-11.5,1,14,1.4,0)
     else mark(board,'RETURN    /    GND',0,-11.5,-1,14,1.5,0).rotation.y=pi
     if(choice===2){
       box(board,black,-8,9.5,3.8,10,7,6)
       mark(board,'DC/DC ?',-8,9.5,6.85,8,1.6,0)
     }
   }
   if(fit){
     for(const id of ['lower','bridge','upper']){
       const {v,t}=id==='bridge'&&b.carrier?b.carrier:meshes[id]
       const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(t)
       const material=id==='bridge'?mat(0xcd5b29):new T.MeshStandardMaterial({color:id==='upper'?0x91a6af:0x273642,transparent:true,opacity:id==='upper'?.115:.43,depthWrite:false})
       mesh(root,toCreasedNormals(geo,pi*.15),material)
     }
     for(const b of boxes)if(b.id!=='regulator'){
       const o=group(root,...b.center)
       box(o,b.id==='controller'&&!choice?mat(0xbe2915):dark,0,0,0,...b.size,1)
       if(b.id==='controller')mark(o,'PIXHAWK  6C',0,0,8.8,31,4,pi/2)
     }
     if(choice===1){
       const reg=group(root,...b.packages[1].center)
       box(reg,green,0,0,0,25,25,10)
       mark(reg,'PM02',0,0,5.1,19,4,pi/2)
     }
   }
 }
 function home(){
   const fit=mode===3
   const d=(fit?360:choice?92:140)*Math.max(1,1.44/camera.aspect)
   orbit.target.set(0,0,fit?5:0)
   camera.position.copy(orbit.target).addScaledVector((fit?new V(.75,.32,.9):new V(.21,mode===1?.58:-.58,mode===1?-1:1)).normalize(),d)
   orbit.update();dirty=true
 }
 function update(reset=true){
   const b=boards[choice],k=load+3*res,c=b.cases[k]
   if(root){
     root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material?.map?.isTexture)o.material.map.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()})
     scene.remove(root)
   }
   root=group(scene);dots=[];make(b,c);dirty=true
   if(reset)home()
   $('name').textContent=['PM07 envelope','Hybrid distribution','Integrated power'][choice]
   $('sub').textContent=b.packages[0].size.join(' × ')+' mm   /   '+['OEM internals unavailable','PM02 separate  ·  2 layers','DC/DC placeholder  ·  2 layers'][choice]
   $('fit').textContent=['PM07 intersects the lid and controller. None of 15 sampled poses clear. Internal copper and heat are unknown.','Board clears the shell on three new posts. The separate PM02 moves to the opposite end of the carrier.','Board and converter reserve clear the shell. A real regulator and current sensing still need selection.'][choice]
   $('hint').textContent=choice?b.pads.length+' pads  ·  3 mounts  ·  35 µm copper':'Red marks the obstructed controller in Fit.'
   $('key').textContent=mode===3?'Translucent lid · Orange carrier':!choice?'Envelope only':['Copper · VBAT   /   dots · current','Blue · GND   /   dots · return','Per trace · blue 0 → red 150 mW'][mode]
   const W=v=>v===null?'Unknown':v.toFixed(2)+' W'
   $('stats').innerHTML=[['Pack peak',c.peakA.toFixed(2)+' A'],['Camera minimum',c.minV.camera.toFixed(2)+' V'],['Peak floor crossing',b.crossing.toFixed(1)+' mΩ'],['Copper loss',W(c.copperW)],['Converter loss',W(c.regulatorW)],['PCB rise if sustained',c.riseK?c.riseK.map(x=>x.toFixed(1)).join('–')+' K':'Unknown']].map(([a,v])=>'<div class="row">'+a+'<strong>'+v+'</strong></div>').join('')
   $('flag').textContent=c.minV.camera<13.5?'Camera below assumed 13.5 V floor':'Camera above assumed 13.5 V floor'
   $('flag').className=c.minV.camera<13.5?'':'ok'
   $('compare').innerHTML=boards.map((v,i)=>'<tr class="'+(choice===i?'sel':'')+'"><td>'+['A · OEM','B · Hybrid','C · Integrated'][i]+'</td><td>'+(v.hits.length?'Clash':'Clear')+'</td><td>'+v.cases[k].minV.camera.toFixed(2)+' V</td><td>'+W(v.cases[k].boardW)+'</td></tr>').join('')
   for(const [id,n] of Object.entries({variants:choice,panel:mode,states:load,ohm:res}))
     Array.from($(id).children).forEach((el,i)=>{el.className=i===n?'active':'';el.disabled=id==='panel'&&!choice&&(i===1||i===2)})
 }
 for(const [id,fn] of Object.entries({variants:i=>{choice=i;if(!i&&mode!==3)mode=0},panel:i=>mode=i,states:i=>load=i,ohm:i=>res=i}))
   Array.from($(id).children).forEach((el,i)=>el.onclick=()=>{fn(i);update(id==='variants'||id==='panel')})
 $('home').onclick=home
 orbit.addEventListener('change',()=>dirty=true)
 function resize(){
   const {clientWidth:w,clientHeight:h}=$('stage')
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix();home()
 }
 new ResizeObserver(resize).observe($('stage'));resize();update()
 let last=-100
 function draw(time){
   requestAnimationFrame(draw)
   if(!dirty&&(!dots.length||time-last<33))return
   for(const {o,pts,offset,s} of dots){
     const u=((time/1900+offset)%1)*(pts.length-1),j=Math.floor(u)
     o.position.lerpVectors(pts[j],pts[j+1],u-j);o.position.z=s*1.2
   }
   renderer.render(scene,camera);dirty=false;last=time;$('load').hidden=true
 }
 draw(0)
}
start().catch(e=>{$('load').textContent=e.message;console.error(e)})
