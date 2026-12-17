import * as T from '../../../public/vendor/three/three.module.min.js';
import {mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {taijiOrbit,taijiRate} from '../../../lib/graph/effects/taiji-field.js';
import {formBrush} from '../../../lib/graph/effects/rbrush-form.js';

const {branches,seed}=window.oakStudy, $=id=>document.getElementById(id);
$('seed').textContent='Mojulo   /   Tree atelier   ·   Seed '+seed;
const main=document.querySelector('main'), cards=[...main.querySelectorAll('article')];
const renderer=new T.WebGLRenderer({canvas:main.querySelector('canvas'),alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
renderer.setScissorTest(true);
const V=T.Vector3, TAU=Math.PI*2, up=new V(0,0,1);
const camera=new T.OrthographicCamera(-5,5,5,-5,.01,80);
camera.up.copy(up);
let angle=0,hand=1,mode='whole',orbit=false,leaves=true,solo=-1,dirty=true,time=0;
const clock={value:0},wind={value:1};
const smooth=x=>Math.min(1,Math.max(0,x));
const pos=new Map([[0,new V()]]);
for(const [,,,nodes] of branches)for(const [id,x,y,z] of nodes)pos.set(id,new V(x,y,z));

// Apply one spatial warp to every shared junction, before computing any rings.
function twist(p) {
  const {x,y,z}=p,r=Math.hypot(x,y);
  const phase=taijiRate(hand*.82,r/5,.48,.53,.36)*z/6;
  const [a,b]=taijiOrbit(x,y,phase);
  const bend=smooth(z/2);
  return new V(a*1.13+hand*bend*.4*Math.sin(z*1.33),b*1.13+bend*.28*Math.cos(z*1.6),
    z*.86+.2*Math.sin(1.8*a+.8*z)*Math.min(1,r));
}
function buffer(){
  const points=[],colors=[],index=[];
  return {vertex(v,c){points.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);return points.length/3-1;},
    tri(a,b,c){index.push(a,b,c);},
    mesh(mat){const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(index);g.computeVertexNormals();return new T.Mesh(g,mat);}};
}
function limb(buf,points,radii,axis,detail,root=false){
  const radius=radii[0], heavy=detail && radius>.043;
  const sides=heavy?(radius>.27?112:radius>.125?54:26):radius>.07?14:radius>.025?8:5;
  const curve=new T.CatmullRomCurve3(points);
  const count=Math.max(points.length-1,heavy?Math.ceil(curve.getLength()*(radius>.17?18:10)):0);
  const grain=heavy && formBrush({load:'wood',hand,seed:axis+seed,turns:.15,pressure:.21,variation:.87});
  let right,last=0;
  const hue=new T.Color(detail?0x88603e:0x866a50);
  for(let i=0;i<=count;i++){
    const t=i/count, q=t*(points.length-1), j=Math.min(Math.floor(q),points.length-2);
    const center=curve.getPoint(t),dir=curve.getTangent(t);
    if(!right)right=new V().crossVectors(dir,Math.abs(dir.z)<.9?up:new V(1,0,0)).normalize();
    right.addScaledVector(dir,-dir.dot(right)).normalize();
    const side=new V().crossVectors(dir,right), base=radii[j]+(radii[j+1]-radii[j])*(q-j);
    const collar=detail?(axis===0?.48*Math.exp(-center.z*1.65):.42*Math.exp(-q*.97)):0;
    const radial=base*(detail?1.15+collar:1)*(i===count&&!root?.85:1);
    const startAngle=axis*.73;
    let start;
    for(let k=0;k<sides;k++){
      const a=TAU*k/sides, x=Math.cos(a),y=Math.sin(a);
      const sample=grain?grain(x,y,.12+.76*t):0;
      const flute=heavy?.075*Math.sin(6*a+startAngle-hand*4*t+Math.sin(4*t))+.035*Math.sin(11*a+6*t):0;
      const rad=radial*(1+sample+flute);
      const p=center.clone().addScaledVector(right,rad*x).addScaledVector(side,rad*y);
      if(axis===0)p.z=Math.max(0,p.z);
      const c=hue.clone().multiplyScalar((.63+.36*smooth(center.z/3))*Math.max(.26,1+sample*4+flute*1.8));
      if(heavy){
        const moss=smooth(.68-center.z*.48+.32*Math.cos(a*4+t*19)+.16*Math.sin(a*18-t*8));
        c.lerp(new T.Color(0x626734),.72*moss);
      }
      const id=buf.vertex(p,c);
      if(!k)start=id;
    }
    if(i)for(let k=0;k<sides;k++){
      const l=(k+1)%sides;
      buf.tri(last+k,last+l,start+k);buf.tri(last+l,start+l,start+k);
    }
    last=start;
  }
  for(let k=1;k<sides-1;k++)buf.tri(last,last+k,last+k+1);
}
function roots(buf,map) {
  const trunk=[map.get(0),...branches.find(row=>row[0]===0)[3].map(([id])=>map.get(id))];
  const rand=mulberry32(seed+46);
  for(let i=0;i<11;i++){
    const a=i*TAU/11+rand()*.35,L=1.55+rand()*1.48;
    const path=[],rs=[];
    const foot=trunk[2+i%3];
    for(let j=0;j<=10;j++){
      const t=j/10,b=a+hand*.26*Math.sin(t*4+i),r=t*L;
      path.push(foot.clone().multiplyScalar(Math.exp(-5*t)).add(new V(r*Math.cos(b),r*Math.sin(b),.025*Math.sin(11*t+i)-t*.12)));
      rs.push(.23*Math.pow(1-t,1.7)+.012);
    }
    limb(buf,path,rs,10300+i,true,true);
    const p=path[4], dir=new V(Math.cos(a+.72),Math.sin(a+.72),0);
    limb(buf,[p,p.clone().addScaledVector(dir,.34),p.clone().addScaledVector(dir,1.07).setZ(-.08)],[.095,.061,.008],10400+i,true,true);
  }
}
renderer.localClippingEnabled=true;
const wood=new T.MeshStandardMaterial({clippingPlanes:[new T.Plane(up,0)],vertexColors:true,roughness:1,side:T.DoubleSide});
function crown(map){
  const rand=mulberry32(seed),buf=buffer();
  for(const [,,,nodes] of branches)for(const [id,,,,,leaf] of nodes){
    if(!leaf)continue;
    const p=map.get(id);
    const tone=new T.Color().setHSL(.193+rand()*.054,.47+rand()*.22,.19+rand()*.16);
    for(let i=0;i<42;i++){
      const a=rand()*TAU,l=Math.sqrt(rand())*.54;
      const o=p.clone().add(new V(l*Math.cos(a),l*Math.sin(a),(.5-rand())*.53));
      const len=.115+.185*rand(),along=new V(Math.cos(a),Math.sin(a),rand()-.35).multiplyScalar(len);
      const across=new V(-Math.sin(a),Math.cos(a),rand()-.5).multiplyScalar(len*.43);
      const mid=o.clone().addScaledVector(along,.52);
      const color=tone.clone().multiplyScalar(.37+.67*rand()+.36*smooth((o.z-2)/4));
      if(i%9===0)color.lerp(new T.Color(0xc1a043),.42);
      const n=buf.vertex(o,color);
      buf.vertex(mid.clone().add(across),color);buf.vertex(mid.clone().addScaledVector(across,-1),color);
      buf.vertex(o.clone().add(along),color.clone().multiplyScalar(1.3));buf.vertex(mid.setZ(mid.z+.03),color);
      buf.tri(n,n+4,n+1);buf.tri(n,n+2,n+4);buf.tri(n+1,n+4,n+3);buf.tri(n+4,n+2,n+3);
    }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{oakTime:clock,oakWind:wind});
    s.vertexShader='uniform float oakTime, oakWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float gust=sin(1.65*oakTime-position.x*.96+position.y*.45);
      transformed.x+=oakWind*(.016*position.z*gust+.018*sin(6.*oakTime+9.*position.y));
      transformed.z+=oakWind*.03*sin(position.x*3.+oakTime*3.4);
    `);
  };
  return buf.mesh(mat);
}
function shadow() {
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#251b10cf');g.addColorStop(.28,'#53452c52');g.addColorStop(1,'#594f3600');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  return new T.Mesh(new T.PlaneGeometry(6,5),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
}
const scenes=cards.map(()=>{
  const s=new T.Scene(), sun=new T.DirectionalLight(0xffefd6,2.25);
  sun.position.set(-5,-4,7);s.add(sun,new T.HemisphereLight(0xfff7ea,0xdbcdb9,1.68),shadow());
  return s;
});
let canopy,bounds;
function rebuild(){
  const bent=new Map([...pos].map(([id,p])=>[id,twist(p)]));
  bounds=[...pos.values(),...bent.values()];
  for(let stage=0;stage<4;stage++){
    const map=stage?bent:pos,buf=buffer(), scene=scenes[stage];
    for(const object of [...scene.children])if(object.name==='oak'){
      scene.remove(object);object.geometry.dispose();if(object.material!==wood)object.material.dispose();
    }
    for(const [axis,,parent,nodes] of branches) {
      const pts=[map.get(parent),...nodes.map(([id])=>map.get(id))];
      const radii=[nodes[0][4],...nodes.map(n=>n[4])];
      limb(buf,pts,radii,axis,stage>=2);
    }
    if(stage===3){
      roots(buf,map);canopy=crown(map);canopy.name='oak';scene.add(canopy);
    }
    const tree=buf.mesh(wood);tree.name='oak';scene.add(tree);
  }
  dirty=true;
}
function draw(){
  const w=main.clientWidth,h=main.clientHeight;
  const rect=main.getBoundingClientRect();
  if(renderer.domElement.clientWidth!==w || renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio()) || renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))
    renderer.setSize(w,h,false);
  renderer.setScissor(0,0,w,h);renderer.clear();
  const target=mode==='whole'?new V(0,0,3.25):mode==='fork'?new V(0,0,1.64):new V(0,0,.61);
  let width=0;
  if(mode==='whole'){
    const right=new V(Math.cos(angle),Math.sin(angle),0);
    let l=0,r=0;
    for(const p of bounds){
      const q=p.dot(right);
      l=Math.min(l,q);r=Math.max(r,q);
    }
    target.addScaledVector(right,(l+r)*.5);
    width=r-l+2.5;
  }
  const tilt=mode==='base'?.33:mode==='fork'?.085:.145;
  camera.position.copy(target).add(new V(22*Math.sin(angle),-22*Math.cos(angle),22*tilt));
  camera.lookAt(target);canopy.visible=leaves;
  cards.forEach((card,i)=>{
    if(card.hidden)return;
    const r=card.querySelector('.art').getBoundingClientRect();
    const x=Math.round(r.left-rect.left),y=Math.round(rect.bottom-r.bottom),rw=Math.round(r.width),rh=Math.round(r.height);
    const aspect=rw/rh,span=mode==='whole'?Math.max(8.5*aspect,width):mode==='fork'?Math.max(3.3*aspect,3.9):Math.max(2.35*aspect,4);
    camera.left=-span/2;camera.right=span/2;camera.top=span/(2*aspect);camera.bottom=-camera.top;camera.updateProjectionMatrix();
    renderer.setViewport(x,y,rw,rh);renderer.setScissor(x,y,rw,rh);renderer.render(scenes[i],camera);
  });
  dirty=false;
}
function toggle(id,v){$(id).setAttribute('aria-pressed',v);}
function view(v) {mode=v;for(const key of ['whole','fork','base'])toggle(key,mode===key);dirty=true;}
for(const key of ['whole','fork','base'])$(key).onclick=()=>view(key);
function select(i){solo=i;cards.forEach((c,j)=>c.hidden=i!==-1 && i!==j);main.classList.toggle('solo',i!==-1);$('back').hidden=i===-1;dirty=true;}
$('back').onclick=()=>select(-1);
$('hand').onclick=()=>{hand*=-1;toggle('hand',hand<0);rebuild();};
$('turn').onclick=()=>{orbit=!orbit;toggle('turn',orbit);dirty=true;};
$('foliage').onclick=()=>{leaves=!leaves;$('foliage').textContent=leaves?'Hide leaves':'Show leaves';dirty=true;};
$('wind').oninput=e=>{wind.value=+e.target.value;dirty=true;};
$('reset').onclick=()=>{
  if(hand<0)$('hand').click();
  if(!leaves)$('foliage').click();
  if(orbit)$('turn').click();
  $('wind').value=wind.value=1;angle=0;view('whole');select(-1);
};
let drag;
main.onpointerdown=e=>{drag={x:e.clientX,start:angle,card:cards.indexOf(e.target.closest('article'))};main.setPointerCapture(e.pointerId);};
main.onpointermove=e=>{if(!drag)return;angle=drag.start+(e.clientX-drag.x)*.012;dirty=true;};
main.onpointerup=e=>{if(drag && Math.abs(e.clientX-drag.x)<4)select(solo<0?drag.card:-1);drag=null;};
main.onpointercancel=()=>drag=null;
window.onresize=()=>dirty=true;
rebuild();
function frame(ms){
  const dt=Math.min(.1,(ms-time)/1000);time=ms;
  clock.value=ms/1000;
  if(orbit)angle+=dt*.28;
  if(dirty||orbit||(leaves&&wind.value&&(solo===3||solo===-1)))draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
