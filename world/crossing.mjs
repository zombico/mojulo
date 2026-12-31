// The Living Crossing. One disposable working set per open crossing.
// The persisted seed contains the plan and laws, never the scratch page.
import {compileLight,bindLight,residentGems} from './light.mjs'
const seed={"source": "Bellwater Cut", "nodes": {"west": [-5.9375, 0, 0.0], "crown": [0.0, 0.42, 0.0], "east": [5.9375, 0, 0.0]}, "edges": [{"start": "west", "end": "crown", "lengthM": 5.9375, "widthM": 1.35, "kind": "bridge", "grade": 0.0707}, {"start": "crown", "end": "east", "lengthM": 5.9375, "widthM": 1.35, "kind": "bridge", "grade": 0.0707}], "stairs": [{"start": "foot", "end": "elbow", "lengthM": 6.0312, "widthM": 1.5, "kind": "stairs", "risers": 16, "riseM": 0.18, "goingM": 0.27695, "landingDepthM": 1.6}, {"start": "elbow", "end": "terrace", "lengthM": 6.2441, "widthM": 1.5, "kind": "stairs", "risers": 14, "riseM": 0.18, "goingM": 0.33172, "landingDepthM": 1.6}]}
const dependencies=Object.freeze({
 span:['layout'],layout:['all bodies','all cells','witness'],shift:['pair form','light envelope','deck audit'],
 'pair form':['local stamps','shadow','aura'],'light envelope':['cell differences','light records'],
 mute:['emission switch','deck audit'],'all bodies':['shadow'],'all cells':['light records'],
 'light records':['witness'],shadow:['witness'],'emission switch':['witness'],camera:['witness'],clock:['witness'],field:['witness'],witness:['reflection','main'],reflection:['water'],water:['finish'],main:['finish']
});

export function bakeLight(definition){
 const gems=residentGems(definition)
 if(definition.presentation?.crossing)gems.push(crossingGem())
 return gems
}
export function crossingGem(){
 return compileLight(JSON.stringify(['bellwater/1',seed]),dependencies)
}
export function crossing(gem=crossingGem()){
 const binding=bindLight(gem)
 if(JSON.stringify(gem)!==JSON.stringify(crossingGem()))throw Error('Stale crossing gem')
// Site axes. Bellwater east becomes local -Z. The deck follows the two source grades.
const {sin,cos,sqrt,floor,ceil,abs,max,min,PI,pow}=Math,TAU=2*PI,clamp=(x,l,h)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.sqrt(dot(a,a)),unit=a=>mul(a,1/(len(a)||1)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];

const CCA={pitch:.25,origin:[-16,-3,-24],shape:[128,64,160],flags:{deck:1,structure:2,earth:4,living:8,brass:16,flame:32,water:64,light:128}};
const homeSpan=seed.edges[0].lengthM*2,river=-1.35;
function grid(p){return p.map((x,i)=>floor((x-CCA.origin[i])*4))}
function address(x,y,z){return x<0||y<0||z<0||x>=128||y>=64||z>=160?-1:x+y*128+z*8192}
const flux=d=>max(0,1-d/4.8)**2/(.34+d*d);
function prescribe(span){
 const half=span/2,ratio=seed.nodes.crown[1]/(homeSpan/2),top=z=>(half-abs(z))*ratio;
 const width=seed.edges[0].widthM,edge=width/2+.135;
 const steps=2*ceil(half/.22),decks=Array.from({length:steps+1},(_,i)=>{const z=half-i*span/steps;return [0,top(z),z]});
 const probes=decks.map(([x,y,z])=>[-.5,0,.5].map(f=>[f*width,y,z]));
 const candidates=decks.map(([x,y,z],i)=>({i,pair:[[-edge,y+1.41,z],[edge,y+1.41,z]]}));
 const floorLight=.061;
 function score(l,p){return l.pair.reduce((n,q)=>{let d=sub(q,p),r=len(d);return n+flux(r)*d[1]/r},0)}
 const table=candidates.map(l=>probes.map(row=>min(...row.map(p=>score(l,p)))));
 // Ordered shortest path with mandatory end posts. Each interval must meet its target
 // using only the two pairs bracketing it. Extra lamps outside that interval can only help.
 let paths=[{path:[0],cost:0}],checked=0;
 for(let b=1;b<=steps;b++){
  let win;
  for(let a=0;a<b;a++){
   if(!paths[a])continue;
   checked++;
   let ok=true;for(let x=a;x<=b;x++)if(table[a][x]+table[b][x]<floorLight){ok=false;break}
   if(!ok)continue;
   const cost=paths[a].cost+(b-a)**2,path=paths[a].path;
   if(!win||path.length+1<win.path.length||(path.length+1===win.path.length&&cost<win.cost))win={path:path.concat(b),cost};
  }
  paths.push(win)
 }
 const route=paths[steps].path,pairs=route.map(i=>candidates[i]),bridge=pairs.flatMap(l=>l.pair),z0=-half-5.6;
 const lights=[...bridge,[-3.25,3.96,z0+2.22],[3.25,3.96,z0+2.22],[0,3.55,z0+.94],[-2.1,2.04,-half-1.03],[2.1,2.04,-half-1.03],[-2.1,1.78,half+1.18],[2.1,1.78,half+1.18]];
 const audit=mute=>probes.map(row=>min(...row.map(p=>pairs.reduce((n,l,i)=>n+(i===mute?0:score(l,p)),0))));
 const middle=floor(pairs.length/2),normal=audit(-1),loss=audit(middle);
 return {span,half,width,top,edge,steps,decks,pairs,probes,route,checked,lights,z0,normal,loss,floorLight,bridge:bridge.length,middle};
}
function manifest(span,shift=0,partial=null){
 if(![8,homeSpan,16].includes(span)||!offsets.includes(shift))throw Error('Invalid crossing geometry');
 const plan=partial||placement(prescribe(span),shift),{half:h,width,top,edge,steps,decks,pairs,lights,z0:Z}=plan;
 const field=partial?null:new Uint32Array(128*64*160);
 const own=new Map(),under=new Map();let collect=false,offset=-1,endOffset=-1;
 function stamp(p,B){const i=address(...grid(p));if(i>=0){if(collect)own.set(i,(own.get(i)||0)|B);else field[i]|=B}}
 function volume(a,b,B){
  const l=grid(a),u=grid(b);
  for(let z=max(0,l[2]);z<=min(159,u[2]);z++)for(let y=max(0,l[1]);y<=min(63,u[1]);y++)for(let x=max(0,l[0]);x<=min(127,u[0]);x++)field[x+y*128+z*8192]|=B
 }
 if(!partial){volume([-16,river,-24],[16,river,16],64);
 for(const [i,p]of lights.entries()){
  const [a,b,c]=grid(p);
  for(let z=c-20;z<=c+20;z++)for(let y=b-20;y<=b+20;y++)for(let x=a-20;x<=a+20;x++){
   const j=address(x,y,z);if(j<0)continue;
   const d=(x+.5-a)**2+(y+.5-b)**2+(z+.5-c)**2;
   if(d<21*21)field[j]|=128|(1<<(8+i))
  }
 }
 }
 let randSeed=4915;function r(){randSeed=(Math.imul(1664525,randSeed)+1013904223)>>>0;return randSeed/4294967296}
 const R=(a,b)=>mix(a,b,r()),sg=()=>r()<.5?-1:1;
 let data=new Float32Array(partial?26000:3000000),cursor=0,kind=2,cuts=[],order=0;
 function chapter(name,k){kind=k;cuts.push({name,first:cursor/10})}
 const pal={};function col(hex,t=1){return mul((pal[hex]??=[16,8,0].map(b=>((hex>>b)&255)/255)),t)}
 function point(p,n,c,m){
  if(cursor+10>data.length){let next=new Float32Array(data.length+1600000);next.set(data);data=next}
  const j=cursor;cursor+=10;
  data[j]=p[0];data[j+1]=p[1];data[j+2]=p[2];data[j+3]=n[0];data[j+4]=n[1];data[j+5]=n[2];data[j+6]=c[0];data[j+7]=c[1];data[j+8]=c[2];data[j+9]=m
 }
 function tri(a,b,c,C,m=0,nn=null){
  const n=nn||unit(cross(sub(b,a),sub(c,a)));
  point(a,n,C,m);point(b,n,C,m);point(c,n,C,m);
  stamp(a,m>=20?32:kind);stamp(mul(add(add(a,b),c),1/3),kind)
 }
 function quad(a,b,c,d,C,m=0){tri(a,b,c,C,m);tri(a,c,d,C,m)}
 const up=[0,1,0],X=[1,0,0];
 function beam(a,b,w,d,C,m=1){
  let v=unit(sub(b,a)),u=mul(unit(cross(v,abs(v[1])>.95?X:up)),w/2),k=mul(unit(cross(v,u)),d/2);
  const end=p=>[add(add(p,u),k),add(sub(p,u),k),sub(sub(p,u),k),add(sub(p,k),u)];
  const A=end(a),B=end(b);
  quad(...A,C,m);quad(...B,C,m);
  for(let i=0;i<4;i++)quad(A[i],B[i],B[(i+1)%4],A[(i+1)%4],C,m)
 }
 function box(x,y,z,w,b,d,C,m=1){beam([x-w/2,y,z],[x+w/2,y,z],d,b,C,m)}
 function rod(a,b,w,d,C,m=1,N=9){
  let v=unit(sub(b,a)),u=unit(cross(v,abs(v[1])>.95?X:up)),k=cross(v,u);
  const P=i=>add(mul(u,cos(i*TAU/N)),mul(k,sin(i*TAU/N)));
  let p=P(0);
  for(let i=1;i<=N;i++){
   let q=P(i),u0=add(a,mul(p,w)),u1=add(a,mul(q,w)),v0=add(b,mul(p,d)),v1=add(b,mul(q,d));
   quad(u0,u1,v1,v0,C,m);if(m>=20||m===3){tri(a,u0,u1,C,m);tri(b,v1,v0,C,m)}p=q
  }
 }
 function lathe(x,y,z,rings,C,m=3,N=24){
  const P=([b,w],i)=>[x+w*cos(TAU*i/N),y+b,z+w*sin(TAU*i/N)];
  for(let j=1;j<rings.length;j++)for(let i=0;i<N;i++)quad(P(rings[j-1],i),P(rings[j],i),P(rings[j],i+1),P(rings[j-1],i+1),C,m)
 }
 const red=col(0xc74221),dark=col(0x52291b),oak=col(0x93563b),gold=col(0xe6a947),iron=col(0x36494a),tile=col(0x416467),stone=col(0x808a84),black=col(0x192b2c);
 function lantern(i,s=1,hang=false){
  const [x,y,z]=lights[i],L=(arr,c,m)=>lathe(x,y,z,arr.map(a=>mul(a,s)),c,m,8);
  L([[-.34,.118],[-.29,.2],[.24,.18],[.31,.115]],col(0xffc55d),20+i);
  L([[-.47,.085],[-.385,.17],[-.36,.25],[-.315,.23],[-.29,.15]],iron,3);
  L([[.235,.19],[.265,.27],[.28,.335],[.315,.33],[.39,.16],[.48,.042],[.58,.01]],iron,3);
  for(let j=0;j<8;j++){
   const co=cos(j*PI/4),si=sin(j*PI/4);
   beam([x+s*.202*co,y-.29*s,z+s*.202*si],[x+s*.184*co,y+.26*s,z+s*.184*si],.019*s,.021*s,dark)
  }
  for(const [Y,w] of [[-.35,.249],[.295,.335],[.41,.14]])L([[Y,w],[Y+.022,w]],gold,3);
  if(hang){rod([x,y+.49*s,z],[x,6.05,z],.022,.019,iron,3);for(let j=-1;j<=1;j++)rod([x+j*.06,y-.42*s,z],[x+j*.07,y-1.04*s,z],.025,.042,red,1)}
 }
 function fixture(i){const p=pairs[i];collect=i===plan.middle;if(collect)offset=cursor/10;for(let k=0;k<2;k++){
  const [x,Y,z]=p.pair[k],y=Y-1.41;
  box(x,y+.31,z,.21,1.38,.21,red);
  for(const [b,w]of [[.04,.25],[.74,.235],[.9,.27],[.946,.25]])box(x,y+b,z,w,.043,w,gold,3);
  lantern(2*i+k);
  if(i>0&&i<pairs.length-1){
   rod([x,-2,z],[x,y-.27,z],.18,.171,dark);
   for(let s of [-1,1])beam([x,y-1.26,z],[x,y-.18,z+s*1.3],.15,.164,red)
  }
 }
 if(collect)endOffset=cursor/10;collect=false;
 }
 if(partial){kind=2;fixture(plan.middle);return {own,vertices:data.slice(0,cursor)}}
 chapter('The crossing',1);
 for(let j=1;j<=steps;j++){
  const [x,y,z]=decks[j],l=span/steps,t=z+l/2,Y=top(t);
  box(0,Y-.058,t,1.92,.114,l-.007,col(0xaf6641,R(.74,1.16)),2);
  volume([-.96,Y-.112,z],[.96,Y,t+l/2],1);
  for(let s of [-1,1]){
   const u=edge*s,A=decks[j-1];
   for(let [off,w,c] of [[-.26,.29,dark],[.12,.09,red],[.48,.055,red],[.79,.101,red],[.842,.022,gold]])beam([u,y+off,z],[u,A[1]+off,A[2]],w,w,c,off>.84?3:1);
   if(j%2===0)box(u,Y+.42,t,.049,.71,.055,red);
   box(u*.78,Y+.001,t,.023,.01,.025,iron,3)
  }
 }
 chapter('Rail and flame',2);
 for(let i=0;i<pairs.length;i++)fixture(i);
 chapter('Two landings',4);
 for(let s of [-1,1]){
  for(let k=0;k<10;k++)for(let j=-5;j<=5;j++)box(j*1.04+(k%2)*.25,-.155,s*(h+.34+k*.681),1.026,.31,.669,col(0x748284,R(.74,1.12)),2);
  for(let j=0;j<5;j++)for(let i=-6;i<=6;i++)box(i*1.1+(j%2)*.45,-.47-j*.316,s*(h+.42),1.081,.308,.72,col(0x636e68,R(.8,1.21)),2)
 }
 const rise=seed.stairs[0].riseM,base=10*rise;
 for(let j=0;j<10;j++)box(0,(j+1)*rise/2,-h-.31*j-.2,4.22,(j+1)*rise,.33,col(0x928a75,R(.91,1.1)),2);
 for(let s of [-1,1]){
  beam([2.16*s,.03,-h],[2.16*s,base,-h-3.14],.24,.21,stone,2);
  for(let i=0;i<=5;i++)box(s*2.18,.42+i*.35,-h-i*.62,.15,.96,.15,red);
  beam([2.18*s,.87,-h],[2.18*s,base+.87,-h-3.1],.15,.14,red)
 }
 for(let j=0;j<5;j++)for(let i=-4;i<=4;i++)box(i*1.11+(j%2)*.4,.2+.35*j,Z,1.101,.347,5.04,col(0x687475,R(.77,1.04)),2);
 box(0,1.76,Z,10.82,.16,5.34,oak);
 const li=plan.bridge;
 for(let i=li+3;i<li+7;i++){
  const [x,y,z]=lights[i];
  lathe(x,0,z,[[0,.44],[.22,.44],[.36,.27],[y-.56,.17],[y-.45,.38]],stone,2,8);lantern(i,1.33)
 }
 chapter('Belfry',2);
 for(const x of [-4.3,-2.06,2.06,4.3])for(const z of [Z+1.79,Z-1.79]){
  rod([x,1.83,z],[x,6.23,z],.215,.18,red,1,16);
  for(const [y,w,b,c] of [[1.83,.33,.24,stone],[2.07,.243,.14,gold],[2.36,.233,.045,gold],[5.19,.223,.065,gold],[5.4,.238,.15,iron],[5.69,.3,.14,gold]]){
   rod([x,y,z],[x,y+b,z],w,w,c,3,12)
  }
  for(let l=0;l<3;l++){
   box(x,5.81+l*.22,z,.78+.53*l,.17,.51,red);box(x,5.93+l*.22,z,.37,.15,.9+l*.32,oak)
  }
  for(const s of [-1,1])beam([x,5.05,z],[x+.91*s,5.84,z],.134,.17,oak);
 }
 for(const z of [Z+1.79,Z-1.79]){
  for(const [y,b,d,c] of [[5.44,.19,9.95,red],[5.64,.07,9.63,gold],[5.95,.28,10.6,red],[6.27,.11,11.25,gold]])box(0,y,z,d,b,.29,c);
  for(let i=-20;i<=20;i++)box(i*.24,6.1,z+.205,.11,.13,.25,iron)
 }
 for(let s of [-1,1])for(let x=2.36;x<4.12;x+=.135)box(x*s,3.65,Z-1.7,.064,3.52,.1,oak);
 for(let x=-2;x<=2;x+=.16)box(x,3.66,Z-1.92,.091,3.64,.13,red);
 function roof(cx,cy,cz,L,D,t){
  const corner=(a,b)=>[cx+a*L,cy+t*(1.85*(1-b)**2+.85*abs(a)**4*(.35+.65*b)+.08*abs(a)**2),cz];
  for(let s of [-1,1]){
   function p(a,b,o=0){let q=corner(a,b);q[2]+=s*D*b;q[1]+=o*t;return q}
   const N=ceil(2*L/.205);
   for(let i=0;i<N;i++){
    const a=i/N*2-1,f=a+2/N,c=col(0x3a5b60,R(.81,1.16));
    for(let j=0;j<7;j++){
     const b=j/7,k=(j+1)/7;
     quad(p(a,b),p(a,k),p(f,k),p(f,b),c,3);
     rod(p(a,b),p(a,k),.045*t,.045*t,iron,3,5);
     if(i%2===0)beam(p(a,b,-.16),p(a,k,-.16),.107,.175,dark);
     if(i===0||i===N-1)beam(p(i===0?-1:1,b),p(i===0?-1:1,k),.2,.27,gold,3)
    }
    beam(p(a,1,-.09),p(f,1,-.09),.12,.24,iron);
    beam(p(a,1,-.205),p(f,1,-.205),.16,.041,gold,3);
    beam(p(a,.97,-.32),p(f,.97,-.32),.16,.18,red)
   }
   for(let i=0;i<32;i++)beam(p(i/16-1,0,.05),p((i+1)/16-1,0,.05),.21,.21,iron);
   let P=p(s,0,.11);
   for(let j=1;j<=6;j++){let b=add(P,[s*.072*t,.04*j*t,0]);rod(P,b,t*.17,t*.14,gold,3);P=b}
  }
 }
 roof(0,6.22,Z,6.02,3.76,1);
 box(0,7.97,Z,5.5,1.42,2.9,dark);
 for(let i=-11;i<=11;i++)box(i*.24,8.21,Z+1.5,.131,1.06,.12,red);
 roof(0,8.7,Z,3.9,2.48,.7);
 lathe(0,10,Z,[[0,.21],[.36,.3],[.52,.12],[1.51,.012]],gold,3);
 lantern(li,1.53,true);lantern(li+1,1.53,true);
 chapter('The bronze voice',16);
 const bronze=col(0x967036);
 const bellY=2.47;
 lathe(0,bellY,Z,[[0,1.08],[.14,1.09],[.22,.98],[.44,.916],[1.68,.86],[2.03,.79],[2.23,.59],[2.38,.28],[2.4,0]],bronze,3,48);
 for(let y of [.105,.24,.47,.56,1.45,1.84,2.01]){let a=y<.2?1.103:y<.4?1:y<1?.947:y<1.7?.892:y<2?.853:.815;lathe(0,bellY,Z,[[y,a],[y+.055,a]],gold,3,48)}
 for(let i=0;i<24;i++){
  let a=TAU*i/24;
  for(let j=0;j<3;j++)rod([.84*cos(a),4+j*.11,Z+.84*sin(a)],[.92*cos(a),4+j*.11,Z+.92*sin(a)],.06,.026,gold,3,6)
 }
 rod([0,4.84,Z],[0,6.64,Z],.14,.12,gold,3);
 rod([0,3.45,Z+.91],[0,3.45,Z+.995],.31,.29,gold,3,32);
 rod([0,3.45,Z+.992],[0,3.45,Z+1.013],.215,.215,col(0xffbc43),li+22,32);
 for(let i=0;i<56;i++){
  const a=i*TAU/56,P=(a,r)=>[r*sin(a),3.74+r*cos(a),Z-.93];
  beam(P(a,1.55),P(a+TAU/56,1.55),.057,.061,gold,3);
  beam(P(a,1.61),P(a,1.73+.1*(i%2)),.037,.028,gold,3)
 }
 for(let i=0;i<40;i++){
  const P=x=>[x,5.18+.145*x*x,Z+2.08];let x=(i-20)*.1;
  rod(P(x),P(x+.1),.043,.053,col(0xe6c081));
  if(i%5===2){
   const [u,v,w]=P(x);for(let j=0;j<3;j++)box(u+j*.036,v-.09-j*.105,w,.106,.12,.01,col(0xffedcd),1)
  }
 }
 chapter('River stone',4);
 function rock(x,y,z,w,b,d){
  const C=col(0x586869,R(.57,1.29));
  let old;
  for(let [q,f]of [[-.81,.69],[-.14,1],[.63,.78],[.89,.44]]){
   let ring=[];
   for(let i=0;i<7;i++){let a=i*TAU/7,t=f*R(.78,1.14);ring.push([x+w*t*sin(a)+q*.1*b,y+b*(q+R(-.19,.13)),z+d*t*cos(a)])}
   if(old)for(let i=0;i<7;i++){let j=(i+1)%7;quad(old[i],old[j],ring[j],ring[i],q>.7?col(0x537349,R(.6,1.1)):C,4)}
   old=ring
  }
  for(let i=1;i<6;i++)tri(old[0],old[i],old[i+1],col(0x68804a,R(.6,1.2)),4)
 }
 for(let s of [-1,1]){
  for(let i=0;i<125;i++){
   let x=R(1.6,24)*sg(),w=R(.32,2.08),z=s*(h+R(-.51,4));
   if(s<0&&abs(x)<5.1&&z<-h-.2)continue;
   rock(x,-1.12,z,w,abs(x)<3.1?R(.45,1.09):R(.71,2.54),w*.81)
  }
  for(let j=0;j<50;j++){
   const x=s*R(11,28),z=R(-31,5),b=R(3.6,17);
   rock(x,b*.22-1,z,R(2.3,5.3),b,R(2,5))
  }
 }
 for(let i=0;i<53;i++)rock(R(-28,28),0,R(Z-22,Z-9),R(3,7),R(6,21),R(3,8));
 for(let i=0;i<48;i++){let x=R(4,12)*sg();rock(x,-1.46,R(-h,h),R(.24,.81),R(.12,.66),R(.39,.98))}
 chapter('Cedar',8);
 function cedar(x,y,z,b){
  rod([x,y-1,z],[x,y+b,z],b*.018,.02,dark,1,6);
  for(let k=0;k<12;k++){
   let Y=y+b*(.26+k*.057),d=b*(.15-k*.01)*R(.77,1.21);
   const C=col(0x27504a,R(.58,1.2));
   for(let j=0;j<12;j++){
    const a=j*TAU/12+k*3.14,P=f=>[x+d*f*sin(a),Y+R(-.09,.09)*b,z+d*f*cos(a)];
    let u=P(R(.76,1.2));tri([x,Y+.13*b,z],u,[u[0]+.63*d*cos(a),u[1]+R(-.6,.48),u[2]-.63*d*sin(a)],C,5)
   }
  }
 }
 for(let j=0;j<109;j++)cedar(sg()*R(5.55,22),-.96,R(Z-16,-h-1.75),R(6,23));
 for(let j=0;j<33;j++)cedar(R(-13,13),-.96,R(Z-20,Z-8),R(8,23));
 chapter('Maple',8);
 function tuft(p,D,palette,N){
  for(let k=0;k<N;k++){
   const a=R(0,TAU),w=R(.04,.145),d=D*sqrt(r()),q=add(p,[sin(a)*d,(R(-.44,.44)-.15*d)*D,cos(a)*d]);
   const C=col(palette[floor(r()*palette.length)],R(.71,1.22)),f=R(0,TAU);
   for(let i=-1;i<=1;i++){
    const t=f+i*.91;
    tri(q,add(q,[cos(t)*w*.6,.046,-sin(t)*w*.6]),add(q,[sin(t)*w*1.8,R(-.16,.093),cos(t)*w*1.8]),C,6)
   }
  }
 }
 const maple=[0xb42b13,0xea3810,0xfb7318,0xcf2e0b,0xffb037,0xd4440a];
 function tree(p,s,D){
  function twig(a,d,w,j){
   const b=add(a,mul(d,D));rod(a,b,w,w*.64,col(0x492d23),1,7);
   if(!j){tuft(b,.97*D,maple,98);return}
   for(let i=0;i<(j===3?4:3);i++){
    const dir=[d[0]*.5+R(-1.52,1.52)+s*.31,d[1]*.44+R(-.61,.96),d[2]*.49+R(-1.48,1.48)];
    twig(b,dir,w*.56,j-1)
   }
  }
  twig(p,[s*.23,3.05,.24],.36*D,3)
 }
 tree([-5.92,-.4,-h-.96],1,1.38);tree([6.7,-.4,-h-3.82],-1,1.24);tree([-5.28,-.48,h+.34],1,1.47);tree([6.2,-.34,h+1.44],-1,1.2);
 for(let j=0;j<113;j++){
  let x=sg()*R(2.65,10),z=sg()*(h+R(0,3));tuft([x,R(-.16,.58),z],.61,[0x89a743,0x567b36,0xbcca46],50)
 }
 for(let j=0;j<620;j++){
  let z=R(-h,h),x=R(-.79,.79),y=top(z)+.008;
  tri([x,y,z],[x+.026,y+.007,z+.069],[x+.067,y+.008,z+.017],col(maple[j%6]),6)
 }
 chapter('Falling water',4);
 for(let i=0;i<62;i++){
  const x=R(8.06,10.12),z=R(-h-1,-h-.6);
  let a=[x,R(3.7,4.76),z];
  for(let j=0;j<10;j++){
   let b=[a[0]+R(-.09,.07),a[1]-.64,a[2]+.08+(j<3?.24:0)];
   beam(a,b,R(.023,.079),.04,col(0x9bdeeb,R(.57,1.05)),7);a=b
  }
 }
 const worldCount=cursor/10;
 chapter('Water',64);
 quad([-48,river,-46],[48,river,-46],[48,river,36],[-48,river,36],col(0x407486),9);
 const fireStart=cursor/10;
 for(let i=0;i<1300;i++){
  let p=[R(-10,10),R(-1.2,10),R(-h-6,h+3)],q=R(.006,.032);
  for(let d of [[-1,-1],[1,-1],[1,1],[-1,-1],[-1,1],[1,1]])point(p,[...d,q],col(0xffbd4e),11)
 }
 const auraStart=cursor/10;
 for(let i=0;i<lights.length;i++)for(let d of [[-1,-1],[1,-1],[1,1],[-1,-1],[-1,1],[1,1]])point(lights[i],[...d,1.34],col(0xffab33),20+i);
 const count=cursor/10;
 if(count*10>data.length||cursor%30!==0||lights.length>19)throw Error("Invalid packet size");
 const lamp=new Float32Array(24*4);
 lights.forEach((p,i)=>lamp.set([...p,i<plan.bridge?1:i===plan.bridge+2?2:1.5],4*i));
 for(const [a,b]of own){under.set(a,field[a]&127);field[a]|=b}
 return {shift,offset,endOffset,under,plan,field,vertices:data.slice(0,cursor),lamp,worldCount,fireStart,auraStart,count,cuts}
}
// The World Tree owns three editable facts: span, rail offset, emission.
// Other values are derived, including the stable identity of the interior fixture.
const clock=()=>performance.now();
const offsets=[-1,0,1];
function placement(p,shift,old=null){
 const k=p.middle,index=p.route[k]+shift*6,[x,y,z]=p.decks[index];
 const pair=[[-p.edge,y+1.41,z],[p.edge,y+1.41,z]],pairs=p.pairs.slice(),lights=p.lights.slice();
 pairs[k]={i:index,pair};lights.splice(k*2,2,...pair);
 const normal=p.normal.slice();let probed=0;
 for(let i=0;i<normal.length;i++){
  const row=p.probes[i];
  if(old&&min(abs(row[0][2]-old.pairs[k].pair[0][2]),abs(row[0][2]-z))>=4.8)continue;
  probed++;
  normal[i]=min(...row.map(point=>pairs.reduce((sum,l)=>sum+l.pair.reduce((n,q)=>{
    const d=sub(q,point),r=len(d);return n+flux(r)*d[1]/r
  },0),0)));
 }
 return {...p,pairs,lights,normal,probed}
}
function survey(w){return w.vertices.byteLength+w.lamp.byteLength+w.field.byteLength}
function facts(w){return {span:w.plan.span,shift:w.shift,mute:w.mute||false}}
function indra(w,event){
 const before=facts(w),next={...before},keys=[];
 for(const [k,v] of Object.entries(event).sort(([a],[b])=>Number(b==="span")-Number(a==="span"))){
  if(k==='span'&&[8,homeSpan,16].includes(v)){if(v!==before.span){next.span=v;next.shift=0;next.mute=false}}
  else if(k==='shift'&&offsets.includes(v))next.shift=v;
  else if(k==='mute'&&typeof v==='boolean')next.mute=v;
  else if(['camera','clock','field'].includes(k)){if(v)keys.push(k)}
  else return {next:before,...binding.route(['unknown'])};
 }
 for(const k of Object.keys(before))if(before[k]!==next[k])keys.push(k);
 return {next,...binding.route(keys)}
}
// Cross sections of the same integer sphere used by the direct full-field printer.
// Visit just the symmetric difference. Preserve any other lamps sharing a cell.
// One 512 KiB reusable staging buffer. Bit 31 is reserved as a transaction-local mark.
const staging=new Uint32Array(131072);
let pendingWords=0;
function changedAddress(field,i){
 if(field[i]>>>31)return;
 if(pendingWords>=staging.length)throw Error("Patch exceeds staging budget");
 staging[pendingWords]=i;pendingWords+=2;field[i]|=0x80000000
}
function movedCells(field,oldPair,newPair,startIndex){
 let tests=0;
 for(let side=0;side<2;side++){
  const a=grid(oldPair[side]),b=grid(newPair[side]),bit=1<<(8+startIndex+side);
  if(a[0]!==b[0])throw Error('Rail axis changed');
  const row=(q,y,z)=>{
   if(abs(y-q[1])>20||abs(z-q[2])>20)return 0;
   let n=441-(y+.5-q[1])**2-(z+.5-q[2])**2;
   return n>0?min(21,floor(sqrt(n)+.5)):0
  };
  function stamp(from,to,v){
   for(let i=from;i<to;i++){
    const before=field[i],t=v?before|bit:before&~bit;
    field[i]=(t&0x7fffff00)?t|128:t&~128;changedAddress(field,i)
   }
  }
  for(let z=max(0,min(a[2],b[2])-20);z<=min(159,max(a[2],b[2])+20);z++)
   for(let y=max(0,min(a[1],b[1])-20);y<=min(63,max(a[1],b[1])+20);y++){
    tests++;
    const n=row(a,y,z),m=row(b,y,z);if(n===m)continue;
    const lo=min(n,m),hi=max(n,m),mid=address(a[0],y,z);
    stamp(mid-min(20,hi),mid-min(20,lo),m>n);stamp(mid+lo,mid+hi,m>n);
   }
 }
 return tests;
}
function shiftPair(w,shift,stats){
 const p=w.plan,k=p.middle,idx=k*2,next=placement(p,shift,p);
 const part=manifest(p.span,shift,next);
 if(part.vertices.length!==(w.endOffset-w.offset)*10)throw Error('Topology changed');
 pendingWords=0;
 stats.rows=movedCells(w.field,p.pairs[k].pair,next.pairs[k].pair,idx);
 const under=new Map();
 for(const [i,b] of w.under){
  if((w.field[i]&127)!==(b|(part.own.get(i)||0)))changedAddress(w.field,i);
  w.field[i]=(w.field[i]&~127)|b
 }
 for(const [i,b]of part.own){
  under.set(i,w.field[i]&127);
  if(!w.under.has(i)&&((w.field[i]|b)!==w.field[i]))changedAddress(w.field,i);
  w.field[i]|=b
 }
 w.under=under;
 w.vertices.set(part.vertices,w.offset*10);
 const aura=w.auraStart+idx*6;
 for(let j=idx;j<idx+2;j++){
  const pt=next.lights[j];w.lamp.set(pt,j*4);
  for(let l=0;l<6;l++)w.vertices.set(pt,(w.auraStart+j*6+l)*10)
 }
 const writes=staging.subarray(0,pendingWords);
 for(let t=0;t<pendingWords;t+=2){const adr=writes[t];w.field[adr]&=0x7fffffff;writes[t+1]=w.field[adr]}
 w.plan=next;w.shift=shift;
 stats.cells=pendingWords/2;stats.probes=next.probed;stats.triangles=(w.endOffset-w.offset)/3;
 stats.bytes=writes.byteLength+part.vertices.byteLength+480+32;
 return {writes,idx,aura}
}
function bifrost(w,event,force=false){
 const begin=clock(),route=indra(w,event),discovery=clock()-begin;
 const s={...route,discovery,cells:0,rows:0,triangles:0,bytes:0,probes:0,shadow:false,mode:'hold'};
 let patch=null;
 if(!force&&!route.full&&route.jobs.includes('pair form')){
  try{patch=shiftPair(w,route.next.shift,s);s.mode='patch';s.shadow=route.jobs.includes('shadow')}
  catch(err){s.full=true;s.fallback=err.message}
 }
 if(force||s.full){
  w=manifest(route.next.span,route.next.shift);patch=null;
  Object.assign(s,{mode:'rebuild',shadow:true,bytes:survey(w),cells:w.field.length,triangles:w.worldCount/3,probes:w.plan.decks.length})
 }else if(!patch&&s.keys.length)s.mode='uniform';
 w.mute=route.next.mute;
 s.cpu=clock()-begin;
 return {w,s,patch}
}

 function witness(w,point){
  if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return null
  const cell=grid(point),i=address(...cell)
  if(i<0)return null
  const word=w.field[i],k=w.plan.middle
  const lamps=w.plan.lights.flatMap((position,j)=>word&(1<<(8+j))?[{
   part:'pair/'+Math.floor(j/2)+'/'+(j%2?'east':'west'),position:[...position],
   active:!(w.mute&&Math.floor(j/2)===k),slot:j,byteOffset:16*j
  }]:[])
  return {cell,i,word,lamps,bodies:Object.keys(CCA.flags).filter(key=>word&CCA.flags[key])}
 }
 return {manifest,bifrost,indra,witness,facts,homeSpan,CCA,staging,survey,placement,grid,address,
   seed:structuredClone(seed),dependencies:structuredClone(dependencies),binding,
   math:{sin,cos,sqrt,floor,ceil,abs,max,min,PI,pow,TAU,clamp,mix,add,sub,mul,lerp,dot,len,unit,cross,river,clock,offsets}}
}
