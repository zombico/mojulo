// Browser renderer. All positions are in the bowl's Z-up coordinate system.
// Spectators share one instanced mesh. The arms pivot at the shoulders on the GPU.
export function standCrowd(T,parent,seats) {
  if(!seats.length)return ()=>{};
  const pos=[],parts=[],indices=[];
  function panel(x,y,w,h,part) {
    const i=parts.length;
    pos.push(x-w/2,0,y,x+w/2,0,y,x+w/2,0,y+h,x-w/2,0,y+h);
    parts.push(part,part,part,part);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  panel(0,0,.46,.76,0);
  panel(0,.76,.235,.265,2);
  panel(0,.96,.25,.105,3);
  for(const s of [-1,1])panel(s*.25,.12,.115,.57,s);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('part',new T.Float32BufferAttribute(parts,1));
  geometry.setIndex(indices);
  const phase=new T.InstancedBufferAttribute(new Float32Array(seats.length),1);
  geometry.setAttribute('phase',phase);
  const time={value:0}, excitement={value:0}, team={value:0};
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{time,excitement,team});
    shader.vertexShader='attribute float part,phase; uniform float time,excitement,team;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float beat=time*(4.+phase*3.)+phase*25.;
        float local=team*sign(instanceMatrix[3].x)<0. ? .24 : 1.;
        float wave=sin(time*4.-instanceMatrix[3].x*.09);
        float rise=smoothstep(.04,.7,excitement*local*(1.25+wave*.35)-phase*.24);
        if(abs(part)==1.){
          float r=(.69-position.z);
          float a=.09+rise*(2.7+.35*sin(beat+part));
          transformed.x+=part*r*sin(a);
          transformed.z=.69-r*cos(a);
        }
        transformed.z+=.025*sin(beat*.43)+rise*(.58+.12*sin(beat));
        transformed.x+=.045*position.z*sin(beat*.53);
        if(part==2.)vColor.xyz=mix(vec3(.21,.09,.06),vec3(.98,.66,.4),phase);
        if(part==3.)vColor.xyz=vec3(.044,.025,.021);
      `);
  };
  const people=new T.InstancedMesh(geometry,material,seats.length);
  const dummy=new T.Object3D(),color=new T.Color();
  const kits=[0xffbf32,0xe9eff9,0x284477,0x51a7ce,0xc43d43,0x304664,0xf6f0de];
  seats.forEach(({at,phase:p,kit},i)=>{
    dummy.position.set(...at);
    dummy.rotation.z=Math.atan2(at[1],at[0])+Math.PI/2;
    dummy.scale.z=.87+p*.23;
    dummy.updateMatrix();
    people.setMatrixAt(i,dummy.matrix);
    people.setColorAt(i,color.setHex(kit<.32?(at[0]<0?0xe83743:0x2486ff):kits[Math.floor(kit*19)%kits.length]));
    phase.setX(i,p);
  });
  // At long range retain the shirt and head, omit hair and moving arms.
  const distant=12;
  parent.add(people);
  return (t,response,wide)=>{
    geometry.setDrawRange(0,wide ? distant : indices.length);
    time.value=t; excitement.value=response.energy; team.value=response.side;
  };
}

// Batch structural members and the lights separately so the fascia can respond
// without rebuilding any geometry.
export function standStructure(T,parent,plan) {
  const batches=[[],[]],dummy=new T.Object3D(),v=new T.Vector3(),z=new T.Vector3(0,0,1);
  function beam(a,b,width,depth,colour,lit=0){
    dummy.position.fromArray(a);
    v.fromArray(b).sub(dummy.position);
    dummy.position.addScaledVector(v,.5);
    dummy.scale.set(width,depth,v.length());
    v.normalize();
    if(v.z===0){
      // Keep the cross section vertical along a horizontal span.
      dummy.rotation.set(0,Math.PI/2,Math.atan2(v.y,v.x),'ZYX');
    }else dummy.quaternion.setFromUnitVectors(z,v);
    dummy.updateMatrix();
    batches[lit].push([dummy.matrix.clone(),colour]);
  }
  const {B,bays,towers,skyline,extent,bowl}=plan;
  const colors=B.colours, steel=colors.rib, white=colors.roof;
  const shift=(p,h)=>[p[0],p[1],p[2]+h];
  const mix=(p,q,t)=>p.map((n,i)=>n+(q[i]-n)*t);
  function roof({a,b,c,d,foot}){
    beam(foot,a,.55,.55,steel);
    beam(a,b,.42,.42,white);
    beam(a,c,.29,.29,steel);
    beam(shift(a,2.3),shift(c,2.3),.23,.23,white);
    beam(shift(a,2.3),a,.2,.2,steel);
    beam(shift(a,2.3),c,.16,.16,steel);
    beam(shift(a,2.3),b,.23,.23,white);
    beam(b,d,.35,.35,steel);
    for(let i=0;i<6;i++){
      const p=mix(b,d,(i+.16)/6),q=mix(b,d,(i+.86)/6);
      beam(shift(p,-.35),shift(q,-.35),.42,.42,0xf4fbff,1);
    }
  }
  function barrier({base,wall,portal}){
    beam(base,wall,1.25,1.25,colors.boards);
    beam(shift(base,.68),shift(wall,.68),.13,.13,colors.accent,1);
    if(portal){
      const p=mix(base,wall,.2),q=mix(base,wall,.8);
      beam(p,shift(p,3.1),.35,.35,white);
      beam(q,shift(q,3.1),.35,.35,white);
      beam(shift(p,3.1),shift(q,3.1),.48,.48,steel);
      beam(shift(p,1.49),shift(q,1.49),3,1.25,0x102038);
    }
  }
  function suites({lip,edge}){
    beam(lip,edge,.45,.45,colors.accent);
    for(let j=0;j<5;j++){
      const p=mix(lip,edge,j/5);
      beam(p,shift(p,-3.1),.14,.14,steel);
    }
  }
  function facade({outside:[p,q]}){
    if(['none','arches'].includes(B.facade))return;
    const high=bowl.wallTop;
    const brick=B.facade==='brick',metal=B.facade==='metal';
    for(let z=1.4;z<high-1;z+=metal?1.55:3.8){
      if(brick){
        for(let j=0;j<3;j++)beam(shift(mix(p,q,(j+.15)/3),z),shift(mix(p,q,(j+.85)/3),z),1.55,.21,colors.glass);
      }else beam(shift(p,z),shift(q,z),metal ? .32 : 2.95,.2,metal?steel:colors.glass);
    }
    if(!brick)beam(p,shift(p,high),.24,.24,steel);
  }
  for(const bay of bays){
    if(bay.a)roof(bay);
    if(bay.lip)suites(bay);
    facade(bay);
    barrier(bay);
  }
  for(const p of towers){
    beam([p[0],p[1],0],p,.65,.65,steel);
    const n=Math.hypot(p[0],p[1]);
    const at=(x,h)=>[p[0]-x*p[1]/n,p[1]+x*p[0]/n,p[2]+h];
    beam(at(-3,0),at(3,0),2.6,.7,steel);
    for(let j=-2;j<=2;j++)for(const h of [-.6,.6])beam(at(j-.38,h),at(j+.38,h),.8,.94,0xfff7df,1);
  }
  // Keep the district beyond the plaza, including on non-Olympic footprints.
  for(let i=0;i<(skyline?.n||0);i++){
    const t=(i+.25)*Math.PI*2/skyline.n,r=extent+84+(i*47)%65,x=r*Math.cos(t),y=r*Math.sin(t);
    const h=skyline.height[0]+(skyline.height[1]-skyline.height[0])*((i*13+5)%23)/23;
    const forms=skyline.forms??['column','turning','ziggurat'];
    const form=forms[i%forms.length],steps=Math.ceil(h/5);
    for(let j=0;j<steps;j++){
      const f=j/steps,size=form==='ziggurat'?26-16*f:form==='needle'?17-13*f:14;
      const dx=form==='turning'?Math.sin(f*5)*4:0;
      beam([x+dx,y,j*h/steps],[x+dx,y,(j+1)*h/steps],size,form==='drum'?size*1.4:size,j%3?colors.glass:colors.wall);
    }
  }
  const path=(i,r,z)=>[Math.cos(i*Math.PI/72)*r,Math.sin(i*Math.PI/72)*r,z];
  const radius=extent+30;
  for(let i=0;i<144;i++){
    beam(path(i,radius,-.26),path(i+1,radius,-.26),.2,10,0x435466);
    beam(path(i,radius,-.19),path(i+1,radius,-.19),.2,.2,colors.accent);
    for(const r of [radius-10,radius+10]){
      const h=4+i%4;
      beam(path(i,r,0),path(i,r,h),.5,.5,0x554c3e);
      beam(path(i,r,h-2),path(i,r,h+2),4,4,i%3?0x276849:0x437751);
    }
  }
  const lights=new T.MeshBasicMaterial();
  batches.forEach((list,i)=>{
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),i?lights:new T.MeshLambertMaterial(),list.length);
    list.forEach(([matrix,c],k)=>{mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,new T.Color(c))});
    mesh.castShadow=!i;
    parent.add(mesh);
  });
  return lights;
}
