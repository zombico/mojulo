// Shared visual model. The cast owns arrival time and damage. Each attack
// owns one volume and one bounded stream batch, even for braided rays.
export function mountEnergy(T,scene,camera,rgb,reduced=false,glow=null,rule=null){
  const V=(...p)=>new T.Vector3(...p),C=(...p)=>new T.Color(...p);
  const base=C(...rgb),blue=base.clone().multiply(base).multiply(base).multiplyScalar(.81);
  const pale=base.clone().lerp(C(1,1,1),.44),white=C(1,1,1);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{tone:{value:base},clock:{value:0}},
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vP,vEye;
void main(){
  vP=position;
  vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  #include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec3 vP,vEye;
uniform vec3 tone;
uniform float clock;
void main(){
  #include <logdepthbuf_fragment>
  vec3 dir=normalize(vP-vEye);
  float depth=max(0.,-2.*dot(dir,vP));
  float heat=0.,thread=0.;
  for(int i=0;i<10;i++){
    vec3 p=vP+dir*depth*((float(i)+.5)*.1);
    float twist=clock*3.+p.x*4.+sin(p.y*7.+clock);
    float fil=sin(p.y*10.+twist)*cos(p.z*11.-twist)+sin(p.x*16.+p.z*8.-clock*7.);
    float r=length(p-vec3(.31,0.,0.));
    heat+=exp(-r*r*6.)*(1.+.29*fil);
    thread+=smoothstep(1.27,1.91,fil)*smoothstep(.45,.88,r);
  }
  float rim=pow(1.-clamp(depth*.5,0.,1.),3.);
  float k=clamp(heat*depth*.21,0.,1.);
  vec3 c=mix(tone*tone*tone*.58,tone*1.5,smoothstep(.025,.44,k));
  c=mix(c,vec3(1.),smoothstep(.37,.79,k));
  c+=tone*(thread*.75+rim*2.5);
  gl_FragColor=vec4(c,.96);
  #include <colorspace_fragment>
}`});
  const ball=new T.Mesh(new T.SphereGeometry(1,40,28),mat);
  const geo=new T.BufferGeometry(),cap=7200;
  const pos=new T.BufferAttribute(new Float32Array(cap*3),3);
  const ink=new T.BufferAttribute(new Float32Array(cap*4),4);
  geo.setAttribute('position',pos);geo.setAttribute('color',ink);
  const flow=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));
  for(const m of [flow,ball]){
    m.visible=false;m.frustumCulled=false;m.raycast=()=>{};m.material.userData.__fire=true;scene.add(m);
  }
  flow.userData.strokeBatch=true;ball.renderOrder=23;flow.renderOrder=24;
  const {sin,cos,PI}=Math,fract=x=>x-Math.floor(x);
  let count,time,dir,up,side,filled,clock;
  const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
  function vertex(p,c,a){
    pos.setXYZ(count,p.x,p.y,p.z);ink.setXYZW(count++,c.r,c.g,c.b,a);
  }
  function strip(path,width,c,a,n=30,lane=0){
    if(count+n*6>cap)return;
    let l,r,oldAlpha;
    for(let j=0;j<=n;j++){
      const t=j/n,p=path(t),d=path(t+.0005).sub(p);
      const natural=width(t);
      const ink=rule?.sample(p,natural,t,lane);
      const normal=d.cross(camera.position.clone().sub(p)).normalize();
      // The four core passes stay concentric. Deform their shared spine below.
      if(lane && ink)p.addScaledVector(normal,ink.offset);
      const w=normal.multiplyScalar(ink?.radius ?? natural);
      const L=p.clone().add(w),R=p.sub(w),alpha=Math.min(1,a*(ink?.gain ?? 1));
      if(j){vertex(l,c,oldAlpha);vertex(r,c,oldAlpha);vertex(L,c,alpha);vertex(r,c,oldAlpha);vertex(R,c,alpha);vertex(L,c,alpha)}
      l=L;r=R;oldAlpha=alpha;
    }
  }
  const radial=(p,a,r)=>p.addScaledVector(up,cos(a)*r).addScaledVector(side,sin(a)*r);
  function sphere(p,r,progress=1){
    if(r<.001||filled)return;
    glow?.sphere(p,r);filled=true;ball.visible=true;ball.position.copy(p);ball.scale.setScalar(r);
    ball.quaternion.setFromUnitVectors(V(1,0,0),dir);mat.uniforms.clock.value=time;
    // Three folded bands and their fine leading edges wrap the volume.
    // Stagger along latitude while gathering. Flight keeps the leading cap clear.
    for(let i=0;i<6;i++){
      const lane=i>>1, fine=i%2, sweep=ease((progress-.105*i)/.47);
      if(!sweep)continue;
      const path=t=>{
        const u=t*sweep, phi=.12+u*(2.56+.25*sin(lane+time*2));
        const a=lane*2*PI/3+time*1.7+u*2.18+.23*sin(6*u-time*3)+fine*.115;
        const shell=r*(1.02+.19*u+.052*sin(8*u+lane-time*4));
        return radial(p.clone().addScaledVector(dir,shell*cos(phi)),a,shell*sin(phi));
      };
      strip(path,t=>r*(fine?.018:.088)*sweep*sin(PI*t)*(.68+.32*cos(t*8+time*3)),
        fine?white:pale,fine?.92:.61,23,10+i);
    }
  }
  function begin(A,B,age,charge){
    rule?.begin(age);glow?.begin();count=0;clock=age;filled=false;ball.visible=false;time=age*(reduced?.13:1);
    dir=V(...B).sub(V(...A)).normalize();if(dir.lengthSq()===0)dir.x=1;
    side=dir.clone().cross(Math.abs(dir.z)>.97?V(0,1,0):V(0,0,1)).normalize();
    up=side.clone().cross(dir);
    if(charge&&age<charge.time){
      const u=Math.max(0,age/charge.time),k=u*u*(3-2*u);
      sphere(V(...A),charge.size*k*(1+.16*sin(PI*u)-.13*k),u);
    }
  }
  function flare(p,r,phase,age){
    if(reduced)return;
    // Each petal grows from the contact and then sheds its trailing end.
    for(let i=0;i<(phase?4:8);i++){
      const u=fract(age*2.65+i*.381), open=ease(u/.42), tail=ease((u-.33)/.67);
      const a=i*2.4+phase+.17*sin(5*time+i);
      const length=r*(1.25+.64*sin(i*23+time*4));
      strip(t=>{
        const v=tail+t*(open-tail);
        return radial(p.clone().addScaledVector(dir,-r*v*(.4+.52*sin(i*7))),a+.29*v,length*v);
      },t=>r*.093*sin(PI*t)*(open-tail),i%2?pale:white,.82,6,20+i+phase);
    }
  }
  function strand(S,R){
    const path=R.spine,N=path.length-1;
    glow?.strand(S,path);
    if(N<1)return;
    const bolt=S.form==='bolt',radius=S.width,age=Math.max(0,clock-S.delay);
    const start=path[0].p,end=path[N].p;
    const reach=Math.hypot(end[0]-start[0],end[1]-start[1],end[2]-start[2]);
    const point=t=>{
      const x=t*N,i=Math.min(N-1,Math.floor(x));
      // Round bends between samples, retaining the authored endpoints.
      const a=path[Math.max(0,i-1)].p,b=path[i].p,c=path[i+1].p,d=path[Math.min(N,i+2)].p;
      const u=x-i,v=1-u;
      const axis=k=>b[k]*v*v*(1+2*u)+c[k]*u*u*(1+2*v)
        +.5*u*v*((c[k]-a[k])*v-(d[k]-b[k])*u);
      const pos=V(axis(0),axis(1),axis(2));
      if(rule)pos.addScaledVector(up,rule.sample(pos,radius,t,0).offset);
      return pos;
    };
    const taper=t=>bolt?Math.pow(t,.75)*Math.min(1,(1-t)*4):.56+.44*Math.sin(PI*t);
    const w=t=>radius*taper(t)*(.96+.06*sin(28*t-time*15)+.07*cos(46*t-time*8));
    if(R.head){
      const tip=V(...R.head.p),size=R.head.r*(bolt?1.46:.86);
      sphere(tip,size);
      // A short or zero-length bolt needs its own swept silhouette. Keep
      // the wake behind the head and cap its reach at the launch point.
      if(bolt&&S.length<radius*6){
        const span=Math.min(age*S.speed,size*3.1);
        for(let i=0;i<5;i++){
          const growth=ease((age-i*.014)/.115);
          if(!growth)continue;
          const flight=t=>radial(tip.clone().addScaledVector(dir,-span*growth*t),
            i*2.4+time*2.1+2.7*t,size*(1-.86*t*t)*(.88+.15*sin(7*t+i-time*5)));
          strip(flight,t=>size*(i%2?.024:.115)*sin(PI*t)*growth,i%2?white:base,.68,22,30+i);
        }
      }
    }
    if(!bolt&&!filled){
      const r=radius*(1.05+.13*sin(15*time));
      sphere(point(1),r);glow?.contact(point(1),r);flare(point(1),r*1.27,0,age);
      flare(point(0),r*.51,.4,age);
    }
    if(reach<.0001)return;
    // Keep both halves of the helix within the shared 7200-vertex stream.
    // The light core leads. Folded edges follow at strand-specific offsets.
    const pressure=ease(reach/(radius*2));
    strip(point,t=>w(t)*1.72,base,.16*pressure,64);
    strip(point,t=>w(t)*.97,blue,.79*pressure,64);
    strip(point,t=>w(t)*.66,base,.91*pressure,64);
    strip(point,t=>w(t)*.29,white,.98*pressure,64);
    const wraps=rule?.wraps ?? 3;
    for(let i=0;i<2*wraps;i++){
      const lane=i>>1,fine=i%2;
      const grow=ease((age-i*.012)/(bolt?.085:.135));
      if(!grow)continue;
      const speed=bolt?4.1:2.8,turn=lane===1?-1:1;
      const P=t=>{
        const u=bolt?1-(1-t)*grow:t*grow;
        const a=lane*2*PI/wraps+turn*(u*6.2-time*speed)+fine*.13+(S.phase||0)*2*PI;
        return radial(point(u),a,w(u)*(.9+.38*sin(u*8+lane-time*speed))*sin(PI*u));
      };
      strip(P,t=>radius*pressure*grow*sin(PI*t)*(fine?.028:.18)*(.66+.34*sin(11*t+lane-time*speed)),
        fine?white:pale,fine?.92:.62,30,40+i);
    }
    if(!reduced)for(let i=0;i<8;i++){
      const x=fract(i*.618+time*(.64+.13*(i%4))),a=i*2.4+time;
      strip(t=>radial(point(x+t*.145*(1-x)),a+.44*t,w(x)*(1.35+.46*sin(i*4))),
        t=>radius*.038*sin(PI*t)*sin(PI*x),i%2?pale:base,.81*pressure,5,50+i);
    }
  }
  function finish(){
    geo.setDrawRange(0,count);flow.visible=count>0;
    if(count)for(const a of [pos,ink]){a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true}
  }
  function dispose(){glow?.dispose();for(const m of [flow,ball]){scene.remove(m);m.geometry.dispose();m.material.dispose()}}
  return {begin,strand,finish,dispose};
}

// Two opposed, matched casts. Pressure moves their visual meeting point
// along the line of centres without changing either combat record.
export function clashPoint(a,b,age,left=1,right=1){
  const u=Math.max(0,age),ramp=Math.min(1,u*3);
  const bias=(left-right)/Math.max(.001,left+right);
  const f=.5+ramp*(.28*bias+.115*Math.sin(u*4.1)+.024*Math.sin(u*13.7));
  return a.map((x,i)=>x+(b[i]-x)*Math.max(.12,Math.min(.88,f)));
}

// Reuse the beam channel's additive textures. Draw the broad spill before
// the volume and streams so their saturated interiors retain contrast.
export function energyGlow(rgb,strands,reduced,head,ribbon,lay,drop){
  const tint=rgb.map(v=>v*v);
  const corona=head('glow',tint,true,21),fringe=head('glow',rgb,true,22);
  const hand=head('glow',rgb,true,22),hot=head('glow',rgb.map(v=>.65+.35*v),true,25);
  const layers=strands.map(s=>{
    const m=ribbon('glow',tint,true,20);
    m.material.opacity=(s.alpha??1)*.53/Math.sqrt(strands.length)*(reduced?.56:1);
    return m;
  });
  let index=0;
  function begin(){
    index=0;
    for(const o of [corona,fringe,hand,hot,...layers])o.visible=false;
  }
  function halo(sprite,p,size,opacity){
    sprite.position.copy(p);sprite.scale.set(size,size,1);
    sprite.material.opacity=opacity*(reduced?.56:1);
    sprite.visible=size>.002;
  }
  function sphere(p,r){
    halo(corona,p,r*8.4,.69);
    halo(fringe,p,r*4.1,.92);
  }
  // A compact highlight over the intersecting filaments at a held tip.
  function contact(p,r){halo(hot,p,3.25*r,.81)}
  function strand(S,path){
    const m=layers[index++];
    if(!m||path.length<2)return;
    const first=path[0].p,last=path[path.length-1].p;
    const length=Math.hypot(...last.map((x,i)=>x-first[i]));
    if(length<.0001)return;
    // Feather the footprint at both ends, even when the ray retracts.
    const ends=Math.min(.36,S.width*1.6/length);
    const samples=path.map(({p,r},i)=>{
      const t=i/(path.length-1);
      return {p,r:r*Math.sqrt(Math.min(1,t/ends,(1-t)/ends))};
    });
    lay(m,samples,3.5);m.visible=true;
    if(S.form==='ray'&&index===1){
      hand.position.fromArray(first);hand.scale.setScalar(S.width*6.7);
      hand.material.opacity=(reduced?.46:.88)*Math.min(1,length/S.width);
      hand.visible=true;
    }
  }
  function dispose(){
    for(const s of [corona,fringe,hand,hot,...layers])drop(s);
  }
  return {begin,sphere,contact,strand,dispose};
}
