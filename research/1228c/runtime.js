import * as T from 'three'
const $=id=>document.getElementById(id), V=T.Vector3, PI=Math.PI, TAU=2*PI, {sin,cos,abs,max,min,pow}=Math
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), floats=s=>new Float32Array(bytes(s).buffer)
const rig=await new Response(new Blob([bytes('__RIG__')]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
$('stage').append(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(23,1,.01,100)
const actor=new T.Group(),native=new T.Group()
native.rotation.x=-PI/2; native.rotation.z=PI;actor.add(native);scene.add(actor)
const bones=rig.bones.map(()=>new T.Bone()),skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
native.add(...bones)
const U={sun:{value:new V(-.6,.55,.63).normalize()},lit:{value:0},clay:{value:0},fresh:{value:1},wind:{value:0},clock:{value:0},drop:{value:0}}
const skinV=`
#include <common>
#include <skinning_pars_vertex>
attribute vec3 pigment;
varying vec3 rgb,N,P,R;
void main(){
 vec3 transformed=position,objectNormal=normal;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 rgb=pigment; R=position;
 N=mat3(modelMatrix)*objectNormal; P=(modelMatrix*vec4(transformed,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const light=`
uniform vec3 sun;
uniform float lit,clay,fresh;
vec3 finish(vec3 c,vec3 n,vec3 p){
 float facing=abs(dot(n,normalize(cameraPosition-p)));
 float d=dot(n,sun);
 vec3 rim=vec3(1.12,.97,.79);
 if(lit>0.5){c*=vec3(.76,.81,1.03);rim=vec3(.64,.93,1.);}
 if(clay>.5)c=vec3(.90,.84,.82)*(.74+.26*d);
 return mix(c,rim,smoothstep(-.13,.41,d)*(1.-smoothstep(.21,.49,facing))*.97);
}
`
const bodyF=light+`
varying vec3 rgb,N,P,R;
void main(){
 vec3 n=normalize(N),c=rgb;
 if(fresh>.5 || clay>.5){
 float d=dot(n,sun),l=smoothstep(-.16,-.12,d);
 bool skin=c.r>c.b*1.29 && c.r>c.g*1.21 && c.g<.76 && c.r>.45;
 bool gold=c.r>c.b*1.30 && c.g>.69;
 if(skin)c=mix(vec3(.87,.56,.56),vec3(1.,.801,.73),l)*(.95+.05*d);
 else if(gold)c=mix(vec3(.72,.38,.18),vec3(1.,.83,.48),l);
 else if(c.r>.52 && c.g>.48 && c.b>.48){
  c=mix(vec3(.765,.625,.714),vec3(1.,.945,.87),l)*(.965+.035*d);
  if(R.z>1.08 && R.z<1.34 && R.y>0.){
   float a=abs(R.x)-(.012+.18*(R.z-1.08));
   if(a<0.)c=mix(vec3(.17,.075,.255),vec3(.32,.16,.4),l);
   if(abs(a)<.0025)c=vec3(.99,.75,.38);
  }
 }else if(c.b>c.r && c.b>c.g){
  c=mix(c*vec3(.92,.72,.92),c*vec3(1.25,1.08,1.16),l);
  if(R.z>.36 && R.z<.372 && c.b>.29)c=vec3(.95,.7,.34);
 }
 c=finish(c,n,P);
 }
 gl_FragColor=vec4(c,1.);
}`
function assemble(head){
 const pos=[],colors=[],j=[],w=[],idx=[],lookup=new Map(),smooth=new Map(),keys=[]
 for(const [i,p] of rig.parts.entries()){
  if(!p || (i===4||rig.bones[i].id.startsWith('hairForm'))!==head)continue
  const a=floats(p.pos),c=bytes(p.col),J=p.jnt&&bytes(p.jnt),W=p.wgt&&floats(p.wgt)
  for(let k=0;k<a.length;k+=3){
   const at=k/3*4,key=[a[k],a[k+1],a[k+2]].join(),full=i+'|'+key+'|'+[c[k],c[k+1],c[k+2]].join()
   if(!lookup.has(full)){
    lookup.set(full,pos.length/3);keys.push(key)
    for(let t=0;t<3;t++){pos.push(a[k+t]);const u=c[k+t]/255;colors.push(u<.0031308?12.92*u:1.055*pow(u,1/2.4)-.055)}
    for(let t=0;t<4;t++){j.push(J?J[at+t]:i);w.push(W?W[at+t]:+(t===0))}
   }
   idx.push(lookup.get(full))
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',pos,3],['pigment',colors,3],['skinIndex',j,4],['skinWeight',w,4]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setIndex(idx);g.computeVertexNormals()
 const ns=g.attributes.normal
 keys.forEach((k,i)=>{if(!smooth.has(k))smooth.set(k,new V());smooth.get(k).add(new V().fromBufferAttribute(ns,i))})
 keys.forEach((k,i)=>ns.setXYZ(i,...smooth.get(k).normalize().toArray()))
 const layer=(v,f,side)=>{
  const m=new T.SkinnedMesh(g,new T.ShaderMaterial({uniforms:U,vertexShader:v,fragmentShader:f,side}))
  m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;native.add(m);return m
 }
 return [layer(skinV,bodyF,T.DoubleSide),layer(skinV.replace('rgb=pigment;', 'transformed+=objectNormal*.00145; rgb=pigment;'), 'void main(){gl_FragColor=vec4(.165,.083,.19,1.);}',T.BackSide)]
}
const body=assemble(false),before=assemble(true)
const skull=new T.Group()
skull.position.z=1.585;skull.rotation.x=PI/2;skull.rotation.y=PI;skull.scale.setScalar(.001);bones[4].add(skull)
function pose(name,t){
 const c=rig.clips[name],f=t/c.s*c.k% c.k,idx=Math.floor(f),s=f-idx
 bones.forEach((b,i)=>{
  const at=k=>7*((k%c.k)*bones.length+i),a=at(idx),z=at(idx+1)
  b.quaternion.fromArray(c.b,a).normalize().slerp(new T.Quaternion().fromArray(c.b,z).normalize(),s)
  b.position.fromArray(c.b,a+4).lerp(new V().fromArray(c.b,z+4),s).sub(new V().fromArray(rig.bones[i].head).applyQuaternion(b.quaternion))
 })
}
