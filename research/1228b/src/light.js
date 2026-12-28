// One sunlight atlas for the rendered frames. Project back onto the actual relief,
// including when a receiver crosses a tile boundary. No copies of the leg meshes.
function frameLight(){
 const pixels=512,depth=new T.DepthTexture(3*pixels,pixels,T.UnsignedIntType)
 depth.magFilter=depth.minFilter=T.NearestFilter
 const map=new T.WebGLRenderTarget(pixels*3,pixels,{depthTexture:depth})
 const eye=new T.OrthographicCamera(-1,1,1,-1,.15,52)
 const direction=shared.keyDir.value,solid=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 const project=[0,1,2].map(()=>new T.Matrix4())
 const active=V(),feet=Array.from({length:6},()=>new T.Vector4()),load=[0,0,0]
 const anchors=[0,1,2].map(()=>new T.Vector4())
 const atlas={sunTex:{value:depth},caster:{value:active},lightVP:{value:project},feet:{value:feet},axles:{value:anchors},load:{value:load}}
 Object.assign(shared,atlas)
 function draw(rigs){
  active.set(0,0,0)
  const queue=rigs.filter(m=>m.base.distanceTo(cam.position)<195&&frustum.intersectsSphere(new T.Sphere(m.base,20)))
  if(!queue.length)return
  const old=renderer.autoClear
  renderer.autoClear=false
  world.overrideMaterial=solid
  renderer.setRenderTarget(map)
  renderer.clearDepth()
  for(const m of queue){
   const k=m.id,r=k===2?11.1:7.49
   const aim=m.base.clone().add(V(0,m.span*.38,0))
   eye.left=eye.bottom=-r;eye.top=eye.right=r;eye.updateProjectionMatrix()
   eye.position.copy(aim).addScaledVector(direction,25);eye.lookAt(aim);eye.layers.set(k+2);eye.updateMatrixWorld()
   project[k].multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
   active.setComponent(k,1-ease(cam.position.distanceTo(m.base),113,195))
   anchors[k].set(m.base.x,m.base.z,m.scale,m.state.load)
   load[k]=m.state.brace
   for(let j=0;j<2;j++){
    const f=m.state.soles[j]
    feet[2*k+j].set(f.x,f.z,f.yaw,f.weight)
   }
   map.viewport.set(k*pixels,0,pixels,pixels)
   renderer.setRenderTarget(map);renderer.render(world,eye)
  }
  renderer.autoClear=old;world.overrideMaterial=null;renderer.setRenderTarget(null)
 }
 const library=`
 uniform sampler2D sunTex;
 uniform mat4 lightVP[3];
 uniform vec3 caster;
 uniform vec4 feet[6],axles[3];
 uniform float load[3];
 float maskAt(vec2 uv,float z){
   return step(texture2D(sunTex,uv).r,z);
 }
 float shadowOfFrame(vec3 p,vec3 normal,int j,float radius){
   vec3 v=(lightVP[j]*vec4(p+normal*.024,1.)).xyz*.5+.5;
   if(max(abs(v.x-.5),abs(v.y-.5))>.491||v.z<0.||v.z>1.)return 0.;
   vec2 uv=vec2((v.x+float(j))/3.,v.y);
   float z=v.z-.00067;
   vec2 offset=vec2(1./1536.,1./512.)*radius;
   float value=maskAt(uv,z)*1.6;
   value+=maskAt(uv+offset*vec2(.27,.93),z);
   value+=maskAt(uv+offset*vec2(-.68,.62),z);
   value+=maskAt(uv+offset*vec2(.79,-.41),z);
   value+=maskAt(uv+offset*vec2(-.47,-.79),z);
   value+=maskAt(uv+offset*vec2(.89,.42),z);
   value+=maskAt(uv+offset*vec2(-.98,-.14),z);
   return value/7.6;
 }
 // Contact stays in shade. A projected silhouette only takes away direct sun.
 vec3 grounded(vec3 p,vec3 n,vec3 directFraction){
   vec3 light=vec3(1.);
   for(int i=0;i<3;i++){
    if(caster[i]<=0.)continue;
    vec4 root=axles[i];vec2 d=(p.xz-root.xy)/root.z;
    if(dot(d,d)>484.)continue;
    float shade=caster[i]*shadowOfFrame(p,n,i,1.67);
    light*=mix(vec3(1.),lightMode<.5?vec3(.30,.375,.49):vec3(1.)-.96*directFraction,shade);
    if(dot(d,d)>64.)continue;
    light*=1.-.46*root.w*exp(-.16*dot(d,d));
    for(int f=0;f<2;f++){
     vec4 toe=feet[i*2+f];
     vec2 w=(p.xz-toe.xy)/root.z;
     float c=cos(toe.z),s=sin(toe.z);
     vec2 q=vec2(c*w.x-s*w.y,-s*w.x-c*w.y);
     float r=length(max(vec2(0.),abs(q)-vec2(.57,1.06)));
     light*=1.-toe.w*(.71+.13*load[i])*exp(-3.59*r);
     light+=vec3(.16,.092,.043)*toe.w*load[i]*exp(-41.*pow(abs(r-.41),2.));
    }
   }
   return light;
 }`
 function finish(id,badge){
  const uniforms={...shared,badge:{value:badge},anchor:{value:V()},dirt:{value:0},warning:{value:0},charge:{value:0},jets:{value:0}}
  const vertex=`
   attribute vec2 shelter;
   attribute vec3 tint,stamp;
   attribute float mat;
   varying vec2 basin;
   varying vec3 metal,code,P,N,A; varying float M;
   void main(){
    metal=tint;M=mat;basin=shelter;code=stamp;A=position;
    P=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`
  const fragment=`
   varying vec3 metal,code,P,N,A;
   varying vec2 basin;
   varying float M;
   uniform float warning,charge,dirt,jets,clock;
   uniform vec3 anchor;
   uniform sampler2D stone,badge,land,field;
   void main(){
    vec3 E=normalize(cameraPosition-P),L=keyDir,n=normalize(N);
    vec3 base=metal;
    float bevel=step(5.5,M),polish=1.-step(.42,abs(M-1.));
    float bare=step(.5,M)*(1.-step(2.5,M));
    float glass=1.-step(.35,abs(M-4.));
    float ao=clamp(basin.y,.3,1.);
    vec3 soil=texture2D(land,anchor.xz/3072.+.5).rgb*vec3(.97,.92,.88);
    if(lightMode>.5)soil=mineral(texture2D(ore,anchor.xz/3072.+.5).rgb)*(.46+.39*ridgeSun(anchor+vec3(0.,2.,0.),vec3(0.,1.,0.)));
    vec2 u=A.xy+A.z*vec2(.51,1.04);
    float brushing=.5,grain=.5,flake=0.,stain=.5;
    #ifdef SURFACE
     // Rest-space scratches cannot swim when a joint turns or a foot lifts.
     vec3 aged=texture2D(stone,u*.55+vec2(.42,.39)).rgb;
     vec3 rock=texture2D(field,u*.095+vec2(.03,.42)).rgb;
     brushing=texture2D(stone,u*vec2(.037,1.14)).r;
     grain=aged.r;stain=texture2D(stone,u*.119).r;
     float scratch=texture2D(stone,u*vec2(.077,.469)).r;
     float seam=abs(fract(u.y*4.73+u.x*.25)-.5)*2.;
     float scuff=(1.-smoothstep(.20,.37,scratch))*(1.-smoothstep(.013,.031,seam));
     float chip=grain*.51+stain*.29+rock.g*.11+.14*bevel;
     flake=clamp(smoothstep(.471,.558,chip)+scuff,0.,1.);
     base*=clamp(.995+1.64*(grain-.5)+.32*(brushing-.5)+.67*(stain-.5)+.146*(rock.r-.49),.54,1.29);
     base=mix(base,vec3(.486,.405,.314),flake*.796);
     n=normalize(n+.065*(rock.rbg-vec3(.43,.12,.41))+.085*(aged-vec3(.5)));
    #endif
    if(code.z>.5){
      if(texture2D(badge,code.xy).a<.48)discard;
      base*=.93;
    }
    #if defined(SURFACE) && SLOT==2
     // Abraded red oxide undercoat and coarse embedded ore on lease equipment.
     vec2 scratchUV=A.xy*vec2(.91,1.12)+A.z*vec2(.43,.59);
     float sand=texture2D(stone,scratchUV*.264).r;
     float pits=texture2D(stone,scratchUV*vec2(1.31,.71)).r;
     float dents=(.51-sand)*.72+(.51-pits)*.96+(.47-grain)*.48;
     float scour=smoothstep(.143,.251,dents+.034*bevel);
     float fleck=smoothstep(.167,.26,-dents);
     base*=clamp(1.-dents*.92,.69,1.16);
     base=mix(base,vec3(.095,.061,.046),scour*.734);
     base=mix(base,vec3(.495,.437,.368),fleck*.754);
    #endif
    float altitude=basin.x;
    float soilBand=1.-smoothstep(.02,2.67,altitude+1.8*(stain-.51));
    float dust=clamp((.076+.072*max(n.y,0.)+.331*soilBand+.16*(1.-ao)+dirt*soilBand)*(.43+grain*.96),0.,.82);
    float chrome=mix(.36,1.,polish)*bare*(1.-dust);
    base=mix(base,soil*.59+vec3(.043,.03,.02),dust);
    vec3 V=reflect(-E,n);
    float edge=pow(1.-max(0.,dot(n,E)),3.6);
    float front=max(0.,dot(L,n));
    float sunbeam=1.;
    if(caster[SLOT]>0.)sunbeam-=.907*caster[SLOT]*shadowOfFrame(P,n,SLOT,.77);
    vec3 dome=mix(.59*soil+vec3(.079,.058,.069),vec3(.526,.646,.785),smoothstep(-.79,.98,n.y));
    vec3 key=vec3(1.18,.94,.71);
    vec3 skyLight=mix(soil*.49+vec3(.045),vec3(.285,.423,.61),smoothstep(-.18,.26,V.y));
    skyLight+=vec3(.63,.46,.288)*pow(1.-abs(V.y),12.);
    if(lightMode>.5){
     float high=ridgeSun(P,n);
     sunbeam*=high;
     dome=indirect(n,soil)+workLights(P,n,SLOT==0?0.:1.);
     key=keyRgb;
     skyLight=mix(dustRgb*(.29+soil*.52),softRgb*.78,smoothstep(-.19,.32,V.y));
     skyLight+=keyRgb*high*.6*pow(max(0.,dot(V,keyDir)),8.);
     skyLight+=vec3(.86,.394,.176)*pow(max(0.,dot(V,marsDir)),17.);
     skyLight+=vec3(.15,.192,.23)*pow(1.-abs(V.y),9.);
    }
    vec3 rgb=base*(dome*ao*.918+key*sunbeam*front*(.73+.27*ao));
    rgb=mix(rgb,skyLight*(.48+.3*grain)*ao,chrome*.63+glass*.46);
    float spec=pow(max(0.,dot(n,normalize(L+E))),mix(26.,105.,chrome)*(.53+grain));
    rgb+=key*spec*sunbeam*(.142+bevel*.28+.439*chrome+.36*flake)*(1.-dust);
    rgb+=skyLight*(edge*(.33+.36*bare)+.051+bevel*.16)*ao;
    if(lightMode<.5)rgb+=vec3(.151,.206,.306)*max(0.,dot(n,vec3(.83,.53,.18)))*ao*(.34+.59*edge);
    else {
     vec3 rim=normalize(vec3(-keyDir.x,.42,-keyDir.z));
     rgb+=softRgb*max(0.,dot(n,rim))*ao*(.09+.24*edge);
     rgb+=dustRgb*max(0.,dot(n,marsDir))*edge*.32;
    }
    rgb+=vec3(.073,.068,.056)*smoothstep(0.,1.,front)*sunbeam;
    rgb+=vec3(.035,.27,.41)*jets*exp(-.96*abs(altitude-5.36))*max(0.,dot(n,normalize(P-anchor+vec3(0.,.1,0.))));
    #if SLOT==2
     rgb*=vec3(.97,.965,.96);
     rgb+=vec3(.17,.11,.061)*(lightMode<.5?1.:sunbeam)*pow(edge,1.76)*clamp(1.34*dot(n,L),0.,1.)*ao;
    #endif
    if(abs(M-3.)<.35)rgb=metal*1.29+vec3(.13,.085,.04);
    if(abs(M-7.)<.35)rgb=mix(vec3(.15,.044,.01),vec3(1.48,.32,.04),warning);
    if(abs(M-8.)<.35)rgb=mix(metal*1.47,vec3(1.58,.039,.004),warning*.842);
    if(abs(M-9.)<.35)rgb=mix(metal*.76,vec3(.99,.46,1.76),charge);
    if(abs(M-10.)<.35)rgb=metal*(.81+.48*warning)+vec3(.43,.05,.01);
    rgb=rgb/(1.+.31*max(vec3(0.),rgb-.59));
    gl_FragColor=vec4(haze(rgb,P),1.);
   }`
  const material=rich=>shader(vertex,haze+library+fragment,{name:"armour",uniforms,defines:rich?{SLOT:id,SURFACE:1}:{SLOT:id}})
  return {uniforms,base:material(false),detail:material(true)}
 }
 return {draw,finish,library}
}
