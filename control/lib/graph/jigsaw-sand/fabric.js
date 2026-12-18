// A continuous frame at rest coordinate y (mm). Adjacent panels share
// their width axis. Integrate the smoothstep tangent across a hinge, then
// rotate the thickness and normal with its normalized local frame.
export function fabricFrame(rows,i,y,curve,localX=0,localZ=0){
 const f=rows[i];
 if(!curve)return f;
 const [panel,length,width]=curve;
 // Transport the already bent section across the cape. Rotating the
 // section about its own centre keeps its width and the pleat thickness.
 const bent=longitudinal();
 if(!f.wind)return bent;
 const [sway,twist,pressure,phase]=f.wind;
 const u=Math.min(1,Math.max(0,.19-y/length));
 if(!u)return bent;
 const w=u*u*(3-2*u),wave=3*phase-8*u;
 const drift=w*(sway+pressure*.48*Math.sin(wave));
 const angle=w*(twist+.14*Math.sin(wave+.8));
 const roll=w*(.00032*sway+.055*Math.sin(wave-.6));
 const lift=w*(pressure*.46+.095*Math.abs(sway)+.12*length*Math.abs(roll));
 const aft=-w*(pressure*(1+.28*Math.cos(wave))+.15*length*Math.abs(twist));
 const c=Math.cos(angle),s=Math.sin(angle),r=Math.cos(roll),q=Math.sin(roll);
 // A pressure wave passes across the pleats. Carry normals along
 // the crosswise slope without rotating grains about the belt.
 const ripple=wave+localX*15/length;
 const bow=-w*pressure*(.78+.59*Math.cos(ripple));
 const slope=w*pressure*.59*15/length*Math.sin(ripple);
 const inv=1/Math.hypot(1,slope);
 const m=bent.m.slice(),t=bent.t.slice();
 for(let i=0;i<3;i++){
  const j=i*3,x=m[j],v=m[j+1],z=m[j+2],across=c*x-s*z;
  m[j]=r*across+q*v;
  m[j+1]=r*v-q*across;
  m[j+2]=s*x+c*z;
  const X=m[j],Z=m[j+2];
  m[j]=(X+slope*Z)*inv;m[j+2]=(Z-slope*X)*inv;
  t[i]+=drift*x+lift*v+aft*z+(v-m[j+1])*y+Z*bow+(X-m[j])*localX+(Z-m[j+2])*localZ;
 }
 return {m,t};
 function longitudinal(){
 const high=y>length*(1-panel)/3;
 if((high&&panel===0)||(!high&&panel===2))return f;
 const seam=length*((high?1.5:0.5)-panel)/3;
 const h=width*length,d=Math.abs(y-seam);
 if(d>=h)return f;
 const other=rows[i+(high?-1:1)];
 const u=.5*(1-d/h),w=u*u*(3-2*u),shift=h*u**3*(2-u)*(high?-1:1);
 const m=f.m.slice(),t=f.t.slice();
 for(let k=0;k<9;k+=3)for(const j of [k+1,k+2])m[j]+=(other.m[j]-m[j])*w;
 const norm=Math.hypot(m[1],m[4],m[7]);
 for(let k=0;k<3;k++){
  const j=k*3+1;
  m[j]/=norm;m[j+1]/=norm;
  t[k]+=(f.m[j]-other.m[j])*shift+(f.m[j]-m[j])*y;
 }
 return {m,t};
 }
}
