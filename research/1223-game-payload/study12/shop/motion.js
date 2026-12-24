function init(index, height=0) {
  return {index,x:0,y:0,z:height,vx:0,vy:0,vz:0,a:0,g:height<=0,
    phase:0,load:height>0?0.12:index?0.09:0.21,support:height>0?-1:0,
    look:0,impact:0,settle:1};
}

function tick(s,x,y) {
  const dt=1/60, tau=Math.PI*2, long=s.index===1;
  const norm=Math.hypot, clamp=(u,l,h)=>Math.max(l,Math.min(h,u));
  const wrap=d=>d-tau*Math.floor((d+Math.PI)/tau);
  const mag=norm(x,y), goal=5*Math.min(1,mag);
  const v=norm(s.vx,s.vy);
  if (mag) s.look=Math.atan2(x,y);
  const ux=mag?x/mag:0, uy=mag?y/mag:0;
  const faceBefore=s.a;

  if (!s.g) {
    s.z+=dt*(s.vz-9*dt);
    s.vz-=18*dt;
    s.a=wrap(s.a+clamp(wrap(s.look-s.a),-5*dt,5*dt));
    s.load=0.12+0.1*Math.min(1,-s.vz/7);
    if (s.z>0) return;
    s.impact=Math.min(1,-s.vz/7);
    s.z=s.vz=0;
    s.g=true;
    s.support=wrap(s.look-faceBefore)>0?1:0;
    s.phase=0.5*s.support;
    s.settle=0;
  }

  const cycle=s.phase*2%1;
  const pulse=Math.sin(tau*cycle);
  const direction=v>1e-8?Math.atan2(s.vx,s.vy):s.look;
  const error=wrap(s.look-direction);
  const turn=mag?Math.abs(error):0;
  let aim=s.look;
  if (!long) {
    // Short steps. Halt across the line of travel before pushing away.
    const along=s.vx*ux+s.vy*uy;
    const cross=s.vx*uy-s.vy*ux;
    if (!mag) {
      const k=v?Math.max(0,1-27*dt/v):0;
      s.vx*=k;
      s.vy*=k;
    } else {
      const left=clamp(-cross,-24*dt,24*dt);
      const push=(along<0?26:10.8)*(1+0.12*pulse)*(1-0.86*s.impact);
      const drive=clamp(goal-along,-24*dt,push*dt);
      // Limit resultant force when a step has two jobs.
      const k=Math.min(1,27*dt/(norm(left,drive)||1));
      s.vx+=(ux*drive+uy*left)*k;
      s.vy+=(uy*drive-ux*left)*k;
      if (norm(s.vx-ux*goal,s.vy-uy*goal)<1e-8) {
        s.vx=ux*goal;
        s.vy=uy*goal;
      }
    }
  } else {
    // Long steps. Bank into the new heading up to a square corner.
    // For a sharp return, run down the old momentum first.
    let speed,heading=direction;
    if (!mag) speed=Math.max(0,v-6.8*dt);
    else if (turn>1.85 && v>0.24) {
      speed=Math.max(0,v-14*dt);
    } else {
      const arc=12.5*dt/Math.max(v,0.22);
      heading=v<0.25?s.look:direction+clamp(error,-arc,arc);
      const push=17.6*(1+0.32*pulse)*(1-0.32*s.impact);
      speed=v+clamp(goal-v,-10*dt,push*dt);
      if (Math.abs(wrap(heading-s.look))<1e-8) heading=s.look;
      else aim=heading+clamp(wrap(s.look-heading),-0.49,0.49);
    }
    s.vx=speed*Math.sin(heading);
    s.vy=speed*Math.cos(heading);
  }

  const rate=long?8.2:15;
  s.a=wrap(s.a+clamp(wrap(aim-s.a),-rate*dt,rate*dt));
  const spin=Math.abs(wrap(s.a-faceBefore));
  const speed=norm(s.vx,s.vy);
  s.x+=s.vx*dt;
  s.y+=s.vy*dt;

  // Advance half a turn per transfer. Replant during pivots, even at rest.
  const stride=long?0.98:0.78;
  if (speed>1e-8 || spin>1e-8) {
    const step=Math.max(speed/stride,spin/dt/1.24,
      Math.min(long?2.6:3.5,Math.sqrt(speed)*3.1));
    s.phase=(s.phase+0.5*step*dt)%1;
    s.support=Math.floor(s.phase*2);
    s.settle=0;
  } else if (s.settle<1) {
    // Finish bringing in the trailing foot.
    const advance=1-s.settle<0.100001?1-s.settle:0.1;
    s.phase=(s.phase+0.5*advance*(1-cycle)/(1-s.settle))%1;
    s.settle+=advance;
    if (s.settle>=1) s.phase=(Math.round(s.phase*2)%2)*0.5;
    s.support=Math.floor(s.phase*2);
  }

  const effort=Math.min(1,speed/3);
  const bend=Math.min(1,spin/(rate*dt));
  const brake=clamp((v-speed)*60/22,0,1);
  const stance=long
    ?0.09+effort*(0.10+0.095*Math.sin(tau*s.phase*2))+0.18*bend+0.13*brake
    :0.21+effort*(0.11+0.06*Math.sin(tau*s.phase*2))+0.12*bend+0.29*brake;
  const target=Math.min(1,stance+s.impact*(long?0.49:0.86));
  s.load+=clamp(target-s.load,-0.055,0.13);
  s.impact=Math.max(0,s.impact-dt/(long?0.20:0.38));
}
