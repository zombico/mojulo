// Layer gestures onto a sampled pose, never onto the simulation. Use attack
// phase for the cut (it pauses during contact) and elapsed time for recovery.
export function actionSample(p,s,e,now,world,spans) {
  const ease=v=>{const x=Math.max(0,Math.min(1,v)); return x*x*(3-2*x);};
  const [right,left]=p.arms, [rear,lead]=p.legs;
  const [,y,z]=e.transform.pos, dir=Math.sign(Math.sin(e.transform.heading)) || 1;
  const age=e.lastShot ? now-e.lastShot.t : Infinity;
  const shot=e.rule.buster && (e.busterOn || age<.32);
  const cut=e.mvMove && e.swingT!=null;
  if (shot || cut || e.cling) {
    // Leave the base attack or wall clip in charge of the limbs.
    p.lean=p.pitch=p.sink=p.turn=0;
    for (const a of p.arms) a.shoulder=a.elbow=0;
    for (const l of p.legs) l.hip=l.knee=l.toe=0;
  }
  if (shot) {
    const charge=e.busterOn ? ease(((e.busterT||0)-.09)/.32) : 0;
    const brace=Math.max(charge,e.lastShot?.charged ? 1-ease((age-.09)/.21) : 0);
    const kick=Math.sin(Math.PI*ease(age/.24))*(e.lastShot?.charged ? 1 : .38);
    p.brace=brace;
    p.lean=-.13*charge+.065*kick;
    p.pitch=-p.lean*.8-.08*kick;
    if (e.grounded) p.sink=(.072*brace+.047*kick)*(1-.72*p.run);
    else {
      p.air=1;
      rear.hip=-.48*kick; rear.knee=-.33*kick; lead.hip=.36*kick;
    }
    left.shoulder=-.65*kick; left.elbow=.38*kick;
    return;
  }
  if (cut) {
    const u=e.swingT, reverse=e.mvMove==='saber-2';
    const fin=e.mvMove==='saber-3' || e.mvRole==='finisher';
    const load=Math.sin(Math.PI*ease(u/.32));
    const drive=Math.sin(Math.PI*ease((u-.12)/.65));
    const settle=Math.sin(Math.PI*ease((u-.47)/.53));
    const weight=fin ? 1.42 : 1;
    p.twist=(reverse?-1:1)*weight*(.29*drive-.23*load+.11*settle);
    p.lean=weight*(.115*load-.145*drive-.09*settle);
    p.pitch=-.72*p.lean;
    left.shoulder=.34*load-.81*drive-.34*settle;
    left.elbow=.26*drive;
    right.shoulder=(reverse?-1:1)*(.16*load-.10*settle);
    if (e.grounded) p.sink=weight*(.054*load+.031*drive+.052*settle);
    else {
      p.air=1;
      rear.hip=-.64*drive; rear.knee=-.34*settle;
      lead.hip=.55*drive; lead.knee=-.46*drive;
    }
    return;
  }
  if (e.cling) {
    p.lean=-.12; p.pitch=.16;
    left.shoulder=-.42; left.elbow=.22;
    right.shoulder=.23; right.elbow=.22;
    return;
  }
  if (e.kickT>0) {
    const push=ease(e.kickT/(e.rule.cling?.lock || .14));
    rear.hip-=.52*push; rear.knee+=.36*push;
    lead.hip+=.38*push; left.shoulder-=.6*push;
    p.lean-=.24*push;
    return;
  }
  if (e.grounded && !e.dashT) {
    // Adjacent panels at the same height form one continuous floor.
    const support=q=>spans.some(([a,b,,h])=>q>=a && q<=b && Math.abs(h-z)<.09);
    const edge=(1-p.run)*(support(y) && !support(y+dir*.33) ? 1 : 0);
    s.balance=(s.balance||0)+(edge-(s.balance||0))*s.fade;
    p.lean-=.15*s.balance; p.pitch-=.28*s.balance;
    p.spread=.92*s.balance;
    const hard=p.land*ease((s.impact-.68)/.32);
    p.sink+=.083*hard;
    p.lean-=.52*hard;
    p.twist=-.22*hard;
    left.shoulder-=.69*hard; left.elbow-=.35*hard;
    right.shoulder-=.84*hard;
    if (p.brake>.05) { left.shoulder+=.65*p.brake; right.shoulder-=.48*p.brake; }
  }
  // React only to passing hostile projectiles above the shoulder.
  for (const bolt of world.projectiles || []) {
    if (world.byId[bolt.owner]?.team!=='foes' || !bolt.pos || !bolt.vel) continue;
    const dy=bolt.pos[1]-y, dz=bolt.pos[2]-z;
    if (Math.abs(dy)<1.2 && dz>1.3 && dz<2.05 && Math.abs(bolt.vel[1])>1) {
      const duck=1-ease(Math.abs(dy)/1.2);
      p.pitch-=.28*duck; p.lean-=.09*duck;
      break;
    }
  }
}
