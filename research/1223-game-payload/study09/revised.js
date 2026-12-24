// Last Bell
const posts=[[0,0],[48,7,5,1],[93,-9,4,0],[119,0,3.7,1],[145,9,4,0],[194,-8,3.6,0],[232,8,3.5,0],[262,0,3.3,1],[278,0]];
function trail(z){
 for(let i=1;i<posts.length;i++){
  let [a,x]=posts[i-1],[b,y]=posts[i];
  if(z<=b){
   let t=Math.max(0,(z-a)/(b-a));
   return x+(y-x)*t*t*(3-2*t)
  }
 }
 return 0
}
function init(seed=1){
 return {hero:{x:0,y:0,z:0},stage:0,status:'play',light:100,hint:'Last Bell | Push forward • steer • A jump • B brake',vx:0,vz:0,vy:0,up:0,t:0,held:false,gate:1,broken:[],wait:0,alert:0}
}
function forecast(s){
 let t=Math.hypot(s.vx,s.vz)/22;
 return [s.hero.x+t*s.vx,s.hero.z+t*s.vz]
}
function tick(s,p){
 if(s.status!='play')return;
 let h=s.hero;
 s.t++;
 if(!s.up){
  if(p.b){
   let k=Math.max(0,1-11/(60*(Math.hypot(s.vx,s.vz)||1e-6)));
   s.vx*=k;s.vz*=k
  }else{
   s.vx+=(16*p.lx-1.65*s.vx)/60;
   s.vz+=(8*Math.min(1,p.ly*1.42)-.15*s.vz)/60;
   s.vz=Math.max(-5,Math.min(12,s.vz))
  }
  if(p.a&&!s.held)s.vy=8.7
 }
 s.held=p.a;
 h.x+=s.vx/60;h.z+=s.vz/60;
 s.vy-=20/60;s.up=Math.max(0,s.up+s.vy/60);
 if(!s.up)s.vy=0;
 let {x,z}=h;
 h.y=s.up-.06*z;
 let off=Math.abs(trail(z)-x);
 if(off>6.5&&!s.up)s.light=Math.max(0,s.light-.36);
 if(off>11||z< -7||z>290)s.light=0;
 s.alert--;
 if(s.gate<8){
  let [mark,c,r,fence]=posts[s.gate];
  if(Math.abs(z-mark)<.75&&!s.broken[s.gate]&&
     (Math.abs(x-c)>r||(fence&&s.up<1.05))){
    s.broken[s.gate]=true;
    s.light=Math.max(0,s.light-38);
    s.vz*=.5;s.alert=46
  }
  if(z>mark+.75){
   s.gate++;
   if(s.gate==2)s.stage=1;
   if(s.gate==5)s.stage=2
  }
 }
 const [m,c,r,j]=posts[s.gate],d=m-z;
 let cue=(Math.abs(c-x)<r-1?'Through flags':c<x?'Aim left':'Aim right')+' • '+Math.ceil(d)+' m';
 if(j&&d<15)cue=s.up?'In flight':d<=s.vz*.6?'A  JUMP!':'Prepare jump';
 if(s.gate==8){
  let inside=Math.abs(x)<2.4&&Math.abs(z-278)<2.8;
  s.wait=inside&&!s.up&&Math.hypot(s.vx,s.vz)<.4?s.wait+1:0;
  cue=inside?'Hold B to unload':z>=280.8?'Reverse to green':z>275&&Math.abs(x)>=2.4?(x>0?'Slide left':'Slide right'):forecast(s)[1]>274?'B  BRAKE!':'Pink bar shows B stop'
 }
 if(off>6.5)cue=x>trail(z)?'Ice edge! Steer left':'Ice edge! Steer right';
 if(s.alert>0)cue='Cargo hit! Keep moving';
 if(s.t<110)cue='Push forward • A jump • B brake';
 s.hint=((1800-s.t)/60).toFixed(1)+'s  |  '+cue;
 if(!s.light||s.t>=1800){s.status='lost';s.hint=s.light?'Train departed':'Instrument shattered'}
 else if(s.wait>=24){s.stage=3;s.status='won';s.hint='Delivered • The last bell rings'}
}
// A single performance. Lateral stick in thousandths, 12 ticks per beat.
const line=[
 153,61,32,38,65,103,145,192,240,284,304,306,299,286,268,247,220,190,154,112,
 66,14,-54,-292,-648,-700,-700,-700,-700,-700,-700,-700,-700,-700,-700,-700,-700,-700,-700,-664,
 -101,246,510,688,700,700,700,700,700,700,396,60,-182,-365,-396,-317,-92,459,678,671,
 529,307,34,-206,-361,-462,-534,-587,-629,-660,-682,-692,-691,-679,-654,-617,-567,-505,-430,-344,
 -244,-133,-9,140,335,521,670,700,700,700,700,700,700,700,700,700,700,644,120,-229,
 -433,-544,-599,-618,-613,-585,-536,-464,-369,-249,147,59,311,597,700,700,700,669
];
function demo(s,f){
 let t=s.t, lx=(line[Math.floor(t/12)]||0)/1000;
 let a=[263,618,1333].some(start=>t>=start&&t<start+6);
 return {lx,ly:Math.sqrt(1-lx*lx),a,b:t>=1405,x:false,y:false}
}
function view(s){
 let boxes=[],z0=s.hero.z;
 function block(x,y,z,w,h,d,color){
  boxes.push({x,y:y-.06*z,z,w,h,d,color})
 }
 const ice='#d9f6ff',ink='#224060',gold='#ffb935',coral='#f24534',mint='#00ce87';
 for(let z=Math.max(-8,2*Math.floor(z0/2)-12);z<=Math.min(z0+84,292);z+=2){
  let x=trail(z);
  if(z%4==0&&z<274)block(x,.045,z,.22,.06,1.1,'#5898c1');
  block(x,-1,z,13,2,2.02,z%8?ice:'#cbefff');
  for(let i of [-1,1]){
   block(x+8.8*i,-2.06,z,4.6,4,2.02,'#8dafcf');
   block(x+6.3*i,.03,z,.32,.09,1.98,z%4?gold:ink);
   if(z%8==0){
    let a=x+i*(19+4*Math.cos(z*i+2)),h=6+Math.sin(z*.48+i)*4;
    block(a,-7,z,6,13,8,'#4b6685');
    block(a,-.25,z,6.2,.5,8,ice);
    block(a,h*.5,z,.65,h,.65,ink);
    for(let k=0;k<3;k++)block(a,h*(.43+.25*k),z,4-k,2,4-k,k==2?ice:'#196362')
   }
  }
 }
 for(let k=1;k<8;k++){
  let [z,x,r,j]=posts[k];
  if(z<z0-2||z>z0+80||s.broken[k])continue;
  for(let i of [-1,1]){
   let w=11-r;
   block(x+i*(r+w/2),1.1,z,w,2.2,.85,ink);
   block(x+i*(r+.28),1.65,z,.56,3.3,.85,gold);
   block(x+i*(r+.28),3.5,z,.7,.45,.95,ice)
  }
  if(j){
   block(x,.45,z,r*2,.9,.6,coral);
   for(let n=-2;n<=2;n++)block(x+n*1.3,.47,z,.32,.94,.65,ice);
   for(let d of [4,6])block(trail(z-d),.035,z-d,9,.06,.42,coral)
  }
 }
 if(z0>206){
  block(0,.03,278,4.8,.09,5.6,mint);
  for(let i of [-1,1]){
   block(3*i,1,278,.35,2,.42,mint);
   block(9*i,2,285,5,4,11,ink);
   block(9*i,4,285,5.2,.6,11.4,ice);
   for(let z=281;z<291;z+=3)block(6.45*i,2,z,.15,1.25,2,gold)
  }
  // Waiting mail train across the far end
  for(let a=-18;a<=18;a+=12){
   block(a,1.9,294,11.7,3,4,coral);
   block(a,3.6,294,12,.48,4.2,ink);
   for(let u=-4;u<=4;u+=2)block(a+u,2.3,292,1.45,1.25,.15,gold);
   for(let u of [-4,4])block(a+u,.45,293,2.3,1,2.2,ink)
  }
  for(let x of [-2.4,2.4])block(x,.18,278,.14,.24,5.6,ice);
  let [x,z]=forecast(s);
  block(x,.16,z,1.45,.12,.28,'#bb1876')
 }
 if(s.alert>0){
  let t=(46-s.alert)/60;
  for(let n=0;n<10;n++)block(s.hero.x+Math.cos(n*5)*t*4,1+t*(4+n*.36)-10*t*t,z0-4*t,.23,.27,.3,n%2?gold:coral)
 }
 return boxes
}
