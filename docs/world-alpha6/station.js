const wood=0x4d2526,iron=0x211a25
const face=(z,y,dx=0)=>[wall(z)+dx,y,z]
box(face(10,2.09,-2.48),4.96,4.18,21,0x463340,-.202)
for(let i=0;i<15;i++){
 for(let j=0;j<34;j++)box(face(j*.64+(i%2)*.29,i*.29+.15,.024),.105,.281,.63,tone(0x81514b,rand(.63,1.2)),-.202)
}
function arch(d,y,w,h,k=0){
 const p=(v,height,offset=0)=>face(d+v,y+height,k+.12+offset)
 role=2
 for(let j=0;j<16;j++){
  const a=j*PI/16,b=(j+1)*PI/16
  const arc=(t,r,s)=>p(cos(t)*r,h+sin(t)*r,s)
  tri(p(0,h),arc(a,w,0),arc(b,w,0),tone(0xffb047,rand(.82,1.14)))
  quad(arc(a,w,.022),arc(b,w,.022),arc(b,w+.21,.022),arc(a,w+.21,.022),tone(0xa56b51,rand(.8,1.21)))
  beam(arc(a,w,.045),arc(b,w,.045),.067,wood)
 }
 for(let j=0;j<4;j++){
   const l=-w+w*j/2,r=l+w/2
   for(let b=0;b<3;b++){
    const u=h*b/3,v=h*(b+1)/3
    quad(p(l,u),p(r,u),p(r,v),p(l,v),tone(0xffa73d,rand(.81,1.18)))
   }
 }
 for(let j=0;j<5;j++){
  const dx=w*(j/2-1)
  beam(p(dx,0,.04),p(dx,h+sqrt(max(0,w*w-dx*dx)),.04),j%2?.043:.085,wood)
 }
 for(let j=0;j<=3;j++)beam(p(-w,h*j/3,.04),p(w,h*j/3,.04),.054,wood)
 glow(p(0,h*.64,.13),0xff7c25,3.3*w,.39)
 role=0
}
arch(9,1.38,1.26,.93)
arch(13.3,.14,.71,1.9)
arch(17.45,.75,.8,1.34)
box(face(9,1.27,.21),.44,.21,2.66,wood,-.202)
const rim=(d,h=0)=>[-.33-.086*(d-10),3.56+h,d]
const back=(d,h=0)=>face(d,4.65+h,-.23)
for(let i=0;i<34;i++){
 const a=10+i*.384,b=a+.384
 quad(back(a),back(b),rim(b),rim(a),tone(0x381c22,rand(.75,1.15)))
 beam(rim(a),rim(b),.22,wood)
 beam(rim(a,.16),rim(b,.16),.091,0x262133)
 if(i%4===0)beam(back(a,-.1),rim(a,-.1),.189,0x4c2120)
}
for(let f=.1;f<1;f+=.24)beam(mix(back(10),rim(10),f),mix(back(22.8),rim(22.8),f),.112,wood)
for(const d of [11.1,14.4,18.6,22.4]){
 const top=face(d,4.09,.44)
 box(face(d,2.03,.44),.24,4.06,.24,wood)
 box(face(d,.23,.44),.41,.46,.41,0x906052)
 beam(top,rim(d,-.18),.25,0x532523)
 beam(up(top,-1.37),add(top,[1.57,0,0]),.2,wood)
 beam(up(top,-1.15),add(top,[.31,0,1.32]),.16,wood)
}
for(const [x,h,z,s] of [[-3.45,3.03,11,1.13],[-4.4,2.85,19.5,.88]]){
 beam([x,h,z],[x,3.99,z],.033,iron)
 lantern(x,h,z,s)
}
// Slate gable, dormer and masonry chimney.
const gable=(x,d,y)=>[x,y,d]
for(const side of [-1,1]){
 const ridge=d=>face(d,7.18,-2.1),edge=d=>face(d,4.65,-2.1+side*2.55)
 for(let j=0;j<15;j++){
  const a=j/15,b=a+1/15,pt=(z,t)=>mix(ridge(z),edge(z),t)
  quad(pt(8,a),pt(21,a),pt(21,b),pt(8,b),tone(0x313047,rand(.75,1.14)))
  beam(pt(8,b),pt(21,b),.066,0x211f30)
 }
}
const dorm=d=>face(d,0, .86)
box(face(16.3,5.62,-.62),3.04,2.24,3.4,0x714740,-.202)
arch(16.3,5.32,.85,.74,1.02)
for(const sign of [-1,1]){
 const p=up(dorm(16.3),8.65),q=up(dorm(16.3+2*sign),6.54)
 tri(p,q,up(dorm(16.3),6.54),0x633938)
 beam(p,q,.19,0x371e2c)
 quad(p,q,add(q,[-3,0,0]),add(p,[-3,0,0]),0x302b38)
}
for(let i=0;i<10;i++)box(face(17,7.02+i*.24,-1.73),1.01,.234,1.15,tone(0x513643,rand(.74,1.25)))
box(face(17,9.39,-1.73),1.26,.16,1.31,0x332534)
function flowers(p,w,col){
 for(let i=0;i<285;i++){
  const pt=add(p,[rand(-.16,.16),rand(-.05,.23),rand(-w,w)])
  const hue=rand()<.64?0x48512a:col
  cone(pt,rand(.034,.084),rand(.045,.106),tone(hue,rand(.68,1.43)),5)
 }
}
flowers(face(9,1.36,.34),1.17,0xd52828)
flowers([-3.65,.58,5.85],.31,0x9674c5)
for(let j=0;j<20;j++){
 const p=t=>[-3.65+.39*cos(t*PI/10),0,5.85+.39*sin(t*PI/10)]
 quad(p(j),p(j+1),up(p(j+1),.67),up(p(j),.67),tone(wood,rand(.62,1.28)))
 for(const h of [.17,.55])beam(up(p(j),h),up(p(j+1),h),.036,iron)
}
for(let i=0;i<4;i++)flowers([1.89-i*.62,.17,9.6+i*2],.78,0xba3950)
for(let i=0;i<8;i++){
 const q=i<4?.74+i*.16:.65-.036*(i-4),h=i<4?.49:.58+.158*(i-4)
 box(face(8.91,h,q),i<4?.144:.09,i<4?.065:.115,2.65,tone(0xab5836,rand(.67,1.1)),-.202)
}
for(let d of [7.76,10.06]){
 for(const k of [.77,1.27])beam(face(d,.036,k+.11),face(d,.48,k),.083,iron)
 beam(face(d,.47,.71),face(d,.47,1.42),.096,iron)
 beam(face(d,.47,.72),face(d,1.12,.52),.082,iron)
 beam(face(d,.84,.66),face(d,.8,1.29),.069,iron)
 beam(face(d,.78,1.29),face(d,.48,1.27),.067,iron)
}
beam([-4.3,-.2,5.35],[-3.65,4.46,5.25],.53,iron)
beam([-3.82,3.5,5.21],[-2.21,4.66,5.48],.32,iron)
for(let j=0;j<21;j++){
 const p=[rand(-3.9,.03),rand(3.9,5.08),rand(5.25,6.2)]
 beam([-2.6,4.54,5.6],p,.075,0x241926)
 for(let i=0;i<48;i++){
  const l=add(p,[rand(-.41,.43),rand(-.29,.27),rand(-.39,.39)])
  tri(l,add(l,[rand(-.12,.12),rand(.04,.126),rand(-.15,.15)]),add(l,[rand(-.14,.14),rand(.01,.18),rand(-.15,.15)]),tone(0x97290e,rand(.38,1.1)))
 }
}
for(let i=0;i<22;i++)fir(-11+rand(-3,1),1,rand(21,44),rand(6,12),0x161d2d)
for(let i=0;i<190;i++){
 const d=rand(4,14),x=rand(wall(d),lip(d)-.42)
 const p=[x,.009,d]
 tri(p,add(p,[.058,.008,.012]),add(p,[.05,.002,.12]),tone(0xac4218,rand(.28,1)))
}
// Front return, tiled roof and a lit loft facing back down the line.
box(face(4,2,-2.54),4.92,4.07,9,0x513541,-.202)
for(let j=0;j<18;j++){
 const f=t=>face(t,4.06+.07*j,.12-.15*j)
 beam(f(-.5),f(10),.18,0x292738)
}
for(let j=0;j<8;j++)box([-7,6.9+j*.29,14],.76,.28,.91,tone(0x453340,rand(.8,1.21)))
box([-7,9.09,14],1.02,.21,1.18,0x251d2e)
role=2
box([-6.12,6.41,14.54],.62,1.09,.12,0xff9734)
for(let x of [-6.46,-6.12,-5.78])box([x,6.41,14.46],.076,1.23,.12,wood)
for(let y of [5.85,6.58,6.99])box([-6.12,y,14.44],.74,.064,.12,wood)
role=0
for(let j=0;j<120;j++){
 const p=face(7+rand(-.79,.13),rand(.12,4.47),rand(.13,.26))
 cone(p,.088,.089,tone(0x435121,rand(.55,1.26)),5)
}
