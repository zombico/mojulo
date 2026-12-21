const rail=d=>2.55-.252*d+.0044*max(0,d-19)**2
const lip=d=>rail(d)-1.48
const wall=d=>-3.2-.202*d
const low=d=>-.75-.055*(d-8)
const lane=d=>4.15+.125*(d-10)+.027*max(0,d-14)**2
const curveBoard=(fn,a,b,y,w,h,c)=>beam([fn(a),y,a],[fn(b),y,b],w,c,h)
function paved(left,right,y,a,b,col,n){
 for(let i=0;i<n;i++){
  const u=i/n,v=(i+1)/n
  const corner=(z,f)=>[left(z)+(right(z)-left(z))*f,y(z),z]
  quad(corner(a,u),corner(a,v),corner(b,v),corner(b,u),tone(col,rand(.74,1.28)))
 }
}
function pillar(x,y,z,s=.32){
 box([x,y+.44,z],s,.88,s,0x71575a)
 box([x,y+.9,z],s+.11,.11,s+.11,0x927267)
}
function lantern(x,y,z,s){
 role=2
 const p=[x,y,z]
 box(p,.33*s,.47*s,.33*s,0xffdc72)
 box(add(p,[0,0,-.17*s]),.21*s,.42*s,.02,0xfff7c1)
 for(let a of [-1,1])for(let b of [-1,1])beam(add(p,[a*.14*s,-.26*s,b*.14*s]),add(p,[a*.21*s,.26*s,b*.21*s]),s*.032,0x38212a)
 box(up(p,.26*s),.49*s,.055*s,.49*s,0x422328)
 box(up(p,-.26*s),.34*s,.062*s,.34*s,0x422328)
 cone(up(p,.28*s),.32*s,.2*s,0x422126,6)
 cone(up(p,-.26*s),.13*s,-.2*s,0x29202b)
 glow(p,0xff761f,s*2.3,.64)
 glow(add(p,[0,0,-.27*s]),0xffa743,s*.91,.65)
 role=0
}
for(let i=0;i<170;i++){
 const a=-17+i*.57,b=a+.57
 paved(d=>wall(d)-1,lip,()=>-.031,a,b,0x382c39,1)
 const n=6
 for(let j=0;j<n;j++){
  const x=d=>wall(d)+j*(lip(d)-.41-wall(d))/n
  const w=(lip(a)-.41-wall(a))/n
  box([x(a+.285)+w/2,-.057,a+.285],w-.012,.115,.56,tone(0x5e4650,rand(.75,1.21)),-.22)
 }
 curveBoard(d=>lip(d)-.2,a,b-.012,0,.405,.13,tone(0x886667,rand(.8,1.15)))
 curveBoard(lip,a,b,-.17,.1,.32,0x543943)
 curveBoard(rail,a,b,-.46,3.47,.23,0x302738)
 const at=(x,h)=>[rail(a)+x,h,a+x*(rail(a)-rail(a+1))]
 beam(at(-1.28,-.31),at(1.28,-.31),.21,tone(0x523443,rand(.6,1.2)),.124)
 for(const side of [-1,1]){
  let r=d=>rail(d)+side*.745
  curveBoard(r,a,b,-.212,.115,.153,0x39222b)
  curveBoard(r,a,b,-.13,.083,.022,side===1?0xcd8870:0x967a89)
  curveBoard(d=>r(d)-.042,a,b,-.13,.014,.014,0xffbd91)
  for(const k of [-.12,.12])box(at(side*.745+k,-.245),.086,.084,.11,0x312938)
 }
 if(a<24)for(let j=0;j<38;j++){
  const v=at(rand(-1.5,1.5),-.35)
  cone(add(v,[0,0,rand(-.27,.27)]),rand(.028,.094),rand(.036,.115),tone(0x6c5966,rand(.36,1.27)),4)
 }
 curveBoard(d=>rail(d)+1.76,a,b,-1.02,.48,1.73,0x504451)
 if(a>10||a<2)curveBoard(d=>rail(d)+1.76,a,b,.015,.43,.32,tone(0x856666,rand(.68,1.1)))
 if(a>11&&i%4===0){
  const x=rail(a)+1.76
  pillar(x,-.17,a,.23)
  for(let h of [.38,.68])curveBoard(d=>rail(d)+1.76,a,a+2.28,h,.065,.071,0x563c3c)
 }
 if(a>3&&a<25){
  paved(d=>lane(d)-1,d=>lane(d)+1,low,a,b-.008,0x79616d,4)
  curveBoard(lane,a,b,low(a)-.65,2.04,1.16,0x493a51)
  const edge=d=>lane(d)+.92
  if(i%5===0){
   pillar(edge(a),low(a),a)
   for(let h of [.25,.71])beam([edge(a),low(a)+h,a],[edge(a+2.85),low(a+2.85)+h,a+2.85],.078,0x543c41)
  }
 }
 if(a>12){
   curveBoard(d=>wall(d)-.52,a,b,-2.2,2.7,4.3,0x433747)
   if(a>24&&i%3===0)fir(wall(a)-2.75,0,a,rand(5,11),0x1f2739)
 }
}
const post=[3.09,low(13.8),13.8]
beam(post,up(post,1.74),.087,0x342532)
beam(up(post,1.74),add(post,[.41,1.74,0]),.076,0x342532)
lantern(post[0]+.32,post[1]+1.46,13.8,.59)
for(let i=0;i<98;i++){
 const d=rand(17,61),x=rand(2,23)
 fir(x,-(x-1)*.7-6,d,rand(5,9),tone(0x172236,rand(.6,1.35)))
}
for(let j=0;j<64;j++){
 const d=rand(16,52)
 cone([wall(d)-rand(1,4),-5,d],rand(1.1,3),rand(6,10),tone(0x413e54,rand(.65,1.1)),6)
}
// Rock cutting and tunnel mouth beyond the rear of the platform.
for(let d=-18;d<76;d++){
 box([rail(d)-4,-27.35,d],11.4,54,1.12,0x393341,-.25)
 for(let j=0;j<5;j++){
  const x=rail(d)+rand(2.9,36)
  const y=-3-.53*(x-rail(d))
  cone([x,-56,d],rand(3,6),56+y,0x30334a)
  if((x>lane(d)+2||d>25)&&x>5)fir(x,y-3,d,rand(3,7),tone(0x162132,rand(.64,1.28)))
 }
 if(d<0||d>27){
  const x=wall(d)-rand(3.8,6)
  cone([x,-4,d],rand(1.5,3),rand(7,11),0x423849)
  fir(x,2,d,rand(3,9),0x1b2632)
 }
}
for(let i=0;i<120;i++){
 const x=rand(-38,35),d=rand(-38,-20)
 const y=rand(4,11)-max(0,x-8)*.47
 cone([x,-23,d],6,y+23,0x373448)
 fir(x,y-1,d,rand(4,13),0x202436)
}
box([rail(-16),2,-16],19,5.2,1,0x443844)
box([rail(-16),1,-15.4],3.9,3,.24,0x151427)
for(let i=0;i<24;i++){
 const p=(j,r)=>[rail(-16)+r*cos(j*PI/24),2.4+r*sin(j*PI/24),-15.2]
 tri(p(i,2),p(i+1,2),p(i,0),0x151427)
 quad(p(i,2),p(i+1,2),p(i+1,2.56),p(i,2.56),tone(0x776272,rand(.66,1.1)))
}
for(let d=3;d<=25;d+=.5){
 box([lane(d),low(d)-26,d],2,51.97,.55,0x403749,lane(d+1)-lane(d))
}
box([lane(25),low(25)-26,26],5,52,3,0x594859)
for(let i=0;i<1300;i++){
 let d=rand(3,17),x=rail(d)+rand(-1.45,1.6)
 cone([x,-.35,d],rand(.027,.067),rand(.05,.116),tone(0x776774,rand(.41,.97)),5)
}
