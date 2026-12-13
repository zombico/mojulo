// Additive posing for the orbital suits. The simulation owns trajectory,
// facing, dash duration and contact. State belongs to the displayed rig.
export function strideSample(s, e, now, comet) {
  const y=e.transform.pos[1], ground=!!e.grounded, vz=e.vel?.[2] || 0;
  const dt=now-s.time;
  if (!(dt>=0 && dt<.25) || Math.abs(y-s.y)>2) {
    Object.assign(s,{time:now,y,ground,vz,balance:0,fade:0,speed:0,dir:0,run:0,impact:0,
      start:-10,stop:-10,turn:-10,land:-10,lift:now-.2});
  } else if (dt>0) {
    s.fade=1-Math.exp(-dt*16);
    // Side-map travel is written straight to the transform, not vel[1].
    const v=(y-s.y)/dt, speed=Math.abs(v), dir=speed>.2?Math.sign(v):0;
    if (!ground && s.ground) s.lift=now;
    if (ground && !s.ground) {
      s.land=now;
      s.impact=Math.min(1,Math.max(0,-s.vz/11));
    }
    if (ground && s.ground && !e.dashT) {
      if (s.speed<.2 && speed>=.2) s.start=now;
      if (s.speed>3 && speed<3) s.stop=now;
      if (dir && s.dir && dir!==s.dir) s.turn=now;
    }
    s.run+=(Math.min(1,speed/5.5)-s.run)*(1-Math.exp(-dt*20));
    Object.assign(s,{time:now,y,ground,vz,speed,dir:dir||s.dir});
  } else s.fade=0;
  const pulse=(t,d)=>now>=t && now<t+d ? Math.sin(Math.PI*(now-t)/d) : 0;
  const dash=e.dashT>0 && e.dashLen>0 ? Math.sin(Math.PI*e.dashT/e.dashLen) : 0;
  const air=ground?0:Math.min(1,(now-s.lift)*8)*(1-dash);
  const rise=Math.max(0,Math.min(1,vz/8)), fall=Math.max(0,Math.min(1,-vz/10));
  const apex=air*(1-Math.max(rise,fall));
  const reach=air*(1-.78*fall*fall);
  const contact=ground && !e.dashT ? 1 : 0;
  const land=contact*s.impact*pulse(s.land,comet? .16:.22);
  const push=contact*pulse(s.start,.16), brake=contact*pulse(s.stop,.18);
  const turn=contact*pulse(s.turn,.16), run=contact*s.run, idle=contact*(1-s.run);
  const breath=Math.sin(now*(comet?3.3:2.6)), beat=Math.sin(2*Math.PI*(e.gaitPhase||0));
  const lean=idle*(comet?-.10:-.035)+.025*breath*idle-run*(comet? .21:.065)
    -.19*push+.26*brake-.10*turn-.21*land+dash*(comet?-.06:.16)-air*(comet? .17:.08);
  const sink=(comet? .065:.105)*land+.05*turn+.044*brake+.026*push+idle*(comet? .008:.024)*(1+.45*breath);
  return {lean,sink,turn,land,run,air,dash,brake,
    pitch:-lean*.74+dash*.33+air*(.16*rise-.17*fall),
    arms:[1,-1].map(side=>{
      const right=side===1;
      const swing=side*beat*run;
      const shoulder=(comet?-.32*run-.29*swing:-.06*run+.13*swing)
        +idle*(comet?-.12+.06*side:right? .23:-.14)
        +reach*(right?(comet?-1.47:-.72):.30+.46*rise)
        +dash*(right?(comet?-.62:1.15):comet?-.55:.12)
        +side*(.29*turn+.16*brake)-land*(right? .46:.12);
      const elbow=(comet?-.32*run:.17*run)+idle*(comet? .12:right? .53:.18)
        -reach*(right?(comet? .88:.35):.48)-dash*(comet? .42:.13);
      return {shoulder,elbow};
    }),
    legs:[{hip:air*(comet?-.50:.12)+.48*fall*air,knee:-apex*(comet? .24:.85),toe:comet?-.38*reach:0},
      {hip:apex*(comet? .14:.42)-fall*air*.38,knee:apex*(comet? .34:-.22),toe:-.15*air}]};
}

export function mountStride(THREE,sample,action,world) {
  const spans=(world.camera.rule.zones || []).flatMap(zone=>zone.deck?.spans || []);
  const Y=new THREE.Vector3(0,1,0);
  const states=new WeakMap(), rot=new THREE.Matrix4(), back=new THREE.Matrix4();
  const point=new THREE.Vector3(), R=new THREE.Vector3(1,0,0), Z=new THREE.Vector3(0,0,1);
  function prepare(rig) {
    const all=[], joints={};
    rig.fig.bones.forEach(({id,head},i)=>{
      const mesh=rig.boneMeshes[i];
      if (!mesh) return;
      const joint={id,mesh,head};
      joints[id]=joint; all.push(joint);
    });
    const select=re=>all.filter(b=>re.test(b.id));
    const arms=['R','L'].map(side=>{
      const chain=all.filter(b=>b.id.endsWith(side) && /^(upperArm|foreArm|elbowFold|hand|thumb|index|middle|ring|little|buster)/.test(b.id));
      return {chain,lower:chain.filter(b=>!b.id.startsWith('upperArm'))};
    });
    const legs=['R','L'].map(side=>{
      const chain=all.filter(b=>b.id.endsWith(side) && /^(thigh|hipFold|kneeFold|shank|foot|toes)/.test(b.id));
      const group=re=>chain.filter(b=>re.test(b.id));
      return {chain,foot:group(/^(foot|toes)/),lower:group(/^(shank|kneeFold|foot|toes)/),
        upper:group(/^(thigh|hipFold)/),shin:group(/^(shank|kneeFold)/)};
    });
    return {joints,arms,legs,head:select(/^(neck|head)$/),core:select(/^(?!pelvis|thigh|hipFold|kneeFold|shank|foot|toes)/),
      body:select(/^(?!thigh|hipFold|kneeFold|shank|foot|toes)/),clock:{}};
  }
  function pivot(b) { return point.fromArray(b.head).applyMatrix4(b.mesh.matrix); }
  function apply(list,m) {
    for (const b of list) { b.mesh.matrix.premultiply(m); b.mesh.matrixWorldNeedsUpdate=true; }
  }
  function bend(list,b,angle,axis=R) {
    if (!b || Math.abs(angle)<1e-5) return;
    const p=pivot(b);
    apply(list,rot.makeRotationAxis(axis,angle).setPosition(p).multiply(back.makeTranslation(-p.x,-p.y,-p.z)));
  }
  // Aim the support wrist just below the raised forearm. Solve two links
  // in the plane of the shoulder, target and a downward elbow pole.
  function brace(s,j,amount) {
    if (!j.foreArmR || !j.upperArmL || !j.foreArmL || !j.handL) return;
    const shoulder=pivot(j.upperArmL).clone(), elbow=pivot(j.foreArmL).clone();
    const hand=pivot(j.handL).clone(), target=pivot(j.foreArmR).clone();
    target.x-=.08; target.y+=.045; target.z-=.09;
    const u=shoulder.distanceTo(elbow), v=elbow.distanceTo(hand);
    const axis=target.clone().sub(shoulder);
    if (Math.min(u,v,axis.length())<.001) return;
    const d=Math.max(Math.abs(u-v)+.001,Math.min(axis.length(),u+v-.001));
    axis.normalize();
    const pole=new THREE.Vector3(-.32,0,-1);
    pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    const along=(d*d+u*u-v*v)/(2*d);
    const joint=shoulder.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
    function aim(chain,from,to,end) {
      const q=new THREE.Quaternion().setFromUnitVectors(to.sub(from).normalize(),end.sub(from).normalize());
      const turn=new THREE.Quaternion().slerp(q,amount);
      apply(chain,rot.makeRotationFromQuaternion(turn).setPosition(from).multiply(back.makeTranslation(-from.x,-from.y,-from.z)));
    }
    aim(s.arms[1].chain,shoulder,elbow,joint);
    aim(s.arms[1].lower,pivot(j.foreArmL).clone(),pivot(j.handL).clone(),target);
  }
  return (e,rig,time,feedback)=>{
    if (!rig.fig.hipSkin) return;
    if (!states.has(rig)) states.set(rig,prepare(rig));
    const s=states.get(rig), j=s.joints;
    const p=sample(s.clock,e,time,!e.rule.buster);
    if (e.tumble || e.crush?.on || e.locomotion==='hurt' || e.flinchT>0 ||
        e.locomotion==='jump_air' || (e.saberOut && !e.mvMove)) return;
    action(p,s.clock,e,time,world,spans);
    if (feedback) {
      const k=feedback.brace;
      if (e.grounded) p.sink+=.045*k;
      p.lean+=.135*k;
      p.pitch-=.08*k;
      if (feedback.blade) {
        p.arms[0].elbow+=.24*k;
        p.arms[1].shoulder-=.22*k;
      }
    }
    for (const [i,side] of ['R','L'].entries()) {
      const arm=s.arms[i], leg=s.legs[i], a=p.arms[i], l=p.legs[i];
      bend(arm.lower,j['foreArm'+side],a.elbow);
      bend(arm.chain,j['upperArm'+side],a.shoulder);
      if (p.spread) bend(arm.chain,j['upperArm'+side],(i?1:-1)*p.spread,Y);
      if (p.air) {
        bend(leg.foot,j['foot'+side],l.toe);
        bend(leg.lower,j['shank'+side],l.knee);
        bend(leg.chain,j['thigh'+side],l.hip);
      }
      if (p.sink>1e-5) {
        // Two-link solve in the side plane, preserving the animated ankle.
        const h=j['thigh'+side], k=j['shank'+side], f=j['foot'+side];
        if (!h || !k || !f) continue;
        const {y:hy,z:hz}=pivot(h), {y:ky,z:kz}=pivot(k), {y:fy,z:fz}=pivot(f);
        const u=Math.hypot(ky-hy,kz-hz), v=Math.hypot(ky-fy,kz-fz);
        const dz=hz-p.sink-fz, dy=fy-hy, d=Math.hypot(dz,dy);
        if (d<.001 || u<.001 || v<.001) continue;
        const acos=x=>Math.acos(Math.max(-1,Math.min(1,x)));
        const theta=Math.atan2(dy,dz);
        const thigh=theta+acos((d*d+u*u-v*v)/(2*d*u))-Math.atan2(ky-hy,hz-kz);
        const shin=theta-acos((d*d+v*v-u*u)/(2*d*v))-Math.atan2(fy-ky,kz-fz);
        const upper=leg.upper;
        bend(upper,h,thigh);
        apply(upper,rot.makeTranslation(0,0,-p.sink));
        bend(leg.shin,f,shin);
      }
    }
    if (p.brace) brace(s,j,p.brace);
    bend(s.head,j.neck,p.pitch);
    if (p.twist) bend(s.head,j.neck,-.74*p.twist,Z);
    bend(s.core,j.lumbar,p.lean);
    bend(s.core,j.lumbar,.24*p.turn+(p.twist||0),Z);
    if (p.sink) apply(s.body,rot.makeTranslation(0,0,-p.sink));
  };
}
