// Actor-local stance. The original hero preset and walk cycle stay available.
export function listeningStand(R, standOf) {
  const half=Math.abs(R.joints.hipL[0]-R.joints.hipR[0])/2;
  const base=standOf(R,{
    support:'both', stance:.94, stagger:.094, splayL:5, splayR:10,
    shift:{x:-.29*half,y:.002}, crouch:.014,
    pelvis:3, shoulders:-2.4, spine:{sideBend:['left',.074],twist:['right',.12]},
    neck:{yaw:2},head:{yaw:0,pitch:-1}
  });
  // Preserve the rig's arm spacing, then let the free side hang a little forward.
  return {...base,
    shL:{...base.shL,pitch:-4,yaw:base.shL.yaw+2.4},elbowL:11,
    shR:{...base.shR,pitch:-2,yaw:base.shR.yaw-2.2},elbowR:19,
    wristL:{...base.wristL,flex:3,twist:-5},
    wristR:{...base.wristR,flex:5,twist:8}};
}

// Ease in after the walk blend. The acting track keeps ownership of gestures.
export function settle(pose,elapsed,hipWidth,fade=1){
  if(elapsed<=0 || pose.support!=='both')return pose;
  const t=Math.min(1,elapsed/1.1), ease=t*t*(3-2*t)*fade*fade*(3-2*fade);
  const breath=ease*(1-Math.cos(elapsed*2*Math.PI/4.2))/2;
  const sway=ease*Math.sin(elapsed*2*Math.PI/6.3);
  const p={...pose,
    shift:{...pose.shift,x:(pose.shift?.x??0)+hipWidth*.032*sway},
    shoulders:(pose.shoulders??0)+.28*sway,
    spine:{...pose.spine,arch:(pose.spine?.arch??0)+.018*breath},
    neck:{...pose.neck,pitch:(pose.neck?.pitch??0)+.36*breath}};
  for(const side of ['L','R']){
    const key='fingers'+side;
    const hand=pose[key];
    const zero=hand && ['thumb','index','middle','ring','little'].every(d=>hand[d]===0);
    if(hand!=='relaxed' && !zero)continue;
    const curl=ease*(side==='L'?.85:1)+.06*sway;
    p[key]={thumb:4*curl,index:12*curl,middle:22*curl,ring:29*curl,little:34*curl};
  }
  return p;
}
