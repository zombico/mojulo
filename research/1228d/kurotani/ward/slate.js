import {pools} from 'gas'
export function build(T,scene,machine){
 const {abs,min,max,sin,cos,PI,hypot,floor:round}=Math
 let seed=7844
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), signed=()=>rand()*2-1
 const {answers:{road,gate,run,rise,steps,top,river,inn,market}}=machine({
  road:r=>r('lanes')*1.8+.8, gate:r=>-r('plots')*6,
  steps:r=>r('high')?50:30, run:r=>r('steps')*.28, rise:r=>r('steps')*.185,
  top:r=>r('gate')-r('run')-2,river:r=>r('road')/2+1.85,
  inn:r=>-r('road')/2-.25,market:r=>r('river')+1.8
 })({lanes:5,plots:3,high:true})
 const V=(...a)=>new T.Vector3(...a), add=o=>(scene.add(o),o), sides=[-1,1]
 const ridge=new T.CylinderGeometry(.5,.5,1,5,1,true),lights=[],batches=new Map(), dummy=new T.Object3D()
 const cube=new T.BoxGeometry(), rock=new T.IcosahedronGeometry(.5), ball=new T.SphereGeometry(.5,14,10), post=new T.CylinderGeometry(.5,.5,1,7)
 function put(g,c,x,y,z,w,h,d,a=0,b=0,e=0,k=0){
  // Cull local cells as groups, with separate distant mountain sectors
  let layer=max(w,h,d)>100?3:h>20||hypot(x,z)>45?2:0
  let key=layer===2?round(Math.atan2(z,x)*1.5):round((x+3)/10)+32*round(z/11)
  if(layer===0&&g===peak)key=round(z/16)
  let id=g.id+':'+layer+':'+key
  if(!batches.has(id))batches.set(id,[g,[],layer])
  dummy.position.set(x,y,z)
  dummy.rotation.set(a,b,e,'YXZ')
  dummy.scale.set(w,h,d)
  dummy.updateMatrix()
  let color=new T.Color(c).convertLinearToSRGB()
  color.r+=2*k
  batches.get(id)[1].push([dummy.matrix.clone(),color])
 }
 const wood=0x674535,black=0x291f20,tile=0x283143,red=0xc4482a,gold=0xe9984d,stone=0x68717a,paper=0xffbd69
 const box=(...a)=>put(cube,...a)
 const pole=(c,x,y,z,w,h)=>put(post,c,x,y,z,w,h,w)
 // Periodic stone courses and multiscale surface roughness
 let n=512,map=new Uint8Array(n*n*4),cells=Array.from({length:64},()=>[signed()*.34,signed()*.35,rand()])
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let u=x/64,v=y/64,m=10,j=10,t=0,i=4*(x+n*y)
  for(let a=round(u)-1;a<=round(u)+1;a++)for(let b=round(v)-1;b<=round(v)+1;b++){
   let [p,q,r]=cells[(a+8)%8+8*((b+8)%8)],d=hypot(a+.5+p-u,b+.5+q-v)
   if(d<m){j=m;m=d;t=r}else j=min(j,d)
  }
  map.set([rand()*255,min(1,j-m)*255,t*255,255],i)
 }
 for(let i=0;i<n*n;i++){
  const a=4*i,b=4*((i+n+1)%(n*n)),c=4*((i+n*n-n-1)%(n*n))
  map[a+3]=min(255,max(0,127+13*(map[b+1]-map[c+1])))
 }
 const tex=new T.DataTexture(map,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipMapLinearFilter
 tex.generateMipmaps=tex.needsUpdate=true
 let clock={value:0},flash={value:0}
 let detail={value:1}
 const material=new T.ShaderMaterial({
 uniforms:{pool:{value:null},returning:{value:0},noiseMap:{value:tex},lamps:{value:lights},time:clock,flash,quality:detail},
 vertexShader:`
 varying vec3 p,N,C,A;
 flat varying float kind;
 void main(){
 mat3 m=mat3(instanceMatrix);
 p=(instanceMatrix*vec4(position,1.)).xyz;
 N=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
 C=instanceColor;
 kind=floor(C.r*.5);C.r-=kind*2.;
 A=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec3 p,N,C,A;
 flat varying float kind;
 uniform float time,flash,quality;
 uniform sampler2D noiseMap,pool;uniform float returning;
 uniform vec3 lamps[18];
 float f(vec2 t){return textureLod(noiseMap,t/512.,0.).r-.5;}
 float fb(vec2 t){return f(t)+f(t*2.1)*.55+f(t*4.1)*.3+f(t*8.1)*.18;}
 vec4 outputColor(vec3 c){
   c=max(c,vec3(.0));
   return vec4(c*c*(.79+.21*c),1.);
 }
 float arc(float x){return .0012/(abs(x)+.00075);}
 void main(){
 vec3 v=p-cameraPosition;
 float d=length(v);v/=d;
 vec3 n=normalize(N),l=normalize(vec3(.26,.65,-.64));
 vec2 uv=p.xz+p.y*vec2(.39,.83);
 vec3 fog=vec3(.365,.505,.71)+flash*.19;
 if(kind>5.5){
 vec2 u=v.xy/max(.01,abs(v.z));
 vec2 q=v.xz/(.34+abs(v.y))*11.+time*.025;
 float h=fb(q)+.5*fb(q*3.7)+.25*fb(q*13.);
 float bolt=0.;
 if(v.z<0.&&u.x>.15&&u.x<1.2){
 float x=u.x-.388-.45*u.y-.033*fb(vec2(u.y*32.,5.))-.008*fb(vec2(u.y*126.,1.));
 bolt=arc(x)+.27*exp(-79.*x*x);
 float a=.018*fb(vec2(u.y*45.,3.));
 bolt+=.46*arc(u.x-.754+.49*u.y+a)*smoothstep(.28,.395,u.y)*(1.-smoothstep(.4,.41,u.y));
 bolt+=.47*arc(u.x-.061-1.21*u.y+a)*smoothstep(.31,.4,u.y)*(1.-smoothstep(.43,.45,u.y));
 bolt+=.18*arc(u.x-.613+.13*u.y-a)*smoothstep(.27,.36,u.y)*(1.-smoothstep(.36,.39,u.y));
 }
 gl_FragColor=outputColor(fog*(.87-.66*v.y+h*.44+flash*.55)+vec3(.62,.75,1.)*bolt*flash);return;
 }
 float m=fb(uv*2.);
 float s=texture(noiseMap,uv*(64./512.)).r-.5;
 if(d>33.&&kind>4.5){
 float w=fb(p.xz*.095+p.y*vec2(.27,.45)+time*.027);
 float band=smoothstep(.1,.7,.42+w*.58+.38*sin(.51*p.y+.09*p.x));
 float mist=clamp((d-31.)*.007+.36*band+.14*m,.04,.89);
 gl_FragColor=outputColor(mix(C*(.42+.2*m+.27*n.y),fog,mist));return;
 }
 vec3 base=C;
 float wet=.092,ao=.91,shine=0.,puddle=0.;
 vec2 tilt=vec2(m,s)*.067;
 bool road=kind>.5&&kind<1.5;
 bool stream=kind>1.5&&kind<2.5;
 if(kind<.5){
 float t=p.x+p.z;
 vec2 woodUV=mix(vec2(t*126.,p.y*2.7),p.xz*vec2(3.,123.),abs(n.y));
 float grain=texture(noiseMap,woodUV/512.).r-.5;
 grain+=.38*f(woodUV*.4);
 float seam=smoothstep(.01,.065,abs(fract(t*6.7)-.5));
 base*=(.98+grain*.53+s*.31+m*.31)*(.67+.33*mix(seam,1.,abs(n.y)));
 wet=.13+.25*max(n.y,0.);
 if(p.x< -2.47&&p.x> -8.52&&p.z< -1.&&p.z> -7.&&p.y<2.5){
  wet=.01;ao=.63;
  if(n.y>.98&&p.y<.25){
   vec2 desk=abs(p.xz+vec2(5.9,3.52));
   float shadow=length(max(desk-vec2(.38,.75),0.));
   float weave=texture(noiseMap,p.xz*vec2(.009,.58)).r;
   base=C*(.78+.15*weave+.16*m)*(.49+.51*smoothstep(.0,.66,shadow));
   base*=.67+.33*smoothstep(.0,.54,min(2.97-abs(p.z+4.),p.x+8.5));
  }
 }
 }else if(road){
 vec2 u=uv/vec2(5.7,3.92)+.018*m+.0035*s;
 vec4 b=textureLod(noiseMap,u,0.);
 float edge=smoothstep(.009,.055,b.g);
 float bevel=exp(-46.*abs(b.g-.083));
 puddle=smoothstep(.19,.48,m*.64+.38*(1.-b.b)+.055*s);
 base*=mix(.37,.84,edge)*(.48+b.b*.66+.49*s+.34*m);
 wet=(.45+.52*puddle+.2*bevel)*mix(.36+.64*edge,1.,puddle);
 shine=bevel*(.055+.23*b.a)+.031*puddle;
 if(p.x<8.35)ao*=.41+.59*smoothstep(.0,1.19,5.22-abs(p.x+min(p.z+8.,0.)*.2));
 tilt=vec2(f(uv*12.),m)*.072+vec2(s,f(uv*61.))*.098;
 tilt*=1.1-.78*puddle;
 tilt+=(b.a-.5)*bevel*.16;
 if(quality>.27){
 vec2 cell=uv*2.6;
 vec2 id=floor(cell);
 float phase=fract(time*1.7+f(id*8.)*8.);
 vec2 offset=fract(cell)-.5-vec2(f(id),f(id*3.))*.48;
 float ring=exp(-115.*abs(length(offset)-phase*.26))*(1.-phase);
 shine+=.46*ring;tilt+=ring*offset;
 }
 }else if(stream){
 wet=.94;
 m=fb(uv*vec2(6.,18.)-vec2(0.,time*9.));
 shine=.09+.62*smoothstep(.22,.61,m)+.15*s;
 base*=.57+.71*m;
 tilt=vec2(s,m)*.38;
 }else if(kind<3.5){base*=.97+.46*m+.48*s;wet=.41;}
 else if(kind<4.5){
 float fall=dot(A,A)-.25;
 if(abs(fall)<.054&&C.b>.23){
  float rings=smoothstep(.36,.49,abs(fract(A.y*14.+.5)-.5));
  base*=1.-rings*.39*(1.-smoothstep(8.,17.,d));
 }
 base*=1.08+.11*s+.2*m-fall*.99;
 base.gb*=vec2(.93,.75)+.21*(1.-fall*4.);
 gl_FragColor=outputColor(mix(base,fog,min(.48,d*.004)));return;
 }
 else{base*=1.19+.7*m+.52*s;wet=.17;}
 vec3 R=reflect(v,normalize(n+vec3(tilt.x,0.,tilt.y)*wet));
 vec3 sky=vec3(.42,.61,.97)*(1.+flash);
 vec3 col=base*(vec3(.215,.248,.314)+sky*(.094+.39*max(dot(n,l),0.)))*ao;
 float horizon=smoothstep(-.2,.5,R.y);
 float glint=pow(max(dot(l,R),0.),19.);
 float rim=pow(1.-clamp(dot(-v,n),0.,1.),4.);
 col+=sky*ao*(shine+wet*(.124*horizon+.29*glint+.31*rim*max(.0,n.y+.2))*(road?.67:1.));
 vec3 amber=vec3(1.,.541,.171);
 bool mirror=(road||stream)&&n.y>.95;
 vec2 axis=normalize(R.xz+vec2(.00001));
 for(int i=0;i<18;i++){
 vec3 a=lamps[i]-p;
 float h=dot(a,a);
 if(h>196.)continue;
 vec3 b=a*inversesqrt(h+.0001);
 float r=1.-min(dot(R,b),1.);
 float spec=.99/(1.+r*(605.+r*33000.));
 float fl=(.119+max(.0,dot(b,n)))*2.34/(.69+h);
 float local=1.-smoothstep(56.,196.,h);
 if(mirror){
 float delta=axis.x*b.z-axis.y*b.x;
 float align=dot(axis,b.xz);
 float peak=smoothstep(.18,.71,align)/(1.+delta*delta*1370.);
 float vertical=R.y-b.y;
 spec+=peak*(.52+1.03*puddle+.65*s)/(1.+vertical*vertical*3.);
 }
 col+=amber*(base*fl+spec*wet*1.88/(1.+h*.021))*local;
 }
 if(mirror){
 vec3 a=vec3(6.34,10.75,-36.3)-p;
 float x=axis.x*a.z-axis.y*a.x;
 col+=amber*wet*(.42+.36*s)*smoothstep(.52,.95,-axis.y)/(1.+x*x*1.5);
 }
 if(kind<.5&&p.x< -5.0&&p.x> -8.5&&abs(p.z+4.)<3.&&p.y<2.47){
 col+=base*amber*.99/(1.+.28*abs(p.x+5.2)+.49*abs(p.z+4.));
 }
 if(p.y<5.2&&p.x> -8.&&p.x<23.&&p.z> -20.&&p.z<16.){
 vec2 fields=texture2D(pool,(p.xz+vec2(16.,21.))/40.).rg;
 float wash=mix(fields.x,fields.y,returning);
 col+=wash*vec3(1.,.56,.24)*(base*.85+.095+wet*.23)*max(0.,1.-abs(p.y-1.3)*.29);
 }
 float mist=max(0.,d-4.)*(.0053+.002*m);
 if(d>21.)mist+=smoothstep(21.,67.,d)*(.35+.39*fb(p.xz*.073+p.y*vec2(.41,.55)+time*.021));
 col=mix(col,fog,1.-exp(-mist));
 gl_FragColor=outputColor(col);}
 `})
 put(ball,0,0,0,0,-240,240,240,0,0,0,6)
 // Mountains and cedar silhouettes
 const peak=new T.ConeGeometry(.5,1,8)

 const fir=new T.LatheGeometry([[.43,-.5],[.19,-.19],[.33,-.26],[.11,.02],[.21,-.04],[0,.5]].map(p=>new T.Vector2(...p)),4)
 // Two staggered ridgelines, with tree roots sunk into the crest
 let initial=seed
 for(let j=0;j<2;j++)for(let i=0;i<284;i++){
  const a=i*PI/142+j*.013,r=55+23*j+2*sin(a*4)
  let h=r*(.252+.085*j+.047*sin(a*11+j)+.017*cos(a*23)+.014*sin(a*37)+.013*signed())
  let x=r*sin(a),z=-r*cos(a)
  put(rock,0x193553,x,0,z,r*.32,h*2.21,r*.28,0,-a,0,5)
  for(let k=0;k<5;k++){
   let b=a+signed()*.014,u=r-1.3-rand()*2.5,t=3+rand()*4.5
   put(fir,0x142838,u*sin(b),h*.76+t*.33,u*-cos(b),t*.33,t,t*.31,0,b,0,5)
  }
 }
 seed=initial
 for(let i=0;i<320*83;i++)rand()
 function stonework(c,x,y,z,w,h,d){put(rock,c,x,y,z,w,h,d,signed()*.32,rand()*3,signed()*.31,3)}
 function glow(c,x,y,z,w,h,d,g=cube){put(g,c,x,y,z,w,h,d,0,0,0,4)}
 const halos=[],sprites=[]
 function light(x,y,z,strong=true){
  if(strong)lights.push(V(x,y,z))
  halos.push(V(x,y,z))
 }
 function lantern(x,y,z,strong=true){
  glow(paper,x,y,z,.37,.54,.37,ball)
  for(let a of sides){
   pole(black,x,y+a*.254,z,.217,.056)
   pole(gold,x,y+a*.268,z,.225,.012)
  }
  for(let j=0;j<8;j++){
   let a=j*.7854
   for(let k=-2;k<=2;k++){
    let r=.184*Math.sqrt(1-k*k*.118)
    box(wood,x+r*cos(a),y+.092*k,z+r*sin(a),.005,.098,.006,0,-a,-.25*k)
   }
  }

  box(black,x,y+.51,z,.016,.65,.016)
  light(x,y,z,strong)
 }
 function toro(x,y,z,strong){
  for(let [a,w,h,c] of [[.12,.85,.24,stone],[.33,.59,.23,stone],[.77,.32,.7,stone],[1.2,.62,.17,stone],[1.68,.92,.1,tile],[1.77,.64,.13,tile],[1.87,.39,.12,stone],[2,.18,.18,stone]])
   box(c,x,y+a,z,w,h,w)
  glow(0xffcf74,x,y+1.45,z,.33,.34,.33)
  for(let a of sides)for(let b of sides)box(black,x+.18*a,y+1.45,z+.18*b,.07,.42,.07)
  light(x,y+1.46,z,strong)
 }
 const center=z=>min(2,max(0,(-z-8)*.2)),bridge=-6.5
 const floor=(x,z)=>z<gate-2?min(rise,Math.ceil((gate-2-z)*steps/run)*rise/steps):
  x<inn+.2&&x>inn-7.2&&abs(z+4)<3?.21:x>road/2&&x<8.45&&(abs(z-bridge)<.89||abs(z+13.5)<.94)?.12:0
 box(0x666c79,-10,-.61,0,24.4,1.18,53,0,0,0,1)
 box(0x666c79,15,-.61,0,18.5,1.18,53,0,0,0,1)
 box(0x363946,0,-3,0,90,4,94)
 for(let i=-22;i<21;i++){
  let x=center(i)
  box(0x68738b,x,-.09,i,road+.15,.18,1,0,0,0,1)
 }
 box(0x24609a,river+.5,-.24,0,4.7,.08,41,0,0,0,2)
 for(let i=-22;i<22;i++){
  let x=road/2+center(i)
  for(let j=0;j<5;j++){
   let z=i+j*.2
   if(abs(z-bridge)>1)stonework(0x39434a,x+signed()*.18,-.1,z,.68,.54+rand()*.37,.67)
   if(abs(z-bridge)>1)stonework(0x39434a,market-.17,-.1,z,.75,.77,.78)
  }
  if((i< -7&&i>=gate||i>-6)&&abs(i+13.5)>1.18){
   box(black,x,.32,i,.13,1.26,.14)
   if(i!==-8)for(let y of [.43,.8])box(wood,x-.05,y,i+.5,.08,.11,1.04,0,-.1)
   box(tile,x,.952,i,.16,.07,.17,0,0,0,3)
  }
 }

 for(let a of sides)for(let x of [5.38,8.34])box(black,x,-.17,bridge+a*.83,.14,1,.14)
 // Street houses. Local u runs across the shopfront, v points towards street.
 function house(x,y,z,side,levels,open=false){
  const h=levels*2.73
  function wall(c,u,a,v,w,b,d,k=0){box(c,x+side*v,y+a,z+u,d,b,w,0,0,0,k)}
  function screen(u,a,v,w,lit){
   wall(lit?0xf3a75c:0x898981,u,a,v,w,1.32,.057,lit?4:0)
   for(let i=0;i<=10;i++)wall(black,u-w/2+i*w/10,a,v+.036,i%5?.022:.061,1.39,.04)
   for(let j=-3;j<=3;j++)wall(black,u,a+j*.22,v+.04,w,j%3?.018:.052,.04)
   wall(wood,u,a-.98,v,w,.61,.08)
  }
  wall(black,0,-.05,-2.86,6,.47,6.36)
  wall(wood,0,h/2,-6,6,h,.15)
  for(let a of sides){
   for(let i=0;i<30;i++)wall(i%4?wood:0x5f4130,3.08*a,h/2,-.09-i*.2,.02,h,.191)
   wall(wood,3*a,h/2,-3,.15,h,6)
   for(let i=0;i<=6;i++)wall(black,3*a,h/2,-i,.23,h,.12)
   for(let i=0;i<levels;i++)wall(black,3*a,i*2.73+2.4,-3,.27,.19,6)
  }
  for(let j=0;j<levels;j++){
   let a=j*2.73
   wall(black,0,a+2.65,-3,6.21,.23,6.32)
   wall(wood,0,a+2.32,0,6.2,.46,.14)
   for(let u of [-2,0,2]){
    if(!(open&&!j&&!u)){
     if(!open||j)wall(wood,u,a+1,-.09,2,2.19,.1)
     else for(let i=-5;i<=5;i++)wall(black,u+i*.183,1.37,-.013,.035,1.35,.04)
     screen(u,a+1.37,.025,1.83,open||rand()<.63)
    }
   }
   for(let u of [-3,-1,1,3])wall(wood,u,a+1.36,0,.15,2.73,.19)
  }
  function eave(a,v,dir,len){
   let r=-side*dir*.37
   box(tile,x+side*v,y+a,z,len,.12,7.34,0,0,r,3)
   for(let i=-19;i<=19;i++){
    let b=z+i*.187
    put(ridge,tile,x+side*v,y+a+.064,b,.105,len+.06,.105,0,0,r-PI/2,3)
    if(open&&dir>0){
     let tip=x+side*v+Math.cos(r)*side*dir*(len/2+.054)
     let edge=y+a+.064+sin(r)*side*dir*(len/2+.054)
     put(ridge,0x8491a3,tip+side*dir*.021,edge,b,.103,.009,.103,0,0,PI/2,3)
     put(ridge,tile,tip+side*dir*.028,edge,b,.086,.011,.086,0,0,PI/2,3)
     put(ridge,0x596b84,tip+side*dir*.041,edge,b,.05,.021,.05,0,0,PI/2,3)
     put(post,0x1c2737,tip,y+a+.064+sin(r)*side*dir*(len/2+.054),b,.117,.04,.117,0,0,PI/2,3)
    }
    if(i%2===0)box(wood,x+side*v,y+a-.15,b,len,.13,.13,0,0,r)
   }
  }
  if(levels>1)eave(2.83,.43,1,1.19)
  for(let a of sides){
   eave(h+.62,-3+2*a,a,4.38)
   for(let i=0;i<10;i++)wall(wood,a*3,h+i*.13,-3,.14,.16,6-i*.59)
  }
  wall(tile,0,h+1.49,-3,7.55,.29,.34,3)
  // Rear screen windows, vertical siding and a covered walk
  for(let j=0;j<levels;j++){
   for(let u=-3;u<=3;u++)wall(black,u,1.3+j*2.73,-6.115,.094,2.66,.132)
   for(let a of [.29,2.14,2.61])wall(black,0,a+j*2.73,-6.1,6.2,.11,.14)
   for(let u of [-1.81,1.81]){
    wall(open?0xce8441:0x796b5e,u,1.4+j*2.73,-6.13,1.55,1.17,.08,open?4:0)
    for(let i=-5;i<=5;i++)wall(black,u+.15*i,1.4+j*2.73,-6.197,.04,1.23,.053)
    for(let k=-2;k<=2;k++)wall(black,u,1.4+j*2.73+.29*k,-6.21,1.61,.05,.045)
   }
  }
  if(open){
   eave(2.73,-6.49,-1,1.43)
   for(let a of sides){
    wall(wood,a*2.71,1.27,-6.88,.145,2.47,.17)
    wall(wood,a*2.29,.54,-6.85,1.27,.11,.13)
   }
   for(let i=0;i<8;i++)wall(wood,0,.115,-6.126-.14*i,6,.15,.133)
   lantern(x-6.33,1.96,z+1.75)
  }
  if(open){
   for(let i of [-2,-1,1,2]){
    wall(wood,i*1.32,2.2,.17,.14,.13,.52)
    wall(wood,i*1.32,2.31,.35,.17,.12,.32)
    wall(wood,i*1.32,2.15,.39,.17,.064,.14)
   }
   for(let i=0;i<6;i++)wall(i%2?wood:0x885d42,0,.165,.09*i,5.93,.083,.084)
   for(let k of [.22,.74,1.26])box(black,x+.33+k*.28,.115+k,z-2.55,.102,.022,.62)
   // Interior rafters, lintels and lantern
   for(let j=0;j<=8;j++)wall(wood,0,2.48,-j*.73,6,.16,.11)
   for(let a of sides){
    for(let j=1;j<=5;j++)wall(black,a*2.91,1.34,-j,.17,2.5,.115)
    for(let v of [-5.87,-.13])wall(wood,a*1,1.34,v,.17,2.5,.15)
    wall(black,0,2.17,-.12,6,.13,.15)
    wall(black,a*2.91,.27,-3,.14,.15,6)
   }
   for(let j=0;j<5;j++)wall(black,2.88,1.4,-2.3+j*.15,.05,1.53,.046)
   wall(0xa29474,2.89,1.4,-2.01,.05,1.68,.85)
   // tatami, screens, alcove, writing desk
   for(let i=-1;i<=1;i++)for(let j=0;j<6;j++)
    wall(0xd6ad71,i*1.94,.183,-.5-j*.973,1.91,.05,.948)
   for(let u of [-2,0,2])screen(u,1.43,-5.86,1.91,true)
   for(let j=0;j<5;j++)wall(0x272347,(j-2)*.382,1.995,.14,.36,.54,.031)
   put(ball,0xe8b67c,x+.184,1.996,z,.018,.057,.057)
   // Indigo flower crest stitched to the centre curtain
   for(let i=0;i<6;i++){
    let a=i*PI/3
    put(ball,0xffd1a2,x+.176,1.996+.059*cos(a),z+.059*sin(a),.014,.109,.06,a)
   }
   wall(wood,.48,.55,-3.45,1.82,.09,1)
   for(let a of sides)for(let b of sides)wall(black,.48+a*.8,.36,-3.45+b*.39,.08,.32,.08)
   wall(0x393652,.29,.27,-2.51,.63,.12,.56)
   pole(tile,x-3.5,.68,z+.29,.22,.18)
   for(let a of sides)pole(wood,x-3.34,.65,z+.3+a*.36,.083,.12)
   glow(0xffc06b,x-3.71,.79,z+1,.19,.36,.19)
   for(let a of sides){
    box(black,x-3.71,.79+a*.19,z+1,.24,.038,.24)
    for(let b of sides)box(black,x-3.71+.1*a,.79,z+1+.1*b,.019,.4,.019)
   }
   pole(black,x-3.5,.779,z+.29,.16,.055)
   pole(wood,x-3.5,.817,z+.29,.072,.063)
   light(x-3.71,1,z+1)
   for(let a of sides){
    wall(black,a*2.98,2.15,-3,.23,.17,5.9)
    
   }
   wall(wood,-2,.62,.36,1.48,.11,.38)
   for(let u of [-2.55,-1.46])wall(wood,u,.36,.36,.12,.54,.27)
   for(let i=0;i<7;i++)put(post,0x896548,x+.33,.79,z-2.8+.084*i,.075,1.61,.075,0,0,.31)
   lantern(x+.54,2.12,z+1.31)
  }
 }
 house(inn,0,-4,1,2,true)
 house(21,0,-7,-1,1)
 lantern(market-.61,2,-8.1)
 for(let j=0;j<3;j++){
  let y=.33+j*.61
  box(wood,market-.24,y,-8.98,.59,.078,1.49)
  for(let i=-2;i<=2;i++)pole(j%2?wood:stone,market-.31,y+.17,-8.98+i*.27,.22,.27)
 }
 for(let [x,z,u] of [[inn+.35,-2.34,.47],[market-.51,-7.88,.53],[inn+.34,-1.7,.34]]){
  put(ball,0x514138,x,u*.59,z,u,u*1.3,u,0,0,0,3)
  pole(black,x,u*1.16,z,u*.67,.07)
 }
 for(let i=0;i<4;i++)for(let a of sides){
  let z=(a<0?[-10.7,-17.6,3.5,10.51]:[-13.45,-20,0,8.32])[i]
  let x=a<0?inn+center(z)-.18:21
  house(x,0,z,-a,i%2+1)
  lantern(x-a*.57,2,z+.97,i===0||i===2)
 }
 house(-6,4,-26,1,2)
 box(stone,-9,1.53,-26,6.61,4.61,6.71,0,0,0,3)
 house(11,1.2,-24,-1,1)
 box(stone,14,.46,-24,6.73,1.3,6.51,0,0,0,3)
 // Three-beam torii and ascent
 const axis=z=>2+.31*max(0,gate-2-z), court=axis(top)
 for(let a of sides){
  let x=2+1.75*a
  put(post,red,x,2.14,gate,.41,4.41,.41,0,0,a*.053)
  pole(black,x+a*.09,.35,gate,.49,.77)
  pole(black,x-a*.105,4.22,gate,.53,.17)
  box(red,x-a*.11,4.31,gate,.8,.19,.61)
  toro(2+2.3*a,0,gate+1.2,true)
 }
 box(red,2,3.47,gate,5.5,.24,.25)
 for(let a of sides){
  for(let h of [.77,3.28,4.02])pole(0x98603a,2+a*(1.86-h*.053),h,gate,.455,.04)
 }
 box(gold,2,3.96,gate+.11,.33,.59,.037)
 box(black,2,3.96,gate+.134,.29,.54,.018)
 for(let i=0;i<3;i++)box(gold,2,3.79+.166*i,gate+.148,.074,.068,.012,0,0,.76)
 box(red,2,3.95,gate,.46,.76,.19)
 for(let i=-12;i<=12;i++){
  let h=4.36+.35*(i/12)**4
  box(red,2+i*.225,h,gate,.23,.25,.54)
  box(tile,2+i*.246,h+.24,gate,.27,.21,.71,0,0,.42*(i/12)**3,3)
  box(0x596579,2+i*.246,h+.35,gate,.27,.037,.73,0,0,.42*(i/12)**3,3)
 }
 for(let i=0;i<steps;i++){
  let z=gate-2-(i+.5)*run/steps,y=(i+1)*rise/steps,x=axis(z)
  box(stone,x,y*.5-.03,z,3.95,y+.06,.28,0,0,0,3)
  box(0x727c92,x,y-.02,z+.12,3.97,.037,.09)
  for(let a of sides){
   let u=x+a*2.05
   box(stone,u,y-.14,z,.36,.61,.3,0,0,0,3)
   if(i%12===3)toro(u+a*.28,y+.17,z,i===15)
   for(let j=0;j<3;j++)stonework(0x354552,u+a*(1.36+j*2.65),y*.5-1,z,3.5,y+4*rand(),3)
  }
 }
 box(stone,court,rise/2,top-5,13,rise,10,0,0,0,1)
 function hall(x,y,z){
  box(red,x,y+1.62,z,6.22,3.24,5.2)
  glow(0xffad42,x,y+1.51,z+2.63,4.54,2.85,.1)
  for(let i=-8;i<=8;i++)box(black,x+i*.28,y+1.46,z+2.71,.03,2.9,.057)
  for(let a of sides){
   light(x+a*1.21,y+1.47,z+3.05)
   for(let i=1;i<=3;i++){
    let u=x+a*1.24*i
    pole(red,u,y+1.63,z+3, .28,3.26)
    for(let b of [.18,2.73,2.98])pole(gold,u,y+b,z+3,.33,.084)
    box(red,u,y+3.16,z+3,.66,.34,1.54)
   }
   toro(x+a*4.48,y,z+4.86,false)
   for(let i=0;i<=23;i++){
    let d=i/23,h=y+3.25+1.91*(1-d)**3+.5*d**7,u=x+a*d*4.45
    box(tile,u,h,z,.212,.29,7.84,0,0,0,3)
    box(gold,u,h-.16,z+3.91,.22,.075,.14)
    put(post,tile,u,h+.159,z,.12,7.97,.12,PI/2,0,0,3)
    if(i<14)box(red,u,(h+y+3)/2,z,.22,h-y-2.96,5.1)
   }
  }
  // Rail and gilded crosspieces beneath the gable
  for(let i=-8;i<=8;i++){
   box(black,x+i*.4,y+.43,z+3.89,.069,.86,.074)
   box(gold,x+i*.4,y+.86,z+3.89,.085,.07,.09)
  }
  for(let j of [.22,.65])box(red,x,y+j,z+3.89,6.72,.074,.071)
  for(let j of [.33,1.87,2.41])box(black,x,y+j,z+2.75,4.6,.069,.082)
  for(let j=0;j<4;j++)box(gold,x,y+3.26+j*.42,z+2.59,3.85/(1+j),.07,.13)
  box(red,x,y+2.94,z+3,8,.32,.4)
  box(gold,x,y+3.14,z+3,8.25,.09,.5)
  pole(gold,x,y+5.36,z+3.89,.13,.76)
 }
 hall(court,rise,top-6)
 // Windswept pines
 function limb(a,b,w){
  const d=b.clone().sub(a),c=a.clone().lerp(b,.5)
  let r=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),'YXZ')
  put(post,black,c.x,c.y,c.z,w,d.length()+w*.4,w,r.x,r.y,r.z)
 }
 function pine(x,y,z,h,c=0x214735){
  let p=V(x,y,z)
  for(let i=0;i<6;i++){
   let b=V(p.x+h*signed()*.08,p.y+h/6,p.z+signed()*.35)
   limb(p,b,h*(.065-.008*i))
   p=b
   if(i<2)continue
   for(let j=0;j<4;j++){
    let a=i*1.33+j*1.571,d=h*(.49-.076*i)*(.7+rand()*.38),q=p.clone()
    for(let k=0;k<3;k++){
     let r=V(q.x+d*cos(a)/3,q.y+h*(.04+.045*signed()),q.z+d*sin(a)/3)
     limb(q,r,h*(.022-k*.006))
     q=r
    }
    for(let k=0;k<21;k++){
     let u=signed(),v=signed()
     put(rock,c,q.x+u*.118*h,q.y+(.041*rand()-.022*(u*u+v*v))*h,q.z+v*.1*h,h*(.05+.088*rand()),h*(.03+.041*rand()),h*.106,signed()*.4,a,signed()*.32,5)
    }
   }
  }
 }
 pine(11.7,rise,top-2,6.85)
 pine(-.2,5,-30,7)
 pine(9.38,4.4,-26,4,0xad3026)
 pine(-16.21,0,-4,6.6)
 pine(-7,0,15,12)
 for(let i=0;i<135;i++){
  let a=i*2.4,r=21+rand()*12,x=r*sin(a),z=r*cos(a)
  if(x>10&&z> -23&&z<10||z< -16&&abs(x)<15)continue
  stonework(0x283644,x,-3,z,9,6+rand()*13,10)
  let h=4+rand()*7
  for(let j=0;j<3;j++)put(fir,0x203639,x,h*(.39+j*.21),z,h*(.39-.07*j),h*.64,h*(.38-.07*j),0,a,0,5)
 }
 for(let a of sides)for(let i=0;i<40;i++){
  let u=court+a*(5+rand()*9)
  stonework(0x3b5054,u,2,top-rand()*13,6,12+rand()*6,8)
 }
 for(let i=0;i<245;i++){
  let z=rand()*29-18,x=i%2?center(z)+4.89:inn+center(z)+.4
  if(abs(z-bridge)<1&&i%2||abs(z+4)<2.7&&!(i%2))continue
  if(i%2===0)stonework(0x3d494b,x,-.16,z,.57,.61,.69)
  for(let j=0;j<8;j++)put(peak,j%2?0x6e812e:0x29522b,x+signed()*.17,.19,z+signed()*.19,.065,.34+rand()*.48,.07,signed(),0,signed(),5)
 }
 // The gardener's path behind the inn
 for(let j=-13;j<14;j++){
  box(black,-15.54,.58,j,.13,1.86,.13)
  box(wood,-15.54,.69,j,.093,1.14,.975)
  for(let y of [.22,1.3])box(tile,-15.54,y,j,.18,.097,1.035)
  for(let k=0;k<4;k++){
   let u=-15.1+rand()*.32
   stonework(0x495346,u,.14,j+rand(),.74,.32+rand()*.61,.82)
   put(rock,0x466546,u,.48,j+rand(),.94,.41,.78,0,rand(),0,5)
  }
 }
 for(let j=0;j<38;j++)put(post,0x55596a,-10.32+.48*sin(j*.53),.008,5-j*.49,.72,.042,.58,0,signed(),0,3)
 for(let i=0;i<4;i++){
  let z=-1.62-i*.66
  pole(wood,-9.16,.32,z,.39,.64)
  for(let y of [.08,.48,.64])pole(black,-9.16,y,z,.416,.049)
 }
 toro(-11.16,0,.95,false)
 pine(-16.09,0,2.61,4.91,0xaa3822)
 for(let z of [-15,10])pine(-11.24,0,z,7.25)
 // Southern end of the street, valley beyond
 for(let a of sides)for(let i=0;i<10;i++){
  let x=a*(2+i*.76)
  stonework(0x3a4146,x,.12,16,.99,1.05,.91)
  box(wood,x,.9,16,.13,1.51,.13)
  box(black,x,1.52,16,.79,.12,.17)
 }
 for(let i=0;i<6;i++){
  let z=13+i*1.6
  stonework(0x3e484b,6,0,z,1.3,1.16,1.84)
 }
 toro(-1.65,0,14.58,false)
 toro(1.65,0,14.58,false)
 for(let i=0;i<11;i++)box(tile,0,-.03,15+i*.67,2.5,.08,.61,0,0,0,1)
 // A trail of lanterns at the edges of the duelling ground
 for(let j=0;j<2;j++)for(let a of sides){
   let z=j?-6.4:6.4
   toro(a*4.28,0,z+(j?-2.3:0),true)
 }
 for(let i=0;i<15;i++){
   let z=-11+i*1.45
   pole(wood,4.72,2.04,z,.088,4.08)
   box(black,4.47,3.68,z,.71,.077,.086)
   lantern(4.22,2.86,z,false)
 }
 // Dark red end markers on both sides
 for(let a of sides)for(let b of sides)for(let i=0;i<3;i++){
  let x=a*(3.6-i*.46),z=b*5.91
  box(0xffb25f,x,.011,z,.24,.012,.035)
 }
 // Upper court balustrades
 for(let a of sides){
  for(let j=0;j<6;j++){
   let x=court+a*(2.34+j*.78)
   box(red,x,rise+.48,top-.14,.124,1.1,.131)
   box(gold,x,rise+1.06,top-.14,.15,.09,.17)
  }
  for(let y of [.34,.86])box(red,court+a*4.32,rise+y,top-.14,4.31,.12,.14)
 }
 for(let i=0;i<31;i++){
  let x=center(-i*.62)-4.9
  if(i>4&&i<10)continue
  stonework(0x535952,x,-.14,-i*.62,.64,.39,.79)
 }
 // Fine leaves, fallen maple stars, moss along the verge
 const leaf=new T.OctahedronGeometry(.5)
 for(let i=0;i<225;i++){
  let z=rand()*26-16,x=center(z)+sides[i%2]*(4.76+rand()*.26)
  if(abs(z-bridge)<1.18&&i%2||abs(z+4)<2.2&&!(i%2))continue
  for(let j=0;j<9;j++){
   let a=rand()*PI*2,d=.09+rand()*.13
   put(leaf,j%3?0x455d24:0x78853d,x+d*sin(a),.155+rand()*.18,z+d*cos(a),.112,.448,.046,1.04+signed()*.26,a,0,5)
  }
 }
 for(let i=0;i<64;i++){
  let z=rand()*26-18,x=center(z)+signed()*4.85
  for(let j=-2;j<=2;j++)put(leaf,i%2?0xab4928:0xab6128,x+.044*sin(j),.009,z+.044*cos(j),.043,.009,.085,0,j,0,5)
 }
 // Bright tips catch the sky above the verge
 for(let i=0;i<110;i++){
  let z=rand()*25-17,x=center(z)+4.79
  if(abs(z-bridge)<1.24)continue
  for(let j=0;j<7;j++){
   let a=rand()*6.28
   put(leaf,j%3?0x526a36:0x879953,x+.18*sin(a),.28+rand()*.24,z+.18*cos(a),.122,.52,.057,.74+signed()*.24,a,0,5)
  }
  if(i%5===0)for(let j=0;j<3;j++)put(leaf,0xf8eace,x+.061*sin(j*2),.55,z+.063*cos(j*2),.039,.078,.041,.91,j*2,0,5)
 }
  // Riverside. Keep a clear route down the middle of the old duelling ground.
 const newLights=[]
 const rib=new T.CylinderGeometry(.5,.5,1,8)
 function lamp(x,y,z,redder=0){
  put(rib,redder?0xff642b:0xffc679,x,y,z,.36,.54,.36,0,0,0,4)
  for(let a of [-1,1]){
   box(black,x,y+a*.278,z,.305,.046,.305)
   box(gold,x,y+a*.249,z,.278,.02,.278)
  }
  for(let j=-3;j<=3;j+=2)put(rib,0xab4b1b,x,y+.059*j,z,.366,.009,.366)
  pole(black,x,y+.43,z,.018,.31)
  newLights.push([x,z,.51,.67])
 }
 function banner(x,z,dy,c,turn=0){
  pole(black,x,1.68,z,.069,3.36)
  box(gold,x+.29*cos(turn),3.19,z-.29*sin(turn),.84,.038,.048,0,turn)
  const cloth=(color,u,y,w,h,depth,roll=0)=>box(color,x+cos(turn)*u+sin(turn)*depth,y,z-sin(turn)*u+cos(turn)*depth,w,h,.024,0,turn,roll)
  cloth(c,.31,2.19,.56,1.93,0)
  for(let a of [-1,1]){
   cloth(gold,.31,2.17+a*.825,.53,.032,a*.025)
   cloth(0xffdd95,.31,2.43,.296,.296,.027*a,.785)
   cloth(c,.31,2.43,.198,.198,.044*a,.785)
   for(let j=-1;j<=1;j++)cloth(gold,.31+.088*j,1.733,.026,.315-.12*abs(j),.027*a)
  }
 }
 function stall(x,z,a,c){
  for(let i of sides)for(let j of sides)
   pole(wood,x+i*.625,1.22,z+j*1.34,.087,2.47)
  box(0x44282a,x,.39,z,1.35,.78,2.81)
  box(wood,x,.815,z,1.54,.091,2.94)
  for(let i=-6;i<=6;i++){
   box(i%2?c:0xeee0aa,x,2.43,z+i*.22,1.977,.048,.221,0,0,-.28*a)
   box(i%2?c:0xeee0aa,x+a*.929,2.018,z+i*.22,.04,.316+.05*cos(i),.221)
   box(gold,x+a*.95,1.89,z+i*.22,.02,.033,.22)
  }
  for(let i=-1;i<=1;i++){
   box(0xa26b41,x+a*.37,.92,z+i*.85,.69,.17,.81)
   for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)
    put(rock,[0xf04b23,0xffbf40,0x79ac36][i+1],x+a*.37+j*.192,1.083+.047*sin(j*k),z+i*.85+k*.214,.21,.207,.19)
  }
  lamp(x+a*.91,1.62,z+1.295,1)
 }
 // New ward. The eastern façades were moved to the outer street.
 box(0x847988,15.1,-.055,-6.5,13.48,.11,25.8,0,0,0,1)
 for(let j of [-18.78,5.78]){
  box(wood,15,1.13,j,13.98,2.36,.22)
  box(tile,15,2.37,j,14.2,.23,.84)
  for(let i=0;i<13;i++)box(black,9+i,1.19,j,.111,2.49,.33)
 }
 for(let [x,z,a,c] of [[10.27,-3.3,1,0xb72c1e],[10.27,1.3,1,0x145668],[19.54,-2.67,-1,0x235066],[19.54,-10.41,-1,0xb72c1e],[19.54,-15.88,-1,0xa65520],[10.27,-10,1,0x154960],[10.27,-16.66,1,0x992e1d],[-4.02,9.6,1,0xaa3020],[-4.02,3.44,1,0x19546e],[-3.37,-9.88,1,0xa62a19]])stall(x,z,a,c)
 for(let [x,z,c] of [[9.37,-5.48,0x9c3025],[11.41,-8.36,0x145869],[16,-12,0xa32a1c],[18.47,1.69,0x2f5a66],[-3.82,7.55,0xb42519],[3.26,8.33,0x19576a],[-4.16,-.9,0x19576a],[3.15,-4.23,0xa72c14],[-2.8,-12.2,0xa7221a]])banner(x,z,0,c)
 function string(x,z,width,height,n){
  for(let a of sides)pole(black,x+a*width*.5,height*.5,z,.075,height)
  for(let j=0;j<n;j++){
   let u=(j+.5)/n-.5,h=height-.695+u*u*2.78
   box(black,x+width*u,h,z,width/n+.014,.025,.025,0,0,Math.atan(5.56*u/width))
   lamp(x+width*u,h-.462,z,j%3!==1)
  }
 }
 for(let [z,h] of [[3.72,4.83],[-5.2,5.11],[-10.34,4.82],[-16.21,5.34]])string(14.97,z,7.58,h,9)
 for(let [z,h] of [[7.41,5.23],[.69,5.11],[-8.51,5.5]])string(.06,z,7.46,h,7)
 // Workshop, brazier, storekeeper's rope coil and the winch.
 for(let [x,z] of [[15.25,4.16],[19.79,-6.46],[9.45,-12.29]]){
  box(wood,x,.48,z,.93,.94,.92)
  for(let a of sides)box(brassTint(),x,.48+.32*a,z,.963,.063,.959)
 }

 for(let i=0;i<5;i++)put(rock,i%2?0xff6126:0xffc343,19.79+.225*sin(i*1.27),1.115,-6.46+.229*cos(i*1.27),.23,.41,.199,0,i,.18,4)
 newLights.push([19.79,-6.46,.91,.86],[15.25,4.16,.72,.72],[9.45,-12.29,.74,.74])
 function brassTint(){return 0xb97833}
 const field=pools(newLights)
 material.uniforms.pool.value=field.texture

 for(let [g,batch,layer] of batches.values()){
  let mesh=add(new T.InstancedMesh(g,material,batch.length))
  mesh.renderOrder=layer
  batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 let ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [d,a] of [[0,.53],[.14,.18],[.36,.045],[1,0]])grad.addColorStop(d,'rgba(255,126,29,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 let halo=new T.SpriteMaterial({color:0xffad7b,map:new T.CanvasTexture(canvas),blending:T.AdditiveBlending,depthWrite:false})
 for(let p of halos){
  let sprite=add(new T.Sprite(halo))
  sprites.push(sprite)
  sprite.position.copy(p)
  sprite.scale.setScalar(1.91)
 }
 const geo=new T.BufferGeometry(),points=[]
 for(let i=0;i<12600;i++){
  let x=signed()*14,y=rand()*12,z=signed()*14
  points.push(x,y,z,x+.024,y-.26,z)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const rain=add(new T.LineSegments(geo,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time:clock},
  vertexShader:`
   uniform float time;
   varying float fade;
   void main(){
    vec3 q=position;
    float t=time;
    float end=mod(float(gl_VertexID),2.);
    q-=end*vec3(.024,-.26,0.);
    q.x+=t*.7;
    q.y-=t*13.;
    vec3 p=mod(q-cameraPosition+vec3(14.,3.,14.),vec3(28.,12.,28.))-vec3(14.,3.,14.)+cameraPosition;
    p+=end*vec3(.024,-.26,0.);
    fade=length(p-cameraPosition);
    if(p.x<5.9&&p.z< -4.&&p.z> -10.&&p.y<3.&&p.x>5.4)fade=17.;
    if(p.x< -2.4&&p.x> -8.7&&p.z< -1.&&p.z> -7.&&p.y<6.)fade=17.;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float fade;
   void main(){gl_FragColor=vec4(.46,.59,.88,.069*smoothstep(.31,3.,fade)*(1.-smoothstep(8.,14.,fade)));}
  `})))
 rain.frustumCulled=false
 function update(t,dt,camera,quality=1){
  detail.value=quality
  geo.setDrawRange(0,2*round(2600+4000*quality))
  clock.value=t
  flash.value=.27*Math.exp(-11*(t%9))+.16*Math.exp(-15*((t+.31)%9))
  for(let i=0;i<halos.length;i++){
   let p=halos[i],s=sprites[i]
   s.visible=p.distanceToSquared(camera.position)<1100;s.position.copy(p).addScaledVector(camera.position.clone().sub(p).normalize(),.31)
  }
 }
 function blocked(x,z){
  if(z<top)return abs(x-court)>5.94||z<top-9.4||z<top-2.52&&abs(x-court)<3.97
  if(z<gate-2)return abs(x-axis(z))>1.61
  if(abs(z-gate)<.54&&abs(x-2)>1.23)return true
  if(x>=8.26){
   if(z< -18.2||z>5.37||x>20.52)return true
   if(x<11.5&&[-16.66,-10,-3.3,1.3].some(v=>abs(z-v)<1.64))return true
   if(x>18.41&&[-15.88,-10.41,-2.67].some(v=>abs(z-v)<1.62))return true
   if(hypot(x-15.25,z-4.16)<.74||hypot(x-19.79,z+6.46)<.71||hypot(x-9.45,z+12.29)<.66)return true
   return false
  }
  if(x>center(z)+4.68)return abs(z-bridge)>.64&&abs(z+13.5)>.8
  if(x< -3.07&&x> -5.1&&(abs(z-9.6)<1.6||abs(z-3.44)<1.6)||x> -4.21&&x< -2.25&&abs(z+9.88)<1.57)return true
  if(x<inn+.27&&x>inn-6.42&&z<-.8&&z> -7.18){
   if(abs(x-inn)<.32)return abs(z+4)>.71
   return x<inn-5.55||abs(z+4)>2.61||abs(x-inn+3.45)<.79&&abs(z+3.52)<1.12
  }
  return z>15||x< -14.95||x< -4&&z< -19.41||x<inn+center(z)+.12&&x>inn+center(z)-6.52&&
   (z< -7.21||z>.24&&z<13.77)
 }
 const views=[
  [0,1.64,0,0,2.24,-18],[1.97,1.66,-16,.31,1.72,-3],
  [-12.68,2.05,-9.19,-8.25,2.66,-3.34],[-7.31,1.32,-5.39,-1.9,1.30,-3.62],
  [-2.4,8.43,-2.15,2.65,2.68,6.31],[court,rise+1.7,top-.32,1.61,.3,-12]
 ]
 return {views,floor,blocked,update,field,lightsOn:v=>material.uniforms.returning.value=+!!v}
}

