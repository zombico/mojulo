import * as T from '../../../../public/vendor/three/three.module.min.js';
import {formBrush} from '../../../../lib/graph/effects/rbrush-form.js';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas');
if(!canvas.getContext('webgl2'))$('hint').textContent='WebGL 2 is required for the 3D view. Next study opens the 2D diagram.';
else render();
function render(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,4,-4,.1,60);
 cam.position.z=13;
 const group=new T.Group(),cluster=new T.Group(),cut=new T.Group();
 scene.add(group);group.add(cluster,cut);
 const pi=Math.PI,tau=2*pi,v=(...p)=>new T.Vector3(...p);
 function mesh(parent,g,m){
  const obj=new T.Mesh(g,m);parent.add(obj);return obj;
 }
 const gloss=(color,roughness=.4)=>new T.MeshStandardMaterial({color,roughness});
 const vessel=gloss(0xc32447,.29),small=gloss(0xa41e42,.33),airway=gloss(0xf3b58c),edge=gloss(0xffd5b7);
 const brush=formBrush({load:'tissue',turns:.08,seed:42,pressure:.054});
 function tube(parent,points,r,m,relief=false){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(22,points.length*2),r,relief?64:8,false);
  if(relief){
   const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++){
    const t=uv.getX(i),a=tau*uv.getY(i),s=brush(Math.cos(a),Math.sin(a),t)+.044*Math.sin(43*t);
    p.setXYZ(i,p.getX(i)+r*s*n.getX(i),p.getY(i)+r*s*n.getY(i),p.getZ(i)+r*s*n.getZ(i));
   }
   g.computeVertexNormals();
  }
  return mesh(parent,g,m);
 }
 const sacMat=new T.ShaderMaterial({transparent:true,side:T.FrontSide,vertexShader:`
 varying vec3 N,P;
 void main(){N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 N,P;
 void main(){
  vec3 n=normalize(N);
  float edge=pow(1.-max(0.,n.z),1.8);
  float lit=.5+.5*dot(n,normalize(vec3(-.6,.8,.3)));
  float grain=fract(sin(dot(floor(P*125.),vec3(12.9898,78.233,37.719)))*43758.545);
  vec3 c=mix(vec3(.35,.055,.15),vec3(1.,.62,.53),lit)+edge*vec3(.48,.46,.27);
  c+=pow(max(0.,dot(n,normalize(vec3(-.35,.52,.8)))),18.)*.33+grain*.047;
  gl_FragColor=vec4(c,.86+.14*edge);
 }`});
 function sac(parent,center,r,open=false,seed=0){
  const g=new T.Group();parent.add(g);g.position.copy(center);g.scale.setScalar(r);
  const start=open?.96:0;
  const wall=new T.SphereGeometry(1,80,52,0,tau,start,pi-start);wall.rotateX(pi/2);
  mesh(g,wall,sacMat);
  if(open){
   const inner=new T.MeshStandardMaterial({color:0x9d4d5e,side:T.BackSide,roughness:.75});
   const lining=mesh(g,wall,inner);lining.scale.setScalar(.936);
   const rim=mesh(g,new T.TorusGeometry(.968*Math.sin(start),.038,16,96),edge);
   rim.position.z=.968*Math.cos(start);
   const ring=mesh(g,new T.RingGeometry(.936*Math.sin(start),Math.sin(start),96),edge);
   ring.position.z=Math.cos(start);
   const seedPoints=[];
   for(let i=0;i<110;i++){
    const a=i*2.4,s=.78*Math.sqrt((i+.5)/110);
    seedPoints.push(s*Math.cos(a),s*Math.sin(a),.28*Math.sin(i*1.31));
   }
   const pts=new T.BufferGeometry();pts.setAttribute('position',new T.Float32BufferAttribute(seedPoints,3));
   g.add(new T.Points(pts,new T.PointsMaterial({color:0x95fbff,size:.032,transparent:true,opacity:.78})));
  }
  // The dual of a perturbed icosphere gives three-way junctions without pole singularities.
  // Batch the short curved segments into one draw per sac.
  const lattice=new T.IcosahedronGeometry(1,3),verts=lattice.attributes.position;
  const edges=new Map(),points=[],indices=[],normals=[];
  const key=p=>p.toArray().map(a=>Math.round(a*1e5)).join(',');
  const wobble=(p,k)=>Math.sin(p.x*23+p.y*36+p.z*48+k+seed);
  function segment(a,b){
   const limit=Math.cos(start);
   if(a.z>limit&&b.z>limit)return;
   if(a.z>limit||b.z>limit){
    const high=a.z>limit?a:b,low=high===a?b:a;
    high.lerp(low,(high.z-limit)/(high.z-low.z)).normalize();
   }
   if(a.distanceTo(b)<.012)return;
   const mid=a.clone().lerp(b,.5).normalize();
   const perp=v().crossVectors(a,b).normalize();
   const bend=wobble(mid,7)*.039;
   const width=.016+.008*wobble(mid,2);
   const off=points.length/3,sides=6;
   for(let j=0;j<=5;j++){
    const t=j/5;
    const radial=a.clone().lerp(b,t).addScaledVector(perp,bend*Math.sin(pi*t)).normalize();
    const tangent=b.clone().sub(a).addScaledVector(perp,pi*bend*Math.cos(pi*t));
    const across=v().crossVectors(radial,tangent).normalize();
    const r=width*(1+.34*Math.pow(2*t-1,4));
    for(let k=0;k<sides;k++){
     const theta=tau*k/sides;
     const n=radial.clone().multiplyScalar(Math.cos(theta)).addScaledVector(across,Math.sin(theta));
     points.push(...radial.clone().multiplyScalar(1.008).addScaledVector(n,r).toArray());
     normals.push(...n.toArray());
     const u=off+j*sides+k,w=off+j*sides+(k+1)%sides;
     if(j)indices.push(u-sides,u,w,w,w-sides,u-sides);
    }
   }
  }
  for(let i=0;i<verts.count;i+=3){
   const tri=[0,1,2].map(k=>v().fromBufferAttribute(verts,i+k));
   const center=tri.reduce((sum,p)=>sum.add(p),v()).normalize();
   center.addScaledVector(tri[0].clone().sub(tri[1]),.21*wobble(center,1));
   center.addScaledVector(tri[1].clone().sub(tri[2]),.2*wobble(center,3)).normalize();
   for(let k=0;k<3;k++){
    const id=[key(tri[k]),key(tri[(k+1)%3])].sort().join('|');
    if(edges.has(id))segment(edges.get(id).clone(),center.clone());
    else edges.set(id,center);
   }
  }
  lattice.dispose();
  const net=new T.BufferGeometry();
  net.setAttribute('position',new T.Float32BufferAttribute(points,3));
  net.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  net.setIndex(indices);mesh(g,net,small);
  if(!open)g.rotation.set(.47+seed,.47-seed,.28);
 }
 const sacs=[[-1.65,.53,-.6,.91],[1.55,.58,-.48,.96],[-1.67,-1.04,.13,.94],[1.61,-1.1,.13,.9],[-.79,-1.83,-.87,.91],[.72,-1.82,-.84,.94],[0,.21,-1.05,1.03],[0,-.55,.98,1.27]];
 const trunk=[v(-.63,4.1,-.86),v(-.3,2.52,-.53),v(-.12,1.83,-.49),v(0,1.31,-.42)];
 tube(cluster,trunk,.39,airway,true);
 tube(cluster,trunk.map(p=>p.clone().add(v(.37,0,.16))),.109,vessel);
 sacs.forEach(([x,y,z,r],i)=>{
  const s=Math.sign(x)||1;
  const path=[trunk.at(-1),v(x*.55,.97,-.4),v(x*.84,(y+1.1)*.6,z*.56),v(x,y,z)];
  tube(cluster,path,.196,airway,true);
  tube(cluster,[v(.37,1.31,-.26),v(.67*s,1.29,.02),v(x-.18*s,y+r*.89,z+r*.36),v(x,y+r,z)],.062,vessel);
  sac(cluster,v(x,y,z),r,false,i*.89);
 });
 sac(cut,v(0,0,0),1,true);
 scene.add(new T.HemisphereLight(0xffeadb,0x824163,1.35));
 for(const [x,y,z,color,power] of [[-4,6,4,0xffe5da,2.1],[3,1,-3,0xff9c84,3.5],[1,-3,3,0xd192ba,.7]]){
  const lamp=new T.DirectionalLight(color,power);lamp.position.set(x,y,z);scene.add(lamp);
 }
 let open=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,angle=0,drag,clock=0,last=0,dirty=true;
 function change(value){
  open=value;angle=open?-.58:0;dirty=true;cluster.visible=!open;cut.visible=open;
  $('cluster').setAttribute('aria-pressed',!open);$('cut').setAttribute('aria-pressed',open);
  $('tissue').textContent=open?'Cut rim':'Airway';
  $('hint').textContent=open?'The dots mark air inside. Blood stays in vessels outside the wall.':'Drag to rotate. Open the central sac to see inside.';
 }
 $('cluster').onclick=()=>change(false);$('cut').onclick=()=>change(true);
 $('turn').onclick=()=>{angle+=pi/6;dirty=true};
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Play':'Pause'};
 $('pause').textContent=paused?'Play':'Pause';
 canvas.onpointerdown=e=>{drag=[e.clientX,angle];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag){angle=drag[1]+(e.clientX-drag[0])*5/canvas.clientWidth;dirty=true}};
 canvas.onlostpointercapture=()=>drag=null;
 change(false);
 window.onresize=()=>dirty=true;
 renderer.setAnimationLoop(now=>{
  if(!paused&&!drag){clock+=Math.min(100,now-last)*.001;dirty=true}
  last=now;if(!dirty)return;dirty=false;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const extent=Math.max(open?1.56:3.86,(open?1.22:3.05)*h/w);
  cam.left=-extent*w/h;cam.right=-cam.left;cam.top=extent;cam.bottom=-extent;cam.updateProjectionMatrix();
  group.rotation.y=angle+.19*Math.sin(clock*.48);
  group.scale.setScalar(1+.018*Math.sin(1.4*clock));
  renderer.render(scene,cam);
 });
}
