import * as T from '../../../../public/vendor/three/three.module.min.js';
import {formBrush} from '../../../../lib/graph/effects/rbrush-form.js';
import {leafTransfer,strand} from '../../../../lib/graph/views/bio/atlas.mjs';
const {id,recipe}=window.study,$=s=>document.getElementById(s),canvas=document.querySelector('canvas');
const pi=Math.PI,tau=2*pi,V=(...a)=>new T.Vector3(...a);
let seed=recipe?.params.seed||47;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
if(!canvas.getContext('webgl2')){
 $('name').textContent='3D view unavailable';$('caption').textContent='This study requires WebGL 2. Open it in a current browser with graphics acceleration enabled.';
 $('options').hidden=true;
}else start();
function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,75);
 camera.position.z=20;
 scene.add(new T.HemisphereLight(0xffefee,0x677ba0,1.38));
 for(const [x,y,z,power,color] of [[-3,6,5,2.35,0xffe9ca],[4,1,-3,3.7,0x89eaff],[1,-4,2,.7,0xf3afff]]){
  const sun=new T.DirectionalLight(color,power);sun.position.set(x,y,z);scene.add(sun);
 }
 const group=(p,...coords)=>{const g=new T.Group();p.add(g);if(coords.length)g.position.set(...coords);return g};
 const root=group(scene),geo=new T.SphereGeometry(1,32,20),mats=new Map();
 function mat(color){
  if(typeof color!=='string')return color;
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.38,metalness:.05,side:T.DoubleSide}));
  return mats.get(color);
 }
 function mesh(parent,geometry,color,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,mat(color));parent.add(o);o.position.set(x,y,z);return o;
 }
 function egg(p,c,x,y,z,a,b=a,d=a){const o=mesh(p,geo,c,x,y,z);o.scale.set(a,b,d);return o}
 function line(p,c,r,points,closed=false,n=40){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),n,r,9,closed),c);
 }
 function band(p,c,r,x,y,z,a,b){
  return line(p,c,r,Array.from({length:32},(_,i)=>V(x+a*Math.cos(i*tau/32),y+b*Math.sin(i*tau/32),z)),true,64);
 }
 function glass(color,alpha=.18){
  return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new T.Color(color)},density:{value:alpha}},
   vertexShader:'varying vec3 n; void main(){n=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 n; uniform vec3 tint; uniform float density;
    void main(){float f=pow(1.-abs(normalize(n).z),1.65);gl_FragColor=vec4(tint+.42*f,density+f*.76);}`});
 }
 function beads(p,color,positions,size){
  const g=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat(color),positions.length);
  positions.forEach((pt,i)=>{const k=size*(.6+rand()*.7);g.setMatrixAt(i,new T.Matrix4().makeScale(k,k,k).setPosition(pt))});p.add(g);
 }
 const brush=formBrush({load:'tissue',turns:.13,seed:34,pressure:.033});
 function wrap(p,color,a,b,d,amount=1){
  const surface=new T.SphereGeometry(1,96,56),pos=surface.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),s=1+amount*(brush(x,z,.5+.5*y)+.034*Math.sin(5*x+2*z)*Math.sin(4*y-z));
   pos.setXYZ(i,x*a*s,y*b*s,z*d*s);
  }
  surface.computeVertexNormals();return mesh(p,surface,color);
 }
 function tag(o,name){o.userData.focus=name;return o}
 function organ(p,kind,x,y,z,size,a=0){
  const g=tag(group(p,x,y,z),kind);g.scale.setScalar(size);g.rotation.z=a;
  const chl=kind==='Chloroplast',c=chl?'#5caf4b':'#e55c33';
  egg(g,c,0,0,0,1.89,.91,.68);
  egg(g,chl?'#195e45':'#8f2537',0,0,.23,1.74,.78,.51);
  band(g,chl?'#a8e778':'#ffac66',.048,0,0,.43,1.67,.77);
  if(chl){
   for(let i=-2;i<=2;i++){
    const k=i*.54;
    line(g,'#9ed574',.035,[V(k-.28,.08,.77),V(k,.11,.82),V(k+.28,.08,.77)]);
    for(let j=-2;j<=2;j++){
     const y=j*.132+.055*Math.sin(i*3.9);
     egg(g,j%2?'#57b341':'#9aca42',k,y,.78,.244,.094,.22);
     egg(g,'#367e3b',k,y-.047,.81,.235,.057,.2);
    }
   }
  }else{
   for(let i=-3;i<=3;i++){
    const x=i*.4,dir=i%2?-1:1,h=Math.sqrt(1-(x/1.7)**2);
    const depth=.24+.19*Math.cos(i*2.75);
    const pts=[V(x-.154,.73*h*dir,.44),V(x-.116,.43*h*dir,.76),V(x-.11,.14*dir,.79),
     V(x-.054,-depth*h*dir,.78),V(x+.077,-(depth+.04)*h*dir,.79),V(x+.112,.11*dir,.79),
     V(x+.105,.39*h*dir,.73),V(x+.148,.73*h*dir,.44)];
    // Sweep a folded sheet into the matrix and finish the cut edge.
    const curve=new T.CatmullRomCurve3(pts),vertices=[],faces=[];
    for(let j=0;j<=36;j++){
     const q=curve.getPoint(j/36);
     vertices.push(q.x,q.y,q.z,q.x,q.y,.18);
     if(j){const k=j*2;faces.push(k-2,k-1,k,k,k-1,k+1)}
    }
    const folds=new T.BufferGeometry();
    folds.setAttribute('position',new T.Float32BufferAttribute(vertices,3));folds.setIndex(faces);folds.computeVertexNormals();
    mesh(g,folds,'#ea6535');
    line(g,'#ff9446',.066,pts,false,36);
    line(g,'#ffdc84',.021,pts.map(q=>q.clone().add(V(-.012,.018,.055))),false,36);
   }
  }
  if(size>.6){
   const specks=[];
   for(let i=0;i<220;i++){
    const a=i*2.4,r=.975*Math.sqrt(rand());
    specks.push(V(1.74*r*Math.cos(a),.78*r*Math.sin(a),.235+.51*Math.sqrt(1-r*r)));
   }
   beads(g,chl?'#d2ee82':'#ff9764',specks,.012);
  }
  return g;
 }
 function nucleus(p,x,y,z,s){
  const n=tag(group(p,x,y,z),'Nucleus');n.scale.setScalar(s);
  wrap(n,glass('#bd9cfe',.35),1,1,.99,.5);
  egg(n,'#913d97',-.14,.1,0,.44);
  for(let j=0;j<4;j++)line(n,j%2?'#de91ca':'#8966bd',.029,Array.from({length:30},(_,i)=>{
   const t=i*.46+j;return V(.63*Math.cos(t),.52*Math.sin(t*1.4+j),.46*Math.cos(t*.7))}),false,100);
  beads(n,'#ebbded',Array.from({length:85},(_,i)=>{
   const u=(i+.5)/85*2-1,a=Math.sqrt(1-u*u);return V(a*Math.cos(i*2.4),u,a*Math.sin(i*2.4))}),.038);
 }
 const shapes={},labels={};let active='',yaw=0,pitch=0,dirty=true,clock=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function view(name,w,h,copy){
  const obj=group(root);obj.visible=false;
  const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>choose(name);$('modes').append(btn);
  shapes[name]={obj,w,h,btn};labels[name]=copy;return obj;
 }
 function caption(title,copy){$('name').textContent=title;$('caption').textContent=copy;$('reading').textContent=title+' · '+copy}
 function choose(name){
  if(!shapes[name])return;
  for(const [key,q] of Object.entries(shapes)){q.obj.visible=key===name;q.btn.setAttribute('aria-pressed',key===name)}
  active=name;yaw=0;pitch=0;dirty=true;$('label').hidden=true;
  caption(name,labels[name]);shapes[name].onEnter?.();
 }
 function control(label,min,max,val,step,fn){
  const l=document.createElement('label'),e=document.createElement('input'),out=document.createElement('output');
  e.type='range';e.min=min;e.max=max;e.step=step;e.value=val;e.setAttribute('aria-label',label);
  l.append(label,e,out);$('options').prepend(l);e.oninput=()=>{fn(+e.value,out);dirty=true};
  return e;
 }
 function animal(){
  const g=view('Animal cell',3.74,3.14,'Select the violet nucleus or an orange mitochondrion. The outer blue edge is the cell membrane.');
  wrap(g,glass('#6cdada',.09),3.4,2.81,2.36);
  wrap(g,glass('#609ee1',.065),3.31,2.74,2.3);
  nucleus(g,-.54,.28,.35,1.16);
  const spots=[];
  for(let j=0;j<6;j++){
   const a=1.25+j*.126,pts=[];
   for(let i=0;i<=42;i++){
    const t=1.05+i*.078+j*.057;
    const v=V(-.54+a*Math.cos(t),.28+a*.94*Math.sin(t),.06+.34*Math.sin(4*t+j*.5));
    pts.push(v);if(i%2===0)spots.push(v.clone().add(V(0,.03,.114)));
   }
   line(g,j%2?'#337ca6':'#308da4',.092,pts);
  }
  beads(g,'#ffd997',spots,.045);
  for(let j=0;j<5;j++)line(g,'#d88870',.077,[V(.42,-1.14-j*.12,.42),V(.95,-.92-j*.13,.61),V(1.42,-1.02-j*.15,.54),V(1.63,-.86-j*.15,.39)]);
  for(const args of [[1.38,.48,.74,.47,-.67],[.69,1.84,0,.37,.16],[-1.13,-1.83,.18,.41,-.2],[-2.55,-.38,.3,.34,1.18],[2.49,-.53,-.08,.32,.81],[-2.12,1.56,-.53,.32,.51]])
   organ(g,'Mitochondrion',...args);
  for(let i=0;i<18;i++){
   const t=i*2.4;egg(g,i%3?'#56cfb3':'#dfab79',2.63*Math.cos(t),2.14*Math.sin(t),rand()-.35,.058+.12*rand());
  }
  beads(g,'#99dcd3',Array.from({length:500},()=>{const a=rand()*tau,r=.52+.45*rand();return V(3.1*r*Math.cos(a),2.6*r*Math.sin(a),2*rand()-1)}),.022);
 }
 function plant(){
  const g=view('Leaf cell',3.72,2.93,'The large central vacuole pushes organelles toward the wall. Compare green chloroplasts with orange mitochondria.');
  const shape=new T.Shape();
  const pts=[[-3,-1.9],[-2.54,-2.42],[2.35,-2.42],[3.26,-1.69],[3.26,1.72],[2.51,2.44],[-2.35,2.44],[-3.19,1.65]];
  pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const wall=new T.ExtrudeGeometry(shape,{depth:1.75,bevelSize:.16,bevelThickness:.13,bevelSegments:5});
  mesh(g,wall,glass('#86d679',.11),0,0,-.98);
  for(const z of [-.92,.85])line(g,'#82b975',.09,pts.map(([x,y])=>V(x,y,z)),true,80);
  for(const [x,y] of pts)line(g,'#508461',.06,[V(x,y,-.92),V(x,y,.85)],false,5);
  wrap(g,glass('#61d8e8',.23),2.1,1.42,.96);
  nucleus(g,-2.12,.02,.36,.67);
  for(const args of [[-1.87,1.68,.24,.37,.37],[-.26,1.91,-.12,.41,.06],[1.64,1.71,.02,.41,-.27],[2.56,.31,.14,.37,1.42],[1.9,-1.66,.18,.44,.48],[.1,-1.92,0,.39,-.06],[-1.75,-1.71,.12,.38,-.3]])
   organ(g,'Chloroplast',...args);
  for(const args of [[-2.63,-.98,.6,.23,1.06],[2.56,-.78,.51,.23,-.24],[.67,1.36,.76,.23,.28],[-.87,-1.32,.45,.22,-.21]])
   organ(g,'Mitochondrion',...args);
 }
 function details(){
  if(id!=='energy')nucleus(view('Nucleus',1.4,1.26,'The nuclear envelope surrounds DNA. Purple strands suggest chromatin. The darker body is the nucleolus.'),0,0,0,1);
  organ(view('Mitochondrion',2.12,1.37,'Cutaway · Folds of the inner membrane are called cristae. Oxygen is used during cellular respiration.'),'Mitochondrion',0,0,0,1,-.22);
  if(id!=='animal')organ(view('Chloroplast',2.12,1.37,'Cutaway · Thylakoid discs form stacks called grana. The light reactions of photosynthesis take place in thylakoid membranes.'),'Chloroplast',0,0,0,1,.18);
 }
 function energy(){
  const name='Energy cycle',g=view(name,4.45,2.3,'Green chloroplast → orange mitochondrion. Photosynthesis supplies sugars and O₂. Respiration releases CO₂ and water. Light provides energy.');
  organ(g,'Chloroplast',-2.69,0,0,.79,.4);
  organ(g,'Mitochondrion',2.69,0,0,.79,-.4);
  const paths=[];
  for(const sign of [1,-1]){
   const color=sign===1?'#a6edaf':'#ffb378';
   const curve=new T.CatmullRomCurve3([V(-2.6*sign,.65*sign,0),V(-1.65*sign,1.2*sign,.1),V(0,1.55*sign,0),V(1.65*sign,1.2*sign,.1),V(2.6*sign,.65*sign,0)]);
   mesh(g,new T.TubeGeometry(curve,60,.023,8),color);
   const arrow=mesh(g,new T.ConeGeometry(.13,.36,16),color);arrow.position.copy(curve.getPoint(.81));arrow.quaternion.setFromUnitVectors(V(0,1,0),curve.getTangent(.81));
   for(let i=0;i<4;i++)paths.push({curve,o:egg(g,color,0,0,0,.085),offset:i/4});
  }
  shapes[name].onEnter=()=>{
   $('label').hidden=false;$('label').style.left='50%';$('label').style.top='50%';
   $('label').innerText='Sugars + O₂  →\n←  CO₂ + water';
  };
  labels[name]+=' Dots trace direction only.';
  shapes[name].animate=()=>{for(const a of paths)a.o.position.copy(a.curve.getPoint((clock*.14+a.offset)%1))};
 }
 function dna(){
  const pairs=strand(recipe.params.sequence),colors={A:'#f6c05d',T:'#de6088',G:'#7fddbf',C:'#7da6fa'};
  const g=view('Double helix',5.4,2.62,''),units=[];
  const detail=view('Base pair',1.58,1.08,'');
  const halves=[];
  for(const side of [-1,1]){
   egg(detail,side<0?'#37c6d5':'#daa470',side*1.16,0,0,.215);
   halves.push(egg(detail,'#ffffff',side*.64,0,0,.45,.215,.215));
  }
  const ties=[-.085,0,.085].map(y=>line(detail,'#eedfa4',.018,[V(-.24,y,0),V(.24,y,0)],false,4));
  const names={A:'Adenine',T:'Thymine',C:'Cytosine',G:'Guanine'};
  const point=(i,s)=>V((i-(pairs.length-1)/2)*.336,Math.cos(i*tau/10.5+s),Math.sin(i*tau/10.5+s));
  for(const s of [0,2.47]){
   const c=s?'#daa470':'#37c6d5';
   line(g,c,.106,Array.from({length:pairs.length*3-2},(_,i)=>point(i/3,s)),false,420);
   for(let i=0;i<pairs.length;i++)egg(g,c,...point(i,s).toArray(),.148);
  }
  for(const [i,p] of pairs.entries()){
   const a=point(i,0),b=point(i,2.47),mid=a.clone().lerp(b,.5);
   const grp=group(g);grp.userData.index=i;
   line(grp,colors[p.base],.088,[a,mid],false,3);
   line(grp,colors[p.partner],.088,[mid,b],false,3);
   units.push({a,b,mid});
  }
  const marker=mesh(g,new T.TorusGeometry(1.14,.022,9,80),'#fff3bf');marker.rotation.y=pi/2;
  const slider=control('Pair',1,pairs.length,13,1,(k,o)=>{
   o.value=k;const p=pairs[k-1];marker.position.x=units[k-1].mid.x;
   if(active==='Base pair'){
    halves[0].material=mat(colors[p.base]);halves[1].material=mat(colors[p.partner]);
    ties[1].visible='GC'.includes(p.base);
    caption('Pair '+k+' · '+p.base+' ↔ '+p.partner,names[p.base]+' and '+names[p.partner]+' · '+(ties[1].visible?'Three':'Two')+' hydrogen bonds in the standard pair. Shapes are symbolic.');
    return;
   }
   caption('Pair '+k+' · '+p.base+' ↔ '+p.partner,'Right-handed schematic · 10.5 pairs per turn. Select another rung and compare its letters. The two paths in Mirror currents test geometry alone.');
  });
  shapes['Base pair'].onEnter=shapes['Double helix'].onEnter=slider.oninput;
  shapes['Double helix'].select=i=>{slider.value=i+1;slider.oninput()};
  g.rotation.z=.25;
 }
 function leaf(){
  const g=view('Stomatal pore',3.3,2.45,'');
  const guards=[];
  for(const sign of [-1,1]){
   const c=group(g);guards.push(c);
   const path=Array.from({length:40},(_,i)=>{const t=(i/39-.5)*pi;return V(sign*(.53+.16*Math.cos(t)),1.55*Math.sin(t),0)});
   line(c,'#61ba71',.56,path,false,54);
   for(const j of [0,39])egg(c,'#61ba71',...path[j].toArray(),.56);
   for(let j=0;j<7;j++)egg(c,'#326d46',sign*(.73+.1*Math.sin(j*2)),(j-3)*.47,.53,.12,.17,.07);
  }
  const arrows=[];
  for(let i=0;i<4;i++){
   const arrow=group(g);
   mesh(arrow,new T.CylinderGeometry(.035,.035,.68,8),'#89f7ee').rotation.z=pi/2;
   mesh(arrow,new T.ConeGeometry(.13,.27,12),'#89f7ee',.44,0,0).rotation.z=-pi/2;
   arrows.push(arrow);
  }
  const area=control('Open area',0,100,50,5,update);
  const inside=control('Inside CO₂',0,2,.5,.1,update);
  function update(){
   const a=+area.value/100,b=+inside.value,rate=leafTransfer(a,b);
   area.nextSibling.value=area.value+'%';inside.nextSibling.value=b.toFixed(1)+'×';
   guards.forEach((o,i)=>{o.position.x=(i?1:-1)*(.7*a-.13)});
   arrows.forEach((o,i)=>{o.visible=rate!==0;o.position.set(0,(i-1.5)*.67,.18);o.rotation.y=rate>0?pi/2:-pi/2;o.scale.set(.55+.6*Math.abs(rate),a,.9)});
   caption('CO₂ transfer · '+Number(rate.toFixed(3))+' units '+(rate>0?'inward':rate<0?'outward':'net'),
    'Outside CO₂ = 1. Inside = '+b+'. Open area = '+area.value+'%. Rate = open fraction × (1 − inside). Fixed path and diffusivity. View the pore from the side to check direction.');
  }
  shapes['Stomatal pore'].onEnter=()=>{yaw=.72;update()};
 }
 if(id==='animal'){animal();details()}
 if(id==='plant'){plant();details()}
 if(id==='energy'){energy();details()}
 if(id==='dna')dna();
 if(id==='leaf')leaf();
 let drag;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
  if(!drag)return;
  yaw=drag[2]+(e.clientX-drag[0])*.011;pitch=drag[3]+(e.clientY-drag[1])*.011;dirty=true;
 };
 canvas.onpointerup=e=>{
  if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5)return;
  const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);
  for(const hit of ray.intersectObject(shapes[active].obj,true)){
   for(let o=hit.object;o;o=o.parent){
    if(o.userData.focus){choose(o.userData.focus);return}
    if(o.userData.index!==undefined){shapes[active].select(o.userData.index);return}
   }
  }
 };
 canvas.onlostpointercapture=()=>drag=null;
 $('turn').onclick=()=>{yaw+=pi/4;dirty=true};
 $('play').onclick=()=>{paused=!paused;$('play').textContent=paused?'Play':'Pause'};
 $('play').textContent=paused?'Play':'Pause';
 let last=0;window.onresize=()=>dirty=true;
 choose(Object.keys(shapes)[0]);
 renderer.setAnimationLoop(now=>{
  if(!paused&&!drag){clock+=Math.min(80,now-last)*.001;dirty=true}
  last=now;if(!dirty)return;dirty=false;
  const a=shapes[active],w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dp=renderer.getPixelRatio();
  if(canvas.width!==Math.floor(w*dp)||canvas.height!==Math.floor(h*dp))renderer.setSize(w,h,false);
  const e=Math.max(a.h,a.w*h/w);
  camera.left=-e*w/h;camera.right=-camera.left;camera.top=e;camera.bottom=-e;camera.updateProjectionMatrix();
  const spin=yaw+.27*Math.sin(clock*.41);
  if(active==='Energy cycle'){
   $('label').innerText=Math.cos(spin)>=0?'Sugars + O₂  →\n←  CO₂ + water':'←  Sugars + O₂\nCO₂ + water  →';
   $('label').hidden=Math.abs(Math.cos(spin))<.67||Math.cos(pitch)<.65;
  }
  if(id==='dna')root.rotation.set(spin,pitch,0);
  else root.rotation.set(pitch+.13*Math.sin(clock*.65),spin,0);
  a.animate?.();renderer.render(scene,camera);
 });
}
