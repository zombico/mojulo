// Aphelion fittings. Distances in metres. Only edges large enough to catch a
// highlight get a second profile. Small fixings share a surface pattern.
const ink=0x1c252d,steel=0x75818a,pale=0xb1babd,black=0x10161b,mid=0x424e56,ochre=0xd28035,ice=0x90d6fa,amber=0xff8223
function beam(a,b,w,d,C,k=4,guide=Y){
 const f=unit(sub(b,a)),g=unit(cross(f,guide)),v=cross(f,g),u=mul(g,w/2),t=mul(v,d/2)
 let pt=(p,i,j)=>add(add(p,u,i),t,j)
 for(let i of [-1,1]){
 face(pt(a,i,1),pt(a,i,-1),pt(b,i,-1),pt(b,i,1),C,k)
 face(pt(a,1,i),pt(a,-1,i),pt(b,-1,i),pt(b,1,i),C,k)
 }
 for(let p of [a,b])face(pt(p,1,1),pt(p,-1,1),pt(p,-1,-1),pt(p,1,-1),C,k)
}
function bevel(x,y,z,w,d,h,C,k=4,r=.036){
 let p=[x,y,z],axes=[X,Y,Z],size=[w/2,d/2,h/2];r=min(r,...size.map(v=>v*.72))
 for(let i=0;i<3;i++){
 let j=(i+1)%3,l=(i+2)%3,u=axes[i],v=axes[j],t=axes[l]
 for(let s of [-1,1]){
 let q=add(p,u,s*size[i]),at=(a,b)=>add(add(q,v,a*(size[j]-r)),t,b*(size[l]-r))
 face(at(-1,-1),at(1,-1),at(1,1),at(-1,1),C,k)
 for(let g of [-1,1]){
 let o=add(add(p,u,s*(size[i]-r)),v,g*(size[j]-r))
 let n=mul(u,s),m=mul(v,g),pt=(a,b)=>add(add(o,t,a*(size[l]-r)),b,r)
 face(pt(-1,n),pt(-1,m),pt(1,m),pt(1,n),C,k,undefined,[n,m,m,n])
 if(i==0)for(let f of [-1,1]){
 let corner=add(o,t,f*(size[l]-r)),z=mul(t,f),a=add(corner,z,r)
 face(pt(f,n),pt(f,m),a,a,C,k,undefined,[n,m,z,z])}
 }}}
}
function profile(x,y,path,C,k=4,R=190){
 let count=ringSides(R,.42)
 for(let j=1;j<path.length;j++){
 let [r,h]=path[j-1],[s,t]=path[j]
 for(let i=0;i<count;i++){
 let a=i*T/count,b=(i+1)*T/count,p=(u,v,z)=>[x+v*cos(u),y+v*sin(u),z],m=turnNormal(a,h,r,t,s),n=turnNormal(b,h,r,t,s)
 face(p(a,r,h),p(b,r,h),p(b,s,t),p(a,s,t),C,k,undefined,[m,n,n,m])
 }}
}
function instruments(){
 let g=canvas(2048,2048)
 for(let i=0;i<16;i++){
 g.save();g.translate(i%2*1024,floor(i/2)*256)
 g.fillStyle='#0f1b21';g.fillRect(0,0,1024,256)
 const label=(s,x,y,n=26,c='#b3d7e5')=>{g.fillStyle=c;g.font='bold '+n+'px monospace';g.fillText(s,x,y)}
 if(i<6){
 g.fillStyle='#131b21';g.fillRect(0,0,1024,256)
 label('A  /  0'+(i+1),45,58,30,'#f3b063');label('ORBITAL   •   72° N',650,58,26)
 g.font='bold 119px sans-serif';g.fillStyle='#ebf3fb';g.fillText(i?areas[4][i].toUpperCase():'A P H E L I O N',34,192,941)
 g.fillStyle='#93b8c4';g.fillRect(38,222,939,4)
 }else if(i<12){
 let tint=i%3===0?'#f5bb70':'#77d2ed'
 label(['APPROACH','RANGE   /   06','VECTOR','TELEMETRY','HORIZON','LINK   /   A'][i-6],22,40,32,'#e1f6ff')
 label('AP  +  00:49:21',718,37,30,tint)
 g.strokeStyle='#2f556a';g.lineWidth=2
 for(let j=0;j<32;j++)g.strokeRect(22+j*31,59,31,175)
 for(let j=0;j<7;j++)g.strokeRect(22,59+j*25,993,25)
 g.strokeStyle=tint;g.lineWidth=4
 for(let j=0;j<3;j++){g.beginPath();g.ellipse(170,147,55+21*j,24+j*15,i*.34,0,T);g.stroke()}
 if(i===7||i===10){
 g.lineWidth=2;g.strokeStyle=tint
 for(let n=0;n<4;n++){
 g.beginPath();for(let j=0;j<165;j++)g.lineTo(318+2*j,89+38*n+sin(j*.16+n*2)*9+Math.pow(max(0,sin(j*.1)),24)*21+rand()*4)
 g.stroke()}
 }else for(let j=0;j<81;j++){
 let q=sin(j*.12+i)+cos(j*.24)+rand()*.44
 g.fillStyle=j>66?'#ee9756':tint;g.fillRect(312+j*4,213,3,-71-q*26)
 }
 for(let j=0;j<4;j++){label('0'+(j+4)+'   '+(rand()*900).toFixed(2)+'  /  '+(rand()*100).toFixed(0),680,96+41*j,26)}
 }else{
 g.fillStyle='#27313a';g.fillRect(0,0,1024,256);g.fillStyle='#f59f49';g.fillRect(0,0,23,256)
 label(['CAUTION   /   SEAL','SERVICE   •   08','LIFT    ↑    HERE','AIRLOCK   →'][i-12],55,118,83,'#eee6cd')
 label('A P H   /   0'+(i-11)+'     •     MANUAL RELEASE',57,201,37)
 for(let j=0;j<45;j++){g.fillStyle='#b6c1bb';g.fillRect(776+j*5,138,rand()*4,75)}
 }
 g.restore()}
 upload(atlas,g.canvas)
}
function screen(p,u,v,i,k=6){
 const tile=(i%2)*.5,t=floor(i/2)*.125,pt=(a,b)=>add(add(p,u,a*.5),v,b*.5)
 face(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),white,k,[tile+.002,t+.123,tile+.498,t+.002])
}
function cable(a,b,sag,r,C){
 let p=a
 for(let j=1;j<14;j++){
 let t=j/13,q=add(a,sub(b,a),t);q[2]-=4*sag*t*(1-t);line(p,q,r,C,4,7);p=q}
}
function bridgeDesk(x,y,s,j){
 service(x,y,s,j);block(x,y,2.26,1.28)
 bevel(x,y,.12,2.13,1.21,.23,ink)
 bevel(x,y,.57,1.96,1.05,.76,mid,4,.085)
 bevel(x,y,.96,2.27,1.33,.15,steel)
 bevel(x,y,1.049,2.19,1.26,.065,ink)
 for(let a of [-1,1]){
 let xx=x+.54*a
 bevel(xx,y-.552*s,.57,.91,.052,.55,black)
 for(let z=0;z<9;z++)box(xx,y-.584*s,.362+.05*z,.77,.026,.024,mid)
 bevel(xx,y+.32*s,1.43,1.07,.154,.695,black)
 screen([xx,y+.237*s,1.47],[.981*s,0,0],[0,0,.47],6+(j+(a+1)/2)%6)
 for(let k=0;k<5;k++)box(xx+s*(.22+k*.042),y+.238*s,1.18,.024,.02,.013,k==3?amber:ice,2)
 for(let l=0;l<6;l++)line([x+1.07*a,y+.04*s,1.1+l*.09],[x+1.07*a,y+.29*s,1.1+l*.09],.019,steel,4,6)
 bevel(xx,y-.22*s,1.093,.9,.505,.04,mid)
 for(let b=0;b<4;b++)for(let c=0;c<10;c++){
 box(xx-.369+c*.082,y+s*(-.37+b*.096),1.13,.069,.075,.045,(c+b*3+j)%13?ink:c==5?amber:ice,(c+b*3+j)%13?4:2)}
 }
 for(let a of [-1,1]){
 let u=x+1.075*a
 bevel(u,y+.24*s,1.27,.12,.39,.469,steel)
 line([u,y-.51*s,1.166],[u,y+.13*s,1.166],.027,ochre)
 line([u,y-.51*s,1.166],[u,y-.51*s,1.05],.027,steel)}
 screen([x,y-.67*s,.966],[.41*s,0,0],[0,0,.112],13,9)
}
function portalRib(y,r){
 let [a,b,c,d,h]=r,w=c-a,cx=(a+c)/2
 for(let j of [-1,1]){
 let e=cx+j*(w/2-.55),step=min(w*.148,h*.192),p=[e,y,h-step-.39],q=[e-step*j,y,h-.39]
 bevel(e,y,p[2]/2,.38,.46,p[2],mid,4,.065)
 beam(p,q,.4,.45,steel)
 beam([q[0],y,h-.39],[cx,y,h-.39],.4,.45,mid)
 let q2=add(q,Y,-.24),p2=add(p,Y,-.24)
 beam(p2,q2,.185,.042,ink)
 beam(add(p2,Y,-.03),add(q2,Y,-.03),.044,.024,ochre)
 for(let t=0;t<4;t++)line(add(p2,sub(q2,p2),.14+.23*t),add(add(p2,sub(q2,p2),.14+.23*t),Y,-.071),.035,ink,4,8)
 for(let z of [.27,1.82,p[2]-.22])bevel(e,y,z,.501,.569,.205,steel)
 bevel(e,y-.24,p[2]*.56,.236,.063,p[2]*.57,black)
 bevel(e-j*.21,y,p[2]*.69,.06,.24,p[2]*.304,ink)
 box(e-j*.247,y,p[2]*.69,.025,.088,p[2]*.268,ice,2)
 for(let k of [-1,1])line([e+k*.14,y-.246,.46],[e+k*.14,y-.246,p[2]-.43],.024,steel,4,6)
 if(!reserved(e,y,.46,.52))block(e,y,.46,.52)
 }}
function aperture(r,s){
 let [x,y,a,b,h]=r,m=(x+a)/2,w=a-x,f=s==1?b-.363:y+.363,R=w*.439,z0=.62,z1=h*.816,z=(z0+z1)/2
 face([m-R,f,z0],[m+R,f,z0],[m+R,f,z1],[m-R,f,z1],white,3)
 for(let level=0;level<4;level++){
 let t=level*.118,yy=f-s*(.081+level*.078),C=[ink,steel,black,pale][level],v=level===2?.05:.146
 for(let j of [-1,1]){
 bevel(m+j*(R+t),yy,z,v,.18,z1-z0+t*2,C)
 bevel(m,yy,j>0?z1+t:z0-t,R*2+2*t,.178,v,C)
 let e=m+j*R,sz=.52+t
 beam([e,yy,z1-sz],[e-j*sz,yy,z1],v,.18,C)
 beam([e,yy,z0+sz],[e-j*sz,yy,z0],v,.18,C)
 }}
 for(let j of [-1,1]){
 let xx=m+j*R*.705
 bevel(xx,f-s*.138,z,.108,.269,z1-z0,ink)
 box(xx,f-s*.275,z,.028,.02,z1-z0,steel)
 for(let k of [z0+.2,z1-.2,z*.81])bevel(xx,f-s*.137,k,.18,.341,.171,steel)
 }
 if(room===0){
 // Handrail and offset clamps silhouette against the horizon.
 for(let k of [.77,1.04])line([x+.7,f-.72,k],[a-.7,f-.72,k],.031,steel)
 for(let k=0;k<9;k++){let u=x+.91+k*(w-1.82)/8;line([u,f-.72,0],[u,f-.72,1.04],.025,mid);drum(u,f-.72,.01,.068,.131,steel,4,.052,8)}
 }
 block(m,f-s*.45,w,.59)
}
function outfit(r){
 let [x,y,a,b,h]=r,w=a-x,d=b-y,cx=x+w/2,s=room==3?-1:1,fy=s==1?b:y
 if(room!==2)aperture(r,s)
 let m=fy-s*(d>10?2.25:.77),z=h*.807,W=min(4.3,w*.4),H=W*.224
 bevel(cx,m,z,W+.18,.277,H+.126,ink)
 screen([cx,m-.144*s,z],[W*s,0,0],[0,0,H],room)
 for(let j of [-1,1])line([cx+j*W*.33,m,z+.41],[cx+j*W*.33,m,h],.063,steel)
 for(let i=0;i<4;i++)lamp(cx+(i%2?1:-1)*w*.277,y+d*(i<2?.25:.74),h*.56,i%2?0xc7e9ff:0xa2cdff,9.3)
 lamp(cx,fy-s*1.48,h*.39,0x4386ff,19)
 lamp(cx,y+d*.13,2.31,0xff9953,3)
 let n=max(1,Math.round(d/3.55))
 for(let q=0;q<=n;q++){
 let v=y+.87+q*(d-1.74)/n
 if(!doors.some(o=>o.slice(2).includes(room)&&abs(o[1]-v)<1.48))portalRib(v,r)
 if(q===n)continue
 let len=(d-1.74)/n,vv=v+len/2
 for(let j of [-1,1]){
 let u=cx+j*w*.157,xx=cx+j*(w*.5-.49)
 bevel(u,vv,h-.74,.631,len-.21,.229,ink)
 box(u,vv,h-.864,.381,len-.56,.044,pale,2)
 for(let k=0;k<6;k++)box(u,v+.32+k*(len-.64)/5,h-.897,.452,.028,.035,mid)
 if(abs(vv-10)>1.7||room!==0){
 for(let l=0;l<3;l++)cable([xx,v,h-1.48+l*.15],[xx,v+len,h-1.48+l*.15],.18+rand()*.32,.031,l==2?ochre:ink)
 }
 if(!doors.some(o=>o.slice(2).includes(room)&&abs(o[1]-vv)<2)&&len>1.24){
 let ex=cx+j*(w*.5-.26)
 bevel(ex,vv,1.86,.196,len-.38,2.636,steel)
 bevel(ex-j*.111,vv,1.89,.074,len-.52,2.28,mid)
 for(let k=0;k<9;k++)box(ex-j*.168,vv,1.02+k*.064,.063,(len-.62)*.73,.031,ink)
 screen([ex-j*.161,vv,2.53],[0,j*min(len-.59,1.21),0],[0,0,.317],j<0?12:15,9)
 }}
 }
 for(let j of [-1,1]){
 for(let k=0;k<6;k++){
 let u=cx+j*w*(.221+k*.035)
 line([u,y,h-.76],[u,b,h-.76],k%2?.119:.064,k==3?ochre:k%2?mid:steel,4,10)
 }
 let u=cx+j*w*.202
 box(u,(y+b)*.5,.008,.26,d,.015,ink)
 for(let k of [-1,1])box(u+k*.108,(y+b)*.5,.022,.016,d,.02,steel)
 for(let v=y+.37;v<b-.4;v+=1.11){
 box(u,v,.029,.049,.666,.018,room%2?amber:ice,2)
 for(let g of [-1,1])box(u+.066*g,v+.145,.026,.035,.04,.022,steel)}
 for(let f of [.34,.694]){
 let ux=cx+j*w*.312,v=y+f*d
 if(w>7&&d>6.5&&!reserved(ux,v,2.41,1.6)&&!doors.some(q=>hypot(q[0]-ux,q[1]-v)<2.63))bridgeDesk(ux,v,s,(room*2+(j>0?2:0)+(f>.6?3:0))%6)
 }}
 if(room==0){
 for(let j of [-1,1]){
 let xx=cx+j*5.33
 for(let q of [2,6,14,17.45]){
 let v=q-.47
 for(let i=0;i<4;i++)line([xx-j*.13*i,v,0],[xx-j*.13*i,v,3.65],.046,i==1?ochre:steel,4,9)
 bevel(xx-j*.19,v,.37,.73,.39,.61,ink)
 bevel(xx-j*.19,v,3.67,.729,.369,.271,mid)
 screen([xx-j*.19,v-.199,.4],[.55,0,0],[0,0,.14],12,9)
 }
 for(let x0 of [.43,1.15])line([cx+j*x0,y,8.4],[cx+j*x0,b,8.4],.093,steel)
 }
 }
}
function relay(i){
 let [x,y]=links[i];block(x,y,1.27,1.27)
 profile(x,y,[[1.04,.002],[1.04,.05],[.98,.111],[.82,.111],[.82,.142],[.78,.164],[.42,.164],[.39,.29],[.39,.92],[.51,1.01],[.58,1.01],[.61,1.05],[.61,1.13],[.577,1.153],[.01,1.153]],mid)
 for(let z of [.24,.863,.936]){
 profile(x,y,[[.395,z],[.43,z+.01],[.43,z+.04],[.391,z+.05]],steel)}
 for(let z of [.07,1.061,1.154]){
 let r=z<.5?1.028:z>1.15?.41:.615
 profile(x,y,[[r,z],[r,z+.018],[r-.022,z+.019]],ice,2)}
 for(let k=0;k<16;k++){
 let a=k*T/16
 line([x+.392*cos(a),y+.392*sin(a),.29],[x+.392*cos(a),y+.392*sin(a),.852],.023,k%4?steel:ice,k%4?4:2,6)
 drum(x+.891*cos(a),y+.891*sin(a),.108,.028,.017,black,4,.023,6)}
 for(let t of [-1,1])line([x,y,1.91],[x,y,1.91+t*.376],.184,cyan,10+i,7,.001)
 lamp(x,y,1.96,0x4cf4ff,3)
}
