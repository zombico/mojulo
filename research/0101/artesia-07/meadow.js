// The 3.3 grass bed runs at the crossing's fixed step, independently of view, palette and render rate.
function footprint7(){
 const config=resolveGrassContact({recover:1.55,body:.77,land:3.4},{cell:.2,reach:16,impacts:2})
 let bed=grassContact(config)
 function reset(){bed=grassContact(config)}
 function step(s,vy){
  bed.follow(s.x,s.z);bed.recover(1/60)
  if(s.mode==='foot'&&s.y>.65&&!onTower(s.x,s.z)){
   const impact=bed.landing(vy,s.vy)
   if(impact>0)bed.impact(s.x,s.z,impact,s.t/60)
   bed.stamp(s.x,s.z,config.body,s.vx,s.vz,1)
  }
  bed.ringing(s.t/60)
 }
 return {step,reset,config,get bed(){return bed}}
}
function meadow7(scene,pathDist,grove,look,prints){
 let seed=1733
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Log-spaced 3.3 bend table, RG8 channels for lateral displacement and lost height.
 const data=Uint8Array.from(flexData,(n,i)=>Math.max(0,i%2?-n:n))
 const bend=new T.Data3DTexture(data,16,9,14)
 bend.format=T.RGFormat;bend.minFilter=bend.magFilter=T.LinearFilter;bend.needsUpdate=true
 const n=prints.bed.N,marks=new T.DataTexture(new Uint8Array(n*n*4),n,n)
 marks.minFilter=marks.magFilter=T.LinearFilter
 const u={look,drama:lighting9.enabled,bend:{value:bend},marks:{value:marks},origin:{value:new T.Vector2()},time7:{value:0},
 span:{value:n*prints.bed.cell},pulses:{value:[new T.Vector4(),new T.Vector4()]}}
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:`
 precision highp sampler3D;
 attribute vec4 stem7;attribute vec4 trait7;
 uniform sampler3D bend;uniform sampler2D marks;
 uniform vec2 origin;uniform float time7,span,look,drama;uniform vec4 pulses[2];
 varying vec3 ink; varying vec3 vein;
 vec2 wave(vec4 event7, vec2 base,float t){
  if(event7.w<.001)return vec2(0.);
  vec2 delta=base-event7.xy;float r=length(delta),age=t-event7.z;
  float d=(r-6.*age)/.7;
  return delta/max(.01,r)*6.*event7.w*exp(-age/.8-d*d)/sqrt(1.+r);
 }
 void main(){
  vec3 root=stem7.xyz;vec2 b=root.xz;
  float h=position.y,t=time7,ph=trait7.x,style=trait7.w;
  float dist=distance(root,cameraPosition);
  // The horizontal components of air7, with a moving front and smaller ripples along it.
  float gust=1.+.28*sin(t*.54+b.x*.051)+.13*sin(t*1.37+b.y*.16);
  vec2 air=vec2(2.2*gust+sin(b.y*.08),-3.65*gust);
  float front=sin(dot(b,vec2(.54,-.73))-t*3.35+sin(.62*b.x+.31*b.y-t*.7)*1.27);
  float sweep=smoothstep(-.48,.97,front);
  float ripple=sin(.79*b.y+1.48*b.x-2.4*t+ph*.29);
  vec2 wind=air*(.055+.246*sweep+.037*ripple)+vec2(.24*sin(.8*b.y-t*2.7+ph*.12),0.);
  vec2 uv=(b-origin)/span;
  vec3 foot=vec3(0.);
  if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))){
   foot=texture2D(marks,uv).rgb;foot.yz=(foot.yz*255.-127.)/127.;
  }
  vec2 load=wind+foot.yz*10.+wave(pulses[0],b,t)+wave(pulses[1],b,t);
  float force=length(load);
  float flex=(look<.5?3.15:look<1.5?2.22:3.5)+trait7.y*.74;
  vec3 table=vec3(log(1.+min(force,12.))/log(13.)*15.,h*8.,log(1.+flex)/log(8.)*13.);
  vec2 bow=texture(bend,(table+.5)/vec3(16.,9.,14.)).rg;
  float head=step(.84,style);
  float nearFade=smoothstep(.76,2.35,dist);
  float reach=nearFade*stem7.w*(look<.5?1.:look<1.5?1.51:1.15)*(1.+head*.44);
  float width=nearFade*(look<.5?.029:look<1.5?.023:.027)*(.76+.64*trait7.y);
  float plume=position.z*head;
  vec2 dir=vec2(cos(ph),sin(ph));
  vec2 across=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x)+.48*dir);
  vec3 p=root;
  p.xz+=reach*(bow.x*load/max(.001,force)+dir*h*h*.33*(1.-bow.x));
  p.y+=reach*(h-bow.y);
  float bladeWidth=(1.-.87*h)*(1.+.17*sin(3.14159*h));
  p.xz+=across*position.x*width*(bladeWidth+plume*(look<.5?.38:.78));
  p.xz+=across*width*sin(h*3.14159)*sin(ph*3.15+.52*t)*.77;
  vein=vec3(position.x,plume,h);
  float v=clamp(.22+.32*trait7.z+.16*trait7.y+.27*h+.16*sweep-.28*foot.x,0.,1.);
  vec3 low,mid,high,seed;
  if(look<.5){
   low=vec3(38.,92.,88.);mid=vec3(112.,176.,56.);high=vec3(164.,210.,70.);seed=vec3(252.,250.,188.);
   if(v<.41)mid=vec3(62.,132.,70.);
   if(v>.84)high=vec3(214.,236.,128.);
  }else if(look<1.5){
   low=vec3(102.,54.,63.);mid=vec3(209.,116.,48.);high=vec3(255.,208.,79.);seed=vec3(255.,245.,185.);
  }else{
   low=vec3(15.,27.,66.);mid=vec3(25.,86.,122.);high=vec3(59.,181.,168.);seed=vec3(137.,255.,244.);
  }
  vec3 c=mix(mix(low,mid,smoothstep(.13,.62,v)),high,smoothstep(.6,1.,v));
  c=mix(c,seed,plume*(.56+.44*sweep));
  if(look>1.5)c+=vec3(55.,34.,91.)*smoothstep(.94,1.,v)*h;
  vec3 farInk=look<.5?vec3(132.,190.,101.):look<1.5?vec3(237.,176.,102.):vec3(45.,73.,133.);
  ink=mix(c,farInk,smoothstep(7.,37.,dist)*.57)/255.;
  if(drama>.5&&look<1.5){
   float band=.5+.28*sin(p.x*.31+p.z*.29)+.22*sin(.72*p.z-.29*p.x);
   ink*=mix(vec3(.37,.35,.63),vec3(1.26,.86,.46),smoothstep(.31,.84,band*.59+h*.41));
   ink+=vec3(.18,.078,.036)*h*h;
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying vec3 ink;varying vec3 vein;
 void main(){
  vec3 rgb=ink*(.953+.067*vein.x);
  float whisker=.5+.5*sin(vein.z*179.-abs(vein.x)*3.);
  if(vein.y>.26&&abs(vein.x)>.74+.21*whisker)discard;
  rgb+=vec3(.048,.041,.015)*vein.y*whisker;
  gl_FragColor=vec4(rgb,1.);
 }`})
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,.4,0,1,.4,0,-1,.72,0,1,.72,0,-1,.86,1,1,.86,1,0,1,1],3))
 geom.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6,5,7,6,6,7,8,0,1,4,1,5,4,4,5,8])
 const tiles=[]
 for(let i=-48;i<48;i+=8)for(let j=-56;j<56;j+=8){
  const roots=[],traits=[]
  for(let k=0;k<495;k++){
   const x=i+roll()*8,z=j+roll()*8,y=earth(x,z)
   const road=pathDist(x,z)
   if(y<1.65||road<1.31+roll()*.25||Math.hypot(x,z+42)<5.1||Math.hypot(x+15,z-14)<3.99||
      Math.abs(x+29-1.6*Math.sin(z*.27))<2.3&&Math.abs(z)<10||
      Math.hypot(earth(x+.23,z)-earth(x-.23,z),earth(x,z+.23)-earth(x,z-.23))>.346)continue
   const tone=.5+.23*Math.sin(.66*x+.34*z)+.16*Math.sin(z*1.14-x*.67)+.11*Math.cos(.44*x+z*1.31)
   if(tone<.21&&roll()<.47)continue
   const h=(.196+.285*tone+.165*roll())*(road<1.66?.75:1)
   const angle=roll()*6.28,tuft=roll(),heads=roll()>.76
   for(let l=0;l<6;l++){
    const a=angle+l*2.4,r=.05+roll()*.22,u=x+r*Math.cos(a),v=z+r*Math.sin(a),ground=earth(u,v)
    if(Math.abs(y-ground)>.168||pathDist(u,v)<1.21)continue
    roots.push(u,ground-.046,v,h*(.68+roll()*.56))
    traits.push(a,tuft,tone,heads&&l===0?.95:.24)
   }
  }
  if(!roots.length)continue
  const g=new T.InstancedBufferGeometry()
  g.setIndex(geom.index);g.setAttribute('position',geom.attributes.position)
  g.setAttribute('stem7',new T.InstancedBufferAttribute(new Float32Array(roots),4))
  g.setAttribute('trait7',new T.InstancedBufferAttribute(new Float32Array(traits),4))
  g.boundingSphere=new T.Sphere(new T.Vector3(i+4,earth(i+4,j+4)+.5,j+4),10)
  const plants=new T.Mesh(g,mat);scene.add(plants);tiles.push([plants,i+4,j+4,roots.length/4])
 }
 function update(s,t,eye){
  u.time7.value=t
  const bed=prints.bed
  bed.pack(marks.image.data);marks.needsUpdate=true;u.origin.value.set(...bed.origin())
  const events=bed.ringing(s.t/60)
  for(let j=0;j<2;j++)u.pulses.value[j].set(...(events[j]||[0,0,0,0]))
  for(const [p,x,z,count] of tiles){
   const d=Math.hypot(eye.x-x,eye.z-z)
   p.visible=d<33
   if(p.visible){
    p.geometry.instanceCount=Math.ceil(count*cap((27-d)/18,.036,1))
    p.geometry.setDrawRange(d<14?0:21,d<14?21:9)
   }
  }
 }
 return {update}
}
