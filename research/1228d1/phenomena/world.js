const rock=0x77796e,slate=0x434b50,brass=0xbb8848,rust=0x794120,ore=0x33393d,limestone=0xaaa28e
const centre=[0,0,2.58],hearths=[]
const around=(a,r,z,p=[0,0,0])=>[p[0]+r*cos(a),p[1]+r*sin(a),z+p[2]]
const dial=(a,r,y=1.32)=>[r*cos(a),y,3.42+r*sin(a)]
function foundry(){
 seed=279;verts=[]
 // Water is skipped in the reflected pass.
 face([-60,-50,0],[60,-50,0],[60,50,0],[-60,50,0],0x193247,1)
 function stone(x,y,z,w,d,h,col=rock){bevel(x,y,z,w,d,h,col,0,min(.08,h*.15))}
 function column(x,y,h,r){
 let base=r*1.56
 stone(x,y,.32,base*2,base*2,.8,slate)
 profile(x,y,[[1.4*r,.68],[1.4*r,.86],[1.23*r,.9],[1.19*r,1.07],[r,1.21],[r*.81,h-.62],[r,h-.45],[r*1.06,h-.35],[r*1.06,h-.21],[r*1.4,h-.1]],rock,0,85)
 for(let z of [.91,1.17,h-.58,h-.35])drum(x,y,z,r*(z<1?1.31:z<2?1.12:1.075),.056,brass,4,undefined,24)
 for(let k=0;k<14;k++){let a=k*T/14;line(around(a,r,1.24,[x,y,0]),around(a,r*.81,h-.64,[x,y,0]),r*.076,limestone,0,5)}
 for(let k=0;k<2;k++)stone(x,y,h-.09+k*.27,2.9*r+k*.26,2.9*r+k*.26,.245,slate)
 }
 function arch(A,B,H){
 const axis=unit(sub(B,A)),D=cross(axis,Z),C=add(mul(add(A,B),.5),Z,H),r=hypot(...sub(B,A))*.5
 const arc=(a,l,d)=>add(add(add(C,axis,cos(a)*l),Z,sin(a)*l),D,d)
 for(let i=0;i<19;i++){
 let a=i*PI/19+.002,b=(i+1)*PI/19-.002,j=i===9?.29:0
 for(let [s,t,u,k] of [[r-.56-j,r+.43,.51,0],[r-.61-j,r-.49,.56,4],[r+.21,r+.35,.57,0]]){
 let p=(f,l,w)=>arc(f,l,u*w),col=k?brass:i%3?rock:limestone
 for(let w of [-1,1]){
 face(p(a,s,w),p(b,s,w),p(b,t,w),p(a,t,w),col,k)
 let f=w>0?a:b,l=w>0?s:t
 face(p(f,s,-1),p(f,s,1),p(f,t,1),p(f,t,-1),col,k)
 face(p(a,l,-1),p(b,l,-1),p(b,l,1),p(a,l,1),col,k)}
 }}
 }
 for(let s of [-1,1]){
  for(let j=0;j<5;j++){
   let y=-8.6+6.08*j,x=7.15*s,h=6.26
   column(x,y,h,.76)
   if(j<4)arch([x,y,0],[x,y+6.08,0],h)
   for(let i=0;i<4;i++)stone(x+s*(.13*i),y,.12*i-.04,4.5-.35*i,6.05,.221,slate)
   if(j===1||j===2){
    for(let k=0;k<17;k++){
     const at=(q,t)=>[x-s*(1+.08*sin(q*15+t*2)),y+q*1.43-.69,5.52-t*(2.59+.58*(1-abs(q-.5)*2))]
     let a=k/17,b=(k+1)/17
     face(at(a,0),at(b,0),at(b,1),at(a,1),k==1||k==15?brass:0x8b1e10,0)}
   }
  }
  for(let i=0;i<3;i++){
   let x=s*(3.87+6.53*i),y=8.6
   column(x,y,6.61,.75)
   if(i!==2)arch([x,y,0],[x+6.53*s,y,0],6.61)
  }
  for(let j=0;j<3;j++){
   let x=s*[4.14,5.28,3.63][j],y=[2.14,-5.42,7.15][j],h=[2.35,1.48,2.34][j]
   stone(x,y,.2,1.16,1.16,.58,slate)
   profile(x,y,[[.54,.46],[.54,.63],[.35,.71],[.26,h-.38],[.49,h-.25],[.55,h-.13],[.52,h]],brass,4,64)
   drum(x,y,h,.525,.09,ore)
   for(let i=0;i<9;i++){let a=i*T/9;line(around(a,.48,h-.15,[x,y,0]),around(a,.61,h+.32,[x,y,0]),.037,brass,4,5,.004)}
   hearths.push([x,y,h+.19])
   drum(x,y,h+.025,.47,.09,amber,2)
  }
  for(let i=0;i<28;i++){
   let x=s*(2.4+rand()*10),y=13+rand()*18,h=4+rand()*10
   let w=1+rand()*1.9
   box(x,y,h*.5,w,w,h,slate,0)
   if(rand()<.66){drum(x,y,h,w*.68,rand()*6+1,slate,0,.03,6);drum(x,y,h-.41,w*.8,.18,rock,0)}
   for(let j=0;j<6;j++)if(rand()<.68)box(x+(rand()-.5)*w*.8,y-w*.505,h-1-j*.63,.067,.05,.28,amber,2)
  }
  for(let j=0;j<45;j++){
   let x=s*(2.62+rand()*3),y=rand()*15-9,d=.09+rand()**3*.55
   drum(x,y,-.037,d,.08+d*.24,rand()<.43?rock:slate,0,d*.83,5)
  }
 }
 arch([-3.87,8.6,0],[3.87,8.6,0],6.61)
 for(let i=0;i<90;i++){let a=i*T/90,r=34+rand()*8,h=2+rand()*4+1.3*sin(a*12);drum(r*cos(a),r*sin(a),-3,5.,h+3,slate,0,.2,6)}
 for(let j=0;j<5;j++)for(let i=-5;i<=5;i++)stone(i*1.89,6.3+j*.5,.122*j,1.87,.55,.31,j%2?slate:rock)
 for(let j=0;j<4;j++)for(let i=-3;i<=3;i++)if(rand()>.2||j>1)stone(i*1.86,-7.1-j*1.31,.04+.04*j,1.84,1.28,.18,slate)
 // Concentric sills and narrow bronze insets.
 for(let [r,z,h,c] of [[2.65,0,.14,slate],[2.38,.14,.14,limestone],[2.18,.28,.075,brass],[2.14,.355,.14,slate],[1.81,.495,.11,rock],[1.64,.605,.071,brass],[1.53,.676,.047,ore],[1.15,.723,.024,slate]])drum(0,0,z,r,h,c,c===brass?4:0,r-.031,72)
 for(let i=0;i<96;i++){
 let a=i*T/96
 line(around(a,1.25,.727),around(a,1.43+(i%4===0?.09:0),.727),.009,brass,4,4)
 if(i%4===0)line(around(a,2.16,.36),around(a,2.35,.283),.034,brass,4,6)
 }
 profile(0,0,[[.92,.738],[.76,.84],[.48,.98],[.37,1.14],[.68,1.36],[.77,1.42],[.69,1.5],[.044,1.535]],ore,4,105)
 for(let [r,z] of [[.87,.79],[.515,.99],[.51,1.22],[.76,1.389],[.59,1.51]])ring([0,0,z],X,Y,r,.035,brass,4,42)
 for(let i=0;i<8;i++){let a=i*T/8
 line(around(a,.48,1.02),around(a,.89,1.8),.112,brass,4,6,.038)
 line(around(a,.89,1.8),around(a,.78,1.99),.038,gold,4,6,.001)}
 // The astrolabe has individual engraved segments, braces and fine divisions.
 for(let [r,t,y,c] of [[3.12,.073,1.32,brass],[2.99,.12,1.4,ore],[2.865,.041,1.35,gold],[2.8,.022,1.31,brass],[2.42,.031,1.28,brass],[2.1,.016,1.33,gold]])ring([0,y,3.42],X,Z,r,t,c,4,112)
 for(let i=0;i<144;i++){
 let a=i*T/144
 line(dial(a,2.82,1.24),dial(a,i%6?2.72:2.46,1.24),i%6?.012:.033,gold,4,5)
 if(i%3===0)line(dial(a,2.95,1.22),dial(a,3.18,1.22),.028,brass,4,6)
 if(i%12===0){
  for(let s of [-1,1]){beam(dial(a,2.18),dial(a+s*.078,2.8),.102,.11,brass);beam(dial(a+s*.078,2.8),dial(a,3.48),.086,.1,brass)}
  line(dial(a,2.83,1.2),dial(a,2.83,1.04),.125,gold,4,8,.001)
 }}
 for(let s of [-1,1]){
 let x=s*2.45
 stone(x,1.4,.66,.92,1.2,1.35,slate)
 line([x,1.38,.87],[x*1.21,1.38,2.69],.24,brass,4,8,.13)
 for(let k=0;k<3;k++)cable([s*2.96,1.58,4.32+k*.19],[s*7,3.4,6.25],1.75-k*.42,.023,ore)
 }
 // Faceted, suspended core.
 for(let k=0;k<7;k++){
 let at=(j,r,z)=>around(j*T/7+.36,r,z)
 let a=at(k,.414,2.46),b=at(k+1,.414,2.46),d=at(k,.34,2.82),e=at(k+1,.34,2.82)
 face(a,b,e,d,ice,3);face(a,b,[0,0,1.89],[0,0,1.89],ice,3);face(d,e,[0,0,3.43],[0,0,3.43],ice,3)
 line(a,d,.009,gold,4,5)
 }
 return new Float32Array(verts)
}
