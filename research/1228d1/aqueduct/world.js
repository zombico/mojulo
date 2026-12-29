// Stone, bronze, foliage, cloth, painted surfaces, water and timber.
const chalk=0xc5a67d,marble=0xe3c596,rock=0x977454,ore=0x85512b,brass=0xbf8036,wood=0x68412c,patina=0x267778,deep=0x19474d,red=0xad3520
const randomStone=()=>[0xc7a67a,0xb69370,0xc2a581,0x977453,0xd0b58e][floor(rand()*5)]
function chunk(x,y,z,w,d,h,C=randomStone(),r=.027){bevel(x,y,z,w,d,h,C,0,r)}
function slab(x,y,z,w,d,h,C=chalk,k=0){
 const p=[x-w/2,y-d/2,z-h/2],u=add(p,X,w),q=add(u,Y,d),v=add(p,Y,d)
 const top=a=>add(a,Z,h)
 face(p,u,q,v,C,k);face(top(p),top(u),top(q),top(v),C,k)
 for(const [a,b] of [[p,u],[u,q],[q,v],[v,p]])face(a,b,top(b),top(a),C,k)
}
function arch(x,y,z,r,w,d,n=18){
 const at=(u,a,h)=>[x+cos(a)*u,y+h*d/2,z+sin(a)*u]
 for(let j=0;j<n;j++){
  const a=PI*(j+.008)/n,b=PI*(j+.992)/n,C=randomStone()
  const key=j===n>>1,ri=r-(key?.117:0),ro=r+w+(key?.114:0)
  for(let s of [-1,1]){
   face(at(ri,a,s),at(ri,b,s),at(ro,b,s),at(ro,a,s),C,0)
   const R=s===1?ro:ri
   face(at(R,a,-1),at(R,b,-1),at(R,b,1),at(R,a,1),C,0)
   const A=s===1?a:b
   face(at(ri,A,-1),at(ri,A,1),at(ro,A,1),at(ro,A,-1),rock,0)
  }
  for(let R of [r+.045,r+w-.03])line(at(R,a,-1),at(R,b,-1),.041,marble,0,5)
  let h=z+r+w+.15
  for(let s of [-1,1]){
   let p=at(r+w,a,s),q=at(r+w,b,s)
   face(p,q,[q[0],q[1],h],[p[0],p[1],h],rock,0)
  }
 }
}
function pennant(x,y,z,len,w){
 const at=(s,t)=>[x+s*w+.12*sin(5*t),y-.19*sin(t*5+s*1.7)-.21*t,z-t*len-.21*abs(s)*t]
 for(let i=0;i<11;i++)for(let j=0;j<9;j++){
  const a=i/11,b=(i+1)/11,l=j/9-.5,r=(j+1)/9-.5
  face(at(l,a),at(r,a),at(r,b),at(l,b),i===9||j===0||j===8||i>2&&i<6&&j===4?gold:red,3)
 }
}
function ivy(x,y,z,span,length){
 for(let i=0;i<span*6;i++){
  let a=x+span*(rand()-.5),s=length*(.1+rand()**2),p=[a,y,z]
  for(let j=0;j<s*6;j++){
   let q=[a+.069*sin(j+i),y-.12*rand(),z-j*.16-.07]
   line(p,q,.011,0x555931,2,3)
   for(let k of [-1,1]){
    const v=[q[0]+k*(.055+.12*rand()),q[1]-.054*rand(),q[2]-.059]
    face(q,add(v,Z,.041),add(v,Z,-.127),add(q,Y,-.019),rand()<.5?0x586028:0x768442,2)
   }p=q
  }
 }
}
function cypress(x,y,z,h){
 line([x,y,z],[x,y,z+h*.94],h*.034,wood,6,6,.023)
 for(let i=0;i<46;i++){
  let t=rand(),a=i*2.399,r=h*(.08+.048*rand())*(1-t*.74),u=[cos(a),sin(a),0]
  let v=add([x,y,z+h*(.19+t*.75)],u,r*.32)
  const s=cross(u,Z)
  const end=add(add(v,u,r*.58),Z,h*(1-t*.7)*(.16+.13*rand()))
  face(add(v,s,-r*.64),add(v,s,r*.64),end,add(v,u,r*.73),rand()<.5?0x28412b:0x40562d,2)
 }
}
function arcade(x,y,n,s,z,r,h){
 for(let i=0;i<=n;i++){
  const a=x+i*s
  slab(a,y,z/2, s-2*r,1.7,z+.36,rock)
  for(let k=0;k<6;k++)slab(a,y,z*(k+.5)/6,s-2*r+.058,1.84,z/6-.027,randomStone())
  for(let k=0;k<3;k++)slab(a,y,z-.43+k*.19,s-2*r+.36-.14*abs(k-1),2.11,.167,marble)
  if(i<n){
   arch(a+s/2,y,z,r,(s-2*r)/2,1.85,19)
   slab(a+s/2,y,z+s*.5+h/2,s-.01,1.91,h,randomStone())
   for(let k of [0,.26,h])slab(a+s/2,y,z+s*.5+k,s-.01,2.15,.126,marble)
   if(i%3===0)ivy(a+s*.55,y-1.11,z+s*.5+h,.93,2.44)
  }
 }
}
function tower(x,y,z,r){
 drum(x,y,-.4,r,z+.4,rock,0,r*.79,16)
 for(let j of [-.46,-.24,0,1.86])drum(x,y,z+j,r*.94,.19,marble,0,undefined,20)
 for(let j=0;j<12;j++){
  let a=j*T/12
  drum(x+r*.76*cos(a),y+r*.76*sin(a),z,r*.116,1.89,chalk,0,undefined,8)
 }
 profile(x,y,[[r*.97,z+2],[r*.92,z+2.24],[r*.83,z+2.66],[r*.55,z+3.03],[.12,z+3.46]],patina,1,55)
 drum(x,y,z+3.3,.105,1.12,gold,1,.002)
}
function landscape(){
 seed=860;verts=[]
 for(let j=0;j<3;j++)for(let i=0;i<57;i++){
  const a=i*T/57,r=34+13*j+rand()*8,h=4+6*j+rand()*8+5*cos(6*a)
  line([cos(a)*r,sin(a)*r,-4],[cos(a)*r+rand()*4,sin(a)*r,h],7,0x645f4d,0,7,3+rand()*4)
 }
 arcade(-35,20,10,7,5,2.74,.83)
 arcade(-22.5,8.3,5,9,2.24,3.67,.68)
 for(let i of [-1,1]){
  tower(i*9.12,13.5,10.6,2.46)
  tower(i*16.4,23,13.2,2.93)
  for(let j=0;j<14;j++)cypress(i*(5+rand()*11),5+rand()*7,.13,3+rand()*7)
  for(let j=0;j<10;j++)cypress(i*(6+rand()*10),9.5+rand()*3,7.9,2+rand()*5)
  // abutments at the ends of the suspended race
  const x=i*7.31
  for(let j=0;j<7;j++)for(let k=0;k<3;k++)chunk(i*(6.05+k*1.56),0,.325+.622*j,1.54,3.03+rand()*.12,.603,randomStone(),.043)
  for(let j=0;j<3;j++)chunk(x+i*.32,0,4.39+.22*j,4.96,3.28,.205,j===1?rock:marble)
  for(let j=0;j<9;j++)chunk(i*(5.65+j*.64),0,5.16,.62,2.77,.33)
  for(let y of [-1,1]){
   const a=x+i*y*.24,b=y*1.16
   profile(a,b,[[.8,5.21],[.76,5.54],[.58,5.64],[.49,5.91],[.433,9.33],[.61,9.49],[.72,9.61]],chalk,0,93)
   for(let h of [5.57,5.88,9.24,9.53])drum(a,b,h,.605,.107,brass,1,undefined,24)
   cable([a,b,9.26],[i*4.54,2.65,7.83],.62,.031,ore)
  }
  chunk(x,0,9.79,2.35,4.18,.41,marble)
  pennant(x,-2.1,9.84,4.56,1.05)
  ivy(x,-1.77,4.93,3.87,2.8)
  ivy(x,-2.13,9.81,2.02,2)
  for(let j=0;j<6;j++){
   const y=2.61
   slab(i*(5.06+j*.52),y,.36,.52,1.6,.85,rock)
  }
  const a=i*4.54
  drum(a,2.65,0,.37,7.87,wood,6,.3,10)
  for(let z of [.3,2.89,4.97,7.1,7.86])drum(a,2.65,z,.436,.097,brass,1)
  line([a,2.65,6.32],[a-i*1.22,2.65,7.86],.135,wood,6,8)
  pennant(a,2.09,7.77,2.43,.66)
  for(let j=0;j<19;j++){
   let q=i*(4.7+rand()*5),v=-1-rand()*8
   line([q,v,-.48],[q+.24,v,.17+rand()*.53],.56+rand()*.62,randomStone(),0,6,rand()*.54)
  }
  for(let j=0;j<14;j++){
   const z=j*.37+.12
   chunk(i*10.9,-1.6-j*.6,z,3.7,.59,.41)
  }
  for(let j=0;j<4;j++)cypress(i*(8.72+rand()*3),-2-rand()*6,1,4+rand() *7)
  // permanent shallow pad
  chunk(i*3,0,.17,1.04,1.78,.44,rock)
 }
 for(let j=0;j<3;j++)cable([-4.54,2.65,7.89-j*.16],[4.54,2.65,7.89-j*.16],.53+j*.18,.034,ore)
 for(let i=-7;i<=7;i++){
  const a=i/8
  line([i*.566,2.65,7.89-.53*(1-a*a)],[i*.566,2.65,7.57-.89*(1-a*a)],.012,brass,1,4)
 }
 return finish()
}
