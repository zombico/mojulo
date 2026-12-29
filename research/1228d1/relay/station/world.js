const names=['Dungeon','Base','Warehouse','Lab','Station'],titles=['The Sunken Choir','Northwatch Base','East Freight','Helix Institute','Aphelion Station'],areas=[
['Nave','Gallery','Passage','Charnel','Chapel','Sepulchre'],
['Command','Briefing','Checkpoint','Barracks','Dispatch','Radio room'],
['Receiving','Sorting','Conveyor','High racks','Packing','Dispatch'],
['Isolation','Analysis','Clean seal','Cryogenics','Robotics','Observation'],
['Observation','Flight deck','Airlock','Orbital relay','Transit','Deep field']]
const accents=['#ffc681','#99ffc3','#ffbd63','#98fff9','#8cf1ff'],neons=[0xff9021,0x4cffbb,0xff8421,0x22edde,0x24d9ff]
const rooms=recipe.rooms.map(({x,y,w,d,h})=>[x,y,x+w,y+d,h])
const doors=recipe.links.map(({from,to})=>{
 let [i,j]=[from,to].map(id=>recipe.rooms.findIndex(r=>r.id==id)),a=rooms[i],b=rooms[j]
 return [(max(a[0],b[0])+min(a[2],b[2]))/2,(max(a[1],b[1])+min(a[3],b[3]))/2,i,j]})
const links=[[6,15.48],[37,5.56],[19.5,26.24]]
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],mul=(a,k)=>a.map(x=>x*k),add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),sub=(a,b)=>add(a,b,-1),unit=a=>mul(a,1/hypot(...a)),cross=(a,b)=>a.map((v,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]),rgb=c=>[c>>16&255,c>>8&255,c&255].map(x=>x/255)
let layer=2,mode=0,dirty=true,enhanced=()=>theme==4&&layer>0,dressed=()=>theme==4&&layer===2
let theme=4,room=0,verts,total,solid,locs,power,L,neon,metal,shell,light,trim
const dark=0x212733,gold=0xc2944f,white=0xe5edff,cyan=0x28f5ff
function face(a,b,c,d,col,k=4,uv=[0,0,1,1],nn){
 let n=nn?null:unit(cross(sub(b,a),sub(d,a))),C=rgb(col),ps=[a,b,c,d]
 for(let i of [0,1,2,0,2,3])verts.push(...ps[i],...(nn?nn[i]:n),...C,k,room,uv[(i==1||i==2)?2:0],uv[i>1?3:1])
}
function box(x,y,z,w,d,h,col,k=4){
 let p=[x-w/2,y-d/2,z-h/2],a=[w,0,0],b=[0,d,0],c=[0,0,h]
 for(let j=0;j<3;j++){
 for(let q of [p,add(p,c)])face(q,add(q,a),add(add(q,a),b),add(q,b),col,k)
 ;[a,b,c]=[b,c,a]}
}
function line(a,b,r,col,k=4,steps=8,r2=r){
 let t=unit(sub(b,a)),u=unit(cross(t,abs(t[2])>.96?Y:Z)),v=cross(t,u),N=i=>add(mul(u,cos(T*i/steps)),v,sin(T*i/steps))
 for(let i=0;i<steps;i++){let m=N(i),n=N(i+1)
 face(add(a,m,r),add(a,n,r),add(b,n,r2),add(b,m,r2),col,k,undefined,[m,n,n,m])}
}
function drum(x,y,z,r,h,col,k=4,r2=r,n=20){
 line([x,y,z],[x,y,z+h],r,col,k,n,r2)
 if(r2>.002)line([x,y,z+h],[x,y,z+h+.001],r2,col,k,n,0)
}
function ring(p,u,v,r,t,col,k=4,n=32){
 let at=i=>add(add(p,u,r*cos(i*T/n)),v,r*sin(i*T/n))
 for(let i=0;i<n;i++)line(at(i),at(i+1),t,col,k,6)
}
function lamp(x,y,z,c,s){if(L>=7)return;locs.set([x,y,z],room*21+L*3);power.set(mul(rgb(c),s),room*21+L++*3)}
function block(x,y,w,d){solid.push([x-w/2,y-d/2,x+w/2,y+d/2])}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function signs(){
 let g=canvas(1024,1024)
 for(let i=0;i<6;i++){
 g.save();g.translate(0,128*i);g.fillStyle='#0b151e';g.fillRect(0,0,1024,128)
 g.textAlign='center';g.fillStyle='#eef7ff';g.font='bold 69px Arial,sans-serif';g.translate(512,0);g.scale(1.48,1);g.translate(-512,0);g.fillText((i?areas[theme][i]:['CHOIR','NORTHWATCH','EAST FREIGHT','HELIX','APHELION'][theme]).toUpperCase(),512,72)
 g.setTransform(1,0,0,1,0,i*128);g.fillStyle=accents[theme];g.font='bold 24px monospace';g.fillText('S E C T O R    /    0'+(i+1)+'         +         '+areas[theme][i].toUpperCase(),512,109);g.fillRect(0,122,1024,5);g.restore()}
 g.translate(0,768);g.fillStyle='#06202a';g.fillRect(0,0,1024,256)
 g.strokeStyle=accents[theme];g.fillStyle=accents[theme];g.lineWidth=2
 for(let i=0;i<5;i++){g.beginPath();g.arc(150,128,20+i*25,0,T);g.stroke()}
 for(let i=0;i<85;i++){g.fillRect(310+i*5,195,3,-40-65*sin(i*.09)**2-40*rand());g.fillRect(760,10+i*3,rand()*220,1);g.fillRect(40+rand()*220,15+rand()*215,4,4)}
 upload(atlas,g.canvas)
}
function panel(x,y,z,w,h,i,dir=1){
 box(x,y,z,w+.1,.14,h+.12,dark)
 y-=.076*dir;w*=dir*.5;h/=2
 face([x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h],white,6,[.002,i==6?.998:(i+1)/8-.002,.998,i/8+.002])
}
function ao(){
 let g=canvas(1376,992);g.scale(32,32);g.fillStyle='white';g.fillRect(0,0,43,31)
 for(let [x,y,a,b] of solid){
 for(let i=1;i<=12;i++){let k=i*i*.005;g.fillStyle='rgba(0,0,0,.107)';g.fillRect(x-k,y-k,a-x+2*k,b-y+2*k)}}
 upload(shadow,g.canvas)
}
// Keep the playable spine clear, including a margin around each portal.
const spine=[[6,1.75],[6,14.13],[6,10],[37,10],[37,6.93],[37,22],[19.5,22],[19.5,25]]
function reserved(x,y,w,d){
 return spine.slice(1).some(([u,v],i)=>{
 let [a,b]=spine[i]
 return x+w/2+.49>min(a,u)&&x-w/2-.49<max(a,u)&&y+d/2+.49>min(b,v)&&y-d/2-.49<max(b,v)
 })
}
function walls([x,y,a,b,h]){
 let w=a-x,d=b-y
 face([x,y,0],[a,y,0],[a,b,0],[x,b,0],theme==0?0x827f77:0x8390a2,1)
 box(x+w/2,y+d/2,h+.09,w,d,.18,metal,0)
 for(let side of [0,1])for(let axis of [0,1]){
 let at=(axis?[x,a]:[y,b])[side],lo=axis?y:x,hi=axis?b:a,f=side?-1:1
 let slab=(u,v,z,H,t,dep,col,k=4)=>{let p=at+f*dep,m=(u+v)/2
 if(v>u)box(axis?p:m,axis?m:p,z,axis?t:v-u,axis?v-u:t,H,col,k)}
 let strip=(u,v)=>{
 slab(u,v,h/2,h,.22,-.111,shell,0);slab(u,v,.18,.36,.16,.08,metal);slab(u,v,.42,.053,.17,.09,trim)
 slab(u,v,h-.4,.46,.24,.12,metal)
 block(...(axis?[at,(u+v)/2,.16,v-u]:[(u+v)/2,at,v-u,.16]))
 if(theme){
 slab(u,v,1.25,.53,.065,.035,metal);slab(u,v,1.57,.03,.09,.05,trim)
 for(let s=u+.58;s<v-.26;s+=2.4){
 slab(s-.11,s+.11,h/2,h,.24,.13,metal);slab(s-.044,s+.044,1.26,.31,.26,.147,neon,2)
 for(let j=0;j<5;j++)slab(s+.13,min(v,s+.34),.74+.067*j,.042,.11,.078,dark)
 }}}
 let door=doors.find(o=>(o[2]==room||o[3]==room)&&o[axis?0:1]==at)
 if(!door)strip(lo,hi)
 else{
 let mid=door[axis?1:0];strip(lo,mid-1);strip(mid+1,hi)
 slab(mid-1,mid+1,(3.4+h)/2,h-3.4,.23,-.111,shell,0)
 for(let t of [-1,1]){let q=mid+t*1.14;slab(q-.14,q+.14,1.72,3.44,.32,.17,metal);slab(q-.04,q+.04,1.8,2.61,.05,.35,theme?neon:gold,theme?2:4)}
 slab(mid-1.36,mid+1.36,3.45,.23,.4,.19,trim);slab(mid-.72,mid+.72,3.36,.07,.45,.24,neon,2)
 }}
}
function arch(x,y,r,h,t,col){
 let p=a=>[x+r*cos(a),y,h+r*.74*sin(a)]
 for(let j=0;j<24;j++)line(p(j*PI/24),p((j+1)*PI/24),t,col,4,8)
}
function fire(x,y){
 block(x,y,.8,.8);drum(x,y,0,.46,.13,metal);drum(x,y,.13,.305,1.16,metal,4,.17);drum(x,y,1.28,.24,.28,gold,4,.52)
 for(let j=0;j<12;j++){
 let p=[x+rand()*.48-.24,y+rand()*.48-.24,1.56]
 line(p,add(p,[rand()*.19-.1,0,.12+rand()*.455]),.118,j%3?0xff3603:0xff9e16,7,6,.002)}
}
function gothic([x,y,a,b,h]){
 let mx=(x+a)/2,w=a-x,r=w*.39,hi=h-.74*r-.62
 if(w>b-y){
 // Run the ribs along the shorter span in cross passages to keep headroom.
 let mid=(b+y)*.5,R=(b-y)*.396,H=h-R*.63-.32
 for(let xx=x+1;xx<a;xx+=2.8){
 for(let j of [-1,1]){
 let v=mid+j*R
 if(reserved(xx,v,.57,.57)||doors.some(d=>hypot(d[0]-xx,d[1]-v)<1.63))continue
 drum(xx,v,0,.255,H,shell);drum(xx,v,0,.351,.24,metal);drum(xx,v,H-.23,.31,.12,gold);block(xx,v,.6,.6)
 }
 for(let j=0;j<2;j++){
 let at=t=>[xx,mid+(R-j*.19)*cos(t),H+.63*(R-j*.19)*sin(t)]
 for(let k=0;k<20;k++)line(at(k*PI/20),at((k+1)*PI/20),j?.048:.185,j?gold:shell,4,7)
 }}
 }else for(let yy=y+1.45;yy<b;yy+=4){
 for(let s of [-1,1]){
 let xx=mx+s*r;if(reserved(xx,yy,.95,.95)||doors.some(d=>hypot(d[0]-xx,d[1]-yy)<2.23))continue
 block(xx,yy,.95,.95)
 for(let [z,R,H] of [[0,.56,.23],[.23,.45,.31],[.54,.323,hi-.54],[hi-.32,.39,.14],[hi-.18,.48,.25]])if(H>0)drum(xx,yy,z,R,H,z==hi-.32?gold:shell)
 for(let j of [-1,1])drum(xx+j*.29,yy,.42,.12,hi-.41,metal,4,.12,10)
 if(yy>y+2&&hi>2.7){
 box(xx,yy-.46,hi-.79,.82,.038,1.91,0x72112c);box(xx,yy-.49,hi-.88,.044,.04,1.27,gold)
 ring([xx,yy-.5,hi-.7],X,Z,.21,.024,gold,4,14)}
 }
 arch(mx,yy,r,hi,.28,shell);arch(mx,yy-.17,r-.24,hi,.097,metal);arch(mx,yy-.2,r-.37,hi,.04,trim)
 }
 let rr=min(w*.205,h*.244),z=h*.61,yy=b-.28
 face([mx-rr,yy,z-rr],[mx+rr,yy,z-rr],[mx+rr,yy,z+rr],[mx-rr,yy,z+rr],white,5)
 for(let j=0;j<3;j++)ring([mx,yy-.11,z],X,Z,rr+j*.136,.085,j==1?gold:shell)
 for(let j=0;j<4;j++){
 let xx=mx+(j%2?1:-1)*w*.268,fy=y+(b-y)*(j<2?.36:.81)
 if(!reserved(xx,fy,1.1,1.1)&&!doors.some(d=>hypot(d[0]-xx,d[1]-fy)<2)){
 fire(xx,fy);lamp(xx,fy,1.88,0xff460a,14)
 for(let i=0;i<9;i++){
 let u=xx-.65+rand()*1.3,v=fy-.52-rand()*.42,m=.13+rand()*.44
 if(reserved(u,v,.11,.11))continue;drum(u,v,0,.057,m,0xfdd390,4,.057,7);drum(u,v,m,.044,.128,0xff981d,7,.001,6)}
 }}
 lamp(mx,b-2,z,0x3369ff,33)
 if(h>=6){
 let Y0=(y+b)/2,H0=h*.626
 for(let j=0;j<3;j++)ring([mx,Y0,H0+j*.12],X,Y,1.48,.062,j==1?gold:metal)
 for(let j=0;j<20;j++){let p=[mx+1.48*cos(j*T/20),Y0+1.48*sin(j*T/20),H0+.24]
 drum(...p,.059,.276,0xffc778,4,.05,7);drum(p[0],p[1],p[2]+.28,.047,.15,0xff9020,7,.004,7)
 if(!(j%5))line(p,[mx,Y0,h],.026,metal)}
 lamp(mx,Y0,H0+.6,0xff6306,18)}
}
function desk(x,y,s){
 block(x,y,2.24,1.14);box(x,y,.51,2.16,1,1.02,metal);box(x,y,1.06,2.3,1.1,.11,shell)
 panel(x,y+.28*s,1.49,1.91,.74,6,s)
 for(let i=0;i<17;i++)box(x-.85+i*.106,y-.275*s,1.138,.077,.12,.047,i%4?dark:neon,i%4?4:2)
 box(x,y-.51*s,.29,1.98,.035,.033,neon,2)
}
function cargo(x,y,z){
 let c=[0x996942,0x99623b,0xb99865,0x8c5836,0x647478][floor(rand()*5)]
 box(x,y,z+.57,1.42,1.59,1.09,c)
 for(let i of [-1,1]){
 box(x+i*.47,y,z+.57,.037,1.615,1.13,dark);box(x,y+i*.55,z+.57,1.45,.036,1.12,dark)
 box(x+i*.717,y+.25,z+.73,.018,.34,.19,white);box(x-.26,y+i*.8,z+.73,.37,.023,.19,white)}
}
function robot(x,y,s){
 block(x,y,1.9,1.55);box(x,y,.5,1.77,1.49,1,white);box(x,y,1.02,1.89,1.61,.07,metal)
 for(let j of [-1,1]){box(x,y+j*.75,.6,1.6,.051,.4,metal);for(let k=0;k<9;k++)box(x-.65+.085*k,y+j*.78,.6,.045,.021,.22,dark);box(x+.5,y+j*.786,.66,.4,.018,.052,neon,2)}drum(x,y,1.05,.39,.22,metal)
 let q=[[x,y,1.2],[x+.34*s,y+.27,2.19],[x-.69*s,y+.33,2.74],[x-1.09*s,y+.2,2.26]]
 for(let i=0;i<3;i++){let p=q[i];line(p,q[i+1],.179-i*.029,white);line(add(p,Y,-.25),add(p,Y,.25),.219,metal);line(add(p,Y,-.27),add(p,Y,-.29),.135,neon,2)}
}
function tech([x,y,a,b,h]){
 let cx=(a+x)/2,w=a-x,d=b-y,s=room==3?-1:1,back=s>0?b:y,yy=back-s*.34
 let station=theme==4,base=theme==1,lab=theme==3,freight=theme==2
 let z=h*.43,r=w*.417,H=h*.35
 if(station||freight){
 face([cx-r,yy,z-H],[cx+r,yy,z-H],[cx+r,yy,z+H],[cx-r,yy,z+H],0xff9127,station?3:2)
 for(let j of [-1,1]){box(cx,yy-s*.09,z+H*j,2*r+.24,.36,.28,dark);box(cx+j*r,yy-s*.09,z,.23,.36,2*H,dark)}
 for(let j=-2;j<=2;j++)if(freight||abs(j)==2)box(cx+j*r/3,yy-s*.16,z,.081,.28,2*H,metal)
 if(freight)for(let j=-3;j<=3;j++)box(cx,yy-s*.15,z+j*H/4,2*r,.16,.085,metal)
 }else if(base){
 for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)panel(cx+i*.229*w,yy,h*(.28+j*.144),.214*w,.12*h,(j==1&&i==0)?3:6,s)
 }else if(room!==2){
 for(let i=-2;i<=2;i++){
 let u=cx+i*w*.137;if(reserved(u,yy-s*.98,1.22,1.22))continue;block(u,yy-s*.98,1.22,1.22)
 drum(u,yy-s*.98,0,.638,.55,metal)
 drum(u,yy-s*.98,.55,.53,h*.56,0x16677f)
 for(let j of [-1,1])drum(u+j*.327,yy-s*1.41,.57,.047,h*.57,i%2?0x18feac:0x17afff,2)
 for(let j of [.64,h*.6,h*.64])drum(u,yy-s*.98,j,.598,.091,j==h*.6?neon:metal,j==h*.6?2:4)
 }}
 let signY=yy-s*(d>10?3.44:.39)
 panel(cx,signY,h*(lab?.857:.789),min(w*.411,4.45),min(1.08,h*.17),room,s)
 for(let j of [-1,1])line([cx+j*w*.114,signY,h*.81],[cx+j*w*.114,signY,h],.05,metal)
 for(let v=y+.95;v<b;v+=3.2){
 box(cx,v,h-.38,w,.25,.52,metal)
 for(let j of [-1,1]){
 let xx=cx+j*(w*.5-.28)
 if(!doors.some(q=>hypot(q[0]-xx,q[1]-v)<1.5)){
 box(xx,v,h*.5,.38,.42,h,metal);box(xx-j*.19,v,h*.47,.088,.164,h*.4,trim)
 box(xx-j*.214,v,h*.58,.085,.2,h*.11,neon,2)
 line([xx,v,h-2],[xx-j*1.75,v,h-.48],.19,trim,4,6)}
 let u=cx+j*w*.13
 box(u,v,h-.74,.58,2.68,.23,dark);box(u,v,h-.877,.34,2.33,.058,base?0xffb654:freight?0xffd477:neon,2)
 }}
 for(let j of [-1,1]){
 for(let k=0;k<5;k++){let u=cx+j*w*(.21+k*.044);line([u,y,h-.81],[u,b,h-.81],k%2?.13:.078,k==3?trim:metal)}
 let rail=cx+j*min(w*.218,2.45)
 box(rail,(y+b)/2,.012,.182,d,.019,metal)
 for(let v=y+.4;v<b-.3;v+=1.33)box(rail,v,.031,.055,.82,.022,neon,2)
 for(let f of [.34,.69]){
 let u=cx+j*w*.311,v=y+d*f
 if(reserved(u,v,2.33,1.59)||doors.some(q=>hypot(q[0]-u,q[1]-v)<2.52)||w<7||d<7)continue
 if(lab)robot(u,v,j)
 else if(!freight){desk(u,v,s);if(base){
 for(let k=0;k<4;k++)for(let l=0;l<3;l++)line([u-.93+.63*l,v-.88+.06*k,.154+k*.235],[u-.38+.63*l,v-.88+.06*k,.154+k*.235],.171,0x80795d,4,10)
 block(u,v-.8,2,.58)}}
 }
 if(freight&&d>=7)for(let v=y+2;v<b-1;v+=4){
 let u=cx+j*w*.343
 if(reserved(u,v,1.9,3.72)||doors.some(q=>hypot(q[0]-u,q[1]-v)<2.61))continue
 block(u,v,1.9,3.62)
 for(let t of [-1,1])for(let k of [-1,1])box(u+t*.88,v+1.82*k,h*.399,.104,.115,h*.798,0x315679)
 for(let k=0;k<h*.49;k++){let q=.17+1.556*k
 box(u,v,q,1.88,3.73,.149,0xde5f21);for(let t of [-1,1])if(rand()>.13)cargo(u,v+.87*t,q+.09)}
 }
 }
 if(lab){let v=(y+b)/2
 for(let j of [-1,1])ring([cx,v,h*.58+j*.1],X,Y,1.87,.075,j==1?metal:neon,j==1?4:2)
 for(let j of [-1,1])line([cx+j*1.87,v,h*.58],[cx+j*1.87,v,h],.044,metal)}
 if(freight&&h>4.6){box(cx,(y+b)/2,h-.98,w,.57,.56,0xe6910e);for(let j of [-1,1])line([cx+2+.16*j,(y+b)/2,h-.96],[cx+2+.16*j,(y+b)/2,h*.58],.024,dark);ring([cx+2,(y+b)/2,h*.58],X,Z,.27,.07,trim)}
 for(let j of [-1,1])for(let f of [.26,.72])lamp(cx+j*w*.24,y+f*d,h*.598,freight?0xff9039:base?0xffbe69:lab?0xd6fbff:0x8dbeff,lab?23:14)
 lamp(cx,yy-2*s,h*.41,base?0x28ff9f:station?0x197bff:neon,33)
 lamp(cx,y+d*.18,2.6,base?0x4fbdd6:neon,4.2)
}
function node(i){
 let [x,y]=links[i];block(x,y,1.27,1.27)
 for(let [z,r,h,c] of [[0,1.04,.14,metal],[.14,.85,.09,trim],[.23,.71,.09,metal],[.32,.54,.67,shell],[.99,.7,.11,metal],[1.1,.64,.052,cyan]])drum(x,y,z,r,h,c,c===cyan?2:4)
 for(let k=0;k<12;k++)drum(x+.545*cos(k*T/12),y+.545*sin(k*T/12),.31,.032,.67,theme?neon:gold,theme?2:4,.032,6)
 for(let t of [-1,1])line([x,y,1.97],[x,y,1.97+t*.51],.241,cyan,10+i,6,.002)
 lamp(x,y,2.36,cyan,4)
}
function build(t){
 theme=t;seed=recipe.seed;verts=[];solid=[];locs=new Float32Array(126);power=new Float32Array(126)
 neon=neons[t];shell=[0x867c72,0x6f796e,0x877d73,0xd8e1ec,0x8496ac][t];metal=[0x534b43,0x37413c,0x454959,0x465469,0x263348][t];trim=[gold,0xcb984d,0xe4ac35,0x91adb7,0x6692af][t]
 dirty=true;if(dressed())instruments();else signs()
 rooms.forEach((r,i)=>{spans[i]=verts.length/13;room=i;L=0;walls(r);if(dressed())outfit(r);else if(theme)tech(r);else gothic(r);let k=[0,3,5].indexOf(i);if(k>=0){if(dressed())relay(k);else node(k)}})
 ao();total=verts.length/13;spans[rooms.length]=total;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);verts=null
 document.body.style.setProperty('--a',accents[t]);[...$('nav').children].forEach((b,i)=>b.classList.toggle('on',i==t))
}
