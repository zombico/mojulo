import * as T from '../../../public/vendor/three/three.module.min.js';
import {formBrush} from '../../../lib/graph/effects/rbrush-form.js';
import {profile,measure} from './profile.mjs';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas');
const stats=measure(),pi=Math.PI;
const result='Volume of each shape '+stats.volume.toFixed(3)+' units³. Disc area '+stats.area.toFixed(3)+' units². Sphere area '+stats.sphere.toFixed(3)+' units². The disc has '+((stats.area/stats.sphere-1)*100).toFixed(1)+'% more surface.';
$('result').textContent=result;
const modes={
 flow:['01　 /　 VESSEL INTERIOR','Inside the bloodstream','Follow the red blood cells. Look for a shallow hollow on each face.'],
 inspect:['02　 /　 RED BLOOD CELL','A biconcave disc','Drag to turn the cell. The thin centre is continuous across the disc.'],
 compare:['03　 /　 EQUAL VOLUME','Disc and sphere','Left, a red cell model. Right, a sphere containing the same volume.']
};
let mode='flow',playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,tilt=46,time=0,roll=0;
function play(){ $('play').textContent=playing?'Pause':'Play' }
play();
$('play').onclick=()=>{playing=!playing;play()};
$('speed').oninput=()=>{$('rate').value=$('speed').value+'×'};
function setAngle(v){tilt=Math.min(90,Math.max(0,Math.round(v)));$('angle').value=tilt;$('deg').value=tilt+'°';$('edge').textContent=tilt===90?'Face-on':'Edge-on'}
$('angle').oninput=()=>setAngle(+$('angle').value);
$('edge').onclick=()=>setAngle(tilt===90?0:90);
for(const id of Object.keys(modes))$(id).onclick=()=>{
 mode=id;
 for(const k of Object.keys(modes))$(k).setAttribute('aria-pressed',k===mode);
 ['kicker','title','caption'].forEach((k,i)=>$(k).textContent=modes[id][i]);
 $('play').hidden=$('speedLabel').hidden=mode!=='flow';
 $('angleLabel').hidden=$('edge').hidden=mode==='flow';
 canvas.setAttribute('aria-label',modes[id][2]);
};
let start;
canvas.onpointerdown=e=>{start={x:e.clientX,tilt,roll};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(!start)return;
 const d=(e.clientX-start.x)/canvas.clientWidth;
 if(mode==='flow')roll=start.roll+d*3;else setAngle(start.tilt+d*170);
};
canvas.onlostpointercapture=()=>start=null;
$('reveal').onclick=()=>{
 const show=$('result').hidden;
 $('result').hidden=!show;$('reveal').setAttribute('aria-expanded',show);$('reveal').textContent=show?'Hide measurements':'Measure both shapes';
};
const records=[];
function view(){return modes[mode][1]+' · '+(mode==='flow'?$('rate').value+' playback at '+time.toFixed(1)+' model seconds':tilt+'° tilt')+($('result').hidden?'':'\n'+result)}
$('record').onclick=()=>{records.push(view());$('history').textContent=records.join('\n\n')};
$('save').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([['Inside the bloodstream',...records,'Current view',view(),$('notes').value].join('\n\n')],{type:'text/plain'}));
 a.download='Bloodstream-notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
if(!gl)$('failure').hidden=false;else run(gl);
function run(context){
 const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.05,65);
 scene.background=new T.Color(0x440f17);
 const tube=new T.Group();scene.add(tube);
 const vertexShader=`
 varying vec3 v,n,p;
 void main(){
  vec4 q=modelViewMatrix*vec4(position,1.);
  v=q.xyz;n=normalMatrix*normal;p=position;
  gl_Position=projectionMatrix*q;
 }`;
 const common=`
 varying vec3 v,n,p;
 float hash(vec3 a){a=fract(a*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec3 x){
   vec3 a=floor(x),b=fract(x);b=b*b*(3.-2.*b);
   vec3 h=vec3(1.,0.,0.);
   return mix(mix(mix(hash(a),hash(a+h),b.x),mix(hash(a+h.yxy),hash(a+h.xxy),b.x),b.y),
              mix(mix(hash(a+h.yyx),hash(a+h.xyx),b.x),mix(hash(a+h.yxx),hash(a+1.),b.x),b.y),b.z);
 }
 vec3 haze(vec3 c){return mix(c,vec3(.27,.044,.073),smoothstep(6.,36.,-v.z)*.95);}
 `;
 const membrane=new T.ShaderMaterial({vertexShader,uniforms:{sphere:{value:0}},fragmentShader:common+`
 uniform float sphere;
 void main(){
   vec3 E=normalize(-v),N=normalize(n),L=normalize(vec3(-.56,.78,.34));
   float d=dot(L,N), rim=pow(1.-clamp(dot(E,N),0.,1.),2.4);
   float hollow=(1.-sphere)*(1.-smoothstep(.0,.67,length(p.xz)));
   float gloss=max(0.,dot(N,normalize(L+E)));
   float grain=noise(p*46.)-.5;
   vec3 col=mix(vec3(.27,.008,.046),vec3(.99,.14,.084),smoothstep(-.62,1.,d));
   col+=vec3(.21,.045,.022)*max(0.,dot(N,normalize(vec3(1.,.2,-.4))));
   col+=vec3(.65,.33,.21)*(pow(gloss,12.)*.5+pow(gloss,64.)*.34);
   col*=1.-.53*hollow;
   col+=rim*vec3(.62,.22,.115)+grain*.031;
   gl_FragColor=vec4(haze(col),1.);
 }`});
 const wall=new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader:common+`
 void main(){
  vec3 N=normalize(n);if(dot(N,v)>0.)N=-N;
  float f=noise(p*vec3(2.1,2.1,.74)),g=noise(p*vec3(11.,11.,2.)+f);
  float l=max(0.,dot(N,normalize(vec3(-1.,.8,-.2))));
  float light=.24+.58*l+.32*f+.1*g;
  float band=smoothstep(.4,1.,noise(p*.55));
  vec3 col=vec3(.54,.068,.102)*light*light+vec3(.19,.033,.025)*band;
  col+=vec3(.43,.095,.043)*smoothstep(.65,1.,f)*g;
  col+=vec3(.56,.14,.036)*smoothstep(7.,24.,-v.z);
  gl_FragColor=vec4(haze(col),1.);
 }`});
 const brush=formBrush({load:'tissue',turns:.16,seed:51,pressure:.11,alignment:.74});
 const centre=z=>2.4*(1-Math.cos(z*.142));
 const geo=new T.CylinderGeometry(1,1,42,192,128,true),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getZ(i),t=(pos.getY(i)+21)/42,z=2-42*t;
  const r=3.25+.1*Math.sin(z*1.24)+brush(x,y,t);
  pos.setXYZ(i,centre(z)+r*x,y*r,z);
 }
 geo.computeVertexNormals();tube.add(new T.Mesh(geo,wall));
 const makeCell=(slices,bands)=>new T.LatheGeometry(Array.from({length:bands+1},(_,i)=>new T.Vector2(...profile(pi*(1-i/bands)))),slices);
 const detailed=makeCell(128,96),simple=makeCell(48,32);
 const specimen=new T.Mesh(detailed,membrane),ballMat=membrane.clone();
 ballMat.uniforms.sphere.value=1;
 const ball=new T.Mesh(new T.SphereGeometry(stats.radius,96,64),ballMat);scene.add(specimen,ball);
 let seed=198;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const cells=[];
 for(let i=0;i<56;i++){
  const mesh=new T.Mesh(simple,membrane);tube.add(mesh);
  const a=i*2.4,rad=.44+1.96*random();
  cells.push({mesh,x:rad*Math.cos(a),y:rad*Math.sin(a),z:i*.62-2.5,size:.38+.16*random(),a,b:random()*6});
 }
 // Leave a clear line of sight around the featured cell.
 Object.assign(cells[10],{x:.48,y:.29,z:3.95,size:.79,a:1.02,b:.17});
 Object.assign(cells[9],{x:-1.34,y:.89,z:3.3});
 Object.assign(cells[11],{x:1.57,y:-1.39,z:4.38});
 Object.assign(cells[8],{x:-1.26,y:-.56,z:2.55});
 const particles=new T.BufferGeometry(),coords=[];
 for(let i=0;i<1500;i++){
  const a=random()*pi*2,r=2.88*Math.sqrt(random()),z=-random()*28;
  coords.push(centre(z)+r*Math.cos(a),r*Math.sin(a),z);
 }
 particles.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const dust=new T.Points(particles,new T.PointsMaterial({color:0xffb37e,transparent:true,opacity:.38,size:.014,depthWrite:false,blending:T.AdditiveBlending}));tube.add(dust);
 let last=0,prev='';
 function frame(now){
  const dt=Math.min(.08,(now-last)/1000);last=now;
  if(mode==='flow'&&playing)time+=dt*+$('speed').value;
  const w=canvas.clientWidth,h=canvas.clientHeight,stamp=[mode,w,h,time,roll,tilt].join('/');
  if(stamp===prev)return;
  prev=stamp;
  if(w!==canvas.width||h!==canvas.height)renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.zoom=mode==="flow"?T.MathUtils.clamp(camera.aspect, .73, 1):1;camera.updateProjectionMatrix();
  tube.visible=mode==='flow';specimen.visible=!tube.visible;ball.visible=mode==='compare';
  scene.background.set(tube.visible?0x561017:0x1d0b14);
  if(tube.visible){
   tube.rotation.z=roll;
   dust.position.z=(time*.37)%1;
   for(const {mesh,x,y,z,size,a,b} of cells){
    const depth=((z-time*1.05+3)%35+35)%35-3;
    const clearance=1+Math.max(0,1.34/Math.hypot(x,y)-1)*(1-T.MathUtils.smoothstep(depth,1,3.5));
    mesh.position.set(centre(-depth)+x*clearance+.09*Math.sin(time+b),y*clearance+.08*Math.sin(time+a),-depth);
    mesh.rotation.set(a+time*.37,b+time*.28,b+.3*Math.sin(time*.45));
    mesh.scale.setScalar(size);
   }
  }else{
   const sc=Math.min(1,(w/h)*(ball.visible?.59:1.18));
   specimen.rotation.x=(90-tilt)*pi/180;
   specimen.position.set(ball.visible?-1.08*sc:0,.34,-3.55);
   ball.position.set(1.08*sc,.34,-3.55);
   specimen.scale.setScalar(sc);ball.scale.setScalar(sc);
  }
  renderer.render(scene,camera);
 }
 renderer.setAnimationLoop(frame);
}
