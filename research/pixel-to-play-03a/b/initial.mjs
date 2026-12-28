export function build(T,scene,machine){
 const {abs,min,max,sin,cos,PI,hypot,floor:round}=Math
 let seed=7844
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), signed=()=>rand()*2-1
 const {answers:{road,gate,run,rise,steps,top,river,inn,market}}=machine({
  road:r=>r('lanes')*1.8+.8, gate:r=>-r('plots')*6,
  steps:r=>r('high')?50:30, run:r=>r('steps')*.28, rise:r=>r('steps')*.185,
  top:r=>r('gate')-r('run')-2,river:r=>r('road')/2+1.85,
  inn:r=>-r('road')/2-.25,market:r=>r('river')+1.8
 })({lanes:2,plots:3,high:true})
 const V=(...a)=>new T.Vector3(...a), add=o=>(scene.add(o),o), sides=[-1,1]
 const lights=[],batches=new Map(), dummy=new T.Object3D()
 const cube=new T.BoxGeometry(), rock=new T.IcosahedronGeometry(.5), ball=new T.SphereGeometry(.5,14,10), post=new T.CylinderGeometry(.5,.5,1,10)
 function put(g,c,x,y,z,w,h,d,a=0,b=0,e=0,k=0){
  if(!batches.has(g))batches.set(g,[])
  dummy.position.set(x,y,z)
  dummy.rotation.set(a,b,e,'YXZ')
  dummy.scale.set(w,h,d)
  dummy.updateMatrix()
  let color=new T.Color(c).convertLinearToSRGB()
  color.r+=2*k
  batches.get(g).push([dummy.matrix.clone(),color])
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
 const tex=new T.DataTexture(map,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipMapLinearFilter
 tex.generateMipmaps=tex.needsUpdate=true
 let clock={value:0},flash={value:0}
 const material=new T.ShaderMaterial({
 uniforms:{noiseMap:{value:tex},lamps:{value:lights},time:clock,flash},
 vertexShader:`
 varying vec3 p,N,C;
 varying float kind;
 void main(){
 mat4 m=modelMatrix*instanceMatrix;
 p=(m*vec4(position,1.)).xyz;
 N=normalize(transpose(inverse(mat3(m)))*normal);
 C=instanceColor;
 kind=floor(C.r*.5);C.r-=kind*2.;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec3 p,N,C;
 varying float kind;
 uniform float time,flash;
 uniform sampler2D noiseMap;
 uniform vec3 lamps[10];
 float f(vec2 t){return texture2D(noiseMap,t/512.).r-.5;}
 float fb(vec2 t){return f(t)+f(t*2.1)*.55+f(t*4.1)*.3+f(t*8.1)*.18;}
 void main(){
 vec3 v=p-cameraPosition;
 float d=length(v);v/=d;
 vec3 n=normalize(N),l=normalize(vec3(.3,.7,-.6));
 vec2 uv=p.xz+p.y*vec2(.39,.83);
 float m=fb(uv*2.),s=f(uv*80.);
 vec3 fog=vec3(.36,.52,.76)+flash*.15;
 if(kind>5.5){
 vec2 u=v.xy/abs(v.z);
 vec3 q=v*4.;
 float h=fb(q.xz+q.y*4.+time*.018)+.3*fb(q.xz*5.+q.y*20.);
 float bolt=0.;
 if(v.z<0.){
 float x=u.x-.40-.45*u.y-.067*fb(vec2(u.y*24.,5.));
 bolt=.0016/(abs(x)+.001)+.4*exp(-36.*x*x);
 }
 gl_FragColor=vec4(fog*(.61+h*.38+flash*.5)+vec3(.7,.83,1.)*bolt*(.6+flash),1.);return;
 }
 vec3 base=C;
 float wet=.15,ao=.85,shine=0.;
 if(kind<.5){
 float grain=fb(vec2((p.x+p.z)*97.,p.y*2.7));
 base*=.9+grain*.31+s*.27+m*.23;
 }else if(kind<1.5){
 vec3 b=texture2D(noiseMap,uv/vec2(6.,4.2)+.005*m+.002*s).rgb;
 float edge=smoothstep(.015,.087,b.g);
 wet=.85;
 base*=mix(.27,1.,edge)*(.63+b.b*.4+.21*s);
 shine=.7*(1.-edge)+.16*exp(-45.*abs(b.g-.09));
 ao*=.52+.48*smoothstep(.0,1.2,2.45-abs(p.x+min(p.z,0.)*.1));
 }else if(kind<2.5){wet=.97;shine=.52;m=fb(uv*vec2(7.,20.)-vec2(0.,time*10.));}
 else if(kind<3.5){base*=.9+.32*m+.35*s;wet=.43;}
 else if(kind<4.5){base*=.95+.06*s+.08*m;}
 else{base*=1.+.5*m+.32*s;wet=.06;}
 vec3 perturb=vec3(s*.18+m*.12,0.,s*.13+m*.2);
 vec3 R=reflect(v,normalize(n+perturb*wet));
 vec3 sky=vec3(.38,.59,.95)*(1.+flash);
 vec3 col=base*(vec3(.25,.29,.39)+sky*(.18+.43*max(dot(n,l),0.)))*ao;
 col+=sky*(.09+wet*.49)*(shine+.48*pow(max(0.,R.y),.6)+.56*pow(max(dot(l,R),0.),8.));
 for(int i=0;i<10;i++){
 vec3 a=lamps[i]-p;
 float h=length(a);
 vec3 b=normalize(a);
 float r=max(0.,dot(R,b));
 float spec=pow(r,180.)+.32*pow(r,22.);
 float fl=(.32+max(0.,dot(b,n)))*3./(1.+h*h);
 col+=vec3(1.,.53,.16)*(base*fl+spec*wet*4./(1.+h*.27));
 }
 if(kind>3.5&&kind<4.5)col=base+vec3(.12,.066,.03);
 float mist=max(0.,d-4.)*(.010+.004*m);
 col=mix(col,fog,1.-exp(-mist));
 gl_FragColor=vec4(col,1.);
 }`})
 put(ball,0,0,0,0,-240,240,240,0,0,0,6)
 // Mountains and cedar silhouettes
 const peak=new T.ConeGeometry(.5,1,8)
 for(let i=0;i<320;i++){
  let a=i*2.4,r=45+rand()*53,x=sin(a)*r,z=cos(a)*r,h=r*(.29+.094*sin(a*5)+.18*rand())
  put(rock,0x253550,x,-5,z,r*.47,h*2,r*.38,signed()*.12,a,0,5)
  for(let j=0;j<16;j++){
   let u=x+signed()*r*.14,w=z+signed()*r*.1
   put(peak,0x152632,u,h-4-rand()*6,w,1+rand(),3+rand()*4,1.7,0,a,0,5)
  }
 }
 function stonework(c,x,y,z,w,h,d){put(rock,c,x,y,z,w,h,d,signed()*.32,rand()*3,signed()*.31,3)}
 function glow(c,x,y,z,w,h,d,g=cube){put(g,c,x,y,z,w,h,d,0,0,0,4)}
 const halos=[]
 function light(x,y,z,strong=true){
  if(strong)lights.push(V(x,y,z))
  halos.push(V(x,y,z))
 }
 function lantern(x,y,z,strong=true){
  glow(paper,x,y,z,.37,.54,.37,ball)
  pole(black,x,y,z,.23,.53)
  for(let i=-6;i<=6;i++)pole(wood,x,y+i*.036,z,.376*Math.sqrt(1-i*i/56),.007)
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
 const center=z=>min(2,max(0,-z*.11)),bridge=-6.5
 const floor=(x,z)=>z<gate-2?min(rise,Math.ceil((gate-2-z)*steps/run)*rise/steps):
  x<inn+.2&&abs(z+4)<3?.21:x>road/2&&abs(z-bridge)<.89?.12:0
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
  if(i< -8&&i>=gate||i>-5){
   box(black,x,.32,i,.13,1.26,.14)
   for(let y of [.43,.8])box(wood,x-.05,y,i+.5,.08,.11,1.04,0,-.1)
  }
 }
 for(let i=0;i<16;i++)box(wood,4.21,.06,bridge-.83+i*.11,3.8,.12,.105)
 for(let a of sides)for(let x of [2.68,5.64])box(black,x,-.17,bridge+a*.83,.14,1,.14)
 // Street houses. Local u runs across the shopfront, v points towards street.
 function house(x,y,z,side,levels,open=false){
  const h=levels*2.73
  function wall(c,u,a,v,w,b,d,k=0){box(c,x+side*v,y+a,z+u,d,b,w,0,0,0,k)}
  function screen(u,a,v,w,lit){
   wall(lit?0xf4ad5e:0x898981,u,a,v,w,1.32,.057,lit?4:0)
   for(let i=0;i<=10;i++)wall(black,u-w/2+i*w/10,a,v+.036,i%5?.022:.061,1.39,.04)
   for(let j=-3;j<=3;j++)wall(black,u,a+j*.22,v+.04,w,j%3?.018:.052,.04)
   wall(wood,u,a-.98,v,w,.61,.08)
  }
  wall(black,0,-.05,-2.86,6,.47,6.36)
  wall(wood,0,h/2,-6,6,h,.15)
  for(let a of sides){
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
     wall(wood,u,a+1,-.09,2,2.19,.1)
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
    put(post,tile,x+side*v,y+a+.064,b,.105,len+.06,.105,0,0,r-PI/2,3)
    if(i%2===0)box(wood,x+side*v,y+a-.15,b,len,.13,.13,0,0,r)
   }
  }
  if(levels>1)eave(2.83,.43,1,1.19)
  for(let a of sides){
   eave(h+.62,-3+2*a,a,4.38)
   for(let i=0;i<10;i++)wall(wood,a*3,h+i*.13,-3,.14,.16,6-i*.59)
  }
  wall(tile,0,h+1.49,-3,7.55,.29,.34,3)
  if(open){
   // tatami, screens, alcove, writing desk
   for(let i=-1;i<=1;i++)for(let j=0;j<6;j++)
    wall(0xd6ad71,i*1.94,.183,-.5-j*.973,1.91,.05,.948)
   for(let u of [-2,0,2])screen(u,1.43,-5.86,1.91,true)
   for(let j=0;j<5;j++)wall(0x272347,(j-2)*.382,1.995,.14,.36,.54,.031)
   for(let i=0;i<5;i++){
    let a=i*1.257
    put(ball,0xd7b998,x+.17,1.97+.072*cos(a),z+.072*sin(a),.015,.11,.059,-a)
   }
   wall(wood,.48,.55,-3.45,1.82,.09,1)
   for(let a of sides)for(let b of sides)wall(black,.48+a*.8,.36,-3.45+b*.39,.08,.32,.08)
   wall(0x393652,.29,.27,-2.51,.63,.12,.56)
   pole(tile,x-3.5,.68,z+.29,.22,.18)
   for(let a of sides)pole(wood,x-3.34,.65,z+.3+a*.36,.083,.12)
   glow(0xffc06b,x-3.71,.79,z+1,.19,.36,.19)
   light(x-3.71,1,z+1)
   for(let a of sides){
    wall(wood,a*3.1,1.24,-2.78,.031,1.6,1.79,4)
    wall(wood,a*2.43,.43,.32,.15,.49,.34)
   }
   wall(wood,-2,.62,.36,1.48,.11,.38)
   for(let u of [-2.55,-1.46])wall(wood,u,.36,.36,.12,.54,.27)
   for(let i=0;i<7;i++)put(post,0x896548,x+.33,.79,z-2.8+.084*i,.075,1.61,.075,0,0,.31)
   lantern(x+.54,2.12,z+1.31)
  }
 }
 house(inn,0,-4,1,2,true)
 house(market,0,-7,-1,1)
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
  let z=[-10.7,-17.6,3.5,10.51][i]
  let x=a<0?inn+center(z)-.18:market+2
  house(x,0,z,-a,i%2+1)
  lantern(x-a*.57,2,z+.97,i===0&&a===-1)
 }
 house(-6,4,-26,1,2)
 house(11,1.2,-24,-1,1)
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
 box(red,2,3.95,gate,.46,.76,.19)
 for(let i=-12;i<=12;i++){
  let h=4.36+.35*(i/12)**4
  box(red,2+i*.225,h,gate,.23,.25,.54)
  box(tile,2+i*.246,h+.24,gate,.26,.23,.71,0,0,.036*i,3)
 }
 for(let i=0;i<steps;i++){
  let z=gate-2-(i+.5)*run/steps,y=(i+1)*rise/steps,x=axis(z)
  box(stone,x,y*.5-.03,z,3.95,y+.06,.28,0,0,0,3)
  box(0x727c92,x,y-.02,z+.12,3.97,.037,.09)
  for(let a of sides){
   let u=x+a*2.05
   box(stone,u,y-.14,z,.36,.61,.3,0,0,0,3)
   if(i%12===3)toro(u,y+.17,z,i===15)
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
 pine(11,rise,top-2,7.1)
 pine(-.2,5,-30,7)
 pine(9.38,4.4,-26,4,0xad3026)
 pine(-10,0,-9,7)
 pine(-7,0,15,12)
 for(let i=0;i<135;i++){
  let a=i*2.4,r=21+rand()*12,x=r*sin(a),z=r*cos(a)
  if(z< -16&&abs(x)<15)continue
  stonework(0x283644,x,-3,z,9,6+rand()*13,10)
  let h=4+rand()*9
  for(let j=0;j<4;j++)put(peak,0x203639,x,h*(.4+j*.16),z,h*(.39-.07*j),h*.51,h*(.38-.07*j),0,a,0,5)
 }
 for(let a of sides)for(let i=0;i<40;i++){
  let u=court+a*(5+rand()*9)
  stonework(0x3b5054,u,2,top-rand()*13,6,12+rand()*6,8)
 }
 for(let i=0;i<245;i++){
  let z=rand()*29-18,x=i%2?center(z)+2.19:inn+center(z)+.4
  if(abs(z-bridge)<1&&i%2||abs(z+4)<2.7&&!(i%2))continue
  if(i%2===0)stonework(0x3d494b,x,-.16,z,.57,.61,.69)
  for(let j=0;j<8;j++)put(peak,j%2?0x6e812e:0x29522b,x+signed()*.17,.19,z+signed()*.19,.065,.34+rand()*.48,.07,signed(),0,signed(),5)
 }
 for(let [g,batch] of batches){
  let mesh=add(new T.InstancedMesh(g,material,batch.length))
  batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 let ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [d,a] of [[0,.79],[.14,.36],[.36,.14],[1,0]])grad.addColorStop(d,'rgba(255,126,29,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 let halo=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),blending:T.AdditiveBlending,depthWrite:false})
 for(let p of halos){
  let sprite=add(new T.Sprite(halo))
  sprite.position.copy(p)
  sprite.scale.setScalar(2.47)
 }
 const geo=new T.BufferGeometry(),points=[]
 for(let i=0;i<9700;i++){
  let x=signed()*14,y=rand()*12,z=signed()*14
  points.push(x,y,z,x+.024,y-.42,z)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const rain=add(new T.LineSegments(geo,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time:clock},
  vertexShader:`
   uniform float time;
   varying float fade;
   void main(){
    vec3 q=position;
    float t=mod(time,12.);
    q.x+=t*.7;
    q.y-=t*13.;
    vec3 p=mod(q-cameraPosition+vec3(14.,3.,14.),vec3(28.,12.,28.))-vec3(14.,3.,14.)+cameraPosition;
    fade=length(p-cameraPosition);
    if(p.x< -2.4&&p.x> -8.7&&p.z< -1.&&p.z> -7.&&p.y<6.)fade=17.;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float fade;
   void main(){gl_FragColor=vec4(.68,.84,1.,.26*smoothstep(.31,3.,fade)*(1.-smoothstep(8.,14.,fade)));}
  `})))
 rain.frustumCulled=false
 function update(t,dt,camera){
  clock.value=t
  flash.value=.72*Math.exp(-11*(t%9))+.35*Math.exp(-15*((t+.31)%9))
  for(let i=0;i<halos.length;i++){
   let p=halos[i],s=scene.children.find(o=>o.isSprite&&o.userData.id===i)
   if(!s){s=scene.children.filter(o=>o.isSprite)[i];s.userData.id=i}
   s.position.copy(p).addScaledVector(camera.position.clone().sub(p).normalize(),.31)
  }
 }
 function blocked(x,z){
  if(z<top)return abs(x-court)>5.94||z<top-9.4||z<top-2.52&&abs(x-court)<3.97
  if(z<gate-2)return abs(x-axis(z))>1.61
  if(abs(z-gate)<.54&&abs(x-2)>1.23)return true
  if(x>center(z)+1.98)return abs(z-bridge)>.64||x>market-.27
  if(x<inn+.27&&z<-.8&&z> -7.18){
   if(abs(x-inn)<.32)return abs(z+4)>.71
   return x<inn-5.55||abs(z+4)>2.61||abs(x-inn+3.45)<.79&&abs(z+3.52)<1.12
  }
  return z>15||x< -11.7||x<inn+center(z)+.12&&x>inn+center(z)-6.52&&
   (z< -7.21||z>.24&&z<13.77)
 }
 const views=[
  [0,1.64,0,0,2.24,-18],[1.97,1.66,-16,.31,1.72,-3],
  [-10.25,1.65,-7.43,-8.18,2.84,-3.2],[-7.68,1.57,-5.11,-1.9,1.38,-3.78],
  [-4.96,7.43,-6.3,.74,1.17,3.46],[court,rise+1.7,top-.32,1.61,.3,-12]
 ]
 return {views,floor,blocked,update}
}
