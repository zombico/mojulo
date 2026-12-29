const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],mul=(a,k)=>a.map(x=>x*k),add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),sub=(a,b)=>add(a,b,-1),unit=a=>mul(a,1/hypot(...a)),cross=(a,b)=>a.map((v,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]),rgb=c=>[c>>16&255,c>>8&255,c&255].map(x=>x/255)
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
// Projected radius and permitted radial chord deviation are in pixels.
function ringSides(radiusPx,errorPx=.5){
 if(![radiusPx,errorPx].every(x=>Number.isFinite(x)&&x>0))throw RangeError('Expected positive radius and tolerance')
 const halfAngle=Math.asin(Math.sqrt(.5*Math.min(1,errorPx/radiusPx)))
 const sides=2*Math.ceil(Math.PI/(4*halfAngle))
 if(!Number.isSafeInteger(sides))throw RangeError('Excessive resolution')
 return Math.max(8,sides)
}
// Outward normal of a strip on a Z-axis surface of revolution in local space.
// Use independent strips at sharp corners. Transform normals by inverse transpose.
function turnNormal(angle,z0,r0,z1,r1){
 const dz=z1-z0,dr=r1-r0,length=Math.hypot(dz,dr)
 if(!Number.isFinite(angle)||!Number.isFinite(length)||!length)throw RangeError('Invalid strip')
 return [dz*Math.cos(angle)/length,dz*Math.sin(angle)/length,-dr/length]
}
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
function screen(p,u,v,i,k=6){
 const tile=(i%2)*.5,t=floor(i/2)*.125,pt=(a,b)=>add(add(p,u,a*.5),v,b*.5)
 face(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),white,k,[tile+.002,t+.123,tile+.498,t+.002])
}
function cable(a,b,sag,r,C){
 let p=a
 for(let j=1;j<14;j++){
 let t=j/13,q=add(a,sub(b,a),t);q[2]-=4*sag*t*(1-t);line(p,q,r,C,4,7);p=q}
}
