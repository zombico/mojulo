// Keep the 01 skeleton, body and decorations. The haircut and face are replaceable.
const originalHead=skull.children.filter(o=>o.material?.defines?.LOCK||o.material?.defines?.FACE||o.material?.defines?.TRIM)
const studio=new T.Group()
skull.add(studio)
const shadowScene=new T.Scene()
const fromLight=new T.OrthographicCamera(-195,195,195,-195,1,1001)
const film=new T.WebGLRenderTarget(768,768,{depthTexture:new T.DepthTexture(768,768)})
const params={
 ...U,acting:{value:expressionMap},occluders:{value:film.depthTexture},
 projection:{value:new T.Matrix4()},keyLocal:{value:new V()},gust:{value:0},
 castStrength:{value:1},laugh:{value:0},jolt:{value:0}
}
const headVertex=`
varying vec3 P,N,L;
varying vec2 tex;
#ifdef HAIR
 attribute vec3 pigment;
 attribute vec3 motion;
 varying vec3 tint;
 varying vec3 flow;
 uniform float clock,gust,drop,jolt;
#endif
void main(){
 vec3 v=position;
 #ifdef HAIR
  tint=pigment;flow=motion;
  float phase=motion.y;
  float f=motion.x, w=sin(1.9*clock+phase-v.y*.011);
  float pulse=pow(max(0.,sin(1.047198*gust-.68*f)),4.)*step(.0001,gust);
  v.x+=f*(pulse*121.+w*10.+6.*sin(clock*3.1+phase)+jolt*31.);
  v.z+=f*(9.*cos(clock*1.63+phase)+drop*step(v.z,0.)-pulse*15.);
  v.y+=f*(7.*w+pulse*27.-.18*drop);
 #endif
 #ifdef LINE
 v+=normal*LINE;
 #endif
 tex=uv;L=v;N=mat3(modelMatrix)*normal;P=(modelMatrix*vec4(v,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const common=`
varying vec3 P,N,L; varying vec2 tex;
uniform vec3 sun,keyLocal; uniform float lit,clay,castStrength;
uniform mat4 projection;
uniform sampler2D occluders;
float occlusion(float bias){
 if(castStrength<.5||clay>.5)return 0.;
 vec3 uv=(projection*vec4(L,1.)).xyz*.5+.5;
 if(any(lessThan(uv.xy,vec2(.003)))||any(greaterThan(uv.xy,vec2(.997))))return 0.;
 float cover=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float z=texture2D(occluders,uv.xy+vec2(float(i),float(j))*.00145).x;
  cover+=smoothstep(bias,bias+.002,uv.z-z);
 }
 return castStrength*smoothstep(.13,.94,cover/9.)*smoothstep(.01,.10,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
}
vec3 finish02(vec3 c,float d,float rim){
 if(clay>.5)return vec3(.91,.835,.84)*(.76+.24*d);
 vec3 night=vec3(.68,.77,.98);
 return mix(c*mix(vec3(1.),night,lit),mix(vec3(1.,.96,.77),vec3(.73,.99,1.),lit),rim);
}
`
const faceFrag=common+`
uniform sampler2D acting;
void main(){
 vec3 n=normalize(N),look=normalize(cameraPosition-P);
 float d=dot(n,sun),orient=dot(n,look);
 float edge=smoothstep(.05,.46,d)*(1.-smoothstep(.19,.44,orient));
 float mask=occlusion(.002);
 float height=smoothstep(-20.,29.,L.y);
 float s=dot(keyLocal,vec3(L.x*.007,L.y*.002,.92));
 float core=smoothstep(-.31,-.28,s);
 vec3 c=mix(vec3(.862,.489,.515),vec3(1.,.781,.723),core);
 c+=.038*vec3(.45,.75,.7)*d;
 c*=1.-vec3(.134,.233,.228)*mask*(.051+.949*height);
 c+=.052*vec3(0.,.55,.67)*(1.-smoothstep(-87.,-21.,L.y));
 if(L.z>42.){
  // Nose accent follows the key across the small sculpted tip.
  float x=L.x*sign(keyLocal.x), y=L.y+51.;
  float spot=abs(x-2.1)+abs(y-.5)*.44;
  c=mix(c,vec3(1.,.964,.812),.95*(1.-smoothstep(2.,2.55,spot)));
  if(y<.6 && y> -6. && abs(x-.72*y)<.54)c=vec3(.71,.309,.311);
  vec2 coord=vec2(.5+L.x*6./1024.,1.-(168.-6.*L.y)/768.);
  vec4 paint=texture2D(acting,clamp(coord,.001,.999));
  c=mix(c,paint.rgb,paint.a);
 }
 gl_FragColor=vec4(finish02(c,d,edge),1.);
}`
function layer(g,fragmentShader,settings,width){
 const solid=new T.Mesh(g,new T.ShaderMaterial({uniforms:params,defines:settings,vertexShader:headVertex,fragmentShader}))
 const border=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:params,defines:{...settings,LINE:width.toFixed(3)},side:T.BackSide,vertexShader:headVertex,
  fragmentShader:common+`void main(){
   float rim=smoothstep(.20,.65,dot(normalize(N),sun));
   gl_FragColor=vec4(mix(vec3(.25,.095,.202),vec3(.99,.57,.38),rim),1.);
  }`
 }))
 studio.add(solid,border)
 return [solid,border]
}
// The profile is a curved contour from the chin through the cheek to the crown.
const contour=new T.CatmullRomCurve3(profile.map(([y,w,z])=>new V(w,y,z)))
const occiput=new T.CatmullRomCurve3(profile.map(([y,w,z,b])=>new V(w,y,b)))
function surface(t,v){
 const a=t*TAU,{x:w,y,z}=contour.getPoint(v),b=occiput.getPoint(v).z
 const x=w*sin(a),k=cos(a)
 const bump=(dx,dy,s)=>Math.exp(-((x/dx)**2+((y-s)/dy)**2))
 const tip=11*bump(6,7.5,-51)+5*bump(7,18,-42)
 const lip=4*bump(15,6,-73)-1.2*bump(17,4,-84)
 return [x,y,.5*(z+b)+.5*(z-b)*(k>0?pow(k,.68):k)+(k>0?tip+lip:0)]
}
const faceMeshes=layer(grid(112,88,surface),faceFrag,{},.74)
function castHair(){
 const direction=params.keyLocal.value.copy(U.sun.value)
 direction.transformDirection(new T.Matrix4().copy(skull.matrixWorld).invert())
 if(!cfg.cast||cfg.mode==="clay")return
 // The artist controls the length of the cast independently of the colour key.
 const projected=direction.clone()
 projected.z=max(.75,projected.z);projected.y=max(.26,projected.y*.8)
 projected.normalize()
 fromLight.position.copy(projected).multiplyScalar(480)
 fromLight.lookAt(0,0,0);fromLight.updateMatrixWorld(true)
 params.projection.value.multiplyMatrices(fromLight.projectionMatrix,fromLight.matrixWorldInverse)
 renderer.setRenderTarget(film);renderer.render(shadowScene,fromLight);renderer.setRenderTarget(null)
}
