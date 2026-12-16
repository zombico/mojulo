// Cosmetic loose matter. Bake a short trajectory once when the pulse starts.
// Rupa's Vayo field chooses open launch directions. Afterwards gravity, drag,
// wind and normal restitution govern the chips, independent of display rate.
export function solveLooseDebris(E, points, kind, matter, boxes=[], seed=0) {
  if (E.medium==='water') return [];
  const lift=kind==='lift', hz=60, seconds=lift?2.5:1.8;
  const random=i=>{const x=Math.sin(i*72.71+seed*4.37)*57317;return x-Math.floor(x)};
  const nearby=boxes.filter(b=>b?.min&&b.max&&E.at.every((v,k)=>b.min[k]<v+6&&b.max[k]>v-6)
    &&b.max[2]>E.floor+.005&&!E.o.every((v,k)=>v>b.min[k]&&v<b.max[k]));
  const rays=points({flow:'debris',glyph:'spark',count:lift?24:30,life:1,size:.06,v:4.1,drag:0},E,0,false);
  const tracks=[];
  for(const [i,ray] of rays.entries()){
    const radius=(.043+.096*random(i+1))*(lift?1:.85);
    const mass=4*Math.PI/3*radius**3*matter.density;
    const drag=.5*E.density*Math.PI*radius**2/mass;
    const v=ray.v.slice(),len=Math.hypot(v[0],v[1])||1;
    const p=E.at.slice(),r=lift?.94+.87*random(i+31):.06;
    p[0]+=v[0]/len*r;p[1]+=v[1]/len*r;
    p[2]=lift?E.floor+radius:E.at[2]+.76;
    if(nearby.some(b=>p.every((x,k)=>x>b.min[k]-radius&&x<b.max[k]+radius)))continue;
    if(lift){
      v[0]*=.086;v[1]*=.086;
      v[2]=1.8+random(i+12)*2.45;
    } else {
      v[2]*=1.12;
      v[0]*=1.17;v[1]*=1.17;
    }
    const start=random(i+74)*(lift?.37:.055),samples=[];
    let angle=random(i+15)*6.28,spin=(random(i+16)-.5)*(lift?10:31),rest=false;
    for(let frame=0;frame<=seconds*hz;frame++){
      samples.push(...p,angle);
      if(rest)break;
      const t=frame/hz;
      const air=[E.wind[0]-v[0],E.wind[1]-v[1],-v[2]];
      const resistance=drag*Math.hypot(...air);
      // The rising column holds the stones briefly, then releases them.
      const support=lift?Math.min(1,Math.max(0,(.87-t)*5)):0;
      v[2]+=(-E.g+support*(E.g-2.4*v[2]))/hz;
      for(let k=0;k<3;k++){
        v[k]+=air[k]*resistance/hz;
        const before=p[k];
        p[k]+=v[k]/hz;
        for(const b of nearby){
          if(!p.every((x,j)=>j===k||x>b.min[j]-radius&&x<b.max[j]+radius))continue;
          const wall=v[k]>0?b.min[k]-radius:b.max[k]+radius;
          if((before-wall)*v[k]<=0&&(p[k]-wall)*v[k]>0){
            p[k]=wall;v[k]*=-matter.bounce;spin*=.69;break;
          }
        }
      }
      if(p[2]<=E.floor+radius){
        p[2]=E.floor+radius;
        v[2]=Math.abs(v[2])*matter.bounce;
        v[0]*=.62;v[1]*=.62;spin*=.52;
        if(v[2]<.2&&Math.hypot(v[0],v[1])<.16)rest=true;
      }
      angle+=spin/hz;
    }
    tracks.push({start,seconds,hz,radius,samples:Float32Array.from(samples)});
  }
  return tracks;
}

export function sampleLooseDebris(track,age){
  const {start,seconds,hz,samples:s,radius}=track,t=age-start;
  if(t<0||t>=seconds)return null;
  const f=Math.min(t*hz,s.length/4-1),i=Math.floor(f)*4,j=Math.min(s.length-4,i+4);
  const value=k=>s[i+k]+(s[j+k]-s[i+k])*(f-i/4);
  return {x:value(0),y:value(1),z:value(2),angle:value(3),
    size:radius*Math.min(1,t*24,(seconds-t)*4)};
}
