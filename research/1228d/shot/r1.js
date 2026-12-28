const r1=(()=>{
 const b=rhino.by.backR,root=group(b.e)
 root.position.copy(V(...rhino.mounts.backR.at).sub(b.rest))
 let seed=1592
 const field=new T.Data3DTexture(Uint8Array.from({length:32768},()=> (seed=Math.imul(seed,1664525)+1013904223)>>>24),32,32,32)
 field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
 field.magFilter=field.minFilter=T.LinearFilter
 field.format=T.RedFormat
 field.needsUpdate=true
 const bounds={value:V()},time={value:0},gas=mesh(new T.BoxGeometry(8,9,8).translate(0,3.5,0),shader(`
 uniform vec3 extent;
 varying vec3 P,E;
 void main(){
   E=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
   P=position*extent;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
 }`,`
 precision highp sampler3D;
 uniform vec3 extent;
 varying vec3 P,E;
 uniform sampler3D soot;
 uniform float q;
 float n(vec3 v){return texture(soot,v/32.).r-.5;}
 void main(){
  vec3 d=normalize(P-E);
  vec3 farFace=((vec3(0.,3.5,0.)+sign(d)*vec3(4.,4.5,4.))*extent-P)/d;
  float stride=min(min(farFace.x,farFace.z),farFace.y)/30.;
  float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec3 X=P+d*j*stride,sum=vec3(0.);
  float through=1.,blast=1.-exp(-q*24.),spread=1.-exp(-q*7.);
  float front=.44+2.44*blast+1.45*q;
  float R=.36+1.26*spread+.48*q;
  float fade=1.-smoothstep(.12,1.58,q);
  float hot=1.-smoothstep(.038,.34,q);
  for(int i=0;i<30;i++,X+=d*stride){
   vec3 p=X-vec3(q*.68,q*.87,q*.15);
   float h=p.y,r=length(p.xz);
   if(h<-.76||h>front+1.6||r>R*1.84)continue;
   vec3 v=(p-vec3(.0,blast*.77+spread*.84,0.))*(2.65/(1.+spread+q));
   v.y-=1.17*q;
   float c=n(v),f=n(v.zxy*2.18+q),g=n(v.yzx*4.82-q);
   float noise=c+.54*f+.29*g+.16*n(v*10.21);
   float a=atan(p.x,p.z);
   float flute=cos(7.*a+1.3*c)*.115+.087*cos(a*13.);
   float cloud=1.-length(vec2((h-.58*front)/(.56*front),r/R));
   float burst=.79-length(vec2((h-.54*spread-.15)/(.28+.69*spread),r/(.39+2.45*spread)))+flute;
   float jet=1.-r/(.33+.18*h)-pow(abs(h/front),4.)-.4*spread;
   float shape=max(max(cloud,burst),jet);
   float w=shape+noise*(.86+.17*spread);
   float foot=smoothstep(-.03-.52*spread,.083,h+.1*q);
   float ash=smoothstep(-.085,.45,w)*foot;
   if(ash<.002)continue;
   float fire=hot*max(.0,.28+shape+noise*.57+.23*jet-.31*spread);
   float light=clamp(.46+.35*(h/front)+.78*p.x/R+.55*f-.49*w,.0,1.);
   vec3 rgb=mix(vec3(.095,.083,.103),vec3(.83,.62,.445),light*light);
   rgb+=vec3(.98,.31,.061)*hot*(.78+.5*w);
   rgb+=vec3(1.86,1.46,.79)*fire+vec3(.5,.89,1.25)*fire*fire;
   float alpha=1.-exp(-stride*ash*fade*(1.62+6.*hot)/(1.+1.3*q));
   sum+=rgb*(through*alpha);
   through*=1.-alpha;
   if(through<.013)break;
  }
  gl_FragColor=vec4(sum/max(.00001,1.-through),1.-through);
 }`,{transparent:true,depthWrite:false,uniforms:{soot:{value:field},q:time,extent:bounds}}),root)
 const glare=glow(root,0xff8730,8,[0,.77,0])
 gas.renderOrder=1
 glare.renderOrder=2
 return(t,p,q)=>{
  for(let i=0;i<blobs;i++)flashes[i].visible=false
  root.visible=q>=0&&q<1.58
  if(!root.visible)return
  time.value=q
  const spread=1-exp(-q*7),w=min(1,(1.08+2.34*spread+1.35*q)/4)
  bounds.value.set(w,min(1,(1.84+2.74*(1-exp(-24*q))+2.32*q)/8),w)
  glare.material.opacity=1.31*(1-ease(q,.037,.26))
  glare.scale.setScalar(5+4*ease(q,0,.12))
 }
})()
