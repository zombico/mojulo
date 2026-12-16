// One batch for the luminous layers. The aperture sits in the nozzle plane and the
// exhaust ribbon turns about the thrust axis, never toward the hull.
export function framePulse(T,th,holder){
  const P=[],UV=[];
  for(let layer=0;layer<2;layer++){
    for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      P.push(x,y,layer);UV.push(x,y);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
  const u={load:{value:0},burst:{value:0},power:{value:0},flash:{value:0},heat:{value:0},clock:{value:0},
    radius:{value:th.size},reach:{value:Math.min(th.len||th.size*12,th.size*14)},
    phase:{value:th.local[0]*2.2+th.local[2]*4.9}};
  const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
    side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    uniform float radius,reach,power,flash,load,burst;
    varying vec3 v;
    void main(){
      v=position;
      vec3 p=vec3(v.x*radius,.012*radius,(v.y*2.-1.)*radius);
      if(v.z>.5){
        vec3 eye=-(modelViewMatrix[3].xyz)*mat3(modelViewMatrix);
        vec3 across=normalize(vec3(eye.z,0.,-eye.x)+vec3(1.e-6,0.,0.));
        p=across*v.x*radius*1.18;
        p.y=reach*v.y*(.12+.74*power+.14*flash+.22*load+.32*burst);
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader:`
    #include <common>
    #include <logdepthbuf_pars_fragment>
    uniform float power,flash,heat,clock,phase,load,burst;
    varying vec3 v;
    void main(){
      #include <logdepthbuf_fragment>
      vec3 rgb;
      if(v.z<.5){
        float d=length(vec2(v.x,2.*v.y-1.));
        float rim=1.-smoothstep(.035,.16,abs(d-.56));
        float core=1.-smoothstep(.04,.55,d);
        rgb=vec3(.044,.48,1.)*rim*(heat*1.65+power*1.6+flash*5.)
          +vec3(.68,.92,1.)*core*(power*4.5+flash*6.+heat*.24);
      }else{
        float y=v.y,x=v.x;
        float wave=clock*17.-y*14.+phase;
        float bend=.08*y*sin(wave*.72);
        float w=.17+.15*exp(-8.*y)+.045*sin(wave);
        float beam=exp(-pow(abs(x-bend)/w,2.));
        float spine=exp(-pow(abs(x-bend)/.09,2.));
        float strands=exp(-pow(abs(abs(x-bend)-.38-.08*sin(wave))/.065,2.));
        float flow=.68+.32*sin(wave*1.7+2.*sin(wave*.57));
        float falloff=(1.-smoothstep(.03,1.,y))*exp(-1.6*y);
        rgb=power*falloff*(vec3(.015,.37,1.)*(beam*1.4+strands*flow*.52)
          +vec3(.48,.94,1.)*spine*(.35+flow)*exp(-4.*y)
          +vec3(.03,.12,.56)*exp(-x*x*3.8)*.42);
      }
      // Luminous filaments open out from the nozzle on a high draw.
      if(v.z>.5 && load>.01){
        float y=v.y;
        float lane=.43+.29*y+.065*sin(31.*y-clock*28.+phase);
        float threads=exp(-pow(abs(abs(v.x)-lane)/.055,2.));
        float packets=pow(.5+.5*cos(31.*y-clock*36.+phase),3.);
        rgb+=vec3(.025,.47,1.)*power*load*threads*(.36+packets*2.4)*(1.-smoothstep(.18,.93,y));
      }
      vec3 violet=vec3(.51*rgb.b+.56*rgb.r,rgb.g*.34,rgb.b*1.25);
      vec3 flare=vec3(rgb.b*1.32,rgb.g*.49+.17*rgb.r,rgb.b*.46+.48*rgb.r);
      rgb=mix(mix(rgb,violet,load),flare,burst);
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=6;holder.add(mesh);
  let last=-Infinity,trigger=-Infinity,engaged=false;
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),inv=new T.Quaternion();
  const rest=new T.Vector3(...(th.dir||[0,1,0])).normalize();
  // One fixed housing and one articulated part. The ball centre is the
  // pivot. Both the nozzle and the emission plane follow that same axis.
  const socket=new T.Group(),pivot=new T.Group(),r=th.size;
  const main=!th.auxiliary && !!holder.parent;
  const origin=new T.Vector3(),goal=new T.Vector3(),axis=rest.clone();
  const travel=14*Math.PI/180, lip=1.46*r;
  if(main){
    holder.parent.add(socket,pivot);
    socket.quaternion.setFromUnitVectors(up,rest);
    origin.copy(rest).multiplyScalar(.46*r);
    pivot.position.copy(origin);
    pivot.quaternion.copy(socket.quaternion);
    const steel=0x8695a4,edge=0xd0d7d9,iron=0x394453,black=0x151d2a,brass=0xffa43d;
    const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.39,side:T.DoubleSide});
    // Revolve the section in nozzle radii. Split the faces at panel seams
    // for hard highlights without a material or draw call per panel.
    function turn(group,profile){
      const xyz=[],rgb=[],idx=[];
      for(let j=1;j<profile.length;j++){
        const [y0,r0]=profile[j-1], [y1,r1,colour,pattern]=profile[j];
        for(let i=0;i<32;i++){
          const n=xyz.length/3;
          const col=new T.Color(colour);
          if(pattern==='panels' && i%4===0)col.multiplyScalar(.32);
          if(pattern==='tabs' && i%8<2)col.setHex(brass);
          if(pattern==='light')col.setRGB(.03,1.65,3.3);
          for(const [k,y,w] of [[i,y0,r0],[i+1,y0,r0],[i+1,y1,r1],[i,y1,r1]]){
            const ang=k*Math.PI/16;
            xyz.push(w*r*Math.sin(ang),y*r,w*r*Math.cos(ang));
            rgb.push(col.r,col.g,col.b);
          }
          idx.push(n,n+1,n+2,n,n+2,n+3);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(idx);g.computeVertexNormals();
      const part=new T.Mesh(g,metal);part.raycast=()=>{};part.userData.pulseHardware=true;group.add(part);
    }
    turn(socket,[[-.18,.93],[.06,.97,iron],[.18,.91,steel,'tabs'],[.2,.78,edge],[.08,.61,black],[.08,0,iron]]);
    turn(pivot,[[-.44,.54],[-.25,.68,iron],[0,.725,steel],[.21,.692,steel],[.38,.615,edge],[.52,.506,steel],[.58,.43,iron],
      [.64,.43,black],[.66,.56,brass],[.75,.56,brass],[.78,.51,black],
      [1.24,.79,iron,'panels'],[1.32,.85,steel,'panels'],[1.41,.85,black],[1.46,.82,edge],
      [1.46,.75,steel],[1.38,.705,black],[1.10,.57,iron,'panels'],[1.07,.53,black],[1.07,.45,steel,'light'],[1.04,.41,black],[1.04,0,iron]]);
  }
  function step(t,amount,vector,rate=0,start=0,assault=false){
    const a=Math.max(0,Math.min(1,amount));
    if(vector && a===0){u.heat.value=0;engaged=false;}
    if(t<last){engaged=false;trigger=-Infinity;u.heat.value=0;}
    const steering=vector&&vector.lengthSq()>.001;
    goal.copy(rest);
    if(steering){
      (holder.parent||holder).getWorldQuaternion(inv).invert();
      dir.copy(vector).normalize().applyQuaternion(inv);
      if(main){
        const dot=rest.dot(dir);
        goal.copy(dir).addScaledVector(rest,-dot);
        if(goal.lengthSq()<1e-9)goal.copy(rest);
        else goal.normalize().multiplyScalar(Math.sin(Math.min(travel,Math.acos(Math.min(1,dot))))).addScaledVector(rest,Math.max(Math.cos(travel),dot));
      }else goal.copy(dir);
    }
    if(main){
      if(t<last||t-last>.25)axis.copy(goal);
      else axis.lerp(goal,1-Math.exp(-(t-last)*(steering?32:15))).normalize();
      pivot.quaternion.setFromUnitVectors(up,axis);
      holder.quaternion.copy(pivot.quaternion);
      holder.position.copy(origin).addScaledVector(axis,lip);
    }else if(steering)holder.quaternion.setFromUnitVectors(up,goal);
    if(steering){
      u.load.value=assault?1:0;
      u.burst.value=assault?Math.min(.45,start*.45):0;
    }
    if(a>.09&&!engaged){trigger=t;engaged=true;}
    u.heat.value=Math.max(a,u.heat.value*Math.exp(-Math.max(0,t-last)*4.5));
    if(a<.035)engaged=false;
    last=t;
    u.clock.value=t;
    u.power.value=a;
    u.flash.value=engaged?a*Math.max(start,Math.exp(-(t-trigger)*11)):0;

    holder.visible=a>.008||u.heat.value>.018;

    if(!holder.visible){u.load.value=u.burst.value=0;}
  }
  return {kind:'flame',main:true,rad:th.size,pulse:true,holder,step};
}


// Split the requested exhaust in heading space. The backpack covers a
// 32-degree half cone in yaw. Paired upper/lower ports take the remainder.
export function driveVector(T,rf,e,seconds,dt,amount){
  const b=e.driveBurn;
  if(!b)return;
  if(!rf.vectorState){
    const ports=[];
    for(const side of [-1,1]){
      const suffix=side>0?'R':'L';
      const span=rf.portSpan?.[side>0?1:0]??2.44;
      for(const [id,x,y,z] of [['armUp',span,-.32,6.02],['thigh',1.22,-1.25,3.44]]){
        const bone=rf.boneMeshes[rf.fig.bones.findIndex(v=>v.id===id+suffix)];
        if(!bone)continue;
        const base=new T.Group(),holder=new T.Group();
        const local=[side*x,y,z];
        base.position.fromArray(local);
        bone.add(base);base.add(holder);
        const jet=framePulse(T,{local,size:.135,len:1.87,dir:[side,0,0],auxiliary:true},holder);
        ports.push({side,jet});
      }
    }
    rf.vectorState={ports,dir:new T.Vector3(),trim:new T.Vector3(),next:new T.Vector3(),last:-Infinity};
  }
  const s=rf.vectorState;
  const braking=!e.thrust && e.brakePower>.045;
  const active=!e.gone&&!e.downed&&(braking||e.thrust>.01);
  const v=s.next;
  if(braking)v.set(e.brakeX,e.brakeY,0);
  else v.set(-b.x,-b.y,-b.z);
  if(!active||!(v.lengthSq()>.00001))v.set(0,0,0);
  v.normalize();
  const cs=Math.cos(e.transform.heading),sn=Math.sin(e.transform.heading);
  const ahead=-(v.x*cs+v.y*sn),side=v.x*sn-v.y*cs;
  const forward=Math.max(0,ahead),reverse=Math.max(0,-ahead);
  const steer=Math.sign(side)*Math.min(Math.abs(side),forward*.625);
  const residual=side-steer;
  v.set(-forward*cs+steer*sn,-forward*sn-steer*cs,v.z);
  s.rear=v.length();
  if(s.rear<.01)s.rear=0;
  if(!s.rear)s.dir.set(0,0,0);
  else if(!s.dir.lengthSq()||seconds<s.last||s.dir.dot(v)<0)s.dir.copy(v).normalize();
  else s.dir.lerp(v.normalize(),1-Math.exp(-Math.max(0,dt||0)*36)).normalize();
  s.last=seconds;
  const power=braking?Math.min(.6,e.brakePower):amount;
  s.power=power*s.rear;
  s.assault=active&&!braking&&!!b.assault;
  s.rate=braking?0:b.rate;
  s.flash=s.assault?Math.min(1,(b.ignition||0)/380):0;
  for(const port of s.ports){
    const lateral=Math.max(0,port.side*residual);
    const draw=Math.hypot(reverse,lateral);
    s.trim.set(reverse*cs+port.side*lateral*sn,reverse*sn-port.side*lateral*cs,0).normalize();
    port.jet.step(seconds,draw>.01?power*draw*.62:0,s.trim,s.rate,s.flash,s.assault);
  }
  return s;
}
