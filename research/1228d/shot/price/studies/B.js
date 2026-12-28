const samples=26
const art=(()=>{
 const P=[],C=[],d=0x10111a,g=0x343747,s=0x776e69,b=0xcac6bf,w=0x991c25,a=0xf49926
 function panel(A,B,D,E,k){
  for(let p of [A,B,D,A,D,E]){
   P.push(...p);C.push(...col(k).toArray())
  }
 }
 let f=0
 function v(x,y,z){return [x*cos(f)-z*sin(f),2.165+y,x*sin(f)+z*cos(f)]}
 function band(profile,n=32,x=0,z=0){
  let old
  for(let [y,r,c] of profile){
   let row=[]
   for(let i=0;i<=n;i++){
    let u=(i+.5)*tau/n
    row.push(v(x+r*cos(u),y,z+r*sin(u)))
    if(i&&old)panel(old[i-1],row[i-1],row[i],old[i],c)
   }
   old=row
  }
 }
 function dog(x,z,W,H,Y,Z,k){
  let old
  for(let [h,l,c] of [[Y,0],[Z-.018,0,g],[Z,.018,s],[Z+.001,.032,k]]){
   let p=W-l,q=H-l,r=min(.043,p*.6,q*.6)
   let row=[[-p,-q+r],[-p+r,-q],[p-r,-q],[p,-q+r],[p,q-r],[p-r,q],[-p+r,q],[-p,q-r]].map(([i,j])=>v(x+i,h,z+j))
   if(old)for(let i=0;i<8;i++)panel(old[i],row[i],row[(i+1)%8],old[(i+1)%8],c)
   old=row
  }
  for(let i=1;i<7;i++)panel(old[0],old[i],old[i+1],old[0],k)
 }
 band([[.106,.49],[.178,.503,g],[.221,.477,b],[.221,.449,g],[.214,.434,s],[.181,.422,d],[.13,.42,g]])
 band([[.089,.15],[.182,.16,d],[.205,.144,s],[.205,.1,g],[.19,.088,d]])
 band([[.19,.089],[.226,.088,s],[.241,.071,b],[.241,.048,g],[.227,.04,d],[.227,0,d]],6)
 for(let j=0;j<16;j++){
  f=j*tau/16
  let A=v(.117,.163,.074),B=v(.427,.174,.033),D=v(.427,.157,.057),E=v(.134,.157,.086)
  panel(A,B,D,E,s)
  panel(E,D,v(.408,.096,.183),v(.145,.105,.11),j%2?g:0x2c2d35)
 }
 for(let i=0;i<8;i++){
  f=i*tau/8
  if(i%2){
   band([[.073,.066],[.157,.065,d],[.169,.05,s],[.169,.033,g],[.15,.027,d],[.15,0,d]],6,.727)
   for(let x of [-.146,.146])dog(.724,x,.055,.05,.067,.124,g)
  }else{
   dog(.889,0,.16,.175,-.201,.183,d)
   dog(.914,0,.119,.138,.173,.223,w)
   for(let h of [-1,1])band([[.223,.036],[.241,.032,s],[.247,.026,b],[.247,.015,g],[.244,0,d]],6,.939,h*.078)
   panel(v(.816,.228,-.103),v(.858,.228,-.107),v(.858,.228,.107),v(.816,.228,.103),a)
  }
  for(let h of [-1,1]){
   let x=.566,z=h*.144
   panel(v(x-.017,.206,z),v(x+.017,.206,z),v(x+.017,.206,z+.028*h),v(x-.017,.206,z+.028*h),b)
  }
 }
 let geo=buf(P);attr(geo,'paint',C)
 let mat=shader(`
 attribute vec3 paint;
 varying vec3 p,c;
 void main(){
 c=paint;p=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`
 varying vec3 p,c;
 uniform vec3 keyDir,gLamp;
 uniform vec4 gTime;
 void main(){
 vec3 n=normalize(cross(dFdx(p),dFdy(p))),e=normalize(cameraPosition-p);
 vec3 r=reflect(-e,n),u=gLamp-p;
 float x=dot(u,u),h=max(dot(n,normalize(u)),0.);
 vec3 sky=mix(vec3(.49,.23,.13),vec3(.44,.58,.84),smoothstep(-.12,.22,r.y));
 float shine=.11+.42*pow(1.-clamp(dot(n,e),0.,1.),3.)+.27*pow(max(0.,1.-abs(r.y)),8.);
 vec3 y=c*(vec3(.34,.36,.47)+vec3(.89,.68,.48)*max(0.,dot(keyDir,n)))+sky*shine*min(1.,3.*c.b);
 y+=vec3(1.,.69,.29)*step(0.,gTime.y)*exp(-max(gTime.y,0.)*7.)*(.081+h*(.41+c)+2.4*pow(max(0.,dot(r,normalize(u))),20.))/(1.+x*.043);
 gl_FragColor=vec4(y/(1.+max(y-.69,0.)*2.4),1.);
 }`,{side:T.DoubleSide,uniforms:{...shared,...gU}})
 for(let o of rhino.by.core.e.children)if(/^cell[LR]$/.test(o.name))grant(mesh(geo,mat,o))
 for(let m of [rhino.style.base,rhino.style.detail]){
  m.fragmentShader=m.fragmentShader.replace('addedSpill=inherit(',`
  float castRim=pow(1.-clamp(dot(n,E),0.,1.),3.);
  vec3 castSky=mix(vec3(.93,.36,.09),vec3(.41,.64,1.),smoothstep(-.21,.09,V.y));
  if(M<2.6||bevel>.5&&M<6.5){
    rgb*=mix(.71,1.04,smoothstep(.38,.93,ao));
    rgb+=castSky*ao*(.225*bevel+.24*bare+.22*castRim+.08*flake)*(.17+.9*castRim+.54*pow(max(0.,1.-abs(V.y)),12.));
  }
  addedSpill=inherit(`)
 }
 gasMat.fragmentShader=gasMat.fragmentShader
 .replace('(.78+.5*w)','(.21+1.08*smoothstep(-.15,.44,w))')
 .replace('.28+shape+noise*.57+.23*jet','.16+shape+noise*.79+.31*jet')
 .replace('1.86,1.46,.79','2.8,1.68,.81')
 .replace('.095,.083,.103','.058,.049,.065')
 .replace('light*light','light*light*(.83+.41*light)')
 .replace('.86+.17*spread','1.02+.08*spread')
 return()=>{}
})()
