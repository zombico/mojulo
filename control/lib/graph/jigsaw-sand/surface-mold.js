// Sections are [y, half width, half depth, forward offset] in mm.
// arc is the half-angle in radians. The caller supplies the grain sink.
export function sweepMold(grain,rows,{arc=Math.PI,steel=false}={}){
 if(!Number.isFinite(arc)||arc<=0||arc>Math.PI||rows.length<2||
    rows.some((r,i)=>r.length!==4||!r.every(Number.isFinite)||r[1]<=0||r[2]<=0||(i&&r[0]<=rows[i-1][0])))
  throw new RangeError('Expected ascending mold sections with positive radii and a valid arc');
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

// Resize a packed mold once, before caching. Normals use inverse transpose.
// Shared input bytes, pigments and material tags remain untouched.
export function fitBlock(source,scale){
 if(scale.length!==3||!scale.every(v=>Number.isFinite(v)&&v>0)||source.length%16)
  throw new RangeError('Invalid packed mold or scale');
 if(scale.every(v=>v===1))return source;
 const data=Buffer.from(source),radius=Math.max(...scale);
 for(let i=0;i<data.length;i+=16){
  const normal=scale.map((v,j)=>data.readInt8(i+12+j)/v);
  const length=Math.hypot(...normal)||1;
  for(let j=0;j<3;j++){
   const k=i+2*j;
   data.writeInt16LE(Math.round(data.readInt16LE(k)*scale[j]),k);
   data.writeInt8(Math.round(127*normal[j]/length),i+12+j);
  }
  data.writeUInt8(Math.max(1,Math.round(data[i+9]*radius)),i+9);
 }
 return data;
}
