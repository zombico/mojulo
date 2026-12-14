// North-facing rear elevations. Keep gate centres, paths, walls and the
// house footprints in the same coordinate system as the resident routes.
export function residentialRow(lots,kit){
 const {put,beam,block,shadow,pot,cube,paving}=kit;
 const cream=0xffdca4,wood=0x754332;
 const back=elevation(kit);
 // Continue the street west of the playable row.
 back(5.95,5.25,-10.94,3);
 put(17.82,1.72,-.002,24.2,2.67,.02,0x645667,cube,paving);
 for(let j=0;j<3;j++){
  const {left,right,gate,wall}=lots[j],w=right-left,x=(right+left)/2;
  back(x,w,wall,j);
  put(x,(wall+.31)/2,.002,w,-wall+.31,.028,[0x768444,0x606e3c,0x8a654e][j],cube,paving);
  for(const s of [-1,1]){
   put(gate+s*.844,.31,.86,.162,.16,1.72,wood);
   put(gate+s*.844,.31,1.74,.22,.24,.104,cream);
  }
  // Each yard has one open gate, folded back against the inside.
  const hinge=gate+(j===2?-.84:.84);
  for(let k=0;k<9;k++)put(hinge,.19-k*.164,.685,.079,.159,1.37,[0x974436,0x2c655a,0x595273][j]);
  beam([hinge+.06,.21,.17],[hinge+.06,-1.11,1.25],.077,wood);
  block(hinge,-.46,.093,1.54);
  for(let k=0;k<7;k++){
   if(j===0&&k>1)continue;
   const y=-.095-k*.62;
   put(gate+.078*Math.sin(k*3),y,.028,j===2?1.09:.88,.536,.044,j===2?0xc29470:0xa0877b,cube,paving);
  }
  const bx=gate+(j===2?1.63:-1.61);
  for(let k=0;k<2;k++){
   const u=bx+(j===2?1:-1)*k*.68;
   put(u,.84,.46,.54,.56,.86,k?0x294974:0x26544a);
   put(u,.84,.922,.61,.64,.116,k?0x336497:0x36765b);
   put(u,1.17,.84,.26,.06,.052,cream);
   block(u,.84,.54,.55);shadow(u,.84,1.41,1.23);
  }
  pot(left+.45,wall+1.56);
 }
}

// Author the rear facade once in local coordinates, facing into its garden.
// Reflect the north houses, including stair colliders and porch lights.
function elevation(kit,sign=1){
 const cream=0xffdca4,wood=0x754332,iron=0x372e41,slate=0x423852;
 const {cube,walls,lit}=kit;
 const orient=f=>(x,y,...args)=>f(x,y*sign,...args);
 const [put,post,bulb,block,light]=[kit.put,kit.post,kit.bulb,kit.block,kit.light].map(orient);
 const point=([x,y,z])=>[x,y*sign,z];
 const beam=(a,b,...args)=>kit.beam(point(a),point(b),...args);
 function sash(x,y,z,w,h,glow){
  put(x,y,z,w+.21,.15,h+.23,wood);
  put(x,y+.087,z,w+.12,.085,h+.15,cream);
  put(x,y+.14,z,w,.043,h,glow?0xffac55:0x65486c,cube,glow?lit:undefined);
  put(x,y+.17,z,.046,.052,h,iron);
  for(const k of [-.18,.25])put(x,y+.17,z+k*h,w,.06,.048,iron);
  put(x,y+.13,z-h/2-.09,w+.36,.37,.108,cream);
  put(x,y+.11,z+h/2+.14,w+.32,.23,.13,wood);
 }
 function back(x,w,y,i){
  const c=[0xa4472e,0x974433,0xc48854,0x8b4d42][i],trim=[0x245d5a,0x346469,0x822e30,0x494358][i];
  const h=[6.48,7.11,6.18,6.81][i],door=x+w*(i%2?.24:-.24);
  put(x,y-4.4,h/2,w-.085,8.8,h,c,cube,walls);
  block(x,y-4.4,w-.085,8.8);
  put(x,y,.39,w,.17,.78,0x856558);
  for(let j=0;j<26;j++)put(x,y-4.4,h+j*.086,w*(1-j/26),8.8,.09,c);
  for(const s of [-1,1]){
   put(x+s*w*.25,y-4.36,h+1.1,Math.hypot(w*.5,2.25)+.39,9.34,.17,slate).rotation.y=s*Math.atan2(2.25,w*.5);
   beam([x,y+.34,h+2.28],[x+s*(w*.5+.16),y+.34,h-.04],.145,cream);
   post(x+s*(w/2-.144),y+.136,h/2,.063,h,trim);
  }
  put(x,y+.084,h-.079,w,.28,.18,trim);
  put(x+w*.28,y-2.82,h+1.13,.52,.74,3.6,c,cube,walls);
  put(x+w*.28,y-2.82,h+2.89,.71,.9,.18,cream);
  sash(x,y,h+.73,.68,.85,i!==2);
  for(const s of [-1,1])sash(x+s*w*.219,y,h-1.59,Math.min(1.32,w*.22),1.68,s===1||i!==1);
  sash(2*x-door,y,1.97,Math.min(w*.28,1.83),1.52,true);
  put(door,y+.09,1.71,1.38,.19,2.58,cream);
  put(door,y+.21,1.66,1.19,.1,2.52,trim);
  put(door,y+.273,2.05,.82,.042,1.14,0xffb961,cube,lit);
  put(door,y+.3,2.05,.048,.04,1.17,trim);put(door,y+.3,2.05,.84,.042,.057,trim);
  bulb(door+.44,y+.32,1.39,.076,.074,.077,0xe5aa3a);
  put(door,y+.65,3.12,1.84,1.46,.15,trim).rotation.x=-.14*sign;
  for(let j=0;j<3;j++)put(door,y+.32+j*.31,.122*(3-j),1.56,.37,.244*(3-j),0xbd8053);
  block(door,y+.54,1.53,1.08);
  for(const s of [-1,1]){
   post(door+s*.77,y+.98,.57,.04,1.14,iron);
   beam([door+s*.77,y+.17,1.61],[door+s*.77,y+1.13,1.06],.068,iron);
  }
  light(door+(i%2?-1:1)*.94,y+.36,2.49,3.7);
  if(i===1){
   put(x,y+.57,3.78,w-.34,1.29,.21,wood);
   for(let j=0;j<21;j++)put(x+(j-10)*.21,y+1.17,4.32,.056,.075,.99,trim);
   put(x,y+1.17,4.85,w-.26,.15,.124,cream);
   for(const s of [-1,1])post(x+s*2.1,y+1.11,1.87,.087,3.74,wood);
  }
 }
 return back;
}

export function sharedGardens(gardens,rear,kit){
 const {put,post,beam,block,bulb,shadow,light,pot,cube,paving,lit,flowers,pumpkin}=kit;
 const wood=0x834331,cream=0xffdfaa,green=0x39756b,red=0xcb4036;
 const south=elevation(kit),north=elevation(kit,-1);
 for(const [i,g] of gardens.entries()){
  const w=g.right-g.left,x=g.left+w/2;
  south(x,w,g.south,[3,2,0][i]);
  north(x,w,-g.north,[2,1,3][i]);
  for(const side of [-1,1]){
   const y=side>0?g.north:g.south;
   put(x,(y+rear)/2,.001,w,Math.abs(y-rear),.028,
    (side>0?[0x758449,0x65793a,0xb68157]:[0x687639,0x798446,0x928145])[i],cube,paving);
   const door=x+w*.24*(side>0?[-1,1,1]:[1,-1,-1])[i];
   for(let j=0;j<4;j++)put(door+.12*Math.sin(j),y-side*(1.5+j*.7),.025,.96,.55,.046,0xb38b71,cube,paving);
   pot(x-.25,y-side*.8);
   for(let j=0;j<5;j++)flowers(g.left+.42,y-side*(1.5+j*.45));
  }
 }
 // Wash day. A pair of striped towels and little shirts.
 for(const x of [28.1,32.6])post(x,6.48,1.26,.065,2.52,wood);
 for(let j=0;j<10;j++){
  const peg=k=>[28.1+.45*k,6.48,2.49-.29*Math.sin(k*Math.PI/10)];
  beam(peg(j),peg(j+1),.026,cream);
  if(j%2)continue;
  const [x,y,z]=peg(j+1),c=[red,0xffb926,green,0x5585ac,cream][j/2];
  put(x,y,z-.54,.72,.059,1.06,c);
  if(j%4)put(x,y,z-.19,1.04,.067,.32,c);
  else for(const d of [.79,.94])put(x,y,z-d,.73,.076,.069,cream);
  for(const s of [-1,1])put(x+s*.26,y,z,.048,.108,.18,wood);
 }
 // Kitchen garden and pumpkins leave a clear landing strip along the cap.
 for(const x of [28.55,31.62,41.16,44.32]){
  const y=x<33?-5.23:-6.86;
  put(x,y,.18,1.46,3.64,.36,wood);put(x,y,.37,1.33,3.48,.06,0x52302a);
  block(x,y,1.46,3.64);
  for(let j=0;j<6;j++){
   const a=x+.32*(j%2?1:-1),b=y-1.38+j*.55;
   if(x>40)pumpkin(a,b,.4,.29+.09*(j%3));
   else for(let k=0;k<7;k++)bulb(a+.19*Math.sin(k),b+.19*Math.cos(k),.58,.18,.19,.22,k%2?0x65934b:0x94af55);
  }
 }
 // Tin tub with an inflatable rim, floating duck and a beach ball.
 shadow(36.66,4.14,5,5);
 post(36.66,4.14,.29,1.67,.53,0x318ab5);
 post(36.66,4.14,.56,1.55,.035,0x53ced5);
 block(36.66,4.14,2.95,2.95);
 for(let j=0;j<32;j++){
  const a=j*Math.PI/16;
  bulb(36.66+1.61*Math.cos(a),4.14+1.61*Math.sin(a),.56,.21,.21,.15,j%4<2?cream:0x4ebfd2);
 }
 bulb(36,4,.73,.32,.25,.19,0xffb617);bulb(36.22,4,.96,.17,.17,.18,0xffc525);
 bulb(36.4,4,.93,.12,.12,.055,red);
 for(const s of [-1,1])bulb(36.29,4+s*.15,1,.033,.033,.038,wood);
 bulb(37.39,4.6,.76,.31,.31,.31,red);post(37.39,4.6,.76,.316,.14,cream);
 // Outdoor supper under a drooping strand of lights.
 for(const x of [33.85,39.14])post(x,-5.94,1.68,.053,3.36,wood);
 for(let j=0;j<12;j++){
  const anchor=k=>[33.85+5.29*k/12,-5.94,3.36-.54*Math.sin(k*Math.PI/12)];
  beam(anchor(j),anchor(j+1),.025,wood);
  const [x,y,z]=anchor(j);put(x,y,z-.091,.108,.108,.18,0xffc46a,cube,lit);
 }
 for(const offset of [-1,0,1]){
  const y=-5.2+offset,h=offset?.47:.97;
  put(36.5,y,h,2.91,offset?.4:1.26,.13,offset?wood:cream);
  for(const s of [-1,1])post(36.5+s*1.2,y,h/2,.082,h,wood);
 }
 block(36.5,-5.2,2.91,2.4);
 for(const x of [35.61,36.5,37.39])for(const y of [-5.55,-4.85]){
  post(x,y,1.07,.236,.044,green);post(x,y,1.098,.199,.025,cream);
  bulb(x,y,1.17,.144,.113,.09,0xd88036);
 }
 // Terrace pergola with climbing roses.
 for(const x of [40.42,44.99])for(const y of [3.1,7.4]){
  post(x,y,1.53,.095,3.06,green);block(x,y,.19,.19);
  for(let j=0;j<19;j++){
   bulb(x+.15*Math.sin(j),y+.15*Math.cos(j),.21+j*.15,.19,.2,.18,0x446635);
   if(j%3===0)bulb(x+.25*Math.sin(j),y+.25*Math.cos(j),.21+j*.15,.136,.136,.136,red);
  }
 }
 for(const x of [40.42,44.99])put(x,5.25,3.07,.16,4.8,.18,green);
 for(let j=0;j<8;j++)put(42.7,3.02+j*.64,3.23,5.18,.124,.16,cream);
 light(42.7,5.25,2.65,4.3);
 for(const [x,y] of [[33.4,4.05],[33.4,5.66],[39.6,-5.64],[39.6,-4.06],[27.2,2.65]]){
  put(x,y,.81,.18,.18,1.62,green);put(x,y,1.64,.23,.23,.09,cream);
 }
}
