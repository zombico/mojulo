// A view of powered side-map moves. Each strip has a narrow white core, a
// coloured shoulder and a feathered edge. All strips share one draw call.
export function mountPower(THREE, scene, world) {
  if (!world.entities.some(e => e.pilotable && (e.pilotRule || e.rule)?.crush)) return null;
  const capacity = 24576, geo = new THREE.BufferGeometry();
  const xyz = new THREE.BufferAttribute(new Float32Array(capacity*3),3);
  const rgba = new THREE.BufferAttribute(new Float32Array(capacity*4),4);
  geo.setAttribute('position',xyz);
  geo.setAttribute('color',rgba);
  const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide, fog:false, toneMapped:false,
  }));
  mesh.name='powered-motion'; mesh.visible=false; mesh.frustumCulled=false;
  mesh.raycast=()=>{}; mesh.renderOrder=7; scene.add(mesh);
  const {sin,cos,PI}=Math, tau=2*PI, clamp=x=>Math.min(1,Math.max(0,x));
  const ice=0x54eaff, rose=0xff54d9, violet=0x9155ff, gold=0xffad38;
  const tint=new THREE.Color();
  let n=0;
  function vertex(p,dy,dz,k,alpha) {
    xyz.setXYZ(n,p[0],p[1]+dy*k,p[2]+dz*k);
    if (!k) rgba.setXYZW(n,1,.98,1,alpha);
    else rgba.setXYZW(n,tint.r,tint.g,tint.b,Math.abs(k)>1?0:alpha*.88);
    n++;
  }
  function line(a,b,r,color,alpha=1) {
    if (n+24>capacity || r<=0 || alpha<=0) return;
    const dy=b[1]-a[1], dz=b[2]-a[2], k=r/(Math.hypot(dy,dz)||1);
    const u=-dz*k, v=dy*k;
    tint.setHex(color);
    for (const sign of [-1,1]) for (const edge of [0,1]) {
      const i=sign*edge,j=sign*(edge?3.2:1);
      vertex(a,u,v,i,alpha); vertex(b,u,v,i,alpha); vertex(a,u,v,j,alpha);
      vertex(b,u,v,i,alpha); vertex(b,u,v,j,alpha); vertex(a,u,v,j,alpha);
    }
  }
  function path(count,point,width,color,alpha) {
    let a=point(0);
    for(let j=1;j<=count;j++) {
      const b=point(j/count);
      line(a,b,width((j-.5)/count),color,alpha); a=b;
    }
  }
  function star([x,y,z],r,color,alpha=1) {
    for (const s of [-1,1]) {
      line([x,y,z],[x,y+s*r,z],r*.075,color,alpha);
      line([x,y,z],[x,y,z+s*r*1.38],r*.066,color,alpha);
    }
  }
  function orbit([x,y,z],r,slope,phase,arc,width,color,alpha,flat=.35) {
    const c=cos(slope), s=sin(slope);
    path(Math.ceil(36*arc),t=>{
      const a=phase+tau*arc*t, u=r*cos(a), v=flat*r*sin(a);
      return [x+r*.47*sin(a),y+u*c-v*s,z+u*s+v*c];
    },t=>width*(arc===1?1:sin(PI*t)),color,alpha);
  }
  function charge(e,now) {
    const level=e.chargeLevel || 0, blade=e.saberCharge || 0;
    if (!blade && (!e.busterOn || !level)) return;
    const [x,y,z]=e.transform.pos, p=[x,y,z+.91];
    const tint=blade?rose:e.rule.buster.levels[level-1].color;
    const tiers=blade ? (blade===1?2:1) : level;
    for(let j=0;j<tiers;j++) {
      const dir=j%2?-1:1;
      orbit(p,.74+j*.17,dir*(.33+j*.32),now*dir*4+j,.81,.029,tint,.9,.48);
    }
    for(let j=0;j<tiers*5;j++) {
      const a=j*2.40+now, u=(now*1.35+j*.618)%1, r=1.62-u;
      star([x+.33,y+r*cos(a),z+.94+r*sin(a)],.092*sin(PI*u),tint);
    }
  }
  function galaxy(p,now) {
    const [x,y,z]=p.pos, dir=Math.sign(p.vel[1]), r=p.fxScale;
    orbit(p.pos,r*1.49,-dir*.36,now*8,1,.033,violet,1,.24);
    orbit(p.pos,r*1.61,-dir*.36,now*8,.56,.016,ice,.92,.24);
    for(let i=0;i<9;i++) {
      const u=(p.age*2+i/9)%1, a=i*2.4+p.age*6;
      star([x+.2,y-dir*u*Math.min(3,p.age*Math.abs(p.vel[1])),z+r*sin(a)*(1-u)],.094*(1-u),ice);
    }
  }
  let dive=null, rise=null, owner=null;
  function lightning(e) {
    const d=e.ssDash, cfg=e.rule.starSaber.dive;
    if (d?.dir) dive=d.at;
    if (!d && !e.ssRecover) { dive=null; return; }
    if (!dive || !cfg) return;
    const [x,y,z]=dive, a=[x+.25,y,z+.86];
    if (d && d.t<=cfg.wind) {
      const u=d.t/cfg.wind;
      line(a,[a[0],y+d.dir[1]*d.left,a[2]+d.dir[2]*d.left],.016,rose,u);
      star(a,.42*u,ice); return;
    }
    const [,s,h]=e.transform.pos, fade=1-(e.ssRecover?.t||0)/cfg.recover;
    const b=[x+.25,s,h+.86];
    line(a,b,.09*fade,violet,fade);
    for(const sign of [-1,1]) path(19,t=>[x+.26,y+(s-y)*t,z+.86+(h-z)*t+
      sign*sin(PI*t)*(.15+.105*sin(79*t))*fade],()=>.021,sign>0?ice:rose,fade);
    star(b,.35*fade,rose);
  }
  function dragon(e,now) {
    if (e.ssRise>0 && !rise) rise={at:e.transform.pos.slice(),t:now,dir:Math.sign(sin(e.transform.heading))||1};
    if (!rise) return;
    const age=now-rise.t, fade=clamp((.54-age)/.26);
    if (!fade) { rise=null; return; }
    const [x,y,z]=rise.at, s=rise.dir, u=clamp(age/.31);
    // A coiling spine with two swept horns and a forked crest at its tip.
    const spine=t=>{
      const a=t*u*8.6-1.9;
      return [x-.48*cos(a),y+s*(.9*sin(a)+.47*t),z+.09+t*u*3.48];
    };
    path(58,spine,t=>.109*fade*t,rose,fade);
    path(56,t=>{const p=spine(t);p[2]+=.14*t;return p;},t=>.026*t,ice,fade);
    const [dx,dy,dz]=spine(1);
    for(const j of [0,1]) {
      line([dx,dy,dz],[dx,dy-s*(.48+j*.22),dz+.3-j*.3],.05*fade,rose);
      line([dx,dy,dz],[dx,dy+s*.39,dz+.12-j*.16],.065*fade,ice);
    }
    star([dx+.04,dy+s*.09,dz+.04],.135*fade,gold);
  }
  function ultimate(e) {
    const C=e.crush, R=e.rule.crush, seconds=Math.max(.2,R.seconds||1.6);
    const beat=seconds*Math.max(.05,Math.min(.95,R.beat||.45));
    const t=C.t, u=clamp(t/beat), after=clamp((t-beat)/(seconds-beat));
    const [x,y,z]=C.at, center=[x-.58,y,z+1.24];
    if (!e.rule.starSaber) {
      // Infall streaks feed the existing black hole, then eject in two jets.
      if (!C.burst) {
        for(let i=0;i<34;i++) {
          const a=i*2.4+t*1.3, r=1.18+((i*.618+1-u)%1)*5;
          const point=(q,b)=>[x-.8,y+cos(b)*q,z+1.35+sin(b)*q];
          line(point(r,a),point(r+.52*u,a-.12*u),.023*u,i%3?violet:gold,u);
        }
      } else for(const sign of [-1,1]) {
        const fade=clamp(1-after*2.4);
        line(center,[x-.6,y+sign*13,z+1.24+sign*1.25],.14*fade,ice,fade);
      }
      return;
    }
    const fade=clamp(1-after*1.55), radius=1.65*(.35+.65*u)+after*3;
    orbit(center,radius,0,0,1,.023,rose,u*fade,1);
    orbit(center,radius*.9,0,t*3,.8,.017,ice,u*fade,1);
    const node=i=>[x-.45,y+radius*cos(t+i*tau/7),z+1.24+radius*sin(t+i*tau/7)];
    for(let i=0;i<7;i++) {
      star(node(i),.16*u*fade,ice);
      line(node(i),node(i+3),.012,violet,.6*u*fade);
    }
    // A series of thin seams opens into broad blade flashes on the actual hit.
    const width=world.camera.rule.screen[0];
    for(let i=0;i<5;i++) {
      const k=clamp((u-.23-i*.12)*5), slope=(i%2?1:-1)*(.16+.06*i);
      const h=z+1.12+(i-2)*.54+after*(i-2)*1.9;
      const l=i%2?-width:width;
      const flash=C.burst?clamp(1-after*3.2):0;
      line([x+.44,y-l,h-l*slope],[x+.44,y+l,h+l*slope],.014+.105*flash,
        i%2?ice:rose,k*fade);
      star([x+.46,y+l*(k-1)*.22,h+l*(k-1)*.22*slope],(.22+.25*flash)*k*fade,rose);
    }
  }
  return function updatePower(e) {
    n=0; mesh.visible=false;
    if (!e || e.gone || e.downed || !e.rule.crush) { owner=rise=dive=null; return; }
    if (owner!==e) { owner=e; rise=dive=null; }
    if (e.crush?.on) { ultimate(e); rise=dive=null; }
    else {
      charge(e,world.time);
      if (e.rule.starSaber) { lightning(e); dragon(e,world.time); }
    }
    for(const p of world.projectiles || []) if (p.owner===e.id && p.galaxy) galaxy(p,world.time);
    if (!n) return;
    geo.setDrawRange(0,n);
    for (const attr of [xyz,rgba]) {
      if (attr.addUpdateRange) { attr.clearUpdateRanges(); attr.addUpdateRange(0,n*attr.itemSize); }
      attr.needsUpdate=true;
    }
    mesh.visible=true;
  };
}
