// Arming garment in joint-local millimetres. Each section is [height, half width,
// half depth, forward offset]. The profile, rather than the plate, owns the pivot.
export const frame = {
 shoulder: [328,495,0], hip: [149,-38,0], neck: [0,548,36],
 upper: 355, lower: 296, thigh: 468, shin: 440,
};
export function garment({upper:u,lower:l,thigh:t,shin:h,shoulder:[x,y],hip:[a]}){
 return {
  pelvis:[[-165,90,90,0],[-112,a+72,147,-10],[-45,a+96,162,-14],[44,209,145,0],[121,185,138,0]],
  ribs:[[-44,180,132,0],[72,189,143,0],[170,206,147,4],[311,257,170,16],[400,276,179,15],[y, x-39,145,0],[y+54,209,122,0],[y+104,108,100,12],[649,87,84,25]],
  coif:[[-20,81,82,0],[81,96,101,21],[133,106,113,40],[230,117,134,28],[286,100,117,20],[320,62,78,20],[333,2,3,20]],
  bicep:[[-u-51,14,19,0],[-u,72,78,0],[-u+91,81,92,5],[-154,89,99,0],[-72,108,116,0],[5,111,114,0],[77,69,73,0],[97,6,7,0]],
  radius:[[-l-21,49,51,0],[-l+30,51,53,0],[-119,72,76,0],[-61,77,81,0],[21,65,67,0],[56,8,9,0]],
  cuisse:[[-t-50,31,36,0],[-t,84,90,0],[-t+107,96,107,5],[-172,121,135,0],[-43,132,143,-8],[48,107,119,0],[97,39,49,0]],
  tibia:[[-h-31,54,64,0],[-h+45,58,67,0],[-184,88,99,-12],[-95,88,94,-7],[0,78,85,0],[50,33,36,0]],
 };
}
// Sweep closed mail or an open steel sector. Sloping normals follow the profile.
export function forge(grain,flush,body=frame){
 const out={};
 function sweep(rows,arc=Math.PI,steel=false){
  const step=steel?4:7,cols=Math.ceil(2*arc*Math.max(...rows.map(r=>r[1]))/step);
  let ring=0;
  for(let i=1;i<rows.length;i++){
   const [y,w,d,z]=rows[i-1],[Y,W,D,Z]=rows[i];
   const count=Math.ceil(Math.hypot(Y-y,W-w,D-d,Z-z)/step);
   for(let j=0;j<count;j++,ring++){
    const f=j/count,r=w+(W-w)*f,q=d+(D-d)*f;
    for(let k=0;k<=cols;k++){
     const angle=arc*(2*k/cols-1),s=Math.sin(angle),c=Math.cos(angle);
     const nx=s/r,nz=c/q,ny=-(nx*(W-w)*s+nz*((D-d)*c+Z-z))/(Y-y);
     const len=Math.hypot(nx,ny,nz),n=[nx/len,ny/len,nz/len];
     const open=arc<Math.PI;
     const rim=steel&&(ring===1||(open&&(k===1||k===cols-1)));
     const stud=steel&&ring===5&&(k===6||k===cols-6||k===Math.round(cols/2));
     // Raised medial spine, hammered surface and a bright turned edge.
     const ridge=Math.exp(-Math.abs(angle)*13);
     const hammer=Math.sin(28*angle+ring*.31)*Math.cos(.68*ring+3*angle);
     const etch=ring===4||ring===8?0.52:1;
     const gild=steel&&ring>4&&ring<8&&Math.cos(42*angle+ring*1.5)>.58;
     const v=steel?(116+25*Math.cos(angle*6)+30*hammer+50*ridge+52*(ring===2))*etch:45+((k+(ring>>1))%3===0?43:0)+11*(ring%2);
     const p=[r*s,y+(Y-y)*f,z+(Z-z)*f+q*c];
     if(steel){
      p[1]-=(open?23:12)*c*c;
      p[2]+=13*ridge+hammer*1.6;
      n[0]+=.42*Math.sign(angle)*ridge+.09*hammer;
      n[1]+=.13*hammer+(ring===2?.32:0);
      const scale=Math.hypot(...n);
      for(let b=0;b<3;b++)n[b]/=scale;
     }
     const gold=rim||stud||gild;
     grain(p,n,gold?[176,132,68]:[v,v+2,v+5],stud?9:step*1.14,gold?1:steel?0:5);
    }
   }
  }
 }
 const sections=garment(body);
 for(const [id,rows] of Object.entries(sections)){sweep(rows);out[id]=flush()}
 // Three overlapping lames per hip, curving around the outer quadriceps.
 const width=sections.cuisse[4][1];
 for(let i=0;i<3;i++){
  const y=-252+68*i,r=width-12+6*i;
  sweep([[y,r+14,172,19],[y+8,r+14,172,19],[y+17,r+9,166,19],[y+83,r,151,15]],1.34,true);
 }
 out.tasset=flush();
 const waist=sections.ribs[1][1];
 for(let i=0;i<3;i++){
  const y=21+42*i,r=waist+76-i*10;
  sweep([[y,r,203,0],[y+11,r,203,0],[y+56,r-14,187,0]],Math.PI,true);
 }
 out.fauld=flush();
 sweep([[485,219,171,16],[513,182,158,19],[566,146,135,23],[581,153,141,23]],Math.PI,true);
 out.gorget=flush();
 return out;
}
