const samples=26
const art=(()=>{
 const pos=[],paint=[],B=0x171729,G=0x443f48,S=0x988b79,F=0xe0d3be,R=0x9d1930
 function face(a,b,c,d,k){
  for(let p of [a,b,c,a,c,d]){
   pos.push(...p);paint.push(...col(k).toArray())
  }
 }
 const polar=(u,r,y)=>[r*cos(u),2.165+y,r*sin(u)]
 function turn(rows,n=32,a=0,span=tau,x=0,z=0){
  let prev
  for(let [y,r,k] of rows){
   let row=[]
   for(let j=0;j<=n;j++){
    let p=polar(a+span*j/n,r,y)
    p[0]+=x;p[2]+=z;row.push(p)
    if(j&&prev)face(prev[j-1],row[j-1],p,prev[j],k)
   }
   prev=row
  }
 }
 turn([[.077,.49],[.178,.513,B],[.21,.557,S],[.228,.548,F],[.229,.509,G],[.217,.49,S],[.106,.475,B]])
 for(let i=0;i<15;i++){
  const a=tau*i/15
  let prev
  for(let [t,y,c] of [[0,.101],[.21,.111,B],[.38,.139,G],[.426,.167,S],[.45,.17,F],[.454,.147,G]]){
   let p=polar(a+t,.144,y),v=polar(a+t-.32,.488,y+.006)
   if(prev)face(prev[0],p,v,prev[1],c)
   prev=[p,v]
  }
 }
 turn([[.082,.179],[.158,.187,B],[.172,.191,S],[.183,.187,G],[.212,.163,S],[.215,.133,G],[.199,.12,B],[.199,0,B]],20)
 turn([[.196,.102],[.216,.1,R],[.228,.082,F],[.228,.051,S],[.212,.042,B]],6)
 for(let j=0;j<8;j++){
  const a=j*PI/4,x=cos(a),z=sin(a)
  turn([[.076,.822],[.127,.845,G],[.15,.815,S],[.15,.747,j%2?G:R],[.125,.742,B],[.094,.749,B]],5,a-.313,.626)
  turn([[.111,.049],[.163,.05,B],[.179,.041,F],[.179,.024,S],[.16,.021,B]],6,0,tau,.793*x,.793*z)
  turn([[.176,.668],[.215,.653,S],[.225,.639,F],[.225,.592,G],[.215,.584,S],[.196,.581,B]],4,a-.31,.62)
  if(j%2)continue
  const rows=[[-.51,.927],[-.473,.991,G],[-.41,1.009,S],[-.362,1.009,B],[-.352,.981,G],[-.118,.981,R],[-.089,1.023,S],[.111,1.023,G],[.168,.956,S],[.168,.894,R],[.136,.88,B]]
  turn(rows,4,a-.134,.268)
  for(let s of [-1,1]){
   let side=rows.map(([y,r])=>polar(a+s*.134,r,y))
   for(let i=2;i<side.length;i++)face(side[0],side[i-1],side[i],side[0],B)
  }
 }
 const g=buf(pos)
 attr(g,'paint',paint);g.computeVertexNormals()
 const m=shader(`
 attribute vec3 paint;
 varying vec3 C,N,P;
 void main(){
 C=paint;N=mat3(modelMatrix)*normal;
 P=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,`
 varying vec3 C,N,P;
 uniform vec3 keyDir,gLamp;
 uniform vec4 gTime;
 void main(){
 vec3 n=normalize(N),e=normalize(cameraPosition-P),r=reflect(-e,n),d=gLamp-P;
 float u=max(0.,dot(n,keyDir)),k=max(0.,dot(n,normalize(d)));
 vec3 sky=mix(vec3(.45,.22,.12),vec3(.24,.32,.54),smoothstep(-.12,.14,r.y));
 sky+=vec3(.97,.74,.45)*pow(1.-abs(r.y),15.);
 float t=max(0.,gTime.y);
 vec3 gold=vec3(1.,.61,.21)*step(0.,gTime.y)*exp(-6.*t)/(1.+.065*dot(d,d));
 vec3 v=C*(sky*.55+vec3(.075,.082,.12)+u*vec3(.88,.64,.47));
 v+=gold*(C*k*3.7+pow(max(0.,dot(r,normalize(d))),12.)*3.);
 gl_FragColor=vec4(v,1.);
 }`,{uniforms:{...shared,...gU},side:T.DoubleSide})
 for(let {e} of rhino.fittings)if(/^cell[RL]$/.test(e.name))grant(mesh(g,m,e))
 gasMat.fragmentShader=gasMat.fragmentShader
 .replace('float w=shape+noise*(.86+.17*spread);',`
 float bank=abs(c+.41*f+.22*g);
 float w=shape+noise*.87+.36*(.16-bank)+.12*flute;
 `)
 .replace('smoothstep(-.085,.45,w)','smoothstep(-.038,.34,w)')
 .replace('vec3(.095,.083,.103),vec3(.83,.62,.445),light*light','vec3(.049,.045,.068),vec3(.99,.746,.501),light*light*light')
 .replace('vec3(.98,.31,.061)*hot*(.78+.5*w)','vec3(1.,.171,.023)*hot*(.22+1.52*smoothstep(.06,.55,w))')
 .replace('vec3(1.86,1.46,.79)*fire','vec3(2.98,1.74,.47)*fire*smoothstep(.01,.44,fire)')
 sleeveMat.fragmentShader=sleeveMat.fragmentShader
 .replace('vec3(.4,.41,.5)','vec3(.25,.32,.47)')
 .replace('.086*shine','(.26+.66*g)*shine')
 .replace('1.56:.0','1.05:.0')
 .replace('gl_FragColor=vec4(col,1.);',`
 float band=pow(abs(sin(2.*u-.03)),12.);
 float seam=smoothstep(-1.22,-1.11,y)*(1.-smoothstep(-.91,-.85,y));
 col+=seam*(vec3(.54,.76,.98)*band+heat*vec3(.79,.24,.061)*pow(abs(sin(u-.72)),5.));
 gl_FragColor=vec4(col,1.);`)
 for(let m of [rhino.style.detail,rhino.style.base])
 m.fragmentShader=m.fragmentShader.replace('addedSpill=inherit(',`
 if(M<2.6||abs(M-6.)<.4){
   float grit=clamp((.54+flake*.46)*ao,0.,1.);
   rgb*=.77+.27*ao+.13*bevel;
   rgb+=vec3(.22,.39,.64)*(edge+.22*bevel)*grit*smoothstep(-.39,.56,n.y);
   rgb+=vec3(.96,.57,.26)*grit*(bevel+.29*bare)*pow(max(dot(V,L),0.),13.);
 }
 addedSpill=inherit(`)
 return(t,p,q)=>{}
})()
