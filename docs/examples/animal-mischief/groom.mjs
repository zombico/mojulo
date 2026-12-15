// Grande's comb guides, in the upright bind pose. Lengths in model units.
export function guide(zone,x,y,z){
 const side=x<0?-1:1,u=Math.abs(x);
 if(zone===3){
  const rise=Math.max(0,-y-.28);
  return [x*.85,-1,-.14+rise*2.9,.042];
 }
 if(zone===2){
  // Leave a clean opening around the eyes, lips and nose.
  const orbit=Math.hypot((u-.07)/.064,(z-.885)/.056);
  if(y>.095&&orbit<1)return null;
  if(y>.145&&u<.102&&z<.86)return null;
  if(z>1.0&&u>.106)return [.42*side,-.4,1,.014];
  if(z>.927-u*.26)return [x*4,-1,.54,.021];
  if(y<-.03)return [x*2,-.77,-.88,.028];
  const cheek=Math.min(1,u*6);
  const length=.011+.021*cheek;
  return [side,-.29-cheek*.46,.12-3.1*(.88-z),y>0?length*Math.min(1,.32+.55*(orbit-1)):length];
 }
 if(zone!==1)return null;
 if(z<.155)return null;
 if(u>.25&&z>.4)return [side,-.05,-.72,.019];
 return [x*1.34,y<0?-.64:.12,-1,z<.25?.018:.035];
}

// The mask and brow are separate layers over the face. Rasterize their
// visible surface once, so hidden cheek fur cannot grow through the mask.
function faceDepth(position,index,coat){
 const size=256,depth=new Float32Array(size*size);
 const X=i=>(position.getX(i)+.32)*400,Y=i=>(position.getZ(i)-.64)*400;
 for(let i=0;i<(index?.count??position.count);i+=3){
  const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
  if(coat.getX(a)!==2)continue;
  const x=X(a),y=Y(a),u=X(b)-x,v=Y(b)-y,s=X(c)-x,t=Y(c)-y,det=u*t-s*v;
  if(Math.abs(det)<1e-7)continue;
  const right=Math.max(x,x+u,x+s),top=Math.max(y,y+v,y+t);
  for(let j=Math.ceil(Math.min(y,y+v,y+t));j<=top;j++){
   for(let k=Math.ceil(Math.min(x,x+u,x+s));k<=right;k++){
    const f=((k-x)*t-(j-y)*s)/det,g=((j-y)*u-(k-x)*v)/det;
    if(f<0||g<0||f+g>1)continue;
    const h=(1-f-g)*position.getY(a)+f*position.getY(b)+g*position.getY(c);
    depth[j*size+k]=Math.max(depth[j*size+k],h);
   }
  }
 }
 return p=>depth[Math.round((p.z-.64)*400)*size+Math.round((p.x+.32)*400)];
}

// One tapered triangle per strand. Share the skeleton, including the
// animated end joint of the brush, and interpolate weights at the root.
export function groom(T,skin,night,weather){
 const {position,color,skinIndex,skinWeight,coat}=skin.geometry.attributes;
 const index=skin.geometry.index;
 const surface=faceDepth(position,index,coat);
 const count=72000,roots=new Float32Array(count*3),tips=new Float32Array(count*4);
 const normals=new Float32Array(count*3);
 const tint=new Float32Array(count*3),bones=new Uint16Array(count*4),weights=new Float32Array(count*4);
 let seed=563,i=0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const A=new T.Vector3(),B=A.clone(),C=A.clone(),N=A.clone(),P=A.clone(),D=A.clone();
 const jointWeights=new Float32Array(skin.skeleton.bones.length);
 const ids=[0,0,0],bary=[0,0,0],active=[];
 for(let j=0;j<(index?.count??position.count);j+=3){
  for(let k=0;k<3;k++)ids[k]=index?index.getX(j+k):j+k;
  const [a,b,c]=ids,zone=coat.getX(a);
  if(!zone||!coat.getX(b)||!coat.getX(c))continue;
  A.fromBufferAttribute(position,a);
  B.fromBufferAttribute(position,b).sub(A);
  C.fromBufferAttribute(position,c).sub(A);
  N.crossVectors(B,C);
  const area=N.length()*.5;
  if(area<1e-10)continue;
  N.normalize();
  const density=zone===2?30300:19700;
  const samples=Math.floor(area*density+rand());
  for(let q=0;q<samples;q++){
   let u=rand(),v=rand();
   if(u+v>1){u=1-u;v=1-v}
   P.copy(A).addScaledVector(B,u).addScaledVector(C,v);
   if(zone===2&&P.y>.028&&P.y<surface(P)-.0014)continue;
   const g=guide(zone,P.x,P.y,P.z);
   if(!g)continue;
   // Correlated bends produce little locks with finer variations inside.
   const wave=Math.sin(53*P.x+36*P.z+11*Math.sin(6*P.y));
   D.set(g[0]+.17*wave,g[1],g[2]+.14*wave);
   D.addScaledVector(N,-D.dot(N)).normalize();
   D.x+=.2*(rand()-.5);D.y+=.2*(rand()-.5);D.z+=.2*(rand()-.5);
   D.addScaledVector(N,.33+.46*rand()).normalize();
   const guard=rand()<.125,len=g[3]*(.52+.63*rand())*(guard?1.42:1);
   P.addScaledVector(N,-.001);
   N.toArray(normals,3*i);
   P.toArray(roots,3*i);
   D.multiplyScalar(len).toArray(tips,4*i);
   tips[4*i+3]=(.00072+.00088*rand())*(guard?.63:1);
   bary[0]=1-u-v;bary[1]=u;bary[2]=v;
   const tone=guard?(rand()<.51?.42:1.78):.72+rand()*.54;
   for(let k=0;k<3;k++){
    const id=ids[k],w=bary[k];
    for(let h=0;h<3;h++)tint[i*3+h]+=w*color.getComponent(id,h)*tone;
    for(let h=0;h<4;h++){
     const joint=skinIndex.getComponent(id,h),part=w*skinWeight.getComponent(id,h);
     if(!part)continue;
     if(!jointWeights[joint])active.push(joint);
     jointWeights[joint]+=part;
    }
   }
   active.sort((a,b)=>jointWeights[b]-jointWeights[a]);
   let sum=0;
   for(let k=0;k<Math.min(4,active.length);k++){
    bones[i*4+k]=active[k];sum+=weights[i*4+k]=jointWeights[active[k]];
   }
   for(let k=0;k<4;k++)weights[i*4+k]/=sum;
   for(const id of active)jointWeights[id]=0;
   active.length=0;
   if(++i===count)break;
  }
  if(i===count)break;
 }
 // Batch into a single skinned draw. Software and mobile drivers can
 // otherwise pay the cost of a separate instance per three vertices.
 const geo=new T.BufferGeometry();
 const triangle=new Float32Array([-1,0,0,1,0,0,0,1,0]);
 const vertices=new Float32Array(i*9);
 for(let j=0;j<i;j++)vertices.set(triangle,j*9);
 geo.setAttribute('position',new T.BufferAttribute(vertices,3));
 for(const [name,data,width] of [['coatNormal',normals,3],['rootPoint',roots,3],['strand',tips,4],['hairTint',tint,3],['skinIndex',bones,4],['skinWeight',weights,4]]){
  const values=new data.constructor(i*3*width);
  for(let j=0;j<i;j++){
   const sample=data.subarray(j*width,(j+1)*width);
   for(let k=0;k<3;k++)values.set(sample,(j*3+k)*width);
  }
  geo.setAttribute(name,new T.BufferAttribute(values,width));
 }
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.84});
 mat.forceSinglePass=true;
 mat.onBeforeCompile=s=>{
  s.uniforms.late=night;
  Object.assign(s.uniforms,weather);
  s.vertexShader=`attribute vec3 rootPoint, hairTint, coatNormal;
   attribute vec4 strand;
   varying vec3 fibre;
   uniform vec4 motion, lamp;
   uniform float damp, late, fluff;
   uniform vec3 sunlight;
  `+s.vertexShader
   .replace('#include <begin_vertex>',`
    vec3 n=coatNormal;
    float len=length(strand.xyz);
    float phase=dot(rootPoint,vec3(21.,9.,17.));
    float ripple=sin(phase+sin(rootPoint.z*32.));
    float bounce=motion.z*sin(motion.z*10.);
    float wind=motion.y*(.32+.18*sin(motion.x*19.+phase));
    vec3 bend=vec3(.08*wind*ripple,-wind,.32*bounce);
    float rumple=.68*motion.w*(.5+.5*ripple);
    bend+=rumple*(1.1*n+vec3(.57*sin(phase*2.),.23,.68));
    vec3 tip=strand.xyz+len*(bend+fluff*(.74*n+.18*strand.xyz/max(len,.00001)));
    // Pull neighbouring tips towards a shared lock on the tangent plane.
    vec3 lock=(floor(rootPoint*36.)+.5)/36.-rootPoint;
    lock-=n*dot(lock,n);
    vec3 slick=strand.xyz-n*dot(n,strand.xyz)*.76+lock*min(.85,len*33.);
    tip=mix(tip,slick+len*bend*.24,damp);
    vec3 transformed=rootPoint+position.y*tip;
   `)
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    mat4 joints=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;
    mat3 deform=mat3(modelMatrix)*mat3(bindMatrixInverse*joints*bindMatrix);
    vec3 tangent=mat3(viewMatrix)*deform*tip;
    vec3 normalW=normalize(deform*n);
    vec3 eye=normalize(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz);
    float edge=pow(1.-abs(clamp(dot(normalW,eye),-1.,1.)),2.);
    float gold=max(0.,dot(normalW,sunlight))*(1.-late);
    float pool=lamp.w*max(0.,dot(normalW,lamp.xyz));
    vec2 across=normalize(vec2(-tangent.y,tangent.x)+vec2(.000001));
    gl_Position.xy+=across*position.x*strand.w*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    fibre=hairTint*mix(.90,1.22,position.y)+vec3(.016,.012,.01)*position.y;
    fibre*=mix(vec3(1.),mix(vec3(.35,.47,.89),vec3(1.24,.89,.68),lamp.w),late);
    fibre*=1.-.47*damp;
    vec3 glint=vec3(1.,.51,.16)*(.66*gold+pool)+vec3(.21,.36,.72)*late*max(0.,normalW.z);
    fibre+=glint*(edge+.075*damp)*(.15+.85*position.y);
   `);
  s.fragmentShader='varying vec3 fibre;uniform float late;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=fibre;
   #include <opaque_fragment>`);
 };
 const hair=new T.SkinnedMesh(geo,mat);
 hair.name='Grande guard hairs';hair.frustumCulled=false;
 hair.bind(skin.skeleton,skin.bindMatrix);
 skin.add(hair);
 return hair;
}

// Envelopes are in seconds. Only bends at the tips change, never the rig.
export function coatResponse(){
 return {
  wet:0, speed:0, impact:0, mess:0, raining:false,
  update(dt,drive){
   this.speed+=(drive-this.speed)*(1-Math.exp(-dt*10));
   this.wet=Math.min(1,Math.max(0,this.wet+dt*(this.raining?.52:-.18)));
   this.impact=Math.max(0,this.impact-dt*2);
   this.mess=Math.max(0,this.mess-dt/9);
  }
 };
}

export function shower(T){
 const points=[];
 for(let i=0;i<1700;i++){
  const a=(i*.754877666%1-.5)*16,b=(i*.56984029%1-.5)*16,c=(i*.41421356%1)*10;
  points.push(a,b,c,a,b,c);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const material=new T.ShaderMaterial({
  uniforms:{clock:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`uniform float clock;
  void main(){
   vec3 p=position;
   p.z=mod(p.z-clock*8.,10.)-2.;
   p.z+=float(gl_VertexID%2)*.128;
   p.x+=p.z*.14;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
  fragmentShader:'void main(){gl_FragColor=vec4(.74,.84,1.,.31);}'
 });
 const rain=new T.LineSegments(geo,material);
 rain.visible=false;rain.frustumCulled=false;
 return rain;
}

// The head leads. Each following pivot lags a fraction of a turn.
export function shakePose(t){
 const ramp=(a,b)=>{
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return f*f*(3-2*f);
 };
 const pulse=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d));
 const wave=lag=>{
  const u=t-.2-lag;
  return pulse(.2+lag,.36+lag,.84+lag,1.18+lag)*Math.sin(27*u-3.5*u*u);
 };
 return {
  brace:pulse(0,.21,.23,.43),shut:pulse(.08,.24,1.06,1.28),
  head:wave(0),shoulders:wave(.055),hips:wave(.12),brush:wave(.19),
  shed:ramp(.23,1.12),lift:pulse(1.04,1.28,1.3,1.7),
  puff:pulse(.76,1.32,1.39,2.8)
 };
}

export function shakeSpray(T){
 const coords=[],bursts=[];
 for(let i=0;i<132;i++){
  const side=i%2?1:-1,phase=(i*.618034)%1;
  const start=.29+.13*(i%6)+phase*.073;
  bursts.push({start,side,phase,layer:i%3});
  coords.push(0,0,0);
 }
 const geo=new T.BufferGeometry();
 const pos=new T.Float32BufferAttribute(coords,3);
 geo.setAttribute('position',pos);
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`void main(){
   vec4 eye=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*eye;
   gl_PointSize=clamp(7./max(.1,-eye.z),1.5,6.);
  }`,
  fragmentShader:`void main(){
   vec2 p=gl_PointCoord-.5;
   if(length(p)>.49)discard;
   gl_FragColor=vec4(mix(vec3(.54,.82,1.),vec3(1.),1.-smoothstep(.08,.28,length(p+.14))),.82);
  }`
 });
 const spray=new T.Points(geo,mat);
 spray.visible=false;spray.frustumCulled=false;
 spray.update=(t,wet,low=false)=>{
  let count=0;
  for(const {start,side,phase,layer} of bursts){
   const age=t-start;
   if(age<0||age>.65||phase>wet)continue;
   const height=(low?.63-layer*.065:1.26-layer*.29)+age*(.45+phase*1.63-4.9*age);
   if(height<=.04)continue;
   pos.setXYZ(count++,side*(.19+age*(.83+1.82*phase)),(low?.68-layer*.39:.1-layer*.24)+age*Math.sin(start*162),height);
  }
  geo.setDrawRange(0,count);
  pos.needsUpdate=true;
  spray.visible=count>0;
 };
 return spray;
}

// Shoulder and hip rolls share the spine axis. Keep their independent
// counterweights small enough that the pads stay within reach.
export function lowShake(t){
 const p=shakePose(t);
 const dip=-.045*p.brace-.018*p.shut+.019*p.lift;
 return {...p,dip,frontRoll:.18*p.shoulders,backRoll:.108*p.hips,
  foreShift:.032*p.shoulders,hindShift:.017*p.hips};
}
