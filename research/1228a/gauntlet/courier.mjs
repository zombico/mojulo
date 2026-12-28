// A small courier rig standing on the same floor as the keeper. Its feet
// follow travelled metres. Switching views and pausing consume no motion.
export function courier(T,scene,world){
 const root=new T.Group(),v=(...a)=>new T.Vector3(...a)
 scene.add(root)
 const power={value:1},flame={value:v()},base={value:v()}
 const mats=new Map()
 function ink(rgb){
  if(mats.has(rgb))return mats.get(rgb)
  const m=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(rgb)},power,flame,base},
   vertexShader:`varying vec3 N,P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`uniform vec3 tint,flame,base;uniform float power;varying vec3 N,P;
   void main(){
    vec3 n=normalize(N),d=flame-P;float l=power*max(0.,dot(n,normalize(d)))/(.37+dot(d,d));
    float rim=pow(1.-abs(dot(n,normalize(cameraPosition-P))),3.);
    vec3 col=tint*(vec3(.27,.41,.60)+max(0.,dot(n,normalize(vec3(.5,.9,-.6))))*vec3(.86,1.,1.17)
      +max(0.,dot(n,normalize(vec3(-1.,.3,.35))))*vec3(.83,.39,.14)+l*vec3(2.7,1.28,.35));
    col*=.97+.03*cos(283.*P.y+64.*P.x);
    gl_FragColor=vec4(col+rim*vec3(.05,.12,.15),1.);
   }`})
  mats.set(rgb,m);return m
 }
 function group(g,x,y,z){const o=new T.Group();g.add(o);o.position.set(x,y,z);return o}
 function obj(g,geo,color,x,y,z){const o=new T.Mesh(geo,ink(color));o.position.set(x,y,z);g.add(o);return o}
 const tube=(g,x,y,z,r,R,h,c)=>obj(g,new T.CylinderGeometry(r,R,h,12),c,x,y,z)
 const box=(g,x,y,z,a,b,c,col)=>obj(g,new T.BoxGeometry(a,b,c),col,x,y,z)
 function ball(g,x,y,z,a,b,c,col){const o=obj(g,new T.SphereGeometry(1,16,10),col,x,y,z);o.scale.set(a,b,c);return o}
 const teal=0x307572,dark=0x121c2b,hem=0x67bcc0,red=0xe2522e,leather=0x603323,tape=0xd8b170
 const body=group(root,0,.79,0)
 tube(body,0,-.07,0,.136,.239,.38,teal)
 tube(body,0,-.253,0,.234,.242,.021,hem)
 tube(body,0,.196,0,.197,.132,.409,teal)
 tube(body,0,.02,0,.176,.165,.11,dark)
 tube(body,0,.02,0,.18,.172,.016,tape)
 const sash=box(body,0,.235,.149,.048,.34,.027,hem);sash.rotation.z=.51
 const head=group(body,0,.513,.018)
 ball(head,0,.018,-.01,.16,.183,.163,0x15363d)
 ball(head,0,.031,.061,.132,.13,.125,0xbe8361)
 ball(head,0,-.021,.102,.135,.074,.103,0x132933)
 for(const x of [-.061,.061])box(head,x,.046,.178,.036,.011,.009,dark)
 tube(head,0,.132,0,.12,.245,.07,dark);tube(head,0,.1,0,.247,.248,.012,hem)
 tube(head,0,.173,0,.05,.127,.036,teal)
 ball(body,0,.405,0,.18,.067,.17,red)
 const tails=[-1,1].map(i=>{const ribbon=group(body,i*.047,.408,-.12);box(ribbon,0,-.19,0,.063,.41,.023,red);return ribbon})
 const pack=group(body,0,.22,-.22)
 box(pack,0,0,0,.37,.375,.189,leather)
 for(const x of [-.112,.112])box(pack,x,0,0,.023,.391,.203,tape)
 for(const y of [-.152,.147])box(pack,0,y,0,.385,.017,.209,dark)
 const links=[-1,1].map(sign=>{
  const hip=group(root,.096*sign,.745,0)
  tube(hip,0,-.151,0,.105,.082,.319,dark)
  const shin=group(hip,0,-.318,0)
  tube(shin,0,-.16,0,.071,.052,.344,0x2e3542)
  for(let j=0;j<4;j++)tube(shin,0,-.123-j*.046,0,.076-j*.005,.076-j*.005,.018,0x827b62)
  box(shin,0,-.355,.04,.128,.11,.224,dark)
  const arm=group(body,.177*sign,.332,0)
  tube(arm,0,-.129,0,.096,.109,.28,teal)
  tube(arm,0,-.247,0,.112,.114,.026,hem)
  const wrist=group(arm,0,-.257,0)
  tube(wrist,0,-.1,0,.071,.051,.211,dark)
  ball(wrist,0,-.22,0,.055,.064,.057,leather)
  return {arm,hip,shin,sign,wrist}
 })
 const shade=new T.Mesh(new T.PlaneGeometry(1.6,.91),new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.003,.008,.011,.8*exp(-5.*dot(q,q)));}'}))
 shade.rotation.x=-Math.PI/2;scene.add(shade)
 return function draw(s,lamp){
  const {x,z}=s.runner,y=world.floor(x,z)
  const t=s.tick/60,moving=s.phase==='crossing',exposed=s.phase==='exposed'
  const gait=moving?Math.min(1,.48+100/s.duration):0
  const phase=2*Math.PI*s.steps/s.duration*3.18
  root.position.set(x,y+.015,z);root.rotation.y=moving?-Math.PI/2:-1.93
  shade.position.set(x,y+.011,z)
  base.value.copy(root.position);flame.value.set(lamp.x,lamp.y,lamp.z);power.value=+lamp.lit
  body.rotation.x=.06+.24*gait+(exposed?.24:0)
  body.position.y=.78+.025*gait*Math.cos(2*phase)+.009*Math.sin(t*2)
  pack.scale.setScalar(s.body==='Laden'?1.43:s.body==='Runner'?.6:1)
  head.rotation.y=moving?.14:Math.sin(t*1.3)*.24
  for(const [i,o] of tails.entries())o.rotation.x=.53+gait*.86+.21*Math.sin(8*t+i)
  for(const {hip,arm,sign,shin,wrist} of links){
   const a=sign*Math.sin(phase)
   hip.rotation.x=.62*a*gait+.06;shin.rotation.x=.08+Math.max(0,sign*Math.cos(phase))*.96*gait
   arm.rotation.x=-.64*a*gait-.26;arm.rotation.z=.16*sign;wrist.rotation.x=-.32-.72*gait
  }
 }
}
