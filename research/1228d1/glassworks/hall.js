// Types 0 limestone, 1 water, 2 bronze, 3 kiln, 4 oxidized metal, 5 glass, 6 timber,
// 7 cold lamps, 8 warm windows, 9 reactor body, 10 diagnostics.
const rock=0xb5a38d,ox=0x417676,bronze=0xba7940,iron=0x403e3f,oak=0x865337
const polar=(a,r,z)=>[cos(a)*r,sin(a)*r,z]
const stone=()=>[0xb9a68c,0x796e62,0xa89c91,0x99856d,0x8a8274][floor(rand()*5)]
function arcade(o,x,y,z,r,w,d){
 const pt=(a,k,s)=>add(add(add(o,x,cos(a)*k),Z,z+sin(a)*k),y,s)
 for(let i=0;i<23;i++){
  const a=PI*(i+.009)/23,b=PI*(i+.991)/23
  const h=r-(i===11?.172:0),s=r+w,c=stone()
  for(const j of [-1,1]){
   const t=d*.5*j
   face(pt(a,h,t),pt(b,h,t),pt(b,s,t),pt(a,s,t),c,0)
   const k=j===1?a:b
   face(pt(k,h,t),pt(k,s,t),pt(k,s,-t),pt(k,h,-t),c,0)
   line(pt(a,r+.063,t),pt(b,r+.063,t),.035,bronze,2,5)
  }
  face(pt(a,h,-d*.5),pt(a,h,d*.5),pt(b,h,d*.5),pt(b,h,-d*.5),c,0)
 }
}
function hall(){
 verts=[];seed=929
 // First two triangles are excluded from the reflected view.
 face([-22,-22,basinZ],[22,-22,basinZ],[22,22,basinZ],[-22,22,basinZ],0x234456,1)
 for(const s of [-1,1]){
  for(let j=-8;j<=8;j++)for(let i=0;i<2;i++)bevel(s*(4.19+1.46*i),j*1.36,.056,1.45,1.35,.368,stone(),0,.021)
  for(let j=0;j<4;j++)for(let i=-3;i<=3;i++)bevel(i*1.24,s*(6.93+1.26*j),.06,1.23,1.25,.36,stone(),0)
  for(const y of [-7.5,-2.5,2.5,7.5]){
   const x=s*4.32
   bevel(x,y,.55,1.31,1.31,.65,stone(),0,.066)
   profile(x,y,[[.674,.83],[.64,1.05],[.49,1.17],[.432,1.36],[.388,5.11],[.572,5.32],[.583,5.52]],rock,0,86)
   for(const h of [1.034,1.32,4.95,5.31])drum(x,y,h,h===1.32?.515:.603,.088,bronze,2,undefined,24)
   for(let i=0;i<10;i++){
    const a=T*i/10;line(add([x,y,0],polar(a,.432,1.35)),add([x,y,0],polar(a,.395,4.99)),.055,rock,0,6)
   }
   bevel(x,y,5.59,1.46,1.53,.26,stone(),0)
   if(y<7)arcade([x,y+2.5,0],Y,X,5.61,1.85,.61,1.18)
   if(s>0)arcade([0,y,0],X,Y,5.63,3.51,.67,1.15)
   const q=x-s*.85
   line([q,y,5.7],[q,y,3.36],.027,bronze,2,6)
   for(let z of [3.27,3.89])drum(q,y,z,.218,.107,bronze,2,.15)
   drum(q,y,3.36,.147,.54,0xffb35b,3)
   for(let k of [-1,1])line([q+k*.161,y,3.37],[q+k*.161,y,3.93],.017,iron,4,5)
   if(y<7)cable([x,y,5.7],[x,y+5,5.7],.86,.036,iron)
  }
  for(let j=-7;j<=7;j++){
   const y=j*1.24
   bevel(s*5.33,y,1.96,.32,1.23,3.6,rand()>.53?ox:bronze,4)
   for(let h of [.39,1.72,3.59])bevel(s*5.15,y,h,.081,1.24,.068,gold,2)
   bevel(s*5.47,y,6.58,.2,1.21,5.44,j%3?0x96d6df:0xffba57,j%3?7:8)
   for(let i=0;i<2;i++)bevel(s*5.21,y+.62*i,6.59,.12,.067,5.56,iron,4)
  }
  for(let k=0;k<10;k++)line([s*5.2,-9.4,3.98+k*.56],[s*5.2,9.4,3.98+k*.56],.046,iron,4,6)
  for(let h of [1,1.45,3.09,8.6]){
   const x=s*4.93
   line([x,-9.4,h],[x,9.4,h],.168,bronze,2,16)
   for(let i=-6;i<=6;i++)line([x,i*1.52,h],[x,i*1.52+.127,h],.224,ox,4,12)
  }
  for(let j=-9;j<=9;j++)if(abs(j)>1){
   const y=j*.94,x=s*3.48
   drum(x,y,.25,.045,1.01,bronze,2,undefined,8)
   for(let h of [.74,1.25])line([x,y,h],[x,y-Math.sign(j)*.95,h],.032,bronze,2,6)
  }
  for(let k=-4;k<=4;k++){
   const x=k*1.28,y=s*9.05
   for(let j=0;j<10;j++)box(x,y,j*.926+.44,1.273,.35,.915,stone(),0)
   if(k%2===0)bevel(x,y-s*.23,4.61,.22,.36,9.32,iron,4)
  }
  const rear=[0,s*8.61,4.71]
  line(rear,add(rear,Y,s*.08),3.57,ox,7,72)
  for(let r of [.57,.75,1.66,1.76,2.66,3.31,3.46,3.72])ring(add(rear,Y,-s*.136),X,Z,r,r>3.4?.145:.079,r===3.46?bronze:iron,2,64)
  for(let i=0;i<36;i++){
   const a=i*T/36
   const radial=r=>add(add(rear,Y,-s*.18),[cos(a),0,sin(a)],r)
   line(radial(i%3?.72:0),radial(3.4),i%3?.03:.107,iron,4,5)
   line(radial(2.73),radial(3.21),.088,gold,2,5)
   if(i%3===0)ring(radial(2.23),X,Z,.465,.061,bronze,2,20)
  }
  // overhead walks, tied cables and wood
  for(let h of [1.29,1.71,2.23])line([-6,s*7.25,h],[6,s*7.25,h],.071,bronze,2)
  for(let j=-7;j<=7;j++)drum(j*.79,s*7.25,.33,.058,1.93,ox,4,undefined,8)
  for(let j=-3;j<=3;j++){
   const a=j*2.86
   cable([-4.24,a,7.09],[4.24,a,7.09],1.41+.67*rand(),.022,bronze)
   bevel(j*1.4,s*4.78,9.51,.15,9.59,.24,oak,6)
  }
 }
 canopy()
 box(0,0,9.93,14,20,.44,0x3b3b42,4)
 profile(0,0,[[2.09,0],[2.02,.23],[1.99,.31],[1.79,.48],[1.73,.557],[.85,.56]],rock,0,211)
 profile(0,0,[[1.62,.54],[1.38,.62],[1.25,.72],[1.34,.83],[1.34,1.06],[.04,1.09]],ox,4,161)
 drum(0,0,1.086,1.31,.014,iron,4,undefined,68)
 for(let [r,h,w] of [[2,.26,.058],[1.815,.49,.043],[1.31,.76,.073],[1.34,1.055,.081],[1.07,1.31,.067]])ring([0,0,h],X,Y,r,w,bronze,2,70)
 for(let j=0;j<48;j++){
  const a=T*j/48
  line(polar(a,1.28,.64),polar(a,1.26,1.25),.05,bronze,2,6)
  if(j%2===0)line(polar(a,1.26,1.22),polar(a,1.05,1.37),.062,bronze,2,7)
  line(polar(a,1.338,.834),polar(a,1.338,.977),.026,ice,7,5)
 }
 for(let j=0;j<8;j++){
  const a=T*j/8
  cable(polar(a,1.38,1.03),polar(a,2.68,-.057),.155,.085,bronze)
  cable(polar(a,1.72,5.62),polar(a,3.88,7.46),.32,.027,iron)
 }
 for(let h of [5.55,5.79,5.87])ring([0,0,h],X,Y,1.72,.063,bronze,2,48)
 for(let j=0;j<28;j++){
  const a=T*j/28
  line(polar(a,1.72,5.41),polar(a,1.72,5.95),.034,bronze,2,6)
 }
 addShutters()
 return new Float32Array(verts)
}
