// North-facing rear elevations. Keep gate centres, paths, walls and the
// house footprints in the same coordinate system as the resident routes.
export function residentialRow(lots,{put,post,beam,bulb,block,shadow,light,pot,cube,walls,lit,paving}){
 const cream=0xffdca4,wood=0x754332,iron=0x372e41,slate=0x423852;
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
  put(door,y+.65,3.12,1.84,1.46,.15,trim).rotation.x=-.14;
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
 // Extra houses continue the street past the ends of the playable row.
 back(5.95,5.25,-10.94,3);back(29.82,5.24,-10.66,3);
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
