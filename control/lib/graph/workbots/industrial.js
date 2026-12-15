/**
 * Civilian worksite props. Metres, Z up, +Y forward. Pass the host's Three
 * namespace, add root to the scene and call sample with absolute scene seconds.
 * Self-contained so the page compiler can inline the factory with toString().
 * Moving assemblies are pivots. Static panels share a vertex-coloured mesh per
 * pivot. No physics, timers, external textures, combat rules or global state.
 */
export function industrialWorker(T, { kind, paint = 0xe3982b, phase = 0, cargo = false, radiance = 1 } = {}) {
  if (!['mule','lamplighter','candle','limpet'].includes(kind)) throw new Error('Unknown industrial worker: ' + kind);
  if (!Number.isFinite(phase)) throw new Error('Expected a finite phase in seconds');
  const root = new T.Group(), zUp = new T.Vector3(0,0,1);
  root.name = kind;
  const dark=0x232932, rubber=0x121923, metal=0x838d99, white=0xede3cc, blue=0x285392;
  const copper=0xad6134, ice=0x82efff, light=0xffbb55, pi=Math.PI;
  const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.27,flatShading:true});
  const lit=new T.MeshBasicMaterial({vertexColors:true});
  // Linear gains for the existing half-float frame pass. Keep the lamp batches
  // attached to their pivots. Vertex colours keep the warm and cool lamps distinct.
  function setRadiance(value) {
    if(!Number.isFinite(value)||value<1||value>16) throw new Error('Expected radiance from 1 to 16');
    if(lit.toneMapped!==(value===1)) lit.needsUpdate=true;
    lit.toneMapped=value===1;
    lit.color.setScalar(value);
  }
  setRadiance(radiance);
  const buckets=new Map(), geometries=new Map(), updates=[];
  const sides=[-1,1];
  function pivot(parent,x,y,z,name='') {
    const o=new T.Group();
    o.name=name; o.position.set(x,y,z); parent.add(o);
    return o;
  }
  // Jointed, sheared faces in the same unit envelope as the old ore proxy.
  // Cut the ridges before baking so the silhouette holds at pallet scale.
  function oreBlock(){
    const g=new T.DodecahedronGeometry(1,1),a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const chip=.047*Math.sin(12*x+5*z)*Math.cos(8*y-6*z);
      const r=Math.min(1,.75/Math.abs(.9*x+.43*y-.2*z),
        .81/Math.abs(.24*x-.25*y+z),.79/Math.abs(.33*x+.92*y+.23*z));
      a.setXYZ(i,x*(r+chip)+.11*z,y*(r+chip),z*(r+chip)-.06*x);
    }
    return g;
  }
  // Bake local transforms once, leaving only actual joints for the renderer.
  function shape(parent,key,color,pos,size,rotation,glow=false) {
    if (!geometries.has(key)) {
      const g=key==='rock'?oreBlock():key==='box'?new T.BoxGeometry():
        new T.CylinderGeometry(1,1,1,key).rotateX(pi/2);
      geometries.set(key,g);
    }
    if (!buckets.has(parent)) buckets.set(parent,[[],[]]);
    const bucket=buckets.get(parent)[+glow],g=geometries.get(key),v=new T.Vector3();
    if(key==='rock') (bucket.oreRanges??=[]).push([bucket.length/6,g.attributes.position.count]);
    const c=new T.Color(color);
    const q=rotation?.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...(rotation||[0,0,0])));
    const matrix=new T.Matrix4().compose(new T.Vector3(...pos),q,new T.Vector3(...size));
    const a=g.attributes.position;
    for(let i=0;i<(g.index?.count??a.count);i++) {
      v.fromBufferAttribute(a,g.index?g.index.getX(i):i).applyMatrix4(matrix);
      bucket.push(v.x,v.y,v.z,c.r,c.g,c.b);
    }
  }
  const box=(p,c,x,y,z,w,d,h,rot)=>shape(p,'box',c,[x,y,z],[w,d,h],rot,c===ice||c===light);
  const disc=(p,c,x,y,z,r,h,rot,n=12)=>shape(p,n,c,[x,y,z],[r,r,h],rot,c===ice||c===light);
  const face=[pi/2,0,0], axle=[0,pi/2,0];
  function strut(p,c,a,b,r) {
    const end=new T.Vector3(...b),start=new T.Vector3(...a),d=end.clone().sub(start);
    shape(p,8,c,start.lerp(end,.5).toArray(),[r,r,d.length()],new T.Quaternion().setFromUnitVectors(zUp,d.normalize()));
  }
  function cell(p,x,y,z,s=1) {
    const pack=pivot(p,x,y,z,'cell');
    pack.scale.setScalar(s);
    box(pack,dark,0,0,0,2.1,.87,.88);
    box(pack,blue,0,0,0,1.91,.99,.99);
    for (const sign of sides) {
      box(pack,white,sign*.64,0,0,.14,1.04,1.04);
      box(pack,metal,sign*.64,.52,0,.21,.06,.23);
    }
    box(pack,ice,0,.5,.22,.34,.02,.046);
    return pack;
  }
  function shell(p,c,x,y,z,w,d,h) {
    // Octagonal side profile with inset armour.
    shape(p,8,c,[x,y,z],[d*.54,h*.54,w],[pi/8,pi/2,0]);
  }
  // A station has two saddles. The payload stays still until the forks seat,
  // and rests on the receiving saddle before the jaws open. Sample either
  // direction without reparenting or accumulating timing error.
  function transfer(t) {
    const u = ((t % 16) + 16) % 16;
    const v = u < 8 ? u : 16-u;
    const ease = (a,b) => {
      const x = Math.max(0,Math.min(1,(v-a)/(b-a)));
      return x*x*(3-2*x);
    };
    const grip = ease(.85,1.48)-ease(6.35,6.98);
    const lift = ease(1.6,2.99)-ease(5,6.2);
    const reach = ease(.08,.85)-ease(7.02,7.94);
    const travel = ease(2.62,5.32);
    const state = grip<1 ? (grip===0?'clear':'clamp') : lift===0?'seated':'loaded';
    root.userData.transfer = {state,grip,lift,travel};
    return {grip,lift,reach,travel};
  }
  function saddle(x,y,yaw,w,d,h) {
    const rack=pivot(root,x,y,0,'saddle');
    rack.rotation.z=yaw;
    box(rack,dark,0,0,.1,w+.48,d+.37,.32);
    for(const s of sides) {
      box(rack,metal,s*w*.36,0,h*.49,w*.17,d*.82,h*.94);
      box(rack,paint,s*w*.36,d*.412,h*.5,w*.18,.09,h*.53);
    }
    box(rack,rubber,0,0,h-.15,w,d,.3);
    box(rack,light,0,d/2+.025,h-.18,w*.48,.06,.065);
    for(let i=-2;i<=2;i++)box(rack,white,i*.17,d/2+.03,h-.07,.08,.07,.09,[0,.28,0]);
  }
  if (kind==='mule') {
    const torso=pivot(root,0,0,2.85,'lift');
    shell(torso,dark,0,0,.73,3.08,2.53,2.48);
    shell(torso,paint,0,.29,1.15,2.96,2.33,1.97);
    box(torso,rubber,0,1.46,1.22,1.97,.17,.69);
    box(torso,ice,0,1.56,1.26,1.44,.06,.14);
    box(torso,metal,0,-.54,2.23,1.57,.93,.23);
    for(let i=-2;i<=2;i++)box(torso,dark,i*.22,1.46,.57,.12,.12,.37);
    cell(torso,0,-1.42,1);
    for(const s of sides) {
      const x=s*1.19;
      shell(root,dark,x,.17,.33,1.48,2.43,.79);
      box(root,paint,x,.63,.63,1.34,1.28,.39);
      strut(root,metal,[x,-.25,.58],[x,.35,1.68],.42);
      shell(root,paint,x,.5,1.4,1.23,1.18,1.28);
      disc(root,rubber,x,.24,1.81,.48,1.42,axle);
      disc(root,metal,x,.24,1.81,.29,1.49,axle);
      strut(root,dark,[x,.24,1.81],[x,-.29,3.16],.51);
      box(root,metal,x,1.37,.29,1.33,.26,.31);
      for(const k of sides)box(root,dark,x+k*.4,1.5,.32,.1,.05,.26);
      const arm=pivot(torso,2.13*s,0,1.32,'boom');
      shell(arm,paint,0,0,0,1.25,2.18,1.86);
      box(arm,white,0,.89,.1,1.27,.26,1.02);
      disc(arm,rubber,0,0,0,.58,1.44,axle);
      disc(arm,metal,0,0,0,.37,1.5,axle);
      disc(arm,paint,0,0,0,.22,1.55,axle);
      box(arm,metal,0,-.1,.92,.88,1.25,.14);
      for(let j=0;j<3;j++)box(arm,dark,0,-.43+.34*j,1.01,.74,.13,.06);
      box(arm,rubber,0,1.1,.14,.84,.09,.29);
      box(arm,light,0,1.16,.14,.6,.03,.11);
      for(let j=0;j<3;j++)box(arm,dark,s*.86,2+j*.22,-1.5,.04,.11,.48,[.24,0,0]);
      strut(arm,dark,[0,0,0],[s*.36,1.18,-1.45],.54);
      strut(arm,metal,[s*.35,.5,0],[s*.55,1.33,-1.31],.14);
      if(!cargo) {
        shell(arm,paint,s*.21,1.98,-1.53,1.28,2.2,1.46);
        disc(arm,dark,s*.22,1.4,-1.46,.42,1.42,axle);
        for(const i of [-1,0,1]){
          box(arm,dark,-s*.78,2.86+i*.41,-2.02,1.99,.34,.43,[0,-s*.32,0]);
          box(arm,white,-s*1.57,2.86+i*.41,-2.32,.51,.34,.27);
        }
        continue;
      }
      // Fixed elbow, sliding hydraulic carriage and opposing fork tines.
      disc(arm,dark,s*.32,1.25,-1.45,.54,1.32,axle);
      disc(arm,metal,s*.32,1.25,-1.45,.32,1.42,axle);
      box(arm,metal,s*.29,1.49,-1.46,.72,.69,2.94);
      box(arm,rubber,s*.29,1.49,-.11,.94,.94,.24);
      const carriage=pivot(torso,2.42*s,1.49,-.6,'carriage');
      shell(carriage,paint,0,.65,0,1.14,2.29,1.2);
      box(carriage,dark,0,1.82,0,.96,.52,.93);
      for(let j=0;j<3;j++)box(carriage,dark,s*.58,.46+j*.26,0,.06,.13,.52,[.3,0,0]);
      const jaw=pivot(carriage,0,2.26,0,'jaw');
      box(jaw,metal,s*.22,-.43,0,1.14,.43,.41);
      box(jaw,paint,0,0,0,.48,1.83,1.04);
      box(jaw,dark,0,.94,0,.38,.12,.86);
      box(jaw,light,0,1.02,.15,.21,.04,.17);
      for(const k of sides) {
        box(jaw,metal,-s*.36,k*.56,-.53,1.03,.4,.18);
        box(jaw,white,-s*.77,k*.56,-.53,.22,.42,.18);
      }
      updates.push(t=>{
        const {grip,lift,reach}=transfer(t);
        carriage.position.z=-1.2+1.35*lift+.56*(1-reach)+.30*grip;
        jaw.position.x=s*(.12-.6*grip);
      });
    }
    if(cargo) {
      const arc=.89, radius=3.75;
      for(const sign of sides)saddle(-sign*radius*Math.sin(arc),radius*Math.cos(arc),sign*arc,1.94,1.86,1.35);
      disc(root,metal,0,0,2.69,1.66,.32);
      disc(root,paint,0,0,2.89,1.6,.14);
      const load=pivot(root,0,0,0,'ore-pallet');
      box(load,dark,0,0,.16,3.39,2.26,.32);
      box(load,metal,0,0,.35,3.41,2.22,.12);
      for(const s of sides) {
        box(load,paint,0,s*1.1,.35,3.4,.14,.39);
        for(const k of sides)box(load,white,k*1.19,s*1.18,.35,.18,.06,.38);
      }
      shape(load,'rock',0x635b5e,[-.27,-.12,1.03],[1.38,1.04,1.01],[.18,-.22,.15]);
      shape(load,'rock',0x514d51,[.91,-.14,.9],[.78,.96,.7],[.05,-.39,.27]);
      shape(load,'rock',0x786d68,[-.53,.16,1.61],[.92,.74,.36],[.08,-.22,.18]);
      shape(load,'rock',0x504952,[-1.25,-.21,.67],[.47,.65,.32],[.08,-.35,-.22]);
      for(const s of sides){
        shape(load,'rock',0x706363,[.29,s*.77,.6],[.52,.31,.24],[.08,-.16,.25]);
        shape(load,'rock',0x58535a,[1.29,s*.67,.56],[.32,.32,.18],[.14,-.18,-.35]);
      }
      shape(load,'rock',0x756861,[-.82,.63,.69],[.58,.47,.42],[.1,.12,.8]);
      shape(load,'rock',0x484955,[.74,.43,.88],[.62,.61,.61],[.5,.2,.8]);
      updates.push(t=>{
        const {grip,lift,travel}=transfer(t), yaw=arc*(1-2*travel);
        const brace=.16*grip;
        torso.rotation.z=load.rotation.z=yaw;
        torso.position.z=2.85-brace+.04*lift;
        load.position.set(-radius*Math.sin(yaw),radius*Math.cos(yaw),1.35+1.39*lift);
      });
    } else {
      shape(torso,'rock',0x605b5a,[0,2.78,-.06],[2.06,1.57,1.22],[.4,.3,.6]);
      updates.push(t=>{torso.position.z=2.83+.13*Math.cos(t);torso.rotation.x=.14*Math.cos(t);});
    }
  }
  if (kind==='lamplighter') {
    const hull=pivot(root,0,0,0,'carrier');
    shell(hull,white,0,0,0,1.77,1.68,1.61);
    disc(hull,rubber,0,.81,0,.58,.36,face);
    disc(hull,metal,0,1,0,.4,.1,face);
    disc(hull,ice,0,1.07,0,.25,.05,face);
    box(hull,paint,0,0,.86,1.17,1.31,.17);
    strut(hull,dark,[.55,0,.8],[.55,0,1.57],.047);
    disc(hull,light,.55,0,1.58,.077,.13);
    for(const s of sides) {
      const pod=pivot(hull,1.55*s,0,0,'pod');
      disc(pod,dark,-s*.38,0,0,.37,.94,axle);
      shell(pod,paint,0,0,0,1.08,1.62,1.31);
      disc(pod,rubber,s*.5,0,0,.43,.27,axle);
      disc(pod,metal,s*.63,0,0,.24,.05,axle);
      box(pod,dark,0,.84,0,.62,.08,.22);
      box(pod,light,0,.89,0,.42,.04,.08);
      box(pod,white,0,0,.65,.32,1.02,.09);
      disc(pod,dark,0,0,-.73,.33,.39);
      disc(pod,ice,0,0,-.94,.21,.06);
      const arm=pivot(hull,.72*s,0,-.46,'grip');
      strut(arm,white,[0,0,0],[s*.61,.22,-.79],.16);
      disc(arm,dark,s*.61,.22,-.79,.24,.34,face);
      strut(arm,metal,[s*.61,.22,-.79],[s*.36,.53,-1.91],.11);
      strut(arm,rubber,[s*.44,.23,-.82],[s*.2,.53,-1.82],.07);
      box(arm,paint,s*.35,.5,-1.93,.24,.5,.71);
      box(arm,dark,s*.22,.5,cargo?-2.359:-2.32,.49,.58,.15);
      if(cargo) {
        disc(arm,metal,s*.61,.22,-.79,.13,.39,face);
        box(arm,white,s*.35,.8,-1.96,.22,.16,.43);
        box(arm,light,s*.35,.89,-1.94,.11,.04,.21);
        const jet=pivot(pod,0,0,-.96,'jet');
        disc(jet,ice,0,0,-.19,.09,.38);
        updates.push(t=>{
          const {travel,lift,grip}=transfer(t);
          arm.rotation.y=-s*.29*(1-grip);
          const tilt=Math.sin(travel*2*pi)*.44;
          pod.rotation.y=tilt;
          jet.scale.z=.05+Math.abs(tilt)*2.2+Math.sin(lift*pi)*.55;
        });
      } else updates.push(t=>{pod.rotation.x=.18*Math.cos(t*1.6);});
    }
    if(cargo) {
      for(const s of sides)saddle(4.3*s,.5,0,1.14,1.6,1.23);
      const pack=cell(root,0,.5,0,.95);
      const optic=pivot(hull,0,0,1.04,'beacon');
      box(optic,rubber,0,0,0,.99,.72,.39);
      box(optic,light,0,.37,0,.69,.04,.14);
      updates.push(t=>{
        const {lift,travel,reach}=transfer(t);
        const x=8.6*travel-4.3, z=1.23+.494+2.67*lift;
        pack.position.set(x,.5,z);
        hull.position.set(x,0,z+2.25+1.14*(1-reach));
        optic.rotation.z=.45*Math.cos(pi*travel);
      });
    } else {
      cell(hull,0,.5,-1.79,.95);
      updates.push(t=>{hull.position.z=.15*Math.sin(t*1.5);hull.rotation.z=.16*Math.sin(t*.8);});
    }
  }
  if(kind==='candle') {
    disc(root,dark,0,0,25,9.6,53);
    for(let i=0;i<6;i++){
      const z=6+i*7.6;
      disc(root,metal,0,0,z,11.2-i*.38,6);
      disc(root,i===2?paint:white,0,0,z,11.46-i*.38,4.99);
      disc(root,paint,0,0,z+3.05,11.73-i*.38,.49);
    }
    for(let i=0;i<8;i++) {
      const post=pivot(root,0,0,0);
      post.rotation.z=i*pi/4;
      box(post,dark,0,10.1,23,1.33,3.3,45);
      box(post,metal,0,11.85,23,.46,.29,44);
      for(let j=0;j<7;j++) box(post,light,0,12.06,4+j*6,.48,.21,.41);
      disc(post,dark,0,19,0,3.55,4);
      disc(post,paint,0,19,2,3.03,1.21);
      strut(post,metal,[0,19,2],[0,9,17],1.74);
      strut(post,white,[0,19,2],[0,14,9.5],2.12);
      strut(post,dark,[0,19,3],[0,11,7],.84);
      for(const z of [8,16,25,34,44]){
        box(post,dark,0,12.1,z,3.85,1.85,.41);
        box(post,paint,0,12.9,z+1.13,3.85,.13,.18);
        for(const k of sides)box(post,paint,1.82*k,12.9,z+.56,.18,.18,1.2);
      }
      strut(post,metal,[0,10,33],[0,14,38],.67);
      const wing=pivot(post,0,11,39,'radiator');
      disc(wing,paint,0,0,0,1.68,7,axle);
      box(wing,dark,0,18,0,7.8,36,1.3);
      for(const s of sides) box(wing,white,s*3.91,18,0,.46,36,1.64);
      for(let j=0;j<23;j++) {
        box(wing,j<6?copper:0x573936,0,2+j*1.48,0,7.24,1.24,1.49);
      }
      for(let k=0;k<5;k++)box(wing,metal,0,5+k*6.5,0,8.12,.24,1.67);
      box(wing,paint,0,35.65,0,8.36,.93,1.9);
      updates.push((t,open)=>{wing.rotation.x=-1.39+open*1.07;});
    }
    for(let i=0;i<4;i++)disc(root,[dark,white,paint,metal][i],0,0,50+i*3,8.36-i*1.22,3.1);
    disc(root,rubber,0,0,60.5,4.11,.18);
    const plume=pivot(root,0,0,60.65,'plume');
    disc(plume,ice,0,0,31,.51,62);
    disc(plume,ice,0,0,.12,1.84,.24);
    updates.push((t,open)=>{plume.visible=open>.95;plume.scale.setScalar(.93+.07*Math.sin(6*t));});
  }
  if(kind==='limpet') {
    disc(root,dark,0,0,3.6,7.44,8.5,undefined,8);
    disc(root,paint,0,0,7.71,7.65,3.31,undefined,8);
    disc(root,metal,0,0,9.6,6.56,.59,undefined,8);
    disc(root,dark,0,0,10,4.29,.62);
    for(let i=0;i<4;i++) {
      const leg=pivot(root,0,0,0);
      leg.rotation.z=pi/4+i*pi/2;
      strut(leg,white,[0,6,5],[0,11,1],.76);
      disc(leg,dark,0,11,0,1.8,2.61);
      disc(leg,paint,0,11,1.32,1.51,.53);
      if(i===0) continue;
      const room=pivot(root,0,0,3.64,'habitat');
      room.rotation.z=i*pi/2;
      for (let j=0;j<6;j++)disc(room,dark,0,7+j*.63,0,2.72,.46,face,8);
      disc(room,white,0,16,0,3.39,11,face,8);
      for (const y of [11,16,21])disc(room,metal,0,y,0,3.51,.33,face,8);
      disc(room,dark,0,21.6,0,3.18,.35,face,8);
      for(const s of sides){
        box(room,light,s*1,21.82,.2,1.75,.12,1.35);
        for(let k=0;k<4;k++){
          box(room,dark,s*3.14,12.4+2.38*k,.21,.22,1.94,1.53);
          box(room,light,s*3.29,12.4+2.38*k,.21,.08,1.63,.86);
        }
        for(const y of [12,19])box(room,dark,s*2,y,-3.09,.7,1,3.43);
      }
    }
    for(const s of sides) {
      box(root,metal,4.25*s,7,3,1.34,4,6.52);
      box(root,paint,4.25*s,9,3,1,.35,6.52);
      box(root,ice,s*1.84,9,6.25,2.98,.16,.24);
      for(let i=0;i<3;i++)cell(root,s*6,9+i*1.21,.82,1.11);
    }
    box(root,dark,0,7.52,3.16,7.45,1,6.2);
    box(root,metal,0,11,.26,7.38,6,.29,[-.09,0,0]);
    for(let j=0;j<6;j++)box(root,paint,0,9+j*.86,.69-j*.08,6.96,.13,.08);
    for(let j=0;j<7;j++)box(root,0x566274,0,8.29,4+j*.34,7.1,.29,.28);
    box(root,light,0,8.18,3.57,5.8,.11,.09);
    for(const s of sides){
      box(root,metal,s*6.3,6,6.95,4.2,.31,.4);
      for(let j=0;j<4;j++)box(root,white,s*(1.8+j*.49),7.32,8,.22,.24,1.12);
      for(let j=0;j<3;j++)box(root,dark,s*(1.6+j*.62),1.25,10.5,.42,2.95,.73);
    }
    for(let i=0;i<8;i++){
      const beam=pivot(root,0,0,0);
      beam.rotation.z=(i+.5)*pi/4;
      box(beam,metal,0,6.98,8,.41,.44,3.42);
      box(beam,dark,0,7.11,7,.89,.37,.69);
      box(beam,light,0,7.32,7,.64,.09,.24);
    }
    disc(root,metal,0,0,13.31,.28,7.5);
    disc(root,light,0,0,17.2,.26,.5);
    const dish=pivot(root,0,0,15,'relay');
    disc(dish,white,0,1,0,1.84,.37,[1.09,0,0]);
    strut(dish,dark,[0,1,0],[0,2.39,-.72],.13);
    updates.push(t=>{dish.rotation.z=t*.32;});
  }
  for(const [parent,sets] of buckets) sets.forEach((values,i)=>{
    if(!values.length)return;
    const g=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(values),6);
    g.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));
    g.setAttribute('color',new T.InterleavedBufferAttribute(buf,3,3));
    if(values.oreRanges) g.userData.oreRanges=values.oreRanges;
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,i?lit:steel);
    mesh.castShadow=mesh.receiveShadow=!i;
    parent.add(mesh);
  });
  buckets.clear();
  for(const g of geometries.values())g.dispose();
  geometries.clear();
  function sample(seconds,open=1) {
    for(const update of updates)update(seconds+phase,Math.min(1,Math.max(0,open)));
  }
  function dispose() {
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    steel.dispose();lit.dispose();
  }
  sample(0);
  return {root,sample,dispose,setRadiance};
}

export function readIndustrialWeathering(raw) {
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error('Expected weathering object');
  const {condition='worked',age=.72,grime=0,markings=false,maintenance=.62,seed=107,environment='main-belt',art=false}=raw;
  if(!['factory','worked','veteran'].includes(condition) || !['main-belt','mars'].includes(environment)
    || ![age,grime,maintenance].every(x=>Number.isFinite(x)&&x>=0&&x<=1)
    || !Number.isSafeInteger(seed) || typeof art!=='boolean' || typeof markings!=='boolean') throw new Error('Invalid industrial weathering settings');
  return {condition,age,grime,markings,maintenance,seed,environment,art};
}

// Normalize author data before embedding. Only explicit visual fields reach the page.
export function readIndustrialSites(rows = []) {
  if (!Array.isArray(rows)) throw new Error('industrialSites must be an array');
  return rows.map((row,i)=>{
    const at='industrialSites['+i+']';
    if (!row || !['mule','lamplighter','candle','limpet'].includes(row.kind)) throw new Error(at+'.kind must be mule, lamplighter, candle or limpet');
    if(row.radiance!==undefined && (!Number.isFinite(row.radiance)||row.radiance<1||row.radiance>16)) throw new Error(at+".radiance must be from 1 to 16");
    const {kind,pos,yaw=0,phase=0,open=1,paint=0xe3982b}=row;
    if (!Array.isArray(pos)||pos.length!==3||![...pos,yaw,phase,open].every(Number.isFinite)) throw new Error(at+' needs a finite pos [x,y,z], yaw, phase and open');
    if (open<0||open>1||!Number.isInteger(paint)||paint<0||paint>0xffffff) throw new Error(at+' expects open in [0,1] and a 24-bit paint colour');
    if (row.cargo !== undefined && (typeof row.cargo !== 'boolean' || (row.cargo && !['mule','lamplighter'].includes(kind)))) throw new Error(at+'.cargo is a boolean for a mule or lamplighter');
    return {...(row.radiance===undefined?{}:{radiance:row.radiance}),...(row.weathering===undefined?{}:{weathering:readIndustrialWeathering(row.weathering)}),...(row.cargo ? {cargo:true} : {}),kind,pos:[...pos],yaw,phase,open,paint};
  });
}

export function mountIndustrialSites(T,scene,sites,make,finish,mask=null) {
  const units=sites.map(row=>{
    const unit=make(T,row);
    if(row.weathering && finish) finish(T,unit.root,mask)(row.weathering);
    unit.root.position.fromArray(row.pos);
    unit.root.rotation.z=row.yaw;
    unit.root.traverse(o=>{if(o.isMesh)o.raycast=()=>{};});
    scene.add(unit.root);
    unit.sample(0,row.open);
    return unit;
  });
  return {
    sample(ms){ units.forEach((unit,i)=>unit.sample(ms/1000,sites[i].open)); },
    dispose(){ units.forEach(unit=>unit.dispose()); },
  };
}
