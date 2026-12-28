const samples=26
const art=(()=>{
let p=[],c=[],D=0x14151c,G=0x343847,S=0x848892,W=0xded7c9,R=0xa62431,B=0xe89530
function face(t,...v){
 for(let i of [0,1,2,0,2,3]){
 p.push(...v[i]);c.push(...col(t).toArray())
 }
}
function ring(x,z,n,rows){
 let prev
 for(let [d,r,t] of rows){
 let a=[]
 for(let i=0;i<=n;i++){
 let u=(i+.5)*tau/n
 a.push([x+r*cos(u),d,z+r*sin(u)])
 if(prev&&i)face(t,prev[i-1],a[i-1],a[i],prev[i])
 }
 prev=a
 }
}
function plate(a,x,z,w,h,y,k,l,t,b=t){
 let pt=(u,v,d)=>[x+u*cos(a)-v*sin(a),d,z+u*sin(a)+v*cos(a)]
 let prev
 for(let [d,s,m] of [[y,0],[k-l,0,t],[k,l,b]]){
 let i=w/2-s,j=h/2-s,r=min(i,j)*.35
 let q=[[-i+r,-j],[-i,-j+r],[-i,j-r],[-i+r,j],[i-r,j],[i,j-r],[i,-j+r],[i-r,-j]].map(([u,v])=>pt(u,v,d))
 if(prev)for(let f=0;f<8;f++){
 let g=(f+1)%8
 face(m,prev[f],prev[g],q[g],q[f])
 }
 prev=q
 }
 for(let f of [1,3,5])face(t,prev[0],prev[f],prev[f+1],prev[f+2])
}
ring(0,0,8,[[.121,.585],[.216,.599,D],[.235,.578,S],[.235,.528,G],[.217,.503,W],[.106,.487,D]])
for(let j=-3;j<=3;j++){
 let y=.105,z=.117*j,w=min(.447,.58-abs(z))-.012
 let q=[[y,z+.05],[.159,z+.021],[.177,z+.002],[.177,z-.019],[y,z-.028]]
 for(let i=1;i<5;i++){
 let h=q[i-1],f=q[i]
 face([0,D,G,S,0x222432][i],[-w,...h],[w,...h],[w,...f],[-w,...f])
 }
}
for(let i=0;i<8;i++){
 let a=i*tau/8,x=cos(a),z=sin(a)
 let pad=(r,...args)=>plate(a,x*r,z*r,...args)
 pad(.847,.405,.335,.076,.213,.031,D,G)
 pad(.879,.363,.283,-.23,.242,.026,i%2?R:G,i%2?0xcc5550:S)
 pad(.994,.056,.243,.212,.248,.005,i%2?W:B)
 pad(.73,.192,.171,.225,.266,.018,G,S)
 ring(x*.734,z*.734,6,[[.26,.071],[.288,.071,D],[.298,.056,W],[.298,.033,S],[.287,.026,D],[.287,0,D]])
 for(let s of [-1,1]){
 let u=.79*x-.219*z*s,v=.79*z+.219*x*s
 ring(u,v,6,[[.067,.045],[.135,.045,D],[.145,.034,S],[.145,0,W]])
 }
}
let g=buf(p);attr(g,'paint',c);g.computeVertexNormals()
let m=shader(`
attribute vec3 paint;
varying vec3 P,N,C;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=normalize(mat3(modelMatrix)*normal);
 C=paint;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,`
uniform vec3 keyDir,gLamp;
uniform vec4 gTime;
varying vec3 P,N,C;
void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),e=normalize(cameraPosition-P),v=reflect(-e,n);
 float r=1.-max(0.,dot(e,n));
 vec3 h=gLamp-P,l=normalize(h);
 vec3 a=C*(vec3(.32,.356,.46)+max(0.,dot(n,keyDir))*vec3(1.,.72,.46));
 a+=mix(vec3(.48,.265,.197),vec3(.48,.664,.97),smoothstep(-.18,.12,v.y))*(.088+.51*r*r)*min(1.,C.b*3.);
 a+=vec3(1.,.757,.526)*pow(max(0.,dot(v,keyDir)),19.);
 a+=vec3(1.,.59,.245)*step(0.,gTime.y)*exp(-max(0.,gTime.y)*6.)*(C*2.9*max(0.,dot(n,l))+2.7*pow(max(0.,dot(v,l)),11.)+.056)/(1.+dot(h,h)*.058);
 gl_FragColor=vec4(a,1.);
}`,{uniforms:{...shared,...gU},side:T.DoubleSide})
for(let {e} of rhino.fittings)if(e.name.startsWith("cell")){
 let a=mesh(g,m,e)
 a.position.y=2.165;grant(a)
}
for(let a of [rhino.style.detail,rhino.style.base]){
 let k='addedSpill=inherit('
 a.fragmentShader=a.fragmentShader.replace(k,`
 if(M<2.5||abs(M-6.)<.3){
 float seal=clamp(bevel*.57+bare*.27+flake*.44,0.,1.);
 rgb*=mix(vec3(.70,.77,.94),vec3(1.17,1.11,1.06),smoothstep(.08,.54,rgb.r))*(.68+.42*ao);
 rgb+=ao*seal*(vec3(.28,.47,.77)*smoothstep(.01,.5,V.y)*(.185+.61*edge)+vec3(1.,.63,.28)*pow(max(0.,dot(V,L)),26.));
 }
 `+k)
}
sleeveMat.fragmentShader=sleeveMat.fragmentShader.replace('gl_FragColor=vec4(col,',`
 float rim=exp(-abs(y+.12)*35.)+.55*exp(-abs(y+.52)*17.);
 col+=vec3(.55,.70,.99)*shine*(.09+.36*edge);
 col+=heat*vec3(1.,.57,.095)*rim*(.46+g);
 gl_FragColor=vec4(col,`)
gasMat.fragmentShader=gasMat.fragmentShader.replace('float alpha=',`
 float core=hot*max(0.,jet+.36*f+.11);
 rgb=mix(rgb,rgb*vec3(1.04,.65,.4),hot*(1.-smoothstep(.14,.8,fire)));
 rgb+=vec3(1.6,2.1,2.2)*core*core;
 float alpha=`)
return(t,p,q)=>{}
})()
