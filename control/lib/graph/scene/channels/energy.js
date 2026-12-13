// Shared visual model. The cast owns arrival time and damage. Each attack
// owns one volume and one bounded stream batch, even for braided rays.
export function mountEnergy(T,scene,camera,rgb,reduced=false,glow=null){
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
  ball.renderOrder=23;flow.renderOrder=24;
  const {sin,cos,PI}=Math,fract=x=>x-Math.floor(x);
  let count,time,dir,up,side,filled;
  function vertex(p,c,a){
    pos.setXYZ(count,p.x,p.y,p.z);ink.setXYZW(count++,c.r,c.g,c.b,a);
  }
  function strip(path,width,c,a,n=30){
    if(count+n*6>cap)return;
    let l,r;
    for(let j=0;j<=n;j++){
      const t=j/n,p=path(t),d=path(t+.0005).sub(p);
      const w=d.cross(camera.position.clone().sub(p)).normalize().multiplyScalar(width(t));
      const L=p.clone().add(w),R=p.sub(w);
      if(j){vertex(l,c,a);vertex(r,c,a);vertex(L,c,a);vertex(r,c,a);vertex(R,c,a);vertex(L,c,a)}
      l=L;r=R;
    }
  }
  const radial=(p,a,r)=>p.addScaledVector(up,cos(a)*r).addScaledVector(side,sin(a)*r);
  function sphere(p,r){
    if(r<.001||filled)return;
    glow?.sphere(p,r);filled=true;ball.visible=true;ball.position.copy(p);ball.scale.setScalar(r);
    ball.quaternion.setFromUnitVectors(V(1,0,0),dir);mat.uniforms.clock.value=time;
    for(let i=0;i<13;i++){
      const path=t=>{
        const phi=.22+t*(2.1+.78*sin(i*17+time)),a=i*2.4+time*(i%2?2:-2)+t*1.5;
        const s=r*(1.015+.045*sin(29*t+i+time*6)+.13*t);
        return radial(p.clone().addScaledVector(dir,s*cos(phi)),a,s*sin(phi));
      };
      strip(path,t=>r*(i%3?.022:.056)*sin(PI*t),i%3?base:pale,.92,22);
    }
  }
  function begin(A,B,age,charge){
    glow?.begin();count=0;filled=false;ball.visible=false;time=age*(reduced?.13:1);
    dir=V(...B).sub(V(...A)).normalize();if(dir.lengthSq()===0)dir.x=1;
    side=dir.clone().cross(Math.abs(dir.z)>.97?V(0,1,0):V(0,0,1)).normalize();
    up=side.clone().cross(dir);
    if(charge&&age<charge.time){
      const u=Math.max(0,age/charge.time),k=u*u*(3-2*u);
      sphere(V(...A),charge.size*k*(1+.16*sin(PI*u)-.13*k));
    }
  }
  function flare(p,r,phase){
    if(reduced)return;
    // Short white facets join the two opposed ray tips at the contact.
    if(!phase)for(let i=0;i<10;i++){
      const axis=radial(V(),i*PI/5,r*.82);
      strip(t=>p.clone().addScaledVector(axis,t),t=>r*.29*(1-t),white,.94,2);
    }
    for(let i=0;i<16;i++){
      const a=i*2.4+phase+.17*sin(9*time+i);
      const length=r*(.85+1.65*Math.pow(.5+.5*sin(i*23+time*17),2));
      const delta=radial(V(),a,length).addScaledVector(dir,r*(.45+sin(i*7))*(-1));
      strip(t=>p.clone().addScaledVector(delta,t),t=>r*.092*(1-t),i%2?pale:white,.96,2);
    }
  }
  function strand(S,R){
    const path=R.spine,N=path.length-1;
    glow?.strand(S,path);
    if(N<1)return;
    const bolt=S.form==='bolt',radius=S.width;
    const point=t=>{
      const x=t*N,i=Math.min(N-1,Math.floor(x));
      return V(...path[i].p).lerp(V(...path[i+1].p),x-i);
    };
    const taper=t=>bolt?Math.pow(t,.75)*Math.min(1,(1-t)*4):.56+.44*Math.sin(PI*t);
    const w=t=>radius*taper(t)*(.96+.06*sin(28*t-time*15)+.07*cos(46*t-time*8));
    if(R.head)sphere(V(...R.head.p),R.head.r*(bolt?1.46:.86));
    if(!bolt&&!filled){
      const r=radius*(1.05+.13*sin(15*time));
      sphere(point(1),r);glow?.contact(point(1),r);flare(point(1),r*1.27,0);
      flare(point(0),r*.51,.4);
    }
    if(point(0).distanceToSquared(point(1))<1e-8)return;
    strip(point,t=>w(t)*1.76,base,.15);
    strip(point,t=>w(t)*1.09,blue,.92);
    for(let i=0;i<10;i++){
      const P=t=>radial(point(t),i*2.4+(i%2?1:-1)*(t*7-time*5)+.26*sin(t*17+i),w(t)*(.85+.32*sin(t*11+i+time*3)));
      strip(P,t=>w(t)*(.035+.17*Math.pow(sin(t*6+i-time*4),4)),i%3?base:pale,i%3?.76:.94);
    }
    strip(point,t=>w(t)*.62,base,.89);
    strip(point,t=>w(t)*.325,white,.99);
    if(!reduced)for(let i=0;i<19;i++){
      const x=fract(i*.618+time*(.7+.15*(i%4))),a=i*2.4+time;
      strip(t=>radial(point(x+t*.12*(1-x)),a,w(x)*(1.28+.59*sin(i*4))),
        t=>radius*.041*sin(PI*t),i%2?pale:base,.89,4);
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
