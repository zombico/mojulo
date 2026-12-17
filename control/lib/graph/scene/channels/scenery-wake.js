import {sceneryActors} from '../../rupa/actors.js';
import { vayoEnvelope } from '../../rupa/vayo.js';
import { mountWake } from '../../rupa/wake.js';
import { mountPassage } from '../../rupa/passage.js';

// The live endpoint and nine earlier positions cover 0.8 s at any frame rate.
// Find the nearest moving segment once per sample. Height gates use foot Z.
const passageGLSL=`
uniform vec4 uPath[40];
uniform vec4 uTrails;
uniform int uSegments;
uniform vec4 uPassBounds[4];
uniform float uPassGain;
vec3 mojTrail(vec3 p,float layer,int base,int segments){
  float best=4.,age=0.,speed=0.,z=0.;
  vec2 offset=vec2(0.),dir=vec2(0.);
  for(int j=1;j<10;j++){
    if(j>segments)break;
    vec4 a=uPath[base+j],b=uPath[base+j-1];
    vec2 v=b.xy-a.xy;
    float d2=dot(v,v),dt=b.w-a.w;
    if(dt<.0001 || d2<.0625*dt*dt)continue;
    float f=clamp(dot(p.xy-a.xy,v)/d2,0.,1.);
    vec4 q=mix(a,b,f);
    vec2 delta=p.xy-q.xy;
    float dist=dot(delta,delta);
    if(dist>=best)continue;
    best=dist;offset=delta;dir=v*inversesqrt(d2);
    age=uPath[base].w-q.w;speed=sqrt(d2)/dt;z=p.z-q.z;
  }
  if(best>=4.)return vec3(0.);
  float fast=smoothstep(2.,9.,speed);
  float gain=uPassGain*smoothstep(.25,3.5,speed)*(1.-smoothstep(.24,.8,age));
  float r=sqrt(best);
  float reach=.77+.62*fast;
  float k=gain*(1.-smoothstep(.08,reach,r))*(1.-smoothstep(1.2,2.05,abs(z-.72)));
  float crosswind=sin(22.*age+5.*dot(p.xy,dir))*fast;
  vec2 side=vec2(-dir.y,dir.x);
  vec2 bend=offset/max(.23,r)*.66+dir*.42+side*crosswind*.26;
  bend*=k*cos(age*mix(4.,10.,layer))*exp(-age*1.8);
  float front=r-.16-1.95*age;
  float water=.091*gain*(1.-smoothstep(.15,.43,abs(front)))*cos(11.*front)
    *(1.-smoothstep(.13,.48,abs(z-.08)));
  return vec3(bend,water);
}
vec3 mojPass(vec3 p,float layer){
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
    if(uTrails[i]<.5)break;
    vec4 box=uPassBounds[i];
    if(any(lessThan(p.xy,box.xy)) || any(greaterThan(p.xy,box.zw)))continue;
    sum+=mojTrail(p,layer,i*10,int(uTrails[i]));
  }
  return sum;
}
`;

// Two local volumes. XY = plant or cloth deflection, Z = surface height.
// Sampling by world position covers streamed instances and large water triangles.
export function mountScenery(THREE,solve,envelope,options,passage=mountPassage,glsl=passageGLSL,actors=sceneryActors,host={}) {
  return mountSceneryRuntime(THREE,solve,envelope,options,passage,glsl,actors,host);
}

// The emitted page passes each dependency explicitly, without module bindings.
function mountSceneryRuntime(THREE,solve,envelope,options,passage,glsl,actors,host) {
  const N=29, H=5, slots=2, stride=N*N*H*4;
  const bytes=new Uint8Array(stride*slots*2).fill(128);
  const tex=new THREE.Data3DTexture(bytes,N,N,H*slots*2);
  tex.format=THREE.RGBAFormat; tex.magFilter=tex.minFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  const centers=Array.from({length:slots},()=>new THREE.Vector4(0,0,0,0));
  const uniforms={uWakeMap:{value:tex},uWakeBox:{value:centers}};
  const histories=new Map(),sizes=new THREE.Vector4();
  const path=Array.from({length:40},()=>new THREE.Vector4());
  const bounds=Array.from({length:4},()=>new THREE.Vector4());
  Object.assign(uniforms,{uPath:{value:path},uTrails:{value:sizes},uPassBounds:{value:bounds},uSegments:{value:0},uPassGain:{value:1}});
  const active=[], pending=[];
  let last=-Infinity, seen=new WeakSet();
  function emit(at,strength,profile=null,born) {
    if (!Array.isArray(at)||at.length!==3||!at.every(Number.isFinite)||!Number.isFinite(strength)||strength<.08) return;
    const q=Math.min(1.5,strength);
    const near=pending.find(p=>p.profile===profile && Math.hypot(...p.at.map((v,i)=>v-at[i]))<.4);
    if(near) { near.q=Math.max(near.q,q);return; }
    pending.push({at:at.slice(),q,profile,born});
    pending.sort((a,b)=>b.q-a.q);
    pending.length=Math.min(slots,pending.length);
  }
  function begin({at,q,profile,born},now,world) {
    born ??= now;
    const life=profile?.life??2.5;
    if(now-born>=life)return;
    const free=centers.findIndex(v=>v.w===0);
    let index=free;
    if(index<0) {
      const score=p=>p.q*Math.exp(-3*(now-p.born));
      active.sort((a,b)=>score(a)-score(b));
      if(score(active[0])>q) return;
      index=active.shift().index;
    }
    const R=profile?.radius??(2+4*Math.cbrt(q)), rows=[];
    for(let z=0;z<H;z++) for(let y=0;y<N;y++) for(let x=0;x<N;x++){
      const dx=(2*x/(N-1)-1)*R,dy=(2*y/(N-1)-1)*R,dz=(z-2)*R*.35;
      if(dx*dx+dy*dy+dz*dz>R*R) continue;
      const pos=[at[0]+dx,at[1]+dy,at[2]+dz];
      const i=index*2*stride+4*((z*N+y)*N+x);
      if(options.plant) rows.push({pos,kind:'plant',i});
      if(options.cloth) rows.push({pos,kind:'cloth',i:i+stride});
      if(options.water && Math.abs(dz)<=R*.35) rows.push({pos,kind:'water',i:i+2});
    }
    const field=solve(envelope,rows,{n:8,colliders:world?.colliders,pools:world?.rupa?.pools,wind:options.wind});
    field.emit(at,q,born,profile);
    bytes.fill(128,index*2*stride,(index+1)*2*stride);
    centers[index].set(...at,R);
    active.push({index,born,life,q,rows,field});
  }
  function tick(now,world) {
    if(now<last){centers.forEach(c=>c.w=0);active.length=0;histories.clear();seen=new WeakSet();}
    const selected=actors(world,host,options.animals);
    for(const key of histories.keys())if(!selected.some(a=>a.body===key))histories.delete(key);
    sizes.set(0,0,0,0);
    let slot=0;
    for(const {body,feet,grounded} of selected){
      let h=histories.get(body);
      if(!h){
        const points=Array.from({length:10},()=>new THREE.Vector4());
        h={points,track:passage(points),falling:0};
        histories.set(body,h);
      }
      if(grounded && h.falling>4 && now-last<.2)emit(feet,h.falling/13);
      h.falling=grounded?0:-(body.vel?.[2]||0);
      const n=h.track(body,now,feet);
      if(!n || slot>=4)continue;
      const box=bounds[slot];
      box.set(Infinity,Infinity,-Infinity,-Infinity);
      for(let i=0;i<=n;i++){
        const {x,y}=path[slot*10+i].copy(h.points[i]);
        box.x=Math.min(box.x,x-2);box.y=Math.min(box.y,y-2);
        box.z=Math.max(box.z,x+2);box.w=Math.max(box.w,y+2);
      }
      sizes.setComponent(slot++,n);
    }
    uniforms.uSegments.value=sizes.x;
    uniforms.uPassGain.value=options.reduced?.matches ? .3 : 1;
    if(world) for(const list of [world.bursts,world.breaks,world.clashes]) for(const b of list||[]) {
      if(!b||typeof b!=='object'||seen.has(b)||b.how==='restore'||now-b.t>.15||now<b.t) continue;
      seen.add(b); emit(b.pos||b.at,b.fxRadius||b.radius||b.fxScale||.68);
    }
    if(last===now && !pending.length) return;
    last=now;
    for(let j=active.length-1;j>=0;j--) if(now-active[j].born>=active[j].life) {
      centers[active[j].index].w=0;active.splice(j,1);
    }
    for(const p of pending) begin(p,now,world);
    pending.length=0;
    if(!active.length) return;
    const gain=options.reduced?.matches ? .3 : 1;
    for(const {field,rows} of active) for(const r of rows) {
      const v=field.sample(r,now), i=r.i;
      if(r.kind==='water') bytes[i]=128+Math.max(-127,Math.min(127,Math.round(500*gain*v.z)));
      else {bytes[i]=128+Math.round(127*gain*v.x);bytes[i+1]=128+Math.round(127*gain*v.y);}
    }
    tex.needsUpdate=true;
  }
  function bind(shader) {
    Object.assign(shader.uniforms,uniforms);
    return '\n#define MOJ_WAKE\nuniform highp sampler3D uWakeMap; uniform vec4 uWakeBox[2];\n'+
      glsl+'vec3 mojWake(vec3 p,float layer){vec3 sum=mojPass(p,layer);for(int i=0;i<2;i++){vec4 box=uWakeBox[i];if(box.w<=0.)continue;'+
      'vec3 d=(p-box.xyz)/box.w; if(dot(d,d)>=1. || abs(d.z)>.7)continue;'+
      'vec3 uv=vec3(.5+d.xy*14./29.,(2.5+float(i)*10.+layer*5.+d.z/.35)/20.);'+
      'vec3 data=texture(uWakeMap,uv).xyz*255.-128.;sum+=data/vec3(127.,127.,500.);}return clamp(sum,-1.,1.);}\n';
  }
  return {emit,tick,bind,uniforms};
}

export function sceneryWakeScript(options) {
  return 'window.__mojWake=('+mountSceneryRuntime.toString()+')(THREE,'+mountWake.toString()+','+vayoEnvelope.toString()+
    ',Object.assign('+JSON.stringify(options).replaceAll('<','\\u003c')+',{reduced:window.matchMedia?.("(prefers-reduced-motion: reduce)")}),'+mountPassage.toString()+','+JSON.stringify(passageGLSL)+','+sceneryActors.toString()+',window);\n';
}
