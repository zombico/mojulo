// Scene coordinates are right, up, back. The controller uses forward, left, up.
const $=id=>document.getElementById(id), canvas=$('view');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const scene=new T.Scene(), camera=new T.PerspectiveCamera(46,1,.045,160);
const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos, clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const vec=(...a)=>new T.Vector3(...a);
let seed=18375;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(random()*a.length)];
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
const mats=new Map(),geos=new Map();
function material(color){
 if(color.isMaterial)return color;
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.84,side:T.DoubleSide}));
 return mats.get(color);
}
const unlit=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
const gold=0xd0a153, brass=0x86522c, wood=0x4c2423, black=0x111621, red=0xa02e1c;
function mesh(parent,geometry,m,x,y,z) {
 const o=new T.Mesh(geometry,material(m));o.position.set(x,y,z);parent.add(o);return o;
}
function geo(key,f){if(!geos.has(key))geos.set(key,f());return geos.get(key)}
function box(p,c,x,y,z,w,h,d){
 const o=mesh(p,geo('box',()=>new T.BoxGeometry()),c,x,y,z);o.scale.set(w,h,d);return o;
}
function tube(p,c,x,y,z,top,bottom,h,n=12){
 return mesh(p,geo([top,bottom,h,n].join(),()=>new T.CylinderGeometry(top,bottom,h,n)),c,x,y,z);
}
function oval(p,c,x,y,z,w,h,d,n=1){
 const o=mesh(p,geo('oval'+n,()=>new T.IcosahedronGeometry(1,n)),c,x,y,z);o.scale.set(w,h,d);return o;
}
const up=vec(0,1,0);
function beam(p,c,a,b,r,s=r,n=8){
 const d=vec(...b).sub(vec(...a)), m=vec(...a).addScaledVector(d,.5);
 const o=tube(p,c,m.x,m.y,m.z,s,r,d.length(),n);
 o.quaternion.setFromUnitVectors(up,d.normalize());return o;
}
// Bake the static parts into vertex-coloured meshes in their parent's space.
const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function batch(g){
 const positions=[], normals=[], colors=[], v=vec(), normal=new T.Matrix3();
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert();
 const remove=[];
 g.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
   const m=inv.clone().multiply(o.matrixWorld), a=o.geometry.attributes, idx=o.geometry.index;
   normal.getNormalMatrix(m);
   const c=o.material.color;
   for(let i=0;i<(idx?idx.count:a.position.count);i++){
     const j=idx?idx.getX(i):i;
     v.fromBufferAttribute(a.position,j).applyMatrix4(m);positions.push(v.x,v.y,v.z);
     v.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize();normals.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
   }
   remove.push(o);
 });
 remove.forEach(o=>o.removeFromParent());
 const b=new T.BufferGeometry();
 for(const [k,a] of Object.entries({position:positions,normal:normals,color:colors}))b.setAttribute(k,new T.Float32BufferAttribute(a,3));
 return mesh(g,b,paint,0,0,0);
}
function flatGeo(p,verts,colors,lit=false){
 const b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(verts,3));b.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 if(lit)b.computeVertexNormals();
 return mesh(p,b,lit?paint:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0);
}
function triangle(v,c,a,b,d,tint){
 v.push(...a,...b,...d);const col=new T.Color(tint);for(let j=0;j<3;j++)c.push(col.r,col.g,col.b);
}
function texture(draw,n=128) {
 const el=document.createElement('canvas');el.width=el.height=n;
 draw(el.getContext('2d'),n);const m=new T.CanvasTexture(el);m.colorSpace=T.SRGBColorSpace;return m;
}
const halo=texture((q,n)=>{
 const g=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
 for(const [s,a] of [[0,1],[.16,.62],[.42,.21],[.76,.05],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')');
 q.fillStyle=g;q.fillRect(0,0,n,n);
});
function glow(p,x,y,z,c,r,a=1){
 const o=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,opacity:a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 o.position.set(x,y,z);o.scale.setScalar(r);p.add(o);return o;
}
function pool(p,c,x,y,z,w,d,a,add=false){
 const o=mesh(p,geo('floor',()=>new T.PlaneGeometry()),new T.MeshBasicMaterial({map:halo,color:c,opacity:a,transparent:true,depthWrite:false,
 blending:add?T.AdditiveBlending:T.NormalBlending}),x,y,z);o.rotation.x=-pi/2;o.scale.set(w,d,1);return o;
}
scene.fog=new T.FogExp2(0x5e7e96,.036);
scene.add(new T.HemisphereLight(0xe3eaff,0x697695,1.63));
const rim=new T.DirectionalLight(0xffc482,3.36);rim.position.set(-5,6,-5);scene.add(rim);
const fill=new T.DirectionalLight(0x9dbbf0,1.25);fill.position.set(7,3,2);scene.add(fill);
const sky=new T.Mesh(new T.SphereGeometry(110,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(dir);float h=max(d.y,0.);float r=length(d-normalize(vec3(-1,.162,-.31)));
 vec3 base=mix(vec3(.86,.56,.35),vec3(.12,.31,.46),smoothstep(.0,.19,h));
 base=mix(base,vec3(.011,.045,.12),smoothstep(.13,.47,h));
 vec2 p=vec2(d.x-d.z,h*7.)*7.;
 float cloud=noise(p)*.6+noise(p*2.1)*.26+noise(p*5.)*.14;
 base+=vec3(.50,.35,.27)*smoothstep(.48,.75,cloud)*exp(-h*4.);
 base+=vec3(1.,.71,.37)*(.48*exp(-r*9.)+.42*exp(-r*20.));
 base=mix(base,vec3(1.,.93,.73),1.-smoothstep(.036,.037,r));
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 }`
}));scene.add(sky);
const garden=group(scene,0,0,-.7), props=group(garden);garden.rotation.y=1.17;
// Bluestone pavers, water seams and a brass duelling circle.
const stone=texture((q,n)=>{
 q.fillStyle='#364253';q.fillRect(0,0,n,n);
 for(let i=0;i<4200;i++){
  q.globalAlpha=random()*.17;q.fillStyle=pick(['#a1b5bd','#19252e','#13222a']);
  q.fillRect(random()*n,random()*n,random()*18,random()*2);
 }
 q.globalAlpha=1;
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){
  const x=i*64,y=j*64;
  q.fillStyle='rgba(22,33,49,'+random()*.37+')';q.fillRect(x,y,64,64);
  q.strokeStyle='#152331';q.lineWidth=1;q.strokeRect(x,y,64,64);
  q.strokeStyle='#637182';q.lineWidth=.65;q.beginPath();q.moveTo(x+1,y+64);q.lineTo(x+1,y+1);q.lineTo(x+63,y+1);q.stroke();
 }
},1024);stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.repeat.set(2,2);stone.anisotropy=4;
const ground=mesh(garden,new T.PlaneGeometry(32,32),new T.MeshStandardMaterial({map:stone,roughness:.78}),0,-.006,0);ground.rotation.x=-pi/2;
for(const [r,w] of [[2.85,.02],[2.94,.04],[5.1,.016],[5.18,.026],[.78,.016]]){
 const o=mesh(garden,new T.RingGeometry(r,r+w,112),0xa28153,0,.001,0);o.rotation.x=-pi/2;
}
for(let i=0;i<32;i++){
 const g=group(props);g.rotation.y=i*pi/16;
 box(g,gold,0,.002,2.89,.027,.005,i%4?.12:.33);
 if(i%4===0)box(g,brass,0,.003,2.63,.129,.006,.129).rotation.y=pi/4;
}
// Layered ridgelines and distant fir spires.
for(let l=0;l<3;l++){
 const v=[],c=[],r=27+l*8;
 let prev;
 for(let j=0;j<=240;j++){
  const a=j*tau/240, h=1.45+sin(9*a+3*l)*1.8+sin(16*a)*.9+random()*1.25+l*1.85;
  const pt=[sin(a)*r,h,cos(a)*r],low=[pt[0],-1,pt[2]],col=[0x203045,0x354156,0x657688][l];
  if(prev){triangle(v,c,prev.pt,prev.low,pt,col);triangle(v,c,pt,low,prev.low,col)}
  prev={pt,low};
  if(!l)for(let k=0;k<4;k++){
   const x=pt[0]+random()-.5,z=pt[2]+random()-.5,s=.6+random()*1.35;
   triangle(v,c,[x-cos(a)*.42,h-.6,z+sin(a)*.42],[x,h+s,z],[x+cos(a)*.42,h-.6,z-sin(a)*.42],0x132e39);
  }
 }
 flatGeo(garden,v,c);
}
const flame=unlit(0xffebb2), lamps=[];
function lantern(p,x,y,z,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s);
 tube(g,black,0,0,0,.26,.36,.16,6);
 tube(g,wood,0,.35,0,.1,.14,.7,6);
 box(g,black,0,.67,0,.5,.095,.5);
 box(g,flame,0,.925,0,.335,.47,.335);
 for(const k of [-1,1])for(const l of [-1,1])box(g,wood,k*.175,.92,l*.175,.035,.5,.035);
 for(let a=0;a<3;a++)box(g,red,0,.78+a*.13,0,.355,.016,.355);
 tube(g,black,0,1.22,0,.17,.47,.21,4).rotation.y=pi/4;
 tube(g,gold,0,1.39,0,.01,.115,.15,6);
 lamps.push(glow(g,0,.94,0,0xff802a,2.5,.95));
 pool(p,0xff7733,x,.021,z,2*s,3.6*s,.42,true);
}
function gate(z){
 const g=group(props,0,0,z);
 for(const k of [-1,1]){
  tube(g,red,2.26*k,2.08,0,.19,.245,4.25);
  for(const y of [.24,3.95])tube(g,black,2.26*k,y,0,.26,.27,.45);
  for(const y of [.52,3.72])tube(g,gold,2.26*k,y,0,.25,.25,.05);
  for(const a of [-1,1])beam(g,red,[2.26*k,.2,a*.91],[2.26*k,1.74,0],.108);
  lantern(g,1.87*k,1.84,0,.8);
  box(g,wood,1.87*k,3.18,0,.03,.73,.03);
 }
 box(g,red,0,3.44,0,6.15,.21,.28);box(g,red,0,4.19,0,6.74,.24,.48);
 box(g,wood,0,3.8,0,.52,.82,.28);box(g,gold,0,3.85,.17,.22,.28,.03).rotation.z=.785;
 for(let i=0;i<20;i++){
  const x=(i-9.5)*.38;
  box(g,black,x,4.38+.026*x*x,0,.42,.25,.68).rotation.z=.052*x;
  box(g,red,x,4.24+.026*x*x,0,.42,.07,.66).rotation.z=.052*x;
  const h=2.82+.08*x*x;
  if(Math.abs(x)<2.2){
   beam(g,brass,[x-.19,h-.03*x,0],[x+.19,h+.03*x,0],.025);
   if(i%2)box(g,0xf8ddb1,x,h-.13,.01,.09,.26,.02).rotation.z=.24;
  }
 }
}
gate(-11.8);
function hall(x,z,a,s,levels){
 const g=group(props,x,0,z);g.rotation.y=a;g.scale.setScalar(s);
 for(let j=0;j<levels;j++){
  const h=2.7*j, w=(levels>1?5.6-j*.64:10);
  box(g,wood,0,h+1.25,0,w,2.5,3);
  for(let i=0;i<10;i++){
   const u=w*(i/10-.45);
   box(g,unlit(i%3===1?0xf38d45:0xffbe68),u,h+1.33,1.51,w*.08,1.4,.03);
   box(g,black,u,h+1.35,1.54,.038,1.53,.04);
  }
  for(const v of [.79,1.19,1.57,1.93])box(g,wood,0,h+v,1.56,w,.04,.05);
  for(const k of [-1,1]){
   box(g,red,k*(w/2-.14),h+1.25,1.6,.21,2.54,.22);
   for(let i=0;i<7;i++){
    const u=i/6;
    box(g,i===0?black:0x1c2533,0,h+2.44+u, k*2.12*(1-u),w+2.05-1.5*u,.16,.46);
    for(const side of [-1,1])box(g,black,side*(w/2+1-u*.5),h+2.6+u,k*2.12*(1-u),.7,.155,.46).rotation.z=side*.39;
   }
  }
 }
}
hall(7,-21,-.33,.97,4);hall(0,16,pi,1.45,1);
for(const s of [-1,1]){
 hall(14*s,-3,-s*pi/2,1.22,1);hall(14*s,10,-s*pi/2,1.14,1);
 for(const z of [-8,-4,0,4,8])lantern(props,s*(z===-8?3.9:6.8),0,z,.86);
 lantern(props,s*4.1,0,-5.25,1.04);lantern(props,s*3,0,6);
 for(let i=0;i<11;i++){
  let z=i*1.85-10;
  box(props,red,s*8.25,.62,z,.13,1.2,.13);box(props,black,s*8.25,1.2,z,.2,.14,.2);
  for(const y of [.4,.96])box(props,red,s*8.25,y,z,.12,.095,1.92);
 }
 for(let i=0;i<20;i++)oval(props,pick([0x343949,0x242639,0x4a4954]),s*(7+random()*2),.14,i-10,.35+random(),.22+random()*.45,random()+.45,0);
}
for(let i=0;i<12;i++)box(props,0x495364,0,.12*i-.1,-12-i*.5,5,.21,.52);
for(const x of [-2.2,2.2])for(let i=0;i<5;i++)lantern(props,x,.24*i,-12-i,.65);
const autumn=[0x701a21,0xa4291c,0xc8411f,0xe85124,0xec6a21,0xff9925,0xffca52];
const trees=[],tones=[];
function maple(x,z,size){
 const p=group(props,x,0,z);p.scale.setScalar(size);
 beam(p,wood,[0,0,0],[.15,2.3,0],.34,.204);
 for(let i=0;i<13;i++){
  const a=i*2.4,d=1.15+random()*2.25;
  const b=[cos(a)*d*.55,2+random()*1.45,sin(a)*d*.55];
  const end=[cos(a)*d,b[1]+random()*1.65+.4,sin(a)*d];
  beam(p,0x321b23,[.09,1.4+random()*.88,0],b,.138,.075);beam(p,wood,b,end,.12,.03);
  for(let s=0;s<7;s++){
   const u=x+(end[0]+random()*2.5-1.25)*size,y=(end[1]+random()*.69)*size,w=z+(end[2]+random()*2.6-1.3)*size;
   const m=random()*.32+size*.72;
   for(let j=0;j<60;j++){
    const q=random()*tau,r=Math.sqrt(random())*m,X=u+cos(q)*r,Z=w+sin(q)*r;
    const Y=y+(.25-r*r/m/m*.43+random()*.19)*m;
    const c=autumn[clamp(Math.floor(random()*3+(Y-y)*2+Math.abs(z%3)),0,6)];
    const t=random()*.2+.08;
    triangle(trees,tones,[X-t,Y,Z],[X+t,Y+random()*.14,Z+.19],[X,Y+random()*.35-.22,Z-.24],c);
   }
  }
 }
}
for(const s of [-1,1]){maple(s*6.65,-6.4,1.05);maple(s*8,1,1.35);maple(s*5.2,8,1);maple(s*7,-14,1.3)}
flatGeo(garden,trees,tones);batch(props);
const litter=[],dyes=[];
for(let i=0;i<2150;i++){
 const a=random()*tau,r=random()**.56*9,x=cos(a)*r,z=sin(a)*r,l=.023+random()*.05;
 if(r<2 && random()<.74)continue;
 const c=pick(autumn),u=cos(i)*l,w=sin(i)*l;
 for(const j of [-1,1])triangle(litter,dyes,[x-u,.008,z-w],[x+u,.008,z+w],[x-w*j*.65,.019,z+u*j*.65],c);
}
for(let i=0;i<4000;i++){
 const a=random()*tau,r=6.85+random()*2.3,x=cos(a)*r,z=sin(a)*r;
 if(Math.abs(x)>2.8)triangle(litter,dyes,[x-.04,0,z],[x+.04,0,z+.07],[x+random()*.26,random()*.52,z],pick([0x354339,0x8e6a33,0x925131]));
}
flatGeo(garden,litter,dyes);
const petals=Array.from({length:75},(_,i)=>{
 const o=mesh(garden,geo('leaf',()=>new T.PlaneGeometry(.07,.038)),unlit(pick(autumn.slice(2))),0,0,0);
 o.position.set(random()*15-7.5,random()*8,random()*12-9);return o;
});
function autumnWind(t,dt){
 petals.forEach((o,i)=>{
  o.position.x+=dt*(.22+.33*sin(t+i));o.position.y-=dt*(.25+.15*cos(t*2+i));o.rotation.set(t*2+i,i+t,i+cos(t+i));
  if(o.position.y<0){o.position.x=random()*15-9;o.position.y=6}
 });
 lamps.forEach((o,i)=>o.material.opacity=.85+.09*cos(5*t+i));
}
