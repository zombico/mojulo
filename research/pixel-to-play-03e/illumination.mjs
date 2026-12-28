// The six axis directions share a fixed world grid. Cache unit-power light.
// Out-of-bounds, discontinuous, oblique and near-source samples run directly.
function bake(T,lamps){
 const X=97,Y=41,Z=133, size=X*Y*Z
 const a=new Uint16Array(size*4),b=new Uint16Array(size*4)
 const half=T.DataUtils.toHalfFloat,slate=!!lamps
 const left=[-2.66,1.92,2.56],left2=[-2.49,2.15,-3.44],right=[6.05,1.92,3.15],right2=[6.02,1.92,-5.85]
 const L=slate?lamps.slice(0,14).map(v=>v.toArray()):[left,right,[-1.55,1.27,-13.35],[2.65,1.27,-13.35]]
 let i=0
 for(let k=0;k<Z;k++){
  const z=k/5-15
  if(!slate){L[0]=z>0?left:left2;L[1]=z> -3?right:right2}
  for(let j=0;j<Y;j++)for(let x=0;x<X;x++){
   let px=0,py=0,pz=0,nx=0,ny=0,nz=0,base=0,near=100
   for(let l=0;l<L.length;l++){
    const light=L[l],u=light[0]-(x/5-9),v=light[1]-(j/5-1),w=light[2]-z
    const h=u*u+v*v+w*w
    if(slate&&h>196)continue
    near=Math.min(near,h)
    const s=Math.max(0,Math.min(1,(h-56)/140))
    const power=slate?2.34*(1-s*s*(3-2*s))/(.69+h):1/(.54+h)
    const t=power/Math.sqrt(h+(slate?.0001:.08))
    base+=power*(slate?.119:.09)
    if(u>0)px+=u*t;else nx-=u*t
    if(v>0)py+=v*t;else ny-=v*t
    if(w>0)pz+=w*t;else nz-=w*t
   }
   a[i]=half(base+px);a[i+1]=half(base+py);a[i+2]=half(base+pz);a[i+3]=half(near)
   b[i]=half(base+nx);b[i+1]=half(base+ny);b[i+2]=half(base+nz);b[i+3]=half(near)
   i+=4
  }
 }
 return [a,b].map(data=>{
  const t=new T.Data3DTexture(data,X,Y,Z)
  t.type=T.HalfFloatType;t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
 })
}
const header=`
uniform highp sampler3D posLight,negLight;
uniform float lampPower;
uniform int lightView;
float stateLight=0.;
float indirectLookup(vec3 P,vec3 normal){
 stateLight=1.;
 if(lightView==0)return -1.;
 vec3 D=abs(normal);
 if(max(D.x,max(D.y,D.z))<.999999)return -1.;
 vec3 q=(P+vec3(9.,1.,15.))*5.;
 if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(96.,40.,132.))))return -1.;
 vec3 uv=(q+.5)/vec3(97.,41.,133.);
 vec4 t=dot(normal,vec3(1.))>0.?textureLod(posLight,uv,0.):textureLod(negLight,uv,0.);
 if(t.a<2.25)return -1.;
 stateLight=2.;
 return dot(t.rgb,step(vec3(.999998),D));
}
`
function adapt(src,slate){
 if(slate){
  src=src.replace('for(int i=0;i<14;i++){',`float stored=indirectLookup(p,n);
 if(stored>=0.)col+=lampPower*amber*base*stored;
 for(int i=0;i<14;i++){`)
  .replace('float fl=(.119','float fl=stored>=0.?0.:(.119')
  .replace('col+=amber*(base*fl','col+=lampPower*amber*(base*fl')
  .replace('col+=amber*wet','col+=lampPower*amber*wet')
 }else{
  src=src.replace('float lux=lamp(left,N)',`float lux=-1.;
 if(!room){
   stateLight=1.;
   if(p.z>=-15.&&abs(p.z)>.205&&abs(p.z+3.)>.205)lux=indirectLookup(p,N);
 }
 if(lux<0.)lux=lamp(left,N)`)
 .replace('C+=gold*lux','C+=lampPower*gold*lux').replace('C+=gold*g*','C+=lampPower*gold*g*')
 }
 if(!src.includes('indirectLookup('))throw Error('Unknown village lighting')
 return header+src.replace('void main(){','void drawVillage(){')+`
 void main(){
   drawVillage();
   if(lightView==2){
    float f=.32+.65*sqrt(clamp(dot(gl_FragColor.rgb,vec3(.85,2.9,.25)),0.,1.));
    gl_FragColor=vec4(f*(stateLight==2.?vec3(.035,.93,.53):stateLight==1.?vec3(1.,.39,.045):vec3(.16,.24,.4)),1.);
   }
   if(lightView==3)gl_FragColor=vec4(stateLight/255.,0.,0.,1.);
 }`
}
export function field(T,r,scene){
 let lights,volumes=[],signature='',bakes=0,bakeMs=0
 const U={posLight:{value:null},negLight:{value:null},lampPower:{value:1},lightView:{value:0}}
 const materials=new Set(),other=[]
 scene.traverse(o=>{
  if(!o.isInstancedMesh||!o.material.isShaderMaterial){if(o.material)other.push(o);return}
  const m=o.material
  if(materials.has(m))return
  materials.add(m)
  if(m.uniforms.lamps)lights=m.uniforms.lamps.value
  m.fragmentShader=adapt(m.fragmentShader,!!m.uniforms.lamps)
  Object.assign(m.uniforms,U)
 })
 function dispose(){for(const t of volumes)t.dispose();volumes=[]}
 function set(active,map=false,power=1){
  U.lampPower.value=power
  U.lightView.value=active?(map?2:1):0
  if(!active)return
  const key=lights?lights.map(v=>v.toArray().join()).join('|'):'cedar'
  if(volumes.length&&signature===key)return
  const start=performance.now()
  dispose();volumes=bake(T,lights);signature=key
  ;[U.posLight.value,U.negLight.value]=volumes
  bakeMs=performance.now()-start;bakes++
 }
 function count(camera,w,h){
  const rt=new T.WebGLRenderTarget(w,h),old=r.getRenderTarget(),oldView=U.lightView.value
  const bg=scene.background,clear=r.getClearColor(new T.Color()),alpha=r.getClearAlpha()
  const shown=other.filter(o=>o.visible)
  const bytes=new Uint8Array(w*h*4),counts=[0,0,0]
  try{
   for(const o of shown)o.visible=false
   scene.background=null;r.setClearColor(0,1);U.lightView.value=3
   r.setRenderTarget(rt);r.render(scene,camera);r.readRenderTargetPixels(rt,0,0,w,h,bytes)
   for(let i=0;i<bytes.length;i+=4)counts[bytes[i]]++
  }finally{
   r.setRenderTarget(old);rt.dispose();r.setClearColor(clear,alpha);scene.background=bg
   for(const o of shown)o.visible=true
   U.lightView.value=oldView
  }
  return counts
 }
 return {set,count,dispose,get bakes(){return bakes},get bakeMs(){return bakeMs}}
}
