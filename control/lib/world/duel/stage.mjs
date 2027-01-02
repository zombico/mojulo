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
/*lamps*/gate(-11.8);
/*halls*/hall(7,-21,-.33,.97,4);hall(0,16,pi,1.45,1);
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
