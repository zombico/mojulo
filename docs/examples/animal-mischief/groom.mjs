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
export function groom(T,skin,night){
 const {position,color,skinIndex,skinWeight,coat}=skin.geometry.attributes;
 const index=skin.geometry.index;
 const surface=faceDepth(position,index,coat);
 const count=72000,roots=new Float32Array(count*3),tips=new Float32Array(count*4);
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
 for(const [name,data,width] of [['rootPoint',roots,3],['strand',tips,4],['hairTint',tint,3],['skinIndex',bones,4],['skinWeight',weights,4]]){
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
  s.vertexShader='attribute vec3 rootPoint, hairTint; attribute vec4 strand; varying vec3 fibre;\n'+s.vertexShader
   .replace('#include <begin_vertex>','vec3 transformed=rootPoint+position.y*strand.xyz;')
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    mat4 joints=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;
    vec3 tangent=mat3(modelViewMatrix)*mat3(bindMatrixInverse*joints*bindMatrix)*strand.xyz;
    vec2 across=normalize(vec2(-tangent.y,tangent.x)+vec2(.000001));
    gl_Position.xy+=across*position.x*strand.w*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    fibre=hairTint*mix(.90,1.22,position.y)+vec3(.016,.012,.01)*position.y;
   `);
  s.fragmentShader='varying vec3 fibre;uniform float late;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=fibre*mix(vec3(1.),vec3(.35,.47,.89),late);
   #include <opaque_fragment>`);
 };
 const hair=new T.SkinnedMesh(geo,mat);
 hair.name='Grande guard hairs';hair.frustumCulled=false;
 hair.bind(skin.skeleton,skin.bindMatrix);
 skin.add(hair);
 return hair;
}
