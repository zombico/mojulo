// Static Kurotani surfaces. Reuse is an estimate. Current geometry still wins depth.
// Never feed postprocessed, weather-blended or diagnostic colours into history.
const outputs=`
layout(location=1) out highp vec4 remembered;
layout(location=2) out highp vec4 witness;
`
const vertex=`
flat out highp vec3 ownerCode;
uint saltBits(uint u){u^=u>>16;u*=0x7feb352du;u^=u>>15;return u;}
void identify(){
 uvec3 a=floatBitsToUint(instanceMatrix[3].xyz);
 uint h=saltBits(a.x)^saltBits(a.y+59u)^saltBits(a.z+13u)^saltBits(uint(gl_InstanceID))^saltBits(floatBitsToUint(instanceColor.r));
 ownerCode=vec3(uvec3(h,h>>8,h>>16)&255u)/255.;
}
`
const history=outputs+`
flat in highp vec3 ownerCode;
uniform highp sampler2D pastSurface,pastToken,pastDepth;
uniform mat4 pastVP;
uniform int sequence;
uniform bool enabledHistory,moving;
uniform float confidence;
bool checkNow=false;
vec3 proposal=vec3(0.);
bool inheritSurface(vec3 point,vec3 face){
 vec3 code=fract(ownerCode+floor((normalize(face)+1.)*17.)*vec3(.137,.313,.491));
 witness=vec4(code,1./255.);remembered=vec4(0.);
 if(!enabledHistory)return false;
 vec4 clip=pastVP*vec4(point,1.);
 vec3 ndc=clip.xyz/clip.w;
 if(clip.w<=0.||any(greaterThanEqual(abs(ndc),vec3(1.))))return false;
 vec2 at=(ndc.xy*.5+.5)*vec2(textureSize(pastDepth,0));
 ivec2 cell=ivec2(floor(at));
 vec2 residual=fract(at)-.5;
 if(dot(residual,residual)>confidence)return false;
 vec4 key=texelFetch(pastToken,cell,0);
 if(any(greaterThan(abs(key.rgb-code),vec3(.0021))))return false;
 float z=texelFetch(pastDepth,cell,0).r;
 float previous=.08/(1.-z*(1.-.08/550.));
 if(abs(previous-clip.w)>.0015+.00085*clip.w)return false;
 vec4 data=texelFetch(pastSurface,cell,0);
 if(data.a<.5||data.a>=4.)return false;
 if(moving){
  if(any(lessThan(cell,ivec2(1)))||any(greaterThanEqual(cell,textureSize(pastDepth,0)-1)))return false;
  for(int j=0;j<4;j++){
   ivec2 off=j==0?ivec2(1,0):j==1?ivec2(-1,0):j==2?ivec2(0,1):ivec2(0,-1);
   vec4 nearData=texelFetch(pastSurface,cell+off,0);
   if(nearData.a<.5||any(greaterThan(abs(nearData.rgb-data.rgb),.004+.12*data.rgb)))return false;
  }
 }
 proposal=data.rgb;
 ivec2 u=ivec2(gl_FragCoord.xy);
 checkNow=((u.x+5*u.y+sequence)%16)==0;
 if(checkNow)return false;
 remembered=vec4(proposal,data.a+1.);
 witness.a=2./255.;
 return true;
}
vec3 displayRGB(vec3 c){return pow(max(c,vec3(0.)),vec3(1./2.2));}
void storeSurface(vec3 rgb){
 remembered=vec4(rgb,1.);
 if(checkNow){
 vec3 delta=abs(displayRGB(proposal)-displayRGB(rgb));
 witness.a=(max(delta.r,max(delta.g,delta.b))>4./255.?4.:3.)/255.;
 }
}
`
function recipe(original,common){
 const mat=original.clone()
 if(original.isShaderMaterial)mat.uniforms={...original.uniforms,...common}
 const src=original.fragmentShader||''
 const slate=src.includes('uniform vec3 lamps[')
 const cedar=src.includes('float streak(')
 if(slate||cedar){
  mat.vertexShader=vertex+original.vertexShader.replace('void main(){','void main(){identify();')
  const qualified=slate?'kind<.5 || (kind>2.5 && kind<4.5) || (kind>4.5 && kind<5.5 && distance(cameraPosition,p)<20.)':
   'c.g<=1. && c.b<=1. && (p.y>.24 || normalize(n).y<.20)'
  // The inner function can return from several surface branches.
  mat.fragmentShader=history+src.replace('void main(){','void shadeCurrent(){')+`
  void main(){
   remembered=vec4(0.);witness=vec4(0.);
   bool eligible=${qualified};
   if(eligible && inheritSurface(p,${slate?'N':'n'})){gl_FragColor=vec4(proposal,1.);return;}
   shadeCurrent();
   if(eligible)storeSurface(gl_FragColor.rgb);
  }`
 }else{
  // Rain and sprites blend with zero alpha on the auxiliary attachments.
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=outputs+shader.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,s=>s+'remembered=vec4(0.);witness=vec4(0.);')
  }
  mat.customProgramCacheKey=()=> 'sati-overlay-v1'
 }
 return mat
}
export function witnessPass(T,r){
 const supported=r.extensions.has('EXT_color_buffer_float')&&r.getContext().getParameter(r.getContext().MAX_DRAW_BUFFERS)>=3
 const common={moving:{value:false},pastSurface:{value:null},pastToken:{value:null},pastDepth:{value:null},pastVP:{value:new T.Matrix4()},enabledHistory:{value:false},sequence:{value:0},confidence:{value:.10}}
 let w=0,h=0,pair=[],previous=null,priorFlash=0,level=-1,reason='New view',owner=null
 const memo=new Map(),eye=new T.Vector3(),look=new T.Quaternion()
 function invalidate(){previous=null}
 function dispose(){for(const rt of pair)rt.dispose();pair=[];for(const m of memo.values())m.dispose();memo.clear();owner=null;invalidate()}
 function make(){
  const rt=new T.WebGLRenderTarget(w,h,{count:3,type:T.HalfFloatType})
  rt.textures[2].type=T.UnsignedByteType
  for(let i=1;i<3;i++)rt.textures[i].minFilter=rt.textures[i].magFilter=T.NearestFilter
  rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
  return rt
 }
 function render(scene,camera,width,height,quality,force,plan){
  if(owner!==scene||w!==width||h!==height){dispose();owner=scene;w=width;h=height;pair=[make(),make()]}
  const old=previous||pair[1],next=old===pair[0]?pair[1]:pair[0]
  let flash=0
  const items=[]
  scene.traverse(o=>{
   if(!o.material)return
   const src=o.material
   if(!memo.has(src))memo.set(src,recipe(src,common))
   if(src.uniforms?.flash)flash=src.uniforms.flash.value
   items.push([o,src]);o.material=memo.get(src)
  })
  const shift=camera.position.distanceTo(eye),angle=camera.quaternion.angleTo(look)
  reason=force?'Full redraw':!previous?'Cold start':quality!==level?'Quality change':
   shift>.22||angle>.24?'Camera cut':Math.max(flash,priorFlash)>.002?'Lightning':'Tracking'
  common.enabledHistory.value=reason==='Tracking'
  common.moving.value=angle>.000001||shift>.000001
  common.confidence.value=shift>.001?.032:.065
  common.pastSurface.value=old.textures[1];common.pastToken.value=old.textures[2];common.pastDepth.value=old.depthTexture
  common.sequence.value=(common.sequence.value+1)%16
  try{r.setRenderTarget(next);if(plan)plan.render(camera,'normal');else r.render(scene,camera)}
  finally{for(const [o,src] of items)o.material=src}
  previous=next;eye.copy(camera.position);look.copy(camera.quaternion);level=quality;priorFlash=flash
  common.pastVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  return next
 }
 function counts(){
  if(!previous)return null
  const map=new Uint8Array(w*h*4),result=[0,0,0,0,0]
  r.readRenderTargetPixels(previous,0,0,w,h,map,undefined,2)
  for(let i=3;i<map.length;i+=4)if(map[i]<5)result[map[i]]++
  return result
 }
 return {render,counts,invalidate,dispose,supported,get reason(){return reason}}
}
