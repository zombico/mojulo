import {build as coast} from '../s07/merge.mjs'
export function detail(parent){
 const forms=[],table=new Map(),decisions=[],T=2*Math.PI,{cos:C,sin:S}=Math
 let group,state
 function begin(id,seed,intent,evidence){
  state=seed;group=id
  decisions.push({id:'port/'+id,kind:'authored',depends:['added/harbour'],intent,evidence})
 }
 function rand(){let t=state+=0x6d2b79f5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
 const pick=a=>a[Math.floor(rand()*a.length)],loop=(n,f)=>Array.from({length:n},(_,i)=>f(i))
 function tri(color,a,b,c){
 let id='port/'+group+'/'+color
 if(!table.has(id)){let f={id,group,decision:'port/'+group,xyz:[],role:'decor',color:'#'+color};table.set(id,f);forms.push(f)}
 table.get(id).xyz.push(...a,...b,...c)
 }
 const quad=(c,a,b,d,e)=>{tri(c,a,b,d);tri(c,a,d,e)}
 function loft(c,a,b,cap=true){
 a.forEach((p,i)=>{let j=(i+1)%a.length;quad(c,p,a[j],b[j],b[i])})
 if(cap)for(let i=2;i<a.length;i++){tri(c,a[0],a[i-1],a[i]);tri(c,b[0],b[i-1],b[i])}}
 function box(c,x,y,z,w,h,d){
 let row=v=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+s*w/2,y+v,z+t*d/2])
 loft(c,row(0),row(h))}
 function pot(c,x,y,z,a,b,h,n=10){
 let ring=(v,r)=>loop(n,i=>[x+C(T*i/n)*r,v,z+S(T*i/n)*r])
 loft(c,ring(y,a),ring(y+h,b))}
 function fruit(c,x,y,z){
 let rim=(r,h)=>loop(7,i=>[x+r*C(i*T/7),y+h,z+r*S(i*T/7)])
 let m=rim(.081,.07)
 loft(c,rim(.048,.002),m,false);loft(c,m,rim(.038,.131),false)
 for(let i=0;i<7;i++)tri(c,rim(.038,.131)[i],rim(.038,.131)[(i+1)%7],[x,y+.14,z])
 }
 function line(c,a,b,r=.018,N=5){
 let u=b.map((v,i)=>v-a[i]),norm=v=>v.map(q=>q/Math.hypot(...v)),cross=([x,y,z],[l,m,n])=>[y*n-z*m,z*l-x*n,x*m-y*l]
 u=norm(u);let v=norm(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),w=cross(u,v)
 const ring=p=>loop(N,i=>p.map((e,k)=>e+r*(C(T*i/N)*v[k]+S(T*i/N)*w[k])))
 loft(c,ring(a),ring(b),false)}
 const iron='283036',wood='75432b',dark='352723',brass='c98a3f',cream='f8dfac',stones=['ddb885','c5976a','cfa273','ecce9d'],red='b74326',blue='324775',deep='1a3639'
 function flower(x,y,z,k){
 pot('ac4326',x,y,z,.14*k,.24*k,.42*k);pot('cc6937',x,y+.36*k,z,.255*k,.255*k,.085*k)
 for(let i=0;i<14;i++){
 let u=x+.23*k*C(i*2.4),v=z+.18*k*S(i*2.4),h=y+k*(.45+rand()*.25)
 pot(pick(['386128','627225','769334']),u,h-.16*k,v,.08*k,.14*k,.18*k,5)
 if(i%2)pot(pick(['ff4326','dd2024','b71739']),u,h,v,.095*k,.068*k,.11*k,6)}}
 const homes=[80,91,102,113],roofs=[11.20,9.55,12.30,11.00]
 begin('fronts',127,'Seat all four facades on their original walls.','Use a thin limewash facing to cover the schematic openings. The door recesses are relief.')
 for(let [i,x] of homes.entries()){
 let h=roofs[i],wall=['dda66a','edc587','e5ad65','d99960'][i]
 box(wall,x,3.4,84.061,8,h-3.4,.055)
 box('aa7955',x,3.4,84.11,8,.56,.11)
 for(let s of [-1,1]){
 for(let j=0;j<(h-3.65)/.42;j++)box(pick(stones),x+s*3.78,3.4+j*.42,84.12,j%2?.43:.59,.405,.13)
 line('805046',[x+s*4.45,h,84.405],[x,h+2.09,84.405],.13,8)
 for(let j=0;j<23;j++)line(pick(['af4928','ba5331','d97342']),[x+s*j*.2,h+2.19-.093*j,84.44],[x+s*j*.2,h+2.19-.093*j,83.93],.105,7)
 }
 for(let side of [-1,1]){
 for(let z of [79.5,82.5]){
 for(let y of [4.25,7.21]){
 let u=x+side*4.08
 box(deep,u,y,z,.11,1.63,1.12)
 for(let h of [0,1.66])box('ca9969',u,y+h,z,.29,.125,1.39)
 for(let q of [-1,1])box('654637',u+side*.04,y,z+.29*q,.08,1.64,.055)
 }}
 }
 for(let j=0;j<37;j++){
 let q=rand()*6.8-3.4,y=4+rand()*(h-4.4)
 box(pick(['c48352','d4955d','dfab7b']),x+q,y,84.094,.09+rand()*.34,.05+rand()*.09,.009)}
 box(pick(stones),x,h-.28,84.16,8.21,.22,.28)
 for(let j=0;j<16;j++){
 let a=Math.PI*j/16+.005,b=Math.PI*(j+1)/16-.005
 const slice=t=>[[1.06,84.1],[1.32,84.1],[1.32,84.34],[1.06,84.34]].map(([r,z])=>[x+C(t)*r,5.32+S(t)*r,z])
 loft(pick(stones),slice(a),slice(b))}
 for(let s of [-1,1])for(let j=0;j<5;j++)box(pick(stones),x+1.19*s,3.4+.384*j,84.22,.265,.375,.25)
 for(let k=0;k<16;k++){
 let u=(k-7.5)*.135
 box(pick([wood,'583729','714632','674431']),x+u,3.41,84.14,.134,1.94+Math.sqrt(1.16-u*u),.078)}
 for(let s of [-1,1]){
 for(let v of [3.64,5.15])box(iron,x+s*.56,v,84.195,.93,.065,.04)
 pot(brass,x+s*.21,4.28,84.24,.062,.062,.13)
 let X=x+s*2.32,Y=6.34
 box(iron,X,Y,84.4,.08,.075,.63);box(iron,X,Y-.62,84.63,.34,.07,.34)
 pot('ffc45b',X,Y-.55,84.63,.15,.2,.43,6);pot(iron,X,Y-.12,84.63,.27,.045,.15,6)
 for(let r of [-1,1])line(iron,[X+r*.12,Y-.6,84.77],[X+r*.16,Y-.09,84.77],.021)
 }
 }
 begin('balconies',498,'Repeat shutter, rail and planter assemblies on the vertical plane.','Height and count follow the existing eaves.')
 for(let [i,x] of homes.entries()){
 let y=6.96
 for(let dx of [-2.65,0,2.65]){
 let X=x+dx
 box(dark,X,y,84.13,1.26,1.81,.16)
 for(let a of [-1,1]){
 box('396065',X+a*.275,y+.12,84.22,.46,1.59,.04)
 box(deep,X+a*.97,y,84.19,.56,1.84,.15)
 for(let k=0;k<10;k++)box('375450',X+a*.97,y+.08+.165*k,84.28,.47,.055,.057)
 }
 for(let j=1;j<=3;j++)box(wood,X,y+j*.44,84.25,1.15,.045,.05)
 for(let h of [0,1.85])box(pick(stones),X,y+h,84.22,1.52,.14,.26)
 }
 box('c39367',x,y-.17,84.61,3.66,.19,1.04)
 for(let h of [0,.94])box(iron,x,y+h,85.1,3.56,.055,.057)
 for(let k=-9;k<=9;k++)box(iron,x+k*.195,y,85.1,.026,.96,.026)
 for(let s of [-1,1]){
 line(iron,[x+1.74*s,y+.96,84.1],[x+1.74*s,y+.96,85.12],.029)
 line(iron,[x+1.49*s,y-.75,84.12],[x+1.49*s,y-.13,85],.05)}
 for(let k=-2;k<=2;k++)flower(x+k*.57,y+.51,85.16,.93)
 box(wood,x,y+.49,85.16,3,.13,.38)
 }
 begin('stalls',911,'Fit a pair of striped market stalls beside the clear strip.','Canvas and goods stay on the building side.')
 for(let [x,c] of [[91,red],[102,blue]]){
 for(let i=0;i<16;i++){
 let a=x-2.3+i*.2875,b=a+.288,color=i%2?cream:c
 quad(color,[a,6.74,84.23],[b,6.74,84.23],[b,6.02,85.51],[a,6.02,85.51])
 box(color,(a+b)/2,5.82,85.5,.287,.206,.021)
 tri(color,[a,5.83,85.51],[b,5.83,85.51],[(a+b)/2,5.74,85.51])
 }
 for(let s of [-1,1])line(iron,[x+s*2.24,4.98,84.15],[x+s*2.24,6.02,85.5],.034)
 box(dark,x,3.44,84.9,3.8,.85,.83)
 for(let i=0;i<19;i++)box(pick([wood,'8c5536','99603b']),x-1.8+i*.2,3.45,85.32,.189,.8,.07)
 for(let i=-2;i<=2;i++){
 let u=x+i*.77
 box('b4763e',u,4.25,84.91,.755,.15,.91)
 for(let j=0;j<12;j++){
 let a=u+(j%4-1.5)*.167,b=84.68+Math.floor(j/4)*.21
 fruit(i===-2?'8aad46':i===2?'c83b1d':pick(['f5be23','ffaa1b','ffdc45']),a,4.39,b)
 }}
 }
 for(let x of [80,91,102,113]){
 for(let s of [-1,1])flower(x+s*(x===80||x===113?1.62:2.77),3.41,84.79,1.54)
 let X=x-2.96
 for(let j=0;j<3;j++)for(let k=0;k<16;k++){
 let p=t=>[X+C(t)*(.24+j*.033),5.16+.44*S(t),84.29+j*.027]
 line('bb8447',p(k*T/16),p((k+1)*T/16),.031)}
 for(let j=0;j<2;j++){
 let u=x+3.21-j*.19,v=3.4+j*.55
 box(dark,u,v,84.88,.73,.54,.66)
 for(let k=0;k<4;k++)box('b87941',u,v+.016+k*.13,85.23,.81,.105,.045)
 for(let s of [-1,1])box(wood,u+s*.32,v,85.264,.07,.56,.05)}
 }
 begin('edge',283,'Keep moorings on the outer kerb.','The deck corners and the curved mole remain as inherited.')
 for(let k=0;k<43;k++){
 box(pick(stones),79+k,3.397,87.82,.987,.075,.35)
 if(k%4===1){pot(iron,79+k,3.47,87.8,.168,.115,.38);pot(iron,79+k,3.85,87.8,.184,.19,.085)}
 }
 for(let [x,z] of [[73,95],[83,99],[68,108],[84,108]]){
 let p=t=>[x+(Math.max(80,x+1)-x)*t,.74+3.11*t-3.1*S(Math.PI*t)*.42,z+(87.79-z)*t]
 for(let k=0;k<18;k++)line('926443',p(k/18),p((k+1)/18),.028)
 }
 const route=loop(161,i=>[120-i*.25,3.4,86.56])
 return {...parent,revision:'tide-08',parent:parent.revision,forms:parent.forms.concat(forms),decisions:parent.decisions.concat(decisions),routes:{...parent.routes,quay:route},change:{preserved:parent.forms.map(f=>f.id),added:forms.map(f=>f.id),changed:[],bounds:[[67,0,78],[122,16,110]],review:['port/edge']},limits:['Quay and bridge are separate sampled routes. No clearance claim elsewhere.']}
}
export function build(){return detail(coast())}
